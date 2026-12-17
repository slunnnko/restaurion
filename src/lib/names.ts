// D52: tituly nepatří do jmen. Sdílí UI i server (čistá funkce, žádné importy).

// Case-sensitive on purpose: "MA" / "BA" / "DiS" are titles, "Ma" or "Ba" can be a real surname.
const DOTLESS_TITLES = new Set(
  ['MBA', 'MSc', 'BSc', 'MA', 'BA', 'PhD', 'ArtD', 'ThD', 'DiS', 'CSc', 'LLM'].flatMap((t) => [t, t.toUpperCase()]),
);

/** Drops academic/professional title tokens. A token with a dot is a title, so are the dot-less forms from a small list. Commas separate; whitespace collapses. */
export function stripTitles(s: string): string {
  return s
    .split(/[\s,]+/)
    .filter((t) => t !== '' && !t.includes('.') && !DOTLESS_TITLES.has(t))
    .join(' ');
}

/** Czech legal-form suffixes (s.r.o., a.s., spol., v.o.s., z.s., z.ú., o.p.s., k.s.): such a name is a company. */
const LEGAL_FORM = /(^|\s|,)(s\.\s?r\.\s?o\.|a\.\s?s\.|spol\.|v\.\s?o\.\s?s\.|z\.\s?s\.|z\.\s?ú\.|o\.\s?p\.\s?s\.|k\.\s?s\.)/i;

/**
 * D67: the single "Jméno nebo firma" field of a listing posted without login. Shared by the form
 * and verify-code, so both refuse the same input. Two or three words without a legal form are a
 * person (first word = first name, the rest = last name, titles stripped, D52); anything else is a
 * company, stored as typed. Null when it is shorter than 3 characters without titles (the posting
 * minimum) or a part is too long (40 per name part, 80 for a company).
 */
export function listingNameColumns(raw: unknown): { first: string; last: string; company: string; name: string } | null {
  const t = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  if (!t) return null;
  const words = stripTitles(t).split(' ').filter(Boolean);
  const person = !LEGAL_FORM.test(t) && words.length >= 2 && words.length <= 3;
  const first = person ? words[0] : '';
  const last = person ? words.slice(1).join(' ') : '';
  const company = person ? '' : t;
  if (first.length > 40 || last.length > 40 || company.length > 80) return null;
  const name = company || `${first} ${last}`;
  return stripTitles(name).length >= 3 ? { first, last, company, name } : null;
}

/** D67: the message for a refused "Jméno nebo firma" (form and verify-code). */
export const LISTING_NAME_ERROR = 'Vyplň jméno nebo název firmy: aspoň 3 znaky bez titulů, jméno a příjmení nejvýše 40 znaků, firma nejvýše 80.';
