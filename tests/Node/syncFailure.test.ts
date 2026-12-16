import assert from 'node:assert/strict';
import test from 'node:test';
import { syncFailureMessage } from '../../resources/js/offline/syncFailure.ts';

test('sync failures give recovery guidance without treating rejection as delivery', () => {
    assert.match(syncFailureMessage(409), /bertentangan/);
    assert.match(syncFailureMessage(422), /menolak/);
    assert.match(syncFailureMessage(403), /ditolak/);
    assert.match(syncFailureMessage(429), /Tunggu/);
    for (const status of [401, 419]) assert.match(syncFailureMessage(status), /akun yang sama/);
    assert.match(syncFailureMessage(503), /gangguan/);
    assert.match(syncFailureMessage(undefined), /belum terkonfirmasi/);
    assert.match(syncFailureMessage(409, true), /conflicts/);
});
