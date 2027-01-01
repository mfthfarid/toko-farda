package publiccatalog

import (
	"errors"
	"strconv"
	"time"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/config"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var ErrNotFound = errors.New("produk tidak ditemukan")

type Repository interface {
	ListCategories() ([]CategoryDTO, error)
	ListProducts(q ProductListQuery) ([]product.Product, int64, error)
	GetProductByID(id uint) (*product.Product, error)
}

type gormRepository struct{}

func NewGormRepository() Repository {
	return &gormRepository{}
}

// layakTampilConditionSQL adalah satu-satunya definisi produk yang layak tampil
// di katalog publik: belum dihapus dan punya minimal satu satuan aktif berharga.
// Seluruh kueri katalog (daftar, detail, hitungan kategori) memakai alias "p".
const layakTampilConditionSQL = `p.deleted_at IS NULL AND EXISTS (
	SELECT 1 FROM product_units pu
	WHERE pu.product_id = p.id
	  AND pu.is_active = 1
	  AND pu.sell_price IS NOT NULL
)`

func scopeLayakTampil(db *gorm.DB) *gorm.DB {
	return db.Where(layakTampilConditionSQL)
}

// productUnitOrderSQL adalah satu-satunya ekspresi urutan satuan katalog publik
// (konsisten dengan productUnitLess di mapper.go):
// conversion_to_base valid (> 0) lebih dulu daripada NULL atau <= 0,
// lalu conversion_to_base menaik, lalu id menaik.
// Aturan ini menggantikan urutan berdasarkan product_units.id saja.
func productUnitOrderSQL(alias string) string {
	prefix := ""
	if alias != "" {
		prefix = alias + "."
	}
	return "(" + prefix + "conversion_to_base IS NULL OR " + prefix + "conversion_to_base <= 0) ASC, " +
		prefix + "conversion_to_base ASC, " +
		prefix + "id ASC"
}

// displayUnitInStockSQL bernilai true bila satuan tampil (satuan layak jual
// berstok > 0 pertama menurut productUnitOrderSQL, atau satuan layak jual
// pertama bila semua habis) memiliki stok tersedia > 0.
var displayUnitInStockSQL = `COALESCE(
	(SELECT CASE
		WHEN pu.conversion_to_base > 0 AND p.stock >= pu.conversion_to_base THEN 1
		ELSE 0
	 END
	 FROM product_units pu
	 WHERE pu.product_id = p.id
	   AND pu.is_active = 1
	   AND pu.sell_price IS NOT NULL
	 ORDER BY ` + productUnitOrderSQL("pu") + `
	 LIMIT 1),
	0
) = 1`

// displayUnitPriceSQL mengembalikan harga satuan tampil: satuan layak jual
// berstok > 0 pertama menurut productUnitOrderSQL, atau satuan layak jual
// pertama bila semua habis.
var displayUnitPriceSQL = `COALESCE(
	(SELECT pu.sell_price FROM product_units pu
	 WHERE pu.product_id = p.id
	   AND pu.is_active = 1
	   AND pu.sell_price IS NOT NULL
	   AND pu.conversion_to_base > 0
	   AND p.stock >= pu.conversion_to_base
	 ORDER BY ` + productUnitOrderSQL("pu") + `
	 LIMIT 1),
	(SELECT pu.sell_price FROM product_units pu
	 WHERE pu.product_id = p.id
	   AND pu.is_active = 1
	   AND pu.sell_price IS NOT NULL
	 ORDER BY ` + productUnitOrderSQL("pu") + `
	 LIMIT 1)
)`

const terlarisJoinSQL = `LEFT JOIN (
	SELECT ti.product_id, COUNT(DISTINCT ti.transaction_id) AS tx_count
	FROM transaction_items ti
	INNER JOIN transactions t ON t.id = ti.transaction_id
	WHERE t.transaction_date >= ?
	GROUP BY ti.product_id
) sales ON sales.product_id = p.id`

type categoryRow struct {
	ID           uint
	Name         string
	ProductCount int64
}

func (r *gormRepository) ListCategories() ([]CategoryDTO, error) {
	var rows []categoryRow
	err := config.DB.
		Table("categories AS c").
		Select("c.id, c.name, COUNT(DISTINCT p.id) AS product_count").
		Joins("LEFT JOIN products p ON p.id_kategori = c.id AND " + layakTampilConditionSQL).
		Group("c.id, c.name").
		Order("c.name ASC, c.id ASC").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}

	items := make([]CategoryDTO, 0, len(rows))
	for _, row := range rows {
		items = append(items, CategoryDTO{
			ID:           strconv.FormatUint(uint64(row.ID), 10),
			Nama:         row.Name,
			JumlahProduk: row.ProductCount,
		})
	}
	return items, nil
}

func (r *gormRepository) buildBaseProductQuery(q ProductListQuery) *gorm.DB {
	db := config.DB.
		Table("products AS p").
		Scopes(scopeLayakTampil)

	if q.CategoryID != nil {
		db = db.Where("p.id_kategori = ?", *q.CategoryID)
	}
	if startsWith, wordPrefix, ok := buildWordPrefixLikePatterns(q.Query); ok {
		// Keputusan pemilik toko: pencarian q hanya pada nama produk, bukan deskripsi,
		// dengan pencocokan awalan kata (huruf besar dan kecil dianggap sama).
		db = db.Where(
			"(LOWER(p.name) LIKE ? ESCAPE '\\\\' OR LOWER(p.name) LIKE ? ESCAPE '\\\\')",
			startsWith, wordPrefix,
		)
	}
	return db
}

func preloadPublicUnits(db *gorm.DB) *gorm.DB {
	return db.
		Preload("Kategori").
		Preload("Units", func(tx *gorm.DB) *gorm.DB {
			return tx.
				Where("is_active = ? AND sell_price IS NOT NULL", true).
				Order(productUnitOrderSQL(""))
		}).
		Preload("Units.Unit")
}

func (r *gormRepository) ListProducts(q ProductListQuery) ([]product.Product, int64, error) {
	var total int64
	if err := r.buildBaseProductQuery(q).Count(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (q.Page - 1) * q.PerPage
	if total == 0 || int64(offset) >= total {
		return []product.Product{}, total, nil
	}

	listDB := r.buildBaseProductQuery(q).Select("p.*")
	switch q.Sort {
	case SortTermurah:
		listDB = listDB.Order(displayUnitPriceSQL + " ASC, p.id DESC")
	case SortTermahal:
		listDB = listDB.Order(displayUnitPriceSQL + " DESC, p.id DESC")
	case SortTerbaru:
		listDB = listDB.Order("p.id DESC")
	case SortRelevansi:
		if startsWith, _, ok := buildWordPrefixLikePatterns(q.Query); ok {
			listDB = applyRelevanceOrder(listDB, startsWith)
			break
		}
		listDB = applyTerlarisOrder(listDB)
	default:
		listDB = applyTerlarisOrder(listDB)
	}

	var products []product.Product
	err := preloadPublicUnits(listDB).
		Limit(q.PerPage).
		Offset(offset).
		Find(&products).Error
	if err != nil {
		return nil, 0, err
	}
	return products, total, nil
}

func applyRelevanceOrder(db *gorm.DB, startsWith string) *gorm.DB {
	return db.Clauses(clause.OrderBy{
		Expression: clause.Expr{
			SQL:                "CASE WHEN LOWER(p.name) LIKE ? ESCAPE '\\\\' THEN 0 ELSE 1 END ASC, p.name ASC, p.id ASC",
			Vars:               []interface{}{startsWith},
			WithoutParentheses: true,
		},
	})
}

func applyTerlarisOrder(db *gorm.DB) *gorm.DB {
	cutoff := time.Now().AddDate(0, 0, -30)
	return db.
		Joins(terlarisJoinSQL, cutoff).
		Order("COALESCE(sales.tx_count, 0) DESC, CASE WHEN " + displayUnitInStockSQL + " THEN 0 ELSE 1 END ASC, p.id DESC")
}

func (r *gormRepository) GetProductByID(id uint) (*product.Product, error) {
	var p product.Product
	err := preloadPublicUnits(
		config.DB.
			Table("products AS p").
			Select("p.*").
			Where("p.id = ?", id).
			Scopes(scopeLayakTampil),
	).First(&p).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &p, nil
}
