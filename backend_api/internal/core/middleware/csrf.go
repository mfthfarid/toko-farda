package middleware

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
)

// GenerateCSRFToken membuat token acak 32 byte berbasis crypto/rand (base64url).
func GenerateCSRFToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}

// isMutatingMethod menentukan apakah HTTP method dapat mengubah state.
func isMutatingMethod(method string) bool {
	switch method {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

// isAllowedOriginForCSRF memeriksa apakah header Origin cocok dengan host request
// atau salah satu origin di CORS_ALLOWED_ORIGINS.
func isAllowedOriginForCSRF(c *gin.Context, origin string) bool {
	if origin == "" {
		return false
	}
	parsed, err := url.Parse(origin)
	if err != nil || parsed.Scheme == "" || parsed.Host == "" {
		return false
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return false
	}

	// Cocok dengan daftar allowlist eksplisit dari env (mis. dev Vite).
	for _, allowed := range AllowedCORSOrigins() {
		if origin == allowed {
			return true
		}
	}

	// Cocok same-origin dengan host request.
	if strings.EqualFold(parsed.Host, c.Request.Host) {
		return true
	}

	return false
}

// CSRFMiddleware melindungi permintaan berubah-data yang terautentikasi via cookie
// menggunakan double-submit cookie (farda_csrf vs X-CSRF-Token) dan pemeriksaan Origin.
// Permintaan yang memakai Authorization: Bearer (mobile_app) dilewati.
func CSRFMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !isMutatingMethod(c.Request.Method) {
			c.Next()
			return
		}

		source, _ := c.Get("auth_source")
		if source != AuthSourceCookie {
			c.Next()
			return
		}

		origin := c.GetHeader("Origin")
		if !isAllowedOriginForCSRF(c, origin) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Asal permintaan tidak diizinkan"})
			return
		}

		cookieToken, err := c.Cookie(CSRFCookieName)
		headerToken := c.GetHeader(CSRFHeaderName)
		if err != nil || cookieToken == "" || headerToken == "" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Token CSRF tidak valid"})
			return
		}

		if subtle.ConstantTimeCompare([]byte(cookieToken), []byte(headerToken)) != 1 {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Token CSRF tidak valid"})
			return
		}

		c.Next()
	}
}
