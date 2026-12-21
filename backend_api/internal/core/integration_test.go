package core

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	_ "github.com/go-sql-driver/mysql"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/config"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/category"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/publiccatalog"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/supplier"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/unit"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"
	"github.com/shopspring/decimal"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

func openTestMySQL(t *testing.T) (*gorm.DB, *sql.DB, string) {
	t.Helper()

	host := strings.TrimSpace(os.Getenv("TEST_DB_HOST"))
	port := strings.TrimSpace(os.Getenv("TEST_DB_PORT"))
	dbUser := strings.TrimSpace(os.Getenv("TEST_DB_USER"))
	dbPass := os.Getenv("TEST_DB_PASS")
	dbName := strings.TrimSpace(os.Getenv("TEST_DB_NAME"))

	if host == "" || dbUser == "" || dbName == "" {
		t.Skip("TEST_DB_HOST, TEST_DB_USER, atau TEST_DB_NAME belum diatur; lewati tes integrasi database")
	}

	// Pengaman: hanya izinkan host lokal dan nama database berakhiran _test.
	switch strings.ToLower(host) {
	case "localhost", "127.0.0.1", "::1":
	default:
		t.Fatalf("ditolak: TEST_DB_HOST (%q) bukan host lokal", host)
	}
	if !strings.HasSuffix(dbName, "_test") {
		t.Fatalf("ditolak: TEST_DB_NAME (%q) harus berakhiran _test", dbName)
	}
	if port == "" {
		port = "3306"
	}

	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local&multiStatements=true",
		dbUser, dbPass, host, port, dbName)

	sqlDB, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatalf("gagal membuka koneksi MySQL tes: %v", err)
	}
	if err := sqlDB.Ping(); err != nil {
		_ = sqlDB.Close()
		t.Fatalf("gagal ping MySQL tes: %v", err)
	}

	gormDB, err := gorm.Open(mysql.New(mysql.Config{Conn: sqlDB}), &gorm.Config{})
	if err != nil {
		_ = sqlDB.Close()
		t.Fatalf("gagal inisialisasi GORM tes: %v", err)
	}

	t.Cleanup(func() {
		_ = sqlDB.Close()
	})

	return gormDB, sqlDB, dbName
}

func resetAndRunMigrations(t *testing.T, sqlDB *sql.DB) {
	t.Helper()

	if _, err := sqlDB.Exec("SET FOREIGN_KEY_CHECKS = 0"); err != nil {
		t.Fatalf("gagal menonaktifkan foreign key checks: %v", err)
	}
	rows, err := sqlDB.Query("SHOW TABLES")
	if err != nil {
		t.Fatalf("gagal membaca daftar tabel tes: %v", err)
	}
	var tables []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			_ = rows.Close()
			t.Fatalf("gagal memindai nama tabel: %v", err)
		}
		tables = append(tables, name)
	}
	_ = rows.Close()

	for _, tbl := range tables {
		if _, err := sqlDB.Exec("DROP TABLE IF EXISTS `" + strings.ReplaceAll(tbl, "`", "``") + "`"); err != nil {
			t.Fatalf("gagal menghapus tabel %s: %v", tbl, err)
		}
	}
	if _, err := sqlDB.Exec("SET FOREIGN_KEY_CHECKS = 1"); err != nil {
		t.Fatalf("gagal mengaktifkan foreign key checks: %v", err)
	}

	files, err := filepath.Glob(filepath.Join("..", "..", "migrations", "*.up.sql"))
	if err != nil {
		t.Fatalf("gagal mencari berkas migrasi: %v", err)
	}
	sort.Strings(files)
	if len(files) < 20 {
		t.Fatalf("jumlah berkas migrasi .up.sql = %d, minimal 20", len(files))
	}

	for _, file := range files {
		content, err := os.ReadFile(file)
		if err != nil {
			t.Fatalf("gagal membaca %s: %v", file, err)
		}
		if strings.TrimSpace(string(content)) == "" {
			continue
		}
		if _, err := sqlDB.Exec(string(content)); err != nil {
			t.Fatalf("gagal menjalankan migrasi %s: %v", filepath.Base(file), err)
		}
	}
}

func TestSchemaMatchesMigrations(t *testing.T) {
	gormDB, sqlDB, _ := openTestMySQL(t)
	resetAndRunMigrations(t, sqlDB)

	checks := []struct {
		name    string
		model   any
		columns []string
	}{
		{
			name:    "User",
			model:   &user.User{},
			columns: []string{"id", "name", "email", "password", "role"},
		},
		{
			name:    "Product",
			model:   &product.Product{},
			columns: []string{"id", "name", "description", "photo_url", "stock", "id_kategori", "deleted_at"},
		},
		{
			name:    "Supplier",
			model:   &supplier.Supplier{},
			columns: []string{"id", "name", "phone", "address", "lead_time_days"},
		},
	}

	m := gormDB.Migrator()
	for _, tc := range checks {
		for _, col := range tc.columns {
			if !m.HasColumn(tc.model, col) {
				t.Errorf("model %s mengharapkan kolom %q dari migrasi SQL, tetapi tidak ditemukan", tc.name, col)
			}
		}
	}
}

func TestRoleAuthorizationIntegration(t *testing.T) {
	gin.SetMode(gin.TestMode)
	gormDB, sqlDB, _ := openTestMySQL(t)
	resetAndRunMigrations(t, sqlDB)

	prevDB := config.DB
	config.DB = gormDB
	t.Cleanup(func() {
		config.DB = prevDB
	})

	const testSecret = "secret-tes-integrasi"
	t.Setenv("JWT_SECRET", testSecret)

	adminUser := user.User{
		Name:     "Admin Tes",
		Email:    "admin.tes@example.com",
		Password: "hashed-password",
		Role:     user.RoleAdmin,
	}
	customerUser := user.User{
		Name:     "Pelanggan Tes",
		Email:    "pelanggan.tes@example.com",
		Password: "hashed-password",
		Role:     user.RolePelanggan,
	}
	if err := gormDB.Create(&adminUser).Error; err != nil {
		t.Fatalf("gagal membuat admin tes: %v", err)
	}
	if err := gormDB.Create(&customerUser).Error; err != nil {
		t.Fatalf("gagal membuat pelanggan tes: %v", err)
	}

	r := SetupRouter()
	adminToken := signTestToken(t, testSecret, adminUser.ID)
	customerToken := signTestToken(t, testSecret, customerUser.ID)
	missingToken := signTestToken(t, testSecret, 999999)

	t.Run("pelanggan ke rute admin ditolak 403", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/transactions", nil)
		req.Header.Set("Authorization", "Bearer "+customerToken)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusForbidden)
		}
	})

	t.Run("admin ke rute admin diizinkan", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/transactions", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code == http.StatusUnauthorized || w.Code == http.StatusForbidden {
			t.Fatalf("admin seharusnya tidak ditolak, dapat status %d", w.Code)
		}
	})

	t.Run("pelanggan ke /api/users/me 200 dan tanpa field role", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/users/me", nil)
		req.Header.Set("Authorization", "Bearer "+customerToken)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusOK)
		}
		var body map[string]any
		if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
			t.Fatalf("gagal parse JSON /api/users/me: %v", err)
		}
		if _, hasRole := body["role"]; hasRole {
			t.Fatalf("respons /api/users/me tidak boleh mengandung field role")
		}
	})

	t.Run("pengguna tidak ditemukan di database mengembalikan 401", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/transactions", nil)
		req.Header.Set("Authorization", "Bearer "+missingToken)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusUnauthorized)
		}
	})
}

func TestPublicCatalogIntegration(t *testing.T) {
	gin.SetMode(gin.TestMode)
	gormDB, sqlDB, _ := openTestMySQL(t)
	resetAndRunMigrations(t, sqlDB)

	prevDB := config.DB
	config.DB = gormDB
	t.Cleanup(func() {
		config.DB = prevDB
	})

	cat := category.Category{Name: "Sembako"}
	if err := gormDB.Create(&cat).Error; err != nil {
		t.Fatalf("gagal membuat kategori tes: %v", err)
	}
	uPcs := unit.Unit{Name: "pcs"}
	uDus := unit.Unit{Name: "dus"}
	if err := gormDB.Create(&uPcs).Error; err != nil {
		t.Fatalf("gagal membuat satuan pcs: %v", err)
	}
	if err := gormDB.Create(&uDus).Error; err != nil {
		t.Fatalf("gagal membuat satuan dus: %v", err)
	}

	strPtr := func(s string) *string { return &s }
	uintPtr := func(v uint) *uint { return &v }

	p1 := product.Product{
		Name:        "Beras Super",
		Description: strPtr("mengandung kata tersembunyi"),
		Stock:       decimal.RequireFromString("10.9"),
		IDKategori:  &cat.ID,
	}
	p2 := product.Product{
		Name:        "Garam Halus",
		Description: strPtr("garam dapur"),
		Stock:       decimal.RequireFromString("3"),
		IDKategori:  nil,
	}
	p3 := product.Product{
		Name:  "Produk Tanpa Satuan Aktif",
		Stock: decimal.RequireFromString("5"),
	}
	for _, p := range []*product.Product{&p1, &p2, &p3} {
		if err := gormDB.Create(p).Error; err != nil {
			t.Fatalf("gagal membuat produk %s: %v", p.Name, err)
		}
	}

	units := []product.ProductUnit{
		{ProductID: p1.ID, UnitID: uPcs.ID, Barcode: strPtr("BC-1"), ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(15000), IsBaseUnit: true, IsActive: true},
		{ProductID: p1.ID, UnitID: uDus.ID, Barcode: strPtr("BC-2"), ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(70000), IsBaseUnit: false, IsActive: true},
		{ProductID: p2.ID, UnitID: uPcs.ID, Barcode: strPtr("BC-3"), ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(5000), IsBaseUnit: true, IsActive: true},
		{ProductID: p3.ID, UnitID: uPcs.ID, Barcode: strPtr("BC-4"), ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(9000), IsBaseUnit: true, IsActive: false},
	}
	if err := gormDB.Create(&units).Error; err != nil {
		t.Fatalf("gagal membuat satuan produk tes: %v", err)
	}

	// Buat 2 transaksi berbeda dalam 30 hari untuk p2 (qty kecil), dan 1 transaksi qty besar untuk p1.
	// Dengan COUNT(DISTINCT transaction_id), p2 harus lebih laris daripada p1.
	now := time.Now()
	old := now.AddDate(0, 0, -45)
	if _, err := sqlDB.Exec(
		`INSERT INTO transactions (transaction_code, transaction_date, total_quantity, total_amount, final_amount) VALUES
		 ('TX-1', ?, 10, 150000, 150000),
		 ('TX-2', ?, 1, 5000, 5000),
		 ('TX-3', ?, 1, 5000, 5000),
		 ('TX-OLD', ?, 5, 75000, 75000)`,
		now, now, now, old,
	); err != nil {
		t.Fatalf("gagal memasukkan transaksi tes: %v", err)
	}
	var tx1, tx2, tx3, txOld uint
	_ = sqlDB.QueryRow("SELECT id FROM transactions WHERE transaction_code='TX-1'").Scan(&tx1)
	_ = sqlDB.QueryRow("SELECT id FROM transactions WHERE transaction_code='TX-2'").Scan(&tx2)
	_ = sqlDB.QueryRow("SELECT id FROM transactions WHERE transaction_code='TX-3'").Scan(&tx3)
	_ = sqlDB.QueryRow("SELECT id FROM transactions WHERE transaction_code='TX-OLD'").Scan(&txOld)

	if _, err := sqlDB.Exec(
		`INSERT INTO transaction_items (transaction_id, product_id, product_unit_id, quantity, quantity_base, price_at_sale, cost_price, subtotal) VALUES
		 (?, ?, ?, 10, 10, 15000, 10000, 150000),
		 (?, ?, ?, 1, 1, 5000, 3000, 5000),
		 (?, ?, ?, 1, 1, 5000, 3000, 5000),
		 (?, ?, ?, 5, 5, 15000, 10000, 75000)`,
		tx1, p1.ID, units[0].ID,
		tx2, p2.ID, units[2].ID,
		tx3, p2.ID, units[2].ID,
		txOld, p1.ID, units[0].ID,
	); err != nil {
		t.Fatalf("gagal memasukkan item transaksi tes: %v", err)
	}

	r := SetupRouter()

	t.Run("categories publik mengembalikan jumlahProduk dan Cache-Control", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/categories", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		if got := w.Header().Get("Cache-Control"); got != publiccatalog.CacheControlCategories {
			t.Errorf("Cache-Control = %q, ingin %q", got, publiccatalog.CacheControlCategories)
		}
		var cats []publiccatalog.CategoryDTO
		if err := json.Unmarshal(w.Body.Bytes(), &cats); err != nil {
			t.Fatalf("gagal parse JSON categories: %v", err)
		}
		if len(cats) != 1 || cats[0].JumlahProduk != 1 {
			t.Fatalf("cats = %+v, ingin 1 kategori dengan jumlahProduk=1", cats)
		}
	})

	t.Run("terlaris memakai COUNT(DISTINCT transaction_id) 30 hari terakhir", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/products?urut=terlaris", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		var resp publiccatalog.PaginatedProductsResponse
		if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
			t.Fatalf("gagal parse JSON products: %v", err)
		}
		if resp.Total != 2 || len(resp.Items) != 2 {
			t.Fatalf("total = %d len = %d, ingin 2 (produk tanpa satuan aktif harus dikecualikan)", resp.Total, len(resp.Items))
		}
		if resp.Items[0].Nama != "Garam Halus" || resp.Items[1].Nama != "Beras Super" {
			t.Errorf("urutan terlaris = [%s, %s], ingin [Garam Halus, Beras Super]", resp.Items[0].Nama, resp.Items[1].Nama)
		}
		if resp.Items[0].KategoriID != nil || resp.Items[0].KategoriNama != nil {
			t.Errorf("produk tanpa kategori harus memiliki kategoriId/kategoriNama nil")
		}
		if resp.Items[1].Satuan[0].Stok != 10 {
			t.Errorf("stok satuan dasar 10.9 harus dibulatkan ke bawah menjadi 10, dapat %d", resp.Items[1].Satuan[0].Stok)
		}
		if resp.Items[1].Satuan[1].Stok != 2 || !resp.Items[1].Satuan[1].Menipis {
			t.Errorf("stok dus harus 2 dengan menipis=true, dapat %+v", resp.Items[1].Satuan[1])
		}
	})

	t.Run("q hanya mencari pada nama produk, bukan deskripsi", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/products?q=tersembunyi", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		var resp publiccatalog.PaginatedProductsResponse
		if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
			t.Fatalf("gagal parse JSON: %v", err)
		}
		if resp.Total != 0 || len(resp.Items) != 0 {
			t.Fatalf("pencarian kata di deskripsi seharusnya 0 hasil, dapat %d", resp.Total)
		}
	})

	t.Run("detail produk tanpa satuan aktif mengembalikan 404", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/public/products/%d", p3.ID), nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusNotFound {
			t.Fatalf("status = %d, ingin 404", w.Code)
		}
	})

	t.Run("termurah dan termahal memakai harga satuan tampil dan deterministik", func(t *testing.T) {
		uPack := unit.Unit{Name: "pack"}
		if err := gormDB.Create(&uPack).Error; err != nil {
			t.Fatalf("gagal membuat satuan pack: %v", err)
		}

		// pHabisPertama: satuan id kecil (conv=5, harga=1000) habis karena stock=2;
		// satuan tampil harus satuan id berikutnya berstok > 0 (conv=1, harga=8000).
		pHabisPertama := product.Product{Name: "Satuan Awal Habis", Stock: decimal.RequireFromString("2")}
		// pSemuaHabisA dan pSemuaHabisB: semua satuan habis; fallback ke satuan layak jual id terkecil (harga=8000).
		// Urutan di antara keduanya dan pHabisPertama harus deterministik menurut id DESC.
		pSemuaHabisA := product.Product{Name: "Semua Habis A", Stock: decimal.Zero}
		pSemuaHabisB := product.Product{Name: "Semua Habis B", Stock: decimal.Zero}
		// pPalingMahal: satuan id kecil (harga=20000, berstok) dipakai walau ada satuan lain lebih murah (harga=1000).
		pPalingMahal := product.Product{Name: "Satuan Tampil Mahal", Stock: decimal.RequireFromString("5")}

		for _, p := range []*product.Product{&pHabisPertama, &pSemuaHabisA, &pSemuaHabisB, &pPalingMahal} {
			if err := gormDB.Create(p).Error; err != nil {
				t.Fatalf("gagal membuat produk %s: %v", p.Name, err)
			}
		}

		extraUnits := []product.ProductUnit{
			// pHabisPertama
			{ProductID: pHabisPertama.ID, UnitID: uDus.ID, ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(1000), IsActive: true},
			{ProductID: pHabisPertama.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(8000), IsBaseUnit: true, IsActive: true},
			// pSemuaHabisA
			{ProductID: pSemuaHabisA.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(8000), IsBaseUnit: true, IsActive: true},
			{ProductID: pSemuaHabisA.ID, UnitID: uPack.ID, ConversionToBase: decimal.RequireFromString("2"), SellPrice: uintPtr(12000), IsActive: true},
			// pSemuaHabisB
			{ProductID: pSemuaHabisB.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(8000), IsBaseUnit: true, IsActive: true},
			// pPalingMahal
			{ProductID: pPalingMahal.ID, UnitID: uDus.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(20000), IsBaseUnit: true, IsActive: true},
			{ProductID: pPalingMahal.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(1000), IsActive: true},
		}
		if err := gormDB.Create(&extraUnits).Error; err != nil {
			t.Fatalf("gagal membuat satuan tambahan: %v", err)
		}

		// Termurah: p2 (5000), seri 8000 dengan id DESC (pSemuaHabisB, pSemuaHabisA, pHabisPertama), p1 (15000), pPalingMahal (20000).
		req := httptest.NewRequest(http.MethodGet, "/api/public/products?urut=termurah", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("termurah status = %d, ingin 200", w.Code)
		}
		var asc publiccatalog.PaginatedProductsResponse
		if err := json.Unmarshal(w.Body.Bytes(), &asc); err != nil {
			t.Fatalf("gagal parse JSON termurah: %v", err)
		}
		wantAsc := []string{"Garam Halus", "Semua Habis B", "Semua Habis A", "Satuan Awal Habis", "Beras Super", "Satuan Tampil Mahal"}
		if len(asc.Items) != len(wantAsc) {
			t.Fatalf("len termurah = %d, ingin %d", len(asc.Items), len(wantAsc))
		}
		for i, want := range wantAsc {
			if asc.Items[i].Nama != want {
				t.Errorf("termurah[%d] = %q, ingin %q", i, asc.Items[i].Nama, want)
			}
		}

		// Termahal: pPalingMahal (20000), p1 (15000), seri 8000 dengan id DESC (pSemuaHabisB, pSemuaHabisA, pHabisPertama), p2 (5000).
		req = httptest.NewRequest(http.MethodGet, "/api/public/products?urut=termahal", nil)
		w = httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("termahal status = %d, ingin 200", w.Code)
		}
		var desc publiccatalog.PaginatedProductsResponse
		if err := json.Unmarshal(w.Body.Bytes(), &desc); err != nil {
			t.Fatalf("gagal parse JSON termahal: %v", err)
		}
		wantDesc := []string{"Satuan Tampil Mahal", "Beras Super", "Semua Habis B", "Semua Habis A", "Satuan Awal Habis", "Garam Halus"}
		if len(desc.Items) != len(wantDesc) {
			t.Fatalf("len termahal = %d, ingin %d", len(desc.Items), len(wantDesc))
		}
		for i, want := range wantDesc {
			if desc.Items[i].Nama != want {
				t.Errorf("termahal[%d] = %q, ingin %q", i, desc.Items[i].Nama, want)
			}
		}
	})
}
