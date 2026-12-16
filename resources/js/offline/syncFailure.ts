// Display only fixed messages, never raw server bodies or clinical payloads.
export function syncFailureMessage(status: number | undefined, en = false): string {
    if (status === 401 || status === 419) return en
        ? 'Session expired. Sign in with the same account, then retry synchronization.'
        : 'Sesi kedaluwarsa. Masuk kembali dengan akun yang sama, lalu coba sinkronkan.';
    if (status === 409) return en
        ? 'Server data conflicts with this draft. Review before resending; local data is retained.'
        : 'Data server bertentangan dengan draf ini. Periksa sebelum mengirim ulang; data lokal tetap disimpan.';
    if (status === 422) return en
        ? 'Server rejected the data. Review this assessment; do not delete the local draft.'
        : 'Server menolak data. Periksa asesmen ini; jangan hapus draf lokal.';
    if (status === 403) return en
        ? 'Access denied. Check the account and case assignment.'
        : 'Akses ditolak. Periksa akun dan penugasan kasus.';
    if (status === 429) return en
        ? 'Too many requests. Wait before retrying.'
        : 'Terlalu banyak permintaan. Tunggu sebelum mencoba kembali.';
    if (status !== undefined && status >= 500) return en
        ? 'Server error. Local data is retained; retry after the service recovers.'
        : 'Server mengalami gangguan. Data lokal tetap disimpan; coba lagi setelah layanan pulih.';
    return en
        ? 'Delivery is unconfirmed. Check the connection and retry; local data is retained.'
        : 'Pengiriman belum terkonfirmasi. Periksa koneksi dan coba kembali; data lokal tetap disimpan.';
}
