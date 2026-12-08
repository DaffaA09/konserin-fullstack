# Konserin

Konserin adalah aplikasi web untuk melihat dan mengelola jadwal konser musik lokal maupun internasional di Indonesia. Frontend menggunakan React dan Vite, sedangkan backend menyediakan REST API dengan NestJS. Data konser disimpan secara permanen di PostgreSQL menggunakan Prisma ORM.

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
Copy-Item backend/.env.example backend/.env
```

Buka `backend/.env` dan ganti nilai `DATABASE_URL` dengan connection string Session pooler:

```env
DATABASE_URL="postgresql://postgres.PROJECT_REF:PASSWORD@POOLER_HOST:5432/postgres?sslmode=require"
```

Ganti seluruh nilai contoh dengan data dari Supabase. Jika password memiliki karakter khusus seperti `@`, `#`, `/`, atau spasi, URL-encode karakter tersebut. Jangan unggah `backend/.env` ke GitHub karena berisi kredensial. Backend membaca `backend/.env`; file `.env.local` dari panduan Supabase tidak digunakan otomatis oleh project ini.

### 2. Buat Prisma Client dan tabel database

Jalankan dari folder backend:

```powershell
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
```

Migrasi awal berada di `backend/prisma/migrations/` dan membuat model `Concert` dari `backend/prisma/schema.prisma`.

### 3. Jalankan frontend dan backend

Kembali ke folder utama project:

```powershell
cd ..
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:3000](http://localhost:3000)
- Daftar konser: [http://localhost:3000/concerts](http://localhost:3000/concerts)

## Endpoint REST API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/concerts` | Mengambil semua konser |
| GET | `/concerts/:id` | Mengambil satu konser |
| POST | `/concerts` | Menambah konser |
| PATCH | `/concerts/:id` | Memperbarui konser |
| DELETE | `/concerts/:id` | Menghapus konser |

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

