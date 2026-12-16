# Pemulihan konflik draf sinkronisasi

## Bukti dan lingkup

Screenshot pemilik memperlihatkan satu pengiriman asesmen ditolak sebagai konflik.
Pesan berasal dari kode HTTP 409 yang tersimpan di outbox. Ini membuktikan konflik,
bukan bahwa versi dasar usang adalah satu-satunya penyebab. Isi draf pada browser
pemilik belum diakses atau dibandingkan pada sesi ini.

Daftar pengiriman sebelumnya melewatkan asesmen IN_PROGRESS meskipun outbox-nya
FAILED. Sekarang draf tersebut ikut ditampilkan, dengan tautan kembali ke tahap
draf dan petunjuk aman berdasarkan kode HTTP. Respons mentah server tidak ditampilkan.

## Pemulihan terbatas yang aman

Perbaikan backend berikutnya menggantikan pendekatan rebase di client. Tombol
**Periksa & pulihkan versi** mengantrekan kembali draf IN_PROGRESS yang mendapat
409 dengan versi dasar aslinya. Client tidak mengambil/mengarang versi baru.

Reproduksi sintetis: dua draf dari versi sama menambah pertanyaan berbeda.
Sebelumnya backend menolak pengiriman kedua hanya karena versi sudah berubah.
Sekarang transaksi backend yang memegang lock asesmen menerima versi usang
berformat valid hanya jika status tetap IN_PROGRESS, mode sama, observasi tidak
berubah, semua jawaban yang tumpang tindih identik, dan ada jawaban baru yang
ditambahkan. Jawaban server yang tidak dikirim tetap dipertahankan. Tidak ada
penghapusan key. SRQ YES/NO/UNCLEAR/UNANSWERED dibandingkan secara ketat.

Ini pengecualian terbatas terhadap baseline CAS: penambahan tanpa penimpaan bukti
dapat diterima dari versi usang. Penggantian jawaban, mode, observasi, finalisasi,
atau payload tanpa versi tetap mengikuti aturan lama. Identitas dan pemilik tetap
diperiksa sebelum rekonsiliasi. Snapshot identik tetap replay tanpa duplikasi.
Versi lokal baru hanya berasal dari receipt server melalui outbox yang sudah ada.
Fence enkripsi, owner/logout dan batas retry tetap dipertahankan.

Perbedaan jawaban nyata tetap memerlukan pemeriksaan manusia. Implementasi ini
tidak menjamin semua konflik atau gangguan transport akan hilang. Tidak ada
penghapusan data, penerimaan palsu, force overwrite, migrasi, atau dependensi baru.

## File

- `resources/js/components/Relawan/PendingClinicalQueue.vue`
- `resources/js/composables/useRelawanDataWorkspace.ts`
- `resources/js/offline/syncFailure.ts`
- `resources/js/offline/recoverAssessmentConflict.ts`
- `app/Domain/Sync/AssessmentSynchronizer.php`
- `app/Http/Controllers/Relawan/RelawanSyncController.php`
- `routes/web.php`
- `tests/Node/syncFailure.test.ts`
- `tests/Node/recoverAssessmentConflict.test.ts`
- `tests/Feature/RelawanSyncContractTest.php`
- Dokumen ini.

## Verifikasi

- Tes kontrak, concurrency dan JSON backend Docker/PostgreSQL rapid_mind_testing:
  26 lulus, 333 assertions, termasuk penambahan dari versi usang, penolakan
  penimpaan, replay, owner scope, GET read-only, dan no-store.
- Tes Node pemulihan encrypted/legacy memeriksa retry eksplisit menggunakan base
  asli, mempertahankan konflik yang tetap ditolak, receipt dan pemeliharaan jawaban.
  Tes pesan error, retry dan pemulihan sesi juga lulus.
- TypeScript, build Vite/PWA, dan git diff --check lulus.
- Belum dilakukan: browser, pemulihan draf pada perangkat pemilik, pengujian
  end-to-end dengan IndexedDB dan jaringan nyata. Transport Node diganti stub;
  bukti itu bukan penerimaan browser.
- Peringatan ukuran chunk dan inlineDynamicImports tetap muncul saat build.

Berikutnya: muat ulang aplikasi, buka Status Data, lalu jalankan pemeriksaan versi.
Jika ada bukti berbeda, jangan menghapus draf atau memaksa retry. Diperlukan review
perbedaan sebelum merancang penyelesaian konflik yang mengubah jawaban.
