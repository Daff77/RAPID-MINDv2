# Perluasan kalimat STT SRQ Bahasa Indonesia

Pemilik memilih perluasan cakupan kata/kalimat pengenalan jawaban SRQ. Ini
perluasan aturan interpretasi transkrip final, bukan penggantian model audio.
Baseline: srqQuestions.ts, aturan/interpreter ID dan EN, useSrqResponses,
checkpoint speech coverage/bilingual/reliability 15 November, dan ketentuan
STT/Q17 dalam RAPID_MIND_T0_EMERGENCY_INTERACTION.md.

## Perubahan

Aturan mencocokkan kalimat utuh dengan subjek saya/aku atau konteks kepemilikan
yang eksplisit, bukan mengambil kata gejala dari potongan ucapan. Semua 20 item
mendapat padanan sehari-hari dengan bentuk negatif. Prefix saya/aku mendukung
belakangan ini, akhir-akhir ini, dan kombinasi sering merasa/merasakan.

| SRQ | Contoh yang dikenali sebagai calon YA |
|---|---|
| 1 | Saya mengalami sakit kepala |
| 2 | Selera makan saya berkurang |
| 3 | Saya kesulitan untuk tidur |
| 4 | Saya mudah ketakutan |
| 5 | Tangan saya bergetar |
| 6 | Saya diliputi rasa khawatir |
| 7 | Pencernaan saya terganggu |
| 8 | Saya kesulitan memusatkan pikiran |
| 9 | Saya merasa sedih sekali |
| 10 | Saya menangis lebih sering dari biasanya |
| 11 | Saya tidak bisa menikmati aktivitas sehari-hari |
| 12 | Saya kesulitan menentukan pilihan |
| 13 | Pekerjaan sehari-hari saya terbengkalai |
| 14 | Saya tidak bisa berperan dalam hal yang bermanfaat |
| 15 | Saya kehilangan ketertarikan pada banyak hal |
| 16 | Saya merasa diri saya tidak berharga |
| 17 | Pernyataan eksplisit kepikiran/terpikir untuk mengakhiri hidup; perlu konfirmasi |
| 18 | Saya merasa kelelahan sepanjang hari |
| 19 | Perut saya terasa nyeri |
| 20 | Saya mudah kelelahan |

Contoh negatif seperti “Saya tidak kesulitan menentukan pilihan” dan “Tangan
saya tidak bergetar” dikenali sebagai TIDAK, tanpa membalik negasi. Tidak semua
ungkapan positif SRQ mengandung kata positif: “tidak bisa tidur” adalah keluhan,
sementara “tidak kesulitan tidur” menyangkal keluhan.

## Keselamatan

- Pertanyaan saja, kutipan, laporan orang ketiga, ucapan bersyarat/meragukan,
  serta gejala umum yang tumpang tindih tidak diubah menjadi YA/TIDAK pasti.
- Kalimat tambahan “mungkin tidak”, “saya tidak yakin”, dan sejenisnya setelah
  kecocokan dalam transkrip yang sama menarik kecocokan sebelumnya menjadi
  unresolved. Kecocokan gejala independen lain tetap tersedia. Q17 masuk REVIEW.
- Calon Q17 YA tetap memerlukan konfirmasi eksplisit sebelum persistence;
  pembatalan atau REVIEW tidak menyimpan YA. Tidak ada pembuatan/pengiriman T0.
- Jawaban manual/restored dan empat keadaan SRQ tetap mengikuti kontrol lama.
  Tidak ada perubahan skor, ambang klinis, diagnosis, atau aturan Red Flag.
- Transkrip tidak ditambahkan ke log atau penyimpanan baru. Model Whisper,
  Web Speech, mekanisme offline/sync dan dependensi tetap.
- Perluasan kali ini untuk Bahasa Indonesia. Perilaku Bahasa Inggris yang ada
  diperiksa lewat tes regresi; tidak menambah kamus Inggris baru.

## File tugas

- resources/js/domain/srq/srqSpeechRules.ts
- resources/js/domain/srq/srqTranscriptInterpreter.ts
- tests/Node/srqConversationalExpansion.test.ts
- tests/Node/relawanSrqSafety.test.ts
- Dokumen ini.

## Verifikasi

PASS: 194 tes, nol gagal/skipped, menggunakan:

```bash
node --experimental-strip-types --test --test-isolation=none \
  tests/Node/srqConversationalExpansion.test.ts \
  tests/Node/srqTranscriptInterpreter.test.ts \
  tests/Node/srqSpeechCoverage.test.ts \
  tests/Node/srqEnglishSpeechCoverage.test.ts \
  tests/Node/srqBilingualSpeechLifecycle.test.ts \
  tests/Node/relawanSrqSafety.test.ts
```

Korpus tambahan mencakup 80 contoh dasar positif/negatif, variasi saya/aku,
kapitalisasi/tanda baca, kutipan, pertanyaan, ketidakpastian, konflik, prioritas
manual, serta gate konfirmasi/persistence Q17 pada composable aktual.
PASS: vue-tsc --noEmit, npm run build, git diff --check.

Belum diuji: mikrofon, akurasi audio Whisper/Web Speech, browser/PWA, perangkat
fisik, dan penerimaan klinis. Tes teks tidak membuktikan audio ditranskripsi
akurat. Kalimat di luar aturan masih perlu klarifikasi atau jawaban manual;
tidak ada klaim memahami seluruh bahasa bebas. Tidak ada dependensi dipasang.
Peringatan chunk besar dan inlineDynamicImports build tetap ada.

## Koreksi berdasarkan paragraf pemilik

Paragraf “kepala saya terasa berat Saya tidak pengen nangis saya merasa tidak
senang saya susah memutuskan hal yang sepele tugas sehari-hari terasa lebih lambat
saya merasa cuma merepotkan orang lain” direproduksi dengan interpreter aktual:
sebelum koreksi menghasilkan nol kecocokan. Dua potongan secara terpisah sudah
cocok (Q10 TIDAK dan Q9 YA), tetapi pemisahan gagal karena awalan bukan saya/aku.
Padanan kepala milik pembicara terasa berat, memutuskan hal sepele/sederhana,
dan cuma merepotkan orang lain juga belum terdaftar.

Pemisahan sekarang menerima self-report dengan kepemilikan eksplisit seperti
“kepala saya”, “tangan saya”, dan “tugas sehari-hari saya”. Batas hanya dibuka
setelah klausa lengkap yang dikenal, bukan pemotongan substring bebas. Fragmen
“tugas sehari-hari terasa lebih lambat” dipisahkan sebagai unresolved Q13 karena
pemilik tugas tidak eksplisit; tidak otomatis diubah menjadi YA atau TIDAK.
“Tugas sehari-hari saya terasa lebih lambat” mendukung calon YA, dengan bentuk
negatif sepadan. Guard ucapan orang ketiga, pertanyaan, ketidakpastian dan Q17
tetap diperiksa.

Sesudah koreksi, paragraf persis itu menghasilkan Q1 YA, Q9 YA, Q10 TIDAK,
Q12 YA, Q14 YA, dan Q13 unresolved. Tes juga mencakup kapitalisasi, aku,
negasi, konteks bersyarat, ucapan orang ketiga dan REVIEW Q17 pada paragraf
yang dimulai dengan kepemilikan. Suite final: 196 tes lulus, nol gagal/skipped.
Build, TypeScript dan diff diperiksa kembali. Ini tetap bukti interpretasi teks,
bukan bukti akurasi mikrofon atau browser.

Berikutnya: uji mikrofon dengan ucapan sintetis, mencakup YA/TIDAK, negasi,
kalimat meragukan, koreksi manual, serta pembatalan konfirmasi Q17 tanpa
mengirim laporan T0. Tidak ada commit/push untuk checkpoint ini.
