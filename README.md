# SI ALOKON — Sistem Informasi Inventori & Distribusi Alat dan Obat Kontrasepsi

Aplikasi web untuk mengelola stok dan distribusi **ALOKON** (Alat dan Obat Kontrasepsi) program Keluarga Berencana: penerimaan dari BKKBN/Dinkes, distribusi ke faskes dengan metode **FEFO (First Expired, First Out)**, stock opname, pemusnahan barang kedaluwarsa, serta laporan logistik standar.

## Daftar Isi

- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Akun Default](#akun-default)
- [Instalasi Lokal (Pengembangan)](#instalasi-lokal-pengembangan)
- [Instalasi di VPS (Produksi)](#instalasi-di-vps-produksi)
- [Memperbarui Aplikasi di VPS](#memperbarui-aplikasi-di-vps)
- [Backup Database](#backup-database)
- [Pemecahan Masalah](#pemecahan-masalah)
- [Struktur Kode Penting](#struktur-kode-penting)

---

## Fitur

**Dashboard & peringatan dini**
- Ringkasan stok layak pakai per kategori (Pil KB, Suntik 1/3 Bulan, Kondom, IUD/AKDR, Implan).
- Peringatan kedaluwarsa: batch yang ED dalam ≤ 30, 31–60, 61–90 hari, dan yang sudah kedaluwarsa.
- Peringatan stok menipis (stok layak pakai < `min_stock`).
- Grafik penerimaan vs distribusi 12 bulan terakhir (bisa ditampilkan sebagai tabel).

**Master data**
- Kategori ALOKON, data item (kode SKU, merek, satuan Strip/Vial/Pcs/Set/Box, stok minimum).
- Manajemen batch & tanggal kedaluwarsa, diurutkan FEFO.
- Unit tujuan / faskes: Puskesmas, Klinik KB, Bidan Praktik Mandiri, Rumah Sakit, Gudang Cabang.
- Manajemen pengguna (khusus admin).

**Transaksi (mutasi stok)**
- **Stok Masuk** — nomor faktur/SBBK pengirim, nomor batch, tanggal kedaluwarsa, jumlah, harga satuan.
- **Distribusi Faskes** — batch dipotong otomatis secara FEFO, batch kedaluwarsa tidak pernah didistribusikan, stok tidak bisa minus, dengan pratinjau alokasi batch secara langsung.
- **Stock Opname** — input stok fisik per batch, selisih dicatat otomatis.
- **Pemusnahan** — barang rusak/kedaluwarsa dengan nomor Berita Acara Pemusnahan (BAP).
- Seluruh mutasi berjalan dalam transaksi database dengan penguncian baris untuk mencegah *race condition*.

**Laporan & ekspor**
- Kartu Stok per item dan per batch (saldo berjalan).
- Laporan Mutasi Bulanan: saldo awal, penerimaan, pengeluaran, rusak/ED, penyesuaian, saldo akhir.
- Ekspor Excel/CSV dan PDF; cetak SBBK, bukti penerimaan, BA opname, dan BAP dalam PDF.

**Peran pengguna**

| Peran | Hak akses |
| --- | --- |
| `admin` | Semua fitur, termasuk menghapus master data dan mengelola pengguna |
| `staff` (Petugas Gudang) | Transaksi, laporan, tambah/ubah master data |

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Backend | Laravel 13, PHP 8.4 |
| Jembatan SPA | Inertia.js v3 |
| Frontend | React 19.3 + React Compiler, TypeScript 7 (strict) |
| Build | Vite 8 (Rolldown) |
| UI | Tailwind CSS v4, komponen gaya Shadcn/UI (Radix), Lucide React, Recharts, mode gelap/terang |
| Database | MySQL 8 / MariaDB 10.6+ / PostgreSQL / SQLite |
| PDF | barryvdh/laravel-dompdf |

## Akun Default

`php artisan db:seed` membuat akun berikut:

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Super Admin | `cimet@mampir.my.id` | `gantengmax` |
| Petugas Gudang | `petugas@alokon.test` | `password` |

> [!WARNING]
> Kredensial di atas tercantum di repositori ini. **Segera ganti kata sandi kedua akun** setelah login pertama di server produksi (menu *Pengguna*), atau hapus akun petugas demo. Tombol *Auto-fill Demo Admin* di halaman login otomatis disembunyikan saat `APP_ENV=production`.

Seeder juga membuat data contoh realistis (11 item ALOKON, 10 faskes, ±12 bulan riwayat transaksi). Untuk produksi tanpa data contoh, lihat [Langkah 8](#8-migrasi-database--akun-admin).

---

## Instalasi Lokal (Pengembangan)

Prasyarat: PHP 8.4 (ekstensi `pdo_sqlite`/`pdo_mysql`, `mbstring`, `xml`, `gd`, `intl`, `zip`), Composer 2, Node.js 22+ (disarankan 26 LTS).

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite        # jika memakai SQLite (default)
php artisan migrate --seed
npm install
composer run dev                      # Laravel + Vite sekaligus
```

Buka `http://localhost:8000`.

Perintah lain:

```bash
php artisan test --compact            # menjalankan seluruh tes
npm run types                         # pemeriksaan tipe TypeScript
npm run build                         # build aset produksi
vendor/bin/pint                       # merapikan format kode PHP
```

---

## Instalasi di VPS (Produksi)

Panduan ini untuk **Ubuntu 24.04 LTS** dengan **Nginx + PHP-FPM 8.4 + MySQL 8**. Contoh memakai domain `alokon.example.go.id`; ganti dengan domain Anda. Semua perintah dijalankan sebagai pengguna non-root yang punya akses `sudo`.

**Spesifikasi minimum:** 1 vCPU, 1 GB RAM (2 GB disarankan untuk proses `npm run build`), 10 GB disk.

### 1. Persiapan server

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git unzip curl ca-certificates software-properties-common ufw

# Firewall: izinkan SSH dan web
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable

# Zona waktu server
sudo timedatectl set-timezone Asia/Jakarta
```

Jika RAM hanya 1 GB, tambahkan swap agar build frontend tidak gagal:

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 2. Instal PHP 8.4 dan ekstensi

```bash
sudo add-apt-repository -y ppa:ondrej/php
sudo apt update
sudo apt install -y php8.4-fpm php8.4-cli php8.4-mysql php8.4-mbstring php8.4-xml \
    php8.4-curl php8.4-zip php8.4-gd php8.4-intl php8.4-bcmath php8.4-opcache
php -v
```

### 3. Instal Composer

```bash
curl -sS https://getcomposer.org/installer -o /tmp/composer-setup.php
sudo php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer
composer --version
```

### 4. Instal Node.js (untuk build aset)

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v
```

> Node.js hanya dibutuhkan untuk menjalankan `npm run build`. Alternatifnya, build di komputer lokal lalu unggah folder `public/build/` ke server. Dengan begitu Node tidak perlu dipasang di VPS.

### 5. Instal MySQL dan buat database

```bash
sudo apt install -y mysql-server
sudo mysql_secure_installation
```

Buat database dan pengguna khusus aplikasi (ganti `KataSandiKuat!` dengan sandi acak yang kuat):

```bash
sudo mysql <<'SQL'
CREATE DATABASE alokon CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'alokon'@'localhost' IDENTIFIED BY 'KataSandiKuat!';
GRANT ALL PRIVILEGES ON alokon.* TO 'alokon'@'localhost';
FLUSH PRIVILEGES;
SQL
```

### 6. Unggah kode aplikasi

Aplikasi akan ditempatkan di `/var/www/alokon`.

```bash
sudo mkdir -p /var/www/alokon
sudo chown -R $USER:www-data /var/www/alokon
```

**Opsi A — dari repositori Git:**

```bash
git clone https://github.com/USERNAME/alokon.git /var/www/alokon
```

**Opsi B — salin dari komputer lokal** (jalankan di komputer lokal, dari folder proyek):

```bash
rsync -avz --exclude node_modules --exclude vendor --exclude .env \
    --exclude 'storage/logs/*' --exclude database/database.sqlite \
    ./ user@IP_VPS:/var/www/alokon/
```

### 7. Konfigurasi aplikasi

```bash
cd /var/www/alokon
composer install --no-dev --optimize-autoloader
cp .env.example .env
php artisan key:generate
nano .env
```

Sesuaikan nilai berikut di `.env`:

```dotenv
APP_NAME="SI ALOKON"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://alokon.example.go.id
APP_TIMEZONE=Asia/Jakarta
APP_LOCALE=id

LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=alokon
DB_USERNAME=alokon
DB_PASSWORD="KataSandiKuat!"

SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
```

> [!IMPORTANT]
> `APP_ENV=production` dan `APP_DEBUG=false` **wajib** di server publik. Mode debug menampilkan detail error dan konfigurasi kepada pengunjung. Pada mode produksi, tombol *Auto-fill Demo Admin* juga otomatis disembunyikan.

### 8. Migrasi database & akun admin

**Dengan data contoh** (untuk uji coba/demo):

```bash
php artisan migrate --seed --force
```

**Tanpa data contoh** (produksi sungguhan). Seeder ini hanya membuat kategori standar dan akun:

```bash
php artisan migrate --force
php artisan db:seed --class=CategorySeeder --force
php artisan tinker --execute 'App\Models\User::create(["name" => "Super Admin", "email" => "cimet@mampir.my.id", "password" => "gantengmax", "role" => "admin"]);'
```

Setelah login pertama, **segera ganti kata sandi admin** dari menu *Pengguna*.

### 9. Build aset frontend

```bash
npm ci
npm run build
```

Build mengunduh font dari Bunny Fonts, jadi server butuh akses internet saat build. Setelah build selesai, `node_modules` boleh dihapus untuk menghemat ruang: `rm -rf node_modules`.

### 10. Izin folder

```bash
sudo chown -R $USER:www-data /var/www/alokon
sudo find /var/www/alokon -type f -exec chmod 644 {} \;
sudo find /var/www/alokon -type d -exec chmod 755 {} \;
sudo chmod -R ug+rwx /var/www/alokon/storage /var/www/alokon/bootstrap/cache
chmod +x /var/www/alokon/deploy.sh
```

### 11. Optimasi Laravel

```bash
php artisan optimize
```

Perintah ini membuat cache untuk konfigurasi, route, view, dan event. **Jalankan ulang setiap kali `.env` atau kode diubah.** Skrip `deploy.sh` melakukannya otomatis.

### 12. Konfigurasi Nginx

```bash
sudo nano /etc/nginx/sites-available/alokon
```

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name alokon.example.go.id;
    root /var/www/alokon/public;

    index index.php;
    charset utf-8;
    client_max_body_size 20M;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    location /build/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    error_page 404 /index.php;

    location ~ ^/index\.php(/|$) {
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_hide_header X-Powered-By;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

Aktifkan situs:

```bash
sudo apt install -y nginx
sudo ln -s /etc/nginx/sites-available/alokon /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

### 13. HTTPS gratis dengan Let's Encrypt

Pastikan DNS domain (record A) sudah mengarah ke IP VPS, lalu jalankan:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d alokon.example.go.id
```

Certbot akan mengubah konfigurasi Nginx untuk HTTPS dan memperbarui sertifikat secara otomatis.

### 14. Selesai — verifikasi

```bash
curl -I https://alokon.example.go.id/up      # harus HTTP 200
```

Buka `https://alokon.example.go.id`, login dengan akun admin, lalu ganti kata sandinya.

---

## Memperbarui Aplikasi di VPS

Proyek ini menyertakan skrip [`deploy.sh`](deploy.sh). Jalankan dari folder aplikasi setiap kali ada pembaruan:

```bash
cd /var/www/alokon
bash deploy.sh --dry-run     # lihat langkahnya dulu tanpa menjalankan apa pun
bash deploy.sh               # deploy sungguhan
```

Urutan yang dijalankan skrip:

1. Pemeriksaan awal: `.env` dan `APP_KEY` ada, serta peringatan bila `APP_ENV` bukan `production` atau `APP_DEBUG=true`.
2. Mode pemeliharaan (`php artisan down`).
3. `git pull --ff-only`, otomatis dilewati jika folder bukan repositori Git (mis. kode diunggah via rsync).
4. `composer install --no-dev --optimize-autoloader`.
5. **Backup database** ke `storage/app/private/backups/` (MySQL/MariaDB, PostgreSQL, atau SQLite), retensi 14 hari.
6. `php artisan migrate --force`.
7. `npm ci && npm run build`, lalu `node_modules` dihapus.
8. Perbaikan izin `storage/` dan `bootstrap/cache/`, lalu `php artisan optimize`.
9. Reload PHP-FPM, bila pengguna punya akses `sudo` tanpa sandi untuk perintah itu.
10. Aplikasi diaktifkan kembali, lalu dicek lewat `APP_URL/up`.

Jika salah satu langkah gagal, skrip otomatis menjalankan `php artisan up` agar situs tidak tertahan di mode pemeliharaan.

| Opsi | Kegunaan |
| --- | --- |
| `--dry-run` | Tampilkan langkah tanpa menjalankannya. Coba ini dulu. |
| `--branch NAMA` | Tarik branch selain `main` |
| `--skip-pull` | Jangan `git pull` (kode sudah diunggah manual) |
| `--skip-build` | Jangan build aset (folder `public/build/` sudah diunggah dari komputer lokal) |
| `--skip-backup` | Lewati backup database |
| `--keep-node-modules` | Jangan hapus `node_modules` setelah build |
| `-h`, `--help` | Tampilkan bantuan |

Contoh untuk VPS tanpa Node.js, dengan aset di-build di komputer lokal:

```bash
# di komputer lokal
npm run build
rsync -avz --exclude node_modules --exclude vendor --exclude .env ./ user@IP_VPS:/var/www/alokon/

# di VPS
bash deploy.sh --skip-build
```

Agar PHP-FPM bisa di-reload tanpa memasukkan sandi, izinkan perintah itu saja lewat `sudo visudo -f /etc/sudoers.d/alokon-deploy` (ganti `deployer` dengan nama pengguna Anda):

```
deployer ALL=(root) NOPASSWD: /usr/bin/systemctl reload php8.4-fpm
```

> Jangan pernah menjalankan `php artisan migrate:fresh` di produksi, karena perintah itu **menghapus seluruh data**.

## Backup Database

`deploy.sh` sudah membuat backup setiap kali deploy. Untuk backup harian otomatis pukul 01:00 dengan retensi 14 hari:

```bash
sudo mkdir -p /var/backups/alokon && sudo chown $USER /var/backups/alokon

# Simpan kredensial agar mysqldump tidak meminta sandi
cat > ~/.my.cnf <<'CNF'
[mysqldump]
user=alokon
password=KataSandiKuat!
CNF
chmod 600 ~/.my.cnf

crontab -e
```

Tambahkan baris berikut ke crontab:

```cron
0 1 * * * mysqldump --single-transaction --no-tablespaces alokon | gzip > /var/backups/alokon/alokon-$(date +\%F).sql.gz && find /var/backups/alokon -name '*.sql.gz' -mtime +14 -delete
```

Pemulihan dari backup:

```bash
gunzip < /var/backups/alokon/alokon-2026-11-27.sql.gz | mysql -u alokon -p alokon
```

Sebaiknya salin backup secara berkala ke lokasi lain di luar VPS.

---

## Pemecahan Masalah

| Gejala | Penyebab & solusi |
| --- | --- |
| **500 Server Error** | Periksa `storage/logs/laravel.log`. Biasanya disebabkan izin folder (ulangi [Langkah 10](#10-izin-folder)) atau `APP_KEY` kosong (`php artisan key:generate`). |
| `Unable to locate file in Vite manifest` | Aset belum di-build. Jalankan `npm ci && npm run build`. |
| Perubahan `.env` tidak berpengaruh | Konfigurasi masih ter-cache. Jalankan `php artisan optimize:clear && php artisan optimize`. |
| **419 Page Expired** saat login | `APP_URL` tidak sama dengan domain yang diakses, atau `SESSION_SECURE_COOKIE=true` tapi situs masih diakses lewat HTTP. Pasang HTTPS atau sesuaikan `.env`. |
| `npm run build` berhenti / *Killed* | RAM kurang. Tambahkan swap ([Langkah 1](#1-persiapan-server)) atau build di lokal lalu jalankan `deploy.sh --skip-build`. |
| PDF tidak muncul atau error | Pastikan `storage/` dapat ditulis oleh `www-data` dan ekstensi `php8.4-gd` terpasang. |
| Tanggal/jam tidak sesuai | Pastikan `APP_TIMEZONE=Asia/Jakarta`, lalu jalankan `php artisan optimize`. |
| 502 Bad Gateway | PHP-FPM mati atau path socket salah. Jalankan `sudo systemctl status php8.4-fpm` dan cek `fastcgi_pass` di konfigurasi Nginx. |
| Situs tertahan di mode pemeliharaan | Deploy terhenti paksa (mis. koneksi SSH putus). Jalankan `php artisan up`. |

Melihat log secara langsung:

```bash
tail -f /var/www/alokon/storage/logs/laravel.log
sudo tail -f /var/log/nginx/error.log
```

---

## Struktur Kode Penting

| Lokasi | Isi |
| --- | --- |
| `app/Services/StockService.php` | Semua mutasi stok: penerimaan, distribusi FEFO, opname, pemusnahan |
| `app/Services/InventoryReportService.php` | Kartu stok, mutasi bulanan, agregat dashboard |
| `app/Http/Controllers/` | Controller per modul |
| `app/Http/Requests/` | Validasi Form Request |
| `app/Enums/` | Jenis transaksi, jenis faskes, satuan, peran |
| `database/seeders/` | Akun default dan data contoh |
| `resources/js/pages/` | Halaman React (Inertia) |
| `resources/js/components/` | Komponen UI dan komponen bersama |
| `resources/js/types/index.d.ts` | Definisi tipe TypeScript |
| `resources/views/pdf/` | Template PDF (SBBK, BAP, laporan) |
| `deploy.sh` | Skrip deploy/pembaruan produksi |
| `tests/Feature/` | Tes fitur (FEFO, laporan, autentikasi, otorisasi) |
