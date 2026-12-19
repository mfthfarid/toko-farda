package middleware

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/config"
	"gorm.io/gorm"
)

// RoleLookupFunc mengambil peran pengguna berdasarkan userID dari penyimpanan data.
type RoleLookupFunc func(userID uint) (string, error)

var roleLookup RoleLookupFunc = dbRoleLookup

// SetRoleLookupForTest mengganti fungsi lookup peran sementara untuk pengujian tanpa database
// dan mengembalikan fungsi pemulih untuk dipanggil via t.Cleanup.
func SetRoleLookupForTest(fn RoleLookupFunc) func() {
	prev := roleLookup
	roleLookup = fn
	return func() {
		roleLookup = prev
	}
}

func dbRoleLookup(userID uint) (string, error) {
	if config.DB == nil {
		return "", errors.New("database belum terinisialisasi")
	}
	var row struct {
		Role string
	}
	if err := config.DB.Table("users").Select("role").Where("id = ?", userID).Take(&row).Error; err != nil {
		return "", err
	}
	return row.Role, nil
}

// RequireRole membatasi akses endpoint hanya untuk peran yang diizinkan.
// Peran dibaca dari tabel users pada setiap permintaan, bukan dari klaim JWT.
func RequireRole(allowedRoles ...string) gin.HandlerFunc {
	return RequireRoleWithLookup(func(userID uint) (string, error) {
		return roleLookup(userID)
	}, allowedRoles...)
}

// RequireRoleWithLookup menjalankan pemeriksaan peran menggunakan fungsi lookup yang diberikan.
func RequireRoleWithLookup(lookup RoleLookupFunc, allowedRoles ...string) gin.HandlerFunc {
	allowed := make(map[string]struct{}, len(allowedRoles))
	for _, r := range allowedRoles {
		allowed[r] = struct{}{}
	}

	return func(c *gin.Context) {
		val, exists := c.Get("user_id")
		if !exists {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Tidak terautentikasi"})
			return
		}
		userID, ok := val.(uint)
		if !ok || userID == 0 {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Tidak terautentikasi"})
			return
		}

		role, err := lookup(userID)
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Pengguna tidak ditemukan"})
				return
			}
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Gagal memeriksa peran pengguna"})
			return
		}

		if _, permitted := allowed[role]; !permitted {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Akses ditolak"})
			return
		}

		c.Next()
	}
}
