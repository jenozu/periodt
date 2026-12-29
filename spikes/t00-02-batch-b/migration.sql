-- Fresh disposable PostgreSQL only. Run as migration owner, never runtime.
CREATE ROLE periodt_auth NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE ROLE periodt_enroll NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE ROLE periodt_data NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA identity_auth;
CREATE SCHEMA periodt;
REVOKE ALL ON SCHEMA identity_auth, periodt FROM PUBLIC;
CREATE TABLE identity_auth."user" (
 id text PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL, email_verified boolean NOT NULL,
 image text, created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL
);
CREATE TABLE identity_auth.session (
 id text PRIMARY KEY, token text UNIQUE NOT NULL, expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL, ip_address text, user_agent text,
 user_id text NOT NULL REFERENCES identity_auth."user"(id) ON DELETE CASCADE
);
CREATE TABLE identity_auth.account (
 id text PRIMARY KEY, account_id text NOT NULL, provider_id text NOT NULL,
 user_id text NOT NULL REFERENCES identity_auth."user"(id) ON DELETE CASCADE,
 access_token text, refresh_token text, id_token text, access_token_expires_at timestamptz,
 refresh_token_expires_at timestamptz, scope text, password text,
 created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL, UNIQUE(provider_id, account_id)
);
CREATE TABLE identity_auth.verification (
 id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL
);
GRANT USAGE ON SCHEMA identity_auth TO periodt_auth, periodt_enroll;
GRANT SELECT ON identity_auth."user", identity_auth.account TO periodt_auth;
GRANT SELECT, INSERT, UPDATE, DELETE ON identity_auth.session TO periodt_auth;
GRANT SELECT, INSERT ON identity_auth."user", identity_auth.account TO periodt_enroll;
-- No public login role may create users via the normal authentication connection.
GRANT USAGE ON SCHEMA periodt TO periodt_data, periodt_enroll;
CREATE TABLE periodt.profiles (
 id text PRIMARY KEY REFERENCES identity_auth."user"(id), kind text NOT NULL CHECK(kind IN ('owner','partner')),
 UNIQUE(id, kind)
);
CREATE TABLE periodt.invitations (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[0-9a-f]{64}$'), email text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('owner','partner')), owner_id text REFERENCES periodt.profiles(id),
 expires_at timestamptz NOT NULL, revoked_at timestamptz, consumed_at timestamptz,
 CHECK ((kind='owner' AND owner_id IS NULL) OR (kind='partner' AND owner_id IS NOT NULL))
);
CREATE TABLE periodt.pairings (
 owner_id text NOT NULL, partner_id text NOT NULL, revoked_at timestamptz,
 owner_kind text GENERATED ALWAYS AS ('owner') STORED,
 partner_kind text GENERATED ALWAYS AS ('partner') STORED,
 PRIMARY KEY(owner_id, partner_id),
 FOREIGN KEY(owner_id, owner_kind) REFERENCES periodt.profiles(id, kind),
 FOREIGN KEY(partner_id, partner_kind) REFERENCES periodt.profiles(id, kind)
);
CREATE TABLE periodt.private_records (
 id text PRIMARY KEY, owner_id text NOT NULL REFERENCES periodt.profiles(id), marker text NOT NULL
);
CREATE TABLE periodt.projections (
 owner_id text NOT NULL REFERENCES periodt.profiles(id),
 category text NOT NULL CHECK(category IN ('calendar','support')), marker text NOT NULL,
 PRIMARY KEY(owner_id, category)
);
CREATE TABLE periodt.grants (
 owner_id text NOT NULL, partner_id text NOT NULL,
 category text NOT NULL CHECK(category IN ('calendar','support')),
 expires_at timestamptz NOT NULL, revoked_at timestamptz,
 PRIMARY KEY(owner_id,partner_id,category),
 FOREIGN KEY(owner_id,partner_id) REFERENCES periodt.pairings(owner_id,partner_id)
);

-- Enrollment is trusted server-only, separate from session and record access.
GRANT SELECT, INSERT ON periodt.profiles, periodt.pairings TO periodt_enroll;
GRANT SELECT ON periodt.invitations TO periodt_enroll;
GRANT UPDATE(consumed_at) ON periodt.invitations TO periodt_enroll;
GRANT SELECT ON periodt.profiles TO periodt_data;
GRANT SELECT, INSERT ON periodt.invitations TO periodt_data;
GRANT UPDATE(revoked_at) ON periodt.invitations TO periodt_data;
GRANT SELECT ON periodt.pairings TO periodt_data;
GRANT UPDATE(revoked_at) ON periodt.pairings TO periodt_data;
GRANT SELECT, INSERT, UPDATE, DELETE ON periodt.private_records, periodt.projections TO periodt_data;
GRANT SELECT, INSERT ON periodt.grants TO periodt_data;
GRANT UPDATE(revoked_at) ON periodt.grants TO periodt_data;

CREATE FUNCTION periodt.actor() RETURNS text LANGUAGE sql STABLE SET search_path = pg_catalog
 AS $$ SELECT nullif(current_setting('periodt.actor', true), '') $$;
REVOKE ALL ON FUNCTION periodt.actor() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION periodt.actor() TO periodt_data;
ALTER TABLE periodt.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE periodt.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE periodt.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE periodt.invitations FORCE ROW LEVEL SECURITY;
ALTER TABLE periodt.pairings ENABLE ROW LEVEL SECURITY;
ALTER TABLE periodt.pairings FORCE ROW LEVEL SECURITY;
ALTER TABLE periodt.private_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE periodt.private_records FORCE ROW LEVEL SECURITY;
ALTER TABLE periodt.projections ENABLE ROW LEVEL SECURITY;
ALTER TABLE periodt.projections FORCE ROW LEVEL SECURITY;
ALTER TABLE periodt.grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE periodt.grants FORCE ROW LEVEL SECURITY;

CREATE POLICY enroll_profiles ON periodt.profiles TO periodt_enroll USING(true) WITH CHECK(true);
CREATE POLICY enroll_invitations ON periodt.invitations TO periodt_enroll USING(true) WITH CHECK(true);
CREATE POLICY enroll_pairings ON periodt.pairings TO periodt_enroll USING(true) WITH CHECK(true);
CREATE POLICY own_profile ON periodt.profiles FOR SELECT TO periodt_data USING(id=periodt.actor());
CREATE FUNCTION periodt.is_owner() RETURNS boolean LANGUAGE sql STABLE SET search_path = pg_catalog
 AS $$ SELECT EXISTS(SELECT 1 FROM periodt.profiles WHERE id=periodt.actor() AND kind='owner') $$;
REVOKE ALL ON FUNCTION periodt.is_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION periodt.is_owner() TO periodt_data;
CREATE POLICY invite_read ON periodt.invitations FOR SELECT TO periodt_data USING(owner_id=periodt.actor() AND periodt.is_owner());
CREATE POLICY invite_create ON periodt.invitations FOR INSERT TO periodt_data WITH CHECK(owner_id=periodt.actor() AND periodt.is_owner() AND kind='partner' AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at > clock_timestamp());
CREATE POLICY invite_revoke ON periodt.invitations FOR UPDATE TO periodt_data
 USING(owner_id=periodt.actor() AND periodt.is_owner() AND revoked_at IS NULL)
 WITH CHECK(owner_id=periodt.actor() AND periodt.is_owner() AND revoked_at IS NOT NULL);
CREATE POLICY pairing_read ON periodt.pairings FOR SELECT TO periodt_data
 USING(owner_id=periodt.actor() OR partner_id=periodt.actor());
CREATE POLICY pairing_revoke ON periodt.pairings FOR UPDATE TO periodt_data
 USING(owner_id=periodt.actor() AND periodt.is_owner() AND revoked_at IS NULL)
 WITH CHECK(owner_id=periodt.actor() AND revoked_at IS NOT NULL);
CREATE POLICY private_owner ON periodt.private_records TO periodt_data
 USING(owner_id=periodt.actor() AND periodt.is_owner())
 WITH CHECK(owner_id=periodt.actor() AND periodt.is_owner());
CREATE POLICY grant_read ON periodt.grants FOR SELECT TO periodt_data
 USING(owner_id=periodt.actor() OR partner_id=periodt.actor());
CREATE POLICY grant_create ON periodt.grants FOR INSERT TO periodt_data
 WITH CHECK(owner_id=periodt.actor() AND periodt.is_owner() AND revoked_at IS NULL AND expires_at > clock_timestamp()
 AND EXISTS(SELECT 1 FROM periodt.pairings p WHERE p.owner_id=grants.owner_id AND p.partner_id=grants.partner_id AND p.revoked_at IS NULL));
CREATE POLICY grant_revoke ON periodt.grants FOR UPDATE TO periodt_data
 USING(owner_id=periodt.actor() AND periodt.is_owner() AND revoked_at IS NULL)
 WITH CHECK(owner_id=periodt.actor() AND revoked_at IS NOT NULL);
CREATE POLICY projection_owner ON periodt.projections TO periodt_data
 USING(owner_id=periodt.actor() AND periodt.is_owner())
 WITH CHECK(owner_id=periodt.actor() AND periodt.is_owner());
CREATE POLICY projection_partner ON periodt.projections FOR SELECT TO periodt_data
 USING(EXISTS(SELECT 1 FROM periodt.grants g JOIN periodt.pairings p USING(owner_id,partner_id)
  WHERE g.owner_id=projections.owner_id AND g.category=projections.category AND g.partner_id=periodt.actor()
  AND g.revoked_at IS NULL AND p.revoked_at IS NULL AND g.expires_at > clock_timestamp()));
