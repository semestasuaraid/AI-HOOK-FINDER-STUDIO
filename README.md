# AI HOOK FINDER STUDIO v1.0

Aplikasi web statis untuk membantu kreator menganalisis transkrip video panjang dan mengelola kandidat hook.

## Fitur
- Input URL YouTube dan metadata video.
- Tempel transkrip yang memiliki timestamp.
- Membuat prompt analisis untuk ChatGPT atau Claude.
- Impor hasil AI dalam JSON.
- Menampilkan hingga 20 kandidat hook.
- Skor editorial, timestamp, caption, subtitle, hashtag, dan CTA.
- Ekspor hasil ke CSV.
- Penyimpanan lokal browser.

## Batasan penting
- Aplikasi ini tidak mengunduh video YouTube.
- Aplikasi ini tidak mengambil transkrip YouTube secara otomatis.
- Aplikasi ini tidak memanggil ChatGPT atau Claude API.
- Proses AI dilakukan manual: salin prompt, kirim ke layanan AI, lalu tempel JSON hasilnya.
- Timestamp dan kutipan perlu diverifikasi terhadap video sumber.
- Gunakan konten yang Anda miliki atau yang Anda punya izin untuk olah dan publikasikan.

## Menjalankan lokal
Buka `index.html` di browser modern. Untuk pengalaman terbaik, gunakan hosting statis seperti GitHub Pages.

## Deploy GitHub Pages
1. Buat repository GitHub bernama `AI-HOOK-FINDER-STUDIO`.
2. Unggah `index.html`, `style.css`, `script.js`, dan `README.md` ke root repository.
3. Buka Settings > Pages.
4. Pada Build and deployment, pilih Deploy from a branch.
5. Pilih branch `main` dan folder `/ (root)`.
6. Tekan Save dan tunggu deployment.
7. Buka URL Pages yang ditampilkan GitHub.

## Format JSON hasil AI
Aplikasi menerima objek:
```json
{
  "hooks": [
    {
      "rank": 1,
      "start": "00:12:35",
      "end": "00:13:12",
      "duration": "37 detik",
      "quote": "Kutipan asli",
      "hook": "Hook pembuka",
      "summary": "Ringkasan klip",
      "reason": "Alasan pemilihan",
      "viral_score": 9,
      "retention_score": 8,
      "title": "Judul",
      "caption": "Caption",
      "subtitle": "Subtitle pembuka",
      "hashtags": ["#Podcast", "#Shorts"],
      "cta": "Ajakan bertindak"
    }
  ]
}
```

## Privasi
Transkrip dan hasil disimpan di localStorage browser pada perangkat yang digunakan. Jangan gunakan perangkat bersama untuk materi sensitif. Hapus data browser jika ingin menghapus salinan lokal.
