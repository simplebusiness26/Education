-- Apply only to a NEW isolated PostgreSQL development database after review.
-- Server-only role; not a browser-facing schema. No real pupil data until assurance.
BEGIN;
CREATE SCHEMA IF NOT EXISTS astra_engine;
REVOKE ALL ON SCHEMA astra_engine FROM PUBLIC;
CREATE TABLE IF NOT EXISTS astra_engine.pupil_state (
 school_id text NOT NULL, pupil_id text NOT NULL,
 revision bigint NOT NULL CHECK(revision>=0),
 state jsonb NOT NULL CHECK(jsonb_typeof(state)='object'),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(school_id,pupil_id)
);
CREATE TABLE IF NOT EXISTS astra_engine.budget_counter (
 day date NOT NULL, scope text NOT NULL, scope_id text NOT NULL,
 units bigint NOT NULL CHECK(units>=0),
 PRIMARY KEY(day,scope,scope_id),
 CHECK(scope IN ('global','school','pupil'))
);
CREATE TABLE IF NOT EXISTS astra_engine.reservation (
 day date NOT NULL, school_id text NOT NULL, pupil_id text NOT NULL,
 request_id text NOT NULL, ordinal integer NOT NULL CHECK(ordinal>=0),
 role text NOT NULL, units integer NOT NULL CHECK(units>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(day,school_id,pupil_id,request_id,ordinal)
);
CREATE TABLE IF NOT EXISTS astra_engine.admission (
 pool text NOT NULL, slot integer NOT NULL CHECK(slot>=0),
 holder text NOT NULL UNIQUE, acquired_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(pool,slot), CHECK(pool IN ('teaching','safety'))
);
CREATE TABLE IF NOT EXISTS astra_engine.restricted_outbox (
 school_id text NOT NULL,pupil_id text NOT NULL, event_id text NOT NULL,
 kind text NOT NULL, event jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 acknowledged_at timestamptz,
 PRIMARY KEY(school_id,pupil_id,event_id)
);
REVOKE ALL ON ALL TABLES IN SCHEMA astra_engine FROM PUBLIC;
COMMIT;
-- Provision dedicated least-privilege server roles separately; review backup, retention,
-- access and restricted-outbox delivery before a real school pilot. No automatic grants.
