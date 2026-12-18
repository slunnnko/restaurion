-- ==============================================================================
-- RESTAURION round 8 (D68): confidential listing ("Důvěrná poptávka") and private details
-- Apply with: npx wrangler d1 execute restaurion-db --local|--remote --file=./migrations/0019_confidential.sql
-- (NOT `wrangler d1 migrations apply`: there is no d1_migrations table.) ALTER TABLE ADD COLUMN is not
-- idempotent: run ONCE. Take a D1 backup first when running --remote.
-- confidential = 1: the API hides poster, place, exact dates and photos until the poster accepts (src/lib/confidential.ts).
-- private_details: "Podrobnosti pro přijatého", shown only to viewers who see the listing in full.
-- ==============================================================================

ALTER TABLE jobs ADD COLUMN confidential INTEGER NOT NULL DEFAULT 0;
ALTER TABLE jobs ADD COLUMN private_details TEXT NOT NULL DEFAULT '';
