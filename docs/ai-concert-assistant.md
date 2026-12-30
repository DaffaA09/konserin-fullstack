# AI Concert Assistant

Pengunjung membuka **Asisten AI** dan mendeskripsikan konser yang ingin ditonton. Hanya pengguna yang sudah login yang bisa meminta AI mengisi draf. Pengguna juga bisa mengisi kriteria sendiri.

## Alur dan batas kepercayaan

```mermaid
sequenceDiagram
    actor U as Pengunjung
    participant F as React
    participant B as NestJS
    participant G as Groq
    U->>F: Masukkan deskripsi dan pilih Generate dengan AI
    F->>B: POST /api/ai/concert-assistant (JWT, description)
    Note over F,B: Batas klien dan server. Periksa JWT dan validasi DTO.
    B->>G: System prompt dan deskripsi, dengan kunci milik backend
    Note over B,G: Batas layanan eksternal. Keluaran model belum tepercaya.
    G-->>B: Respons Chat Completions
    B->>B: Parse JSON dan normalize()
    B-->>F: Tujuh kriteria yang sudah divalidasi
    F-->>U: Tampilkan draf yang dapat diubah
    U->>F: Terapkan Pencarian
    F->>F: Saring salinan daftar publik dari GET /concerts
    F-->>U: Kartu konser atau pesan jika tidak ada kecocokan
```

Kunci `GROQ_API_KEY` hanya dibaca oleh backend. Deskripsi dikirim ke [Groq Chat Completions](https://console.groq.com/docs/api-reference) dalam pesan pengguna tersendiri. JWT, data akun, dan katalog tidak dikirim ke model. Model tidak punya akses ke operasi database. Draf, deskripsi, dan kriteria aktif hanya berada dalam memori halaman.

## Kontrak

Kirim `Authorization: Bearer <accessToken>` dan body JSON yang hanya memuat `description` (teks berisi 1–500 karakter, tidak boleh hanya spasi).

```json
{"description":"Cari konser rock bulan Januari 2027 di Purwokerto, maksimal 300 ribu"}
```

Contoh respons HTTP 200

```json
{
  "genre": "rock",
  "location": "Purwokerto",
  "month": "Januari",
  "year": 2027,
  "maxBudget": 300000,
  "artist": "",
  "keywords": []
}
```

Backend memeriksa ulang setiap nilai karena [mode JSON penyedia](https://console.groq.com/docs/structured-outputs) tidak menjamin kesesuaian skema. Teks kosong, tahun `0` (ditampilkan kosong), anggaran `null`, dan kata kunci `[]` berarti kriteria tersebut diabaikan. Anggaran `0` khusus untuk tiket gratis. Properti lain dibuang.

Kesalahan input menghasilkan 400, sesi tidak valid 401, masalah respons penyedia 502, konfigurasi belum tersedia 503, dan batas waktu 504. Pesan kegagalan tidak menyertakan respons mentah penyedia.

## Keputusan pencarian

AI bisa salah mengartikan nama, harga, atau tanggal. Formulir memisahkan draf dari kriteria yang sudah disetujui sehingga perubahan baru berlaku setelah **Terapkan Pencarian**. Pencarian tidak menyimpan atau membuat konser.

Semua kriteria aktif harus cocok. Tanggal menggunakan komponen bulan dan tahun dari `YYYY-MM-DD`, harga menggunakan batas inklusif dalam rupiah. Lokasi dicocokkan dengan kota atau venue. Karena seluruh katalog Konserin mencakup konser di Indonesia, pencarian nasional tidak membatasi kota. Genre dicocokkan dengan teks nama dan deskripsi konser. Kategori Lokal/Internasional tetap memiliki arti tersendiri. Konser tanpa keterangan genre bisa terlewat. Kata kunci tambahan dicocokkan dengan nama, artis, lokasi, venue, atau deskripsi.
