CREATE TABLE ssl_cache (
    domain VARCHAR(255) PRIMARY KEY,
    grade VARCHAR(10) NOT NULL,
    checked_at TIMESTAMP NOT NULL
);
