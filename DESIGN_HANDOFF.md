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
- Keamanan mengikuti **bagian 10**. Otorisasi yang sebenarnya ada di `backend_api`; guard rute di web hanya kenyamanan pengguna. Perubahan di `backend_api` perlu persetujuan saya karena `mobile_app` memakai backend yang sama.
- Sebelum menyatakan selesai: jalankan `lint`, `typecheck`, dan `build`; periksa tampilan di lebar **360px** dan **1280px** tanpa horizontal overflow.
- **Jangan menjalankan perintah git yang mengubah repo atau terhubung ke remote**: commit, push, pull, fetch, checkout, branch, merge, rebase, reset, stash, dan sejenisnya. Pengguna mengelola git secara manual. Perintah baca-saja seperti `git status` dan `git diff` boleh.
- Setelah fase selesai, laporkan ringkasan perubahan dan daftar berkas yang diubah agar pengguna dapat meninjau dan melakukan commit sendiri.

---

## 1. Keputusan desain final

Desain Lovable disetujui sebagai dasar, dengan perubahan berikut. **Perubahan ini mengalahkan HTML Lovable.**

| Topik | Keputusan |
|---|---|
| Radius | Kartu 12px, input/tombol/stepper 10px, badge 8px. Bentuk pill (`rounded-full`) **hanya** untuk chip kategori dan pill pilihan satuan. |
| Gradient | **Hanya untuk banner** (hero beranda, banner konteks di halaman masuk). Tidak dipakai di kartu, tombol, atau latar halaman. |
| Shadow | Tidak dipakai pada elemen biasa. Pemisahan lewat border `line`. Pengecualian: overlay (modal/bottom sheet) boleh memakai `shadow-sm`. |
| Tab bar mobile | Bar rata menempel di bawah layar (border atas, latar putih), **bukan** kapsul melayang. |
| Touch target | Minimal **44px** tinggi untuk tombol utama dan input; kontrol kecil (stepper, ikon hapus) minimal **40px**. |
| Ukuran teks | Minimal **12px**. Tidak ada teks 9-11px. |
| Pill satuan | Hanya menampilkan label satuan (contoh `5 kg`), tinggi minimal 36px. Harga ditampilkan **sekali** di bawahnya mengikuti satuan terpilih. |
| Biaya Layanan | **Dihapus** dari UI sampai ada keputusan bisnis. Total = subtotal + ongkir. |
| Badge "Pelanggan Setia" | **Dihapus** dari halaman akun. |
| Login Google | **Tidak ada di versi awal** (belum diputuskan). Jangan render tombolnya. |
| Opsi pengambilan | Tambah **"Ambil di Toko"** (ongkir Rp0, alamat tidak wajib) berdampingan dengan "Antar ke Rumah" di keranjang dan checkout. Sesuai `PRODUCT.md`. |
| Metode pembayaran | Tiga opsi sementara: **Bayar di Toko** (hanya untuk Ambil di Toko), **COD** (hanya untuk Antar ke Rumah), dan **QRIS** (untuk keduanya). Kartu **Transfer Bank** (BCA, Mandiri, BRI, BNI) di desain Lovable **dihapus**. Ketersediaan tiap metode dirender dari konfigurasi/API. |
| Istilah | Gunakan "Ambil di Toko", "Antar ke Rumah". Hindari kata Inggris seperti "Sameday". |
| Hitungan "barang" | "N barang" = jumlah **baris produk** di keranjang (bukan total kuantitas). Terapkan sama di semua layar. |
| Badge stok | Di kartu produk hanya tampil bila **menipis** (aksen amber) atau **habis** (abu-abu, tombol nonaktif). Stok normal tidak diberi badge. Di halaman detail, tampilkan teks stok per satuan. |
| Logo | Belum ada logo asli. Gunakan wordmark teks "Toko Farda" (tile "F" biru dari Lovable boleh dipakai sebagai penanda sementara). Jangan membuat logo baru. |
| Foto | Hero dari `assets.lovable.dev` hanya placeholder. Foto produk dari Cloudinary. Jangan menyalin gambar Lovable ke produksi. |

---

## 2. Design tokens (Tailwind v4)

Tailwind v4 dengan plugin Vite (`@tailwindcss/vite`), tanpa `tailwind.config.js`. Letakkan di `src/index.css`:

```css
@import "tailwindcss";

@theme {
  /* Warna (dari Lovable) */
  --color-brand: #2563EB;
  --color-brand-soft: #EAF1FE;
  --color-accent: #F59E0B;
  --color-accent-ink: #B45309;   /* teks di atas latar aksen lembut */
  --color-ink: #0F1B33;
  --color-mute: #64708A;         /* periksa kontras >= 4.5:1 di atas ground */
  --color-line: #E3E8F1;
  --color-ground: #F5F7FB;
  --color-danger: #DC2626;       /* teks/ikon bahaya, kontras AA di atas putih */

  /* Tipografi */
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;

  /* Radius (keputusan final) */
  --radius-badge: 8px;
  --radius-control: 10px;
  --radius-card: 12px;
  /* pill = rounded-full, khusus chip dan pill satuan */
}

:root {
  --gradient-banner: linear-gradient(120deg, #DCE8FF 0%, #EEF4FF 55%, #FFF4DD 100%);
}

html { font-family: var(--font-sans); background: var(--color-ground); color: var(--color-ink); }
```

Font: pasang lokal, **jangan** memakai `@import` Google Fonts.

```
npm i @fontsource/plus-jakarta-sans
```
Pakai hanya subset latin. Pilih salah satu: versi variable (`@fontsource-variable/plus-jakarta-sans`, satu berkas) atau maksimal tiga bobot statis (500, 700, 800). Ukur ukuran berkas font di Fase 8 dan pilih yang lebih kecil. Gunakan `font-display: swap` dan preload berkas font utama.

Skala tipografi (px): 12 (badge, caption), 13 (label form, teks sekunder), 14 (isi, nama produk), 15-16 (harga, judul kartu), 17-22 (judul halaman), 28-34 (hero desktop). Bobot: 500 isi, 700 label dan nama produk, 800 judul dan harga.

Spasi: kelipatan 4px. Padding halaman 16px di mobile, 24px di tablet, 40px di desktop. Kontainer maksimum 1280px, tengah.

Ikon: set satu gaya garis (stroke 1.8-2), disarankan `lucide-react`. Ikon di HTML Lovable adalah SVG inline sederhana; gantikan dengan set yang konsisten.

---

## 3. Breakpoint dan layout

Pakai breakpoint bawaan Tailwind sebagai titik awal, sesuaikan dengan kebutuhan konten (bukan model perangkat).

| Lebar | Navigasi | Grid katalog | Keranjang & checkout |
|---|---|---|---|
| < 640 (HP) | Header ringkas + tab bar bawah (Beranda, Katalog, Keranjang, Akun) | 2 kolom | 1 kolom; tombol aksi menempel di bawah |
| 640-1023 (tablet) | Seperti HP | 3 kolom | 1 kolom, lebar konten dibatasi ±640px dan di tengah |
| ≥ 1024 (laptop) | Header atas penuh (logo, menu Beranda/Katalog/Cek Ongkir, pencarian, keranjang, Masuk/Akun). **Tab bar bawah disembunyikan.** | Sidebar kategori+filter 240px, grid 3 kolom (4 kolom di ≥1280) | 2 kolom: daftar/form kiri, ringkasan menempel (`sticky`) kanan, lebar 360-400px |

Prinsip layout:

- Desktop **bukan** mobile yang dilebarkan. Beranda desktop mengikuti `design/lovable/Beranda__Dekstop_.html`. Layout desktop halaman lain (katalog, detail, keranjang, checkout) mengikuti tabel di atas.
- Mobile: kurangi tumpukan elemen tetap di bawah layar. Bila bar keranjang ("N barang • Rp…") dan tab bar muncul bersamaan, gabungkan menjadi satu blok dengan bar keranjang di atas tab bar tanpa celah. Pencarian di header **menyusut/menghilang saat scroll turun** dan muncul lagi saat scroll naik.
- Tab bar dan bar keranjang **disembunyikan** di alur masuk dan checkout.
- Tidak ada horizontal overflow pada 320px. Daftar chip yang bisa digeser horizontal dikecualikan (`overflow-x-auto` pada wadahnya saja).
- `<meta name="viewport" content="width=device-width, initial-scale=1">` dan `<html lang="id">`.

---

## 4. Peta layar dan rute

Rute memakai React Router. Setiap rute di-*lazy-load* (`React.lazy`).

| Rute | Layar | Sumber desain | Catatan |
|---|---|---|---|
| `/` | Beranda | `Beranda.html`, `Beranda__Dekstop_.html` | Hero (boleh gradient), chip kategori, produk pilihan, kartu cek ongkir. |
| `/katalog` | Katalog + pencarian + filter + urutan | `Katalog_Produk.html` | Query string: `?kategori=…&q=…&urut=…`. Desktop: sidebar. |
| `/produk/:id` | Detail produk | **Belum ada desain** | Spesifikasi di 4.1. |
| `/keranjang` | Keranjang + estimasi ongkir | `Keranjang.html` | Tanpa login. |
| `/cek-ongkir` | Cek ongkir mandiri | Kartu di beranda | Menggunakan komponen yang sama dengan keranjang. |
| `/masuk` | Masuk / Daftar | `Login_Registrasi.html` | `?lanjut=/checkout/alamat`. Form **Daftar** belum didesain (4.2). |
| `/checkout/alamat` | Langkah 1: alamat | `Pengisian_Alamat_Pengiriman.html` | Dilewati bila "Ambil di Toko" (langsung ke konfirmasi). Wajib login. |
| `/checkout/konfirmasi` | Langkah 2: konfirmasi & pembayaran | `Konfirmasi_Pesanan_Pembayaran.html` | Wajib login. Kartu "Transfer Bank" diganti metode di bagian 1. |
| `/pesanan/:id/berhasil` | Pesanan berhasil | **Belum ada desain** | Spesifikasi di 4.3. |
| `/akun` | Akun | `Menu_Akun_Lokasi_Toko.html` | Tanpa badge "Pelanggan Setia". Kartu "Toko Fisik" tampil **hanya** jika data toko tersedia dari konfigurasi. |
| `/akun/pesanan` | Riwayat pesanan | **Belum ada desain** | 4.4. |
| `/akun/pesanan/:id` | Detail pesanan | **Belum ada desain** | 4.4. |
| `/akun/alamat` | Alamat tersimpan | Belum ada desain | Fase lanjutan; boleh ditunda. |
| `*` | Halaman tidak ditemukan (404) | Lihat 4.6 | Rute penangkap semua URL yang tidak dikenal. |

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

### 4.4 Riwayat dan detail pesanan

- Daftar: kartu per pesanan (nomor, tanggal, status sebagai `Badge`, total, jumlah barang). Status dan labelnya diambil dari backend; jangan menetapkan daftar status sendiri.
- Detail: status, rincian barang (nama, satuan, jumlah, harga), alamat atau info ambil di toko, rincian biaya.
- Kosong: `EmptyState` "Belum ada pesanan" dengan tombol "Mulai Belanja".

### 4.5 Keadaan umum yang wajib ada

Keranjang kosong, hasil pencarian kosong, stok habis, stok tidak cukup saat checkout (pesan jelas dan arahkan kembali ke keranjang), gagal memuat (tombol "Coba Lagi"), loading (skeleton, bukan spinner layar penuh), kehilangan koneksi.

### 4.6 Halaman galat

Semua halaman galat memakai komponen `ErrorPage`: konten di tengah (lebar maks. 420px), angka status besar sebagai elemen tipografi (bobot 800, warna `brand`, mis. "404") atau ikon garis sederhana, judul, satu kalimat penjelasan, dan tombol. Tanpa ilustrasi buatan atau foto karangan. Nada ramah, tanpa detail teknis (jangan menampilkan stack trace atau pesan mentah dari server).

Pada 404 dan 403, Header dan tab bar tetap tampil agar pengguna bisa berpindah halaman. Galat aplikasi (ErrorBoundary) memakai layout minimal.

| Kondisi | Judul | Teks | Tombol |
|---|---|---|---|
| 404 halaman tak dikenal | Halaman Tidak Ditemukan | Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. | **Ke Beranda**, Lihat Katalog |
| 404 produk | Produk Tidak Ditemukan | Produk ini mungkin sudah tidak dijual. | **Lihat Katalog** |
| 404 pesanan | Pesanan Tidak Ditemukan | Periksa kembali nomor pesanan Anda. | **Lihat Riwayat Pesanan** |
| 403 | Akses Ditolak | Anda tidak punya izin untuk membuka halaman ini. | **Ke Beranda** |
| 500 / galat aplikasi | Terjadi Kesalahan | Maaf, ada yang tidak berjalan semestinya. Coba muat ulang halaman. | **Muat Ulang**, Ke Beranda |
| 502 / 503 / 504 (dari Nginx, statis) | Toko Sedang Tidak Dapat Dijangkau | Kami sedang pemeliharaan atau ada gangguan. Silakan coba lagi beberapa saat lagi. | **Muat Ulang** |
| Jaringan putus (inline) | Tidak Ada Koneksi | Periksa koneksi internet Anda lalu coba lagi. | **Coba Lagi** |
| 429 (inline) | Terlalu Banyak Percobaan | Tunggu beberapa saat lalu coba lagi. | **Coba Lagi** |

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
- **URL**: `?hal=7`. Tombol kembali dan tautan yang dibagikan harus bekerja. Nilai tidak valid menjadi halaman 1; nilai melebihi total menjadi halaman terakhir.
- **Perilaku**: pindah halaman menggulir ke awal daftar (pakai `scroll-margin` agar tidak tertutup header sticky). Data halaman lama tetap tampil sampai halaman baru siap (`placeholderData: keepPreviousData`); skeleton hanya bila belum ada cache. Prefetch halaman berikutnya saat idle atau saat tombol "Berikutnya" disorot.
- **API**: `GET …?hal=7&per_hal=24` mengembalikan `items` dan `total`. Untuk ratusan produk, pagination berbasis offset sudah cukup; pastikan ada indeks pada kolom pengurutan dan pengurutan deterministik (`id` sebagai pengurut kedua).
- **Aksesibilitas**: `<nav aria-label="Navigasi halaman">`, tombol angka `aria-label="Halaman 7"`, halaman aktif `aria-current="page"`, tombol Sebelumnya/Berikutnya nonaktif di ujung, dan perubahan halaman diumumkan lewat `aria-live="polite"` ("Halaman 7 dari 60").
- **Tidak dipakai**: geser horizontal (swipe) untuk berpindah halaman, karena bentrok dengan gestur kembali di HP; dan infinite scroll di versi awal.

---

## 5. Komponen

Letakkan di `src/components/ui/` (generik) dan `src/components/` (khusus toko). Semua mendukung keadaan `disabled`, `focus-visible` (ring `brand`), dan label yang dapat dibaca pembaca layar.

| Komponen | Spesifikasi singkat |
|---|---|
| `Button` | Varian `primary` (isi brand, teks putih), `secondary` (putih, border `line`, teks brand), `ghost`, `danger` (teks `danger`). Ukuran `md` 44px, `sm` 40px. Radius `control`. Keadaan `loading`. |
| `Input`, `Textarea`, `Select` | Tinggi 44-48px, radius `control`, border `line`, fokus border `brand` + ring lembut. Label tebal 13px di atas. Pesan galat di bawah dengan warna `danger`. Atribut `inputMode`/`autoComplete` yang tepat (mis. `tel` untuk nomor). |
| `Chip` | Pill, untuk kategori dan filter. Aktif: isi `brand`, teks putih. |
| `UnitPill` | Pill pilihan satuan. Terpilih: border `brand` + `brand-soft`. Habis: nonaktif. Tinggi ≥36px. |
| `Badge` | Radius `badge`, teks 12px. Varian `info`, `amber` (menipis), `muted` (habis). |
| `QuantityStepper` | Segmen `−  n  +`, tombol 40px, radius `control`. Batas atas = stok. Di keranjang, `−` pada 1 dinonaktifkan dan penghapusan lewat ikon sampah. Di kartu produk, `−` pada 1 mengembalikan ke tombol "+ Keranjang". |
| `PriceText` | Memakai `formatRupiah`. Opsi sufiks satuan (`/ pouch`). |
| `ProductCard` | Varian `grid` (gambar 1:1, nama maks. 2 baris, `UnitPill` bila satuan >1, harga, aksi) dan `row` (gambar 80px di kiri, untuk daftar "Belanja cepat" di beranda mobile). Aksi: "+ Keranjang" atau `QuantityStepper`. |
| `Header` | Varian mobile (logo, ringkasan keranjang, pencarian) dan desktop (menu, pencarian, keranjang, Masuk/Akun). |
| `BottomNav` | 4 tab dengan ikon + label, rata di bawah, tinggi ≥56px + safe area (`env(safe-area-inset-bottom)`). |
| `CartBar` | Bar "N barang • Rp…" + tombol "Lihat Keranjang", hanya di mobile pada halaman belanja. |
| `Banner` | Satu-satunya tempat gradient (`--gradient-banner`). |
| `ShippingEstimator` | Pemilih kecamatan + daftar opsi (radio) + opsi "Ambil di Toko". Data dari API; lihat bagian 7. |
| `OrderSummary` | Subtotal, ongkir, **garis tebal 3px `ink`**, total (angka besar warna brand). Dipakai di keranjang, checkout, dan detail pesanan. |
| `StepIndicator` | Dua langkah: Alamat Pengiriman › Pembayaran. |
| `EmptyState`, `Skeleton`, `Toast`, `ErrorState`, `ErrorPage` | Sederhana, satu gaya. `ErrorPage` dipakai untuk halaman galat penuh (4.6). |
| `Pagination` | Pagination bernomor gaya geser (4.7). |

---

## 6. Data, tipe, dan aturan bisnis di frontend

Backend (`backend_api`) adalah sumber kebenaran. Tabel yang diketahui dari `PRODUCT.md`: `users`, `categories`, `products`, `units`, `product_units`, `price_histories`, `transactions`. **Baca migrasi dan handler Go terlebih dahulu**, lalu definisikan tipe TypeScript mengikuti respons API sebenarnya. Bentuk di bawah hanya sketsa:

```ts
type Rupiah = number; // bilangan bulat rupiah, tidak pernah desimal

interface ProductUnit {
  id: string;
  label: string;      // contoh: "5 kg"
  harga: Rupiah;      // harga satuan ini, dari API
  stok: number;       // stok satuan ini, sesuai yang dihitung backend
}
interface Product {
  id: string;
  nama: string;
  deskripsi?: string;
  fotoUrl?: string;   // URL Cloudinary
  kategoriId: string;
  satuan: ProductUnit[];
}
interface CartLine { productId: string; unitId: string; qty: number }
```

Aturan:

1. **Frontend tidak menghitung konversi stok antar satuan.** Tampilkan stok sesuai API.
2. **Keranjang menyimpan hanya `productId`, `unitId`, `qty`** (Zustand + `persist` ke localStorage, kunci `farda-cart`). Harga, nama, dan stok selalu diambil dari API; jangan mempercayai harga dari localStorage. Sinkronkan ulang saat keranjang dan checkout dibuka.
3. **Satu fungsi total**: `hitungTotal(lines, ongkir)` mengembalikan `{ subtotal, ongkir, total }`, total = subtotal + ongkir. Semua layar (CartBar, keranjang, checkout, konfirmasi) memakai fungsi ini. Jangan menghitung total di komponen.
4. **Format rupiah**: `formatRupiah(28000)` harus menghasilkan `Rp28.000` (tanpa spasi, tanpa desimal), sesuai desain. Gunakan `Intl.NumberFormat('id-ID', …)` lalu rapikan spasinya, atau buat util sendiri; tulis uji unit.
5. **Autentikasi**: menjelajah, keranjang, dan estimasi ongkir tanpa login. Rute `/checkout/*` dan `/akun/*` dilindungi; pengguna belum login diarahkan ke `/masuk?lanjut=<tujuan>` dan kembali setelah berhasil. Keranjang tetap utuh setelah login. Ikuti mekanisme auth yang sudah ada di `backend_api`; jika memungkinkan gunakan cookie `httpOnly` dan hindari menyimpan token di localStorage. Detail keamanan di bagian 10.
6. **Metode pengambilan**: `'antar' | 'ambil'`. `'ambil'` → ongkir 0, langkah alamat dilewati.
7. **Metode pembayaran** (sementara: Bayar di Toko, COD, QRIS) dirender dari data API/konfigurasi, bukan ditulis tetap di kode, agar mudah menambah atau menonaktifkan metode. Aturan ketersediaan: Bayar di Toko hanya untuk `'ambil'`, COD hanya untuk `'antar'`, QRIS untuk keduanya. Cara kerja QRIS (QRIS statis dengan verifikasi manual, atau lewat payment gateway) **belum diputuskan**: jangan mengasumsikan penyedia tertentu. Status pembayaran mengikuti backend.
8. **Cloudinary**: buat helper `cldUrl(url, { w })` yang menyisipkan `f_auto,q_auto,c_fill,w_<lebar>`; gunakan `srcset`/`sizes`, atribut `width`/`height` atau `aspect-ratio` agar tidak ada layout shift, dan `loading="lazy"` kecuali gambar di atas lipatan.

---

## 7. Estimasi ongkir

Aturan ongkir **diatur admin lewat `mobile_app`**, disimpan dan dihitung oleh `backend_api`. Web hanya mengirim lokasi pembeli dan isi keranjang, lalu menampilkan hasilnya. **Jangan menanam tarif, batas jarak, atau daftar wilayah di kode web.**

Gambaran aturan dari pemilik toko (angka pastinya diatur admin):

- Dalam kota: bervariasi menurut jarak, misalnya di bawah sekian km gratis dan di antara sekian dan sekian km tarif tertentu.
- Luar kota: bisa dilayani; cara menghitungnya belum diputuskan.
- Ambil di Toko: selalu Rp0.

Karena ongkir berbasis jarak, web perlu cara mengetahui lokasi pembeli **sebelum login**. Cara pastinya belum diputuskan (bagian 12). Bangun `ShippingEstimator` dengan masukan yang dapat diganti:

```ts
type LokasiPembeli =
  | { jenis: 'wilayah'; wilayahId: string }        // pilih kecamatan/kelurahan
  | { jenis: 'titik'; lat: number; lng: number };  // titik lokasi (GPS/peta)

interface OpsiPengiriman {
  id: string;
  nama: string;          // "Antar ke Rumah", "Ambil di Toko", ...
  biaya: Rupiah;         // 0 jika gratis
  gratis?: boolean;
  keterangan?: string;   // dari backend, mis. alasan gratis atau dasar tarif
  estimasi?: string;
}
// estimasiOngkir(lokasi, lines) -> Promise<OpsiPengiriman[]>
```

Aturan implementasi:

- Label, keterangan, dan angka **semuanya dari backend**. Tampilkan "Gratis" bila `biaya === 0`.
- Estimasi tidak membutuhkan login. Ongkir final dihitung ulang backend saat pesanan dibuat; bila berbeda dari estimasi, tampilkan perubahannya sebelum konfirmasi.
- Lokasi di luar jangkauan: tampilkan pesan dari backend (mis. "Alamat ini belum terjangkau pengiriman"), jangan berpura-pura menghitung, dan tetap tawarkan Ambil di Toko.
- Selama endpoint belum ada: tampilkan "Estimasi ongkir belum tersedia" (bukan angka karangan). Angka contoh hanya di mode pengembangan dengan `Badge` "Data Contoh".
- Daftar wilayah (bila dipakai) diambil dari API, tidak ditanam di kode.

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

- Hanya animasikan `transform` dan `opacity` (bukan `width`, `height`, `top`, atau `margin`).
- Durasi 100-220 ms; `ease-out` untuk masuk dan `ease-in` untuk keluar.
- Hormati `prefers-reduced-motion: reduce` (matikan semua animasi kecuali perubahan keadaan instan).
- Tidak ada animasi muncul-saat-scroll, parallax, atau smooth scroll kustom.
- Tidak ada animasi pada gambar hero atau gambar LCP, dan tidak ada animasi per kartu di grid produk.
- Implementasi dengan utilitas Tailwind (`transition-transform`, `active:scale-[0.98]`) dan beberapa `@keyframes` kecil di `index.css`.

Daftar animasi yang diizinkan:

| Elemen | Efek | Durasi |
|---|---|---|
| Tombol dan kartu saat ditekan | `scale(0.98)` | 100 ms |
| Tambah ke keranjang | Angka/badge keranjang membesar sebentar (1 → 1,15 → 1) | 200 ms |
| Skeleton | Denyut `opacity` lembut atau kilau lewat `transform` pada elemen pseudo | 1,2 s, berulang |
| Bottom sheet, filter, drawer | Geser `translate` + overlay `opacity` | 200 ms |
| Toast | Geser dan pudar | 180 ms |
| Pagination | Sorotan angka aktif bergeser | 200 ms |
| Pindah halaman | Tanpa animasi, atau pudar konten 120 ms | 0-120 ms |
| Stepper jumlah | Tanpa animasi | - |

Jika kelak ada kebutuhan yang tidak bisa dipenuhi CSS, tambahkan library secara terpisah dan lazy-load, dengan persetujuan.

---

## 9. Aksesibilitas dan kualitas

- Kontras teks ≥ 4.5:1 (periksa `mute` di atas `brand-soft` dan `ground`).
- Semua kontrol dapat dioperasikan keyboard; `focus-visible` jelas.
- Setiap input punya `<label>`; galat dikaitkan dengan `aria-describedby`.
- Tombol ikon punya `aria-label` berbahasa Indonesia (mis. "Hapus dari keranjang").
- Pembaruan jumlah keranjang diumumkan lewat `aria-live="polite"`.
- Hormati `prefers-reduced-motion`. Animasi minimal (transisi singkat, tanpa efek berlebihan).
- Semua teks antarmuka berbahasa Indonesia, termasuk placeholder, galat, dan notifikasi.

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
- Penyimpanan sesi: sajikan web dan API dari **domain yang sama** (Nginx meneruskan `/api` ke Go). Dengan begitu bisa memakai cookie `HttpOnly; Secure; SameSite=Lax` (tidak terbaca JavaScript) plus perlindungan CSRF untuk request yang mengubah data, dan tidak perlu CORS lintas domain. Jika memakai Bearer token, simpan di memori (bukan localStorage). Keputusan final mengikuti backend; konfirmasi di Fase 0.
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

## 12. Keputusan yang masih terbuka (tanyakan, jangan tebak)

1. Cara menentukan jarak untuk ongkir dalam kota (pilih kecamatan/kelurahan, titik lokasi di peta/GPS, atau gabungan) dan cara menghitung ongkir luar kota (tarif manual per wilayah, atau ekspedisi yang bergantung pada berat barang).
2. Cara kerja QRIS (statis dengan verifikasi manual atau lewat payment gateway) dan status pembayarannya.
3. Apakah ada biaya layanan (saat ini tidak ada).
4. Login dengan Google (saat ini tidak ada).
5. Isi dan fitur akun setelah login di luar riwayat pesanan.
6. Data toko fisik (alamat, jam buka) dan sumbernya.
7. Logo dan foto toko yang asli.
8. Mekanisme penyimpanan token autentikasi (cookie `httpOnly` atau lainnya) mengikuti `backend_api`.

---

## 13. Fase pengerjaan dan prompt

Setiap fase diakhiri dengan: lint, typecheck, build, pemeriksaan 360px dan 1280px, dan ringkasan perubahan (tanpa commit; commit dilakukan pengguna). Mulai fase dengan menyalin prompt di bawah, atau cukup menulis: "Kerjakan hanya Fase N di bagian 13 `DESIGN_HANDOFF.md`. Jangan mengerjakan fase lain." Keduanya sama efektifnya; agen membaca dokumen ini dari repo.

### Skill per fase

Skill hanya pembantu. Jika sarannya bertentangan dengan `PRODUCT.md` atau dokumen ini, ikuti dokumen (lihat `AGENTS.md`).

| Fase | Skill | Cara memakai |
|---|---|---|
| Sebelum 0 | CodeGraph | Jalankan `codegraph install` sekali (menghubungkan CodeGraph ke Antigravity), lalu `codegraph init` di root proyek, dan mulai ulang Antigravity. Cek dengan `codegraph status`. Tambahkan `.codegraph/` ke `.gitignore`. |
| 1, 3, 8 | Modern Web Guidance | Aktif otomatis untuk pekerjaan UI, performa, dan aksesibilitas. Target Baseline: Widely available. |
| Setelah 2 | Impeccable `document` | Membuat `DESIGN.md` dari kode komponen agar konteks Impeccable sama dengan implementasi. |
| Setelah 3-7 | Impeccable `audit` | `/impeccable audit <halaman>`; perbaiki hanya temuan yang tidak bertentangan dengan dokumen ini. |
| 8 | Impeccable `critique` dan `polish` | Tinjauan akhir dan perapian. |
| Semua | Anti-Slop | Hanya sebagai filter teks dan komentar kode. |
| Tidak dipakai | Taste; Impeccable `craft`, `shape`, `bolder`, `animate`, `colorize` | Bertentangan dengan keputusan desain dan aturan animasi (8.2). |

### Fase 0: Membaca konteks (tanpa mengubah kode)

> Baca `PRODUCT.md`, `DESIGN_HANDOFF.md`, semua file di `design/lovable/`, dan lihat `design/screenshots/`. Baca juga migrasi, rute, dan handler di `backend_api/` serta struktur `web_app/`. Jangan mengubah file. Buat ringkasan: (1) endpoint API yang sudah ada dan yang belum untuk katalog, produk, satuan, stok, ongkir, auth, dan pesanan; (2) bentuk respons yang relevan; (3) hal di dokumen yang bertentangan dengan kode backend; (4) pertanyaan untuk bagian 12; (5) audit keamanan endpoint yang sudah ada sesuai bagian 10 (tandai mana yang publik, pelanggan, atau admin; periksa kepemilikan data, pemeriksaan peran, dan field sensitif pada respons publik). Tunggu persetujuan saya.

### Fase 1: Fondasi

> Siapkan `web_app` sesuai bagian 2, 3, dan 6 `DESIGN_HANDOFF.md`: Tailwind v4 dengan token, font lokal Plus Jakarta Sans, React Router dengan rute `React.lazy`, TanStack Query, klien API tipis, util `formatRupiah` (dengan uji unit) dan `hitungTotal`, serta kerangka layout (Header mobile/desktop dan BottomNav). Sertakan halaman galat sesuai 4.6 (rute `*`, `errorElement`, komponen `ErrorPage`). Belum ada halaman isi. `lang="id"` dan viewport yang benar.

### Fase 2: Komponen dasar

> Buat komponen di bagian 5 (Button, Input, Textarea, Select, Chip, UnitPill, Badge, QuantityStepper, PriceText, ProductCard dua varian, Banner, OrderSummary, StepIndicator, EmptyState, Skeleton) mengikuti keputusan di bagian 1. Buat halaman pengembangan `/_komponen` (hanya aktif di mode dev) yang menampilkan semua komponen beserta keadaannya: normal, hover, fokus, nonaktif, habis, menipis, loading.

### Fase 3: Beranda, katalog, detail produk (baca-saja)

> Implementasikan `/`, `/katalog`, dan `/produk/:id` memakai data API. Ikuti `Beranda*.html` dan `Katalog_Produk.html` untuk struktur, dengan keputusan bagian 1 dan layout bagian 3 dan 4.1. Sertakan pencarian, filter kategori, urutan, pagination sesuai 4.7, skeleton, dan keadaan kosong/galat. Desktop memakai sidebar dan grid 3-4 kolom. Tombol "+ Keranjang" boleh belum berfungsi pada fase ini.

### Fase 4: Keranjang dan ongkir

> Implementasikan store keranjang (Zustand + persist, aturan di bagian 6), `CartBar`, halaman `/keranjang`, `ShippingEstimator` (bagian 7), dan opsi "Ambil di Toko". Aturan ongkir diatur admin lewat `mobile_app` dan dihitung backend; web hanya mengirim lokasi dan menampilkan hasilnya. Cara menentukan lokasi pembeli belum diputuskan: **tanyakan kepada saya** sebelum membangun. Semua total memakai `hitungTotal`. Sinkronkan harga dan stok dengan API saat halaman dibuka. Pastikan alur tanpa login berjalan.

### Fase 5: Masuk dan Daftar

> Implementasikan `/masuk` (tab Masuk dan Daftar) dengan banner konteks pesanan, validasi sisi klien, penanganan galat dari API, route guard untuk `/checkout/*` dan `/akun/*`, serta pengalihan kembali ke `?lanjut=` setelah berhasil (hanya path internal). Terapkan sesi dan pembersihan cache saat logout sesuai bagian 10.3. Tanpa tombol Google.

### Fase 6: Checkout

> Implementasikan `/checkout/alamat`, `/checkout/konfirmasi`, dan `/pesanan/:id/berhasil`. Langkah alamat dilewati untuk "Ambil di Toko". Metode pembayaran sementara: Bayar di Toko (ambil), COD (antar), dan QRIS (keduanya), dirender dari data API. Untuk QRIS, **tanyakan kepada saya** cara kerjanya sebelum membangun alurnya. Validasi ulang stok dan harga sebelum membuat pesanan. Tangani galat stok tidak cukup dengan pesan yang jelas. Terapkan bagian 10.4: tombol dinonaktifkan saat proses, kunci idempotensi, dan total dihitung ulang backend.

### Fase 7: Akun dan riwayat pesanan

> Implementasikan `/akun`, `/akun/pesanan`, dan `/akun/pesanan/:id` sesuai 4.4. Kartu toko fisik hanya tampil jika data tersedia. Status pesanan dan labelnya diambil dari backend. Halaman detail pesanan tidak boleh menampilkan data apa pun bila API menjawab 401/403/404 (bagian 10.1).

### Fase 8: Poles dan verifikasi

> Audit seluruh halaman: horizontal overflow di 320-1920px, touch target ≥44/40px, teks ≥12px, kontras, navigasi keyboard, label dan `aria-*`, state kosong/galat/loading di semua halaman, ukuran bundle awal, dan Lighthouse mobile terhadap anggaran di 8.1. Pastikan animasi hanya yang terdaftar di 8.2. Perbaiki temuan, lalu laporkan ringkasan. Terakhir siapkan konfigurasi Nginx (`try_files`, cache, kompresi) dan rencana endpoint Open Graph untuk `/produk/:id`.

### Fase 9: Audit keamanan

> Lakukan audit keamanan terhadap `web_app` dan endpoint `backend_api` yang dipakai web, mengikuti bagian 10. Periksa: (1) otorisasi kepemilikan di setiap endpoint pesanan, alamat, dan profil (uji: pengguna A mengakses data pengguna B lewat API langsung harus mendapat 404); (2) pemisahan peran pelanggan dan admin; (3) field sensitif pada respons publik (harga modal, supplier, catatan internal); (4) rate limiting; (5) penyimpanan sesi, CSRF, dan CORS; (6) header keamanan Nginx; (7) `dangerouslySetInnerHTML`, rahasia di `VITE_*`, dan `npm audit`; (8) validasi redirect `?lanjut=`. Laporkan temuan berurutan menurut risiko, tulis tes otomatis untuk poin 1 dan 2, dan jangan mengubah kode `backend_api` tanpa persetujuan saya.

---

## 14. Catatan koreksi untuk `PRODUCT.md`

- Baris yang menyebut `mobile_app` "kept on React + Vite" kemungkinan keliru: aplikasi mobile menggunakan **React Native CLI**. Perbaiki agar agen tidak salah menyimpulkan stack.
- Tambahkan keputusan di bagian 1 yang menyangkut kebijakan (tanpa biaya layanan, tanpa login Google) bila ingin dicatat sebagai fakta produk.
- Tambahkan prinsip produk: "Data pribadi pelanggan (alamat, nomor telepon, pesanan) hanya dapat diakses pemiliknya dan admin toko."
