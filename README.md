# AI HOOK FINDER STUDIO v1.5 BETA

Aplikasi statis untuk membantu mengolah transkrip video panjang menjadi kandidat klip pendek. Berjalan di browser Android/desktop melalui GitHub Pages dan tidak membutuhkan API key.

## Fitur
- v1.1: pemecah transkrip panjang dengan timestamp dan prompt per bagian.
- v1.2: validasi timestamp, filter hook mirip, ranking Top 20.
- v1.3: pengaturan target klip, project JSON, Clip Brief TXT, CSV, penyimpanan lokal.
- v1.4: multi-platform optimization prompt, 5-hook rewrite prompt, retention blueprint, subtitle SRT interval perkiraan, estimasi editorial, batch TXT/JSON, kalender konten lokal.
- v1.5: YouTube Transcript Assistant prompt, Smart Timestamp Analyzer, seleksi kandidat otomatis dari hasil impor, deteksi kemiripan/konteks heuristik, AI Clipper Master Prompt, 20-Clip Production Pack JSON, dan CapCut Workflow TXT.

## Cara kerja AI dan batasan
ChatGPT dan Claude digunakan secara manual. Aplikasi menyusun prompt; pengguna menyalin prompt ke AI lalu mengimpor hasil JSON. GitHub Pages tidak mengunduh video, mengambil transkrip YouTube secara otomatis, menilai isi video/audio secara langsung, atau memotong video. Automatic Clip Selection hanya merangking kandidat yang sudah diimpor. Timestamp, kutipan, konteks, hak penggunaan, dan hasil akhir wajib diverifikasi pada video asli. Skor editorial bukan prediksi viral.

## Deploy GitHub Pages melalui Android
1. Ekstrak ZIP.
2. Unggah `index.html`, `style.css`, `script.js`, dan `README.md` ke root repository.
3. Pilih replace/overwrite jika diminta.
4. Commit changes.
5. Buka GitHub Pages dan refresh halaman. Jika versi lama masih terlihat, lakukan refresh ulang atau hapus cache situs di Chrome.

## Penyimpanan
Proyek dan kalender disimpan di browser perangkat ini. Ekspor JSON secara berkala untuk backup. Production Pack adalah brief metadata, bukan hasil video yang sudah dipotong.
