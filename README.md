# Jadwalin — Pengingat Jadwal Mahasiswa

Aplikasi web berbasis **SvelteKit 3 + Svelte 5 (runes)** untuk mengelola jadwal kuliah dan tugas mahasiswa.

## Fitur

1. **CRUD Jadwal/Tugas**
   - Tambah, lihat, edit, dan hapus jadwal.
   - Detail: nama jadwal/mata kuliah, kegiatan, hari/tanggal, jam mulai, jam selesai, lokasi/ruangan, dan kategori.
   - Pencarian, filter (Semua / Hari ini / Mendatang / Bentrok), serta ringkasan statistik.
   - Data disimpan di `localStorage` browser, sehingga tetap ada setelah halaman ditutup.

2. **Deteksi Bentrok Otomatis**
   - Setiap kali menambah atau mengedit jadwal, aplikasi mengecek apakah rentang waktunya bertabrakan dengan jadwal lain pada tanggal yang sama.
   - Peringatan menampilkan daftar jadwal yang bertabrakan lengkap dengan nama, waktu, dan lokasi.
   - Jadwal bentrok juga ditandai pada kartu jadwal, panel agenda, dan filter khusus.
   - Pengguna dapat memaksa menyimpan dengan mencentang konfirmasi bila memang diperlukan.

3. **Pengingat Notifikasi Browser**
   - Tombol aktivasi izin notifikasi dengan penjelasan status (aktif / diblokir / belum aktif).
   - Pengecekan waktu berjalan setiap 15 detik selama halaman terbuka.
   - Notifikasi browser otomatis muncul **15 menit sebelum jadwal dimulai**, disertai **suara peringatan** (Web Audio API).
   - Tuas suara dan tombol notifikasi uji coba tersedia di panel pengingat.
   - Pengingat hanya dikirim sekali per jadwal per sesi/browser (disimpan di `sessionStorage`).

4. **Chatbot Asisten Jadwal**
   - Widget chat siap pakai di pojok kanan bawah.
   - Mengirim konteks seluruh jadwal pengguna (termasuk status bentrok) ke endpoint server `/api/chat`.
   - API key **tidak pernah dikirim ke browser**; dibaca dari environment variable server.
   - Model default: `nvida/nemotron-3-ultra-550b-a55b:free` (sesuai permintaan; dapat di-override lewat `OPENROUTER_MODEL`).
   - Tanpa API key, widget tetap tampil dan menampilkan pesan panduan konfigurasi.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

> Notifikasi browser hanya tersedia di `localhost` atau HTTPS. Halaman harus tetap terbuka agar pengingat real-time berjalan.

## Mengaktifkan chatbot

1. Salin contoh environment:

   ```bash
   cp .env.example .env
   ```

2. Isi kunci OpenRouter:

   ```env
   OPENROUTER_API_KEY=sk-or-v1-....
   ```

3. Jalankan ulang `npm run dev`.

Variabel opsional lain:

| Variable | Default | Fungsi |
| --- | --- | --- |
| `OPENROUTER_MODEL` | `nvida/nemotron-3-ultra-550b-a55b:free` | Ganti model jika ID default tidak tersedia |
| `OPENROUTER_SITE_URL` | `http://localhost:5173` | Header `HTTP-Referer` ke OpenRouter |
| `OPENROUTER_SITE_TITLE` | `Jadwalin` | Header `X-Title` ke OpenRouter |

Jika model default mengembalikan error 404 dari OpenRouter, tentukan model lain di `.env`, misalnya model Nemotron yang tersedia pada akun Anda.

## Validasi

```bash
npm run check   # svelte-check + TypeScript
npm run build   # build produksi
```

## Struktur singkat

```
src/
├── env.ts                         # deklarasi environment variable (SvelteKit 3)
├── routes/
│   ├── +page.svelte               # dashboard utama
│   └── api/chat/+server.ts        # proxy aman ke OpenRouter
└── lib/
    ├── schedule.ts                # utilitas tanggal, jam, dan deteksi bentrok
    ├── notifications.ts           # izin, notifikasi, dan suara peringatan
    ├── stores/schedules.svelte.ts # state reaktif + localStorage
    └── components/                # form, daftar, panel notifikasi, chat, dll.
```
