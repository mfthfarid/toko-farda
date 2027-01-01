package user

const (
	RoleAdmin     = "admin"
	RolePelanggan = "pelanggan"
)

type User struct {
	ID       uint    `json:"id" gorm:"primaryKey"`
	Name     string  `json:"name" gorm:"type:varchar(100);not null"`
	Email    *string `json:"email" gorm:"type:varchar(255);uniqueIndex"`
	Phone    *string `json:"phone" gorm:"type:varchar(20);uniqueIndex"`
	Password string  `json:"-" gorm:"type:varchar(255);not null"`
	Role     string  `json:"-" gorm:"type:enum('admin','pelanggan');not null;default:'pelanggan'"`
}
