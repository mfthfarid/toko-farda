ALTER TABLE users
    DROP INDEX idx_users_phone,
    DROP COLUMN phone,
    MODIFY COLUMN email VARCHAR(255) NOT NULL;
