# AGENTS.md — Toko Farda

Baca dokumen berikut sebelum mengerjakan apa pun, sesuai urutan prioritas:

1. `PRODUCT.md`: fakta bisnis dan batasan (prioritas tertinggi).
2. `DESIGN_HANDOFF.md`: keputusan desain, rute, komponen, keamanan, anggaran performa, dan fase kerja.
3. `design/lovable/` dan `design/screenshots/`: referensi visual. Bukan kode yang disalin mentah (lihat bagian 11 di `DESIGN_HANDOFF.md`).

## Struktur proyek

- `web_app/`: React 19 + Vite + TypeScript + Tailwind v4 (target pekerjaan).
- `backend_api/`: Go. Sumber kebenaran data dan aturan bisnis.
- `mobile_app/`: React Native CLI. **Jangan diubah**, kecuali pada tahap M di `DESIGN_HANDOFF.md` dan dengan persetujuan eksplisit.

## Aturan

- Semua teks antarmuka, komunikasi, dan dokumentasi berbahasa Indonesia. Format uang `Rp28.000`.
- **Jangan mengarang** data bisnis: harga, stok, ongkir, metode bayar, alamat toko, jam buka, promo, testimoni, logo, foto.
- Kerjakan **satu fase per permintaan**. Tulis rencana singkat dulu. Jika menemui hal yang belum diputuskan (`DESIGN_HANDOFF.md` bagian 12), berhenti dan tanyakan.
- Keamanan mengikuti `DESIGN_HANDOFF.md` bagian 10. Otorisasi ada di backend, bukan di guard rute React.
- **Jangan mengubah `backend_api/` atau `mobile_app/`** tanpa persetujuan eksplisit. Usulkan perubahan, jelaskan dampaknya.
- **Jangan menyentuh database utama/produksi.** Berkas migrasi boleh dibuat dan dijalankan hanya pada database lokal/pengembangan. Jangan membaca atau memakai kredensial produksi; minta pengguna mengonfirmasi bahwa targetnya database lokal sebelum menjalankan migrasi atau seed, dan jangan menampilkan isi `.env` di jawaban.
- Perubahan skema database hanya lewat berkas migrasi SQL (`golang-migrate`). Jangan menambah kolom atau tabel lewat `AutoMigrate`.
- Patuhi anggaran performa (bagian 8.1) dan aturan animasi (bagian 8.2). Jangan menambah dependensi tanpa persetujuan.
- Sebelum menyatakan selesai: jalankan lint, typecheck, test, dan build. **Jangan menggunakan browser dan jangan terhubung ke Chrome pengguna** (termasuk remote debugging); pengujian tampilan dilakukan pengguna secara manual. Sertakan daftar periksa manual singkat di laporan (halaman dan lebar 360px/1280px yang perlu dilihat).
- Akses minimum: bekerja hanya di dalam folder proyek. Jangan meminta kredensial, akses ke akun pengguna, atau izin tambahan, dan jangan mengubah pengaturan sistem atau browser pengguna.
- Jangan menonaktifkan aturan lint (`eslint-disable` dan sejenisnya) untuk meloloskan galat; perbaiki penyebabnya.
- **Build produksi tidak boleh memuat adapter mock.** Setelah `npm run build`, folder `dist/` tidak boleh berisi berkas `mockAdapter*` maupun teks "Data Contoh".
- **Jangan menjalankan perintah git yang mengubah repo atau terhubung ke remote**: commit, push, pull, fetch, checkout, branch, merge, rebase, reset, stash, dan sejenisnya. Pengguna mengelola git secara manual. Perintah baca-saja seperti `git status` dan `git diff` boleh.
- Setelah fase selesai, laporkan ringkasan perubahan dan daftar berkas yang diubah agar pengguna dapat meninjau dan melakukan commit sendiri.

## Skill

Prioritas: `PRODUCT.md` > `DESIGN_HANDOFF.md` > skill. Jika saran sebuah skill bertentangan dengan dokumen, **ikuti dokumen**.

- **Modern Web Guidance**: dipakai untuk fitur web, performa, dan aksesibilitas. Target Baseline proyek ini: Baseline Widely available.
- **Impeccable**: hanya untuk menilai dan merapikan (`audit`, `critique`, `polish`, `normalize`, `document`). Jangan memakai `craft`, `shape`, `bolder`, `animate`, atau `colorize`, karena keputusan desain sudah tetap di `DESIGN_HANDOFF.md`. `audit` dan `critique` **hanya menghasilkan laporan**: jangan mengubah berkas, dan jangan mengikuti rekomendasi "langkah berikutnya" dari skill (colorize, animate, dan sejenisnya) tanpa persetujuan eksplisit. **Tidak ada mode gelap** pada rilis awal.
- **CodeGraph**: untuk pertanyaan struktur (siapa memanggil apa, alur sebuah fitur, dampak sebuah perubahan, daftar rute atau endpoint), gunakan `codegraph_explore` lebih dulu sebelum membaca berkas satu per satu, dan sebut nama berkas atau simbol dalam pertanyaannya. Anggap hasilnya sudah dibaca: jangan memverifikasi ulang dengan grep kecuali ada peringatan keusangan. Jika alat MCP tidak tersedia, pakai perintah terminal `codegraph explore "<pertanyaan>"` (hanya membaca). Untuk perubahan kecil pada satu berkas yang sudah jelas, tidak perlu.
- **Anti-Slop**: sebagai filter teks dan komentar kode. Teks antarmuka tetap bahasa Indonesia sesuai `PRODUCT.md`.
- **Taste**: tidak dipakai di proyek ini.
