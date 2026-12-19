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

	"github.com/gin-gonic/gin"
	_ "github.com/go-sql-driver/mysql"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/config"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/supplier"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"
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
	if len(files) < 19 {
		t.Fatalf("jumlah berkas migrasi .up.sql = %d, minimal 19", len(files))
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
			columns: []string{"id", "name", "photo_url", "stock", "id_kategori", "deleted_at"},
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
