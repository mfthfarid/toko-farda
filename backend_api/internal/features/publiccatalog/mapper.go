package publiccatalog

import (
	"sort"
	"strconv"
	"strings"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"github.com/shopspring/decimal"
)

// CalculateUnitStock menghitung stok tersedia per satuan dari stok dasar
// dibagi conversion_to_base memakai decimal, selalu dibulatkan ke bawah
// (termasuk untuk satuan dasar).
func CalculateUnitStock(stock, conversionToBase decimal.Decimal) int64 {
	if stock.LessThanOrEqual(decimal.Zero) || conversionToBase.LessThanOrEqual(decimal.Zero) {
		return 0
	}
	qty := stock.Div(conversionToBase).Floor().IntPart()
	if qty < 0 {
		return 0
	}
	return qty
}

// IsLowStock bernilai true bila stok tersedia lebih dari 0 dan tidak melebihi LowStockThreshold.
func IsLowStock(stok int64) bool {
	return stok > 0 && stok <= LowStockThreshold
}

// productUnitLess membandingkan dua satuan sesuai aturan urutan satuan katalog
// publik (konsisten dengan productUnitOrderSQL):
//  1. conversion_to_base valid (> 0) lebih dulu daripada tidak valid (<= 0).
//  2. conversion_to_base menaik.
//  3. id menaik.
func productUnitLess(a, b product.ProductUnit) bool {
	aInvalid := a.ConversionToBase.LessThanOrEqual(decimal.Zero)
	bInvalid := b.ConversionToBase.LessThanOrEqual(decimal.Zero)
	if aInvalid != bInvalid {
		return !aInvalid
	}
	if cmp := a.ConversionToBase.Cmp(b.ConversionToBase); cmp != 0 {
		return cmp < 0
	}
	return a.ID < b.ID
}

// sortProductUnits mengurutkan slice product_units di tempat mengikuti productUnitLess.
func sortProductUnits(units []product.ProductUnit) {
	sort.Slice(units, func(i, j int) bool {
		return productUnitLess(units[i], units[j])
	})
}

func ToProductDTO(p product.Product) ProductDTO {
	p.PopulatePhotoURLs()

	dto := ProductDTO{
		ID:               strconv.FormatUint(uint64(p.ID), 10),
		Nama:             p.Name,
		FotoURL:          p.PhotoURL,
		FotoThumbnailURL: p.PhotoThumbnailURL,
		FotoDetailURL:    p.PhotoDetailURL,
		Satuan:           make([]ProductUnitDTO, 0, len(p.Units)),
	}

	if p.Description != nil && strings.TrimSpace(*p.Description) != "" {
		desc := *p.Description
		dto.Deskripsi = &desc
	}

	if p.IDKategori != nil {
		idStr := strconv.FormatUint(uint64(*p.IDKategori), 10)
		dto.KategoriID = &idStr
	}
	if p.Kategori != nil {
		nama := p.Kategori.Name
		dto.KategoriNama = &nama
	}

	activeUnits := make([]product.ProductUnit, 0, len(p.Units))
	for _, u := range p.Units {
		if !u.IsActive || u.SellPrice == nil {
			continue
		}
		activeUnits = append(activeUnits, u)
	}
	sortProductUnits(activeUnits)

	for _, u := range activeUnits {
		stok := CalculateUnitStock(p.Stock, u.ConversionToBase)
		dto.Satuan = append(dto.Satuan, ProductUnitDTO{
			ID:         strconv.FormatUint(uint64(u.ID), 10),
			Label:      u.Unit.Name,
			Harga:      *u.SellPrice,
			Stok:       stok,
			Menipis:    IsLowStock(stok),
			IsBaseUnit: u.IsBaseUnit,
		})
	}

	return dto
}

func escapeLikePattern(s string) string {
	s = strings.ReplaceAll(s, `\`, `\\`)
	s = strings.ReplaceAll(s, `%`, `\%`)
	s = strings.ReplaceAll(s, `_`, `\_`)
	return s
}

// buildWordPrefixLikePatterns membentuk pola LIKE untuk pencocokan awalan kata
// pada nama produk (diawali q atau memuat kata berawalan q), tidak peka huruf
// besar-kecil. Mengembalikan ok=false bila q kosong setelah di-trim.
func buildWordPrefixLikePatterns(q string) (startsWith, wordPrefix string, ok bool) {
	trimmed := strings.ToLower(strings.TrimSpace(q))
	if trimmed == "" {
		return "", "", false
	}
	escaped := escapeLikePattern(trimmed)
	return escaped + "%", "% " + escaped + "%", true
}
