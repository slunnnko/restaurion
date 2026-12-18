// Formátování dat a české skloňování.

import type { PublicJob } from '@/types/api';
import { isMonthOnly } from './confidential.ts';

const dateFmt = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric' });
const dateYearFmt = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// Měsíce v 1. pádě (Intl dává v samostatném tvaru 2. pád).
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];

/** D68: „březen 2027“, „březen – duben 2027“, „prosinec 2026 – leden 2027“ pro měsíční termín 'YYYY-MM'. */
function formatMonthRange(from: string, to: string): string {
  const [ya, ma] = from.split('-').map(Number);
  const [yb, mb] = to.split('-').map(Number);
  const a = MONTHS[ma - 1];
  const b = MONTHS[mb - 1];
  if (from === to) return `${a} ${ya}`;
  if (ya === yb) return `${a} – ${b} ${yb}`;
  return `${a} ${ya} – ${b} ${yb}`;
}

/** „3. 3. – 12. 3. 2027“ (rok jen na konci, pokud je shodný); měsíční termín (D68) „březen – duben 2027“. */
export function formatRange(from: string, to: string): string {
  if (isMonthOnly(from) && isMonthOnly(to)) return formatMonthRange(from, to);
  const a = parse(from);
  const b = parse(to);
  if (from === to) return dateYearFmt.format(b);
  if (a.getFullYear() === b.getFullYear()) return `${dateFmt.format(a)} – ${dateYearFmt.format(b)}`;
  return `${dateYearFmt.format(a)} – ${dateYearFmt.format(b)}`;
}

/** „15. 11.“ pro lhůtu na potvrzení pozvánky (D40). */
export function formatShortDay(iso: string): string {
  const d = parse(iso);
  return `${d.getDate()}. ${d.getMonth() + 1}.`;
}

/** Dnešní datum jako 'YYYY-MM-DD' (UTC, shodně se serverem). */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Czech plural form: 1 → one, 2–4 → few, otherwise many (word only, without the number). */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

/** 1 den, 2–4 dny, 5+ dní */
export function pluralDays(n: number): string {
  return `${n} ${plural(n, 'den', 'dny', 'dní')}`;
}

/** 1 řemeslníka, 2–4 řemeslníky, 5+ řemeslníků (4. pád: „Upozornili jsme …“). */
export function pluralCraftsmen(n: number): string {
  if (n === 1) return `${n} řemeslníka`;
  if (n >= 2 && n <= 4) return `${n} řemeslníky`;
  return `${n} řemeslníků`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

const amountFmt = new Intl.NumberFormat('cs-CZ');

/** Jediná implementace textu odměny (karta i budget_note na serveru): „25 000 Kč za celou práci“, „450 €/hod“, „Dohodou“. */
export function formatRewardText(
  type: 'negotiable' | 'hourly' | 'piecework' | 'fixed',
  amount: number | null | undefined,
  currency: 'CZK' | 'EUR' | null | undefined,
): string {
  if (type === 'negotiable' || amount === null || amount === undefined) return 'Dohodou';
  const unit = currency === 'EUR' ? '€' : 'Kč';
  return `${amountFmt.format(amount)} ${unit}${type === 'hourly' ? '/hod' : type === 'piecework' ? ' úkolově' : ' za celou práci'}`;
}

/** Odměna pro kartu: řádek se sumou a případný rozsah. Staré řádky bez `reward` ukážou budgetNote. */
export function rewardDisplay(job: { budgetNote: string; reward?: PublicJob['reward'] }): { headline: string; scope?: string } {
  const r = job.reward;
  if (!r) return { headline: job.budgetNote || 'Dohodou' };
  const headline = formatRewardText(r.type, r.amount, r.currency);
  if (headline === 'Dohodou') return { headline };
  return { headline, scope: r.scope };
}

/** „1 nové upozornění“ / „3 nová upozornění“ / „5 nových upozornění“. */
export function unreadLabel(n: number): string {
  if (n === 1) return '1 nové upozornění';
  if (n >= 2 && n <= 4) return `${n} nová upozornění`;
  return `${n} nových upozornění`;
}

const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** True when `needle` occurs in `haystack` as a whole word (case- and diacritics-insensitive). */
export function containsWord(haystack: string, needle: string): boolean {
  const n = fold(needle.trim());
  if (!n) return false;
  const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`).test(fold(haystack));
}

/** D51: place line of a card: the monument name, plus the city only when the name does not contain it as a word. */
export function placeLabel(monumentName: string | null | undefined, city: string): string {
  const name = (monumentName ?? '').trim();
  const town = (city ?? '').trim();
  if (!name) return town;
  if (!town || containsWord(name, town)) return name;
  return `${name}, ${town}`;
}

/** D51: "Co je v ceně" as a list: one item per line; a single line with `;` is split by `;`. */
export function rewardScopeItems(scope: string | null | undefined): string[] {
  const clean = (parts: string[]) => parts.map((p) => p.trim()).filter(Boolean);
  const lines = clean((scope ?? '').split(/\r?\n/));
  if (lines.length === 1 && lines[0].includes(';')) return clean(lines[0].split(';'));
  return lines;
}
