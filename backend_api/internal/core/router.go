package core

import (
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/middleware"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/adjustment"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/auth"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/category"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/dashboard"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/notification"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/prediction"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/product"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/publiccatalog"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/purchase"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/reorder"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/report"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/stockhistory"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/supplier"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/transaction"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/unit"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"

	"github.com/gin-gonic/gin"
)

func SetupRouter() *gin.Engine {
	r := gin.Default()
	r.Use(middleware.CORSMiddleware())

	auth.RegisterRoutes(r)

	// Endpoint katalog publik berada di luar grup terautentikasi.
	publiccatalog.RegisterRoutes(r.Group("/api/public"))

	protected := r.Group("/api")
	protected.Use(middleware.AuthMiddleware(), middleware.CSRFMiddleware())
	{
		// Rute pengguna terautentikasi (/api/users/me*) dikecualikan dari middleware admin.
		user.RegisterRoutes(protected.Group("/users"))

		// Default-tolak: semua rute lain di bawah /api wajib memiliki peran admin.
		admin := protected.Group("")
		admin.Use(middleware.RequireRole(user.RoleAdmin))
		{
			productGroup := admin.Group("/products")
			product.RegisterRoutes(productGroup)

			prediction.RegisterRoutes(admin)
			reorder.RegisterRoutes(admin)

			stockHistoryHandler := stockhistory.NewHandler()
			productGroup.GET("/:id/stock-history", stockHistoryHandler.GetHistory)

			notification.RegisterRoutes(admin.Group("/notifications"))
			category.RegisterRoutes(admin.Group("/categories"))
			unit.RegisterRoutes(admin.Group("/units"))
			supplier.RegisterRoutes(admin.Group("/suppliers"))
			purchase.RegisterRoutes(admin.Group("/purchases"))
			transaction.RegisterRoutes(admin.Group("/transactions"))
			dashboard.RegisterRoutes(admin.Group("/dashboard"))
			report.RegisterRoutes(admin.Group("/reports"))
			adjustment.RegisterRoutes(admin.Group("/stock-adjustments"))
		}
	}

	return r
}