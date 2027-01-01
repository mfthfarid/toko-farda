package user

import (
	"errors"
	"strings"

	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/phone"
	"github.com/mfthfarid/TokoPrediksi/backend_api/internal/shared/validator"
	"golang.org/x/crypto/bcrypt"
)

type UserService struct {
	repo *UserRepository
}

func NewUserService() *UserService {
	return &UserService{repo: &UserRepository{}}
}

func (s *UserService) GetProfile(userID uint) (*User, error) {
	u, err := s.repo.FindByID(userID)
	if err != nil {
		return nil, errors.New("user tidak ditemukan")
	}
	return u, nil
}

func (s *UserService) UpdateProfile(userID uint, input UpdateProfileInput) (*User, error) {
	u, err := s.repo.FindByID(userID)
	if err != nil {
		return nil, errors.New("user tidak ditemukan")
	}

	if input.Email != nil {
		normalizedEmail := strings.ToLower(strings.TrimSpace(*input.Email))
		if normalizedEmail == "" {
			if u.Phone == nil || *u.Phone == "" {
				return nil, errors.New("email tidak boleh kosong jika nomor WhatsApp belum diisi")
			}
			u.Email = nil
		} else if u.Email == nil || normalizedEmail != *u.Email {
			existing, err := s.repo.FindByEmail(normalizedEmail)
			if err == nil && existing != nil && existing.ID != u.ID {
				return nil, errors.New("email sudah dipakai user lain")
			}
			u.Email = &normalizedEmail
		}
	}

	if input.Phone != nil {
		trimmed := strings.TrimSpace(*input.Phone)
		if trimmed == "" {
			if u.Email == nil || *u.Email == "" {
				return nil, errors.New("nomor WhatsApp tidak boleh kosong jika email belum diisi")
			}
			u.Phone = nil
		} else {
			normalizedPhone, err := phone.Normalize(trimmed)
			if err != nil {
				return nil, err
			}
			if u.Phone == nil || normalizedPhone != *u.Phone {
				existing, err := s.repo.FindByPhone(normalizedPhone)
				if err == nil && existing != nil && existing.ID != u.ID {
					return nil, errors.New("nomor WhatsApp sudah dipakai user lain")
				}
				u.Phone = &normalizedPhone
			}
		}
	}

	if input.Name != nil {
		u.Name = strings.TrimSpace(*input.Name)
	}

	if err := s.repo.Update(u); err != nil {
		return nil, err
	}
	return u, nil
}

func (s *UserService) UpdatePassword(userID uint, input UpdatePasswordInput) error {
	if err := validator.ValidatePassword(input.NewPassword); err != nil {
		return err
	}

	u, err := s.repo.FindByID(userID)
	if err != nil {
		return errors.New("user tidak ditemukan")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(input.OldPassword)); err != nil {
		return errors.New("password lama tidak sesuai")
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(input.NewPassword), 12)
	if err != nil {
		return errors.New("gagal memproses password baru")
	}

	u.Password = string(hashed)
	return s.repo.Update(u)
}
