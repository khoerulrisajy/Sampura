# Task List Pengembangan Proyek: SAMPURA
**Platform Pengaduan dan Informasi Pengangkutan Sampah**  
**Cakupan Wilayah:** Wilayah RW (Rukun Warga) — Kota Batam  
**Acuan Dokumen:** PRD, Diagram ERD (8 Tabel), & UI/UX Design System

---

## Panduan Referensi Cepat (Quick Reference)
* **Tech Stack Front-End:** React.js (Vite), Tailwind CSS, React Router DOM, Leaflet.js + OpenStreetMap, Lucide React
* **Tech Stack Back-End:** Supabase (PostgreSQL, Supabase Auth, Supabase Storage, Edge Functions / PostgreSQL RPC)
* **Design System:**
  * **Warna:** Hijau Tua (`#2C6705`), Hijau Muda (`#6BA24B`), Cream (`#F8F9F4`), Abu Gelap (`#2E2E2E`)
  * **Tipografi:** Poppins (`SemiBold` untuk Heading, `Medium` untuk Subheading, `Regular` untuk Body Text)
  * **Spacing:** `24px` konsisten antar elemen utama
* **Daftar Role Sistem:**
  * `public` (Masyarakat — Tanpa Login, akses via Nomor Laporan + Kode Akses Rahasia)
  * `admin_rw` (Admin RW — Verifikasi laporan, tolak, teruskan ke WA Pemerintah, update status)
  * `petugas_kebersihan` (Petugas Kebersihan — CRUD & aktivasi jadwal pengangkutan sampah)

---

## Fase 0: Persiapan & Inisialisasi Proyek (Setup & Environment)
- [ ] **0.1 Inisialisasi Repository & Proyek Front-End**
  - [ ] Buat repository Git & hubungkan ke GitHub.
  - [ ] Inisialisasi proyek React.js menggunakan Vite (`npm create vite@latest`).
  - [ ] Instal dependensi utama: `tailwindcss`, `react-router-dom`, `lucide-react`, `leaflet`, `react-leaflet`, dan `@supabase/supabase-js`.
- [ ] **0.2 Konfigurasi Design System di Tailwind CSS**
  - [ ] Impor Google Fonts **Poppins** (400 Regular, 500 Medium, 600 SemiBold) pada `index.html` / CSS utama.
  - [ ] Daftarkan palet warna kustom di `tailwind.config.js`:
    - `primary`: `#2C6705` (Hijau Tua)
    - `secondary`: `#6BA24B` (Hijau Muda)
    - `surface`: `#F8F9F4` (Cream)
    - `dark`: `#2E2E2E` (Abu Gelap)
- [ ] **0.3 Konfigurasi Proyek Supabase**
  - [ ] Buat proyek baru di dashboard Supabase.
  - [ ] Siapkan file `.env.local` di Front-End untuk menyimpan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (pastikan `service_role_key` **tidak** pernah diletakkan di kode Front-End).
  - [ ] Buat helper koneksi client Supabase (`src/lib/supabaseClient.js`).

---

## Fase 1: Back-End & Database (Supabase Core — Priority 1)
### 1.1 Pembuatan Skema Tabel Database (Sesuai ERD 8 Tabel)
- [x] **Tabel `rw_areas`**: `id` (UUID, PK), `rw_number` (TEXT, Unique), `area_name` (TEXT), `created_at` (TIMESTAMPTZ).
- [x] **Tabel `categories`**: `id` (UUID, PK), `name` (TEXT), `description` (TEXT), `is_active` (BOOLEAN), `created_at` (TIMESTAMPTZ).
- [x] **Tabel `profiles`**: `id` (UUID, PK, FK ke `auth.users`), `full_name` (TEXT), `role` (TEXT: `'admin_rw'` atau `'petugas_kebersihan'`), `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ).
- [x] **Tabel `reports`**:
  - `id` (UUID, PK)
  - `report_number` (TEXT, Unique, format `LPR-YYYYMMDD-XXXX`)
  - `rw_id` (UUID, FK ke `rw_areas.id`)
  - `category_id` (UUID, FK ke `categories.id`)
  - `reporter_name` (TEXT, Nullable/Opsional)
  - `reporter_phone` (TEXT, Nullable/Opsional)
  - `title` (TEXT, Not Null)
  - `description` (TEXT, Not Null)
  - `address` (TEXT, Not Null)
  - `latitude` (NUMERIC, Not Null)
  - `longitude` (NUMERIC, Not Null)
  - `status` (TEXT, Default: `'Menunggu'`, 6 status standar: `Menunggu`, `Diverifikasi`, `Diteruskan`, `Dalam Penanganan`, `Selesai`, `Ditolak`)
  - `rejection_reason` (TEXT, Nullable — wajib jika `Ditolak`)
  - `forwarded_at` (TIMESTAMPTZ, Nullable)
  - `forwarded_by` (UUID, FK ke `profiles.id`, Nullable)
  - `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)
- [ ] **Tabel `report_images`**: `id` (UUID, PK), `report_id` (UUID, FK ke `reports.id`), `image_url` (TEXT), `created_at` (TIMESTAMPTZ).
- [ ] **Tabel `report_access_tokens`**: `id` (UUID, PK), `report_id` (UUID, FK ke `reports.id`), `token_hash` (TEXT), `created_at` (TIMESTAMPTZ).
- [ ] **Tabel `report_status_history`**:
  - `id` (UUID, PK)
  - `report_id` (UUID, FK ke `reports.id`)
  - `old_status` (TEXT, Nullable)
  - `new_status` (TEXT, Not Null)
  - `public_note` (TEXT, Nullable)
  - `internal_note` (TEXT, Nullable)
  - `changed_by` (UUID, FK ke `profiles.id`, Nullable)
  - `created_at` (TIMESTAMPTZ)
- [ ] **Tabel `collection_schedules`**:
  - `id` (UUID, PK)
  - `area` (TEXT, Not Null)
  - `day` (TEXT, Not Null)
  - `start_time` (TIME, Not Null)
  - `end_time` (TIME, Nullable)
  - `description` (TEXT, Nullable)
  - `is_active` (BOOLEAN, Default: `true`)
  - `updated_by` (UUID, FK ke `profiles.id`)
  - `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)

### 1.2 Penyimpanan File & Seeding Data Awal
- [x] **Supabase Storage**: Buat bucket `report-images` dengan pembatasan tipe file gambar (`image/jpeg`, `image/png`, `image/webp`) dan batas ukuran per file.
- [x] **Data Seeding**:
  - [x] Isi data awal daftar wilayah RW pada tabel `rw_areas`.
  - [x] Isi 4 kategori masalah sampah utama pada tabel `categories`.
  - [x] Buat akun `admin_rw` dan `petugas_kebersihan` di Supabase Auth beserta datanya di tabel `profiles`.

### 1.3 Keamanan Row Level Security (RLS) & Fungsi Server (RPC / Edge Functions)
- [x] **Aktifkan RLS pada seluruh 8 tabel.**
- [x] **Kebijakan RLS Tabel Master (`rw_areas`, `categories`, `collection_schedules`)**:
  - [x] Publik hanya bisa membaca (`SELECT`) kategori dan jadwal yang berstatus `is_active = true`, serta membaca daftar `rw_areas`.
  - [x] Hanya role `petugas_kebersihan` yang diizinkan melakukan `INSERT`, `UPDATE`, atau `DELETE` pada `collection_schedules`.
- [x] **Kebijakan RLS Tabel Laporan (`reports`, `report_images`, `report_status_history`, `report_access_tokens`)**:
  - [x] Blokir akses `SELECT` publik secara langsung ke tabel `reports`, `report_access_tokens`, dan `report_status_history`.
  - [x] Berikan akses `SELECT` dan `UPDATE` penuh kepada pengguna terautentikasi dengan role `admin_rw`.
- [x] **Fungsi Server 1 — Pengiriman Laporan Publik (`submit_public_report`)**:
  - [x] Validasi input wajib (`p_rw_id`, `p_category_id`, judul, deskripsi, alamat, koordinat) dan batasi maksimal 5 foto per laporan.
  - [x] Generate `report_number` unik otomatis (format: `LPR-YYYYMMDD-XXXX`).
  - [x] Generate **Kode Akses Rahasia** acak (plain text) dan simpan hasil hash-nya (`token_hash` menggunakan ekstensi `pgcrypto`) ke tabel `report_access_tokens`.
  - [x] Simpan data ke `reports`, `report_images`, dan buat log awal di `report_status_history` dengan `new_status = 'Menunggu'`.
  - [x] Kembalikan `report_number` dan `access_code` satu kali ke response Front-End.
- [x] **Fungsi Server 2 — Cek Status Laporan Publik (`get_public_report_status`)**:
  - [x] Terima parameter `report_number` (mendukung format baru `LPR-...` dan lama `SMP-...`) tanpa perlu login.
  - [x] Kembalikan detail laporan publik (termasuk `rw_number` dan `area_name`), foto laporan, alasan penolakan (jika ada), serta riwayat status yang **hanya** memuat `public_note` (sembunyikan `internal_note` dan data pribadi pelapor).

---

## Fase 2: Front-End — Komponen Dasar & Routing (Priority 1)
- [ ] **2.1 Struktur Routing (`React Router DOM`)**
  - [ ] Rute Publik: `/`, `/lapor`, `/konfirmasi`, `/cek-status`, `/jadwal`, `/tentang`, `/faq`, `/kontak`, `/panduan`.
  - [ ] Rute Auth Internal: `/login`.
  - [ ] Rute Terproteksi Admin RW (`ProtectedRoute` khusus `admin_rw`): `/admin/dashboard`, `/admin/laporan`, `/admin/laporan/:id`, `/admin/jadwal`.
  - [ ] Rute Terproteksi Petugas (`ProtectedRoute` khusus `petugas_kebersihan`): `/petugas/dashboard`, `/petugas/jadwal`.
- [ ] **2.2 Pembuatan Komponen UI Reusable**
  - [ ] `Navbar` & `Footer` responsif untuk halaman publik, serta `Sidebar`/`Topbar` untuk dashboard internal.
  - [ ] `StatusBadge`: Komponen warna konsisten untuk 5 status (*Menunggu Verifikasi*, *Ditolak*, *Diteruskan ke Pemerintah*, *Dalam Penanganan*, *Selesai*).
  - [ ] `StatusTimeline`: Komponen vertikal penampil riwayat perkembangan laporan.
  - [ ] `MapPicker` & `MapViewer`: Komponen peta interaktif menggunakan Leaflet.js & OpenStreetMap untuk memilih dan menampilkan koordinat lokasi sampah.
  - [ ] `ImageUploader`: Komponen unggah foto dengan preview dan pembatasan maksimal 5 foto.
  - [ ] `ConfirmModal` & `ToastNotification`: Modal konfirmasi tindakan dan notifikasi berhasil/gagal.

---

## Fase 3: Front-End — Website Publik Masyarakat (Priority 1 & 2)
- [ ] **3.1 Halaman Beranda (`/`)**
  - [ ] Hero section dengan tagline *"BERSAMA JAGA LINGKUNGAN"* dan tombol CTA *"Lapor Sampah"*.
  - [ ] Bagian penjelasan singkat tentang Sampura dan 3 nilai utama (*Mudah, Transparan, Terkoordinasi*).
  - [ ] Bagian visualisasi alur cara kerja platform (*Lapor $\rightarrow$ Informasi $\rightarrow$ Pantau $\rightarrow$ Tindak Lanjut*).
  - [ ] Akses cepat ke halaman Jadwal Pengangkutan dan Cek Status Laporan.
- [x] **3.2 Halaman Lapor Sampah (`/lapor`)**
  - [x] Form pengaduan tanpa login: Pilih Wilayah RW (wajib), Jenis Sampah (wajib, 4 kategori utama), Judul Laporan (wajib), Deskripsi (wajib), Alamat (wajib), Titik Koordinat Peta (wajib), Upload Foto (opsional, maks 5 foto).
  - [x] Integrasi unggah foto ke Supabase Storage dan pemanggilan fungsi `submit_public_report` (`p_rw_id`).
- [x] **3.3 Halaman Konfirmasi Laporan (`/konfirmasi`)**
  - [x] Tampilkan pesan berhasil dan **Nomor Laporan** format `LPR-...` dengan tombol *Salin*.
  - [x] Tombol navigasi menuju halaman Cek Status Laporan atau kembali ke Beranda.
- [x] **3.4 Halaman Cek Status Laporan (`/cek-status`)**
  - [x] Halaman pencarian privat berdasarkan **Nomor Laporan** tanpa perlu login dan tanpa menampilkan daftar laporan warga lain.
  - [x] Tampilkan detail laporan (Nomor, Judul, Jenis Sampah, Wilayah RW & Lokasi, Tanggal Kirim, Deskripsi, Foto Bukti, Status Terkini).
  - [x] Tampilkan kotak informasi khusus **Alasan Penolakan** apabila laporan berstatus *Ditolak*.
  - [x] Tampilkan timeline riwayat perubahan status beserta waktu dan `public_note` tanpa catatan internal Admin RW.
- [x] **3.5 Halaman Jadwal Pengangkutan Sampah (`/jadwal` & `/tentang`)**
  - [x] Tampilkan daftar jadwal pengangkutan yang aktif (`is_active = true`) meliputi Wilayah RW, Area/Perumahan, Hari, dan Jam Pengangkutan.
  - [x] Fitur filter jadwal berdasarkan **Wilayah RW**.
- [x] **3.6 Halaman Informasi Pendukung (`/tentang`, `/faq`, `/kontak`, `/panduan`)**
  - [x] Halaman Tentang Kami, FAQ, Kontak Kami, dan Panduan Penggunaan sesuai alur pengelolaan Wilayah RW.

---

## Fase 4: Front-End — Dashboard Admin RW (Priority 1 & 2)
- [x] **4.1 Autentikasi & Ringkasan Dashboard (`/admin/dashboard`)**
  - [x] Halaman Login dengan pengecekan role `admin_rw`.
  - [x] Kartu ringkasan statistik aktual (Semua Laporan + 6 status: Menunggu, Diverifikasi, Diteruskan, Dalam Penanganan, Selesai, Ditolak) serta pengelompokan laporan berdasarkan **Wilayah RW**.
- [x] **4.2 Daftar Laporan Masuk (`/admin/laporan`)**
  - [x] Tabel daftar laporan (Nomor Laporan, Wilayah RW, Jenis Sampah, Lokasi, Tanggal, Dropdown 6 Status, Tombol Detail).
  - [x] Fitur pencarian kata kunci serta filter berdasarkan **Wilayah RW** dan **Status**.
- [x] **4.3 Detail, Validasi & Penerusan Laporan (`/admin/laporan/:id`)**
  - [x] Tampilan lengkap data laporan, Wilayah RW, deskripsi, alamat, titik peta Leaflet, dan galeri foto bukti.
  - [x] **Aksi 1 — Verifikasi Laporan**: Admin RW memeriksa dan memvalidasi laporan masyarakat (`Diverifikasi`).
  - [x] **Aksi 2 — Tolak Laporan**: Tombol *Tolak* yang membuka modal wajib isi alasan penolakan (`rejection_reason`), mengubah status ke *Ditolak*, dan menyimpan ke riwayat status.
  - [x] **Aksi 3 — Teruskan ke Pemerintah via WhatsApp**:
    - [x] Tombol *Teruskan ke WhatsApp Pemerintah* yang memformat otomatis Nomor Laporan, Wilayah RW, Kategori, Deskripsi, Lokasi/Koordinat, dan tautan foto ke URL WhatsApp (`https://wa.me/...`).
    - [x] Tombol *Konfirmasi Terkirim* untuk mengubah status menjadi *Diteruskan* serta mencatat `forwarded_at` dan `forwarded_by`.
- [x] **4.4 Pembaruan Status & Riwayat Laporan**
  - [x] Dropdown 6 status konsisten pada tabel dan modal *Perbarui Status Laporan* (`Menunggu`, `Diverifikasi`, `Diteruskan`, `Dalam Penanganan`, `Selesai`, `Ditolak`).
  - [x] Input terpisah untuk **Keterangan Publik (`public_note`)** yang dapat dilihat warga dan **Catatan Internal (`internal_note`)** khusus dokumentasi Admin RW.
  - [x] Tampilan log riwayat status lengkap beserta nama Admin RW pengubah dan waktu perubahan.
- [ ] **4.5 Lihat Jadwal Pengangkutan (`/admin/jadwal`)**
  - [ ] Tampilan daftar jadwal pengangkutan (hanya baca / *read-only* untuk Admin RW sesuai PRD Bagian 5.3.3).

---

## Fase 5: Front-End — Dashboard Petugas Kebersihan (Priority 2)
- [ ] **5.1 Autentikasi & Dashboard Jadwal (`/petugas/dashboard`)**
  - [ ] Login dengan pengecekan role `petugas_kebersihan` (tanpa akses ke data laporan warga).
  - [ ] Kartu ringkasan jumlah jadwal pengangkutan yang Aktif dan Nonaktif.
- [ ] **5.2 Pengelolaan Jadwal Pengangkutan (`/petugas/jadwal`)**
  - [ ] Tabel daftar seluruh jadwal pengangkutan (Area, Hari, Jam Mulai, Jam Selesai, Keterangan, Status Aktif).
  - [ ] Form/Modal **Tambah Jadwal Baru** dan **Edit Jadwal**.
  - [ ] Tombol toggle **Aktifkan / Nonaktifkan Jadwal** (`is_active`) yang langsung memperbarui tampilan di halaman publik.

---

## Fase 6: Keamanan Lanjutan, Pengujian & Deployment (Priority 3)
- [ ] **6.1 Penguatan Keamanan & Anti-Spam**
  - [ ] Pasang proteksi CAPTCHA / Cloudflare Turnstile pada form Lapor Sampah dan form Cek Status.
  - [ ] Terapkan pembatasan frekuensi request (*rate limiting*) untuk mencegah spam laporan dan *brute-force* kode akses.
  - [ ] Kompresi ukuran gambar otomatis di sisi client sebelum diunggah ke Supabase Storage agar hemat kuota dan cepat dimuat.
- [ ] **6.2 Checklist Kriteria Penerimaan (Acceptance Criteria Testing)**
  - [ ] Masyarakat berhasil mengirim laporan tanpa login dan menerima Nomor Laporan + Kode Akses.
  - [ ] Masyarakat tidak bisa melihat laporan orang lain hanya dengan menebak Nomor Laporan tanpa Kode Akses.
  - [ ] Alasan penolakan tampil dengan jelas di halaman Cek Status ketika laporan ditolak Admin RW.
  - [ ] Catatan internal (`internal_note`) Admin RW dipastikan **tidak** bocor di halaman publik maupun di response jaringan (Network tab).
  - [ ] Penerusan WhatsApp hanya mengubah status laporan setelah Admin RW menekan konfirmasi pengiriman.
  - [ ] Admin RW tidak bisa mengubah jadwal pengangkutan, dan Petugas Kebersihan tidak bisa mengakses atau mengubah laporan masyarakat.
  - [ ] Seluruh halaman tampil rapi dan responsif di layar Smartphone, Tablet, dan Desktop.
- [ ] **6.3 Deployment Produksi**
  - [ ] Hubungkan repository GitHub ke **Vercel**.
  - [ ] Konfigurasikan Environment Variables di dashboard Vercel dan lakukan pengujian akhir pada URL produksi.