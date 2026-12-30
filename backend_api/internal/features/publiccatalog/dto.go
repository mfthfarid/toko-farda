package publiccatalog

const (
	// LowStockThreshold adalah ambang tunggal stok menipis (inklusif) di server,
	// disamakan dengan konstanta LOW_STOCK_THRESHOLD di web_app.
	LowStockThreshold int64 = 5

	DefaultPage    = 1
	DefaultPerPage = 24
	MaxPerPage     = 100

	CacheControlProducts   = "public, max-age=10, stale-while-revalidate=30"
	CacheControlCategories = "public, max-age=60, stale-while-revalidate=120"

	SortTerlaris  = "terlaris"
	SortTermurah  = "termurah"
	SortTermahal  = "termahal"
	SortTerbaru   = "terbaru"
	SortRelevansi = "relevansi"

	maxSearchRunes = 100
)

type CategoryDTO struct {
	ID           string `json:"id"`
	Nama         string `json:"nama"`
	JumlahProduk int64  `json:"jumlahProduk"`
}

type ProductUnitDTO struct {
	ID         string `json:"id"`
	Label      string `json:"label"`
	Harga      uint   `json:"harga"`
	Stok       int64  `json:"stok"`
	Menipis    bool   `json:"menipis"`
	IsBaseUnit bool   `json:"isBaseUnit"`
}

type ProductDTO struct {
	ID               string           `json:"id"`
	Nama             string           `json:"nama"`
	Deskripsi        *string          `json:"deskripsi,omitempty"`
	FotoURL          *string          `json:"fotoUrl,omitempty"`
	FotoThumbnailURL *string          `json:"fotoThumbnailUrl,omitempty"`
	FotoDetailURL    *string          `json:"fotoDetailUrl,omitempty"`
	KategoriID       *string          `json:"kategoriId"`
	KategoriNama     *string          `json:"kategoriNama"`
	Satuan           []ProductUnitDTO `json:"satuan"`
}

type PaginatedProductsResponse struct {
	Items []ProductDTO `json:"items"`
	Total int64        `json:"total"`
}

type ProductListQuery struct {
	Page       int
	PerPage    int
	CategoryID *uint
	Query      string
	Sort       string
}
