// The Paleographinator: search a word, see how each codex wrote it, codices in date order.
// From lbp-components: the line search (useLineSearch), each line (LineHit), the page (ImageSurface).
// The app's own: the URL state, the filters, and laying codices out by century (arrange.ts).
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LINES_API, LineWordsToolTip, getCodices, queryTerms, useLineSearch } from 'lbp-components';
import type { CodexSummary, LineWordSelection, RangeAction } from 'lbp-components';
import { CodexRow } from './CodexRow';
import { arrange } from './arrange';
import { Search, TypeChoice, View, apiFilters, apiQuery, readSearch, writeSearch } from './query';

const API: string = import.meta.env.VITE_LINES_API || DEFAULT_LINES_API;
const MENU_ACTIONS: RangeAction[] = ['readingRoom', 'edit', 'cite'];

// The regions of the cdf-schema date-and-place convention.
export const REGIONS = ['France', 'Italy', 'Iberia', 'German lands', 'Switzerland', 'Low Countries', 'British Isles',
  'Central Europe', 'North America'];

const EXAMPLES = ['quod', 'dicendum', 'secundum', 'questio', 'sacramentum'];

export const App = () => {
  const [search, setSearch] = useState<Search>(() => readSearch(window.location.search));
  const [input, setInput] = useState(search.q);
  const [codices, setCodices] = useState<CodexSummary[] | null>(null);
  const [codicesError, setCodicesError] = useState<string | null>(null);
  // words picked in a line: one menu at a time, closed when the search changes
  const [picked, setPicked] = useState<LineWordSelection | null>(null);
  const closeMenu = useCallback(() => setPicked(null), []);
  useEffect(() => setPicked(null), [search]);

  // keep the URL in step, and follow Back and Forward
  const go = (next: Search) => {
    setSearch(next);
    const url = window.location.pathname + writeSearch(next);
    if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url);
  };
  useEffect(() => {
    const onPop = () => { const s = readSearch(window.location.search); setSearch(s); setInput(s.q); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    getCodices(API).then(setCodices).catch((e) => setCodicesError(String(e)));
  }, []);

  // one request for the whole picture: how many lines match in each codex (and each region)
  const q = apiQuery(search.q);
  const counted = useLineSearch(q, { ...apiFilters(search), limit: 0, facets: ['codex', 'region'], facetLimit: 0 }, API);
  const counts = useMemo(
    () => Object.fromEntries((counted.response?.facets?.codex?.values ?? []).map((v) => [v.id, v.count])),
    [counted.response]);
  const regionCounts = useMemo(
    () => Object.fromEntries((counted.response?.facets?.region?.values ?? []).map((v) => [v.id, v.count])),
    [counted.response]);
  const sections = useMemo(() => (codices ? arrange(codices, counts) : []), [codices, counts]);
  const terms = useMemo(() => queryTerms(q), [q]);
  const codexCount = sections.reduce((n, s) => n + s.rows.length, 0);

  const submit = (e: FormEvent) => { e.preventDefault(); go({ ...search, q: input.trim() }); };
  const toggleRegion = (r: string) => go({
    ...search, regions: search.regions.includes(r) ? search.regions.filter((x) => x !== r) : [...search.regions, r] });
  const setYear = (k: 'from' | 'to', v: string) => go({ ...search, [k]: /^\d{1,4}$/.test(v) ? Number(v) : null });

  return (
    <div className="app">
      <header className="masthead">
        <a className="brand" href="https://lombardpress.org/">
          <span className="brand-tile" aria-hidden="true"><i>L</i></span> LombardPress
        </a>
        <h1>Paleographinator</h1>
        <p className="lede">
          How was a word <em>written</em>? Search for a word and see it in the hand of each manuscript and early
          printed book, codex by codex, in date order.
        </p>
        <form className="search" role="search" onSubmit={submit}>
          <input type="search" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Word to find"
                 placeholder="A word, or several to see either: opus omnipotens" autoFocus />
          <button type="submit">Search</button>
        </form>
        {!search.q && (
          <p className="examples">
            Try{' '}
            {EXAMPLES.map((w, i) => (
              <span key={w}>{i ? ', ' : ''}<button type="button" className="link" onClick={() => { setInput(w); go({ ...search, q: w }); }}>{w}</button></span>
            ))}
            .
          </p>
        )}
      </header>

      <div className="layout">
        <aside className="filters" aria-label="Filters">
          <fieldset>
            <legend>Codices</legend>
            {(['manuscript', 'book', 'all'] as TypeChoice[]).map((t) => (
              <label key={t}>
                <input type="radio" name="type" checked={search.type === t} onChange={() => go({ ...search, type: t })} />
                {t === 'manuscript' ? 'Manuscripts' : t === 'book' ? 'Printed books' : 'Both'}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Date</legend>
            <div className="years">
              <input type="number" inputMode="numeric" aria-label="From year" placeholder="from"
                     value={search.from ?? ''} onChange={(e) => setYear('from', e.target.value)} />
              <span>–</span>
              <input type="number" inputMode="numeric" aria-label="To year" placeholder="to"
                     value={search.to ?? ''} onChange={(e) => setYear('to', e.target.value)} />
            </div>
            <p className="hint">Undated codices are left out when a date is set.</p>
          </fieldset>
          <fieldset>
            <legend>Region</legend>
            {[...REGIONS, 'unplaced'].map((r) => (
              <label key={r} className={regionCounts[r] || search.regions.includes(r) ? undefined : 'empty'}>
                <input type="checkbox" checked={search.regions.includes(r)} onChange={() => toggleRegion(r)} />
                {r === 'unplaced' ? 'Place unknown' : r}
                {regionCounts[r] !== undefined && <span className="count">{regionCounts[r].toLocaleString()}</span>}
              </label>
            ))}
          </fieldset>
        </aside>

        <main className="pg-results" aria-live="polite">
          {codicesError && <p className="error">Could not load the codices: {codicesError}</p>}
          {counted.error && <p className="error">{counted.error}</p>}
          {search.q && counted.loading && !counted.response && <p className="status">Searching…</p>}
          {search.q && (
            <div className="view-switch" role="group" aria-label="View">
              {(['lines', 'grid'] as View[]).map((v) => (
                <button key={v} type="button" aria-pressed={search.view === v} onClick={() => go({ ...search, view: v })}>
                  {v === 'lines' ? 'Lines' : 'Overview'}
                </button>
              ))}
            </div>
          )}
          {search.q && counted.response && (
            <p className="status">
              {counted.response.total === 0
                ? <>No lines with <strong>{q}</strong>.</>
                : <><strong>{counted.response.total.toLocaleString()}</strong> lines in <strong>{codexCount}</strong>{' '}
                    {codexCount === 1 ? 'codex' : 'codices'}, oldest first.
                    {q !== search.q.trim() && <> Any of the words: <code>{q}</code>.</>}</>}
            </p>
          )}
          {search.q && sections.map((s) => (
            <section key={s.key} className="century">
              <h2>{s.title} <span>{s.rows.length} {s.rows.length === 1 ? 'codex' : 'codices'}</span></h2>
              {s.rows.map((row) => (
                <CodexRow key={row.codex.codex} row={row} q={q} terms={terms} view={search.view} apiBase={API}
                          onSelectWords={setPicked} />
              ))}
            </section>
          ))}
        </main>
      </div>

      {/* the library's text menu: here, reading the words in the Reading Room, editing them, citing them (the line's
          image is already on the page; comments stay out until that feature is reworked) */}
      <LineWordsToolTip selection={picked} actions={MENU_ACTIONS} onClose={closeMenu} />

      <footer className="foot">
        A <a href="https://lombardpress.org/">LombardPress</a> viewer. Lines, images and dates from the{' '}
        <a href="https://scta.info/">SCTA</a> lines API. Dates and places are still being added for many manuscripts.
      </footer>
    </div>
  );
};
