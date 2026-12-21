package core

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/middleware"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"
)

func isPublicRoute(path string) bool {
	return path == "/api/public" || strings.HasPrefix(path, "/api/public/")
}

func isCustomerAllowedRoute(path string) bool {
	return path == "/api/users/me" || strings.HasPrefix(path, "/api/users/me/")
}

func materializeRoutePath(path string) string {
	parts := strings.Split(path, "/")
	for i, part := range parts {
		if strings.HasPrefix(part, ":") || strings.HasPrefix(part, "*") {
			parts[i] = "1"
		}
	}
	return strings.Join(parts, "/")
}

func signTestToken(t *testing.T, secret string, userID uint) string {
	t.Helper()
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(time.Hour).Unix(),
	})
	s, err := token.SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("gagal menandatangani token tes: %v", err)
	}
	return s
}

func TestRouterDefaultDeny(t *testing.T) {
	gin.SetMode(gin.TestMode)
	const testSecret = "secret-tes-router"
	t.Setenv("JWT_SECRET", testSecret)

	restore := middleware.SetRoleLookupForTest(func(uint) (string, error) {
		return user.RolePelanggan, nil
	})
	t.Cleanup(restore)

	r := SetupRouter()
	pelangganToken := signTestToken(t, testSecret, 100)

	checkedProtectedRoutes := 0
	for _, route := range r.Routes() {
		if route.Path == "/auth/register" {
			t.Fatalf("rute /auth/register tidak boleh aktif sebelum B3")
		}

		if !strings.HasPrefix(route.Path, "/api") {
			continue
		}
		if isPublicRoute(route.Path) {
			continue
		}
		if isCustomerAllowedRoute(route.Path) {
			continue
		}

		checkedProtectedRoutes++
		target := materializeRoutePath(route.Path)

		t.Run("tanpa_token_"+route.Method+"_"+route.Path, func(t *testing.T) {
			req := httptest.NewRequest(route.Method, target, nil)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			if w.Code != http.StatusUnauthorized {
				t.Errorf("%s %s tanpa token: status = %d, ingin %d", route.Method, route.Path, w.Code, http.StatusUnauthorized)
			}
		})

		t.Run("pelanggan_"+route.Method+"_"+route.Path, func(t *testing.T) {
			req := httptest.NewRequest(route.Method, target, nil)
			req.Header.Set("Authorization", "Bearer "+pelangganToken)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			if w.Code != http.StatusForbidden {
				t.Errorf("%s %s dengan token pelanggan: status = %d, ingin %d", route.Method, route.Path, w.Code, http.StatusForbidden)
			}
		})
	}

	if checkedProtectedRoutes == 0 {
		t.Fatal("tidak ada rute admin di bawah /api yang diperiksa")
	}
}
