-- Phase 4: AI Explanation Cache
-- Caches AI-generated explanations keyed by a content-stable signature
-- (sha256 of source|category|severity|normalizedKey) so the same logical
-- finding type is never sent to OpenAI more than once.
CREATE TABLE explanation_cache (
    signature   VARCHAR(64)                  PRIMARY KEY,  -- SHA-256 hex (64 chars)
    category    VARCHAR(255)                 NOT NULL,
    explanation TEXT                         NOT NULL,
    remediation TEXT                         NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE     NOT NULL DEFAULT now()
);
