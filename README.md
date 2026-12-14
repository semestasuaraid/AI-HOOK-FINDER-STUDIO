# AI HOOK FINDER STUDIO v1.4 BETA

Aplikasi statis untuk mengolah transkrip video panjang menjadi kandidat klip. Berjalan di browser Android/desktop melalui GitHub Pages. Tidak membutuhkan API key.

## Fitur
- v1.1: pemecah transkrip panjang dengan timestamp dan prompt per bagian.
- v1.2: validasi timestamp, filter hook mirip, ranking Top 20.
- v1.3: pengaturan target klip, project JSON, Clip Brief TXT, CSV, penyimpanan lokal.
- v1.4: multi-platform optimization prompt, 5-hook rewrite prompt, retention blueprint, subtitle SRT dengan interval perkiraan 2,5 detik, estimasi editorial heuristik, batch TXT/JSON, kalender konten lokal.

## Cara kerja AI
ChatGPT dan Claude dipakai secara manual. Aplikasi menyusun prompt; pengguna menyalin prompt ke AI lalu mengimpor hasil JSON. Aplikasi tidak mengunduh video, mengambil transkrip YouTube secara langsung, atau memotong video.

## Deploy GitHub Pages
1. Ekstrak ZIP.
2. Unggah `index.html`, `style.css`, `script.js`, dan `README.md` ke root repository.
3. Pilih replace/overwrite jika diminta.
4. Commit perubahan.
5. Buka GitHub Pages dan refresh cache browser bila versi lama masih terlihat.

## Catatan
- Subtitle SRT memberi interval 2,5 detik per baris sebagai titik awal, bukan sinkronisasi ucapan otomatis. Koreksi timing di editor video.
- Estimasi klip adalah skor editorial berbasis data input, bukan machine learning atau jaminan performa.
- Data proyek dan kalender disimpan lokal di browser; ekspor JSON untuk backup.
