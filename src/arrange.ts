// How the app lays out the codices that have hits: by date, a section per century, undated last. This is a
// display choice, so it lives here and not in the API: the API only counts hits per codex.
import type { CodexSummary } from 'lbp-components';

export interface Row { codex: CodexSummary; hits: number }
export interface Section { key: string; title: string; rows: Row[] }

/** The year a codex is placed at: the middle of its range, or its one known end. */
export const placeYear = (c: CodexSummary): number | null => {
  const a = c.date?.notBefore ?? null;
  const b = c.date?.notAfter ?? null;
  if (a !== null && b !== null) return Math.floor((a + b) / 2);
  return a ?? b;
};

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export const centuryTitle = (year: number) => `${ordinal(Math.floor(year / 100) + 1)} century`;

/** The codices with hits (counts: codex id → hits), in sections by century, each in date order then by title. */
export const arrange = (codices: CodexSummary[], counts: Record<string, number>): Section[] => {
  const rows: Row[] = codices.filter((c) => counts[c.codex]).map((c) => ({ codex: c, hits: counts[c.codex] }));
  const byKey = new Map<string, Section>();
  for (const row of rows) {
    const y = placeYear(row.codex);
    const key = y === null ? 'undated' : String(Math.floor(y / 100) * 100);
    if (!byKey.has(key)) byKey.set(key, { key, title: y === null ? 'Undated' : centuryTitle(y), rows: [] });
    byKey.get(key)!.rows.push(row);
  }
  const title = (r: Row) => r.codex.title ?? r.codex.codex;
  for (const s of byKey.values()) {
    s.rows.sort((a, b) => (placeYear(a.codex) ?? 0) - (placeYear(b.codex) ?? 0) || title(a).localeCompare(title(b)));
  }
  return [...byKey.values()].sort((a, b) =>
    a.key === 'undated' ? 1 : b.key === 'undated' ? -1 : Number(a.key) - Number(b.key));
};
