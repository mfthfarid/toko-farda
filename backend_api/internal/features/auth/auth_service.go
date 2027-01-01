package auth

import (
	"errors"
	"fmt"
	"log"
	"math/rand"
	"os"
	"strings"
	"time"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/features/user"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/mailer"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/phone"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/validator"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

var (
	ErrConflict           = errors.New("nomor WhatsApp atau email sudah terdaftar")
	ErrInvalidCredentials = errors.New("nomor/email atau kata sandi salah")
)

type AuthService struct {
	userRepo          *user.UserRepository
	passwordResetRepo *PasswordResetRepository
}

func NewAuthService() *AuthService {
	return &AuthService{
		userRepo:          &user.UserRepository{},
		passwordResetRepo: &PasswordResetRepository{},
	}
}

func signJWT(userID uint, ttl time.Duration) (string, error) {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(ttl).Unix(),
	})

	tokenString, err := token.SignedString([]byte(os.Getenv("JWT_SECRET")))
	if err != nil {
		log.Println("Gagal membuat token:", err)
		return "", errors.New("internal server error")
	}
	return tokenString, nil
}

// Register mendaftarkan akun pelanggan baru. Field role tidak diterima dari klien
// dan selalu ditetapkan sebagai user.RolePelanggan.
func (s *AuthService) Register(input RegisterInput, sessionTTL time.Duration) (*user.User, string, error) {
	name := strings.TrimSpace(input.Name)
	if len([]rune(name)) < 2 || len([]rune(name)) > 100 {
		return nil, "", errors.New("nama harus 2 sampai 100 karakter")
	}

	normalizedPhone, err := phone.Normalize(input.Phone)
	if err != nil {
		return nil, "", err
	}

	if err := validator.ValidatePassword(input.Password); err != nil {
		return nil, "", err
	}

	if existing, err := s.userRepo.FindByPhone(normalizedPhone); err == nil && existing != nil {
		return nil, "", ErrConflict
	} else if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, "", errors.New("gagal memeriksa nomor WhatsApp")
	}

	var emailPtr *string
	if trimmedEmail := strings.ToLower(strings.TrimSpace(input.Email)); trimmedEmail != "" {
		if existing, err := s.userRepo.FindByEmail(trimmedEmail); err == nil && existing != nil {
			return nil, "", ErrConflict
		} else if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, "", errors.New("gagal memeriksa email")
		}
		emailPtr = &trimmedEmail
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(input.Password), 12)
	if err != nil {
		return nil, "", errors.New("gagal memproses kata sandi")
	}

	u := &user.User{
		Name:     name,
		Phone:    &normalizedPhone,
		Email:    emailPtr,
		Password: string(hashed),
		Role:     user.RolePelanggan,
	}

	if err := s.userRepo.Create(u); err != nil {
		if isDuplicateKeyError(err) {
			return nil, "", ErrConflict
		}
		return nil, "", errors.New("gagal menyimpan akun")
	}

	token, err := signJWT(u.ID, sessionTTL)
	if err != nil {
		return nil, "", err
	}

	return u, token, nil
}

func isDuplicateKeyError(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "duplicate entry") || strings.Contains(msg, "error 1062")
}

// Login menerima email atau nomor WhatsApp (identifier atau email) plus kata sandi.
func (s *AuthService) Login(identifier, password string, sessionTTL time.Duration) (*user.User, string, error) {
	raw := strings.TrimSpace(identifier)
	if raw == "" {
		return nil, "", ErrInvalidCredentials
	}

	var u *user.User
	var err error
	if strings.Contains(raw, "@") {
		u, err = s.userRepo.FindByEmail(strings.ToLower(raw))
	} else {
		normalizedPhone, normErr := phone.Normalize(raw)
		if normErr != nil {
			return nil, "", ErrInvalidCredentials
		}
		u, err = s.userRepo.FindByPhone(normalizedPhone)
	}
	if err != nil {
		return nil, "", ErrInvalidCredentials
	}

	if err := bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(password)); err != nil {
		return nil, "", ErrInvalidCredentials
	}

	token, err := signJWT(u.ID, sessionTTL)
	if err != nil {
		return nil, "", err
	}
	return u, token, nil
}

func (s *AuthService) ForgotPassword(email string) error {
	u, err := s.userRepo.FindByEmail(email)
	if err != nil {
		return errors.New("email tidak terdaftar")
	}
	if u.Email == nil || *u.Email == "" {
		return errors.New("email tidak terdaftar")
	}

	otp := generateOTP()
	hashedOTP, err := bcrypt.GenerateFromPassword([]byte(otp), 10)
	if err != nil {
		return errors.New("gagal memproses permintaan")
	}

	reset := &PasswordReset{
		Email:     *u.Email,
		OTPCode:   string(hashedOTP),
		ExpiresAt: time.Now().Add(10 * time.Minute),
	}
	if err := s.passwordResetRepo.Create(reset); err != nil {
		return err
	}

	if err := mailer.SendOTPEmail(*u.Email, otp); err != nil {
		log.Println("Gagal kirim email OTP:", err)
		return errors.New("gagal mengirim email, coba lagi nanti")
	}

	return nil
}

func (s *AuthService) ResetPassword(input ResetPasswordInput) error {
	if err := validator.ValidatePassword(input.NewPassword); err != nil {
		return err
	}

	reset, err := s.passwordResetRepo.FindLatestValid(input.Email)
	if err != nil {
		return errors.New("kode OTP tidak valid atau sudah kedaluwarsa")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(reset.OTPCode), []byte(input.Otp)); err != nil {
		return errors.New("kode OTP salah")
	}

	u, err := s.userRepo.FindByEmail(input.Email)
	if err != nil {
		return errors.New("user tidak ditemukan")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(input.NewPassword), 12)
	if err != nil {
		return errors.New("gagal memproses password baru")
	}

	u.Password = string(hashedPassword)
	if err := s.userRepo.Update(u); err != nil {
		return err
	}

	return s.passwordResetRepo.MarkAsUsed(reset.ID)
}

func generateOTP() string {
	rand.Seed(time.Now().UnixNano())
	return fmt.Sprintf("%06d", rand.Intn(1000000))
}
