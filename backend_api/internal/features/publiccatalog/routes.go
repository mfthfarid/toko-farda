package publiccatalog

import "github.com/gin-gonic/gin"

func RegisterRoutes(rg *gin.RouterGroup) {
	handler := NewHandler()

	rg.GET("/categories", handler.GetCategories)
	rg.GET("/products", handler.GetProducts)
	rg.GET("/products/:id", handler.GetProductByID)
}