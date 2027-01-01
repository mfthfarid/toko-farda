## Keputusan pemilik toko (menggantikan isi rencana bila bertentangan)

1. Format nomor kanonik 08xxxxxxxxxx (terima +62, 62, 08, spasi, titik, tanda hubung; tolak awalan 8 tanpa 0).
2. Kata sandi baru: minimal 8 karakter dan maksimal 72 byte (batas bcrypt) pada register, reset, dan ganti sandi. Login tidak memeriksa panjang.
3. Register dengan nomor atau email yang sudah ada: 409 dengan pesan jelas, dilindungi rate limit.
4. Pembeda klien: header X-Client-Type dengan nilai persis "web" memicu mode cookie; tanpa header tetap Bearer seperti sekarang.
5. Cookie sesi web 7 hari (COOKIE_MAX_AGE_SECONDS); Bearer mobile tetap 24 jam.
6. Logout: hapus cookie saja (tanpa denylist jti). Backlog: cabut sesi saat sandi diganti.
7. Proxy produksi dan dev (Nginx dan Vite) meneruskan /api/ dan /auth/; web memanggil /auth/..., bukan /api/auth/....
8. Reset sandi akun tanpa email: lewat toko. Mekanisme awal: CLI cmd/reset-password (--phone) yang dijalankan pemilik toko dan mencetak sandi sementara. Endpoint admin dan layar mobile menyusul di tahap M.
9. Env: COOKIE_SECURE, COOKIE_MAX_AGE_SECONDS, CORS_ALLOWED_ORIGINS, TRUSTED_PROXIES, TRUSTED_PLATFORM (opsional, mis. cloudflare), dengan nilai bawaan aman.
10. Batas percobaan OTP: OTP dinonaktifkan setelah 5 kali salah.
11. Permintaan berubah-data yang memakai cookie juga memeriksa header Origin (harus cocok dengan host yang diizinkan), selain CSRF double-submit.
12. Rate limit katalog publik: 300 permintaan per menit per IP (bukan 60), karena banyak pembeli berbagi satu IP. Batas autentikasi tetap seperti rencana. Saat peta penuh, buang entri tertua; jangan menolak semua permintaan.
13. Penentuan IP klien: dukung TRUSTED_PLATFORM (Cloudflare) dan TRUSTED_PROXIES; tulis tes untuk helper IP dan catat langkah verifikasi IP di deploy.
