package phone

import (
	"errors"
	"strings"
	"unicode"
)

var ErrInvalidPhone = errors.New("nomor WhatsApp tidak valid")

// Normalize mengonversi nomor telepon Indonesia ke format kanonik 08xxxxxxxxxx.
// Menerima awalan +62, 62, atau 08, serta pemisah spasi, titik, dan tanda hubung.
// Menolak awalan 8 tanpa 0, karakter non-digit lain, dan panjang di luar 10-14 digit.
func Normalize(raw string) (string, error) {
	cleaned := strings.Map(func(r rune) rune {
		switch r {
		case ' ', '.', '-', '\t', '\n', '\r':
			return -1
		default:
			return r
		}
	}, raw)

	if cleaned == "" {
		return "", ErrInvalidPhone
	}

	switch {
	case strings.HasPrefix(cleaned, "+62"):
		cleaned = "0" + cleaned[3:]
	case strings.HasPrefix(cleaned, "62"):
		cleaned = "0" + cleaned[2:]
	case strings.HasPrefix(cleaned, "08"):
		// sudah dalam format 08...
	default:
		// Termasuk awalan "8" tanpa "0" atau awalan asing lain.
		return "", ErrInvalidPhone
	}

	if !strings.HasPrefix(cleaned, "08") {
		return "", ErrInvalidPhone
	}

	for _, r := range cleaned {
		if !unicode.IsDigit(r) {
			return "", ErrInvalidPhone
		}
	}

	if len(cleaned) < 10 || len(cleaned) > 14 {
		return "", ErrInvalidPhone
	}

	return cleaned, nil
}
