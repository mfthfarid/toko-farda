package notification

import (
	"fmt"
	"log"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/pushnotification"
)

func colorForType(notifType string) string {
	switch notifType {
	case "stock_out":
		return "#F44336"
	case "safety_stock":
		return "#DC2626" 
	case "reorder_point":
		return "#F59E0B"
	case "stock_low":
		return "#FFC107"
	case "reorder_needed":
		return "#FF9800"
	default:
		return "" // warna default aplikasi
	}
}

type Service struct {
	repo *Repository
}

func NewService() *Service {
	return &Service{repo: &Repository{}}
}

func (s *Service) RegisterToken(userID uint, token string) error {
	return s.repo.SaveToken(userID, token)
}

func (s *Service) GetAll() ([]Notification, error) {
	return s.repo.FindAll()
}

func (s *Service) MarkAsRead(id uint) error {
	return s.repo.MarkAsRead(id)
}

func (s *Service) CountUnread() (int64, error) {
	return s.repo.CountUnread()
}

// Broadcast mengirim notifikasi ke SEMUA device terdaftar
func (s *Service) Broadcast(title, body, notifType string) {
	if err := s.repo.CreateNotification(&Notification{
		Title: title,
		Body:  body,
		Type:  notifType,
	}); err != nil {
		log.Println("Gagal menyimpan riwayat notifikasi:", err)
	}

	tokens, err := s.repo.FindAllTokens()
	if err != nil {
		log.Println("Gagal ambil daftar token FCM:", err)
		return
	}

	color := colorForType(notifType)
	for _, t := range tokens {
		if err := pushnotification.SendToToken(t.Token, title, body, color); err != nil {
			log.Printf("Gagal kirim push ke token %s: %v (kemungkinan token sudah tidak valid, dihapus)\n", t.Token, err)
			s.repo.DeleteToken(t.Token)
		}
	}
}

// formatProductList menggabungkan nama produk jadi 1 kalimat ringkas,
func formatProductList(names []string) string {
	switch len(names) {
	case 0:
		return ""
	case 1:
		return names[0]
	case 2:
		return names[0] + " dan " + names[1]
	default:
		return fmt.Sprintf("%s, %s, dan %d lainnya", names[0], names[1], len(names)-2)
	}
}

type stockAlert struct {
	title     string
	body      string
	notifType string
}

// buildStockAlerts menyusun notifikasi stok habis dan stok menipis.
func buildStockAlerts(outOfStock, lowStock []string) []stockAlert {
	var alerts []stockAlert
	if len(outOfStock) > 0 {
		alerts = append(alerts, stockAlert{
			title:     "⛔ Stok Habis",
			body:      fmt.Sprintf("Stok %s habis!", formatProductList(outOfStock)),
			notifType: "stock_out",
		})
	}
	if len(lowStock) > 0 {
		alerts = append(alerts, stockAlert{
			title:     "⚠️ Stok Menipis",
			body:      fmt.Sprintf("Stok %s hampir habis.", formatProductList(lowStock)),
			notifType: "stock_low",
		})
	}
	return alerts
}

// CheckStockAndNotify mengirim notifikasi stok habis dan stok menipis.
func (s *Service) CheckStockAndNotify() {
	alertRepo := &StockAlertRepository{}

	outOfStock, err := alertRepo.GetOutOfStock()
	if err != nil {
		outOfStock = nil
	}
	lowStock, err := alertRepo.GetLowStock()
	if err != nil {
		lowStock = nil
	}

	for _, alert := range buildStockAlerts(outOfStock, lowStock) {
		s.Broadcast(alert.title, alert.body, alert.notifType)
	}
}

func (s *Service) NotifyReorderNeeded(names []string) {
	body := fmt.Sprintf("%s sudah di bawah titik pemesanan ulang, segera restok.", formatProductList(names))
	s.Broadcast("📦 Perlu Pemesanan Ulang", body, "reorder_needed")
}