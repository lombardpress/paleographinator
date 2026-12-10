// The search as the page's URL keeps it, so a search can be bookmarked, cited and shared:
//   ?q=quod&type=manuscript&region=France&region=Italy&from=1200&to=1400&view=grid
import type { LineSearchFilters } from 'lbp-components';

export type TypeChoice = 'manuscript' | 'book' | 'all';
/** lines: each line full width, to read the hand; grid: five side by side, to scan. */
export type View = 'lines' | 'grid';

export interface Search {
  q: string;
  type: TypeChoice;
  regions: string[];
  from: number | null;
  to: number | null;
  view: View;
}

export const DEFAULT_TYPE: TypeChoice = 'manuscript';
export const DEFAULT_VIEW: View = 'lines';

const year = (s: string | null): number | null => (s && /^\d{1,4}$/.test(s) ? Number(s) : null);

export const readSearch = (query: string): Search => {
  const p = new URLSearchParams(query);
  const t = p.get('type');
  return {
    q: p.get('q') ?? '',
    type: t === 'manuscript' || t === 'book' || t === 'all' ? t : DEFAULT_TYPE,
    regions: p.getAll('region').filter(Boolean),
    from: year(p.get('from')),
    to: year(p.get('to')),
    view: p.get('view') === 'grid' ? 'grid' : DEFAULT_VIEW,
  };
};

export const writeSearch = (s: Search): string => {
  const p = new URLSearchParams();
  if (s.q) p.set('q', s.q);
  if (s.type !== DEFAULT_TYPE) p.set('type', s.type);
  for (const r of s.regions) p.append('region', r);
  if (s.from !== null) p.set('from', String(s.from));
  if (s.to !== null) p.set('to', String(s.to));
  if (s.view !== DEFAULT_VIEW) p.set('view', s.view);
  const out = p.toString();
  return out ? `?${out}` : '';
};

/** The search's filters in the lines API's terms. */
export const apiFilters = (s: Search): LineSearchFilters => ({
  ...(s.type !== 'all' ? { codexType: s.type } : {}),
  ...(s.regions.length ? { region: s.regions } : {}),
  ...(s.from !== null ? { dateFrom: s.from } : {}),
  ...(s.to !== null ? { dateTo: s.to } : {}),
});

// The query syntax of the lines API (as the corpus search): words, "a phrase", prefix*, AND, OR, NOT, NEAR, ( ).
const SYNTAX = /["()]|\b(AND|OR|NOT|NEAR)\b/;

/** What the app sends to the API. Plain words are alternatives here, not all required: reading an abbreviation
 *  you are unsure of, "opus omnipotens" finds the lines with either. A query that uses the syntax goes as written. */
export const apiQuery = (q: string): string => {
  const t = q.trim();
  if (!t || SYNTAX.test(t)) return t;
  return t.split(/\s+/).join(' OR ');
};
