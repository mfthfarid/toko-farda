package publiccatalog

import (
	"strings"
	"testing"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

func TestApplyRelevanceOrderSQL(t *testing.T) {
	db, err := gorm.Open(mysql.New(mysql.Config{
		DSN:                       "user:pass@tcp(127.0.0.1:3306)/toko_farda_test?charset=utf8mb4&parseTime=True&loc=Local",
		SkipInitializeWithVersion: true,
	}), &gorm.Config{
		DryRun:               true,
		DisableAutomaticPing: true,
	})
	if err != nil {
		t.Fatalf("gagal membuka GORM dry-run: %v", err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		t.Fatalf("gagal mengambil sql.DB: %v", err)
	}
	defer func() {
		if err := sqlDB.Close(); err != nil {
			t.Errorf("gagal menutup sql.DB: %v", err)
		}
	}()

	var products []product.Product
	tx := applyRelevanceOrder(
		db.Table("products AS p").Select("p.*"),
		"ro%",
	).Find(&products)
	if tx.Error != nil {
		t.Fatalf("gagal menyusun query relevansi: %v", tx.Error)
	}

	query := tx.Statement.SQL.String()
	for _, want := range []string{"ORDER BY CASE WHEN", "LOWER(p.name) LIKE", "p.name ASC", "p.id ASC"} {
		if !strings.Contains(query, want) {
			t.Fatalf("SQL tidak memuat %q: %s", want, query)
		}
	}

	foundBoundStartWith := false
	for _, v := range tx.Statement.Vars {
		if s, ok := v.(string); ok && s == "ro%" {
			foundBoundStartWith = true
			break
		}
	}
	if !foundBoundStartWith {
		t.Fatalf("parameter ro%% tidak ter-bind pada Vars: %v; SQL=%s", tx.Statement.Vars, query)
	}
}
