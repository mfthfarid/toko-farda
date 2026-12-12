# AGENTS.md — Toko Farda

Baca dokumen berikut sebelum mengerjakan apa pun, sesuai urutan prioritas:

1. `PRODUCT.md`: fakta bisnis dan batasan (prioritas tertinggi).
2. `DESIGN_HANDOFF.md`: keputusan desain, rute, komponen, keamanan, anggaran performa, dan fase kerja.
3. `design/lovable/` dan `design/screenshots/`: referensi visual. Bukan kode yang disalin mentah (lihat bagian 11 di `DESIGN_HANDOFF.md`).

## Struktur proyek

- `web_app/`: React 19 + Vite + TypeScript + Tailwind v4 (target pekerjaan).
- `backend_api/`: Go. Sumber kebenaran data dan aturan bisnis.
- `mobile_app/`: React Native CLI. **Jangan diubah.**

## Aturan

- Semua teks antarmuka, komunikasi, dan dokumentasi berbahasa Indonesia. Format uang `Rp28.000`.
- **Jangan mengarang** data bisnis: harga, stok, ongkir, metode bayar, alamat toko, jam buka, promo, testimoni, logo, foto.
- Kerjakan **satu fase per permintaan**. Tulis rencana singkat dulu. Jika menemui hal yang belum diputuskan (`DESIGN_HANDOFF.md` bagian 12), berhenti dan tanyakan.
- Keamanan mengikuti `DESIGN_HANDOFF.md` bagian 10. Otorisasi ada di backend, bukan di guard rute React.
- **Jangan mengubah `backend_api/` atau `mobile_app/`** tanpa persetujuan eksplisit. Usulkan perubahan, jelaskan dampaknya.
- Patuhi anggaran performa (bagian 8.1) dan aturan animasi (bagian 8.2). Jangan menambah dependensi tanpa persetujuan.
- Sebelum menyatakan selesai: jalankan lint, typecheck, dan build; periksa tampilan di lebar 360px dan 1280px tanpa horizontal overflow.
- **Jangan menjalankan perintah git yang mengubah repo atau terhubung ke remote**: commit, push, pull, fetch, checkout, branch, merge, rebase, reset, stash, dan sejenisnya. Pengguna mengelola git secara manual. Perintah baca-saja seperti `git status` dan `git diff` boleh.
- Setelah fase selesai, laporkan ringkasan perubahan dan daftar berkas yang diubah agar pengguna dapat meninjau dan melakukan commit sendiri.

## Skill

Prioritas: `PRODUCT.md` > `DESIGN_HANDOFF.md` > skill. Jika saran sebuah skill bertentangan dengan dokumen, **ikuti dokumen**.

- **Modern Web Guidance**: dipakai untuk fitur web, performa, dan aksesibilitas. Target Baseline proyek ini: Baseline Widely available.
- **Impeccable**: hanya untuk menilai dan merapikan (`audit`, `critique`, `polish`, `normalize`, `document`). Jangan memakai `craft`, `shape`, `bolder`, `animate`, atau `colorize`, karena keputusan desain sudah tetap di `DESIGN_HANDOFF.md`.
- **CodeGraph**: boleh dipakai untuk menjelajah kode (hanya membaca).
- **Anti-Slop**: sebagai filter teks dan komentar kode. Teks antarmuka tetap bahasa Indonesia sesuai `PRODUCT.md`.
- **Taste**: tidak dipakai di proyek ini.
