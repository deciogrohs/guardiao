CREATE TABLE guardiao_matches (
 id BIGSERIAL PRIMARY KEY,
 low_id BIGINT NOT NULL REFERENCES guardiao_docs(id),
 high_id BIGINT NOT NULL REFERENCES guardiao_docs(id),
 low_score NUMERIC(6,2) NOT NULL,
 high_score NUMERIC(6,2) NOT NULL,
 matching_words INTEGER NOT NULL,
 identical BOOLEAN NOT NULL,
 checked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(low_id,high_id),
 CHECK(low_id < high_id)
);