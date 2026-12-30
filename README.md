# Konserin

Konserin adalah aplikasi web untuk melihat dan mengelola jadwal konser musik lokal maupun internasional di Indonesia. Frontend menggunakan React dan Vite, sedangkan backend menyediakan REST API dengan NestJS. Data konser disimpan secara permanen di PostgreSQL menggunakan Prisma ORM.

## Demo untuk dosen

Buka [Konserin sebagai tamu](http://localhost:5173/#tamu) di komputer yang menjalankan aplikasi. Untuk membagikan demo ke perangkat lain, tambahkan `/#tamu` pada alamat frontend yang sudah di-deploy. Tautan ini tidak berisi token. Jika sudah ada sesi di tab tersebut, akun aktif tetap digunakan.

Pilihan **Tamu** tersedia di beranda. Tombol **Masuk sebagai tamu** pada formulir login juga bisa dipakai dari Tambah Konser, Konser Saya, atau Asisten AI tanpa mengisi email dan kata sandi. Draf pencarian tetap tersedia.

- `POST /auth/guest` membuat akun sementara dengan email dan kata sandi acak di backend. Browser hanya menerima sesi JWT dan info tampilan akun. Sesi bertahan saat halaman dimuat ulang di tab yang sama, maksimal 24 jam. Logout atau menutup tab menghilangkan akses lewat tab itu.
- Tamu bisa melihat katalog publik, menggunakan AI, dan mencoba tambah, edit, serta hapus konser miliknya. Konser uji hanya terlihat dengan sesi pemiliknya. Akun tamu yang kedaluwarsa dan konser uji miliknya dibersihkan saat sesi tamu baru dibuat.
- Pembuatan sesi tamu dan permintaan AI tamu masing-masing dibatasi lima kali per menit per IP pada setiap proses backend.
- Untuk instalasi baru, jalankan `npm run prisma:generate` dan `npx prisma migrate deploy` di folder `backend` sebelum memulai aplikasi. Migrasi `20261230110000_guest_sessions` memisahkan konser publik dari konser uji.

## AI Concert Assistant

Buka **Asisten AI** di menu Konserin. Tulis deskripsi atau pilih contoh, lalu tekan **Generate dengan AI**. Login jika diminta. Periksa tujuh kriteria yang dihasilkan, ubah atau kosongkan yang perlu, lalu tekan **Terapkan Pencarian**. Hanya konser dari `GET /concerts` yang ditampilkan. **Reset** menghapus draf dan hasil. Pencarian biasa di beranda tetap terpisah.

Untuk mengaktifkan AI, isi `GROQ_API_KEY` di `backend/.env` dengan kunci dari [Groq Console](https://console.groq.com/keys) dan mulai ulang backend. `GROQ_MODEL` opsional, dengan nilai bawaan `openai/gpt-oss-20b`. Jika instalasi lama masih memakai model yang sudah tidak tersedia, ganti `GROQ_MODEL` dengan model aktif yang mendukung JSON atau hapus baris tersebut untuk memakai nilai bawaan. Jangan menaruh kunci di variabel `VITE_*`. Jika layanan AI tidak tersedia, **Isi manual** tetap bisa digunakan.

[Rancangan, kontrak JSON, dan aturan pencocokan](docs/ai-concert-assistant.md) menjelaskan batas kepercayaan, penanganan kegagalan, serta keterbatasan pencarian genre.

## Lupa kata sandi

Pilih **Lupa kata sandi?** di formulir login, masukkan email akun, lalu buka tautan terbaru di email. Masukkan kata sandi baru dua kali dan pilih **Simpan kata sandi**. Semua sesi lama akan ditolak. Login kembali dengan kata sandi baru.

### Mengaktifkan pemulihan akun

1. Pastikan `DATABASE_URL` mengarah ke database Konserin yang aktif. Dari folder `backend`, jalankan `npm install`, `npm run prisma:generate`, lalu `npx prisma migrate deploy`. Migrasi `20261230100000_password_reset` diperlukan untuk login, registrasi, dan pemeriksaan sesi.
2. Atur pengiriman melalui [NestJS Mail](https://docs.nestjs.com/application/mail) di `backend/.env`. Gunakan alamat frontend yang dibuka pengguna. Untuk produksi gunakan HTTPS dan `NODE_ENV=production`. Contoh konfigurasi SMTP berikut perlu diganti sesuai penyedia email.

```env
FRONTEND_URL=http://localhost:5173
MAIL_MODE=smtp
SMTP_URL=smtps://USER:PASSWORD@smtp.example.com:465
MAIL_FROM="Konserin <noreply@example.com>"
```

3. Gunakan pengirim yang diizinkan penyedia SMTP. URL-encode nama pengguna dan kata sandi SMTP, misalnya `@` menjadi `%40`. Rahasiakan `SMTP_URL` di backend. Mulai ulang aplikasi dengan `npm run dev` dari direktori utama.

**Uji lokal tanpa SMTP** dengan akun uji dan database terpisah. Atur `MAIL_MODE=file` dan `FRONTEND_URL=http://localhost:5173`, lalu mulai ulang backend. Di Windows, buka email terbaru di `%LOCALAPPDATA%\Konserin\mail` dengan aplikasi pembaca berkas `.eml`. Pesan hanya tersimpan di komputer tersebut dan berisi tautan rahasia. Mode ini dinonaktifkan di produksi. Jika pengirim belum dikonfigurasi, permintaan pemulihan mengembalikan HTTP 503.

### Perilaku tautan

Mengikuti [panduan pemulihan akun OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), respons permintaan sama untuk email terdaftar dan tidak terdaftar. Kedua endpoint dibatasi masing-masing lima permintaan per menit per IP di setiap proses backend. Email pemulihan untuk akun yang sama dibatasi sekali per menit. Tautan baru menggantikan tautan sebelumnya.

Tautan hanya berlaku sekali selama 15 menit. Database menyimpan hash token. Halaman menghapus token dari bilah alamat setelah dibuka, jadi buka kembali tautan asli bila halaman dimuat ulang. Perubahan kata sandi dan pembatalan sesi lama dilakukan dalam satu operasi database. Pengguna menerima email pemberitahuan sesudahnya.

## Pekan 11 — Akun dan pengelolaan konser

Pengunjung bisa mencari konser, memfilter dan mengurutkan hasil, serta membuka detail dan tautan tiket. Saat memilih **Tambah Konser**, pengunjung melihat formulir login di tujuan yang sama. Setelah login atau registrasi berhasil, formulir konser langsung terbuka. **Konser Saya** hanya memuat data akun aktif. Formulir tambah dan edit memakai komponen yang sama, termasuk venue, URL tiket, dan pratinjau URL poster. Tidak ada unggahan berkas.

### Autentikasi dan keamanan

- Modul `backend/src/auth` menyimpan hash bcrypt dengan biaya 12 di tabel `users`. Login dan registrasi menghasilkan JWT satu jam. React menyimpan sesi di sessionStorage dan mengirim `Authorization: Bearer <accessToken>` ke rute privat. Logout menghapus sesi di tab. Token yang sudah disalin berlaku sampai kedaluwarsa atau sampai kata sandi diatur ulang.
- JwtGuard memeriksa tanda tangan dan masa berlaku JWT. Tanpa token valid, API mengembalikan 401. ID pemilik berasal dari subjek JWT. ValidationPipe menolak properti tambahan seperti ownerId pada body.
- ConcertsService membatasi update dan delete berdasarkan ID konser sekaligus ID pemilik. Akses akun lain ditolak dengan 403. Konser lama tanpa pemilik tetap publik dan hanya bisa dibaca. Tidak ada role admin.
- Helmet di `backend/src/main.ts` mengaktifkan header keamanan seperti X-Content-Type-Options. Untuk mengurangi risiko SQL Injection, pencarian memakai filter Prisma Client dengan masukan sebagai nilai, tanpa merangkai perintah SQL dari teks pengguna.
- Pencarian `GET /concerts?search=jakarta` mencocokkan nama, artis, lokasi, venue dan deskripsi tanpa membedakan huruf besar dan kecil. React menunggu 350 ms, membatalkan permintaan lama, dan menyinkronkan kata kunci dengan URL. Kata kunci kosong memuat semua data.
- Beranda menampilkan pencarian, hingga tiga konser pilihan dengan tiket tersedia mulai hari ini, kartu dan dialog detail. Grid memakai satu kolom hingga 680 px, dua hingga 1050 px, tiga hingga 1549 px dan empat mulai 1550 px. Menu ringkas aktif hingga 1050 px.

### Verifikasi

Dari direktori utama, jalankan `npm run build`, `npm --prefix konserin-frontend test`, dan `npm --prefix backend test`. Uji HTTP khusus AI dengan `npm --prefix backend run test:e2e -- test/ai.e2e-spec.ts` menggunakan respons simulasi tanpa kunci maupun database. Seluruh tes HTTP melalui `npm --prefix backend run test:e2e` membutuhkan koneksi database untuk inisialisasi aplikasi.

Uji integrasi lokal dengan Supabase memeriksa hash bcrypt, header Helmet, akses publik, 401, 403 antar akun, validasi tanggal dan URL, CRUD serta pencarian nama, artis, lokasi dan venue. Uji Chrome headless mencakup registrasi, login dari Tambah Konser, logout, menu mobile, pengelolaan, pencarian kosong dan detail. Beranda, detail, login, registrasi, formulir dan pengelolaan diperiksa pada lebar 320, 375, 430, 768, 1024, 1280, 1440 dan 1920 px tanpa overflow horizontal.

## Fitur

- Melihat dan mencari jadwal konser, dengan filter kategori dan status tiket.
- Menambah, mengubah, dan menghapus data konser melalui REST API.
- Validasi data dan penanganan data konser duplikat.
- Menyimpan data di PostgreSQL sehingga tetap tersedia setelah backend dimulai ulang.

## Teknologi

- Frontend: React, Vite, JavaScript
- Backend: NestJS, TypeScript
- Database: PostgreSQL di Supabase
- ORM: Prisma

## Menjalankan di komputer lokal

### 1. Siapkan koneksi Supabase

Buat project PostgreSQL di Supabase. Dari dashboard project, pilih **Connect → Session pooler** lalu salin connection string. Session pooler menggunakan port `5432`; gunakan password database project, bukan password akun Supabase.

Buat file `backend/.env` dari contoh:

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Buka `backend/.env` dan ganti nilai `DATABASE_URL` dengan connection string Session pooler:

```env
DATABASE_URL="postgresql://postgres.PROJECT_REF:PASSWORD@POOLER_HOST:5432/postgres?sslmode=require"
```

Isi juga `JWT_SECRET` dengan kunci acak privat minimal 32 karakter. Buat kunci sekali dengan `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Pertahankan kunci lokal yang sudah ada.

Ganti seluruh nilai contoh dengan data dari Supabase. Jika password memiliki karakter khusus seperti `@`, `#`, `/`, atau spasi, URL-encode karakter tersebut. Jangan unggah `backend/.env` ke GitHub karena berisi kredensial. Backend membaca `backend/.env`; file `.env.local` dari panduan Supabase tidak digunakan otomatis oleh project ini.

### 2. Buat Prisma Client dan tabel database

Jalankan dari folder backend:

```powershell
cd backend
npm install
npm run prisma:generate
npx prisma migrate deploy
```

Migrasi awal berada di `backend/prisma/migrations/` dan membuat model `Concert` dari `backend/prisma/schema.prisma`.

### 3. Jalankan frontend dan backend

Kembali ke folder utama project:

```powershell
cd ..
npm --prefix konserin-frontend install
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:3000](http://localhost:3000)
- Daftar konser: [http://localhost:3000/concerts](http://localhost:3000/concerts)

## Endpoint REST API

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/auth/register` | Nama, email, kata sandi minimal 8 karakter dan maksimal 72 byte |
| POST | `/auth/login` | Email dan kata sandi |
| POST | `/auth/forgot-password` | Meminta tautan pemulihan melalui `email` |
| POST | `/auth/reset-password` | Mengganti kata sandi menggunakan `token` dan `password` baru |
| POST | `/api/ai/concert-assistant` | Menghasilkan draf dari `description` (maksimal 500 karakter), wajib JWT |
| GET | `/concerts/mine` | Konser milik akun aktif, wajib JWT |
| GET | `/concerts` | Mengambil semua konser |
| GET | `/concerts/:id` | Mengambil satu konser |
| POST | `/concerts` | Menambah konser dengan JWT |
| PATCH | `/concerts/:id` | Memperbarui konser milik sendiri dengan JWT |
| DELETE | `/concerts/:id` | Menghapus konser milik sendiri dengan JWT |

Contoh request CRUD tersedia di [backend/concerts.http](backend/concerts.http).

## Model database

Model utama `Concert` menyimpan nama konser, artis, kategori, tanggal dan waktu, lokasi, harga tiket, jadwal penjualan, status, serta deskripsi. Prisma menangani operasi CRUD melalui `ConcertsService`; rute pada controller tetap menggunakan endpoint yang sama.

Untuk memeriksa data, gunakan **Table Editor** pada dashboard Supabase atau jalankan Prisma Studio dari folder backend:

```powershell
npm run prisma:studio
```

## Screenshot 

### Tahap 1 — Menyiapkan PostgreSQL di Supabase


**File:** `docs/screenshots/10-01-supabase-database.png`

![Screenshot tahap 1 - Database Supabase](docs/screenshots/10-01-supabase-database.png)

### Tahap 2 — Membuat model Prisma


**File:** `docs/screenshots/10-02-prisma-schema.png`

![Screenshot tahap 2 - Schema Prisma](docs/screenshots/10-02-prisma-schema.png)

### Tahap 3 — Menjalankan migrasi awal

**File:** `docs/screenshots/10-03-migration-table.png`

![Screenshot tahap 3 - Migrasi dan tabel Concert](docs/screenshots/10-03-migration-table.png)

### Tahap 4 — Menghubungkan API ke Prisma


**File:** `docs/screenshots/10-04-prisma-service.png`

![Screenshot tahap 4 - Integrasi PrismaService](docs/screenshots/10-04-prisma-service.png)

### Tahap 5 — Membuktikan operasi CRUD


- `docs/screenshots/10-05a-crud-create-read.png` — POST dan GET.
- `docs/screenshots/10-05b-crud-update-delete.png` — PATCH dan DELETE.

![Screenshot tahap 5a - POST dan GET](docs/screenshots/10-05a-crud-create-read.png)

![Screenshot tahap 5b - PATCH dan DELETE](docs/screenshots/10-05b-crud-update-delete.png)

### Tahap 6 — Membuktikan data tetap tersimpan


**File:** `docs/screenshots/10-06-persistence-after-restart.png`

![Screenshot tahap 6 - Data tetap ada setelah restart](docs/screenshots/10-06-persistence-after-restart.png)

### Tahap 7 — Tampilan aplikasi di desktop


**File:** `docs/screenshots/10-07-desktop.png`

![Screenshot tahap 7 - Tampilan desktop](docs/screenshots/10-07-desktop.png)

