## Keputusan pemilik toko (menggantikan isi rencana bila bertentangan)

1. Disetujui: path /api/public/\*, DTO publik, kunci JSON bahasa Indonesia, ID sebagai string,
   label satuan = nama satuan, Cache-Control (produk: public, max-age=10,
   stale-while-revalidate=30; kategori: public, max-age=60, stale-while-revalidate=120),
   migrasi 000020 (description TEXT NULL), field Description dengan json:"-".
2. urut=terlaris: ukur dengan jumlah transaksi berbeda yang memuat produk dalam 30 hari
   terakhir (COUNT(DISTINCT transaction_id)), bukan SUM(quantity_base), karena satuan dasar
   antar produk (kg, pcs, liter) tidak sebanding. Pengurut kedua id DESC. Periksa dengan
   EXPLAIN; bila perlu usulkan migrasi indeks (mis. pada transactions.transaction_date)
   sebagai berkas terpisah untuk saya setujui.
3. q mencocokkan awalan kata pada nama produk (nama diawali q, atau ada kata berawalan q), huruf besar dan kecil tidak dibedakan. Bila q terisi dan urut tidak dikirim, urutan default adalah relevansi (nama yang diawali q lebih dulu).
4. Stok per satuan dihitung dengan decimal (shopspring/decimal yang sudah ada), bukan
   float64. floor juga berlaku untuk satuan dasar (stok pecahan dibulatkan ke bawah).
5. Produk tanpa kategori tetap tampil dengan kategoriId dan kategoriNama bernilai null
   (web menanganinya di Fase 3d).
6. Periksa bagaimana web (web_app/src) menentukan "stok menipis". Jika web memakai ambang
   tetap sendiri, tambahkan field boolean "menipis" pada satuan dengan ambang awal 5 sebagai
   satu konstanta di server, dan laporkan. Jangan mengubah web.
7. Pengisian deskripsi lewat aplikasi mobile bukan bagian B2 (sementara diisi lewat SQL).
