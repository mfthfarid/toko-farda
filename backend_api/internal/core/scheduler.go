package core

import (
	"log"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/notification"
	"github.com/robfig/cron/v3"
)

func StartScheduler() {
	c := cron.New()

	// Harian: cek stok habis dan stok menipis
	_, err := c.AddFunc("0 6 * * *", func() {
		log.Println("⏰ Menjalankan pengecekan stok harian...")
		notification.NewService().CheckStockAndNotify()
	})
	if err != nil {
		log.Println("Gagal mendaftarkan jadwal cron stok:", err)
	}

	c.Start()
	log.Println("✅ Scheduler aktif (cek stok harian 06:00)")
}