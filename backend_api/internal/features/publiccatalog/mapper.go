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
	sort.Slice(activeUnits, func(i, j int) bool {
		return activeUnits[i].ID < activeUnits[j].ID
	})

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
