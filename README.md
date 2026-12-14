# AI HOOK FINDER STUDIO v1.2

Aplikasi web statis untuk membantu kreator menganalisis transkrip video panjang dan mengelola kandidat hook.

## Fitur
- Input URL YouTube dan metadata video.
- Tempel transkrip bertimestamp.
- Long Transcript Processor: pecah transkrip menjadi bagian 8.000, 12.000, atau 16.000 karakter.
- Navigasi bagian dan pembuatan prompt per bagian untuk ChatGPT atau Claude.
- Impor hasil AI dalam JSON dan penggabungan kandidat antarbagian.
- Validasi format timestamp dan urutan waktu mulai/akhir.
- Filter kandidat hook yang mirip berdasarkan kemiripan teks dan tumpang tindih waktu.
- Ranking editorial dan pemilihan maksimal 20 hook terbaik.
- Caption, subtitle, hashtag, CTA, serta ekspor CSV.
- Penyimpanan lokal browser.

## Sistem ranking editorial
Skor editorial dihitung secara lokal, bukan prediksi viral:
- Viral score dari AI: 45%
- Retention score dari AI: 30%
- Kelengkapan materi: 15%
- Timestamp valid: 10%

Ranking Top 20 hanya memasukkan kandidat dengan timestamp yang valid. Periksa kembali timestamp terhadap video asli sebelum mengedit atau memublikasikan.

## Filter kemiripan
Filter mempertahankan kandidat dengan skor editorial lebih tinggi. Kandidat dianggap mirip jika kemiripan token teks mencapai 72% atau rentang timestamp tumpang tindih minimal 82% dari durasi kandidat yang lebih pendek. Ini adalah heuristik lokal dan hasilnya tetap perlu ditinjau manusia.

## Batasan penting
- Aplikasi tidak mengunduh video YouTube.
- Aplikasi tidak mengambil transkrip YouTube secara otomatis.
- Aplikasi tidak memanggil ChatGPT atau Claude API.
- Proses AI tetap manual: salin prompt, kirim ke layanan AI, lalu tempel JSON hasilnya.
- Timestamp dan kutipan harus diverifikasi terhadap video sumber.
- Gunakan konten yang Anda miliki atau yang Anda punya izin untuk olah dan publikasikan.

## Deploy GitHub Pages
Unggah `index.html`, `style.css`, `script.js`, dan `README.md` langsung ke root repository. Ganti file lama dengan file versi ini, lalu commit perubahan. Pastikan GitHub Pages memakai branch `main` dan folder `/ (root)`.

## Format JSON hasil AI
Aplikasi menerima objek dengan properti `hooks` berupa array. Setiap hook idealnya berisi:
`rank`, `start`, `end`, `duration`, `quote`, `hook`, `summary`, `reason`, `viral_score`, `retention_score`, `title`, `caption`, `subtitle`, `hashtags`, dan `cta`.

Contoh timestamp yang diterima: `MM:SS` atau `HH:MM:SS`.

## Privasi
Transkrip dan hasil disimpan di localStorage browser pada perangkat yang digunakan. Jangan gunakan perangkat bersama untuk materi sensitif. Hapus data browser jika ingin menghapus salinan lokal.
