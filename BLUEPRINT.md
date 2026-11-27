# ROLE & OBJECTIVE
Bertindaklah sebagai Principal Full-Stack Software Architect. Buatlah aplikasi web sistem informasi manajemen inventori dan distribusi **ALOKON (Alat dan Obat Kontrasepsi)** yang lengkap, modern, aman, dan siap produksi (production-ready).

# TECH STACK & VERSIONS
Gunakan arsitektur dan versi teknologi berikut secara ketat:
- **Backend:** Laravel 13 (PHP 8.4+), Laravel Sanctum / Breeze (Inertia.js v2) untuk autentikasi SPA/SSR.
- **Frontend:** React 19.3 dengan TypeScript 7 (Strict Mode aktif, gunakan React Compiler / fitur terbaru React 19 seperti `useActionState`, `useOptimistic` jika relevan).
- **Build Tool:** Vite 8 (dengan konfigurasi Rollup/Rolldown dan Vite Laravel Plugin terbaru).
- **Styling & UI:** Tailwind CSS v4 + Shadcn/UI (komponen bersih, responsif, mendukung dark/light mode).
- **Database:** MySQL / PostgreSQL (gunakan Eloquent ORM, Migrations, Seeders, dan Factories).
- **Icons:** Lucide React.

# DEFAULT ADMIN CREDENTIALS (DATABASE SEEDER)
Buatkan `DatabaseSeeder` yang otomatis membuat akun Super Admin default dengan kredensial persis berikut:
- **Email / Username:** `cimet@mampir.my.id`
- **Password:** `gantengmax` (di-hash menggunakan `Hash::make`)
- **Role:** `admin`

# DOMAIN SPECIFIC FEATURES (INVENTORI ALOKON)
Sistem inventori ALOKON memiliki karakteristik khusus medis/farmasi dan program Keluarga Berencana (KB) yang wajib diimplementasikan:

1. **Dashboard Analitik & Peringatan Dini:**
   - Ringkasan total stok per kategori (Pil KB, Suntik KB, Kondom, IUD/AKDR, Implan/Susuk).
   - **Alert Kedaluwarsa (Expired Date):** Daftar barang yang akan kedaluwarsa dalam 30, 60, dan 90 hari ke depan.
   - **Alert Stok Menipis (Low Stock):** Peringatan otomatis jika stok di bawah batas minimum (`min_stock`).
   - Grafik distribusi keluar-masuk ALOKON bulanan.

2. **Master Data ALOKON:**
   - **Kategori ALOKON:** Pil, Suntik (1 bulan / 3 bulan), Kondom, IUD, Implan, dll.
   - **Data Item / Produk:** Kode SKU/Obat, Nama ALOKON, Merek/Pabrikan, Satuan (Strip, Vial, Pcs, Set, Box), Stok Minimum, dan Keterangan.
   - **Manajemen Batch & Kedaluwarsa (FEFO - First Expired, First Out):** Setiap penerimaan stok wajib mencatat Nomor Batch (`batch_number`) dan Tanggal Kedaluwarsa (`expired_date`).
   - **Unit Tujuan / Faskes:** Data Puskesmas, Klinik KB, Bidan Praktik Mandiri (BPM), atau Gudang Cabang penerima distribusi.

3. **Transaksi Inventori (Mutasi Stok):**
   - **Stok Masuk (Penerimaan):** Input penerimaan dari supplier/gudang pusat (BKKBN/Dinkes) lengkap dengan nomor faktur/SBBK, nomor batch, expired date, dan jumlah.
   - **Stok Keluar (Distribusi Faskes):** Pengeluaran barang ke Faskes/Bidan dengan menerapkan sistem **FEFO** (otomatis menyarankan/memotong batch yang paling cepat kedaluwarsa terlebih dahulu) serta validasi agar stok tidak minus.
   - **Stock Opname & Penyesuaian (Adjustment):** Pencatatan selisih stok fisik, barang rusak, atau pemusnahan barang kedaluwarsa (Berita Acara Pemusnahan).

4. **Laporan & Ekspor:**
   - Laporan Kartu Stok (Stock Card) per item dan per batch.
   - Laporan Mutasi Bulanan (Saldo Awal, Masuk, Keluar, Rusak/Expired, Saldo Akhir) format standar pelaporan logistik KB.
   - Fitur ekspor ke Excel/CSV dan cetak PDF (Surat Bukti Barang Keluar / SBBK).

# DATABASE SCHEMA REQUIREMENTS
Rancang skema tabel yang ternormalisasi dengan baik beserta relasi dan foreign key constraints:
- `users` (`id`, `name`, `email`, `password`, `role`)
- `categories` (`id`, `name`, `description`)
- `contraceptives` (`id`, `category_id`, `code`, `name`, `brand`, `unit`, `min_stock`, `description`)
- `contraceptive_batches` (`id`, `contraceptive_id`, `batch_number`, `expired_date`, `initial_qty`, `current_qty`, `unit_price`)
- `facilities` (`id`, `code`, `name`, `type`, `address`, `pic_name`, `phone`)
- `stock_transactions` (`id`, `reference_number`, `type` ['in', 'out', 'adjustment', 'expired'], `facility_id` nullable, `user_id`, `transaction_date`, `notes`)
- `stock_transaction_items` (`id`, `stock_transaction_id`, `contraceptive_batch_id`, `quantity`, `notes`)

# CODE QUALITY & ARCHITECTURE GUIDELINES
1. **Backend:** Gunakan Form Request Validation, DB Transactions (`DB::transaction`) untuk setiap mutasi stok guna mencegah *race condition*, dan Eloquent API Resources / Inertia Props typing.
2. **Frontend (TypeScript 7 & React 19.3):** Definisikan interface/type yang ketat di `resources/js/types/index.d.ts`. Hindari penggunaan tipe `any`. Pisahkan logic ke dalam custom hooks dan komponen UI yang modular.
3. **UX & Validasi:** Pastikan halaman login langsung dapat diuji dengan kredensial `cimet@mampir.my.id` / `gantengmax`, sertakan tombol "Auto-fill Demo Admin" pada halaman login untuk memudahkan pengujian.

# EXECUTION STEPS
Kerjakan secara bertahap dan terstruktur:
1. Setup struktur proyek Laravel 13 + Inertia + React 19.3 + TypeScript 7 + Vite 8.
2. Buat seluruh file Migration, Model (beserta relasi), dan `DatabaseSeeder` (termasuk user admin dan data dummy realistis untuk ALOKON).
3. Implementasikan Controller dan Service Layer (khususnya `StockService` untuk logika FEFO).
4. Bangun halaman frontend React TypeScript lengkap dengan navigasi sidebar, tabel data dengan pencarian & filter, modal transaksi, dan dashboard analitik.
5. Berikan perintah terminal lengkap (`composer`, `npm`, `php artisan migrate --seed`) untuk menjalankan proyek.