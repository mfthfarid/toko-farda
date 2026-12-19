ALTER TABLE users ADD COLUMN role ENUM('admin','pelanggan') NOT NULL DEFAULT 'pelanggan' AFTER password;
UPDATE users SET role = 'admin';
