package main

import (
	"log"
	"os"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/config"
)

func main() {
	config.ConnectDB()

	r := core.SetupRouter()
	core.StartScheduler()	

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("🚀 Server jalan di port", port)
	r.Run(":" + port)
}