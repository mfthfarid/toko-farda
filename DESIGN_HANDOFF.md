# DESIGN HANDOFF — Toko Farda `web_app`

Dokumen serah terima desain ke implementasi (Antigravity / agen coding lain).
Melengkapi `PRODUCT.md`: **PRODUCT.md menjelaskan apa dan mengapa, dokumen ini menjelaskan bagaimana tampilannya dan urutan mengerjakannya.**

Bahasa: semua teks antarmuka berbahasa Indonesia. Komentar kode dan dokumentasi boleh Indonesia; nama variabel/komponen memakai bahasa Inggris atau Indonesia secara konsisten (lihat bagian 6).

---

## 0. Cara memakai dokumen ini

Urutan prioritas jika ada pertentangan:

1. `PRODUCT.md` (fakta bisnis dan batasan)
2. `DESIGN_HANDOFF.md` ini (keputusan desain final)
3. File HTML Lovable di `design/lovable/` (referensi struktur dan class)
4. Screenshot di `design/screenshots/` (pembanding visual)

Struktur folder yang diharapkan di repo:

```
toko-farda/
├── PRODUCT.md
├── DESIGN_HANDOFF.md
├── design/
│   ├── lovable/        ← semua file .html dari Lovable
│   └── screenshots/    ← semua file .png
├── backend_api/        ← Go (sumber kebenaran data dan aturan bisnis)
├── mobile_app/         ← React Native CLI (jangan diubah)
└── web_app/            ← React 19 + Vite (target pekerjaan)
```

Aturan kerja untuk agen (berlaku di semua fase):

- Kerjakan **satu fase per permintaan**. Tulis rencana singkat sebelum mengubah file.
- **Jangan mengarang** data bisnis: harga, stok, ongkir, metode bayar, alamat toko, jam buka, testimoni, promo, logo, foto. Data yang belum ada tampil sebagai state kosong atau berlabel "Data Contoh" (hanya di mode pengembangan).
- Jika menemui hal yang belum diputuskan (bagian 12), **berhenti dan tanyakan**, jangan memilih sendiri.
- Skill agen (Impeccable, Modern Web Guidance, dan lainnya) hanyalah pembantu. Jika sarannya bertentangan dengan `PRODUCT.md` atau dokumen ini, ikuti dokumen. Lihat "Skill per fase" di bagian 13.
- **Jangan menyentuh database utama/produksi.** Berkas migrasi boleh dibuat dan dijalankan hanya pada database lokal/pengembangan. Jangan membaca atau memakai kredensial produksi; minta pengguna mengonfirmasi bahwa targetnya database lokal sebelum menjalankan migrasi atau seed, dan jangan menampilkan isi `.env` di jawaban.
- Keamanan mengikuti **bagian 10**. Otorisasi yang sebenarnya ada di `backend_api`; guard rute di web hanya kenyamanan pengguna. Perubahan di `backend_api` perlu persetujuan saya karena `mobile_app` memakai backend yang sama.
- Sebelum menyatakan selesai: jalankan `lint`, `typecheck`, `test`, dan `build`. **Jangan memakai browser dan jangan terhubung ke Chrome pengguna.** Pengujian tampilan dilakukan pemilik toko (bagian 9.1); sertakan daftar periksa manual khusus fase di laporan.
- Akses minimum: bekerja hanya di dalam folder proyek; jangan meminta kredensial, akses akun, atau izin tambahan.
- **Jangan menjalankan perintah git yang mengubah repo atau terhubung ke remote**: commit, push, pull, fetch, checkout, branch, merge, rebase, reset, stash, dan sejenisnya. Pengguna mengelola git secara manual. Perintah baca-saja seperti `git status` dan `git diff` boleh.
- Setelah fase selesai, laporkan ringkasan perubahan dan daftar berkas yang diubah agar pengguna dapat meninjau dan melakukan commit sendiri.

---

## 1. Keputusan desain final

Desain Lovable disetujui sebagai dasar, dengan perubahan berikut. **Perubahan ini mengalahkan HTML Lovable.**

| Topik                   | Keputusan                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Radius                  | Kartu 12px, input/tombol/stepper 10px, badge 8px. Bentuk pill (`rounded-full`) **hanya** untuk chip kategori dan pill pilihan satuan.                                                                                                                                                                                                                                                                               |
| Gradient                | **Hanya untuk banner** (hero beranda, banner konteks di halaman masuk). Tidak dipakai di kartu, tombol, atau latar halaman.                                                                                                                                                                                                                                                                                         |
| Shadow                  | Tidak dipakai pada elemen biasa. Pemisahan lewat border `line`. Pengecualian: overlay (modal/bottom sheet) boleh memakai `shadow-sm`.                                                                                                                                                                                                                                                                               |
| Tab bar mobile          | Bar rata menempel di bawah layar (border atas, latar putih), **bukan** kapsul melayang.                                                                                                                                                                                                                                                                                                                             |
| Touch target            | Minimal **44px** tinggi untuk tombol utama dan input; kontrol kecil (stepper, ikon hapus) minimal **40px**.                                                                                                                                                                                                                                                                                                         |
| Ukuran teks             | Minimal **12px**. Tidak ada teks 9-11px.                                                                                                                                                                                                                                                                                                                                                                            |
| Pill satuan             | Hanya menampilkan label satuan (contoh `5 kg`), tinggi minimal 40px. Harga ditampilkan **sekali** di bawahnya mengikuti satuan terpilih. Pada kartu produk, maksimal 3 pill terlihat; sisanya menjadi tautan "+N lagi" ke halaman detail, dan satuan terpilih selalu terlihat.                                                                                                                                      |
| Biaya Layanan           | **Dihapus** dari UI sampai ada keputusan bisnis. Total = subtotal + ongkir.                                                                                                                                                                                                                                                                                                                                         |
| Badge "Pelanggan Setia" | **Dihapus** dari halaman akun.                                                                                                                                                                                                                                                                                                                                                                                      |
| Login Google            | **Tidak ada di versi awal** (belum diputuskan). Jangan render tombolnya.                                                                                                                                                                                                                                                                                                                                            |
| Opsi pengambilan        | Tambah **"Ambil di Toko"** (ongkir Rp0, alamat tidak wajib) berdampingan dengan "Antar ke Rumah" di keranjang dan checkout. Sesuai `PRODUCT.md`.                                                                                                                                                                                                                                                                    |
| Metode pembayaran       | Tiga opsi sementara: **Bayar di Toko** (hanya untuk Ambil di Toko), **COD** (hanya untuk Antar ke Rumah), dan **QRIS** (untuk keduanya). QRIS pada rilis awal berupa **QRIS statis dengan konfirmasi manual oleh admin**; payment gateway menyusul di pembaruan berikutnya. Kartu **Transfer Bank** (BCA, Mandiri, BRI, BNI) di desain Lovable **dihapus**. Ketersediaan tiap metode dirender dari konfigurasi/API. |
| Pemilih wilayah         | Dropdown tunggal "Kecamatan / Kota" di desain Lovable diganti `WilayahSelect` empat tingkat (provinsi, kota/kabupaten, kecamatan, desa/kelurahan), baik di estimasi ongkir maupun form alamat (bagian 7).                                                                                                                                                                                                           |
| Tema                    | Hanya terang pada rilis awal. **Tanpa mode gelap**; deklarasikan `color-scheme: light` agar browser tidak menggelapkan tampilan secara otomatis.                                                                                                                                                                                                                                                                    |
| Istilah                 | Gunakan "Ambil di Toko", "Antar ke Rumah". Hindari kata Inggris seperti "Sameday".                                                                                                                                                                                                                                                                                                                                  |
| Hitungan "barang"       | "N barang" = jumlah **baris produk** di keranjang (bukan total kuantitas). Terapkan sama di semua layar.                                                                                                                                                                                                                                                                                                            |
| Stok                    | Pada kartu produk dan halaman detail, tampilkan satu baris stok untuk satuan terpilih: "Stok: N" dengan angka lengkap dan pemisah ribuan Indonesia, aksen amber bila menipis, dan "Stok habis" bila 0 (tombol tambah nonaktif). Data berasal dari server saat halaman dimuat dan divalidasi ulang di keranjang dan checkout; tanpa pembaruan langsung (polling) pada rilis awal.                                    |
| Logo                    | Belum ada logo asli. Gunakan wordmark teks "Toko Farda" (tile "F" biru dari Lovable boleh dipakai sebagai penanda sementara). Jangan membuat logo baru.                                                                                                                                                                                                                                                             |
| Foto                    | Hero dari `assets.lovable.dev` hanya placeholder. Foto produk dari Cloudinary. Jangan menyalin gambar Lovable ke produksi.                                                                                                                                                                                                                                                                                          |

---

## 2. Design tokens (Tailwind v4)

Tailwind v4 dengan plugin Vite (`@tailwindcss/vite`), tanpa `tailwind.config.js`. Letakkan di `src/index.css`:

```css
@import "tailwindcss";

@theme {
  /* Warna (dari Lovable) */
  --color-brand: #2563eb;
  --color-brand-soft: #eaf1fe;
  --color-accent: #f59e0b;
  --color-accent-ink: #92400e; /* teks di atas latar aksen lembut */
  --color-ink: #0f1b33;
  --color-mute: #5a6580; /* periksa kontras >= 4.5:1 di atas ground */
  --color-line: #e3e8f1;
  --color-ground: #f5f7fb;
  --color-danger: #dc2626; /* teks/ikon bahaya, kontras AA di atas putih */

  /* Tipografi */
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;

  /* Radius (keputusan final) */
  --radius-badge: 8px;
  --radius-control: 10px;
  --radius-card: 12px;
  /* pill = rounded-full, khusus chip dan pill satuan */
}

:root {
  --gradient-banner: linear-gradient(
    120deg,
    #dce8ff 0%,
    #eef4ff 55%,
    #fff4dd 100%
  );
}

html {
  font-family: var(--font-sans);
  background: var(--color-ground);
  color: var(--color-ink);
}
```

Font: pasang lokal, **jangan** memakai `@import` Google Fonts.

```
npm i @fontsource/plus-jakarta-sans
```

Pakai hanya subset latin. Pilih salah satu: versi variable (`@fontsource-variable/plus-jakarta-sans`, satu berkas) atau maksimal tiga bobot statis (500, 700, 800). Ukur ukuran berkas font di Fase 8 dan pilih yang lebih kecil. Gunakan `font-display: swap` dan preload berkas font utama.

Tema: hanya terang. Pasang `<meta name="color-scheme" content="light">` di `index.html` dan `:root { color-scheme: light; }` di CSS. Jangan menambah variabel atau kelas mode gelap.

Skala tipografi (px): 12 (badge, caption), 13 (label form, teks sekunder), 14 (isi, nama produk), 15-16 (harga, judul kartu), 17-22 (judul halaman), 28-34 (hero desktop). Bobot: 500 isi, 700 label dan nama produk, 800 judul dan harga. Jangan memakai `font-semibold` (600): bobot itu tidak dimuat dan browser memetakannya ke 700, jadi tulis `font-medium` atau `font-bold` secara eksplisit.

Spasi: kelipatan 4px. Padding halaman 16px di mobile, 24px di tablet, 40px di desktop. Kontainer maksimum 1280px, tengah.

Ikon: set satu gaya garis (stroke 1.8-2), disarankan `lucide-react`. Ikon di HTML Lovable adalah SVG inline sederhana; gantikan dengan set yang konsisten.

---

## 3. Breakpoint dan layout

Pakai breakpoint bawaan Tailwind sebagai titik awal, sesuaikan dengan kebutuhan konten (bukan model perangkat).

| Lebar             | Navigasi                                                                                                                      | Grid katalog                                                   | Keranjang & checkout                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| < 640 (HP)        | Header ringkas + tab bar bawah (Beranda, Katalog, Keranjang, Akun)                                                            | 2 kolom                                                        | 1 kolom; tombol aksi menempel di bawah                                          |
| 640-1023 (tablet) | Seperti HP                                                                                                                    | 3 kolom                                                        | 1 kolom, lebar konten dibatasi ±640px dan di tengah                             |
| ≥ 1024 (laptop)   | Header atas penuh (logo, menu Beranda/Katalog/Cek Ongkir, pencarian, keranjang, Masuk/Akun). **Tab bar bawah disembunyikan.** | Sidebar kategori+filter 240px, grid 3 kolom (4 kolom di ≥1280) | 2 kolom: daftar/form kiri, ringkasan menempel (`sticky`) kanan, lebar 360-400px |

Prinsip layout:

- Desktop **bukan** mobile yang dilebarkan. Beranda desktop mengikuti `design/lovable/Beranda__Dekstop_.html`. Layout desktop halaman lain (katalog, detail, keranjang, checkout) mengikuti tabel di atas.
- Mobile: kurangi tumpukan elemen tetap di bawah layar. Bila bar keranjang ("N barang • Rp…") dan tab bar muncul bersamaan, gabungkan menjadi satu blok dengan bar keranjang di atas tab bar tanpa celah. Pencarian di header **menyusut/menghilang saat scroll turun** dan muncul lagi saat scroll naik.
- Tab bar dan bar keranjang **disembunyikan** di alur masuk dan checkout.
- Tidak ada horizontal overflow pada 320px. Daftar chip yang bisa digeser horizontal dikecualikan (`overflow-x-auto` pada wadahnya saja).
- `<meta name="viewport" content="width=device-width, initial-scale=1">` dan `<html lang="id">`.

---

## 4. Peta layar dan rute

Rute memakai React Router. Setiap rute di-_lazy-load_ (`React.lazy`).

| Rute                    | Layar                                 | Sumber desain                            | Catatan                                                                                                      |
| ----------------------- | ------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `/`                     | Beranda                               | `Beranda.html`, `Beranda__Dekstop_.html` | Hero (boleh gradient), chip kategori, produk pilihan, kartu cek ongkir.                                      |
| `/katalog`              | Katalog + pencarian + filter + urutan | `Katalog_Produk.html`                    | Query string: `?kategori=…&q=…&urut=…`. Desktop: sidebar.                                                    |
| `/produk/:id`           | Detail produk                         | **Belum ada desain**                     | Spesifikasi di 4.1.                                                                                          |
| `/keranjang`            | Keranjang + estimasi ongkir           | `Keranjang.html`                         | Tanpa login.                                                                                                 |
| `/cek-ongkir`           | Cek ongkir mandiri                    | Kartu di beranda                         | Menggunakan komponen yang sama dengan keranjang.                                                             |
| `/masuk`                | Masuk / Daftar                        | `Login_Registrasi.html`                  | `?lanjut=/checkout/alamat`. Form **Daftar** belum didesain (4.2).                                            |
| `/checkout/alamat`      | Langkah 1: alamat                     | `Pengisian_Alamat_Pengiriman.html`       | Dilewati bila "Ambil di Toko" (langsung ke konfirmasi). Wajib login.                                         |
| `/checkout/konfirmasi`  | Langkah 2: konfirmasi & pembayaran    | `Konfirmasi_Pesanan_Pembayaran.html`     | Wajib login. Kartu "Transfer Bank" diganti metode di bagian 1.                                               |
| `/pesanan/:id/berhasil` | Pesanan berhasil                      | **Belum ada desain**                     | Spesifikasi di 4.3.                                                                                          |
| `/akun`                 | Akun                                  | `Menu_Akun_Lokasi_Toko.html`             | Tanpa badge "Pelanggan Setia". Kartu "Toko Fisik" tampil **hanya** jika data toko tersedia dari konfigurasi. |
| `/akun/pesanan`         | Riwayat pesanan                       | **Belum ada desain**                     | 4.4.                                                                                                         |
| `/akun/pesanan/:id`     | Detail pesanan                        | **Belum ada desain**                     | 4.4.                                                                                                         |
| `/akun/alamat`          | Alamat tersimpan                      | Belum ada desain                         | Fase lanjutan; boleh ditunda.                                                                                |
| `*`                     | Halaman tidak ditemukan (404)         | Lihat 4.6                                | Rute penangkap semua URL yang tidak dikenal.                                                                 |

> **Catatan keamanan:** guard rute di web hanya mengatur tampilan. Akses ke data milik pengguna harus ditegakkan di backend (bagian 10.1).

### 4.1 Detail produk (spesifikasi)

- Mobile: gambar persegi di atas (rasio 1:1, `object-cover`), lalu nama, pill satuan, harga satuan terpilih, teks stok satuan terpilih, deskripsi, lalu **bar aksi menempel di bawah** (stepper + "Tambah ke Keranjang").
- Desktop (≥1024): dua kolom; gambar kiri (maks. 520px), info kanan; tombol aksi di kolom info (tidak menempel).
- Berpindah satuan memperbarui harga dan stok. Satuan yang stoknya 0 tampil nonaktif (coret/abu), tetap bisa dilihat.
- Jika semua satuan habis: tombol berubah menjadi "Stok Habis" (nonaktif).
- Breadcrumb singkat di desktop: Beranda › Kategori › Nama produk.

### 4.2 Form Daftar

Tab segmented "Masuk | Daftar Akun Baru" sudah ada di desain. Isi tab Daftar: Nama, Nomor WhatsApp, Email (opsional bila backend mengizinkan), Kata Sandi, Ulangi Kata Sandi, tombol "Daftar & Lanjut ke Checkout". Gunakan komponen `Input` yang sama. Field yang wajib mengikuti validasi `backend_api`; baca handler pendaftaran sebelum menentukan.

### 4.3 Pesanan berhasil

Satu kolom: ikon centang, "Pesanan Berhasil Dibuat", nomor pesanan, ringkasan singkat (metode antar/ambil, total), tombol utama "Lihat Pesanan" dan tombol sekunder "Lanjut Belanja". Jangan menjanjikan estimasi waktu atau tindakan yang tidak ditentukan backend.

Untuk pesanan **QRIS**: tampilkan gambar QR dari pengaturan toko, nominal persis (dengan tombol salin), nomor pesanan, petunjuk singkat, dan tombol "Saya Sudah Bayar" yang menandai pesanan menunggu konfirmasi admin. Halaman ini dapat dibuka lagi dari detail pesanan selama pembayaran belum dikonfirmasi. Tanpa unggah bukti pembayaran pada rilis awal (pembeli dapat mengirim bukti lewat WhatsApp toko).

### 4.4 Riwayat dan detail pesanan

- Daftar: kartu per pesanan (nomor, tanggal, status sebagai `Badge`, total, jumlah barang). Status dan labelnya diambil dari backend; jangan menetapkan daftar status sendiri.
- Detail: status, rincian barang (nama, satuan, jumlah, harga), alamat atau info ambil di toko, rincian biaya.
- Kosong: `EmptyState` "Belum ada pesanan" dengan tombol "Mulai Belanja".

### 4.5 Keadaan umum yang wajib ada

Keranjang kosong, hasil pencarian kosong, stok habis, stok tidak cukup saat checkout (pesan jelas dan arahkan kembali ke keranjang), gagal memuat (tombol "Coba Lagi"), loading (skeleton, bukan spinner layar penuh), kehilangan koneksi.

### 4.6 Halaman galat

Semua halaman galat memakai komponen `ErrorPage`: konten di tengah (lebar maks. 420px), angka status besar sebagai elemen tipografi (bobot 800, warna `brand`, mis. "404") atau ikon garis sederhana, judul, satu kalimat penjelasan, dan tombol. Tanpa ilustrasi buatan atau foto karangan. Nada ramah, tanpa detail teknis (jangan menampilkan stack trace atau pesan mentah dari server).

Pada 404 dan 403, Header dan tab bar tetap tampil agar pengguna bisa berpindah halaman. Galat aplikasi (ErrorBoundary) memakai layout minimal.

| Kondisi                              | Judul                             | Teks                                                                              | Tombol                        |
| ------------------------------------ | --------------------------------- | --------------------------------------------------------------------------------- | ----------------------------- |
| 404 halaman tak dikenal              | Halaman Tidak Ditemukan           | Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.                      | **Ke Beranda**, Lihat Katalog |
| 404 produk                           | Produk Tidak Ditemukan            | Produk ini mungkin sudah tidak dijual.                                            | **Lihat Katalog**             |
| 404 pesanan                          | Pesanan Tidak Ditemukan           | Periksa kembali nomor pesanan Anda.                                               | **Lihat Riwayat Pesanan**     |
| 403                                  | Akses Ditolak                     | Anda tidak punya izin untuk membuka halaman ini.                                  | **Ke Beranda**                |
| 500 / galat aplikasi                 | Terjadi Kesalahan                 | Maaf, ada yang tidak berjalan semestinya. Coba muat ulang halaman.                | **Muat Ulang**, Ke Beranda    |
| 502 / 503 / 504 (dari Nginx, statis) | Toko Sedang Tidak Dapat Dijangkau | Kami sedang pemeliharaan atau ada gangguan. Silakan coba lagi beberapa saat lagi. | **Muat Ulang**                |
| Jaringan putus (inline)              | Tidak Ada Koneksi                 | Periksa koneksi internet Anda lalu coba lagi.                                     | **Coba Lagi**                 |
| 429 (inline)                         | Terlalu Banyak Percobaan          | Tunggu beberapa saat lalu coba lagi.                                              | **Coba Lagi**                 |

Catatan:

- Pesanan, alamat, atau data pengguna lain yang diminta lewat URL **tampil persis sama** dengan 404 biasa (bagian 10.1). Jangan pernah menampilkan pesan yang menyiratkan data itu milik orang lain.
- 401 (sesi berakhir) bukan halaman: arahkan ke `/masuk?lanjut=<tujuan>` dengan pesan "Sesi Anda berakhir. Silakan masuk kembali." Keranjang tetap tersimpan.
- Galat jaringan dan 429 tampil **inline** (`ErrorState` di area konten), bukan halaman penuh, agar keranjang dan konteks pengguna tidak hilang.
- Router: rute `*` menampilkan 404; `errorElement` pada rute akar menangani galat render; ErrorBoundary dipasang di sekitar bagian yang berisiko.
- Karena Nginx mengarahkan semua rute ke `index.html`, URL tak dikenal dijawab status 200. Beri `<meta name="robots" content="noindex">` pada halaman 404.

### 4.7 Pagination (gaya geser)

Acuan: pagination "sliding" dari contoh pengguna (angka aktif menonjol, angka lain memudar, sorotan bergeser saat berpindah halaman). Disesuaikan agar ringkas dan cepat untuk katalog:

- **Berlaku di**: katalog, hasil pencarian, dan riwayat pesanan, hanya bila lebih dari 1 halaman.
- **Ukuran halaman**: 24 produk (habis dibagi 2, 3, dan 4 kolom). Riwayat pesanan 10.
- **Tampilan ≥ 640px**: `‹  1 … 6 [7] 8 … 60  ›`. Angka aktif: isi `brand`, teks putih, radius `control`. Angka lain: teks `mute`, area sentuh 44px. Sorotan aktif **bergeser** ke angka baru dengan `transform` (200 ms). Tanpa garis dan titik dekoratif, dan tanpa angka raksasa seperti di contoh (menghabiskan ruang di atas produk).
- **Tampilan < 640px**: `‹  6 [7] 8  ›` dengan teks "Halaman 7 dari 60" di bawahnya. Tombol berukuran 44px.
- **URL**: `?hal=7`. Tombol kembali dan tautan yang dibagikan harus bekerja. Nilai tidak valid menjadi halaman 1; nilai melebihi total menjadi halaman terakhir. Permintaan ke API memakai nilai yang sudah dibersihkan menjadi bilangan bulat ≥1. Jika respons menunjukkan halaman melebihi total, ganti URL ke halaman terakhir dengan `replace` (bukan menambah riwayat) agar kunci query dan URL kembali sinkron. Jangan memakai nilai terjepit (`clamp`) pada kunci query, karena total baru diketahui setelah respons. Endpoint B2 menjawab halaman di luar rentang dengan `items` kosong dan `total` yang benar (bukan galat); adapter mock harus berperilaku sama.
- **Perilaku**: pindah halaman menggulir ke awal daftar (pakai `scroll-margin` agar tidak tertutup header sticky). Data halaman lama tetap tampil sampai halaman baru siap (`placeholderData: keepPreviousData`); skeleton hanya bila belum ada cache. Prefetch halaman berikutnya saat idle atau saat tombol "Berikutnya" disorot.
- **API**: `GET …?hal=7&per_hal=24` mengembalikan `items` dan `total`. Untuk ratusan produk, pagination berbasis offset sudah cukup; pastikan ada indeks pada kolom pengurutan dan pengurutan deterministik (`id` sebagai pengurut kedua).
- **Aksesibilitas**: `<nav aria-label="Navigasi halaman">`, tombol angka `aria-label="Halaman 7"`, halaman aktif `aria-current="page"`, tombol Sebelumnya/Berikutnya nonaktif di ujung, dan perubahan halaman diumumkan lewat `aria-live="polite"` ("Halaman 7 dari 60").
- **Tidak dipakai**: geser horizontal (swipe) untuk berpindah halaman, karena bentrok dengan gestur kembali di HP; dan infinite scroll di versi awal.

---

## 5. Komponen

Letakkan di `src/components/ui/` (generik) dan `src/components/` (khusus toko). Semua mendukung keadaan `disabled`, `focus-visible` (ring `brand`), dan label yang dapat dibaca pembaca layar.

| Komponen                                                     | Spesifikasi singkat                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`                                                     | Varian `primary` (isi brand, teks putih), `secondary` (putih, border `line`, teks brand), `ghost`, `danger` (teks `danger`). Ukuran `md` 44px, `sm` 40px. Radius `control`. Keadaan `loading`.                                                                                                                                                                           |
| `Input`, `Textarea`, `Select`                                | Tinggi 44-48px, radius `control`, border `line`, fokus border `brand` + ring lembut. Label tebal 13px di atas. Pesan galat di bawah dengan warna `danger`. Atribut `inputMode`/`autoComplete` yang tepat (mis. `tel` untuk nomor).                                                                                                                                       |
| `Chip`                                                       | Pill, untuk kategori dan filter. Aktif: isi `brand`, teks putih. Tinggi 40px, jarak antar chip ≥8px.                                                                                                                                                                                                                                                                     |
| `UnitPill`                                                   | Pill pilihan satuan. Terpilih: border `brand` + `brand-soft`. Habis: nonaktif. Tinggi ≥40px, jarak antar pill ≥8px.                                                                                                                                                                                                                                                      |
| `Badge`                                                      | Radius `badge`, teks 12px. Varian `info`, `amber` (menipis), `muted` (habis).                                                                                                                                                                                                                                                                                            |
| `QuantityStepper`                                            | Segmen `−  n  +`, tombol 40px, radius `control`. Batas atas = stok. Di keranjang, `−` pada 1 dinonaktifkan dan penghapusan lewat ikon sampah. Di kartu produk, `−` pada 1 mengembalikan ke tombol "+ Keranjang".                                                                                                                                                         |
| `PriceText`                                                  | Memakai `formatRupiah`. Opsi sufiks satuan (`/ pouch`).                                                                                                                                                                                                                                                                                                                  |
| `ProductCard`                                                | Varian `grid` (gambar 1:1, nama maks. 2 baris, `UnitPill` bila satuan >1 (maksimal 3 pill terlihat, sisanya tautan "+N lagi" ke halaman detail), harga, aksi) dan `row` (gambar 80px di kiri, untuk daftar "Belanja cepat" di beranda mobile). Aksi: "+ Keranjang" atau `QuantityStepper`.                                                                               |
| `Header`                                                     | Varian mobile (logo, ringkasan keranjang, pencarian) dan desktop (menu, pencarian, keranjang, Masuk/Akun). Pencarian di header bersifat instan (jeda 250 ms, minimal 2 karakter) dengan rekomendasi produk, disembunyikan di /keranjang, /masuk, dan /checkout/\*; di /katalog hanya ada satu kolom pencarian yang terlihat dan daftar produk ikut dimuat saat mengetik. |
| `BottomNav`                                                  | 4 tab dengan ikon + label, rata di bawah, tinggi ≥56px + safe area (`env(safe-area-inset-bottom)`).                                                                                                                                                                                                                                                                      |
| `CartBar`                                                    | Bar "N barang • Rp…" + tombol "Lihat Keranjang", hanya di mobile pada halaman belanja.                                                                                                                                                                                                                                                                                   |
| `Banner`                                                     | Satu-satunya tempat gradient (`--gradient-banner`).                                                                                                                                                                                                                                                                                                                      |
| `ShippingEstimator`                                          | Pemilih kecamatan + daftar opsi (radio) + opsi "Ambil di Toko". Data dari API; lihat bagian 7.                                                                                                                                                                                                                                                                           |
| `OrderSummary`                                               | Subtotal, ongkir, **garis tebal 3px `ink`**, total (angka besar warna brand). Dipakai di keranjang, checkout, dan detail pesanan. "N barang" = jumlah baris yang ikut dalam subtotal, sama di Header, CartBar, dan OrderSummary.                                                                                                                                         |
| `StepIndicator`                                              | Dua langkah: Alamat Pengiriman › Pembayaran.                                                                                                                                                                                                                                                                                                                             |
| `EmptyState`, `Skeleton`, `Toast`, `ErrorState`, `ErrorPage` | Sederhana, satu gaya. `ErrorPage` dipakai untuk halaman galat penuh (4.6).                                                                                                                                                                                                                                                                                               |
| `Pagination`                                                 | Pagination bernomor gaya geser (4.7).                                                                                                                                                                                                                                                                                                                                    |
| `WilayahSelect`                                              | Empat combobox berjenjang (provinsi, kota/kabupaten, kecamatan, desa/kelurahan) yang dapat dicari dengan mengetik; memuat per tingkat dari API; dipakai di estimasi ongkir dan form alamat (bagian 7).                                                                                                                                                                   |

---

## 6. Data, tipe, dan aturan bisnis di frontend

Backend (`backend_api`) adalah sumber kebenaran. Tabel yang diketahui dari `PRODUCT.md`: `users`, `categories`, `products`, `units`, `product_units`, `price_histories`, `transactions`. **Baca migrasi dan handler Go terlebih dahulu**, lalu definisikan tipe TypeScript mengikuti respons API sebenarnya. Bentuk di bawah hanya sketsa:

```ts
type Rupiah = number; // bilangan bulat rupiah, tidak pernah desimal

interface ProductUnit {
  id: string;
  label: string; // contoh: "5 kg"
  harga: Rupiah; // harga satuan ini, dari API
  stok: number; // stok satuan ini, sesuai yang dihitung backend
}
interface Product {
  id: string;
  nama: string;
  deskripsi?: string;
  fotoUrl?: string; // URL Cloudinary
  kategoriId: string;
  satuan: ProductUnit[];
}
interface CartLine {
  productId: string;
  unitId: string;
  qty: number;
}
```

Aturan:

1. **Frontend tidak menghitung konversi stok antar satuan.** Tampilkan stok sesuai API.
2. **Keranjang menyimpan hanya `productId`, `unitId`, `qty`** (Zustand + `persist` ke localStorage, kunci `farda-cart`). Harga, nama, dan stok selalu diambil dari API; jangan mempercayai harga dari localStorage. Sinkronkan ulang saat keranjang dan checkout dibuka.
3. **Satu fungsi total**: `hitungTotal(lines, ongkir)` mengembalikan `{ subtotal, ongkir, total }`, total = subtotal + ongkir. Semua layar (CartBar, keranjang, checkout, konfirmasi) memakai fungsi ini. Jangan menghitung total di komponen.
4. **Format rupiah**: `formatRupiah(28000)` harus menghasilkan `Rp28.000` (tanpa spasi, tanpa desimal), sesuai desain. Gunakan `Intl.NumberFormat('id-ID', …)` lalu rapikan spasinya, atau buat util sendiri; tulis uji unit.
5. **Autentikasi**: menjelajah, keranjang, dan estimasi ongkir tanpa login. Rute `/checkout/*` dan `/akun/*` dilindungi; pengguna belum login diarahkan ke `/masuk?lanjut=<tujuan>` dan kembali setelah berhasil. Keranjang tetap utuh setelah login. Ikuti mekanisme auth yang sudah ada di `backend_api`; jika memungkinkan gunakan cookie `httpOnly` dan hindari menyimpan token di localStorage. Detail keamanan di bagian 10.
6. **Metode pengambilan**: `'antar' | 'ambil'`. `'ambil'` → ongkir 0, langkah alamat dilewati.
7. **Metode pembayaran** (sementara: Bayar di Toko, COD, QRIS) dirender dari data API/konfigurasi, bukan ditulis tetap di kode, agar mudah menambah atau menonaktifkan metode. Aturan ketersediaan: Bayar di Toko hanya untuk `'ambil'`, COD hanya untuk `'antar'`, QRIS untuk keduanya. QRIS pada rilis awal adalah **QRIS statis dengan konfirmasi manual oleh admin** (gambar QR diunggah admin di pengaturan toko dan ditampilkan di web). Payment gateway menyusul di pembaruan berikutnya, jadi **jangan membangun integrasi gateway sekarang**. Status pembayaran mengikuti backend.
8. **Cloudinary**: buat helper `cldUrl(url, { w })` yang menyisipkan `f_auto,q_auto,c_fill,w_<lebar>`; gunakan `srcset`/`sizes`, atribut `width`/`height` atau `aspect-ratio` agar tidak ada layout shift, dan `loading="lazy"` kecuali gambar di atas lipatan.

---

## 7. Estimasi ongkir

Aturan ongkir **diatur admin lewat `mobile_app`**, disimpan dan dihitung oleh `backend_api`. Web hanya mengirim wilayah pembeli dan isi keranjang, lalu menampilkan hasilnya. **Jangan menanam tarif atau daftar wilayah di kode web.**

Keputusan:

- Pembeli menentukan lokasi dengan **dropdown berjenjang**: provinsi, kota/kabupaten, kecamatan, lalu desa/kelurahan. Berlaku untuk dalam kota maupun luar kota, **tanpa login**.
- Setiap dropdown dapat dicari dengan mengetik (combobox), karena jumlah desa sangat besar. Dropdown berikutnya aktif setelah yang sebelumnya dipilih.
- Pilihan terakhir (hanya id wilayah) disimpan di perangkat dan dipakai ulang di form alamat checkout agar pembeli tidak mengisi dua kali.
- Desa/kelurahan wajib dipilih **hanya bila** aturan ongkir di kecamatan itu berbeda per desa (backend memberi tahu lewat respons). Selain itu boleh dilewati.
- Daftar wilayah **tidak** dimasukkan ke bundle web (ukurannya besar). Backend menyajikannya lewat endpoint berjenjang, dan web memuat per tingkat saat dibutuhkan.
- Ambil di Toko selalu Rp0.

Model aturan (dibangun di B5, dikelola admin): satu aturan terikat pada satu wilayah di tingkat provinsi, kota/kabupaten, kecamatan, atau desa; **aturan paling spesifik yang menang**; isinya tarif, tanda gratis, dan keterangan. Contoh: kecamatan terdekat gratis, kecamatan lain dalam kota bertarif berbeda, luar kota bertarif tetap per kota/kabupaten. Wilayah tanpa aturan berarti belum terjangkau. Karena berbasis wilayah, bukan jarak kilometer terhitung, "gratis di bawah sekian km" diwujudkan dengan admin menandai wilayah terdekat sebagai gratis.

```ts
interface LokasiPembeli {
  provinsiId: string;
  kabKotaId: string;
  kecamatanId: string;
  desaId?: string; // wajib hanya bila backend meminta
}

interface OpsiPengiriman {
  id: string;
  nama: string; // "Antar ke Rumah", "Ambil di Toko", ...
  biaya: Rupiah; // 0 jika gratis
  gratis?: boolean;
  keterangan?: string; // dari backend
  estimasi?: string;
}
// estimasiOngkir(lokasi, lines) -> Promise<OpsiPengiriman[]>
```

Aturan implementasi:

- Label, keterangan, dan angka **semuanya dari backend**. Tampilkan "Gratis" bila `biaya === 0`.
- Estimasi tidak membutuhkan login. Ongkir final dihitung ulang backend saat pesanan dibuat; bila berbeda dari estimasi, tampilkan perubahannya sebelum konfirmasi.
- Wilayah yang belum terjangkau: tampilkan pesan dari backend (mis. "Alamat ini belum terjangkau pengiriman"), jangan berpura-pura menghitung, dan tetap tawarkan Ambil di Toko.
- Selama endpoint belum ada: tampilkan "Estimasi ongkir belum tersedia". Angka contoh hanya di mode pengembangan dengan `Badge` "Data Contoh". **Build produksi tidak boleh memuat adapter mock**: setelah `npm run build`, `dist/` tidak boleh berisi berkas `mockAdapter*` maupun teks "Data Contoh" (impor adapter hanya lewat percabangan `import.meta.env.DEV` agar terpotong saat build).

---

## 8. Performa, SEO, dan deploy

Target: perangkat HP menengah dengan jaringan lambat; server STB dengan RAM 2 GB.

- Code splitting per rute (`React.lazy` + `Suspense` dengan skeleton). Hindari library besar yang tidak perlu.
- Data fetching: TanStack Query (cache, `staleTime` wajar untuk katalog, tidak untuk stok di checkout).
- Skeleton untuk katalog, detail, dan riwayat. Rasio gambar tetap.
- Hasil build berupa file statis. Nginx: `try_files $uri /index.html;`, kompresi gzip/brotli, cache panjang untuk `/assets/*` (nama berhash), `Cache-Control: no-cache` untuk `index.html`.
- Halaman galat dari Nginx: sediakan `50x.html` statis (HTML dan CSS inline, tanpa JavaScript dan tanpa font eksternal) dan arahkan `error_page 502 503 504 /50x.html;` agar pembeli tetap melihat pesan yang rapi saat Go tidak dapat dijangkau. Teks mengikuti tabel 4.6.
- Judul tab per halaman (`react-helmet-async` atau `document.title`).
- Pratinjau tautan (Open Graph) untuk `/produk/:id`: fase akhir, lewat `backend_api` atau aturan Nginx yang mengarahkan user-agent crawler ke endpoint Go yang mengembalikan HTML kecil berisi `og:title`, `og:description`, `og:image`. Tidak mengubah kode React.
- Vite: `build.target` modern, periksa ukuran bundle awal (`vite build` + analisis).

### 8.1 Anggaran performa

Performa adalah prioritas. Target (Lighthouse mobile dan pengukuran lapangan):

- LCP ≤ 2,5 detik, INP ≤ 200 ms, CLS ≤ 0,1 (ambang "baik" Core Web Vitals).
- JavaScript awal (rute pertama) ≤ sekitar 170 KB gzip dan CSS ≤ sekitar 30 KB gzip. Angka ini target awal; sesuaikan setelah pengukuran pertama.
- Gambar: Cloudinary `f_auto,q_auto`, ukuran sesuai layar, lebar dan tinggi eksplisit. Hanya gambar di atas lipatan yang tidak di-lazy-load, dan tanpa animasi masuk.
- Font lokal (lihat bagian 2), tanpa permintaan ke domain lain.
- Setiap dependensi baru dicatat ukurannya dan tidak ditambahkan tanpa persetujuan.

### 8.2 Gerak dan animasi

Keputusan: **CSS saja, tanpa library animasi** (tanpa GSAP, Lenis, atau Motion) di versi awal. Toko adalah alat belanja harian; kecepatan dan kejelasan lebih penting daripada efek.

Aturan:

- Hanya animasikan `transform` dan `opacity` (bukan `width`, `height`, `top`, atau `margin`). Pengecualian tertulis: transisi `color`, `background-color`, dan `border-color` 100-150 ms pada elemen interaktif (hover dan fokus).
- Durasi 100-220 ms; `ease-out` untuk masuk dan `ease-in` untuk keluar.
- Hormati `prefers-reduced-motion: reduce` (matikan semua animasi kecuali perubahan keadaan instan).
- Tidak ada animasi muncul-saat-scroll, parallax, atau smooth scroll kustom.
- Tidak ada animasi pada gambar hero atau gambar LCP, dan tidak ada animasi per kartu di grid produk.
- Implementasi dengan utilitas Tailwind (`transition-transform`, `active:scale-[0.98]`) dan beberapa `@keyframes` kecil di `index.css`.

Daftar animasi yang diizinkan:

| Elemen                        | Efek                                                                    | Durasi          |
| ----------------------------- | ----------------------------------------------------------------------- | --------------- |
| Tombol dan kartu saat ditekan | `scale(0.98)`                                                           | 100 ms          |
| Tambah ke keranjang           | Angka/badge keranjang membesar sebentar (1 → 1,15 → 1)                  | 200 ms          |
| Skeleton                      | Denyut `opacity` lembut atau kilau lewat `transform` pada elemen pseudo | 1,2 s, berulang |
| Bottom sheet, filter, drawer  | Geser `translate` + overlay `opacity`                                   | 200 ms          |
| Toast                         | Geser dan pudar                                                         | 180 ms          |
| Pagination                    | Sorotan angka aktif bergeser                                            | 200 ms          |
| Pindah halaman                | Tanpa animasi, atau pudar konten 120 ms                                 | 0-120 ms        |
| Tombol dalam keadaan memuat   | Ikon berputar (`rotate`)                                                | selama memuat   |
| Stepper jumlah                | Tanpa animasi                                                           | -               |

Jika kelak ada kebutuhan yang tidak bisa dipenuhi CSS, tambahkan library secara terpisah dan lazy-load, dengan persetujuan.

---

## 9. Aksesibilitas dan kualitas

- Kontras teks ≥ 4,5:1. Nilai token sudah disesuaikan dari desain Lovable agar lolos pada latar bertint: `mute` #5A6580 (≥ 4,7:1 di atas `brand-soft`, `ground`, dan ujung gradient banner) dan `accent-ink` #92400E (± 6,3:1 di atas latar aksen lembut). Setiap warna teks baru diperiksa pada semua latar tempat ia dipakai.
- Semua kontrol dapat dioperasikan keyboard; `focus-visible` jelas.
- Setiap input punya `<label>`; galat dikaitkan dengan `aria-describedby`.
- Tombol ikon punya `aria-label` berbahasa Indonesia (mis. "Hapus dari keranjang").
- Pembaruan jumlah keranjang diumumkan lewat `aria-live="polite"`.
- Hormati `prefers-reduced-motion`. Animasi minimal (transisi singkat, tanpa efek berlebihan).
- Semua teks antarmuka berbahasa Indonesia, termasuk placeholder, galat, dan notifikasi.

### 9.1 Pengujian manual (dilakukan pemilik toko)

Agen tidak memakai browser. Pengujian tampilan dilakukan pemilik toko di Chrome:

- Jalankan `npm run preview` (build produksi) atau `npm run dev` di `web_app/`, lalu buka alamat yang tampil (mis. `http://localhost:4173`).
- Selama endpoint publik B2 belum ada, adapter mock hanya aktif di mode `npm run dev`. Gunakan `npm run dev` untuk memeriksa tampilan dan data contoh; `npm run preview` (tanpa data) hanya untuk ukuran bundle. Pengukuran Lighthouse yang berarti butuh data nyata (setelah B2); jangan mengukur performa pada server `dev`, karena kodenya belum diminimalkan.
- DevTools (F12) mode perangkat pada 360px (HP kecil), 390px, 768px (tablet), 1280px, dan 1920px. Periksa: tidak ada scroll horizontal, teks tidak terpotong, tombol mudah ditekan, dan bar bawah tidak menutupi konten.
- Lighthouse (tab Lighthouse di DevTools): mode Mobile, kategori Performance, Accessibility, dan Best Practices. Jalankan di jendela Incognito tanpa ekstensi agar hasilnya bersih, lalu bandingkan dengan anggaran di 8.1.
- Tab Network dengan throttling "Slow 4G" dan tab Performance dengan CPU throttling 4x untuk meniru HP murah. Pastikan tidak ada permintaan ke domain lain (mis. `fonts.googleapis.com`).
- HP asli: jalankan `npm run dev -- --host`, buka alamat jaringan lokal yang muncul (mis. `http://192.168.x.x:5173`) dari HP di Wi-Fi yang sama, lalu hentikan server setelah selesai.
- Di akhir tiap fase, agen menyertakan daftar periksa khusus fase itu.

---

## 10. Keamanan

Prinsip utama: **guard rute di React hanya kenyamanan, bukan keamanan.** Siapa pun dapat memanggil API langsung tanpa melewati antarmuka. Perlindungan yang sebenarnya harus ada di `backend_api`. Perubahan di backend dikerjakan terpisah dan disetujui dulu, karena `mobile_app` memakai backend yang sama.

### 10.1 Otorisasi data milik pengguna (mencegah akses lewat URL)

- Setiap endpoint yang membaca atau mengubah data pribadi (pesanan, detail pesanan, alamat, profil) memfilter berdasarkan **ID pengguna dari token/sesi**, bukan dari parameter URL atau body. Contoh: `WHERE id = ? AND user_id = <dari token>`.
- Jika pesanan milik orang lain diminta, balas **404** (bukan 403) agar keberadaan data tidak bisa ditebak.
- Pakai identifier yang sulit ditebak untuk pesanan (UUID atau kode acak). Ini **tambahan**, bukan pengganti pemeriksaan kepemilikan.
- Jangan ada endpoint yang menerima `user_id` dari klien untuk menentukan pemilik data.
- Di web: halaman detail pesanan tidak menampilkan data apa pun bila API menjawab 401/403/404; tampilkan "Pesanan tidak ditemukan".
- Uji wajib (otomatis, di backend): login sebagai pengguna A, lalu minta `/orders/<id milik B>` lewat API langsung. Hasil harus 404.

### 10.2 Pemisahan peran dan data sensitif

- Token pelanggan **tidak boleh** dapat memanggil endpoint admin atau POS (harga modal, stok internal, laporan, pengaturan ongkir, kelola pengguna). Peran diperiksa di server pada setiap endpoint admin.
- Pendaftaran dari web selalu menghasilkan peran pelanggan. Abaikan field `role` (atau sejenisnya) dari body request.
- Pisahkan respons publik dan admin dengan struktur data berbeda. Katalog publik hanya mengembalikan yang perlu ditampilkan (nama, harga jual, satuan, stok yang ditampilkan, foto). **Jangan** mengembalikan harga beli/modal, supplier, atau catatan internal.
- Karena backend semula dibuat untuk POS, **audit semua endpoint yang sudah ada** (Fase 0): tandai mana yang publik, pelanggan, atau admin. Endpoint tanpa pemeriksaan peran tidak boleh terjangkau dari internet.

### 10.3 Autentikasi dan sesi

- Kata sandi di-hash dengan bcrypt atau argon2 di backend. Batasi percobaan masuk (per IP dan per akun) dan gunakan pesan galat netral ("Nomor/email atau kata sandi salah").
- Penyimpanan sesi: sajikan web dan API dari **domain yang sama** (Nginx meneruskan `/api` ke Go). Dengan begitu bisa memakai cookie `HttpOnly; Secure; SameSite=Lax` (tidak terbaca JavaScript) plus perlindungan CSRF untuk request yang mengubah data, dan tidak perlu CORS lintas domain. **Keputusan final (bagian 12.1 nomor 7): cookie `HttpOnly` untuk web.** Klien API web memakai `credentials: 'include'` dan tidak menyimpan token sendiri (tidak di memori maupun localStorage). Bearer hanya untuk `mobile_app`.
- Token berumur pendek. Logout mengakhiri sesi di server bila memungkinkan.
- Saat logout: panggil `queryClient.clear()` dan kosongkan data pribadi di memori agar tidak bocor ke pengguna berikutnya di perangkat bersama. Keranjang tamu (hanya id dan jumlah) boleh dipertahankan.
- Parameter `?lanjut=`: terima hanya **path internal** yang diawali satu `/` (bukan `//` dan bukan URL penuh). Tolak selainnya untuk mencegah open redirect.

### 10.4 Integritas pesanan (jangan percaya klien)

- Backend menghitung ulang harga, stok, ongkir, dan total saat pesanan dibuat. Angka dari klien hanya untuk tampilan.
- Pengecekan dan pengurangan stok dilakukan dalam satu transaksi agar dua pesanan tidak menghabiskan stok yang sama.
- Pembuatan pesanan idempoten (kunci idempotensi). Tombol "Buat Pesanan" dinonaktifkan selama proses agar klik ganda tidak membuat pesanan ganda.
- Validasi semua input di server: jumlah bilangan bulat positif dengan batas atas, panjang teks, format nomor telepon.

### 10.5 Frontend

- Jangan memakai `dangerouslySetInnerHTML`. Deskripsi produk ditampilkan sebagai teks; bila perlu format, sanitasi dengan pustaka seperti DOMPurify.
- Variabel `VITE_*` **publik** (masuk ke bundle). Jangan menaruh rahasia, kunci pribadi, atau kredensial apa pun di `web_app`.
- Jangan menyimpan data pribadi (alamat, telepon, token) di localStorage. Web hanya menampilkan gambar Cloudinary, tanpa unggahan dari publik.
- Kunci versi dependensi dengan lockfile, jalankan `npm audit` berkala, dan hindari paket yang tidak perlu.
- Pesan galat di antarmuka tidak membocorkan detail teknis.

### 10.6 Server dan jaringan (STB di rumah)

- HTTPS (Cloudflare Tunnel mengurus sertifikat) dan aktifkan HSTS.
- Header di Nginx: `Content-Security-Policy` (`default-src 'self'`, izinkan domain Cloudinary untuk `img-src`, font lokal), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`, dan `Permissions-Policy` (izinkan geolocation hanya bila fitur lokasi dipakai).
- Jika API berada di domain berbeda, CORS memakai daftar asal eksplisit, bukan `*`.
- Rate limiting (Nginx atau Go) untuk endpoint publik yang mudah disalahgunakan: masuk, daftar, estimasi ongkir, pencarian.
- Port API Go dan database **tidak** dibuka ke internet; hanya Nginx atau Tunnel yang menghadap luar. Database memakai pengguna berhak minimum dan kata sandi kuat. Backup dijaga aksesnya.
- Panel aaPanel jangan diekspos langsung ke internet (akses lewat Tunnel dengan autentikasi, ganti port bawaan, aktifkan 2FA bila ada).
- Log tidak mencatat kata sandi, token, atau data pribadi lengkap.

### 10.7 Privasi

- Kumpulkan data pribadi seperlunya (nama, nomor telepon, alamat) dan gunakan hanya untuk memproses pesanan. Tampilkan nomor penuh hanya bila perlu.
- Pertimbangkan halaman kebijakan privasi singkat dan cara menghapus akun, karena aplikasi menyimpan nomor telepon dan alamat. Konsultasikan kebutuhan hukumnya bila toko mulai beroperasi.

---

## 11. Yang JANGAN disalin dari HTML Lovable

- `<script src="…tailwindcss/browser…">` dan `<meta http-equiv="Content-Security-Policy">`.
- `@import url("https://fonts.googleapis.com/…")` (pakai font lokal).
- Atribut `data-kit*`, tag `<kit-part>`, variabel `--kit-*`, dan blok JSON `lovable-screen`.
- `<meta name="viewport" content="width=393">` / `width=1280`, `body { width: 393px; min-height: 764px }`, `lang="en"`.
- Data contoh tertanam (nama Budi Santoso, alamat, harga, jam buka, nomor telepon).
- Teks placeholder "Image", gambar dari `assets.lovable.dev`.
- Gambar peta ilustrasi dan atribusi Leaflet (peta nyata bukan prioritas awal; bila diperlukan nanti, putuskan terpisah).
- Tombol Google, baris Biaya Layanan, badge Pelanggan Setia, kartu Transfer Bank, kata "Sameday".
- Kelas `shadow-*`, `rounded-[20px]`, `rounded-full` pada kartu/input/tombol (diganti token di bagian 2).

Yang **boleh** disalin hampir apa adanya: struktur layout, urutan elemen, skala teks, token warna, dan pola interaksi, setelah disesuaikan dengan keputusan di bagian 1.

---

## 12. Keputusan

### 12.1 Keputusan final

| #   | Topik                       | Keputusan                                                                                                                                                                                    |
| --- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Lokasi pembeli untuk ongkir | Dropdown berjenjang provinsi, kota/kabupaten, kecamatan, desa/kelurahan (dapat dicari), tanpa login, untuk dalam dan luar kota. Pilihan disimpan di perangkat dan dipakai ulang di checkout. |
| 2   | Aturan ongkir               | Diatur admin per wilayah di `mobile_app`; aturan paling spesifik menang; dihitung backend.                                                                                                   |
| 3   | QRIS                        | QRIS statis dengan konfirmasi manual oleh admin. Payment gateway di pembaruan berikutnya.                                                                                                    |
| 4   | Biaya layanan, login Google | Tidak ada di rilis awal.                                                                                                                                                                     |
| 5   | Fitur akun rilis awal       | Riwayat pesanan dan alamat tersimpan. Kartu toko fisik hanya tampil bila admin sudah mengisi data toko.                                                                                      |
| 6   | Logo dan foto               | Wordmark teks "Toko Farda" dengan tile "F" biru; foto produk dari Cloudinary.                                                                                                                |
| 7   | Sesi autentikasi web        | Cookie `HttpOnly; Secure; SameSite=Lax` plus perlindungan CSRF; Bearer tetap untuk `mobile_app`; web dan API dari domain yang sama (`/api` lewat Nginx). Rencana rinci dibuat di B3.         |
| 8   | Jadwal backend              | Paralel dengan fase web; pendaftaran tidak diaktifkan sebelum B1 selesai.                                                                                                                    |
| 9   | Stok per satuan             | Dihitung server di respons publik (pembulatan ke bawah dari stok dasar dibagi konversi satuan). Aturan di bagian 6 tidak berubah.                                                            |

### 12.2 Masih terbuka (tanyakan, jangan tebak)

1. Pembaruan dataset wilayah: data lama berisi 34 provinsi (belum mencakup provinsi baru di Papua) dan jumlah kecamatan serta desa-nya lebih sedikit daripada data terkini. Perbarui bila wilayah itu perlu dilayani.
2. Rincian ongkir luar kota. Asumsi saat ini: tarif tetap per wilayah yang diatur admin, tanpa memperhitungkan berat barang. Konfirmasi sebelum B5.
3. Bukti pembayaran QRIS. Usulan rilis awal: tanpa unggah; pembeli menekan "Saya Sudah Bayar" dan admin memeriksa mutasi. Konfirmasi sebelum B6.
4. Daftar status pesanan dan labelnya.
5. Data toko fisik (alamat, jam buka) dan tempat admin mengisinya.

---

## 13. Fase pengerjaan dan prompt

Setiap fase diakhiri dengan: lint, typecheck, build, daftar periksa manual untuk 360px dan 1280px (pengujian browser dilakukan pemilik toko), dan ringkasan perubahan (tanpa commit; commit dilakukan pengguna). Mulai fase dengan menyalin prompt di bawah, atau cukup menulis: "Kerjakan hanya Fase N di bagian 13 `DESIGN_HANDOFF.md`. Jangan mengerjakan fase lain." Keduanya sama efektifnya; agen membaca dokumen ini dari repo.

### Skill per fase

Skill hanya pembantu. Jika sarannya bertentangan dengan `PRODUCT.md` atau dokumen ini, ikuti dokumen (lihat `AGENTS.md`).

| Fase          | Skill                                                               | Cara memakai                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sebelum 0     | CodeGraph                                                           | Jalankan `codegraph install` sekali (menghubungkan CodeGraph ke Antigravity), lalu `codegraph init` di root proyek, dan mulai ulang Antigravity. Cek dengan `codegraph status`. Tambahkan `.codegraph/` ke `.gitignore`.             |
| 1, 3, 8       | Modern Web Guidance                                                 | Aktif otomatis untuk pekerjaan UI, performa, dan aksesibilitas. Target Baseline: Widely available.                                                                                                                                   |
| Setelah 2     | Impeccable `document`                                               | Membuat `DESIGN.md` dari kode komponen agar konteks Impeccable sama dengan implementasi.                                                                                                                                             |
| Setelah 3-7   | Impeccable `audit`                                                  | `/impeccable audit <halaman>`: **hanya laporan, tanpa mengubah berkas**. Perbaikan dikerjakan dalam prompt terpisah setelah saya menyetujui temuannya, dan hanya yang tidak bertentangan dengan dokumen ini (mis. tanpa mode gelap). |
| 8             | Impeccable `critique` dan `polish`                                  | Tinjauan akhir dan perapian.                                                                                                                                                                                                         |
| Semua         | Anti-Slop                                                           | Hanya sebagai filter teks dan komentar kode.                                                                                                                                                                                         |
| Tidak dipakai | Taste; Impeccable `craft`, `shape`, `bolder`, `animate`, `colorize` | Bertentangan dengan keputusan desain dan aturan animasi (8.2).                                                                                                                                                                       |

### Fase 0: Membaca konteks (tanpa mengubah kode)

> Baca `PRODUCT.md`, `DESIGN_HANDOFF.md`, semua file di `design/lovable/`, dan lihat `design/screenshots/`. Baca juga migrasi, rute, dan handler di `backend_api/` serta struktur `web_app/`. Jangan mengubah file. Buat ringkasan: (1) endpoint API yang sudah ada dan yang belum untuk katalog, produk, satuan, stok, ongkir, auth, dan pesanan; (2) bentuk respons yang relevan; (3) hal di dokumen yang bertentangan dengan kode backend; (4) pertanyaan untuk bagian 12; (5) audit keamanan endpoint yang sudah ada sesuai bagian 10 (tandai mana yang publik, pelanggan, atau admin; periksa kepemilikan data, pemeriksaan peran, dan field sensitif pada respons publik). Tunggu persetujuan saya.

### Fase 1: Fondasi

> Ubah `web_app` dari template Vite + React JavaScript menjadi TypeScript, hapus berkas starter yang tidak dipakai, lalu siapkan sesuai bagian 2, 3, dan 6 `DESIGN_HANDOFF.md`: Tailwind v4 dengan token, font lokal Plus Jakarta Sans, React Router dengan rute `React.lazy`, TanStack Query, klien API tipis dengan adapter mock khusus mode pengembangan (berlabel "Data Contoh") mengikuti kontrak di 4.7 dan 6 karena endpoint publik backend belum ada, util `formatRupiah` (dengan uji unit) dan `hitungTotal`, serta kerangka layout (Header mobile/desktop dan BottomNav). Sertakan halaman galat sesuai 4.6 (rute `*`, `errorElement`, komponen `ErrorPage`). Belum ada halaman isi. Jangan mengubah `backend_api` dan `mobile_app`. `lang="id"` dan viewport yang benar.

### Fase 2: Komponen dasar

> Buat komponen di bagian 5 (Button, Input, Textarea, Select, Chip, UnitPill, Badge, QuantityStepper, PriceText, ProductCard dua varian, Banner, OrderSummary, StepIndicator, EmptyState, Skeleton) mengikuti keputusan di bagian 1. Buat halaman pengembangan `/_komponen` (hanya aktif di mode dev) yang menampilkan semua komponen beserta keadaannya: normal, hover, fokus, nonaktif, habis, menipis, loading.

### Fase 3: Beranda, katalog, detail produk (baca-saja)

Kerjakan dalam **tiga sub-tahap**, satu sesi untuk masing-masing, agar hasilnya lebih mudah ditinjau dan pekerjaan tidak terputus oleh batas kuota. Data berasal dari endpoint publik tahap B2; bila belum siap, pakai adapter mock mode pengembangan. Tombol "+ Keranjang" boleh belum berfungsi pada fase ini.

#### Fase 3a: Beranda

> Implementasikan `/` (mobile dan desktop) mengikuti `Beranda.html` dan `Beranda__Dekstop_.html`, dengan keputusan bagian 1 dan layout bagian 3. Buat `ProductCard` varian `grid` dan `row` bila belum ada. Sertakan skeleton dan keadaan kosong/galat. Jangan mengerjakan `/katalog` dan `/produk/:id`.

#### Fase 3b: Katalog

> Implementasikan `/katalog` mengikuti `Katalog_Produk.html`: pencarian, filter kategori, urutan, pagination sesuai 4.7 (`?hal=`), sidebar di desktop, grid 2/3/4 kolom, skeleton, dan keadaan kosong/galat. Gunakan komponen yang sudah ada. Jangan mengerjakan halaman lain.

#### Fase 3c: Detail produk

> Implementasikan `/produk/:id` sesuai 4.1 (pilihan satuan memperbarui harga dan stok, status habis, breadcrumb di desktop) beserta tampilan 404 produk (4.6). Jangan mengerjakan halaman lain.

#### Fase 3d: Sambungkan ke API asli (setelah B2)

> Sambungkan beranda, katalog, dan detail produk ke endpoint publik B2 menggantikan adapter mock saat `VITE_USE_MOCK=false` (di `web_app/.env.local`). Kontrak backend yang sebenarnya: `GET /api/public/categories` (array langsung `[{ id, nama, jumlahProduk }]`), `GET /api/public/products` (`hal`, `per_hal`, `kategori`, `q`, `urut` dengan nilai `terlaris`, `termurah`, `termahal`, atau `terbaru`; respons `{ items, total }`), dan `GET /api/public/products/:id` (objek produk, atau 404 `{ "error": "..." }`). Setiap satuan memuat `id`, `label`, `harga`, `stok`, `isBaseUnit`, dan `menipis`; `kategoriId` dan `kategoriNama` bisa `null`. Kerjakan: (1) samakan `types/api.ts` dan path di `api/catalog.ts` dengan kontrak itu, dan bungkus respons kategori menjadi `{ items }` bila perlu; (2) tangani `kategoriId` null (tampilkan sebagai "Lainnya", tidak menjadi filter) dan sembunyikan kategori dengan `jumlahProduk` 0; (3) pakai field `menipis` dari server dan hapus `LOW_STOCK_THRESHOLD` di web agar aturannya hanya ada satu; (4) tambahkan proxy dev Vite untuk `/api` ke `http://localhost:8080` sehingga web memakai path relatif tanpa CORS; (5) perbarui adapter mock agar bentuknya identik dengan respons asli; (6) pastikan build produksi tetap bersih dari adapter mock. Jangan mengubah `backend_api` dan `mobile_app`, jangan memakai browser, dan jangan menjalankan perintah git yang mengubah repo.

#### Fase 3e: Ringkas pill satuan di kartu produk

> Ringkas pill satuan pada `ProductCard` (varian `grid` dan `row`) agar tinggi kartu terkendali. Baca `AGENTS.md` dan `DESIGN_HANDOFF.md` (bagian 1, 5, dan Fase 3e). Aturan: tampilkan maksimal 3 `UnitPill`; bila satuan lebih dari 3, tampilkan chip tautan "+N lagi" (N = jumlah satuan yang tersembunyi) yang membuka halaman detail produk (`/produk/:id`), bukan memilih satuan. Satuan yang terpilih harus selalu terlihat: bila satuan bawaan berada di luar 3 pertama, tampilkan 2 pertama ditambah satuan bawaan itu (urutan tetap menaik menurut urutan dari server) dan hitung N dari sisanya. Himpunan pill yang terlihat dihitung **sekali** dari satuan bawaan, bukan dari pilihan berikutnya, agar tampilan tidak melompat. Urutan satuan datang dari server; jangan diurutkan ulang. Chip "+N lagi" memakai gaya chip sekunder (bukan pill pilihan), tinggi minimal 40px, `aria-label` "Lihat N satuan lainnya", dan fokus yang jelas. Halaman detail tetap menampilkan semua satuan. Satuan habis tetap tampil dengan coretan dan nonaktif. Buat fungsi murni di `src/utils/` (mis. `pickVisibleUnits(units, selectedId, max)`) beserta uji unit: jumlah satuan kurang dari atau sama dengan max semua tampil; lebih dari max hanya max pertama; satuan bawaan di luar max tetap terlihat dan urutan terjaga; jumlah tersembunyi benar; semua satuan habis; `selectedId` kosong. Pastikan pill pada kartu tidak melebihi dua baris di 360px, tanpa horizontal overflow dan tanpa animasi baru di luar 8.2. Jangan mengubah `backend_api` dan `mobile_app`, jangan memakai browser, dan jangan menjalankan perintah git yang mengubah repo. Jalankan lint, typecheck, test, dan build, lalu pastikan `dist/` bersih dari mock. Akhiri dengan daftar periksa manual (360px dan 1280px): produk dengan 1, 3, 4, dan 9 satuan (mis. Telur), satuan bawaan di luar 3 pertama, dan "+N lagi" membuka halaman detail.

#### Fase 3f: Pencarian instan

> Implementasikan pencarian instan. Baca AGENTS.md dan DESIGN_HANDOFF.md bagian 1, 3, 5, dan 8. (1) Kolom pencarian di header (beranda, katalog, detail) bekerja saat mengetik tanpa Enter. Setelah jeda 250 ms dan minimal 2 karakter, panggil GET /api/public/products?q=<teks>&per_hal=6 (TanStack Query, kunci berdasarkan q, keepPreviousData, permintaan sebelumnya dibatalkan) dan tampilkan dropdown rekomendasi berisi nama produk (bagian awal yang cocok ditebalkan), foto kecil, dan harga satuan tampil. Mengetuk atau menekan Enter pada rekomendasi membuka halaman detail produk itu; baris terakhir "Lihat semua hasil untuk '<teks>'" (atau Enter tanpa memilih rekomendasi) membuka /katalog?q=<teks>. (2) Pada /katalog, daftar produk ikut dimuat langsung saat mengetik: setelah jeda yang sama, perbarui ?q= di URL dengan replace (tanpa menambah riwayat), kembalikan hal ke 1, dan muat ulang daftar. Di sana dropdown boleh memakai enam item pertama dari data katalog yang sama agar tidak ada permintaan ganda. Hanya satu kolom pencarian yang terlihat di /katalog. (3) Keadaan: memuat (kerangka tipis di dropdown), kosong ("Tidak ada produk untuk '<teks>'"), dan galat jaringan (pesan singkat dengan tombol "Coba Lagi"). Dropdown tidak menutupi tombol penting di 360px, tertutup dengan Escape atau klik di luar, dan kolom pencarian disembunyikan di /keranjang, /masuk, dan /checkout/\*. (4) Aksesibilitas: pola combobox (role="combobox", aria-expanded, aria-controls, aria-activedescendant, daftar role="listbox" dengan role="option"), navigasi panah atas dan bawah, Enter, Escape, dan pengumuman jumlah hasil lewat aria-live="polite". (5) Teks dipotong maksimal 64 karakter dan dikirim lewat encodeURIComponent. Tanpa animasi baru di luar 8.2 dan tanpa dependensi baru. Uji unit untuk fungsi murni (penebalan awalan, normalisasi q, pembatasan panjang, pembangun URL) dan hook debounce bila diekstrak. Jangan mengubah backend_api dan mobile_app, jangan memakai browser, dan jangan menjalankan perintah git yang mengubah repo. Jalankan lint, typecheck, test, dan build, pastikan dist/ bersih dari mock, dan akhiri dengan daftar periksa manual (360px dan 1280px): ketik "Ro" di beranda dan katalog, panah dan Enter, Escape, hasil kosong, dan jaringan putus.

#### Melanjutkan fase yang terhenti di tengah

Jika sebuah sesi terhenti (kuota habis atau galat), **jangan mengirim ulang prompt fase yang sama**: agen baru tidak tahu apa yang sudah ada dan bisa menimpa atau menduplikasi pekerjaan. Gunakan prompt ini:

> Fase 3 di bagian 13 `DESIGN_HANDOFF.md` terhenti di tengah di sesi lain, jadi sebagian pekerjaan sudah ada di repo. Baca `AGENTS.md` dan `DESIGN_HANDOFF.md` (bagian 0, 1, 3, 4.1, 4.5 sampai 4.7, 5, 8, dan Fase 3). Langkah 1, hanya membaca dan tidak mengubah berkas: (a) periksa kondisi repo dengan `git status`, `git diff`, dan menelusuri `web_app/src`; (b) jalankan `npm run lint`, `typecheck`, `test`, dan `build`, lalu laporkan hasilnya apa adanya; (c) laporkan tiap bagian Fase 3 (beranda, katalog, pencarian, filter, urutan, pagination, detail produk, skeleton, keadaan kosong/galat, adapter mock) sebagai selesai, setengah jadi, atau belum ada; (d) tandai berkas yang tampak terpotong atau rusak serta dependensi baru di `package.json`; (e) usulkan rencana melanjutkan per sub-tahap (3a, 3b, 3c). Jangan menghapus atau menulis ulang pekerjaan yang sudah berjalan tanpa alasan yang saya setujui, dan jangan menjalankan perintah git yang mengubah repo. Tunggu persetujuan saya sebelum menulis kode.

### Fase 4: Keranjang dan ongkir

Kerjakan dalam dua sub-tahap. **4a** tidak menunggu backend baru; **4b** menunggu tahap B5 (wilayah dan ongkir) agar tidak perlu menyambung ulang dari data contoh.

#### Fase 4a: Keranjang

> Implementasikan store keranjang (Zustand + persist; hanya `productId`, `unitId`, dan `qty` yang disimpan, aturan di bagian 6), `CartBar`, ringkasan keranjang di `Header`, tombol "+ Keranjang" dan `QuantityStepper` yang berfungsi di beranda, katalog, dan detail produk, serta halaman `/keranjang` (daftar, ubah jumlah, hapus, dan `OrderSummary` memakai `hitungTotal`). Nama, harga, dan stok selalu diambil dari API publik saat keranjang dibuka (satu permintaan per item lewat TanStack Query `useQueries`; tandai item yang stoknya berkurang, habis, atau tidak lagi dijual). Batas jumlah = stok. Ongkir belum ada: tampilkan subtotal saja, dan tombol lanjut mengarah ke `/masuk?lanjut=/checkout/alamat`. Jangan membuat `ShippingEstimator` dan `WilayahSelect` pada sub-tahap ini. Jangan mengubah `backend_api` dan `mobile_app`, jangan memakai browser, dan jangan menjalankan perintah git yang mengubah repo.

#### Fase 4a-2: Penyempurnaan keranjang dan stok

> Kerjakan penyempurnaan Fase 4a. Baca AGENTS.md dan DESIGN_HANDOFF.md bagian 1, 5, dan 8. (1) Tampilkan satu baris stok untuk satuan yang sedang terpilih pada ProductCard (varian grid dan row) dan di halaman detail: "Stok: N" dengan angka lengkap dan pemisah ribuan Indonesia (Intl.NumberFormat('id-ID'), mis. 1.240), gaya amber bila menipis, dan "Stok habis" bila 0 (tombol tambah tetap nonaktif). Baris ini berganti saat pill satuan diganti, memakai teks minimal 12px, dan ruangnya disediakan agar tidak ada loncatan tata letak. Data memakai field stok dan menipis dari API tanpa perhitungan ulang. (2) Di Header, sembunyikan kolom pencarian pada /keranjang, /masuk, dan /checkout/\* (fungsi pencarian dikerjakan terpisah di Fase 3f; jangan mengubah perilakunya di sini). (3) "N barang" di Header, CartBar, dan OrderSummary memakai satu sumber: jumlah baris yang ikut dalam subtotal (tidak termasuk item tidak tersedia atau habis); selama data belum termuat, pakai jumlah baris tersimpan. Tambahkan uji unit untuk penghitung jumlah barang dan pemformat stok. Jangan mengubah backend_api dan mobile_app, jangan memakai browser, dan jangan menjalankan perintah git yang mengubah repo. Jalankan lint, typecheck, test, dan build, pastikan dist/ bersih dari mock, lalu akhiri dengan daftar periksa manual (360px dan 1280px).

#### Fase 4b: Ongkir (setelah B5)

> Implementasikan `WilayahSelect` (empat combobox berjenjang yang dapat dicari, bagian 7) dan `ShippingEstimator` dengan opsi "Antar ke Rumah" dan "Ambil di Toko" di `/keranjang` dan `/cek-ongkir`, memakai endpoint wilayah dan estimasi dari B5. Pilihan wilayah (hanya id) disimpan di perangkat. Label, keterangan, dan angka ongkir semuanya dari backend; wilayah yang belum terjangkau menampilkan pesan dari backend dan tetap menawarkan "Ambil di Toko". Total memakai `hitungTotal`. Jangan mengubah `backend_api` dan `mobile_app`, jangan memakai browser, dan jangan menjalankan perintah git yang mengubah repo.

### Fase 5: Masuk dan Daftar

> Implementasikan `/masuk` (tab Masuk dan Daftar) dengan banner konteks pesanan, validasi sisi klien, penanganan galat dari API, route guard untuk `/checkout/*` dan `/akun/*`, serta pengalihan kembali ke `?lanjut=` setelah berhasil (hanya path internal). Terapkan sesi (cookie `HttpOnly`; klien API memakai `credentials: 'include'` dan tidak menyimpan token sendiri) dan pembersihan cache saat logout sesuai bagian 10.3. Hapus penanganan token di memori pada klien API bila masih ada. Tanpa tombol Google. Kontrak auth web: login dan daftar memakai /auth/login dan /auth/register (bukan /api/auth/...) dengan header X-Client-Type: web dan credentials: 'include'; permintaan POST, PUT, dan DELETE ke API membawa header X-CSRF-Token berisi nilai cookie farda_csrf; proxy dev Vite meneruskan /api dan /auth; setelah memuat halaman, status masuk diketahui dari GET /api/users/me. Kontrak auth web: login dan daftar memakai /auth/login dan /auth/register (bukan /api/auth/...) dengan header X-Client-Type: web dan credentials: 'include'; permintaan POST, PUT, dan DELETE ke API membawa header X-CSRF-Token berisi nilai cookie farda_csrf; proxy dev Vite meneruskan /api dan /auth; setelah memuat halaman, status masuk diketahui dari GET /api/users/me. Parameter lanjut pada /masuk?lanjut=... hanya diterima bila berupa jalur internal (diawali satu "/" dan bukan "//" atau URL absolut) untuk mencegah pengalihan ke situs lain.

### Fase 6: Checkout

> Implementasikan `/checkout/alamat`, `/checkout/konfirmasi`, dan `/pesanan/:id/berhasil`. Langkah alamat dilewati untuk "Ambil di Toko". Metode pembayaran sementara: Bayar di Toko (ambil), COD (antar), dan QRIS (keduanya), dirender dari data API. QRIS pada rilis awal adalah QRIS statis dengan konfirmasi manual admin (bagian 6, aturan 7 dan 4.3); jangan membangun integrasi payment gateway. Validasi ulang stok dan harga sebelum membuat pesanan. Tangani galat stok tidak cukup dengan pesan yang jelas. Terapkan bagian 10.4: tombol dinonaktifkan saat proses, kunci idempotensi, dan total dihitung ulang backend.

### Fase 7: Akun dan riwayat pesanan

> Implementasikan `/akun`, `/akun/pesanan`, dan `/akun/pesanan/:id` sesuai 4.4. Kartu toko fisik hanya tampil jika data tersedia. Status pesanan dan labelnya diambil dari backend. Halaman detail pesanan tidak boleh menampilkan data apa pun bila API menjawab 401/403/404 (bagian 10.1).

### Fase 8: Poles dan verifikasi

> Audit seluruh halaman tanpa membuka browser (periksa lewat kode, lint aksesibilitas, dan analisis bundle; sediakan daftar periksa manual untuk pengujian browser dan Lighthouse yang saya jalankan sendiri): horizontal overflow di 320-1920px, touch target ≥44/40px, teks ≥12px, kontras, navigasi keyboard, label dan `aria-*`, state kosong/galat/loading di semua halaman, ukuran bundle awal, dan Lighthouse mobile terhadap anggaran di 8.1. Pastikan animasi hanya yang terdaftar di 8.2. Perbaiki temuan, lalu laporkan ringkasan. Terakhir siapkan konfigurasi Nginx (`try_files`, cache, kompresi) dan rencana endpoint Open Graph untuk `/produk/:id`.

### Fase 9: Audit keamanan

> Lakukan audit keamanan terhadap `web_app` dan endpoint `backend_api` yang dipakai web, mengikuti bagian 10. Periksa: (1) otorisasi kepemilikan di setiap endpoint pesanan, alamat, dan profil (uji: pengguna A mengakses data pengguna B lewat API langsung harus mendapat 404); (2) pemisahan peran pelanggan dan admin; (3) field sensitif pada respons publik (harga modal, supplier, catatan internal); (4) rate limiting; (5) penyimpanan sesi, CSRF, dan CORS; (6) header keamanan Nginx; (7) `dangerouslySetInnerHTML`, rahasia di `VITE_*`, dan `npm audit`; (8) validasi redirect `?lanjut=`. Laporkan temuan berurutan menurut risiko, tulis tes otomatis untuk poin 1 dan 2, dan jangan mengubah kode `backend_api` tanpa persetujuan saya.

### Jalur backend (dikerjakan terpisah dari fase web)

Audit Fase 0 menunjukkan `backend_api` perlu perubahan sebelum web dibuka untuk pelanggan. Jalur ini berjalan **paralel** dengan Fase 1-2 dan harus selesai sebelum fase web yang bersangkutan memakai data nyata. Kerjakan di sesi terpisah dan jangan di sesi yang sama dengan fase web.

Aturan jalur backend:

- **Jangan mengubah kontrak endpoint yang dipakai `mobile_app`.** Tambahkan endpoint baru (mis. `/api/public/...` dan `/api/me/...`) dengan struktur respons sendiri.
- **Rencana disimpan di berkas.** Rencana tahap yang sudah disetujui disalin ke `docs/rencana-B<n>.md` (beserta blok "Keputusan pemilik toko" di bagian atas, yang menggantikan isi rencana bila bertentangan). Sesi implementasi, dengan agen mana pun, membaca berkas itu, sehingga tidak bergantung pada riwayat percakapan sesi perencanaan.
- **Default tolak.** Semua rute di grup `/api` yang terautentikasi bersifat khusus admin, kecuali dikecualikan secara eksplisit (`/api/users/me*` dan rute pelanggan di tahap berikutnya). Tidak boleh ada rute admin di luar grup admin, dan endpoint publik (`/api/public/...`) berada di luar grup terautentikasi. Tes keamanan **tidak** memakai daftar rute tulisan tangan: ia mengiterasi `router.Routes()`, sehingga setiap rute baru otomatis diuji (tanpa token harus 401, dengan token pelanggan harus 403).
- **Urutan satuan.** Satuan pada respons publik diurutkan menurut `conversion_to_base` menaik (satuan terkecil dulu), lalu `product_units.id`; satuan dengan konversi kosong atau ≤ 0 di paling akhir. Urutan yang sama dipakai di preload, DTO, dan subkueri "satuan tampil" untuk pengurutan harga dan tie-breaker `terlaris`. Web tidak mengurutkan ulang. Dengan begitu satuan yang ditambahkan belakangan tetap muncul pada posisi ukuran yang wajar. Aturan ini menggantikan "urut `product_units.id`" di `docs/rencana-B2.md`.
- **Satu definisi "layak tampil".** Kriteria produk yang boleh dilihat publik (tidak terhapus dan punya minimal satu satuan aktif berharga) ditulis di satu tempat (satu fungsi atau satu cakupan kueri) dan dipakai bersama oleh daftar produk, detail, hitungan kategori, dan, nanti, validasi keranjang dan pesanan. Jangan menyalin kriteria itu ke beberapa kueri, karena salinannya akan menyimpang.
- **Fixture tes.** Pada `Create` GORM, field `bool` bernilai `false` diganti nilai bawaan kolom bila tag-nya `default:true`, sehingga satuan yang dimaksud nonaktif tersimpan sebagai aktif. Buat fixture nonaktif dengan SQL mentah (`INSERT ... is_active = 0`) pada handle transaksi yang **sama** dengan yang dipakai kode yang diuji, lalu verifikasi dengan `SELECT` pada handle itu. GORM juga menulis balik nilai bawaan itu ke struct sesudah `Create`, sehingga pemeriksaan seperti `if !u.IsActive { Update(...) }` setelah `Create` tidak pernah dijalankan; jangan mengandalkan perbaikan lewat `Update` sesudahnya. Selalu periksa `RowsAffected` dan baca ulang nilainya dengan `SELECT`. Tiap subtes membuat dan membersihkan datanya sendiri serta membandingkan dengan ID fixture, bukan jumlah mentah.
- **Tes skema.** Ada tes yang membandingkan model GORM dengan hasil migrasi SQL (`Migrator().HasColumn` pada database tes `_test`), supaya selisih skema ketahuan sebelum `AutoMigrate` dihapus dan di setiap perubahan berikutnya. Jalankan tes yang bergantung pada database dengan `go test -count=1 ./...`, karena hasil tes yang di-cache Go tidak memeriksa ulang isi database.
- **Satu sumber skema.** Skema berubah hanya lewat berkas migrasi SQL (`golang-migrate`). `cmd/server/main.go` saat ini juga memanggil `AutoMigrate` untuk beberapa model; ia mengubah skema otomatis setiap server dinyalakan, termasuk bila server dinyalakan terhadap database utama. Pada B1, usulkan dan (setelah persetujuan) nonaktifkan `AutoMigrate` atau batasi agar tidak mengubah skema. Kolom dan tabel baru **tidak** boleh ditambahkan lewat `AutoMigrate`.
- Migrasi menambah kolom `role` dengan nilai awal `admin` untuk semua pengguna yang sudah ada (semuanya staf toko), agar `mobile_app` tetap berjalan. Pendaftar baru dari web selalu `pelanggan`.
- **Jangan mengaktifkan pendaftaran (`POST /auth/register`) sebelum B1 selesai.** Saat ini token pengguna mana pun dapat mengakses data admin dan POS.
- Jelaskan migrasi dan dampaknya ke `mobile_app` **sebelum** menulis kode. **Jangan menyentuh database utama/produksi**: berkas migrasi boleh dibuat dan dijalankan hanya di database lokal, dan minta pengguna mengonfirmasi bahwa targetnya database lokal sebelum menjalankan migrasi atau seed, dan jangan menampilkan isi `.env` di jawaban. Setiap tahap disertai tes otomatis.

Menjalankan tes backend (dilakukan pemilik toko, di PowerShell yang terpisah dari terminal agen):

```powershell
cd backend_api
$env:TEST_DB_HOST = "127.0.0.1"
$env:TEST_DB_PORT = "3306"
$env:TEST_DB_USER = "root"
$env:TEST_DB_NAME = "toko_farda_test"
go test -count=1 -v ./...
Remove-Item Env:TEST_DB_*
```

Tidak ada berkas konfigurasi: tes membaca variabel lingkungan `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER`, `TEST_DB_PASS` (hanya bila `root` berkata sandi), dan `TEST_DB_NAME`. Pengaman menolak host non-lokal dan nama database yang tidak berakhiran `_test`. Variabel hanya berlaku di sesi PowerShell itu. Hapus setelah selesai agar proses lain yang dijalankan dari terminal yang sama (mis. agen) tidak mewarisinya. Pada keluaran tes, `--- SKIP` berarti variabel belum terbaca. Saat memeriksa endpoint publik secara manual dengan PowerShell 5.1, tambahkan parameter acak pada URL (mis. `?x=$(Get-Random)`), karena PowerShell menghormati `Cache-Control` dan bisa menampilkan hasil lama hingga 60 detik.

Persiapan sebelum B1 (dilakukan pemilik toko, bukan agen):

1. Cek jenis database yang dipakai backend (driver di `backend_api/go.mod`), lalu buat database **lokal kosong** dengan jenis yang sama dan collation yang sama dengan produksi (cek dengan `SELECT VERSION(), @@collation_database;` di kedua server).
2. Pastikan `.env` di `backend_api/` hanya berisi kredensial lokal. Simpan kredensial produksi di luar folder proyek (mis. pengelola kata sandi) dan pastikan `.env` ada di `.gitignore`.
3. Jalankan migrasi di database lokal. Bila perlu data uji, pulihkan salinan data produksi ke database lokal di laptop; jangan sebaliknya.
4. Jika kredensial produksi sempat berada di `.env` yang bisa dibaca agen, pertimbangkan mengganti kata sandi database produksi setelah database lokal siap.
5. Gladi bersih (opsional): pulihkan cadangan (dump SQL) produksi ke database lokal terpisah (mis. `toko_farda_salinan`) dan jalankan migrasi baru di sana lebih dulu. Simpan berkas dump **di luar folder proyek** dan jangan berikan ke agen, karena berisi data pengguna dan transaksi asli.

| Tahap | Isi                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Dibutuhkan oleh            |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| B1    | **Role dan otorisasi.** Kolom `role` (`admin` atau `pelanggan`), middleware peran di semua endpoint admin/POS (daftar lengkap ada di hasil audit Fase 0). `/api/transactions*` dibatasi admin. Tes: token pelanggan ke endpoint admin harus 403.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Semua (prasyarat keamanan) |
| B2    | **Katalog publik.** `GET /api/public/products` (`hal`, `per_hal`, `q`, `kategori`, `urut`; respons `{ items, total }`), `/api/public/products/:id`, `/api/public/categories`. Struktur respons publik tanpa `barcode`, harga modal, atau field internal; hanya satuan aktif; `stok` per satuan **dihitung server** (pembulatan ke bawah dari stok dasar dibagi konversi satuan); kolom `description` produk. Ikuti kontrak yang sudah dipakai web (`web_app/src/types/api.ts`, `api/catalog.ts`, `api/mockAdapter.ts`): nama parameter, nilai `urut`, dan bentuk respons. Selisih yang tidak bisa dipenuhi backend dilaporkan, bukan dikarang.                                                                                                                                                                                                             | Fase 3                     |
| B3    | **Auth untuk web.** Kolom `phone` unik, `POST /auth/register` (peran `pelanggan`, abaikan `role` dari body), login dengan nomor WhatsApp atau email, cookie `HttpOnly; Secure; SameSite=Lax` plus perlindungan CSRF untuk web (Bearer tetap untuk mobile), logout, CORS allowlist atau same-origin.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Fase 5                     |
| B4    | **Perbaikan keamanan auth.** Pesan lupa sandi tidak membocorkan email terdaftar, OTP memakai `crypto/rand`, rate limiting untuk login, daftar, lupa sandi, reset, dan estimasi ongkir. Pencarian instan membuat permintaan ke /api/public/products jauh lebih sering (satu permintaan per jeda ketikan); batas laju untuk endpoint publik harus cukup longgar (misalnya sekitar 60 permintaan per menit per IP) agar pembeli biasa tidak terblokir.                                                                                                                                                                                                                                                                                                                                                                                                        | Fase 5, Fase 9             |
| B5    | **Wilayah dan ongkir.** Tabel wilayah empat tingkat (provinsi, kota/kabupaten, kecamatan, desa/kelurahan) memakai data lama milik pemilik toko (lihat "Data wilayah" di bawah), endpoint wilayah berjenjang publik, tabel aturan ongkir per wilayah (diatur admin dari `mobile_app`, aturan paling spesifik menang), dan endpoint estimasi publik. Keputusan sudah final (bagian 12.1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Fase 4                     |
| B6    | **Pesanan pelanggan.** Tabel pesanan (`user_id`, alamat, ambil/antar, ongkir, metode bayar, status, kunci idempotensi), endpoint `/api/me/orders*` dengan pemeriksaan kepemilikan (404 bila bukan milik pengguna), hitung ulang harga, stok, ongkir, dan total di server, pengurangan stok transaksional, alamat tersimpan, serta konfigurasi toko dan metode bayar. Termasuk alur QRIS statis dengan konfirmasi manual (gambar QR dari pengaturan toko; admin mengonfirmasi pembayaran dari `mobile_app`). Termasuk endpoint admin untuk daftar dan ubah status pesanan, serta notifikasi push "Pesanan Masuk" dan "Pembayaran Perlu Dikonfirmasi" memakai infrastruktur notifikasi yang sudah ada (`fcm_tokens`, `notifications`, paket push), hanya ke token milik pengguna berperan admin dan dengan isi push tanpa alamat atau nomor telepon pembeli. | Fase 6, 7                  |
| B7a   | **Matikan pekerjaan latar prediksi** (kecil dan aman; dikerjakan bersama penghapusan `AutoMigrate`, sebelum rilis B1). Hapus `runWeeklyPipeline` dari `scheduler.go`; pertahankan cron harian cek stok tetapi buang bagian reorder (tersisa `stock_out` dan `stock_low`); hapus `reorder.EnsureSeedParams()` dari `main.go`; hentikan pemanggilan `reorder.CalculateAll()` di dashboard dan isi `predicted_stockout_count` dan `reorder_needed_count` dengan 0 agar kontrak `mobile_app` tetap sama. Rute, paket, dan tabel tidak disentuh.                                                                                                                                                                                                                                                                                                                | Sebelum rilis B1           |
| B7b   | **Hapus fitur prediksi** (setelah M1, sebelum deploy ke STB). Hapus paket `prediction` dan `reorder`, `cmd/import-sales`, folder `ml/` (layanan Python Prophet) beserta berkas deploy-nya dan variabel `PREDICTION_SERVICE_URL`, rute terkait, dependensi `excelize` (`go mod tidy`), kolom `products.is_prediction_enabled`, dan tabel `predictions`, `reorder_params`, `historical_sales` lewat migrasi baru (backup dan ekspor `historical_sales` lebih dulu; jangan mengubah migrasi lama). **Pertahankan** `robfig/cron`, `fcm_tokens`, `notifications`, paket push, dan `suppliers.lead_time_days`.                                                                                                                                                                                                                                                  | Deploy ke STB              |

### Data wilayah (untuk B5)

Pemilik toko sudah memiliki data wilayah dari proyek lain (MySQL): `provinsi` 34 baris, `kabupaten_kotas` 514, `kecamatans` 7.071, dan `kelurahan_desas` 82.375. Strukturnya cocok dengan rencana: empat tingkat dengan kunci induk, dan kode bertingkat (`11`, `1101`, `1101010`, `1101010001`) yang tampak mengikuti kode BPS.

Gunakan kembali datanya dengan nama tabel yang konsisten dengan tabel backend lain (`users`, `products`, `units`, dan seterusnya):

| Tabel lama        | Tabel baru                       | Kolom                       |
| ----------------- | -------------------------------- | --------------------------- |
| `provinsi`        | `provinces`                      | `id`, `name`                |
| `kabupaten_kotas` | `regencies` (kabupaten dan kota) | `id`, `province_id`, `name` |
| `kecamatans`      | `districts`                      | `id`, `regency_id`, `name`  |
| `kelurahan_desas` | `villages`                       | `id`, `district_id`, `name` |

Langkah ekspor dari database lama (dilakukan pemilik toko di phpMyAdmin, satu kueri per tabel; ekspor hasil kueri sebagai CSV UTF-8):

```sql
SELECT id, nama_provinsi AS name FROM provinsi ORDER BY id;
SELECT id, provinsi_id AS province_id, nama_kabupaten_kota AS name FROM kabupaten_kotas ORDER BY id;
SELECT id, kabupaten_kota_id AS regency_id, nama_kecamatan AS name FROM kecamatans ORDER BY id;
SELECT id, kecamatan_id AS district_id, nama_kelurahan_desa AS name FROM kelurahan_desas ORDER BY id;
```

Simpan sebagai `provinces.csv`, `regencies.csv`, `districts.csv`, dan `villages.csv` di `backend_api/data/wilayah/`. Header kolom harus persis seperti nama kolom tabel baru. Jangan membuka lalu menyimpan CSV di Excel (kode panjang bisa berubah format).

Skrip impor (ditulis agen, dijalankan pemilik toko atau agen **hanya di database lokal**): membaca keempat CSV berurutan (provinces, regencies, districts, villages), memasukkan per batch dalam transaksi, idempoten (dijalankan ulang tidak menggandakan data), lalu mencetak jumlah baris. Hasil yang benar: 34, 514, 7.071, dan 82.375 baris, tanpa baris yatim (setiap kabupaten/kota punya provinsi, setiap kecamatan punya kabupaten/kota, setiap desa punya kecamatan).

Aturan:

- `id` tetap memakai **kode aslinya** (bilangan bulat besar, `BIGINT`), jangan diganti nomor urut baru. Di API dikirim sebagai string.
- Kolom `created_at` dan `updated_at` tidak dibuat (selalu kosong pada data lama; ini data referensi statis).
- Beri indeks pada kolom induk (`province_id`, `regency_id`, `district_id`).
- Berkas migrasi hanya membuat **struktur** tabel. Isi datanya dimuat lewat langkah terpisah (skrip impor atau berkas SQL/CSV di `backend_api/data/wilayah/`), bukan lewat satu migrasi raksasa. Pemilik toko mengekspor data dari database proyek lama (CSV atau SQL). Agen boleh menulis skrip impor, tetapi **hanya menjalankannya di database lokal**. Memuat data ke database utama dilakukan sendiri oleh pemilik toko.
- Periksa jenis database yang dipakai `backend_api`, lalu sesuaikan tipe kolom dan format impor (data lama berasal dari MySQL).
- Endpoint publik berjenjang, misalnya `GET /api/public/wilayah/provinces`, `/regencies?province_id=`, `/districts?regency_id=`, dan `/villages?district_id=`. Respons `{ items: [{ id, name }] }`, diurutkan menurut nama. Beri header cache panjang karena data hampir tidak berubah, dan di web pakai `staleTime: Infinity` pada TanStack Query. Daftar per tingkat kecil (puluhan item), jadi pencarian di dropdown cukup dilakukan di sisi web.
- Nama di data lama berhuruf kapital semua. Tampilkan dengan huruf kapital di awal kata di web, tetapi jaga singkatan seperti DKI dan DI serta angka romawi. Data di database tidak diubah.
- `mobile_app` memakai endpoint yang sama saat admin mengatur aturan ongkir per wilayah.

Prompt rencana (sesi perencanaan, sebelum implementasi; ganti `B3` sesuai tahap):

> Susun rencana tahap B3 di "Jalur backend" `DESIGN_HANDOFF.md`, tanpa menulis kode dan tanpa mengubah berkas. Baca `AGENTS.md`, aturan jalur backend, bagian 10, dan 12.1. Gunakan CodeGraph. Rencana memuat: berkas yang diubah, migrasi SQL, contoh bentuk respons per endpoint, dampak ke `mobile_app`, daftar tes (termasuk tes keamanan), serta daftar keputusan yang perlu saya ambil beserta rekomendasi dan alasannya. Jangan membaca `.env`, jangan menjalankan migrasi atau tes yang butuh database, dan jangan menjalankan perintah git yang mengubah repo. Tunggu persetujuan saya. Setelah disetujui, rencana disalin ke `docs/rencana-B3.md` untuk sesi implementasi.

Prompt per tahap (ganti `B1` sesuai tahap):

> Kerjakan hanya tahap B1 di "Jalur backend" `DESIGN_HANDOFF.md`, mengikuti aturannya dan bagian 10. Jangan mengubah kontrak endpoint yang dipakai `mobile_app`. Mulai dengan menjelaskan rencana, migrasi, dan dampaknya ke `mobile_app`, lalu tunggu persetujuan saya sebelum menulis kode. Sertakan tes otomatis, jangan menyentuh database utama/produksi (migrasi hanya di database lokal), dan jangan menjalankan perintah git.

### Jalur mobile (`mobile_app`, React Native CLI)

Web storefront membutuhkan sisi admin di aplikasi mobile. Tahap M dikerjakan di sesi terpisah dari tahap B, dengan persetujuan eksplisit, dan **tidak boleh mengubah backend**. Pengujian di perangkat atau emulator dilakukan pemilik toko.

| Tahap | Isi                                                                                                                                                                   | Dibutuhkan oleh      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| M1    | Bersihkan fitur prediksi: `PrediksiTab`, `PrediksiStack`, `predictionService.ts`, banner prediksi di `DashboardScreen`, dan prefill di `TambahPembelianScreen`.       | B7b                  |
| M2    | **Pesanan online**: daftar, detail, ubah status, konfirmasi pembayaran (QRIS dan COD), serta penanganan notifikasi push (mengetuk notifikasi membuka detail pesanan). | B6, Fase 6 dan 7     |
| M3    | **Aturan ongkir per wilayah**: kelola aturan (pilih wilayah berjenjang, tarif, gratis, keterangan).                                                                   | B5, Fase 4           |
| M4    | **Pengaturan toko**: unggah gambar QRIS, alamat, jam buka, nomor WhatsApp toko, dan metode pembayaran aktif.                                                          | B6, kartu toko fisik |

---

## 14. Catatan koreksi untuk `PRODUCT.md`

- Baris yang menyebut `mobile_app` "kept on React + Vite" kemungkinan keliru: aplikasi mobile menggunakan **React Native CLI**. Perbaiki agar agen tidak salah menyimpulkan stack.
- Tambahkan keputusan di bagian 1 yang menyangkut kebijakan (tanpa biaya layanan, tanpa login Google) bila ingin dicatat sebagai fakta produk.
- Tambahkan prinsip produk: "Data pribadi pelanggan (alamat, nomor telepon, pesanan) hanya dapat diakses pemiliknya dan admin toko."
