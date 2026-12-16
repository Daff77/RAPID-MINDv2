<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\AssessmentMode;
use App\Enums\AssessmentStatus;
use App\Enums\EmergencyStatus;
use App\Enums\RedFlagType;
use App\Enums\UserRole;
use App\Events\EmergencyCreated;
use App\Models\Assessment;
use App\Models\AuditLog;
use App\Models\EmergencyEvent;
use App\Models\HealthcareFacility;
use App\Models\Patient;
use App\Models\Region;
use App\Models\Shelter;
use App\Models\SrqResponse;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\TestCase;

final class RelawanSyncContractTest extends TestCase
{
    use RefreshDatabase;

    private User $relawan;

    protected function setUp(): void
    {
        parent::setUp();
        $this->relawan = User::factory()->create(['role' => UserRole::RELAWAN, 'is_active' => true]);
        $this->actingAs($this->relawan);
    }

    private function patient(): array
    {
        return ['id' => (string) Str::uuid(), 'name' => 'Penyintas Sintetis', 'age' => 27, 'gender' => 'Perempuan'];
    }

    public function test_stale_draft_can_append_answers_without_overwriting_server_evidence(): void
    {
        $draft = $this->assessment();
        $draft['status'] = 'IN_PROGRESS';
        $draft['srq_answers'] = [1 => false];
        unset($draft['risk_indicators'], $draft['function_domains']);
        $first = $this->postJson('/relawan/sync/assessments', $draft)->assertCreated();
        $draft['base_version'] = $first->json('assessment.server_version');
        $other = $draft;
        $other['srq_answers'][2] = 'UNCLEAR';
        $this->postJson('/relawan/sync/assessments', $other)->assertOk();
        $draft['srq_answers'][3] = 'UNANSWERED';
        $draft['srq_answers'][4] = true;
        $response = $this->postJson('/relawan/sync/assessments', $draft)->assertOk()
            ->assertJsonPath('assessment.srq_answers.1', false)
            ->assertJsonPath('assessment.srq_answers.2', 'UNCLEAR')
            ->assertJsonPath('assessment.srq_answers.3', 'UNANSWERED')
            ->assertJsonPath('assessment.srq_answers.4', true)
            ->assertJsonPath('assessment.triage_result', null);
        $this->postJson('/relawan/sync/assessments', $draft)->assertOk()->assertJsonPath('replayed', true);
        $this->assertSame(1, Assessment::count());
        $this->assertSame(4, SrqResponse::count());
        $this->assertNotSame($first->json('assessment.server_version'), $response->json('assessment.server_version'));

        foreach ([['srq_answers' => [1 => true, 5 => false]], ['mode' => 'NON_VERBAL'], ['non_verbal_reasons' => ['NOT_SPEAKING']]] as $change) {
            $this->postJson('/relawan/sync/assessments', array_replace($draft, $change))->assertConflict();
        }
        $this->assertSame(4, SrqResponse::count());
        $this->getJson('/relawan/sync/assessments/'.$draft['id'])->assertJsonPath('assessment.server_version', $response->json('assessment.server_version'));
    }

    public function test_conflict_snapshot_is_read_only_owner_scoped_and_not_cached(): void
    {
        $payload = $this->assessment();
        $this->postJson('/relawan/sync/assessments', $payload)->assertCreated();
        $snapshot = $this->getJson('/relawan/sync/assessments/'.$payload['id'])
            ->assertOk()->assertJsonPath('assessment.id', $payload['id']);
        $this->assertStringContainsString('no-store', $snapshot->headers->get('Cache-Control'));
        $version = $snapshot->json('assessment.server_version');
        $this->getJson('/relawan/sync/assessments/'.$payload['id'])->assertJsonPath('assessment.server_version', $version);
        $this->actingAs(User::factory()->create(['role' => UserRole::RELAWAN, 'is_active' => true]));
        $this->getJson('/relawan/sync/assessments/'.$payload['id'])->assertNotFound();
        $this->getJson('/relawan/sync/assessments/not-a-uuid')->assertNotFound();
    }

    private function assessment(?array $patient = null): array
    {
        return [
            'id' => (string) Str::uuid(),
            'patient' => $patient ?? $this->patient(),
            'mode' => 'VERBAL',
            'status' => 'COMPLETED',
            'srq_answers' => array_fill_keys(range(1, 20), false),
            'risk_indicators' => array_fill_keys(['R1', 'R2', 'R3', 'R4', 'R5'], false),
            'function_domains' => ['F1' => 0, 'F2' => 1, 'F3' => 3],
            'client_triage' => ['total_score' => 999, 'system_recommendation' => 'T0_SUSPECT'],
        ];
    }

    private function emergency(array $changes = []): array
    {
        return array_replace([
            'id' => (string) Str::uuid(),
            'red_flag_type' => RedFlagType::PSYCHOSIS->value,
            'notes' => 'Catatan sintetis',
        ], $changes);
    }

    public function test_multiple_red_flags_survive_replay_and_conflicting_changes_are_rejected(): void
    {
        $flags = ['PSYCHOSIS', 'MEDICAL_CRISIS'];
        $payload = $this->emergency(['red_flag_types' => $flags]);
        $send = fn (array $data) => $this->postJson('/relawan/sync/emergencies', $data);
        foreach ([[], ['PSYCHOSIS', 'UNKNOWN'], ['PSYCHOSIS', 'PSYCHOSIS'], ['MEDICAL_CRISIS']] as $invalid) {
            $send(array_replace($payload, ['red_flag_types' => $invalid]))->assertUnprocessable();
        }
        $send($payload)->assertCreated()->assertJsonPath('emergency.red_flag_types', $flags);
        $send(array_replace($payload, ['red_flag_type' => 'MEDICAL_CRISIS', 'red_flag_types' => array_reverse($flags)]))
            ->assertOk()->assertJsonPath('replayed', true);
        $send(array_replace($payload, ['red_flag_types' => ['PSYCHOSIS']]))->assertConflict();
        $this->assertSame($flags, EmergencyEvent::findOrFail($payload['id'])->red_flag_types);
    }

    public function test_completed_assessment_uses_stable_ids_canonical_triage_and_exact_replay(): void
    {
        $payload = $this->assessment();
        $this->postJson('/relawan/sync/assessments', $payload)->assertCreated()
            ->assertJsonPath('assessment.id', $payload['id'])
            ->assertJsonPath('assessment.patient.id', $payload['patient']['id'])
            ->assertJsonPath('assessment.triage_result.total_score', 4);
        $this->assertSame(1, Patient::count());
        $this->assertSame(1, Assessment::count());
        $assessment = Assessment::findOrFail($payload['id']);
        $this->assertSame(20, $assessment->srqResponses()->count());
        $this->assertSame(5, $assessment->riskAssessment()->count());
        $this->assertSame(3, $assessment->functionAssessment()->count());
        $this->assertSame(1, $assessment->triageResult()->count());
        $this->assertSame(4, $assessment->triageResult->total_score);
        $this->postJson('/relawan/sync/assessments', $payload)->assertOk()->assertJsonPath('replayed', true);
        $this->assertSame(1, Patient::count());
        $this->assertSame(1, Assessment::count());
        $this->assertSame(20, $assessment->srqResponses()->count());
        $this->assertSame(5, $assessment->riskAssessment()->count());
        $this->assertSame(3, $assessment->functionAssessment()->count());
        $this->assertSame(1, $assessment->triageResult()->count());
    }

    public function test_completed_collision_rejects_changed_answers_patient_mode_and_owner_without_mutation(): void
    {
        $payload = $this->assessment();
        $this->postJson('/relawan/sync/assessments', $payload)->assertCreated();
        $changed = $payload;
        $changed['srq_answers'][1] = true;
        $this->postJson('/relawan/sync/assessments', $changed)->assertStatus(409);
        $changed = $payload;
        $changed['patient'] = $this->patient();
        $this->postJson('/relawan/sync/assessments', $changed)->assertStatus(409);
        $changed = $payload;
        $changed['mode'] = 'NON_VERBAL';
        $this->postJson('/relawan/sync/assessments', $changed)->assertStatus(409);
        $this->actingAs(User::factory()->create(['role' => UserRole::RELAWAN, 'is_active' => true]));
        $this->postJson('/relawan/sync/assessments', $payload)->assertStatus(409);
        $assessment = Assessment::findOrFail($payload['id']);
        $this->assertFalse($assessment->srqResponses()->where('question_number', 1)->firstOrFail()->answer);
        $this->assertSame(4, $assessment->triageResult->total_score);
        $this->assertSame(1, Patient::count());
    }

    public function test_in_progress_shell_can_be_filled_and_completed_without_duplicate(): void
    {
        $patient = $this->patient();
        $payload = $this->assessment($patient);
        $shell = $payload;
        $shell['status'] = 'IN_PROGRESS';
        unset($shell['srq_answers'], $shell['risk_indicators'], $shell['function_domains']);
        $this->postJson('/relawan/sync/assessments', $shell)->assertCreated()
            ->assertJsonPath('assessment.triage_result', null);
        $this->postJson('/relawan/sync/assessments', $payload)->assertOk()
            ->assertJsonPath('assessment.status', 'COMPLETED');
        $this->assertSame(1, Assessment::count());
        $this->assertSame(1, Patient::count());
    }

    public function test_invalid_complete_payload_is_422_without_partial_patient_or_response_change(): void
    {
        $payload = $this->assessment();
        unset($payload['srq_answers'][20]);
        $this->postJson('/relawan/sync/assessments', $payload)->assertUnprocessable();
        $this->assertSame(0, Patient::count());
        $this->assertSame(0, Assessment::count());
        $valid = $this->assessment();
        $this->postJson('/relawan/sync/assessments', $valid)->assertCreated();
        $valid['risk_indicators']['R1'] = 'false';
        $this->postJson('/relawan/sync/assessments', $valid)->assertUnprocessable();
        $this->assertFalse(Assessment::findOrFail($valid['id'])->riskAssessment()->where('indicator', 'R1')->firstOrFail()->answer);
    }

    public function test_emergency_unidentified_create_replay_and_collision_dispatch_once(): void
    {
        Event::fake([EmergencyCreated::class]);
        $payload = $this->emergency();
        $this->postJson('/relawan/sync/emergencies', $payload)->assertCreated()
            ->assertJsonPath('emergency.id', $payload['id'])
            ->assertJsonPath('emergency.patient_id', null)
            ->assertJsonMissingPath('emergency.status');
        EmergencyEvent::sole()->update(['status' => EmergencyStatus::CONFIRMED]);
        $this->postJson('/relawan/sync/emergencies', $payload)->assertOk()
            ->assertJsonPath('replayed', true)
            ->assertJsonMissingPath('emergency.status');
        $this->assertSame(1, EmergencyEvent::count());
        $audit = AuditLog::where('action', 'EMERGENCY_CREATED')->sole();
        $this->assertSame($this->relawan->id, $audit->actor_id);
        $this->assertSame('EmergencyEvent', $audit->entity_type);
        $this->assertSame($payload['id'], $audit->entity_id);
        $this->assertNull($audit->old_values);
        $this->assertEqualsCanonicalizing(['status' => 'PENDING', 'source' => 'OFFLINE_SYNC'], $audit->new_values);
        $this->assertNotNull($audit->created_at);
        Event::assertDispatched(EmergencyCreated::class, 1);
        $changed = $payload;
        $changed['red_flag_type'] = RedFlagType::MEDICAL_CRISIS->value;
        $this->postJson('/relawan/sync/emergencies', $changed)->assertStatus(409);
        $this->assertSame(RedFlagType::PSYCHOSIS, EmergencyEvent::sole()->red_flag_type);
        $this->assertSame(1, AuditLog::where('action', 'EMERGENCY_CREATED')->count());
    }

    public function test_emergency_reconciles_local_patient_and_minimal_assessment_before_later_complete_sync(): void
    {
        Event::fake([EmergencyCreated::class]);
        $patient = $this->patient();
        $assessment = $this->assessment($patient);
        $emergency = $this->emergency([
            'patient' => $patient,
            'assessment_id' => $assessment['id'],
            'assessment_mode' => 'VERBAL',
        ]);
        $this->postJson('/relawan/sync/emergencies', $emergency)->assertCreated()
            ->assertJsonPath('emergency.assessment_id', $assessment['id']);
        $shell = Assessment::findOrFail($assessment['id']);
        $this->assertSame(AssessmentStatus::IN_PROGRESS, $shell->status);
        $this->assertSame($this->relawan->id, Patient::findOrFail($patient['id'])->created_by);
        $this->assertSame(0, $shell->srqResponses()->count());
        $this->assertSame(0, $shell->riskAssessment()->count());
        $this->assertSame(0, $shell->functionAssessment()->count());
        $this->assertSame(0, $shell->triageResult()->count());
        $this->postJson('/relawan/sync/emergencies', $emergency)->assertOk();
        Event::assertDispatched(EmergencyCreated::class, 1);
        $this->postJson('/relawan/sync/assessments', $assessment)->assertOk()
            ->assertJsonPath('assessment.status', 'COMPLETED');
        $this->assertSame(1, Assessment::count());
        $this->assertSame(1, Patient::count());
        $this->assertSame(1, EmergencyEvent::count());
    }

    public function test_emergency_replay_survives_later_assessment_mode_change(): void
    {
        Event::fake([EmergencyCreated::class]);
        $patient = $this->patient();
        $assessment = $this->assessment($patient);
        $emergency = $this->emergency([
            'patient' => $patient,
            'assessment_id' => $assessment['id'],
            'assessment_mode' => 'VERBAL',
        ]);

        $this->postJson('/relawan/sync/emergencies', $emergency)->assertCreated();
        $shell = Assessment::findOrFail($assessment['id']);
        $this->assertSame(AssessmentStatus::IN_PROGRESS, $shell->status);
        $this->assertSame(AssessmentMode::VERBAL, $shell->mode);

        $assessment['mode'] = 'NON_VERBAL';
        $assessment['base_version'] = app(\App\Domain\Sync\AssessmentSynchronizer::class)->canonical($shell)['server_version'];
        $this->postJson('/relawan/sync/assessments', $assessment)->assertOk()
            ->assertJsonPath('assessment.status', 'COMPLETED')
            ->assertJsonPath('assessment.mode', 'NON_VERBAL');

        $this->postJson('/relawan/sync/emergencies', $emergency)->assertOk()
            ->assertJsonPath('replayed', true)
            ->assertJsonPath('emergency.id', $emergency['id']);
        $this->assertSame(1, EmergencyEvent::count());
        $this->assertSame(1, Assessment::count());
        Event::assertDispatched(EmergencyCreated::class, 1);
    }

    public function test_existing_patient_context_is_allowed_but_foreign_assessment_and_relation_conflicts_are_rejected(): void
    {
        Event::fake([EmergencyCreated::class]);
        $patient = Patient::create(['name' => 'Penyintas Server', 'created_by' => $this->relawan->id]);
        $payload = $this->emergency(['patient' => ['id' => $patient->id]]);
        $this->postJson('/relawan/sync/emergencies', $payload)->assertCreated()
            ->assertJsonPath('emergency.patient_id', $patient->id);
        $other = User::factory()->create(['role' => UserRole::RELAWAN, 'is_active' => true]);
        $foreignPatient = Patient::create(['name' => 'Lain', 'created_by' => $other->id]);
        $foreign = Assessment::create([
            'patient_id' => $foreignPatient->id,
            'user_id' => $other->id,
            'mode' => AssessmentMode::VERBAL,
            'status' => AssessmentStatus::IN_PROGRESS
        ]);
        $this->postJson('/relawan/sync/emergencies', $this->emergency([
            'patient' => ['id' => $foreignPatient->id],
            'assessment_id' => $foreign->id,
            'assessment_mode' => 'VERBAL',
        ]))->assertUnprocessable();
        $this->postJson('/relawan/sync/emergencies', $this->emergency([
            'patient' => ['id' => $patient->id],
            'assessment_id' => $foreign->id,
            'assessment_mode' => 'VERBAL',
        ]))->assertUnprocessable();
        $this->assertSame(1, EmergencyEvent::count());
    }

    public function test_emergency_invalid_dependency_rolls_back_and_owner_collision_is_409(): void
    {
        Event::fake([EmergencyCreated::class]);
        $payload = $this->emergency([
            'patient' => $this->patient(),
            'assessment_id' => (string) Str::uuid(),
            'assessment_mode' => 'VERBAL'
        ]);
        $bad = $payload;
        unset($bad['patient']['name']);
        $this->postJson('/relawan/sync/emergencies', $bad)->assertUnprocessable();
        $this->assertSame(0, Patient::count());
        $this->assertSame(0, Assessment::count());
        $this->assertDatabaseCount('audit_logs', 0);
        $this->postJson('/relawan/sync/emergencies', $payload)->assertCreated();
        $this->actingAs(User::factory()->create(['role' => UserRole::RELAWAN, 'is_active' => true]));
        $this->postJson('/relawan/sync/emergencies', $payload)->assertStatus(409);
        $this->assertSame(1, EmergencyEvent::count());
        $this->assertSame(1, AuditLog::where('action', 'EMERGENCY_CREATED')->count());
    }

    public function test_audit_write_failure_rolls_back_offline_emergency_and_dependencies_without_broadcast(): void
    {
        Event::fake([EmergencyCreated::class]);
        AuditLog::creating(fn () => throw new RuntimeException('Simulated audit write failure'));
        $payload = $this->emergency([
            'patient' => $this->patient(),
            'assessment_id' => (string) Str::uuid(),
            'assessment_mode' => 'VERBAL',
        ]);

        $this->postJson('/relawan/sync/emergencies', $payload)->assertInternalServerError();

        $this->assertDatabaseCount('patients', 0);
        $this->assertDatabaseCount('assessments', 0);
        $this->assertDatabaseCount('emergency_events', 0);
        $this->assertDatabaseCount('audit_logs', 0);
        Event::assertNotDispatched(EmergencyCreated::class);
    }

    public function test_broadcast_failure_keeps_one_emergency_and_replay_never_dispatches_again(): void
    {
        $attempts = 0;
        Event::listen(EmergencyCreated::class, function () use (&$attempts) {
            $attempts++;
            throw new RuntimeException('Simulated broadcast failure');
        });
        $payload = $this->emergency();
        $this->postJson('/relawan/sync/emergencies', $payload)->assertCreated()
            ->assertJsonPath('realtime_delivered', false)->assertJsonStructure(['warning']);
        $this->postJson('/relawan/sync/emergencies', $payload)->assertOk()
            ->assertJsonPath('replayed', true);
        $this->assertSame(1, $attempts);
        $this->assertSame(1, EmergencyEvent::count());
        $this->assertSame(1, AuditLog::where('action', 'EMERGENCY_CREATED')->where('entity_id', $payload['id'])->count());
    }

    public function test_audience_resolution_failure_preserves_sync_receipt_and_idempotent_replay(): void
    {
        $facility = HealthcareFacility::create(['name' => 'Faskes sintetis audience', 'type' => 'RS', 'is_active' => true]);
        $shelter = Shelter::create([
            'name' => 'Posko sintetis audience',
            'region_id' => Region::create(['name' => 'Wilayah sintetis audience'])->id,
            'is_active' => true,
            'primary_facility_id' => $facility->id,
        ]);
        $this->relawan->update(['shelter_id' => $shelter->id]);
        User::factory()->create(['role' => UserRole::HEALTHCARE, 'is_active' => true, 'facility_id' => $facility->id]);
        $lookups = 0;
        User::retrieved(function (User $user) use (&$lookups): void {
            if ($user->role === UserRole::HEALTHCARE) {
                $lookups++;
                throw new RuntimeException('Simulated audience resolution failure');
            }
        });
        Event::fake([EmergencyCreated::class]);
        $payload = $this->emergency();

        $response = $this->postJson('/relawan/sync/emergencies', $payload)
            ->assertCreated()->assertJsonPath('created', true)->assertJsonPath('replayed', false)
            ->assertJsonPath('emergency.id', $payload['id'])->assertJsonPath('emergency.routing_status', 'ROUTED')
            ->assertJsonPath('realtime_delivered', false);
        $this->assertStringContainsString('belum dapat dikonfirmasi', $response->json('warning'));
        $this->postJson('/relawan/sync/emergencies', $payload)->assertOk()
            ->assertJsonPath('emergency.id', $payload['id'])->assertJsonPath('emergency.routing_status', 'ROUTED')
            ->assertJsonPath('created', false)->assertJsonPath('replayed', true)
            ->assertJsonPath('realtime_delivered', null)->assertJsonMissingPath('warning');

        $this->assertSame(1, $lookups);
        $this->assertSame($payload['id'], EmergencyEvent::sole()->id);
        $this->assertSame(EmergencyStatus::PENDING, EmergencyEvent::sole()->status);
        $this->assertSame(1, AuditLog::where('action', 'EMERGENCY_CREATED')->where('entity_id', $payload['id'])->count());
        Event::assertNotDispatched(EmergencyCreated::class);
    }

    public function test_existing_same_shelter_patient_is_available_and_inaccessible_uuid_is_not_overwritten(): void
    {
        $region = Region::create(['name' => 'Wilayah Sintetis']);
        $shelter = Shelter::create(['region_id' => $region->id, 'name' => 'Posko Sintetis']);
        $this->relawan->update(['shelter_id' => $shelter->id]);
        $other = User::factory()->create(['role' => UserRole::RELAWAN, 'is_active' => true]);
        $shared = Patient::create(['name' => 'Nama Server', 'created_by' => $other->id, 'shelter_id' => $shelter->id]);
        $payload = $this->assessment(['id' => $shared->id, 'name' => 'Nama Klien']);
        $this->postJson('/relawan/sync/assessments', $payload)->assertCreated()
            ->assertJsonPath('assessment.patient.name', 'Nama Server');
        $this->assertSame(1, Patient::count());
        $private = Patient::create(['name' => 'Privat', 'created_by' => $other->id]);
        $bad = $this->assessment(['id' => $private->id, 'name' => 'Pengambilalihan']);
        $this->postJson('/relawan/sync/assessments', $bad)->assertUnprocessable();
        $this->assertSame('Privat', $private->fresh()->name);
        $this->assertSame(1, Assessment::count());
    }

    public function test_partial_group_uses_valid_keys_and_never_calculates_final_triage(): void
    {
        $payload = $this->assessment();
        $payload['status'] = 'IN_PROGRESS';
        $payload['srq_answers'] = ['1' => true, '2' => false];
        unset($payload['risk_indicators'], $payload['function_domains']);
        $this->postJson('/relawan/sync/assessments', $payload)->assertCreated()
            ->assertJsonPath('assessment.triage_result', null);
        $this->assertSame(2, Assessment::findOrFail($payload['id'])->srqResponses()->count());
        $bad = $payload;
        $bad['srq_answers']['21'] = true;
        $this->postJson('/relawan/sync/assessments', $bad)->assertUnprocessable();
        $this->assertSame(2, Assessment::findOrFail($payload['id'])->srqResponses()->count());
    }

    public function test_non_relawan_cannot_use_sync_endpoints(): void
    {
        $this->actingAs(User::factory()->create(['role' => UserRole::HEALTHCARE, 'is_active' => true]));
        $this->postJson('/relawan/sync/assessments', $this->assessment())->assertForbidden();
        $this->postJson('/relawan/sync/emergencies', $this->emergency())->assertForbidden();
        $this->assertSame(0, Assessment::count());
        $this->assertSame(0, EmergencyEvent::count());
    }

    public function test_emergency_existing_assessment_rejects_mismatched_patient_without_partial_mutation(): void
    {
        $payload = $this->assessment();
        $payload['status'] = 'IN_PROGRESS';
        unset($payload['srq_answers'], $payload['risk_indicators'], $payload['function_domains']);
        $this->postJson('/relawan/sync/assessments', $payload)->assertCreated();
        $bad = $this->emergency([
            'patient' => $this->patient(),
            'assessment_id' => $payload['id'],
            'assessment_mode' => 'VERBAL'
        ]);
        $this->postJson('/relawan/sync/emergencies', $bad)->assertStatus(409);
        $this->assertSame(1, Patient::count());
        $this->assertSame(0, EmergencyEvent::count());
    }

    public function test_emergency_replay_rejects_changed_patient_assessment_and_notes_without_mutation(): void
    {
        Event::fake([EmergencyCreated::class]);
        $patient = $this->patient();
        $assessment = $this->assessment($patient);
        $payload = $this->emergency([
            'patient' => $patient,
            'assessment_id' => $assessment['id'],
            'assessment_mode' => 'VERBAL'
        ]);
        $this->postJson('/relawan/sync/emergencies', $payload)->assertCreated();
        $changed = $payload;
        $changed['patient'] = $this->patient();
        $this->postJson('/relawan/sync/emergencies', $changed)->assertStatus(409);
        $changed = $payload;
        $changed['assessment_id'] = (string) Str::uuid();
        $this->postJson('/relawan/sync/emergencies', $changed)->assertStatus(409);
        $changed = $payload;
        $changed['notes'] = 'Catatan berbeda';
        $this->postJson('/relawan/sync/emergencies', $changed)->assertStatus(409);
        $this->assertSame(1, EmergencyEvent::count());
        $this->assertSame(1, Assessment::count());
        $this->assertSame(1, Patient::count());
        $this->assertSame($payload['notes'], EmergencyEvent::sole()->notes);
        Event::assertDispatched(EmergencyCreated::class, 1);
    }
}
