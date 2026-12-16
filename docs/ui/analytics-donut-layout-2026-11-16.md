# Tata letak donut Admin Analytics

Permintaan: perbaiki donut dan legenda yang tumpang tindih pada `/admin/analytics`.
Screenshot pemilik menjadi bukti awal. Nilai distribusi dan makna kategori tetap.

Perubahan di `resources/js/Pages/Admin/Analytics.vue`:

- Panel memakai min-width: 0 agar grafik tidak memaksa lebar grid.
- Tinggi grafik/empty state menjadi 320 px untuk ruang legenda multibaris.
- ECharts memisahkan viewport seri dari legenda: ruang bawah 40 px untuk grafik
  lebar, 64 px untuk lebar sampai 360 px, dan 112 px untuk lebar sampai 200 px.
  Media default mengembalikan ruang 40 px saat grafik diperlebar lagi.
- Radius dan pusat donut dihitung dalam viewport seri tersebut. Legenda tetap
  di tengah bawah, ikon 12 px, teks 12 px Slate 600, dengan jarak item 12 px.
- Data, warna T0–T3, tooltip, klik legenda, backend dan perhitungan tidak diubah.

Impeccable/Anti Slop diterapkan sebagai penyempurnaan mode Operate berdasarkan
DESIGN.md: ruang memisahkan informasi, warna tetap bermakna, tidak ada dekorasi
baru. Tidak ada dependensi dipasang.

Verifikasi:

- PASS: build Vite/PWA, vue-tsc --noEmit, git diff --check.
- PASS: konfigurasi renderCharts dari source aktual dijalankan menggunakan
  ECharts SVG SSR dengan label locale aktual. Delapan kombinasi: lebar grafik
  180/220/280/420 px, masing-masing ID/EN, tinggi 320 px. Bounding box legenda
  berada di dalam grafik, tidak menabrak lingkaran, gap minimal terukur 32.48 px.
  Nilai distribusi pemeriksaan memakai data sintetis in-memory; database tidak
  ditulis. Ini pengujian geometri renderer, bukan browser/E2E.
- Artefak sementara: `/tmp/rapid-mind-analytics-donut-en.svg` dan `-id.svg`;
  runner pemeriksaan `/tmp/rapid-mind-donut-layout-check.mjs`.
- Browser: percobaan profil Chrome Windows terisolasi tidak berhasil tersambung
  ke CDP dari WSL. Tidak ada tangkapan layar baru atau klaim browser PASS.
- Belum diperiksa: tampilan browser nyata, klik legenda, dan pembesaran teks.
- Peringatan build ukuran chunk/inlineDynamicImports tetap ada.

File tugas ini: halaman Analytics dan dokumen ini. Perubahan sinkronisasi serta
pembersihan database yang sudah ada sebelumnya dipertahankan.

Berikutnya: muat ulang `/admin/analytics` dan review visual pada lebar desktop
dan mobile, termasuk saat sidebar berubah dan label Inggris dipakai.
