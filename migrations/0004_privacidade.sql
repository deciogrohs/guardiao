CREATE TABLE guardiao_audit (
 id BIGSERIAL PRIMARY KEY,
 actor_id TEXT NOT NULL,
 action TEXT NOT NULL,
 target TEXT NOT NULL DEFAULT '',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX guardiao_audit_recent ON guardiao_audit(created_at DESC);
CREATE TABLE guardiao_review_requests (
 id BIGSERIAL PRIMARY KEY,
 match_id BIGINT NOT NULL REFERENCES guardiao_matches(id) ON DELETE CASCADE,
 requester_id TEXT NOT NULL,
 requester_email TEXT NOT NULL,
 foreign_doc_id BIGINT NOT NULL REFERENCES guardiao_docs(id) ON DELETE CASCADE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','denied','revoked')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 decided_at TIMESTAMPTZ,
 expires_at TIMESTAMPTZ,
 UNIQUE(match_id,requester_id)
);
ALTER TABLE guardiao_docs ADD COLUMN IF NOT EXISTS test_confirmed_at TIMESTAMPTZ;
