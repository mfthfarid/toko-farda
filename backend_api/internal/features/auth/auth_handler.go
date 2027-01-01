package auth

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/core/middleware"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/validator"
)

type AuthHandler struct {
	authService *AuthService
}

func NewAuthHandler() *AuthHandler {
	return &AuthHandler{authService: NewAuthService()}
}

func isWebClient(c *gin.Context) bool {
	return c.GetHeader("X-Client-Type") == "web"
}

func setSessionCookies(c *gin.Context, jwtToken string) error {
	csrfToken, err := middleware.GenerateCSRFToken()
	if err != nil {
		return err
	}

	secure := middleware.IsCookieSecure()
	maxAge := middleware.WebSessionMaxAgeSeconds()

	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.SessionCookieName, jwtToken, maxAge, "/", "", secure, true)
	c.SetCookie(middleware.CSRFCookieName, csrfToken, maxAge, "/", "", secure, false)
	return nil
}

func clearSessionCookies(c *gin.Context) {
	secure := middleware.IsCookieSecure()
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.SessionCookieName, "", -1, "/", "", secure, true)
	c.SetCookie(middleware.CSRFCookieName, "", -1, "/", "", secure, false)
}

func (h *AuthHandler) Register(c *gin.Context) {
	var input RegisterInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"errors": validator.FormatValidationError(err)})
		return
	}

	web := isWebClient(c)
	ttl := middleware.DefaultBearerTTL
	if web {
		ttl = time.Duration(middleware.WebSessionMaxAgeSeconds()) * time.Second
	}

	u, token, err := h.authService.Register(input, ttl)
	if err != nil {
		if errors.Is(err, ErrConflict) {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if web {
		if err := setSessionCookies(c, token); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membuat sesi"})
			return
		}
		c.JSON(http.StatusCreated, gin.H{"user": u})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"token": token, "user": u})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var input LoginInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"errors": validator.FormatValidationError(err)})
		return
	}

	identifier := strings.TrimSpace(input.Identifier)
	if identifier == "" {
		identifier = strings.TrimSpace(input.Email)
	}
	if identifier == "" {
		c.JSON(http.StatusBadRequest, gin.H{"errors": gin.H{"identifier": "email atau nomor WhatsApp wajib diisi"}})
		return
	}

	web := isWebClient(c)
	ttl := middleware.DefaultBearerTTL
	if web {
		ttl = time.Duration(middleware.WebSessionMaxAgeSeconds()) * time.Second
	}

	u, token, err := h.authService.Login(identifier, input.Password, ttl)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	if web {
		if err := setSessionCookies(c, token); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membuat sesi"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"user": u})
		return
	}

	// Kontrak lama mobile_app tetap tidak berubah.
	c.JSON(http.StatusOK, gin.H{"token": token})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	clearSessionCookies(c)
	c.JSON(http.StatusOK, gin.H{"message": "Berhasil keluar"})
}

func (h *AuthHandler) GetCSRF(c *gin.Context) {
	if existing, err := c.Cookie(middleware.CSRFCookieName); err == nil && existing != "" {
		c.JSON(http.StatusOK, gin.H{"csrfToken": existing})
		return
	}

	csrfToken, err := middleware.GenerateCSRFToken()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal membuat token CSRF"})
		return
	}

	secure := middleware.IsCookieSecure()
	maxAge := middleware.WebSessionMaxAgeSeconds()
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.CSRFCookieName, csrfToken, maxAge, "/", "", secure, false)
	c.JSON(http.StatusOK, gin.H{"csrfToken": csrfToken})
}

func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var input ForgotPasswordInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"errors": validator.FormatValidationError(err)})
		return
	}

	if err := h.authService.ForgotPassword(input.Email); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Kode OTP telah dikirim ke email Anda"})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var input ResetPasswordInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"errors": validator.FormatValidationError(err)})
		return
	}

	if err := h.authService.ResetPassword(input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Password berhasil direset, silakan login dengan password baru"})
}
