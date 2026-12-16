<?php

declare(strict_types=1);

namespace App\Http\Controllers\Relawan;

use App\Domain\Sync\AssessmentSynchronizer;
use App\Domain\Sync\EmergencySynchronizer;
use App\Domain\Sync\SyncPayload;
use App\Http\Controllers\Controller;
use App\Http\Responses\AssessmentSyncResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RelawanSyncController extends Controller
{
    public function assessmentSnapshot(Request $request, string $assessmentId, AssessmentSynchronizer $sync): JsonResponse
    {
        abort_unless(\Illuminate\Support\Str::isUuid($assessmentId), 404);
        $assessment = \App\Models\Assessment::whereKey($assessmentId)
            ->where('user_id', $request->user()->id)->firstOrFail();

        return (new AssessmentSyncResponse([
            'assessment' => $sync->canonical($assessment),
            'created' => false,
        ]))->header('Cache-Control', 'no-store');
    }

    public function assessment(Request $request, AssessmentSynchronizer $sync): JsonResponse
    {
        $result = $sync->synchronize(SyncPayload::assessment($request), $request->user());
        return new AssessmentSyncResponse($result);
    }

    public function emergency(Request $request, EmergencySynchronizer $sync): JsonResponse
    {
        $result = $sync->synchronize(SyncPayload::emergency($request), $request->user());
        return response()->json($result, $result['created'] ? 201 : 200);
    }
}
