# RAPID-MIND

**Pendamping kerja lapangan untuk respons kesehatan jiwa saat bencana.** Relawan mencatat kondisi penyintas, tenaga kesehatan memverifikasi kasus, dan Admin mengoordinasikan sumber daya posko. Ketiganya bekerja di satu aplikasi web. Keputusan klinis tetap berada pada tenaga kesehatan.

[Galeri layar](#galeri-layar) · [Menjalankan aplikasi](#menjalankan-aplikasi) · [Panduan penggunaan](#panduan-penggunaan) · [Arsitektur](#arsitektur) · [Bukti dan batas demo](#bukti-dan-batas-demo)

## Galeri layar

**Healthcare · Pusat Triase & Kedaruratan Medis.** Pilih laporan di panel kiri untuk membuka rincian kasus di kanan. Contoh ini menunjukkan antrean kosong.

![Antrean darurat Healthcare dengan ringkasan, filter, dan panel detail kasus](docs/preview/healthcare-triase.png)

| Masuk ke aplikasi | Admin · Kebutuhan & Logistik |
| --- | --- |
| [![Formulir masuk RAPID-MIND](docs/preview/masuk.png)](docs/preview/masuk.png) | [![Daftar kebutuhan bantuan per posko dan prioritas alokasi](docs/preview/admin-logistik.png)](docs/preview/admin-logistik.png) |
| Satu pintu masuk untuk ketiga peran. | Bandingkan kebutuhan posko dan lihat bantuan yang masih kurang. |

<details>
<summary><strong>Relawan · Lihat tampilan ponsel Buku Saku Digital PFA</strong></summary>

<p>Tab Look, Listen, dan Link membagi panduan pendampingan menjadi tiga tahap. Tombol T0 Darurat dapat dijangkau dari halaman ini.</p>
<img src="docs/preview/relawan-pfa.png" width="320" alt="Buku Saku Digital PFA dengan tab Look terbuka dan tombol T0 Darurat">

</details>

Tangkapan Chrome, 16 Desember 2026. Layar masuk berasal dari Nginx lokal. Tiga layar peran memakai komponen Vue dari build proyek dengan data sintetis terisolasi. Banner status Healthcare dan Relawan menunjukkan layanan realtime dan persiapan offline yang tidak tersambung dalam sesi pratinjau. Tampilan ponsel memakai viewport Chrome desktop yang diperkecil.

## Menjalankan aplikasi

**Untuk lingkungan yang sudah disiapkan**, aktifkan Docker, lalu jalankan perintah berikut dari akar repositori di Linux atau WSL. Buka [halaman masuk lokal](http://localhost:8080/login) setelah layanan berjalan.

```bash
docker compose up -d
docker compose ps
```

<details>
<summary><strong>Instalasi pertama pada lingkungan demo baru</strong></summary>

1. Siapkan Docker Compose serta Node.js dan npm yang kompatibel dengan Vite 8. Compose menyediakan PHP 8.4, Composer, dan PostgreSQL/PostGIS. Pemilik proyek menjalankan instalasi dependensi berikut.

   ```bash
   cp -n .env.example .env
   docker compose build
   docker compose up -d postgres app
   docker compose exec -T app composer install
   ```

2. Atur `APP_URL=http://localhost:8080`, `DB_CONNECTION=pgsql`, `DB_HOST=postgres`, dan `INERTIA_DEVTOOLS_ENABLED=false` pada `.env` lokal. Untuk demo enkripsi pada alamat itu, atur `OFFLINE_ENCRYPTION_DEMO_ORIGINS=http://localhost:8080`. Pastikan app key Reverb pada server dan frontend cocok sebelum membangun aset. Simpan kredensial di luar Git.
3. Pada instalasi baru, buat masing-masing kunci **hanya jika nilainya masih kosong**. Pertahankan kunci lingkungan yang sudah digunakan.

   ```bash
   docker compose exec -T app php artisan key:generate
   docker compose exec -T app php artisan jwt:secret
   ```

4. Setelah pemilik memverifikasi database tujuan dan menyetujui migrasi, siapkan skema, bangun frontend, lalu nyalakan layanan.

   ```bash
   docker compose exec -T app php artisan migrate
   npm ci
   npm run build
   docker compose up -d queue scheduler reverb nginx
   docker compose ps
   ```

5. Masuk dengan akun sintetis yang sudah disiapkan. Migrasi menyiapkan skema. Demo lintas peran juga memerlukan akun, posko, dan fasilitas yang saling terhubung. Untuk lingkungan kosong, ikuti [prosedur fixture kompetisi](docs/checkpoints/competition-fixture-preparation.md) dan [pemetaan akun demo](docs/checkpoints/competition-demo-accounts.md).

</details>

## Panduan penggunaan

Untuk mengikuti satu kasus sintetis dari awal sampai akhir, pakai **profil browser terpisah** untuk Relawan, Healthcare, dan Admin. Pilih Relawan yang poskonya terhubung ke fasilitas Healthcare peserta demo.

### Relawan — mendampingi dan mencatat

1. Masuk saat terhubung. Buka **PFA** untuk membaca panduan *Look, Listen, Link*. Sebelum bekerja tanpa jaringan, tunggu persiapan offline perangkat selesai. Pada profil yang didukung, aplikasi menyiapkan kunci enkripsi perangkat secara otomatis.
2. Buka **Asesmen**, mulai asesmen atau lanjutkan draf. Isi konteks dan identitas penyintas sesuai informasi yang tersedia. Jika komunikasi verbal terbatas, pilih alasan observasi yang sesuai. Beberapa alasan dapat dipilih dan opsi lainnya dapat diberi penjelasan.
3. Isi **SRQ-20**, lanjutkan ke faktor risiko dan fungsi harian, lalu tinjau jawaban. Sistem membedakan *ya*, *tidak*, *tidak jelas*, dan *belum dijawab*. Konfirmasikan jawaban “Ya” pada pertanyaan 17 sebelum menyimpan. Jika saran suara keliru atau tidak tersedia, gunakan isian manual.
4. Baca **Rekomendasi Sistem** bila jawaban memenuhi syarat perhitungan. Jawaban wajib yang belum pasti menahan skor definitif. Observasi nonverbal menjadi konteks bagi Healthcare tanpa menambah skor.
5. Periksa antrean pengiriman. Draf atau laporan yang tersimpan di perangkat masih dapat menunggu jaringan. Setelah tersambung, periksa penerimaan server. Bila ada konflik versi, buka rincian konflik dan tinjau draf yang tertahan.

**T0 Darurat tersedia tanpa menunggu asesmen selesai.** Buka panel untuk membaca panduan bantuan. Untuk membuat laporan, isi informasi yang tersedia, verifikasi secara eksplisit, lalu lakukan tindakan kirim terakhir. Laporan T0-Suspect dan operasi pengiriman prioritas tinggi disimpan bersama. Ketiadaan jaringan, GPS, atau identitas lengkap tetap memungkinkan pencatatan lokal pada perangkat yang siap. “Diterima sistem” menandai penerimaan server. Tindakan Healthcare dicatat tersendiri.

### Healthcare — memverifikasi dan menindaklanjuti

1. Masuk dengan akun fasilitas tujuan. Pada **Triase & Kedaruratan**, pilih laporan dalam cakupan akses dan catat penerimaannya oleh petugas.
2. Periksa konteks lapangan dan hasil asesmen, lalu lakukan verifikasi sekunder. Catat keputusan klinis berupa konfirmasi T0 atau penurunan ke T1, T2, atau T3 dengan alasan. Laporan asli Relawan tetap dapat diaudit.
3. Buka **Validasi Asesmen** untuk meninjau asesmen dalam cakupan fasilitas atau kasus. Gunakan **Rekam Medis Pasien** untuk membaca riwayat yang diizinkan.
4. Jika diperlukan rujukan, catat keputusan dan tujuan di alur rujukan. Pantau tindak lanjut melalui **Pemantauan Rujukan**. Penugasan Dispatch internal dicatat terpisah dari klasifikasi klinis. Kontak kendaraan dan penjemputan fisik memerlukan bukti operasional tersendiri.

### Admin — mengoordinasikan operasi

| Kebutuhan | Halaman dan tindakan |
| --- | --- |
| Memantau wilayah | Buka ringkasan, analitik, atau peta marker untuk melihat distribusi dan konteks operasional. Perhatikan sumber dan label setiap angka. |
| Menyiapkan tim | Kelola posko dan penempatan Relawan, organisasi faskes, serta akun pengguna sesuai kewenangan. |
| Mengalokasikan bantuan | Buka **Kebutuhan & Logistik**, pilih posko dan kategori, periksa kebutuhan tersisa, lalu catat alokasi. |

Penghitungan kasus resmi memerlukan hasil validasi Healthcare, deduplikasi, serta atribusi wilayah dan waktu yang jelas. Sebagian agregat Admin saat ini belum memenuhi kontrak tersebut. [Ketentuan pelaporan Admin](docs/RAPID_MIND_ADMIN_WORKSPACE.md)

## Arsitektur

Browser memuat halaman Vue melalui Inertia dari satu aplikasi Laravel. Saat jaringan lapangan terputus, penyimpanan lokal mempertahankan pekerjaan Relawan sampai server dapat menerima kiriman. Realtime memberi tahu petugas tentang perubahan dalam cakupan aksesnya.

```mermaid
flowchart LR
    R["Relawan · Vue / PWA"] --> L["IndexedDB terenkripsi + outbox"]
    L -->|Sinkronisasi| N["Nginx"]
    H["Healthcare · Vue"] --> N
    A["Admin · Vue"] --> N
    R -->|Navigasi online| N
    N --> APP["Laravel · Inertia / API"]
    APP --> DB[("PostgreSQL + PostGIS")]
    APP --> RV["Reverb"]
    RV -->|Echo melalui Nginx| H
```

| Lokasi | Tanggung jawab |
| --- | --- |
| [routes](routes), [app/Http](app/Http) | Rute web/API, sesi, otorisasi, dan akses kasus/fasilitas. |
| [app/Domain](app/Domain), [app/Models](app/Models), [database](database) | Aturan asesmen, triase, sinkronisasi dan Healthcare, model Eloquent, skema, dan fixture. |
| [resources/js](resources/js) | Halaman Vue per peran, layout, komponen bersama, serta antarmuka peta MapLibre dan grafik ECharts. |
| [offline](resources/js/offline), [pwa](resources/js/pwa), [relawan](resources/js/relawan) | Dexie/IndexedDB, kontinuitas perangkat, service worker, dan navigasi lapangan. |
| [compose.yaml](compose.yaml), [docker/php](docker/php), [nginx](nginx) | Aplikasi, database, Nginx, worker antrean, scheduler, dan Reverb. |
| [tests](tests), [checkpoints](docs/checkpoints), [ui](docs/ui) | Tes otomatis, bukti penerimaan per skenario, dan catatan perubahan antarmuka. |

## Bukti dan batas demo

| Area | Hasil yang pernah dicatat |
| --- | --- |
| Healthcare dan realtime | Sepuluh skenario browser lokal menguji transisi T0 dan frame WebSocket Reverb pada kasus sintetis. [Checkpoint 13 November](docs/checkpoints/healthcare-t0-realtime-acceptance-2026-11-13.md) |
| Asesmen saat jaringan putus | Tujuh skenario Chrome mencakup asesmen offline, penerimaan server, dan konflik versi pada viewport ponsel. [Checkpoint 15 November](docs/ui/offline-reconnect-browser-2026-11-15.md) |
| Enkripsi dan data lama | Implementasi memakai kunci perangkat AES-256-GCM non-ekstraktabel. Pekerjaan baru dapat diisolasi dari penyimpanan lama. Pemulihan data lama memerlukan prosedur tersendiri. [Keputusan kunci perangkat](docs/checkpoints/device-managed-relawan-2026-11-15.md) · [Desain penyimpanan](docs/RAPID_MIND_OFFLINE_SECURITY_DESIGN.md) |

Baseline 10 November masih menyebut passphrase dan penguncian saat berpindah aplikasi. Keputusan perangkat tanggal 15 November mengubah perilaku tersebut untuk alur baru. Bukti di tabel berlaku untuk skenario dan tanggal masing-masing. Penerimaan menyeluruh C2/C3, pengujian ponsel fisik, dan keamanan produksi belum dapat disimpulkan dari hasil itu.

**Jika demo terhenti**

- **Halaman masuk tidak terbuka.** Periksa `docker compose ps`, status sehat PostgreSQL, dan port Nginx. Gunakan alamat localhost yang sama selama demo.
- **Persiapan offline gagal.** Periksa origin yang diizinkan, login online, serta kesiapan service worker dan aset build. Pertahankan profil browser bila ada draf atau antrean yang belum terkirim.
- **Laporan belum tampak di Healthcare.** Periksa penerimaan server pada sisi Relawan, cakupan fasilitas akun Healthcare, dan kondisi Reverb. Penerimaan laporan, pemberitahuan realtime, dan keputusan klinis memiliki status terpisah.

## Bacaan lanjutan

- **Alur dan layar** — [Inventaris layar](docs/RAPID_MIND_FINAL_SCREEN_INVENTORY_IMPLEMENTATION_HANDOFF.md), [Relawan](docs/RAPID_MIND_RELAWAN_SHELL_NAVIGATION.md), [T0 Darurat](docs/RAPID_MIND_T0_EMERGENCY_INTERACTION.md), [Healthcare](docs/RAPID_MIND_HEALTHCARE_WORKSPACE.md), [rujukan dan Dispatch](docs/RAPID_MIND_REFERRAL_RESPONSE_INTERACTION.md).
- **Implementasi dan desain** — [Rencana teknis](docs/RAPID_MIND_TECHNICAL_PLAN.md), [baseline 10 November](docs/CURRENT_IMPLEMENTATION.md), [katalog desain](public/design-system.html), [aturan kontribusi](AGENTS.md).
- **Verifikasi dan serah terima** — [Ledger pengujian](docs/workflow-verification.md), [handoff P0](P0-HANDOFF.md), [pemulihan konflik draf](docs/ui/sync-conflict-recovery-2026-11-16.md). Untuk data awal demo, gunakan fixture sintetis yang telah disetujui untuk lingkungan tujuan.
