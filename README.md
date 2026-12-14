# AI HOOK FINDER STUDIO v1.3 BETA

Aplikasi web statis untuk menganalisis transkrip video panjang dan mengelola kandidat klip. Dibangun untuk GitHub Pages dan penggunaan Android.

## Fitur v1.3
- Semua fitur v1.2 dipertahankan: Long Transcript Processor, pembagian transkrip 8.000 / 12.000 / 16.000 karakter, navigasi bagian, impor kandidat gabungan, validasi timestamp, filter kemiripan, ranking Top 20, CSV, dan penyimpanan lokal.
- AI Video Clip Intelligence: pengaturan platform, target audiens, niche, durasi klip, bahasa output, dan gaya editing. Pengaturan ini dimasukkan ke prompt ChatGPT / Claude.
- Prompt meminta analisis jenis momen, pemicu emosi, visual pembuka, catatan editing, B-roll opsional, konteks sumber, risiko verifikasi, dan kecocokan platform.
- Kartu hasil menampilkan field intelligence tambahan jika tersedia.
- Export Clip Brief TXT.
- Simpan / buka proyek JSON untuk backup dan pemindahan proyek antar perangkat.
- CSV mencakup field intelligence tambahan.

## Batasan
- Tidak mengunduh video YouTube dan tidak mengambil transcript otomatis.
- Tidak terhubung ke ChatGPT / Claude API. Proses AI tetap manual: buat prompt, salin ke layanan AI, lalu impor JSON.
- AI hanya dapat menganalisis teks transkrip yang ditempel. Saran visual/B-roll adalah arahan editorial, bukan pengamatan frame video.
- Skor editorial bukan prediksi pasti viral. Timestamp dan kutipan harus dicek terhadap video asli.
- Gunakan konten yang Anda miliki atau berizin.

## Deploy Android ke GitHub Pages
1. Unduh ZIP ini dan ekstrak menggunakan aplikasi pengelola ZIP di Android.
2. Buka repository GitHub `AI-HOOK-FINDER-STUDIO`.
3. Unggah `index.html`, `style.css`, `script.js`, dan `README.md` langsung ke root repository.
4. Jika GitHub meminta konfirmasi, pilih commit perubahan ke branch `main`.
5. Tunggu GitHub Pages selesai deploy, lalu buka situs dan refresh.
6. Untuk menghindari cache lama di Chrome Android, lakukan refresh; bila masih versi lama, buka tab Incognito.

## Data & privasi
Data disimpan di localStorage browser pada perangkat ini. Gunakan tombol SIMPAN PROYEK JSON untuk membuat backup. Jangan gunakan perangkat bersama untuk data sensitif.
