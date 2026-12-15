# AI HOOK FINDER STUDIO v1.7 BETA

Aplikasi statis untuk membantu mengolah transkrip video panjang menjadi kandidat klip pendek. Berjalan di browser Android/desktop melalui GitHub Pages dan tidak membutuhkan API key.

## Fitur inti
- v1.1–v1.5: pemecah transkrip, prompt analisis manual, validasi timestamp, ranking Top 20, ekspor proyek, subtitle draft, kalender konten, audit kemiripan/konteks, production pack, dan workflow CapCut.
- v1.6: Advanced AI Hook Scoring, Viral Potential Analyzer, Clip Duration Optimizer, Smart Subtitle & Highlight, Multi-Platform Export Presets, Batch Project Manager, dan Quality Control.
- v1.7:
  1. AI Hook Intelligence — evaluasi editorial hook dari teks dan metadata kandidat.
  2. Context-Aware Clip Detection — menandai metadata konteks dan risiko yang belum tersedia.
  3. Smart Viral Ranking — mengurutkan kandidat menggunakan skor editorial heuristik.
  4. Retention Indicator — indikator struktur pembuka, kutipan, payoff, timestamp, dan konteks.
  5. One-Click Production Pack — ekspor JSON metadata dan TXT checklist.
  6. Project Backup & Restore — backup data aktif dan snapshot proyek lokal, serta pemulihan dari file JSON.
  7. Final Clip Audit — audit metadata dan checklist pemeriksaan akhir.

## Cara kerja AI dan batasan
ChatGPT dan Claude digunakan secara manual. Aplikasi menyusun prompt; pengguna menyalin prompt ke AI lalu mengimpor hasil JSON. GitHub Pages tidak mengunduh video, mengambil transkrip YouTube secara otomatis, menilai isi video/audio secara langsung, atau memotong/render video. Fitur analisis v1.6–v1.7 menggunakan teks dan metadata yang sudah dimasukkan atau diimpor. Skor editorial dan retention indicator bukan prediksi viral atau retensi aktual.

Timestamp, kutipan, konteks, subtitle, hak penggunaan, audio, visual, dan hasil akhir wajib diverifikasi pada video asli. Subtitle hasil aplikasi adalah draft dan timing perlu disinkronkan manual. Production Pack adalah brief metadata, bukan video yang sudah dipotong.

## Deploy GitHub Pages melalui Android
1. Ekstrak ZIP.
2. Unggah `index.html`, `style.css`, `script.js`, dan `README.md` ke root repository.
3. Pilih replace/overwrite jika diminta.
4. Commit changes.
5. Buka GitHub Pages dan refresh halaman. Jika versi lama masih terlihat, refresh ulang atau hapus cache situs di Chrome.

## Penyimpanan dan backup
Proyek dan kalender disimpan di browser perangkat ini. Snapshot Batch Project Manager disimpan di localStorage. Gunakan Project Backup & Restore v1.7 untuk membuat file backup JSON dan simpan salinannya di perangkat atau Drive. Menghapus data situs/browser dapat menghapus data lokal.

## Catatan kompatibilitas
Gunakan browser modern dengan JavaScript aktif. Aplikasi berjalan sebagai situs statis; tidak ada backend, API key, atau pemanggilan AI otomatis.
