# Migrasi HafaShoes ke Laravel + React

Folder ini berisi dua aplikasi (aplikasi CodeIgniter 4 lama sudah dihapus):

- `Backend-hafa/` — REST API Laravel 12 + Sanctum + SQLite.
- `Frontend-hafa/` — React 19 + Vite + Tailwind CSS 4 + Axios + React Router.

Aplikasi CI4 lama di root (`app/`, `public/`, `spark`, dll.) sudah dihapus; salinannya ada di backup lokal `C:\CODE\Hafa-CI4-backup\`. Dump SQL CI4 `db_hafa.sql` tetap disimpan di root sebagai data (Laravel memakai SQLite sendiri di `Backend-hafa/database/`).

## Menjalankan Backend

### Opsi A — Laravel Herd (disarankan di mesin ini)

Herd sudah terpasang dan backend sudah di-link dengan nama `hafa-api`:

```powershell
cd C:\CODE\Hafa\Backend-hafa
herd link hafa-api
```

API berjalan di `http://hafa-api.test` dengan prefix `/api`. Perintah `herd link` otomatis mengubah `APP_URL` di `.env`. Tidak perlu menjalankan `php artisan serve`.

Untuk melepas link:

```powershell
herd unlink hafa-api
```

### Opsi B — `php artisan serve`

```powershell
cd C:\CODE\Hafa\Backend-hafa
composer install
copy .env.example .env        # hanya jika .env belum ada
php artisan key:generate      # hanya jika APP_KEY masih kosong
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

API berjalan di `http://127.0.0.1:8000` dengan prefix `/api`. Jika memakai opsi ini, ubah `APP_URL` di `Backend-hafa/.env` menjadi `http://127.0.0.1:8000`.

Database memakai SQLite di `Backend-hafa/database/database.sqlite` untuk kedua opsi.

### Akun demo

| Role  | Email                    | Password |
|-------|--------------------------|----------|
| Admin | `admin@hafashoes.test`   | `password` |
| User  | `user@hafashoes.test`    | `password` |
| Kurir | `kurir@hafashoes.test`   | `password` |

## Menjalankan Frontend

```powershell
cd C:\CODE\Hafa\Frontend-hafa
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`. Alamat API diatur lewat `Frontend-hafa/.env`:

```env
# Samakan dengan APP_URL backend.
VITE_APP_URL=http://hafa-api.test
```

Jika backend dijalankan lewat `php artisan serve`, ganti nilainya menjadi `http://127.0.0.1:8000`. Setelah mengubah `.env`, restart `npm run dev`.

## Fitur MVP

- Autentikasi: register, login, logout, profil (termasuk foto).
- Katalog publik: daftar produk, pencarian, filter kategori, sorting, detail produk.
- Keranjang: tambah, ubah jumlah, hapus item, kosongkan keranjang.
- Checkout: pembuatan order, ongkir dinamis (toko/POS/JNE), pengurangan stok.
- Riwayat dan detail pesanan pelanggan, invoice PDF.
- Pembayaran: COD, transfer bank manual + unggah bukti transfer & verifikasi admin, serta Midtrans Snap.
- Pelacakan pengiriman: integrasi RajaOngkir (opsional) dengan riwayat lokal sebagai fallback.
- Notifikasi in-app: pesanan baru/pembayaran untuk admin, perubahan status untuk pelanggan.
- Admin: dashboard statistik, CRUD produk (upload gambar), CRUD kategori, daftar/detail pesanan + update status & resi, verifikasi pembayaran, CRUD pengguna & role, laporan penjualan per periode.
- Kurir: daftar tugas aktif, ambil pesanan siap kirim, update status pengiriman dan nomor resi.

## Konfigurasi Integrasi

Semua kunci bersifat opsional. Tanpa kunci, aplikasi tetap berjalan memakai mode demo:

- **Midtrans** — tanpa `MIDTRANS_SERVER_KEY`/`MIDTRANS_CLIENT_KEY`, halaman pesanan menampilkan tombol simulasi pembayaran (`Berhasil` / `Tertunda` / `Gagal`). Isi kunci di `Backend-hafa/.env` untuk memakai Snap sandbox/production.
- **RajaOngkir** — tanpa `RAJAONGKIR_API_KEY`, checkout memakai daftar kota dan tarif default (toko gratis, POS Rp7.000, JNE Rp12.000). Isi kunci + `RAJAONGKIR_ORIGIN_CITY_ID` untuk tarif real-time.
- **Tracking** — isi `RAJAONGKIR_TRACKING_URL`/`RAJAONGKIR_TRACKING_KEY` bila punya endpoint lacak resi. Tanpa itu, pelacakan memakai riwayat status pesanan.

Contoh variabel ada di `Backend-hafa/.env.example`.

## Struktur Penting

```text
Backend-hafa/
  app/Http/Controllers/Api/   # controller API
  app/Http/Resources/         # format response JSON
  app/Models/                 # model Eloquent
  app/Policies/               # otorisasi order
  app/Services/               # Midtrans, RajaOngkir, notifikasi
  app/Notifications/          # notifikasi database
  resources/views/invoices/   # template invoice PDF
  routes/api.php              # semua endpoint API
  database/migrations/        # skema tabel
  database/seeders/           # data demo
  public/products/            # gambar produk

Frontend-hafa/
  src/api.js                  # instance Axios + token interceptor
  src/context/                # AuthContext & ToastContext
  src/components/             # halaman publik, user, admin, notifikasi
  src/utils/format.js         # helper format rupiah/tanggal/status
  src/utils/midtrans.js       # loader Snap.js
  src/App.jsx                 # routing utama
```

## Status

Tahap MVP + fitur lanjutan sudah berjalan: backend sudah dimigrasi dan di-seed, API sudah diuji (auth, katalog, keranjang, checkout, admin CRUD, upload gambar, verifikasi pembayaran, laporan, pengelolaan pengguna, alur kurir, Midtrans simulasi, invoice PDF, ongkir/pelacakan, notifikasi), frontend sudah lolos `npm run build` dan `npm run lint`.

Catatan: Midtrans dan RajaOngkir memakai kunci dari `.env`; tanpa kunci keduanya otomatis memakai mode simulasi/fallback. Notifikasi in-app memakai polling 30 detik, belum WebSocket.
