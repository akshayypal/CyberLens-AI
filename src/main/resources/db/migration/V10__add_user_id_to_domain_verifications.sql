ALTER TABLE domain_verifications ADD COLUMN user_id UUID REFERENCES users(id);

UPDATE domain_verifications
SET verified_at = NULL
WHERE user_id IS NULL AND verified_at IS NOT NULL;
