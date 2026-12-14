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

5. **Panel Login & Pengaturan Akun Admin**
   - Autentikasi email/password memakai **Better Auth** dengan penyimpanan **MySQL/MariaDB** lewat **Prisma ORM**.
   - Halaman `/login` menjadi satu-satunya pintu masuk; pendaftaran publik dinonaktifkan.
   - Panel utama dan API chatbot menolak permintaan dari pengunjung yang belum login sebagai admin.
   - Satu akun admin dibuat lewat seed script; kata sandinya disimpan di `.env` (tidak di-commit).
   - Halaman `/pengaturan` (tombol di header) untuk mengubah nama, email (tanpa verifikasi), dan password.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`. Tanpa login, halaman tersebut akan otomatis dialihkan ke `/login`.

## Menyiapkan login (MySQL + Prisma + Better Auth)

1. Pastikan MySQL/MariaDB berjalan, lalu buat database kosong, misalnya `jadwalin`.
2. Isi `.env` (salin dari `.env.example` jika belum ada):

   ```env
   DATABASE_URL=mysql://root@localhost:3306/jadwalin
   BETTER_AUTH_SECRET=<rahasia-acak>
   BETTER_AUTH_URL=http://localhost:5173
   ADMIN_EMAIL=admin@jadwalin.local
   ADMIN_PASSWORD=<password-admin>
   ```

   `BETTER_AUTH_SECRET` bisa dibuat dengan `openssl rand -base64 32`.

   **Memakai database external:** isi `DB_HOST`, `DB_PORT`, `DB_USER`,
   `DB_PASSWORD`, `DB_NAME`, dan set `DB_SSL=true` bila provider mewajibkan
   SSL/TLS. Selama `DB_HOST` diisi, nilai `DATABASE_URL` diabaikan.
   Alternatifnya, isi `DATABASE_URL` langsung dengan connection string dari
   penyedia database:

   ```env
   DATABASE_URL=mysql://user:password@host-provider:3306/jadwalin
   ```

   URL koneksi disusun di `src/lib/server/database-url.ts` dan dipakai oleh
   Prisma CLI (`prisma7.config.ts`) maupun Prisma Client (`src/lib/prisma.ts`).
3. Buat tabel, client Prisma, dan akun admin:

   ```bash
   npm run db:generate
   npm run db:migrate -- --name init
   npm run db:seed
   ```

4. Buka `http://localhost:5173/login` dan masuk dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD` dari `.env`.

`npm run db:seed` aman dijalankan ulang: akun admin yang sama akan diperbarui (misalnya setelah mengganti `ADMIN_PASSWORD`). Endpoint `/api/auth/sign-up/email` sengaja dinonaktifkan, sehingga tidak ada pendaftaran publik.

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
├── hooks.server.ts                # mount Better Auth + isi session ke event.locals
├── routes/
│   ├── +page.server.ts            # pengaman panel utama (admin only)
│   ├── +page.svelte               # dashboard utama + tombol keluar/pengaturan
│   ├── login/+page.svelte         # halaman login
│   ├── pengaturan/+page.svelte    # ganti nama, email, dan password
│   └── api/chat/+server.ts        # proxy aman ke OpenRouter (admin only)
└── lib/
    ├── server/auth.ts             # konfigurasi Better Auth + Prisma adapter
    ├── auth-client.ts             # klien Better Auth untuk browser
    ├── prisma.ts                  # Prisma Client + driver adapter MySQL/MariaDB
    ├── schedule.ts                # utilitas tanggal, jam, dan deteksi bentrok
    ├── notifications.ts           # izin, notifikasi, dan suara peringatan
    ├── stores/schedules.svelte.ts # state reaktif + localStorage
    └── components/                # form, daftar, panel notifikasi, chat, dll.

prisma/
├── schema.prisma                  # model User/Session/Account/Verification
├── seed.ts                        # membuat/memperbarui akun admin
└── migrations/                    # migrasi SQL yang sudah diterapkan
```

5. ## **Demo**
   
   1. Login
      <img width="1366" height="744" alt="login" src="https://github.com/user-attachments/assets/93da8b07-434d-462b-981e-d602d07666c6" />

      
   2. Dashboard
     <img width="1365" height="737" alt="dashboard" src="https://github.com/user-attachments/assets/c21bd5d5-104a-4663-961d-4a21e1066d6a" />

      
   3. Pengaturan
      <img width="1542" height="1718" alt="localhost_5173_pengaturan" src="https://github.com/user-attachments/assets/88657a30-2225-457b-b199-da9599f6c207" />

   *note, vidio saya up ke yt karna size terlalu besar
   
   4. Vidio : https://youtu.be/s7IeEjDnWO0 
   
## Penjelasan Alur kerja
Video demo dimulai dari halaman utama aplikasi Jadwalin yang menampilkan sapaan kepada pengguna beserta ringkasan agenda kuliah dan tugas, lalu memperlihatkan proses autentikasi dengan menekan tombol Keluar di pojok kanan atas. Setelah diarahkan ke halaman login bertajuk "Selamat datang kembali", pengguna memasukkan alamat email mahasiswa terdaftar beserta kata sandi dan menekan tombol Masuk yang berubah menjadi status Memeriksa... sebelum kembali masuk ke halaman utama dashboard.

Pada tampilan dashboard utama, terlihat kartu statistik real-time yang merangkum Total Jadwal, jadwal Hari Ini, jadwal Akan Datang, dan jumlah Jadwal Bentrok, diikuti bagian Daftar Jadwal di sisi kiri serta panel Pengingat Notifikasi dan Agenda Hari Ini di sisi kanan. Dalam demo ini diperlihatkan pula cara menghapus jadwal lama satu per satu hingga daftar kosong, kemudian menggunakan tombol Muat data contoh untuk mengisi ulang tiga contoh jadwal kuliah, tugas, dan rapat himpunan—di mana dua jadwal pertama otomatis terdeteksi saling bertabrakan jamnya dan ditandai label merah Bentrok. Pengguna juga menguji fitur notifikasi browser melalui tombol Kirim notifikasi uji coba dengan opsi suara peringatan aktif agar pengingat muncul 15 menit sebelum acara dimulai.

Selanjutnya, demo menunjukkan alur penambahan agenda baru melalui tombol + Tambah Jadwal yang membuka jendela formulir pengisian Nama Jadwal, Kegiatan (zoom), Kategori (Lainnya), Hari / Tanggal (Sabtu, 19 Desember 2026), Jam Mulai (10.00) hingga Jam Selesai (12.00), serta Lokasi (rumah). Selama proses pengisian waktu berlangsung, sistem secara otomatis mengecek tabrakan jadwal dan menampilkan notifikasi hijau bertuliskan "Tidak ada jadwal yang bertabrakan pada waktu ini" sebelum jadwal baru tersebut disimpan dan langsung muncul pada daftar jadwal maupun ringkasan Jadwal Terdekat.

Setelah jadwal tersimpan, demo beralih ke fitur chatbot Asisten Jadwal melalui ikon pesan di pojok kanan bawah layar. Pengguna mengetikkan perintah "rekap semua jadwal", lalu asisten AI membalas dengan merangkum seluruh empat agenda yang tersimpan secara terurut lengkap dengan hari, tanggal, jam, lokasi, kategori, serta status bentroknya. Di bagian akhir balasan, AI juga memberikan catatan penting mengenai dua jadwal yang bertabrakan di hari yang sama dan menyarankan pengguna untuk menyesuaikan ulang waktunya dengan dosen atau kelompok.

Menjelang akhir video, pengguna membuka halaman Pengaturan Akun melalui tombol di navigasi atas yang menampilkan formulir pengelolaan identitas akun. Halaman ini menyediakan fitur Ubah Nama & Email yang langsung berlaku tanpa perlu verifikasi ulang, serta fitur Ubah Password (minimal 8 karakter) yang secara otomatis mencabut sesi aktif di perangkat lain demi keamanan sebelum pengguna kembali ke halaman utama dashboard.



