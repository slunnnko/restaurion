// Filtry nástěnky se předvyplňují z profilu přihlášeného (D65): obory a kraje z profilu → tokeny filtru.
// Nic se neukládá; ruční úpravy filtru platí jen do obnovení stránky.

import { CRAFT_CATEGORIES, toCraftIds } from './crafts.ts';
import type { FilterToken } from './jobSearch.ts';
import { REGIONS } from './regions.ts';

export interface StoredJobFilterPref {
  crafts: string[];
  regions: string[];
}

const VALID_CRAFT_IDS = new Set(CRAFT_CATEGORIES.map((c) => c.id));
const VALID_REGIONS = new Set(REGIONS);

/** Normalizuje a filtruje preference na platné obory a kraje v kanonickém pořadí. */
export function sanitizeFilterPref(raw: unknown): StoredJobFilterPref {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { crafts: [], regions: [] };
  const obj = raw as Record<string, unknown>;
  const rawCrafts = Array.isArray(obj.crafts) ? obj.crafts.filter((x): x is string => typeof x === 'string') : [];
  const rawRegions = Array.isArray(obj.regions) ? obj.regions.filter((x): x is string => typeof x === 'string') : [];

  const craftSet = new Set(rawCrafts.filter((c) => VALID_CRAFT_IDS.has(c)));
  const regionSet = new Set(rawRegions.filter((r) => VALID_REGIONS.has(r)));

  return {
    crafts: CRAFT_CATEGORIES.map((c) => c.id).filter((id) => craftSet.has(id)),
    regions: REGIONS.filter((r) => regionSet.has(r)),
  };
}

export function prefToTokens(pref: StoredJobFilterPref): FilterToken[] {
  const clean = sanitizeFilterPref(pref);
  return [
    ...clean.crafts.map((value): FilterToken => ({ kind: 'craft', value })),
    ...clean.regions.map((value): FilterToken => ({ kind: 'region', value })),
  ];
}

export function tokensToPref(tokens: FilterToken[]): StoredJobFilterPref {
  const crafts = tokens.filter((t) => t.kind === 'craft').map((t) => t.value);
  const regions = tokens.filter((t) => t.kind === 'region').map((t) => t.value);
  return sanitizeFilterPref({ crafts, regions });
}

export function isEmptyFilterPref(pref: StoredJobFilterPref): boolean {
  return pref.crafts.length === 0 && pref.regions.length === 0;
}

export function sameFilterPref(a: StoredJobFilterPref, b: StoredJobFilterPref): boolean {
  const ca = sanitizeFilterPref(a);
  const cb = sanitizeFilterPref(b);
  return (
    ca.crafts.length === cb.crafts.length &&
    ca.regions.length === cb.regions.length &&
    ca.crafts.every((v, i) => v === cb.crafts[i]) &&
    ca.regions.every((v, i) => v === cb.regions[i])
  );
}

/** Převede obory a kraje z uživatelského profilu na předvyplnitelný filtr („Celá ČR“ neomezuje kraje). */
export function profileToFilterPref(profile: { crafts?: string[]; region?: string } | null | undefined): StoredJobFilterPref {
  if (!profile) return { crafts: [], regions: [] };
  const crafts = toCraftIds(profile.crafts ?? []);
  const regions = (profile.region ?? '')
    .split(',')
    .map((r) => r.trim())
    .filter((r) => r && r !== 'Celá ČR' && VALID_REGIONS.has(r));
  return sanitizeFilterPref({ crafts, regions });
}
