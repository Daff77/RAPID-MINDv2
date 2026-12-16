import { assessmentRepository } from './assessmentRepository';
import { captureClinicalAccess, assertClinicalAccess } from './clinicalAccessFence';
import { resolveRelawanContinuity } from './relawanContinuity';
import { queueAssessmentSnapshot } from './assessmentSync';
import { syncManager } from './syncManager';
import { outboxRepository } from './outboxRepository';
import { syncFailureMessage } from './syncFailure';

export async function recoverAssessmentConflict(owner: number, id: string): Promise<void> {
    const access = captureClinicalAccess();
    const verify = async () => {
        const continuity = await resolveRelawanContinuity();
        assertClinicalAccess(access);
        if (continuity.state !== 'ELIGIBLE' || continuity.context.owner_user_id !== owner)
            throw new Error('Akses akun berubah. Data lokal tetap disimpan.');
    };
    await verify();
    const local = await assessmentRepository.get(owner, id);
    if (!local) throw new Error('Draf tidak tersedia.');
    if (local.status !== 'IN_PROGRESS') throw new Error('Asesmen selesai memerlukan pemeriksaan terpisah.');
    const queue = (await outboxRepository.list(owner)).find(item => item.type === 'ASSESSMENT' && item.entity_id === id);
    if (!queue || queue.status !== 'FAILED' || queue.last_http_status !== 409)
        throw new Error('Status pengiriman berubah. Buka kembali daftar pengiriman.');
    await verify();
    // Explicit retry keeps the original base. Only the locked server transaction
    // may accept non-conflicting additions; the client never invents a new base.
    await queueAssessmentSnapshot(owner, id);
    await verify();
    await syncManager.sync(owner);
    await verify();
    const after = (await outboxRepository.list(owner)).find(item => item.type === 'ASSESSMENT' && item.entity_id === id);
    if (after?.status === 'FAILED') throw new Error(syncFailureMessage(after.last_http_status));
}
