CREATE TABLE guardiao_access (
 email TEXT PRIMARY KEY,
 role TEXT NOT NULL CHECK (role IN ('orientador','coordenador')),
 active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);