-- ==============================================================================
-- RESTAURION round 7 (D55, D56): reward type "Úkolově" and derived directory group
-- Apply with: npx wrangler d1 execute restaurion-db --local|--remote --file=./migrations/0018_piecework_and_groups.sql
-- (NOT `wrangler d1 migrations apply`: there is no d1_migrations table.) ALTER TABLE ADD COLUMN is not
-- idempotent: run ONCE. Take a D1 backup first when running --remote.
-- jobs.reward_type has a CHECK without 'piecework' and jobs is referenced by foreign keys, so no table rebuild:
-- a piecework reward is stored as reward_type 'fixed' + reward_piecework = 1 (the API reads it back as 'piecework').
-- directory_group is now derived from the profile (licence number -> licensed, else company name -> firm, else unlicensed).
-- ==============================================================================

ALTER TABLE jobs ADD COLUMN reward_piecework INTEGER NOT NULL DEFAULT 0;

UPDATE profiles SET directory_group = CASE
  WHEN TRIM(COALESCE(licence_number, '')) <> '' THEN 'licensed'
  WHEN TRIM(COALESCE(company_name, '')) <> '' THEN 'firm'
  ELSE 'unlicensed'
END;
