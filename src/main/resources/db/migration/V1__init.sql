CREATE TABLE scans (
    id UUID PRIMARY KEY,
    url VARCHAR(2048) NOT NULL,
    domain_verified BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(50) NOT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    overall_score INTEGER
);

CREATE TABLE findings (
    id UUID PRIMARY KEY,
    scan_id UUID NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
    source VARCHAR(50) NOT NULL,
    category VARCHAR(255) NOT NULL,
    severity VARCHAR(50) NOT NULL,
    raw_detail TEXT,
    ai_explanation TEXT,
    remediation TEXT
);

CREATE TABLE score_breakdown (
    scan_id UUID PRIMARY KEY REFERENCES scans(id) ON DELETE CASCADE,
    vulnerability_score INTEGER,
    ssl_score INTEGER,
    header_score INTEGER,
    cookie_score INTEGER
);

CREATE TABLE domain_verifications (
    domain VARCHAR(255) PRIMARY KEY,
    verification_token VARCHAR(255) NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE
);
