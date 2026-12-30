package publiccatalog

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	repo Repository
}

func NewHandler() *Handler {
	return &Handler{repo: NewGormRepository()}
}

func NewHandlerWithRepo(repo Repository) *Handler {
	return &Handler{repo: repo}
}

// ParseProductListQuery membersihkan dan memvalidasi parameter query katalog publik.
// Mengembalikan invalidCategory=true bila nilai kategori diisi tetapi bukan ID numerik valid.
func ParseProductListQuery(getParam func(string) string) (q ProductListQuery, invalidCategory bool) {
	page := DefaultPage
	if rawHal := strings.TrimSpace(getParam("hal")); rawHal != "" {
		if parsed, err := strconv.Atoi(rawHal); err == nil && parsed >= 1 {
			page = parsed
		}
	}

	perPage := DefaultPerPage
	if rawPerHal := strings.TrimSpace(getParam("per_hal")); rawPerHal != "" {
		if parsed, err := strconv.Atoi(rawPerHal); err == nil && parsed >= 1 {
			if parsed > MaxPerPage {
				perPage = MaxPerPage
			} else {
				perPage = parsed
			}
		}
	}

	var categoryID *uint
	if rawKategori := strings.TrimSpace(getParam("kategori")); rawKategori != "" && rawKategori != "semua" {
		parsed, err := strconv.ParseUint(rawKategori, 10, 64)
		if err != nil || parsed == 0 {
			return ProductListQuery{
				Page:    page,
				PerPage: perPage,
				Sort:    SortTerlaris,
			}, true
		}
		cid := uint(parsed)
		categoryID = &cid
	}

	search := strings.TrimSpace(getParam("q"))
	if utf8.RuneCountInString(search) > maxSearchRunes {
		search = string([]rune(search)[:maxSearchRunes])
	}

	sort := SortTerlaris
	if search != "" {
		sort = SortRelevansi
	}
	switch strings.TrimSpace(getParam("urut")) {
	case SortTermurah:
		sort = SortTermurah
	case SortTermahal:
		sort = SortTermahal
	case SortTerbaru:
		sort = SortTerbaru
	case SortTerlaris:
		sort = SortTerlaris
	case SortRelevansi:
		sort = SortRelevansi
	}

	return ProductListQuery{
		Page:       page,
		PerPage:    perPage,
		CategoryID: categoryID,
		Query:      search,
		Sort:       sort,
	}, false
}

func (h *Handler) GetCategories(c *gin.Context) {
	items, err := h.repo.ListCategories()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memuat kategori"})
		return
	}
	if items == nil {
		items = []CategoryDTO{}
	}

	c.Header("Cache-Control", CacheControlCategories)
	c.JSON(http.StatusOK, items)
}

func (h *Handler) GetProducts(c *gin.Context) {
	query, invalidCategory := ParseProductListQuery(c.Query)
	if invalidCategory {
		c.Header("Cache-Control", CacheControlProducts)
		c.JSON(http.StatusOK, PaginatedProductsResponse{
			Items: []ProductDTO{},
			Total: 0,
		})
		return
	}

	products, total, err := h.repo.ListProducts(query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memuat daftar produk"})
		return
	}

	items := make([]ProductDTO, 0, len(products))
	for _, p := range products {
		items = append(items, ToProductDTO(p))
	}

	c.Header("Cache-Control", CacheControlProducts)
	c.JSON(http.StatusOK, PaginatedProductsResponse{
		Items: items,
		Total: total,
	})
}

func (h *Handler) GetProductByID(c *gin.Context) {
	rawID := strings.TrimSpace(c.Param("id"))
	parsedID, err := strconv.ParseUint(rawID, 10, 64)
	if err != nil || parsedID == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Produk tidak ditemukan"})
		return
	}

	p, err := h.repo.GetProductByID(uint(parsedID))
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Produk tidak ditemukan"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memuat detail produk"})
		return
	}

	c.Header("Cache-Control", CacheControlProducts)
	c.JSON(http.StatusOK, ToProductDTO(*p))
}
