ALTER TABLE users
    MODIFY COLUMN email VARCHAR(255) NULL,
    ADD COLUMN phone VARCHAR(20) NULL AFTER email,
    ADD UNIQUE INDEX idx_users_phone (phone);
