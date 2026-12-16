import assert from 'node:assert/strict';
import test from 'node:test';
import { offlineRepositoryFixture } from './helpers/offlineRepositoryFixture.ts';

for (const encrypted of [false, true]) {
    test(`${encrypted ? 'encrypted' : 'legacy'} explicit conflict retry preserves the original base and local answers`, async t => {
        const f = await offlineRepositoryFixture(encrypted);
        const lease = f.syncManager.setOwner(101);
        t.after(() => { f.syncManager.clearOwner(lease); f.cleanup(); });
        await f.assessments.save(101, {
            id: 'assessment', patient_id: 'patient-synthetic', status: 'IN_PROGRESS',
            mode: 'VERBAL', srq_answers: { 1: false, 2: 'UNCLEAR' }, server_version: 'a'.repeat(64),
        });
        await f.queue(101, 'assessment');
        f.setTransport(async () => new Response('{}', { status: 409 }));
        await f.syncManager.sync(101);
        assert.equal((await f.outbox.list(101))[0].last_http_status, 409);
        f.databasePreparation.syncManager = f.syncManager;
        const registry = ((globalThis as any).__conflictRecoveryManagers ??= new Map());
        const managerId = crypto.randomUUID();
        registry.set(managerId, f.syncManager);
        t.after(() => registry.delete(managerId));
        const recovery = await f.load('resources/js/offline/recoverAssessmentConflict.ts', {
            './syncManager': `data:text/javascript,export const syncManager=globalThis.__conflictRecoveryManagers.get(${JSON.stringify(managerId)});`,
            './relawanContinuity': 'data:text/javascript,export const resolveRelawanContinuity=async()=>({state:"ELIGIBLE",context:{owner_user_id:101}});',
        });
        await assert.rejects(recovery.exports.recoverAssessmentConflict(101, 'assessment'), /bertentangan/);
        assert.equal((await f.outbox.list(101))[0].last_http_status, 409);
        assert.equal((await f.assessments.get(101, 'assessment')).server_version, 'a'.repeat(64));
        let calls = 0;
        f.setTransport(async (_url: string, payload: any) => {
            calls++;
            assert.equal(payload.base_version, 'a'.repeat(64));
            assert.deepEqual(payload.srq_answers, { 1: false, 2: 'UNCLEAR' });
            return new Response(JSON.stringify({ assessment: { id: payload.id, server_version: 'b'.repeat(64) } }), { status: 200 });
        });
        await recovery.exports.recoverAssessmentConflict(101, 'assessment');
        assert.equal(calls, 1);
        assert.equal((await f.outbox.list(101)).length, 0);
        const local = await f.assessments.get(101, 'assessment');
        assert.deepEqual(local.srq_answers, { 1: false, 2: 'UNCLEAR' });
        assert.equal(local.server_version, 'b'.repeat(64));
    });
}
