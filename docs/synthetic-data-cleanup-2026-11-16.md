# Pembersihan data sintetis Admin — 16 November 2026

Pemilik meminta penghapusan data sintetis dan menegaskan hanya data sintetis yang
dihapus. Operasi dijalankan pada localhost Docker/PostgreSQL `rapid_mind` dalam
environment `local`, tanpa reset database atau migrasi.

## Kriteria dan batas

- Akun teknis hanya dipilih jika nama **dan** email cocok dengan pola pembuat
  fixture `SINTETIS-NGROK-T0` / `SINTETIS-RECONNECT`, tag UUID pendek, peran nama
  relawan/healthcare, dan domain `example.invalid`. Pola sumber NGROK tersedia di
  `tests/Browser/ngrokT0.browser.mjs` dan `assessmentHydration.browser.mjs`;
  fixture reconnect tercatat di `docs/ui/offline-reconnect-browser-2026-11-15.md`.
- Organisasi uji hanya dipilih berdasarkan pola marker lengkap yang sama.
- Kasus/pasien kompetisi dipilih dengan ID deterministik `FixtureDefinition`.
  ID `DispatchDemoSeeder` dan konstanta ID `DemoSeeder` juga diperiksa.
- Pasien teknis dari akun uji dan dua pola label eksplisit `[SINTETIS]` uji
  online turut dipilih. Relasi kasus, rujukan, respons, dan jawaban ikut dihapus.
- Nama biasa, label `test` saja, keanggotaan akun demo utama, dan tanggal pembuatan
  tidak digunakan sebagai alasan penghapusan. Record yang belum dapat dibuktikan
  sintetis tetap dipertahankan.
- Enam akun utama, satu wilayah, tiga Posko, dan dua Faskes utama dipertahankan.

## Eksekusi dan bukti

Script pemeliharaan sekali pakai berada di `/tmp/rapid-mind-synthetic-cleanup.php`.
Dry run dilakukan dahulu. Eksekusi menggunakan transaksi, lock tabel dan batas
waktu lock, pemeriksaan relasi FK, hitungan delete yang harus tepat, serta hash
seluruh record di luar sasaran sebelum/sesudah. Tidak ada cascade di luar sasaran
yang diizinkan. Audit lama dipertahankan; relasi actor akun uji mengikuti FK
SET NULL dan link asal disertakan dalam cadangan. Satu audit cleanup ditambahkan.

Cadangan berisi record sasaran, bukan dump seluruh database, memakai AES-256-GCM
dan round-trip dekripsi terverifikasi sebelum delete. Direktori privat mode 0700;
file terenkripsi dan kunci mode 0600. Keduanya diabaikan Git:

`storage/app/private/maintenance/synthetic-cleanup-20261116-062622-191bd6e7/`

Jangan publikasikan file cadangan atau kuncinya.

| Record | Dihapus | Tersisa |
|---|---:|---:|
| Akun uji teknis | 84 | 6 akun utama |
| Wilayah uji | 42 | 1 |
| Posko uji | 42 | 3 |
| Faskes uji | 42 | 2 |
| Pasien sintetis teridentifikasi | 30 | 14 |
| Asesmen sintetis | 33 | 17 |
| Darurat sintetis | 47 | 10 |
| Rujukan sintetis | 6 | 0 |
| Dispatch sintetis | 3 | 0 |

Relasi yang dihapus: 429 SRQ, 80 risk, 48 function, 16 triage, 5 validasi,
8 verifikasi darurat, 5 case shares, 3 riwayat rujukan, dan 6 riwayat dispatch.

PASS: dry run ulang menghasilkan nol sasaran pada semua tabel. Hash record di
luar sasaran identik. Nol asesmen yatim. Audit cleanup tercatat. Tidak ada
dependensi dipasang atau source aplikasi diubah untuk operasi ini. Dokumen ini
adalah satu-satunya file repo baru dari tugas cleanup; perubahan sinkronisasi
yang sudah ada sebelumnya tidak diubah oleh operasi cleanup.

## Batas verifikasi dan langkah berikutnya

Browser Admin belum diperiksa langsung. Database server yang dibersihkan;
IndexedDB, cache browser, jobs, dan file bukti pengujian tidak dihapus. Data lokal
yang belum terkirim tidak boleh dihapus sembarangan dan dapat dikirim kemudian.
Seeder tidak dijalankan; menjalankan seeder demo lagi dapat membuat data contoh
kembali. Marker audit fixture kompetisi tetap dipertahankan untuk sejarah audit;
ini bukan penghapusan/instalasi ulang fixture atau bukti fixture lengkap.

Langkah berikutnya: muat ulang Admin untuk membaca agregat database terbaru.
Jika ada record tersisa yang juga sintetis, identifikasi provenance/ID spesifik
sebelum penghapusan berikutnya. Tidak ada klaim bahwa seluruh record tersisa
adalah data nyata.
