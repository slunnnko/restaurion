import { BASE_FEATURE_FLAGS, FEATURE_FLAGS_SETTING_KEY, mergeFeatureFlags, parseFeatureFlags } from '../../src/lib/featureFlags.ts';
import type { FeatureFlags } from '../../src/types/api.ts';
import { D1Database, jsonResponse, noDb, PagesContext, readJson, requireAdmin } from './_shared.ts';

async function readStoredFlags(db: D1Database | undefined): Promise<FeatureFlags> {
  if (!db) return { ...BASE_FEATURE_FLAGS };
  try {
    const row = await db
      .prepare('SELECT value FROM site_settings WHERE key = ?')
      .bind(FEATURE_FLAGS_SETTING_KEY)
      .first<{ value: string }>();
    return parseFeatureFlags(row?.value, BASE_FEATURE_FLAGS);
  } catch {
    return { ...BASE_FEATURE_FLAGS };
  }
}

export const onRequestGet = async (context: PagesContext): Promise<Response> => {
  const features = await readStoredFlags(context.env.DB);
  return jsonResponse({ features });
};

export const onRequestPut = async (context: PagesContext): Promise<Response> => {
  const db = context.env.DB;
  if (!db) return noDb();

  const auth = await requireAdmin(context.request, context.env, db);
  if ('response' in auth) return auth.response;

  const body = await readJson<{ features?: unknown }>(context.request);
  if (!body) return jsonResponse({ error: 'Neplatná data.' }, 400);

  const current = await readStoredFlags(db);
  const merged = mergeFeatureFlags(current, body.features);
  if (!merged.ok) return jsonResponse({ error: merged.error }, 400);

  await db
    .prepare(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    )
    .bind(FEATURE_FLAGS_SETTING_KEY, JSON.stringify(merged.next))
    .run();

  return jsonResponse({ ok: true, features: merged.next });
};
