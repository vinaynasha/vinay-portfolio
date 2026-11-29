CREATE TABLE IF NOT EXISTS enquiries (
    id uuid PRIMARY KEY,
    token_hash char(64) NOT NULL UNIQUE,
    payload_hash char(64) NOT NULL,
    name varchar(100) NOT NULL,
    email varchar(254) NOT NULL,
    phone varchar(30),
    company varchar(150),
    service varchar(100) NOT NULL,
    description varchar(5000) NOT NULL,
    consent_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_enquiries_created_at ON enquiries (created_at DESC);
