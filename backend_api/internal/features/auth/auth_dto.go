package auth

type RegisterInput struct {
	Name            string `json:"name" binding:"required,min=2,max=100"`
	Phone           string `json:"phone" binding:"required"`
	Email           string `json:"email" binding:"omitempty,email"`
	Password        string `json:"password" binding:"required"`
	ConfirmPassword string `json:"confirm_password" binding:"required,eqfield=Password"`
}

// LoginInput menerima identifier (email atau nomor WhatsApp) atau email (kontrak lama mobile_app).
// Sengaja tidak membatasi panjang kata sandi pada login agar pengguna lama tidak terkunci.
type LoginInput struct {
	Identifier string `json:"identifier"`
	Email      string `json:"email"`
	Password   string `json:"password" binding:"required"`
}

type ForgotPasswordInput struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordInput struct {
	Email           string `json:"email" binding:"required,email"`
	Otp             string `json:"otp" binding:"required,len=6"`
	NewPassword     string `json:"new_password" binding:"required"`
	ConfirmPassword string `json:"confirm_password" binding:"required,eqfield=NewPassword"`
}
