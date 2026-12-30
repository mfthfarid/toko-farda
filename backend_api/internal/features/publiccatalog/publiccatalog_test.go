package publiccatalog

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/category"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/unit"
	"github.com/shopspring/decimal"
)

func uintPtr(v uint) *uint     { return &v }
func strPtr(v string) *string { return &v }

func TestCalculateUnitStock(t *testing.T) {
	tests := []struct {
		name string
		stok string
		conv string
		want int64
	}{
		{"satuan dasar bulat", "12", "1", 12},
		{"satuan dasar pecahan dibulatkan ke bawah", "5.9", "1", 5},
		{"satuan dasar kurang dari satu", "0.75", "1", 0},
		{"multi satuan pembagian bulat", "24", "12", 2},
		{"multi satuan pembagian bersisa", "23", "12", 1},
		{"multi satuan stok desimal", "10.5", "2.5", 4},
		{"stok nol", "0", "1", 0},
		{"stok negatif", "-3", "1", 0},
		{"konversi nol", "10", "0", 0},
		{"konversi negatif", "10", "-2", 0},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := CalculateUnitStock(decimal.RequireFromString(tc.stok), decimal.RequireFromString(tc.conv))
			if got != tc.want {
				t.Errorf("CalculateUnitStock(%s, %s) = %d, ingin %d", tc.stok, tc.conv, got, tc.want)
			}
		})
	}
}

func TestIsLowStock(t *testing.T) {
	tests := []struct {
		stok int64
		want bool
	}{
		{-1, false},
		{0, false},
		{1, true},
		{LowStockThreshold, true},
		{LowStockThreshold + 1, false},
	}

	for _, tc := range tests {
		if got := IsLowStock(tc.stok); got != tc.want {
			t.Errorf("IsLowStock(%d) = %v, ingin %v", tc.stok, got, tc.want)
		}
	}
}

func TestToProductDTO(t *testing.T) {
	barcode := "8991234567890"
	photo := "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg"
	desc := "Beras pulen kemasan bersih"

	p := product.Product{
		ID:          42,
		Name:        "Beras Ramos",
		Description: &desc,
		PhotoURL:    &photo,
		Stock:       decimal.RequireFromString("5.8"),
		IDKategori:  nil,
		Kategori:    nil,
		Units: []product.ProductUnit{
			{
				ID:               101,
				ProductID:        42,
				UnitID:           1,
				Unit:             unit.Unit{ID: 1, Name: "kg"},
				Barcode:          &barcode,
				ConversionToBase: decimal.RequireFromString("1"),
				SellPrice:        uintPtr(15000),
				IsBaseUnit:       true,
				IsActive:         true,
			},
			{
				ID:               102,
				ProductID:        42,
				UnitID:           2,
				Unit:             unit.Unit{ID: 2, Name: "karung"},
				ConversionToBase: decimal.RequireFromString("5"),
				SellPrice:        uintPtr(72000),
				IsBaseUnit:       false,
				IsActive:         true,
			},
			{
				ID:               103,
				ProductID:        42,
				UnitID:           3,
				Unit:             unit.Unit{ID: 3, Name: "nonaktif"},
				ConversionToBase: decimal.RequireFromString("10"),
				SellPrice:        uintPtr(140000),
				IsActive:         false,
			},
			{
				ID:               104,
				ProductID:        42,
				UnitID:           4,
				Unit:             unit.Unit{ID: 4, Name: "tanpaharga"},
				ConversionToBase: decimal.RequireFromString("2"),
				SellPrice:        nil,
				IsActive:         true,
			},
		},
	}

	dto := ToProductDTO(p)
	raw, err := json.Marshal(dto)
	if err != nil {
		t.Fatalf("gagal marshal ProductDTO: %v", err)
	}

	var m map[string]any
	if err := json.Unmarshal(raw, &m); err != nil {
		t.Fatalf("gagal unmarshal JSON ProductDTO: %v", err)
	}

	if m["id"] != "42" {
		t.Errorf("id = %v, ingin string \"42\"", m["id"])
	}
	if m["nama"] != "Beras Ramos" {
		t.Errorf("nama = %v, ingin \"Beras Ramos\"", m["nama"])
	}
	if m["deskripsi"] != desc {
		t.Errorf("deskripsi = %v, ingin %q", m["deskripsi"], desc)
	}
	if val, exists := m["kategoriId"]; !exists || val != nil {
		t.Errorf("kategoriId harus ada dengan nilai null, dapat exists=%v val=%v", exists, val)
	}
	if val, exists := m["kategoriNama"]; !exists || val != nil {
		t.Errorf("kategoriNama harus ada dengan nilai null, dapat exists=%v val=%v", exists, val)
	}

	for _, forbidden := range []string{"barcode", "import_code", "cost_price", "conversion_to_base", "deleted_at", "is_prediction_enabled", "stock", "sell_price"} {
		if _, exists := m[forbidden]; exists {
			t.Errorf("field internal %q tidak boleh ada di respons produk publik", forbidden)
		}
	}

	units, ok := m["satuan"].([]any)
	if !ok || len(units) != 2 {
		t.Fatalf("satuan harus berisi 2 satuan aktif berharga, dapat %v", m["satuan"])
	}

	u0 := units[0].(map[string]any)
	if u0["id"] != "101" || u0["label"] != "kg" || u0["stok"] != float64(5) || u0["menipis"] != true || u0["isBaseUnit"] != true {
		t.Errorf("satuan[0] tidak sesuai: %+v", u0)
	}
	for _, forbidden := range []string{"barcode", "conversion_to_base", "is_active"} {
		if _, exists := u0[forbidden]; exists {
			t.Errorf("field internal %q tidak boleh ada di respons satuan publik", forbidden)
		}
	}

	u1 := units[1].(map[string]any)
	if u1["id"] != "102" || u1["label"] != "karung" || u1["stok"] != float64(1) || u1["menipis"] != true {
		t.Errorf("satuan[1] tidak sesuai: %+v", u1)
	}

	// Uji dengan kategori terisi dan urutan unit input acak.
	katID := uint(7)
	p.IDKategori = &katID
	p.Kategori = &category.Category{ID: 7, Name: "Sembako"}
	p.Units[0], p.Units[1] = p.Units[1], p.Units[0]
	dtoWithCat := ToProductDTO(p)
	if dtoWithCat.KategoriID == nil || *dtoWithCat.KategoriID != "7" {
		t.Errorf("kategoriId = %v, ingin \"7\"", dtoWithCat.KategoriID)
	}
	if dtoWithCat.KategoriNama == nil || *dtoWithCat.KategoriNama != "Sembako" {
		t.Errorf("kategoriNama = %v, ingin \"Sembako\"", dtoWithCat.KategoriNama)
	}
	if len(dtoWithCat.Satuan) != 2 || dtoWithCat.Satuan[0].ID != "101" || dtoWithCat.Satuan[1].ID != "102" {
		t.Errorf("urutan satuan harus menurut conversion_to_base ASC lalu product_units.id ASC, dapat %+v", dtoWithCat.Satuan)
	}
}

func TestSortProductUnitsAndToProductDTOOrder(t *testing.T) {
	units := []product.ProductUnit{
		// Input acak: konversi valid, seri konversi, nol, dan negatif.
		{ID: 50, Unit: unit.Unit{Name: "negatif-baru"}, ConversionToBase: decimal.RequireFromString("-1"), SellPrice: uintPtr(1000), IsActive: true},
		{ID: 30, Unit: unit.Unit{Name: "5 kg"}, ConversionToBase: decimal.RequireFromString("5"), SellPrice: uintPtr(130000), IsActive: true},
		{ID: 40, Unit: unit.Unit{Name: "nol-baru"}, ConversionToBase: decimal.Zero, SellPrice: uintPtr(2000), IsActive: true},
		{ID: 25, Unit: unit.Unit{Name: "2 kg-b"}, ConversionToBase: decimal.RequireFromString("2"), SellPrice: uintPtr(56000), IsActive: true},
		{ID: 15, Unit: unit.Unit{Name: "3 kg"}, ConversionToBase: decimal.RequireFromString("3"), SellPrice: uintPtr(80000), IsActive: true},
		{ID: 35, Unit: unit.Unit{Name: "nol-lama"}, ConversionToBase: decimal.Zero, SellPrice: uintPtr(3000), IsActive: true},
		{ID: 20, Unit: unit.Unit{Name: "2 kg-a"}, ConversionToBase: decimal.RequireFromString("2"), SellPrice: uintPtr(55000), IsActive: true},
		{ID: 10, Unit: unit.Unit{Name: "1 kg"}, ConversionToBase: decimal.RequireFromString("1"), SellPrice: uintPtr(28000), IsBaseUnit: true, IsActive: true},
		{ID: 45, Unit: unit.Unit{Name: "negatif-lama"}, ConversionToBase: decimal.RequireFromString("-1"), SellPrice: uintPtr(4000), IsActive: true},
	}

	// Harapan konsisten dengan SQL:
	// ORDER BY (conversion_to_base IS NULL OR conversion_to_base <= 0) ASC, conversion_to_base ASC, id ASC
	// Valid (> 0): 1 (id 10), 2 (id 20), 2 (id 25), 3 (id 15), 5 (id 30)
	// Tidak valid (<= 0): -1 (id 45), -1 (id 50), 0 (id 35), 0 (id 40)
	wantIDs := []string{"10", "20", "25", "15", "30", "45", "50", "35", "40"}

	// 1. Uji helper sortProductUnits secara langsung.
	copied := make([]product.ProductUnit, len(units))
	copy(copied, units)
	sortProductUnits(copied)
	if len(copied) != len(wantIDs) {
		t.Fatalf("len(sorted) = %d, ingin %d", len(copied), len(wantIDs))
	}
	for i, want := range wantIDs {
		got := formatUintID(copied[i].ID)
		if got != want {
			t.Errorf("sortProductUnits[%d].ID = %q, ingin %q", i, got, want)
		}
	}

	// 2. Uji ToProductDTO memakai urutan yang sama.
	p := product.Product{
		ID:    1,
		Name:  "Telur",
		Stock: decimal.RequireFromString("10"),
		Units: units,
	}
	dto := ToProductDTO(p)
	if len(dto.Satuan) != len(wantIDs) {
		t.Fatalf("len(satuan) = %d, ingin %d", len(dto.Satuan), len(wantIDs))
	}
	for i, want := range wantIDs {
		if dto.Satuan[i].ID != want {
			t.Errorf("satuan[%d].ID = %q, ingin %q", i, dto.Satuan[i].ID, want)
		}
	}
}

func formatUintID(id uint) string {
	b, _ := json.Marshal(id)
	return string(b)
}

func TestParseProductListQuery(t *testing.T) {
	makeGetter := func(vals map[string]string) func(string) string {
		return func(k string) string { return vals[k] }
	}

	q, invalid := ParseProductListQuery(makeGetter(map[string]string{}))
	if invalid || q.Page != DefaultPage || q.PerPage != DefaultPerPage || q.CategoryID != nil || q.Query != "" || q.Sort != SortTerlaris {
		t.Errorf("default query tidak sesuai: %+v invalid=%v", q, invalid)
	}

	q, invalid = ParseProductListQuery(makeGetter(map[string]string{
		"hal":      "-5",
		"per_hal":  "999",
		"kategori": "semua",
		"q":        "  beras  ",
		"urut":     "acak",
	}))
	if invalid || q.Page != 1 || q.PerPage != MaxPerPage || q.CategoryID != nil || q.Query != "beras" || q.Sort != SortRelevansi {
		t.Errorf("sanitasi query dengan q terisi tidak sesuai: %+v invalid=%v", q, invalid)
	}

	q, invalid = ParseProductListQuery(makeGetter(map[string]string{
		"urut": "acak",
	}))
	if invalid || q.Query != "" || q.Sort != SortTerlaris {
		t.Errorf("sanitasi query dengan q kosong harus tetap default terlaris: %+v invalid=%v", q, invalid)
	}

	q, invalid = ParseProductListQuery(makeGetter(map[string]string{
		"q":    "roma",
		"urut": "termurah",
	}))
	if invalid || q.Query != "roma" || q.Sort != SortTermurah {
		t.Errorf("urut eksplisit saat q terisi harus dipakai: %+v invalid=%v", q, invalid)
	}

	q, invalid = ParseProductListQuery(makeGetter(map[string]string{
		"urut": "relevansi",
	}))
	if invalid || q.Query != "" || q.Sort != SortRelevansi {
		t.Errorf("urut=relevansi harus diterima daftar putih: %+v invalid=%v", q, invalid)
	}

	q, invalid = ParseProductListQuery(makeGetter(map[string]string{
		"hal":      "3",
		"per_hal":  "12",
		"kategori": "5",
		"urut":     "termurah",
	}))
	if invalid || q.Page != 3 || q.PerPage != 12 || q.CategoryID == nil || *q.CategoryID != 5 || q.Sort != SortTermurah {
		t.Errorf("query valid tidak sesuai: %+v invalid=%v", q, invalid)
	}

	_, invalid = ParseProductListQuery(makeGetter(map[string]string{"kategori": "bukan-angka"}))
	if !invalid {
		t.Errorf("kategori non-numerik harus mengembalikan invalidCategory=true")
	}
}

func TestBuildWordPrefixLikePatterns(t *testing.T) {
	tests := []struct {
		name           string
		input          string
		wantStartsWith string
		wantWordPrefix string
		wantOK         bool
	}{
		{
			name:   "kosong",
			input:  "",
			wantOK: false,
		},
		{
			name:   "spasi saja",
			input:  "   \t  ",
			wantOK: false,
		},
		{
			name:           "huruf besar dan kecil",
			input:          "Ro",
			wantStartsWith: "ro%",
			wantWordPrefix: "% ro%",
			wantOK:         true,
		},
		{
			name:           "spasi di tepi dan kapital",
			input:          "  ROMA Kelapa  ",
			wantStartsWith: "roma kelapa%",
			wantWordPrefix: "% roma kelapa%",
			wantOK:         true,
		},
		{
			name:           "escape persen",
			input:          "100%",
			wantStartsWith: `100\%%`,
			wantWordPrefix: `% 100\%%`,
			wantOK:         true,
		},
		{
			name:           "escape underscore",
			input:          "A_B",
			wantStartsWith: `a\_b%`,
			wantWordPrefix: `% a\_b%`,
			wantOK:         true,
		},
		{
			name:           "escape backslash",
			input:          `a\b`,
			wantStartsWith: `a\\b%`,
			wantWordPrefix: `% a\\b%`,
			wantOK:         true,
		},
		{
			name:           "escape gabungan wildcard dan backslash",
			input:          `  50%_X\Y  `,
			wantStartsWith: `50\%\_x\\y%`,
			wantWordPrefix: `% 50\%\_x\\y%`,
			wantOK:         true,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			gotStartsWith, gotWordPrefix, gotOK := buildWordPrefixLikePatterns(tc.input)
			if gotOK != tc.wantOK || gotStartsWith != tc.wantStartsWith || gotWordPrefix != tc.wantWordPrefix {
				t.Errorf("buildWordPrefixLikePatterns(%q) = (%q, %q, %v), ingin (%q, %q, %v)",
					tc.input, gotStartsWith, gotWordPrefix, gotOK, tc.wantStartsWith, tc.wantWordPrefix, tc.wantOK)
			}
		})
	}
}

type stubRepo struct {
	categories []CategoryDTO
	products   []product.Product
	total      int64
	product    *product.Product
	err        error
}

func (s *stubRepo) ListCategories() ([]CategoryDTO, error) {
	return s.categories, s.err
}

func (s *stubRepo) ListProducts(ProductListQuery) ([]product.Product, int64, error) {
	return s.products, s.total, s.err
}

func (s *stubRepo) GetProductByID(uint) (*product.Product, error) {
	if s.err != nil {
		return nil, s.err
	}
	if s.product == nil {
		return nil, ErrNotFound
	}
	return s.product, nil
}

func TestHandlersCacheAndEdgeCases(t *testing.T) {
	gin.SetMode(gin.TestMode)

	r := gin.New()
	h := NewHandlerWithRepo(&stubRepo{
		categories: nil,
		products:   nil,
		total:      30,
	})
	g := r.Group("/api/public")
	g.GET("/categories", h.GetCategories)
	g.GET("/products", h.GetProducts)
	g.GET("/products/:id", h.GetProductByID)

	t.Run("categories kosong mengembalikan array kosong dan Cache-Control", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/categories", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		if got := w.Header().Get("Cache-Control"); got != CacheControlCategories {
			t.Errorf("Cache-Control = %q, ingin %q", got, CacheControlCategories)
		}
		if w.Body.String() != "[]" {
			t.Errorf("body = %q, ingin \"[]\"", w.Body.String())
		}
	})

	t.Run("halaman di luar rentang mengembalikan items array kosong dan total benar", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/products?hal=99&per_hal=24", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		if got := w.Header().Get("Cache-Control"); got != CacheControlProducts {
			t.Errorf("Cache-Control = %q, ingin %q", got, CacheControlProducts)
		}
		want := `{"items":[],"total":30}`
		if w.Body.String() != want {
			t.Errorf("body = %q, ingin %q", w.Body.String(), want)
		}
	})

	t.Run("kategori non-numerik mengembalikan hasil kosong", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/products?kategori=abc", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		if w.Body.String() != `{"items":[],"total":0}` {
			t.Errorf("body = %q, ingin empty paginated response", w.Body.String())
		}
	})

	t.Run("detail produk id tidak valid mengembalikan 404", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/products/abc", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusNotFound {
			t.Fatalf("status = %d, ingin 404", w.Code)
		}
	})

	t.Run("detail produk tidak ditemukan mengembalikan 404", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/public/products/999", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusNotFound {
			t.Fatalf("status = %d, ingin 404", w.Code)
		}
	})
}
