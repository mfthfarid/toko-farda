package middleware

import (
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

const (
	SessionCookieName = "farda_session"
	CSRFCookieName    = "farda_csrf"
	CSRFHeaderName    = "X-CSRF-Token"

	AuthSourceBearer = "bearer"
	AuthSourceCookie = "cookie"

	DefaultWebSessionMaxAge = 7 * 24 * time.Hour
	DefaultBearerTTL        = 24 * time.Hour
)

// IsCookieSecure menentukan atribut Secure pada cookie.
// Default aman: true bila GIN_MODE=release, false di mode dev kecuali disetel lewat env COOKIE_SECURE.
func IsCookieSecure() bool {
	if raw := strings.TrimSpace(strings.ToLower(os.Getenv("COOKIE_SECURE"))); raw != "" {
		return raw == "true" || raw == "1"
	}
	return gin.Mode() == gin.ReleaseMode
}

// WebSessionMaxAgeSeconds membaca umur cookie sesi web dari env COOKIE_MAX_AGE_SECONDS.
// Nilai bawaan: 7 hari (604800 detik).
func WebSessionMaxAgeSeconds() int {
	if raw := strings.TrimSpace(os.Getenv("COOKIE_MAX_AGE_SECONDS")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 {
			return n
		}
	}
	return int(DefaultWebSessionMaxAge / time.Second)
}

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		var tokenString string
		var authSource string

		authHeader := c.GetHeader("Authorization")
		if authHeader != "" {
			if !strings.HasPrefix(authHeader, "Bearer ") {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid Authorization format"})
				return
			}
			tokenString = strings.TrimPrefix(authHeader, "Bearer ")
			if tokenString == "" {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid Authorization format"})
				return
			}
			authSource = AuthSourceBearer
		} else if cookieToken, err := c.Cookie(SessionCookieName); err == nil && cookieToken != "" {
			tokenString = cookieToken
			authSource = AuthSourceCookie
		} else {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Tidak terautentikasi"})
			return
		}

		token, err := jwt.Parse(tokenString, func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrTokenSignatureInvalid
			}
			return []byte(os.Getenv("JWT_SECRET")), nil
		})

		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
			return
		}

		userIDFloat, ok := claims["user_id"].(float64) // JWT selalu decode angka jadi float64
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token tidak memiliki user_id"})
			return
		}

		c.Set("user_id", uint(userIDFloat))
		c.Set("auth_source", authSource)
		c.Next()
	}
}
