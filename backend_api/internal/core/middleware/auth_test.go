package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func signHS256(t *testing.T, secret string, userID uint) string {
	t.Helper()
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(time.Hour).Unix(),
	})
	s, err := tok.SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("gagal sign token: %v", err)
	}
	return s
}

func newProtectedTestRouter() *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(CORSMiddleware())
	g := r.Group("/api")
	g.Use(AuthMiddleware(), CSRFMiddleware())
	g.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"user_id":     c.MustGet("user_id"),
			"auth_source": c.MustGet("auth_source"),
		})
	})
	g.POST("/mutate", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"user_id":     c.MustGet("user_id"),
			"auth_source": c.MustGet("auth_source"),
		})
	})
	return r
}

func TestAuthMiddlewareAndCSRF(t *testing.T) {
	const secret = "test-secret-auth-middleware"
	t.Setenv("JWT_SECRET", secret)
	t.Setenv("CORS_ALLOWED_ORIGINS", "https://tokofarda.example,http://localhost:5173")

	token := signHS256(t, secret, 42)
	r := newProtectedTestRouter()

	t.Run("tanpa token ditolak 401", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/ping", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin 401", w.Code)
		}
	})

	t.Run("Bearer diterima tanpa CSRF untuk mutasi", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.Header.Set("Authorization", "Bearer "+token)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200; body=%s", w.Code, w.Body.String())
		}
	})

	t.Run("header Authorization rusak tidak fallback ke cookie", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/ping", nil)
		req.Header.Set("Authorization", "Token salah")
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin 401", w.Code)
		}
	})

	t.Run("JWT alg none ditolak 401", func(t *testing.T) {
		noneTok := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.MapClaims{
			"user_id": 42,
			"exp":     time.Now().Add(time.Hour).Unix(),
		})
		s, err := noneTok.SignedString(jwt.UnsafeAllowNoneSignatureType)
		if err != nil {
			t.Fatalf("gagal membuat token none: %v", err)
		}
		req := httptest.NewRequest(http.MethodGet, "/api/ping", nil)
		req.Header.Set("Authorization", "Bearer "+s)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("status = %d, ingin 401", w.Code)
		}
	})

	t.Run("cookie GET diizinkan tanpa CSRF", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/ping", nil)
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
	})

	t.Run("cookie POST tanpa Origin ditolak 403", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "csrf-123"})
		req.Header.Set(CSRFHeaderName, "csrf-123")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin 403", w.Code)
		}
	})

	t.Run("cookie POST dengan Origin asing ditolak 403", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.Host = "tokofarda.example"
		req.Header.Set("Origin", "https://evil.example")
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "csrf-123"})
		req.Header.Set(CSRFHeaderName, "csrf-123")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin 403", w.Code)
		}
	})

	t.Run("cookie POST tanpa header CSRF ditolak 403", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.Host = "tokofarda.example"
		req.Header.Set("Origin", "https://tokofarda.example")
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "csrf-123"})
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin 403", w.Code)
		}
	})

	t.Run("cookie POST dengan CSRF tidak cocok ditolak 403", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.Host = "tokofarda.example"
		req.Header.Set("Origin", "https://tokofarda.example")
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "csrf-123"})
		req.Header.Set(CSRFHeaderName, "csrf-salah")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin 403", w.Code)
		}
	})

	t.Run("cookie POST dengan Origin same-host dan CSRF cocok diizinkan 200", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.Host = "tokofarda.local"
		req.Header.Set("Origin", "https://tokofarda.local")
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "csrf-123"})
		req.Header.Set(CSRFHeaderName, "csrf-123")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200; body=%s", w.Code, w.Body.String())
		}
	})

	t.Run("cookie POST dengan Origin allowlist dev dan CSRF cocok diizinkan 200", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/mutate", nil)
		req.Host = "localhost:8080"
		req.Header.Set("Origin", "http://localhost:5173")
		req.AddCookie(&http.Cookie{Name: SessionCookieName, Value: token})
		req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "csrf-dev"})
		req.Header.Set(CSRFHeaderName, "csrf-dev")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200; body=%s", w.Code, w.Body.String())
		}
	})
}

func TestCORSMiddleware(t *testing.T) {
	t.Setenv("CORS_ALLOWED_ORIGINS", "http://localhost:5173, *")
	r := newProtectedTestRouter()

	t.Run("origin allowlist mendapat echo origin dan Allow-Credentials", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodOptions, "/api/ping", nil)
		req.Header.Set("Origin", "http://localhost:5173")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusNoContent {
			t.Fatalf("status = %d, ingin 204", w.Code)
		}
		if got := w.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:5173" {
			t.Fatalf("Allow-Origin = %q, ingin http://localhost:5173", got)
		}
		if got := w.Header().Get("Access-Control-Allow-Credentials"); got != "true" {
			t.Fatalf("Allow-Credentials = %q, ingin true", got)
		}
		if got := w.Header().Get("Vary"); got != "Origin" {
			t.Fatalf("Vary = %q, ingin Origin", got)
		}
	})

	t.Run("origin asing dan bintang tidak mendapat Allow-Origin", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodOptions, "/api/ping", nil)
		req.Header.Set("Origin", "https://evil.example")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusForbidden {
			t.Fatalf("status = %d, ingin 403", w.Code)
		}
		if got := w.Header().Get("Access-Control-Allow-Origin"); got != "" {
			t.Fatalf("Allow-Origin seharusnya kosong, dapat %q", got)
		}
	})
}
