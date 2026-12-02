-- Local PostgreSQL 18 initialization: create tvastar_test and non-owner tvastar_app (NOBYPASSRLS)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tvastar_app') THEN
    CREATE ROLE tvastar_app LOGIN PASSWORD 'dev_app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;

SELECT 'CREATE DATABASE tvastar_test OWNER tvastar_migrator'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tvastar_test')\gexec
