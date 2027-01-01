package auth

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/middleware"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/validator"
)

func TestValidatePasswordPolicy(t *testing.T) {
	if err := validator.ValidatePassword("1234567"); err == nil {
		t.Fatal("kata sandi 7 karakter harus ditolak")
	}
	if err := validator.ValidatePassword("12345678"); err != nil {
		t.Fatalf("kata sandi 8 karakter harus diterima: %v", err)
	}
	if err := validator.ValidatePassword(strings.Repeat("a", 72)); err != nil {
		t.Fatalf("kata sandi 72 byte harus diterima: %v", err)
	}
	if err := validator.ValidatePassword(strings.Repeat("a", 73)); err == nil {
		t.Fatal("kata sandi 73 byte harus ditolak")
	}
	// Multi-byte UTF-8: 25 rune emoji (~100 byte) harus ditolak karena > 72 byte.
	if err := validator.ValidatePassword(strings.Repeat("🔒", 20)); err == nil {
		t.Fatal("kata sandi > 72 byte (UTF-8 multi-byte) harus ditolak")
	}
}

func TestSessionCookieAttributesAndLogout(t *testing.T) {
	gin.SetMode(gin.TestMode)
	t.Setenv("COOKIE_SECURE", "true")
	t.Setenv("COOKIE_MAX_AGE_SECONDS", "604800")

	r := gin.New()
	RegisterRoutes(r)

	t.Run("GET /auth/csrf menyetel cookie CSRF non-HttpOnly dengan Secure dan SameSite=Lax", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/auth/csrf", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		var body struct {
			CSRFToken string `json:"csrfToken"`
		}
		if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
			t.Fatalf("gagal parse JSON: %v", err)
		}
		if body.CSRFToken == "" {
			t.Fatal("csrfToken tidak boleh kosong")
		}

		var csrfCookie *http.Cookie
		for _, ck := range w.Result().Cookies() {
			if ck.Name == middleware.CSRFCookieName {
				csrfCookie = ck
				break
			}
		}
		if csrfCookie == nil {
			t.Fatal("cookie farda_csrf tidak ditemukan")
		}
		if csrfCookie.Value != body.CSRFToken {
			t.Fatalf("nilai cookie CSRF != body csrfToken")
		}
		if csrfCookie.HttpOnly {
			t.Fatal("cookie farda_csrf tidak boleh HttpOnly agar dapat dibaca JS web")
		}
		if !csrfCookie.Secure {
			t.Fatal("cookie farda_csrf harus Secure saat COOKIE_SECURE=true")
		}
		if csrfCookie.SameSite != http.SameSiteLaxMode {
			t.Fatalf("SameSite = %v, ingin Lax", csrfCookie.SameSite)
		}
		if csrfCookie.Path != "/" {
			t.Fatalf("Path = %q, ingin /", csrfCookie.Path)
		}
	})

	t.Run("setSessionCookies menyetel farda_session HttpOnly Secure SameSite=Lax", func(t *testing.T) {
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		if err := setSessionCookies(c, "jwt-dummy"); err != nil {
			t.Fatalf("setSessionCookies gagal: %v", err)
		}
		var sess, csrf *http.Cookie
		for _, ck := range w.Result().Cookies() {
			switch ck.Name {
			case middleware.SessionCookieName:
				sess = ck
			case middleware.CSRFCookieName:
				csrf = ck
			}
		}
		if sess == nil || csrf == nil {
			t.Fatal("cookie farda_session dan farda_csrf keduanya harus disetel")
		}
		if !sess.HttpOnly || !sess.Secure || sess.SameSite != http.SameSiteLaxMode || sess.Path != "/" || sess.MaxAge != 604800 {
			t.Fatalf("atribut farda_session tidak sesuai: %+v", sess)
		}
		if csrf.HttpOnly || !csrf.Secure || csrf.SameSite != http.SameSiteLaxMode || csrf.Path != "/" || csrf.MaxAge != 604800 {
			t.Fatalf("atribut farda_csrf tidak sesuai: %+v", csrf)
		}
	})

	t.Run("POST /auth/logout menghapus cookie sesi dan CSRF", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/auth/logout", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("status = %d, ingin 200", w.Code)
		}
		found := map[string]*http.Cookie{}
		for _, ck := range w.Result().Cookies() {
			found[ck.Name] = ck
		}
		for _, name := range []string{middleware.SessionCookieName, middleware.CSRFCookieName} {
			ck := found[name]
			if ck == nil {
				t.Fatalf("cookie %s tidak ditemukan pada respons logout", name)
			}
			if ck.MaxAge >= 0 || ck.Value != "" {
				t.Fatalf("cookie %s belum dihapus: value=%q maxAge=%d", name, ck.Value, ck.MaxAge)
			}
			if !ck.Secure || ck.SameSite != http.SameSiteLaxMode || ck.Path != "/" {
				t.Fatalf("atribut penghapusan cookie %s tidak konsisten: %+v", name, ck)
			}
		}
	})
}
