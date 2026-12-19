package middleware

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"
	"gorm.io/gorm"
)

func makeTestJWT(t *testing.T, secret string, userID uint) string {
	t.Helper()
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(time.Hour).Unix(),
	})
	s, err := token.SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("gagal membuat JWT tes: %v", err)
	}
	return s
}

func TestRequireRole(t *testing.T) {
	gin.SetMode(gin.TestMode)
	const testSecret = "secret-tes-middleware"
	t.Setenv("JWT_SECRET", testSecret)

	t.Run("tanpa token mengembalikan 401", func(t *testing.T) {
		r := gin.New()
		r.GET("/admin", AuthMiddleware(), RequireRoleWithLookup(func(uint) (string, error) {
			return user.RoleAdmin, nil
		}, user.RoleAdmin), func(c *gin.Context) {
			c.Status(http.StatusOK)
		})

		req := httptest.NewRequest(http.MethodGet, "/admin", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusUnauthorized)
		}
	})

	t.Run("user_id tidak ada di context mengembalikan 401", func(t *testing.T) {
		r := gin.New()
		r.GET("/admin", RequireRoleWithLookup(func(uint) (string, error) {
			return user.RoleAdmin, nil
		}, user.RoleAdmin), func(c *gin.Context) {
			c.Status(http.StatusOK)
		})

		req := httptest.NewRequest(http.MethodGet, "/admin", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusUnauthorized)
		}
	})

	t.Run("pengguna tidak ditemukan di database mengembalikan 401", func(t *testing.T) {
		r := gin.New()
		r.GET("/admin", AuthMiddleware(), RequireRoleWithLookup(func(uint) (string, error) {
			return "", gorm.ErrRecordNotFound
		}, user.RoleAdmin), func(c *gin.Context) {
			c.Status(http.StatusOK)
		})

		req := httptest.NewRequest(http.MethodGet, "/admin", nil)
		req.Header.Set("Authorization", "Bearer "+makeTestJWT(t, testSecret, 99))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusUnauthorized)
		}
	})

	t.Run("query database gagal mengembalikan 500", func(t *testing.T) {
		r := gin.New()
		r.GET("/admin", AuthMiddleware(), RequireRoleWithLookup(func(uint) (string, error) {
			return "", errors.New("koneksi db putus")
		}, user.RoleAdmin), func(c *gin.Context) {
			c.Status(http.StatusOK)
		})

		req := httptest.NewRequest(http.MethodGet, "/admin", nil)
		req.Header.Set("Authorization", "Bearer "+makeTestJWT(t, testSecret, 1))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusInternalServerError {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusInternalServerError)
		}
	})

	t.Run("pelanggan ke rute admin mengembalikan 403", func(t *testing.T) {
		r := gin.New()
		r.GET("/admin", AuthMiddleware(), RequireRoleWithLookup(func(uint) (string, error) {
			return user.RolePelanggan, nil
		}, user.RoleAdmin), func(c *gin.Context) {
			c.Status(http.StatusOK)
		})

		req := httptest.NewRequest(http.MethodGet, "/admin", nil)
		req.Header.Set("Authorization", "Bearer "+makeTestJWT(t, testSecret, 2))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusForbidden)
		}
	})

	t.Run("admin ke rute admin lolos 200", func(t *testing.T) {
		r := gin.New()
		r.GET("/admin", AuthMiddleware(), RequireRoleWithLookup(func(uint) (string, error) {
			return user.RoleAdmin, nil
		}, user.RoleAdmin), func(c *gin.Context) {
			c.Status(http.StatusOK)
		})

		req := httptest.NewRequest(http.MethodGet, "/admin", nil)
		req.Header.Set("Authorization", "Bearer "+makeTestJWT(t, testSecret, 1))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusOK)
		}
	})

	t.Run("pelanggan ke /api/users/me lolos 200", func(t *testing.T) {
		r := gin.New()
		api := r.Group("/api")
		api.Use(AuthMiddleware())
		{
			api.GET("/users/me", func(c *gin.Context) {
				c.Status(http.StatusOK)
			})
		}

		req := httptest.NewRequest(http.MethodGet, "/api/users/me", nil)
		req.Header.Set("Authorization", "Bearer "+makeTestJWT(t, testSecret, 2))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin %d", w.Code, http.StatusOK)
		}
	})
}
