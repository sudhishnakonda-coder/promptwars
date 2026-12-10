CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_name VARCHAR(100) NOT NULL,
    report_type VARCHAR(10) NOT NULL
        CHECK (report_type IN ('lost', 'found')),
    category VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(200) NOT NULL,
    item_date DATE NOT NULL,
    image_data BYTEA,
    image_mime_type VARCHAR(50),
    private_details TEXT,
    ai_analysis JSONB,
    status VARCHAR(20) DEFAULT 'open'
        CHECK (status IN ('open', 'matched', 'recovered')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
    id SERIAL PRIMARY KEY,
    lost_item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    found_item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    match_score INTEGER NOT NULL
        CHECK (match_score BETWEEN 0 AND 100),
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (lost_item_id, found_item_id)
);

CREATE TABLE IF NOT EXISTS claims (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    questions JSONB,
    answers JSONB,
    ai_feedback TEXT,
    status VARCHAR(20) DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
    finder_confirmed BOOLEAN DEFAULT FALSE,
    claimant_confirmed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (match_id, user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enforce at database level that a found item can have at most one approved/completed claim
CREATE OR REPLACE FUNCTION prevent_multiple_approved_claims()
RETURNS TRIGGER AS $$
DECLARE
    target_found_item_id INTEGER;
    existing_count INTEGER;
BEGIN
    IF NEW.status IN ('approved', 'completed') THEN
        SELECT found_item_id INTO target_found_item_id
        FROM matches
        WHERE id = NEW.match_id;

        SELECT COUNT(*) INTO existing_count
        FROM claims c
        JOIN matches m ON m.id = c.match_id
        WHERE m.found_item_id = target_found_item_id
          AND c.id <> COALESCE(NEW.id, -1)
          AND c.status IN ('approved', 'completed');

        IF existing_count > 0 THEN
            RAISE EXCEPTION 'An approved or completed claim already exists for this found item';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_multiple_approved_claims ON claims;
CREATE TRIGGER trg_prevent_multiple_approved_claims
BEFORE INSERT OR UPDATE OF status ON claims
FOR EACH ROW
EXECUTE FUNCTION prevent_multiple_approved_claims();

CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id);
CREATE INDEX IF NOT EXISTS idx_items_type_status ON items(report_type, status);
CREATE INDEX IF NOT EXISTS idx_matches_lost ON matches(lost_item_id);
CREATE INDEX IF NOT EXISTS idx_matches_found ON matches(found_item_id);
CREATE INDEX IF NOT EXISTS idx_claims_match ON claims(match_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

