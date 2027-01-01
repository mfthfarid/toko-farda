package core

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	_ "github.com/go-sql-driver/mysql"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/config"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/middleware"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/category"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/publiccatalog"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/supplier"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/unit"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"
	"github.com/shopspring/decimal"
	"golang.org/x/crypto/bcrypt"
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
			columns: []string{"id", "name", "email", "phone", "password", "role"},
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

	adminEmail := "admin.tes@example.com"
	customerEmail := "pelanggan.tes@example.com"
	adminID := mustInsertUserSQL(t, gormDB, "Admin Tes", &adminEmail, nil, "hashed-password", user.RoleAdmin)
	customerID := mustInsertUserSQL(t, gormDB, "Pelanggan Tes", &customerEmail, nil, "hashed-password", user.RolePelanggan)

	r := SetupRouter()
	adminToken := signTestToken(t, testSecret, adminID)
	customerToken := signTestToken(t, testSecret, customerID)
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

// fixtureDB mengaktifkan log SQL fixture bila TEST_DB_DEBUG=1.
func fixtureDB(db *gorm.DB) *gorm.DB {
	if os.Getenv("TEST_DB_DEBUG") == "1" {
		return db.Debug()
	}
	return db
}

func mustCreateCategory(t *testing.T, db *gorm.DB, name string) category.Category {
	t.Helper()
	c := category.Category{Name: name}
	if err := fixtureDB(db).Create(&c).Error; err != nil {
		t.Fatalf("gagal membuat kategori tes %q: %v", name, err)
	}
	return c
}

func mustCreateUnit(t *testing.T, db *gorm.DB, name string) unit.Unit {
	t.Helper()
	u := unit.Unit{Name: name}
	if err := fixtureDB(db).Create(&u).Error; err != nil {
		t.Fatalf("gagal membuat satuan tes %q: %v", name, err)
	}
	return u
}

func mustCreateProduct(t *testing.T, db *gorm.DB, p *product.Product) {
	t.Helper()
	if err := fixtureDB(db).Create(p).Error; err != nil {
		t.Fatalf("gagal membuat produk tes id=%d nama=%q: %v", p.ID, p.Name, err)
	}
}

// mustCreateProductUnit menulis fixture dengan SQL mentah pada handle transaksi
// yang sama. GORM Create mengganti bool false dengan default kolom bila tag-nya
// gorm:"default:true" (ProductUnit.IsActive), bahkan saat Select eksplisit,
// sehingga fixture nonaktif tersimpan aktif. Setelah INSERT, ID diambil dan
// is_active diverifikasi lewat SELECT pada handle yang sama.
func mustCreateProductUnit(t *testing.T, db *gorm.DB, u *product.ProductUnit) {
	t.Helper()
	queryDB := fixtureDB(db)

	var barcode any
	if u.Barcode != nil {
		barcode = *u.Barcode
	}
	var sellPrice any
	if u.SellPrice != nil {
		sellPrice = *u.SellPrice
	}
	isBaseUnit := 0
	if u.IsBaseUnit {
		isBaseUnit = 1
	}
	isActive := 0
	if u.IsActive {
		isActive = 1
	}

	res := queryDB.Exec(
		`INSERT INTO product_units (product_id, unit_id, barcode, conversion_to_base, sell_price, is_base_unit, is_active)
		 VALUES (?, ?, ?, ?, ?, ?, ?)`,
		u.ProductID, u.UnitID, barcode, u.ConversionToBase, sellPrice, isBaseUnit, isActive,
	)
	if res.Error != nil {
		t.Fatalf("gagal membuat satuan produk (product_id=%d, unit_id=%d, is_active=%v): %v", u.ProductID, u.UnitID, u.IsActive, res.Error)
	}
	if res.RowsAffected != 1 {
		t.Fatalf("fixture satuan produk (product_id=%d, unit_id=%d) menulis %d baris, diharapkan 1", u.ProductID, u.UnitID, res.RowsAffected)
	}

	if err := queryDB.Raw(
		"SELECT id FROM product_units WHERE product_id = ? AND unit_id = ?",
		u.ProductID, u.UnitID,
	).Scan(&u.ID).Error; err != nil {
		t.Fatalf("gagal membaca id fixture satuan produk (product_id=%d, unit_id=%d): %v", u.ProductID, u.UnitID, err)
	}
	if u.ID == 0 {
		t.Fatalf("fixture satuan produk (product_id=%d, unit_id=%d) tidak ditemukan setelah INSERT", u.ProductID, u.UnitID)
	}

	var storedIsActive bool
	if err := queryDB.Raw("SELECT is_active FROM product_units WHERE id = ?", u.ID).Scan(&storedIsActive).Error; err != nil {
		t.Fatalf("gagal memeriksa fixture satuan id=%d (product_id=%d, unit_id=%d): %v", u.ID, u.ProductID, u.UnitID, err)
	}
	if storedIsActive != u.IsActive {
		t.Fatalf("fixture satuan id=%d (product_id=%d, unit_id=%d) tersimpan is_active=%v, diharapkan %v", u.ID, u.ProductID, u.UnitID, storedIsActive, u.IsActive)
	}
}

func withIsolatedCatalogSubtest(t *testing.T, gormDB *gorm.DB, fn func(t *testing.T, db *gorm.DB)) {
	t.Helper()
	tx := gormDB.Begin()
	if tx.Error != nil {
		t.Fatalf("gagal memulai transaksi fixture tes: %v", tx.Error)
	}
	prevDB := config.DB
	config.DB = tx
	defer func() {
		config.DB = prevDB
		if err := tx.Rollback().Error; err != nil {
			t.Errorf("gagal membersihkan fixture tes (rollback): %v", err)
		}
	}()
	fn(t, tx)
}

type expectedProduct struct {
	ID   uint
	Name string
}

func formatProductDTOs(items []publiccatalog.ProductDTO) string {
	parts := make([]string, len(items))
	for i, it := range items {
		parts[i] = fmt.Sprintf("id=%s nama=%q", it.ID, it.Nama)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func formatExpectedProducts(want []expectedProduct) string {
	parts := make([]string, len(want))
	for i, w := range want {
		parts[i] = fmt.Sprintf("id=%d nama=%q", w.ID, w.Name)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func assertProductList(t *testing.T, label string, got []publiccatalog.ProductDTO, want []expectedProduct) {
	t.Helper()
	if len(got) != len(want) {
		t.Fatalf("%s: produk dikembalikan = %s, diharapkan = %s", label, formatProductDTOs(got), formatExpectedProducts(want))
	}
	for i := range want {
		wantID := strconv.FormatUint(uint64(want[i].ID), 10)
		if got[i].ID != wantID || got[i].Nama != want[i].Name {
			t.Errorf("%s[%d]: dikembalikan id=%s nama=%q, diharapkan id=%d nama=%q (semua dikembalikan = %s, semua diharapkan = %s)",
				label, i, got[i].ID, got[i].Nama, want[i].ID, want[i].Name, formatProductDTOs(got), formatExpectedProducts(want))
		}
	}
}

func findCategoryByID(cats []publiccatalog.CategoryDTO, id uint) (publiccatalog.CategoryDTO, bool) {
	idStr := strconv.FormatUint(uint64(id), 10)
	for _, c := range cats {
		if c.ID == idStr {
			return c, true
		}
	}
	return publiccatalog.CategoryDTO{}, false
}

func fetchPublicCategories(t *testing.T, r http.Handler) []publiccatalog.CategoryDTO {
	t.Helper()
	req := httptest.NewRequest(http.MethodGet, "/api/public/categories", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("GET /api/public/categories status = %d, ingin 200", w.Code)
	}
	var cats []publiccatalog.CategoryDTO
	if err := json.Unmarshal(w.Body.Bytes(), &cats); err != nil {
		t.Fatalf("gagal parse JSON categories: %v; body=%s", err, w.Body.String())
	}
	return cats
}

func fetchPublicProducts(t *testing.T, r http.Handler, path string) publiccatalog.PaginatedProductsResponse {
	t.Helper()
	req := httptest.NewRequest(http.MethodGet, path, nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("GET %s status = %d, ingin 200", path, w.Code)
	}
	var resp publiccatalog.PaginatedProductsResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("gagal parse JSON %s: %v; body=%s", path, err, w.Body.String())
	}
	return resp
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

	strPtr := func(s string) *string { return &s }
	uintPtr := func(v uint) *uint { return &v }

	t.Run("categories publik mengembalikan jumlahProduk dan Cache-Control", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			cat := mustCreateCategory(t, db, "Sembako")
			uPcs := mustCreateUnit(t, db, "pcs")
			p1 := product.Product{Name: "Beras Super", Stock: decimal.RequireFromString("10"), IDKategori: &cat.ID}
			mustCreateProduct(t, db, &p1)
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: p1.ID, UnitID: uPcs.ID, Barcode: strPtr("CAT-1"),
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(15000), IsBaseUnit: true, IsActive: true,
			})

			r := SetupRouter()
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
			catGot, ok := findCategoryByID(cats, cat.ID)
			if len(cats) != 1 || !ok || catGot.JumlahProduk != 1 {
				t.Fatalf("categories = %+v, diharapkan hanya kategori id=%d nama=%q dengan jumlahProduk=1 (produk id=%d nama=%q)",
					cats, cat.ID, cat.Name, p1.ID, p1.Name)
			}
		})
	})

	t.Run("terlaris memakai COUNT(DISTINCT transaction_id) 30 hari terakhir", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			cat := mustCreateCategory(t, db, "Sembako")
			uPcs := mustCreateUnit(t, db, "pcs")
			uDus := mustCreateUnit(t, db, "dus")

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
			}
			p3 := product.Product{
				Name:  "Produk Tanpa Satuan Aktif",
				Stock: decimal.RequireFromString("5"),
			}
			for _, p := range []*product.Product{&p1, &p2, &p3} {
				mustCreateProduct(t, db, p)
			}

			u1 := product.ProductUnit{
				ProductID: p1.ID, UnitID: uPcs.ID, Barcode: strPtr("BC-1"),
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(15000), IsBaseUnit: true, IsActive: true,
			}
			u1Dus := product.ProductUnit{
				ProductID: p1.ID, UnitID: uDus.ID, Barcode: strPtr("BC-2"),
				ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(70000), IsBaseUnit: false, IsActive: true,
			}
			u2 := product.ProductUnit{
				ProductID: p2.ID, UnitID: uPcs.ID, Barcode: strPtr("BC-3"),
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(5000), IsBaseUnit: true, IsActive: true,
			}
			u3 := product.ProductUnit{
				ProductID: p3.ID, UnitID: uPcs.ID, Barcode: strPtr("BC-4"),
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(9000), IsBaseUnit: true, IsActive: false,
			}
			for _, u := range []*product.ProductUnit{&u1, &u1Dus, &u2, &u3} {
				mustCreateProductUnit(t, db, u)
			}

			// Fixture nonaktif harus benar-benar tersimpan is_active=0.
			var inactiveCount int64
			if err := db.Raw("SELECT COUNT(*) FROM product_units WHERE id = ? AND is_active = 0", u3.ID).Scan(&inactiveCount).Error; err != nil {
				t.Fatalf("gagal memeriksa fixture satuan nonaktif id=%d produk id=%d nama=%q: %v", u3.ID, p3.ID, p3.Name, err)
			}
			if inactiveCount != 1 {
				t.Fatalf("fixture satuan id=%d produk id=%d nama=%q tidak tersimpan dengan is_active=0", u3.ID, p3.ID, p3.Name)
			}

			// 2 transaksi berbeda dalam 30 hari untuk p2 (qty kecil), dan 1 transaksi qty besar untuk p1.
			// Dengan COUNT(DISTINCT transaction_id), p2 harus lebih laris daripada p1.
			now := time.Now()
			old := now.AddDate(0, 0, -45)
			if err := db.Exec(
				`INSERT INTO transactions (transaction_code, transaction_date, total_quantity, total_amount, final_amount) VALUES
				 ('TX-1', ?, 10, 150000, 150000),
				 ('TX-2', ?, 1, 5000, 5000),
				 ('TX-3', ?, 1, 5000, 5000),
				 ('TX-OLD', ?, 5, 75000, 75000)`,
				now, now, now, old,
			).Error; err != nil {
				t.Fatalf("gagal memasukkan transaksi tes: %v", err)
			}
			var tx1, tx2, tx3, txOld uint
			for code, dest := range map[string]*uint{"TX-1": &tx1, "TX-2": &tx2, "TX-3": &tx3, "TX-OLD": &txOld} {
				if err := db.Raw("SELECT id FROM transactions WHERE transaction_code = ?", code).Scan(dest).Error; err != nil {
					t.Fatalf("gagal membaca transaksi tes %s: %v", code, err)
				}
			}

			if err := db.Exec(
				`INSERT INTO transaction_items (transaction_id, product_id, product_unit_id, quantity, quantity_base, price_at_sale, cost_price, subtotal) VALUES
				 (?, ?, ?, 10, 10, 15000, 10000, 150000),
				 (?, ?, ?, 1, 1, 5000, 3000, 5000),
				 (?, ?, ?, 1, 1, 5000, 3000, 5000),
				 (?, ?, ?, 5, 5, 15000, 10000, 75000)`,
				tx1, p1.ID, u1.ID,
				tx2, p2.ID, u2.ID,
				tx3, p2.ID, u2.ID,
				txOld, p1.ID, u1.ID,
			).Error; err != nil {
				t.Fatalf("gagal memasukkan item transaksi tes: %v", err)
			}

			r := SetupRouter()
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
			want := []expectedProduct{{ID: p2.ID, Name: p2.Name}, {ID: p1.ID, Name: p1.Name}}
			if resp.Total != int64(len(want)) {
				t.Fatalf("total terlaris = %d, diharapkan %d; produk dikembalikan = %s, diharapkan = %s (produk tersembunyi id=%d nama=%q harus dikecualikan)",
					resp.Total, len(want), formatProductDTOs(resp.Items), formatExpectedProducts(want), p3.ID, p3.Name)
			}
			assertProductList(t, "urut=terlaris", resp.Items, want)

			if resp.Items[0].KategoriID != nil || resp.Items[0].KategoriNama != nil {
				t.Errorf("produk id=%s nama=%q tanpa kategori harus memiliki kategoriId/kategoriNama nil", resp.Items[0].ID, resp.Items[0].Nama)
			}
			if resp.Items[1].Satuan[0].Stok != 10 {
				t.Errorf("produk id=%s nama=%q: stok satuan dasar 10.9 harus dibulatkan ke bawah menjadi 10, dapat %d",
					resp.Items[1].ID, resp.Items[1].Nama, resp.Items[1].Satuan[0].Stok)
			}
			if resp.Items[1].Satuan[1].Stok != 2 || !resp.Items[1].Satuan[1].Menipis {
				t.Errorf("produk id=%s nama=%q: stok dus harus 2 dengan menipis=true, dapat %+v",
					resp.Items[1].ID, resp.Items[1].Nama, resp.Items[1].Satuan[1])
			}
		})
	})

	t.Run("q hanya mencari pada nama produk, bukan deskripsi", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			uPcs := mustCreateUnit(t, db, "pcs")
			p := product.Product{
				Name:        "Beras Super",
				Description: strPtr("mengandung kata tersembunyi"),
				Stock:       decimal.RequireFromString("10"),
			}
			mustCreateProduct(t, db, &p)
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: p.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(15000), IsBaseUnit: true, IsActive: true,
			})

			r := SetupRouter()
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
				t.Fatalf("pencarian kata di deskripsi produk id=%d nama=%q seharusnya 0 hasil; total = %d, produk dikembalikan = %s, diharapkan []",
					p.ID, p.Name, resp.Total, formatProductDTOs(resp.Items))
			}
		})
	})

	t.Run("detail produk tanpa satuan aktif mengembalikan 404", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			uPcs := mustCreateUnit(t, db, "pcs")
			p3 := product.Product{Name: "Produk Tanpa Satuan Aktif", Stock: decimal.RequireFromString("5")}
			mustCreateProduct(t, db, &p3)
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: p3.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(9000), IsBaseUnit: true, IsActive: false,
			})

			r := SetupRouter()
			req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/public/products/%d", p3.ID), nil)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			if w.Code != http.StatusNotFound {
				t.Fatalf("status = %d, ingin 404 untuk produk tersembunyi id=%d nama=%q", w.Code, p3.ID, p3.Name)
			}
		})
	})

	t.Run("termurah dan termahal memakai harga satuan tampil dan deterministik", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			uPcs := mustCreateUnit(t, db, "pcs")
			uDus := mustCreateUnit(t, db, "dus")
			uPack := mustCreateUnit(t, db, "pack")

			// pMurah: pembanding termurah (5000).
			pMurah := product.Product{Name: "Garam Halus", Stock: decimal.RequireFromString("3")}
			// pMahal: harga tampil 15000, punya satuan lebih mahal yang tidak habis.
			pMahal := product.Product{Name: "Beras Super", Stock: decimal.RequireFromString("10.9")}
			// pHabisPertama: satuan id kecil (conv=5, harga=1000) habis karena stock=2;
			// satuan tampil harus satuan id berikutnya berstok > 0 (conv=1, harga=8000).
			pHabisPertama := product.Product{Name: "Satuan Awal Habis", Stock: decimal.RequireFromString("2")}
			// pSemuaHabisA dan pSemuaHabisB: semua satuan habis; fallback ke satuan layak jual id terkecil (harga=8000).
			// Urutan di antara keduanya dan pHabisPertama harus deterministik menurut id DESC.
			pSemuaHabisA := product.Product{Name: "Semua Habis A", Stock: decimal.Zero}
			pSemuaHabisB := product.Product{Name: "Semua Habis B", Stock: decimal.Zero}
			// pPalingMahal: satuan id kecil (harga=20000, berstok) dipakai walau ada satuan lain lebih murah (harga=1000).
			pPalingMahal := product.Product{Name: "Satuan Tampil Mahal", Stock: decimal.RequireFromString("5")}
			// pTersembunyi: hanya punya satuan nonaktif berharga 1, harus tetap dikecualikan.
			pTersembunyi := product.Product{Name: "Produk Tersembunyi", Stock: decimal.RequireFromString("100")}

			for _, p := range []*product.Product{&pMurah, &pMahal, &pHabisPertama, &pSemuaHabisA, &pSemuaHabisB, &pPalingMahal, &pTersembunyi} {
				mustCreateProduct(t, db, p)
			}

			extraUnits := []product.ProductUnit{
				// pMurah
				{ProductID: pMurah.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(5000), IsBaseUnit: true, IsActive: true},
				// pMahal
				{ProductID: pMahal.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(15000), IsBaseUnit: true, IsActive: true},
				{ProductID: pMahal.ID, UnitID: uDus.ID, ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(70000), IsActive: true},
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
				// pTersembunyi
				{ProductID: pTersembunyi.ID, UnitID: uPcs.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(1), IsBaseUnit: true, IsActive: false},
			}
			for i := range extraUnits {
				mustCreateProductUnit(t, db, &extraUnits[i])
			}

			r := SetupRouter()

			// Termurah: pMurah (5000), seri 8000 dengan id DESC (pSemuaHabisB, pSemuaHabisA, pHabisPertama), pMahal (15000), pPalingMahal (20000).
			asc := fetchPublicProducts(t, r, "/api/public/products?urut=termurah")
			wantAsc := []expectedProduct{
				{ID: pMurah.ID, Name: pMurah.Name},
				{ID: pSemuaHabisB.ID, Name: pSemuaHabisB.Name},
				{ID: pSemuaHabisA.ID, Name: pSemuaHabisA.Name},
				{ID: pHabisPertama.ID, Name: pHabisPertama.Name},
				{ID: pMahal.ID, Name: pMahal.Name},
				{ID: pPalingMahal.ID, Name: pPalingMahal.Name},
			}
			if asc.Total != int64(len(wantAsc)) {
				t.Fatalf("total termurah = %d, diharapkan %d; produk dikembalikan = %s, diharapkan = %s (produk tersembunyi id=%d nama=%q harus dikecualikan)",
					asc.Total, len(wantAsc), formatProductDTOs(asc.Items), formatExpectedProducts(wantAsc), pTersembunyi.ID, pTersembunyi.Name)
			}
			assertProductList(t, "termurah", asc.Items, wantAsc)

			// Termahal: pPalingMahal (20000), pMahal (15000), seri 8000 dengan id DESC (pSemuaHabisB, pSemuaHabisA, pHabisPertama), pMurah (5000).
			desc := fetchPublicProducts(t, r, "/api/public/products?urut=termahal")
			wantDesc := []expectedProduct{
				{ID: pPalingMahal.ID, Name: pPalingMahal.Name},
				{ID: pMahal.ID, Name: pMahal.Name},
				{ID: pSemuaHabisB.ID, Name: pSemuaHabisB.Name},
				{ID: pSemuaHabisA.ID, Name: pSemuaHabisA.Name},
				{ID: pHabisPertama.ID, Name: pHabisPertama.Name},
				{ID: pMurah.ID, Name: pMurah.Name},
			}
			if desc.Total != int64(len(wantDesc)) {
				t.Fatalf("total termahal = %d, diharapkan %d; produk dikembalikan = %s, diharapkan = %s (produk tersembunyi id=%d nama=%q harus dikecualikan)",
					desc.Total, len(wantDesc), formatProductDTOs(desc.Items), formatExpectedProducts(wantDesc), pTersembunyi.ID, pTersembunyi.Name)
			}
			assertProductList(t, "termahal", desc.Items, wantDesc)
		})
	})

	t.Run("terlaris seri memprioritaskan satuan tampil berstok lalu id DESC", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			uPcs := mustCreateUnit(t, db, "pcs")

			pHabisLama := product.Product{Name: "Habis Lama", Stock: decimal.Zero}
			pAdaLama := product.Product{Name: "Ada Lama", Stock: decimal.RequireFromString("1")}
			pHabisBaru := product.Product{Name: "Habis Baru", Stock: decimal.Zero}
			pAdaBaru := product.Product{Name: "Ada Baru", Stock: decimal.RequireFromString("1")}
			for _, p := range []*product.Product{&pHabisLama, &pAdaLama, &pHabisBaru, &pAdaBaru} {
				mustCreateProduct(t, db, p)
				mustCreateProductUnit(t, db, &product.ProductUnit{
					ProductID: p.ID, UnitID: uPcs.ID,
					ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(1000), IsBaseUnit: true, IsActive: true,
				})
			}

			r := SetupRouter()
			resp := fetchPublicProducts(t, r, "/api/public/products?urut=terlaris")
			want := []expectedProduct{
				{ID: pAdaBaru.ID, Name: pAdaBaru.Name},
				{ID: pAdaLama.ID, Name: pAdaLama.Name},
				{ID: pHabisBaru.ID, Name: pHabisBaru.Name},
				{ID: pHabisLama.ID, Name: pHabisLama.Name},
			}
			if resp.Total != int64(len(want)) {
				t.Fatalf("total terlaris = %d, diharapkan %d; produk dikembalikan = %s, diharapkan = %s",
					resp.Total, len(want), formatProductDTOs(resp.Items), formatExpectedProducts(want))
			}
			assertProductList(t, "terlaris seri", resp.Items, want)
		})
	})

	t.Run("urutan satuan dan harga tampil menurut conversion_to_base lalu id", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			u1kg := mustCreateUnit(t, db, "1 kg")
			u2kg := mustCreateUnit(t, db, "2 kg")
			u3kg := mustCreateUnit(t, db, "3 kg")
			u5kg := mustCreateUnit(t, db, "5 kg")

			// Telur: satuan dibuat tidak berurutan (1 kg, 3 kg, 2 kg, 5 kg).
			// Urutan array harus [1 kg, 2 kg, 3 kg, 5 kg], dan harga tampil = 28000 (1 kg).
			pTelur := product.Product{Name: "Telur", Stock: decimal.RequireFromString("10")}
			// pBesarDulu: satuan 5 kg (harga 100000) dibuat lebih dulu daripada 1 kg (harga 20000).
			// Harga tampil harus 20000 (1 kg), bukan 100000 (5 kg).
			pBesarDulu := product.Product{Name: "Besar Dulu", Stock: decimal.RequireFromString("10")}
			// pSemuaHabisBesarDulu: stok 0, satuan 5 kg (harga 100000) dibuat lebih dulu daripada 1 kg (harga 15000).
			// Saat semua habis, fallback harga tampil harus 15000 (1 kg).
			pSemuaHabisBesarDulu := product.Product{Name: "Semua Habis Besar Dulu", Stock: decimal.Zero}
			// Pembanding tengah (50000) dan termahal (60000).
			pPembanding := product.Product{Name: "Pembanding", Stock: decimal.RequireFromString("10")}
			pMahal := product.Product{Name: "Mahal", Stock: decimal.RequireFromString("10")}

			for _, p := range []*product.Product{&pTelur, &pBesarDulu, &pSemuaHabisBesarDulu, &pPembanding, &pMahal} {
				mustCreateProduct(t, db, p)
			}

			fixtures := []product.ProductUnit{
				// Telur: dibuat tidak menurut ukuran (1 kg, 3 kg, 2 kg, 5 kg)
				{ProductID: pTelur.ID, UnitID: u1kg.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(28000), IsBaseUnit: true, IsActive: true},
				{ProductID: pTelur.ID, UnitID: u3kg.ID, ConversionToBase: decimal.RequireFromString("3"), SellPrice: uintPtr(80000), IsActive: true},
				{ProductID: pTelur.ID, UnitID: u2kg.ID, ConversionToBase: decimal.RequireFromString("2"), SellPrice: uintPtr(55000), IsActive: true},
				{ProductID: pTelur.ID, UnitID: u5kg.ID, ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(130000), IsActive: true},
				// pBesarDulu: 5 kg dibuat sebelum 1 kg
				{ProductID: pBesarDulu.ID, UnitID: u5kg.ID, ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(100000), IsActive: true},
				{ProductID: pBesarDulu.ID, UnitID: u1kg.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(20000), IsBaseUnit: true, IsActive: true},
				// pSemuaHabisBesarDulu: 5 kg dibuat sebelum 1 kg (semua habis)
				{ProductID: pSemuaHabisBesarDulu.ID, UnitID: u5kg.ID, ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(100000), IsActive: true},
				{ProductID: pSemuaHabisBesarDulu.ID, UnitID: u1kg.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(15000), IsBaseUnit: true, IsActive: true},
				// pPembanding dan pMahal
				{ProductID: pPembanding.ID, UnitID: u1kg.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(50000), IsBaseUnit: true, IsActive: true},
				{ProductID: pMahal.ID, UnitID: u1kg.ID, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(60000), IsBaseUnit: true, IsActive: true},
			}
			for i := range fixtures {
				mustCreateProductUnit(t, db, &fixtures[i])
			}

			r := SetupRouter()

			// 1. Detail Telur mengembalikan satuan urut ukuran: 1 kg, 2 kg, 3 kg, 5 kg.
			detailReq := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/public/products/%d", pTelur.ID), nil)
			detailW := httptest.NewRecorder()
			r.ServeHTTP(detailW, detailReq)
			if detailW.Code != http.StatusOK {
				t.Fatalf("GET detail Telur status = %d, ingin 200", detailW.Code)
			}
			var detailDTO publiccatalog.ProductDTO
			if err := json.Unmarshal(detailW.Body.Bytes(), &detailDTO); err != nil {
				t.Fatalf("gagal parse JSON detail Telur: %v", err)
			}
			wantTelurLabels := []string{"1 kg", "2 kg", "3 kg", "5 kg"}
			if len(detailDTO.Satuan) != len(wantTelurLabels) {
				t.Fatalf("detail Telur len(satuan) = %d, ingin %d", len(detailDTO.Satuan), len(wantTelurLabels))
			}
			for i, wantLabel := range wantTelurLabels {
				if detailDTO.Satuan[i].Label != wantLabel {
					t.Errorf("detail Telur satuan[%d].label = %q, ingin %q", i, detailDTO.Satuan[i].Label, wantLabel)
				}
			}

			// 2. Termurah: Semua Habis Besar Dulu (15000), Besar Dulu (20000), Telur (28000), Pembanding (50000), Mahal (60000).
			asc := fetchPublicProducts(t, r, "/api/public/products?urut=termurah")
			wantAsc := []expectedProduct{
				{ID: pSemuaHabisBesarDulu.ID, Name: pSemuaHabisBesarDulu.Name},
				{ID: pBesarDulu.ID, Name: pBesarDulu.Name},
				{ID: pTelur.ID, Name: pTelur.Name},
				{ID: pPembanding.ID, Name: pPembanding.Name},
				{ID: pMahal.ID, Name: pMahal.Name},
			}
			if asc.Total != int64(len(wantAsc)) {
				t.Fatalf("total termurah = %d, diharapkan %d; produk dikembalikan = %s", asc.Total, len(wantAsc), formatProductDTOs(asc.Items))
			}
			assertProductList(t, "termurah (urutan conversion_to_base)", asc.Items, wantAsc)

			// Pastikan urutan satuan Telur pada respons daftar juga benar.
			telurListDTO := asc.Items[2]
			if len(telurListDTO.Satuan) != len(wantTelurLabels) {
				t.Fatalf("daftar Telur len(satuan) = %d, ingin %d", len(telurListDTO.Satuan), len(wantTelurLabels))
			}
			for i, wantLabel := range wantTelurLabels {
				if telurListDTO.Satuan[i].Label != wantLabel {
					t.Errorf("daftar Telur satuan[%d].label = %q, ingin %q", i, telurListDTO.Satuan[i].Label, wantLabel)
				}
			}

			// 3. Termahal: kebalikan dari termurah.
			desc := fetchPublicProducts(t, r, "/api/public/products?urut=termahal")
			wantDesc := []expectedProduct{
				{ID: pMahal.ID, Name: pMahal.Name},
				{ID: pPembanding.ID, Name: pPembanding.Name},
				{ID: pTelur.ID, Name: pTelur.Name},
				{ID: pBesarDulu.ID, Name: pBesarDulu.Name},
				{ID: pSemuaHabisBesarDulu.ID, Name: pSemuaHabisBesarDulu.Name},
			}
			if desc.Total != int64(len(wantDesc)) {
				t.Fatalf("total termahal = %d, diharapkan %d; produk dikembalikan = %s", desc.Total, len(wantDesc), formatProductDTOs(desc.Items))
			}
			assertProductList(t, "termahal (urutan conversion_to_base)", desc.Items, wantDesc)
		})
	})
}

func TestPublicCatalogEligibilityIntegration(t *testing.T) {
	gin.SetMode(gin.TestMode)
	gormDB, sqlDB, _ := openTestMySQL(t)
	resetAndRunMigrations(t, sqlDB)

	prevDB := config.DB
	config.DB = gormDB
	t.Cleanup(func() {
		config.DB = prevDB
	})

	uintPtr := func(v uint) *uint { return &v }

	t.Run("kategori dengan produk yang hanya punya satuan nonaktif tidak dihitung", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			cat := mustCreateCategory(t, db, "Sabun Nonaktif")
			uPcs := mustCreateUnit(t, db, "pcs")
			p := product.Product{Name: "Sabun Nonaktif", Stock: decimal.RequireFromString("10"), IDKategori: &cat.ID}
			mustCreateProduct(t, db, &p)
			unitRow := product.ProductUnit{
				ProductID: p.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(3500), IsBaseUnit: true, IsActive: false,
			}
			mustCreateProductUnit(t, db, &unitRow)

			var isActive bool
			if err := db.Raw("SELECT is_active FROM product_units WHERE id = ?", unitRow.ID).Scan(&isActive).Error; err != nil {
				t.Fatalf("gagal memeriksa fixture satuan id=%d produk id=%d nama=%q: %v", unitRow.ID, p.ID, p.Name, err)
			}
			if isActive {
				t.Fatalf("fixture satuan id=%d produk id=%d nama=%q tersimpan aktif; harusnya nonaktif", unitRow.ID, p.ID, p.Name)
			}

			r := SetupRouter()
			cats := fetchPublicCategories(t, r)
			catGot, ok := findCategoryByID(cats, cat.ID)
			if !ok || catGot.JumlahProduk != 0 {
				t.Fatalf("kategori id=%d nama=%q: jumlahProduk = %d (ditemukan=%v), diharapkan 0 untuk produk id=%d nama=%q bersatuan nonaktif",
					cat.ID, cat.Name, catGot.JumlahProduk, ok, p.ID, p.Name)
			}

			resp := fetchPublicProducts(t, r, "/api/public/products")
			if resp.Total != 0 || len(resp.Items) != 0 {
				t.Fatalf("daftar produk: total = %d, produk dikembalikan = %s, diharapkan [] untuk produk id=%d nama=%q bersatuan nonaktif",
					resp.Total, formatProductDTOs(resp.Items), p.ID, p.Name)
			}

			req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/public/products/%d", p.ID), nil)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			if w.Code != http.StatusNotFound {
				t.Fatalf("detail produk id=%d nama=%q status = %d, diharapkan 404", p.ID, p.Name, w.Code)
			}
		})
	})

	t.Run("kategori dengan produk yang hanya punya satuan tanpa harga tidak dihitung", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			cat := mustCreateCategory(t, db, "Sabun Tanpa Harga")
			uPcs := mustCreateUnit(t, db, "pcs")
			p := product.Product{Name: "Sabun Tanpa Harga", Stock: decimal.RequireFromString("10"), IDKategori: &cat.ID}
			mustCreateProduct(t, db, &p)
			unitRow := product.ProductUnit{
				ProductID: p.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: nil, IsBaseUnit: true, IsActive: true,
			}
			mustCreateProductUnit(t, db, &unitRow)

			var sellPriceIsNull bool
			if err := db.Raw("SELECT sell_price IS NULL FROM product_units WHERE id = ?", unitRow.ID).Scan(&sellPriceIsNull).Error; err != nil {
				t.Fatalf("gagal memeriksa fixture satuan id=%d produk id=%d nama=%q: %v", unitRow.ID, p.ID, p.Name, err)
			}
			if !sellPriceIsNull {
				t.Fatalf("fixture satuan id=%d produk id=%d nama=%q tidak tersimpan dengan sell_price NULL", unitRow.ID, p.ID, p.Name)
			}

			r := SetupRouter()
			cats := fetchPublicCategories(t, r)
			catGot, ok := findCategoryByID(cats, cat.ID)
			if !ok || catGot.JumlahProduk != 0 {
				t.Fatalf("kategori id=%d nama=%q: jumlahProduk = %d (ditemukan=%v), diharapkan 0 untuk produk id=%d nama=%q bersatuan tanpa harga",
					cat.ID, cat.Name, catGot.JumlahProduk, ok, p.ID, p.Name)
			}

			resp := fetchPublicProducts(t, r, "/api/public/products")
			if resp.Total != 0 || len(resp.Items) != 0 {
				t.Fatalf("daftar produk: total = %d, produk dikembalikan = %s, diharapkan [] untuk produk id=%d nama=%q bersatuan tanpa harga",
					resp.Total, formatProductDTOs(resp.Items), p.ID, p.Name)
			}

			req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/public/products/%d", p.ID), nil)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			if w.Code != http.StatusNotFound {
				t.Fatalf("detail produk id=%d nama=%q status = %d, diharapkan 404", p.ID, p.Name, w.Code)
			}
		})
	})

	t.Run("produk dengan satu satuan nonaktif dan satu satuan aktif dihitung tepat satu kali", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			cat := mustCreateCategory(t, db, "Sabun Campuran")
			uPcs := mustCreateUnit(t, db, "pcs")
			uDus := mustCreateUnit(t, db, "dus")
			p := product.Product{Name: "Sabun Campuran", Stock: decimal.RequireFromString("10"), IDKategori: &cat.ID}
			mustCreateProduct(t, db, &p)
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: p.ID, UnitID: uDus.ID,
				ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(15000), IsActive: false,
			})
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: p.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(3500), IsBaseUnit: true, IsActive: true,
			})

			r := SetupRouter()
			cats := fetchPublicCategories(t, r)
			catGot, ok := findCategoryByID(cats, cat.ID)
			if !ok || catGot.JumlahProduk != 1 {
				t.Fatalf("kategori id=%d nama=%q: jumlahProduk = %d (ditemukan=%v), diharapkan 1 untuk produk id=%d nama=%q (satu satuan aktif)",
					cat.ID, cat.Name, catGot.JumlahProduk, ok, p.ID, p.Name)
			}

			resp := fetchPublicProducts(t, r, "/api/public/products")
			want := []expectedProduct{{ID: p.ID, Name: p.Name}}
			if resp.Total != 1 {
				t.Fatalf("daftar produk: total = %d, diharapkan 1; produk dikembalikan = %s, diharapkan = %s",
					resp.Total, formatProductDTOs(resp.Items), formatExpectedProducts(want))
			}
			assertProductList(t, "daftar produk", resp.Items, want)
			if len(resp.Items) == 1 && len(resp.Items[0].Satuan) != 1 {
				t.Fatalf("produk id=%d nama=%q: satuan dikembalikan = %+v, diharapkan hanya 1 satuan aktif", p.ID, p.Name, resp.Items[0].Satuan)
			}

			req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/public/products/%d", p.ID), nil)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			if w.Code != http.StatusOK {
				t.Fatalf("detail produk id=%d nama=%q status = %d, diharapkan 200", p.ID, p.Name, w.Code)
			}
		})
	})

	t.Run("kategori yang semua produknya tersembunyi memiliki jumlahProduk 0", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			cat := mustCreateCategory(t, db, "Kategori Tersembunyi")
			uPcs := mustCreateUnit(t, db, "pcs")

			pNonaktif := product.Product{Name: "Tersembunyi Nonaktif", Stock: decimal.RequireFromString("5"), IDKategori: &cat.ID}
			pTanpaHarga := product.Product{Name: "Tersembunyi Tanpa Harga", Stock: decimal.RequireFromString("5"), IDKategori: &cat.ID}
			mustCreateProduct(t, db, &pNonaktif)
			mustCreateProduct(t, db, &pTanpaHarga)
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: pNonaktif.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(3500), IsBaseUnit: true, IsActive: false,
			})
			mustCreateProductUnit(t, db, &product.ProductUnit{
				ProductID: pTanpaHarga.ID, UnitID: uPcs.ID,
				ConversionToBase: decimal.RequireFromString("1"), SellPrice: nil, IsBaseUnit: true, IsActive: true,
			})

			r := SetupRouter()
			cats := fetchPublicCategories(t, r)
			catGot, ok := findCategoryByID(cats, cat.ID)
			if !ok {
				t.Fatalf("kategori id=%d nama=%q tidak dikembalikan; categories = %+v", cat.ID, cat.Name, cats)
			}
			if catGot.JumlahProduk != 0 {
				t.Fatalf("kategori id=%d nama=%q: jumlahProduk = %d, diharapkan 0; produk tersembunyi id=%d nama=%q dan id=%d nama=%q",
					cat.ID, cat.Name, catGot.JumlahProduk, pNonaktif.ID, pNonaktif.Name, pTanpaHarga.ID, pTanpaHarga.Name)
			}

			resp := fetchPublicProducts(t, r, "/api/public/products")
			if resp.Total != 0 || len(resp.Items) != 0 {
				t.Fatalf("daftar produk: total = %d, produk dikembalikan = %s, diharapkan [] untuk kategori id=%d nama=%q yang semua produknya tersembunyi",
					resp.Total, formatProductDTOs(resp.Items), cat.ID, cat.Name)
			}
		})
	})

	t.Run("pencarian q awalan kata, relevansi default, urut eksplisit, dan escape wildcard", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			uPcs := mustCreateUnit(t, db, "pcs")

			addProduct := func(name string, price uint) product.Product {
				p := product.Product{
					Name:  name,
					Stock: decimal.RequireFromString("10"),
				}
				mustCreateProduct(t, db, &p)
				mustCreateProductUnit(t, db, &product.ProductUnit{
					ProductID:        p.ID,
					UnitID:           uPcs.ID,
					ConversionToBase: decimal.RequireFromString("1"),
					SellPrice:        uintPtr(price),
					IsBaseUnit:       true,
					IsActive:         true,
				})
				return p
			}

			pRomaKelapa := addProduct("Roma Kelapa", 12000)
			pRomaGandum := addProduct("Roma Gandum", 15000)
			pBiskuitRoma := addProduct("Biskuit Roma", 9000)
			_ = addProduct("Prorata", 8000)
			pSabunRose := addProduct("Sabun Rose", 5000)

			// Fixture untuk pengujian escape karakter wildcard dan backslash.
			pPersen := addProduct("Diskon 100% Asli", 10000)
			_ = addProduct("Diskon 1000 Asli", 10000)
			pUnderscore := addProduct("Kode A_B", 10000)
			_ = addProduct("Kode AXB", 10000)
			pBackslash := addProduct(`Slash A\B`, 10000)
			_ = addProduct("Slash AB", 10000)

			r := SetupRouter()

			wantRelevansi := []expectedProduct{
				{ID: pRomaGandum.ID, Name: pRomaGandum.Name},
				{ID: pRomaKelapa.ID, Name: pRomaKelapa.Name},
				{ID: pBiskuitRoma.ID, Name: pBiskuitRoma.Name},
				{ID: pSabunRose.ID, Name: pSabunRose.Name},
			}

			// Default q=Ro memakai urutan relevansi dan tidak peka huruf besar-kecil.
			respRo := fetchPublicProducts(t, r, "/api/public/products?q=Ro")
			if respRo.Total != int64(len(wantRelevansi)) {
				t.Fatalf("q=Ro: total = %d, ingin %d", respRo.Total, len(wantRelevansi))
			}
			assertProductList(t, "q=Ro default relevansi", respRo.Items, wantRelevansi)

			// q=ro huruf kecil menghasilkan urutan yang sama.
			respLower := fetchPublicProducts(t, r, "/api/public/products?q=ro")
			if respLower.Total != int64(len(wantRelevansi)) {
				t.Fatalf("q=ro: total = %d, ingin %d", respLower.Total, len(wantRelevansi))
			}
			assertProductList(t, "q=ro huruf kecil", respLower.Items, wantRelevansi)

			// urut=relevansi eksplisit tetap menghasilkan urutan relevansi.
			respExplRelevansi := fetchPublicProducts(t, r, "/api/public/products?q=Ro&urut=relevansi")
			if respExplRelevansi.Total != int64(len(wantRelevansi)) {
				t.Fatalf("q=Ro&urut=relevansi: total = %d, ingin %d", respExplRelevansi.Total, len(wantRelevansi))
			}
			assertProductList(t, "q=Ro urut=relevansi", respExplRelevansi.Items, wantRelevansi)

			// urut eksplisit (termurah) mengalahkan default relevansi.
			wantTermurah := []expectedProduct{
				{ID: pSabunRose.ID, Name: pSabunRose.Name},
				{ID: pBiskuitRoma.ID, Name: pBiskuitRoma.Name},
				{ID: pRomaKelapa.ID, Name: pRomaKelapa.Name},
				{ID: pRomaGandum.ID, Name: pRomaGandum.Name},
			}
			respTermurah := fetchPublicProducts(t, r, "/api/public/products?q=Ro&urut=termurah")
			if respTermurah.Total != int64(len(wantTermurah)) {
				t.Fatalf("q=Ro&urut=termurah: total = %d, ingin %d", respTermurah.Total, len(wantTermurah))
			}
			assertProductList(t, "q=Ro urut=termurah", respTermurah.Items, wantTermurah)

			// Escape karakter %, _, dan \.
			wildcardCases := []struct {
				label string
				q     string
				want  []expectedProduct
			}{
				{
					label: "wildcard persen",
					q:     "100%",
					want:  []expectedProduct{{ID: pPersen.ID, Name: pPersen.Name}},
				},
				{
					label: "wildcard underscore",
					q:     "A_B",
					want:  []expectedProduct{{ID: pUnderscore.ID, Name: pUnderscore.Name}},
				},
				{
					label: "karakter backslash",
					q:     `A\B`,
					want:  []expectedProduct{{ID: pBackslash.ID, Name: pBackslash.Name}},
				},
			}
			for _, tc := range wildcardCases {
				path := "/api/public/products?q=" + url.QueryEscape(tc.q)
				resp := fetchPublicProducts(t, r, path)
				if resp.Total != int64(len(tc.want)) {
					t.Fatalf("%s (q=%q): total = %d, ingin %d; dikembalikan = %s",
						tc.label, tc.q, resp.Total, len(tc.want), formatProductDTOs(resp.Items))
				}
				assertProductList(t, tc.label, resp.Items, tc.want)
			}
		})
	})
}

// mustInsertUserSQL menyisipkan pengguna tes dengan SQL mentah pada handle
// transaksi yang sama dan memverifikasi nilai role hasil penyimpanan lewat SELECT.
func mustInsertUserSQL(t *testing.T, db *gorm.DB, name string, email, phone *string, password, role string) uint {
	t.Helper()
	var emailVal, phoneVal any
	if email != nil {
		emailVal = *email
	}
	if phone != nil {
		phoneVal = *phone
	}
	res := fixtureDB(db).Exec(
		`INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)`,
		name, emailVal, phoneVal, password, role,
	)
	if res.Error != nil {
		t.Fatalf("gagal menyisipkan user tes %q: %v", name, res.Error)
	}
	if res.RowsAffected != 1 {
		t.Fatalf("insert user tes %q menulis %d baris, diharapkan 1", name, res.RowsAffected)
	}

	var id uint
	var storedRole string
	if err := fixtureDB(db).Raw("SELECT id, role FROM users WHERE id = LAST_INSERT_ID()").Row().Scan(&id, &storedRole); err != nil {
		t.Fatalf("gagal memverifikasi user tes %q: %v", name, err)
	}
	if id == 0 || storedRole != role {
		t.Fatalf("user tes %q tersimpan id=%d role=%q, diharapkan role=%q", name, id, storedRole, role)
	}
	return id
}

func TestAuthB3Integration(t *testing.T) {
	gin.SetMode(gin.TestMode)
	gormDB, sqlDB, _ := openTestMySQL(t)
	resetAndRunMigrations(t, sqlDB)

	const testSecret = "secret-tes-auth-b3"
	t.Setenv("JWT_SECRET", testSecret)
	t.Setenv("COOKIE_SECURE", "true")
	t.Setenv("COOKIE_MAX_AGE_SECONDS", "604800")

	postJSON := func(r http.Handler, path, body string, headers map[string]string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPost, path, strings.NewReader(body))
		req.Host = "tokofarda.local"
		req.Header.Set("Content-Type", "application/json")
		for k, v := range headers {
			req.Header.Set(k, v)
		}
		for _, ck := range cookies {
			req.AddCookie(ck)
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		return w
	}

	putJSON := func(r http.Handler, path, body string, headers map[string]string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPut, path, strings.NewReader(body))
		req.Host = "tokofarda.local"
		req.Header.Set("Content-Type", "application/json")
		for k, v := range headers {
			req.Header.Set(k, v)
		}
		for _, ck := range cookies {
			req.AddCookie(ck)
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		return w
	}

	t.Run("register mengabaikan role admin, menyetel cookie web, dan menolak akses admin", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			r := SetupRouter()
			w := postJSON(r, "/auth/register",
				`{"name":"Budi Pembeli","phone":"+62 812-3456-7890","password":"PasswordKuat1","confirm_password":"PasswordKuat1","role":"admin"}`,
				map[string]string{"X-Client-Type": "web"},
			)
			if w.Code != http.StatusCreated {
				t.Fatalf("status = %d, ingin 201; body=%s", w.Code, w.Body.String())
			}

			var body map[string]any
			if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
				t.Fatalf("gagal parse JSON: %v", err)
			}
			if _, hasToken := body["token"]; hasToken {
				t.Fatal("mode cookie tidak boleh mengembalikan token di body")
			}

			var sess, csrf *http.Cookie
			for _, ck := range w.Result().Cookies() {
				switch ck.Name {
				case middleware.SessionCookieName:
					sess = ck
				case middleware.CSRFCookieName:
					csrf = ck
				}
			}
			if sess == nil || !sess.HttpOnly || !sess.Secure || sess.SameSite != http.SameSiteLaxMode {
				t.Fatalf("atribut farda_session tidak valid: %+v", sess)
			}
			if csrf == nil || csrf.HttpOnly || !csrf.Secure || csrf.SameSite != http.SameSiteLaxMode {
				t.Fatalf("atribut farda_csrf tidak valid: %+v", csrf)
			}

			var storedRole string
			var storedEmail sql.NullString
			if err := db.Raw("SELECT role, email FROM users WHERE phone = ?", "081234567890").Row().Scan(&storedRole, &storedEmail); err != nil {
				t.Fatalf("gagal membaca user hasil register: %v", err)
			}
			if storedRole != user.RolePelanggan {
				t.Fatalf("role = %q, ingin %q", storedRole, user.RolePelanggan)
			}
			if storedEmail.Valid {
				t.Fatalf("email seharusnya NULL, dapat %q", storedEmail.String)
			}

			// Cookie pelanggan harus ditolak 403 di rute admin.
			adminReq := httptest.NewRequest(http.MethodGet, "/api/transactions", nil)
			adminReq.AddCookie(sess)
			adminW := httptest.NewRecorder()
			r.ServeHTTP(adminW, adminReq)
			if adminW.Code != http.StatusForbidden {
				t.Fatalf("akses pelanggan ke /api/transactions = %d, ingin 403", adminW.Code)
			}

			// Duplikat nomor dengan format berbeda harus 409.
			dupW := postJSON(r, "/auth/register",
				`{"name":"Duplikat","phone":"081234567890","password":"PasswordKuat1","confirm_password":"PasswordKuat1"}`,
				map[string]string{"X-Client-Type": "web"},
			)
			if dupW.Code != http.StatusConflict {
				t.Fatalf("register duplikat status = %d, ingin 409; body=%s", dupW.Code, dupW.Body.String())
			}

			// Mutasi cookie tanpa CSRF ditolak 403, dengan Origin + CSRF diterima 200.
			noCSRF := putJSON(r, "/api/users/me", `{"name":"Budi Baru"}`, map[string]string{"Origin": "https://tokofarda.local"}, sess, csrf)
			if noCSRF.Code != http.StatusForbidden {
				t.Fatalf("PUT /api/users/me tanpa CSRF = %d, ingin 403", noCSRF.Code)
			}
			withCSRF := putJSON(r, "/api/users/me", `{"name":"Budi Baru"}`, map[string]string{
				"Origin":                     "https://tokofarda.local",
				middleware.CSRFHeaderName:    csrf.Value,
			}, sess, csrf)
			if withCSRF.Code != http.StatusOK {
				t.Fatalf("PUT /api/users/me dengan CSRF = %d, ingin 200; body=%s", withCSRF.Code, withCSRF.Body.String())
			}
		})
	})

	t.Run("login email kontrak mobile_app dan login nomor WhatsApp mode web", func(t *testing.T) {
		withIsolatedCatalogSubtest(t, gormDB, func(t *testing.T, db *gorm.DB) {
			hash, err := bcrypt.GenerateFromPassword([]byte("Rahasia123"), bcrypt.MinCost)
			if err != nil {
				t.Fatalf("gagal hash password tes: %v", err)
			}
			adminEmail := "admin.b3@example.com"
			mustInsertUserSQL(t, db, "Admin B3", &adminEmail, nil, string(hash), user.RoleAdmin)

			custPhone := "081398765432"
			mustInsertUserSQL(t, db, "Pelanggan WA", nil, &custPhone, string(hash), user.RolePelanggan)

			r := SetupRouter()

			// Kontrak lama mobile_app: {email, password} -> 200 {token}.
			mobW := postJSON(r, "/auth/login", `{"email":"admin.b3@example.com","password":"Rahasia123"}`, nil)
			if mobW.Code != http.StatusOK {
				t.Fatalf("login mobile = %d, ingin 200; body=%s", mobW.Code, mobW.Body.String())
			}
			var mobBody map[string]any
			if err := json.Unmarshal(mobW.Body.Bytes(), &mobBody); err != nil {
				t.Fatalf("gagal parse JSON login mobile: %v", err)
			}
			mobToken, ok := mobBody["token"].(string)
			if !ok || mobToken == "" {
				t.Fatalf("login mobile harus mengembalikan token, dapat %+v", mobBody)
			}

			// Bearer mobile di mutasi /api/users/me tidak butuh CSRF.
			mobPut := putJSON(r, "/api/users/me", `{"name":"Admin B3 Baru"}`, map[string]string{"Authorization": "Bearer " + mobToken})
			if mobPut.Code != http.StatusOK {
				t.Fatalf("PUT /api/users/me bearer = %d, ingin 200; body=%s", mobPut.Code, mobPut.Body.String())
			}

			// Login pelanggan pakai nomor WhatsApp (+62) mode web.
			waW := postJSON(r, "/auth/login", `{"identifier":"+6281398765432","password":"Rahasia123"}`, map[string]string{"X-Client-Type": "web"})
			if waW.Code != http.StatusOK {
				t.Fatalf("login WA web = %d, ingin 200; body=%s", waW.Code, waW.Body.String())
			}
			var hasSession bool
			for _, ck := range waW.Result().Cookies() {
				if ck.Name == middleware.SessionCookieName && ck.HttpOnly {
					hasSession = true
				}
			}
			if !hasSession {
				t.Fatal("login WA mode web harus menyetel cookie farda_session HttpOnly")
			}
		})
	})
}
