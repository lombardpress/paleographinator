// One codex's row: its name, date and place, and five of its lines for the search, a page of five at a time.
// It fetches only once it scrolls near the screen, so a search over a hundred codices costs a request per row
// the reader actually reaches.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ImageSurface, LineHit, useLineSearch } from 'lbp-components';
import type { LineSearchHit, LineWordSelection, Term } from 'lbp-components';
import type { Row } from './arrange';
import type { View } from './query';

export const PER_ROW = 5;

interface Props {
  row: Row;
  q: string;
  terms: Term[];
  view: View;
  apiBase: string;
  /** Words picked in a line's text (select some, or click one). */
  onSelectWords?: (selection: LineWordSelection) => void;
}

/** True once the element has come within a screen of the viewport (and stays true). */
const useNearScreen = <T extends Element>() => {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (near || !ref.current) return;
    // rows already near the screen load at once, without waiting for the observer's first report
    const top = ref.current.getBoundingClientRect().top;
    if (top < window.innerHeight + 600) { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '600px 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);
  return [ref, near] as const;
};

export const CodexRow = ({ row, q, terms, view, apiBase, onSelectWords }: Props) => {
  const { codex, hits } = row;
  const [ref, near] = useNearScreen<HTMLElement>();
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<LineSearchHit | null>(null);
  const options = useMemo(() => ({ codex: codex.codex, limit: PER_ROW, offset }), [codex.codex, offset]);
  const { response, error, loading } = useLineSearch(q, options, apiBase, near);

  useEffect(() => { setOffset(0); setOpen(null); }, [q]);

  const shown = response?.results ?? [];
  const last = offset + shown.length;
  const move = (to: number) => { setOffset(to); setOpen(null); };

  return (
    <article className={`codex-row view-${view}`} ref={ref} aria-label={codex.title ?? codex.codex}>
      <header className="codex-row-head">
        <h3>
          <a href={`https://scta.info/resource/${codex.codex}`} target="_blank" rel="noreferrer">
            {codex.title ?? codex.codex}
          </a>
        </h3>
        <div className="codex-row-meta">
          <span className="codex-date">{codex.date?.label || 'undated'}</span>
          {codex.place?.label && <span className="codex-place">{codex.place.label}</span>}
          {codex.type === 'book' && <span className="codex-type">printed</span>}
          <span className="codex-hits">{hits.toLocaleString()} {hits === 1 ? 'line' : 'lines'}</span>
        </div>
      </header>

      {error && <p className="row-error">{error}</p>}
      {!response && !error && <div className="row-placeholder">{near && loading ? 'Loading…' : ''}</div>}
      {response && (
        <ol className="codex-row-hits" start={offset + 1}>
          {shown.map((hit) => (
            <li key={hit.id} className={open?.id === hit.id ? 'open' : undefined}>
              <LineHit hit={hit} terms={terms} showId={view === 'lines'} fitText={view === 'lines'} markOnImage
                       onSelect={(h) => setOpen(open?.id === h.id ? null : h)}
                       onSelectWords={onSelectWords} apiBase={apiBase} />
            </li>
          ))}
        </ol>
      )}

      {hits > PER_ROW && response && (
        <nav className="codex-row-pager" aria-label={`More lines in ${codex.title ?? codex.codex}`}>
          <button type="button" disabled={offset === 0} onClick={() => move(Math.max(0, offset - PER_ROW))}>
            ← Previous
          </button>
          <span>{offset + 1}–{last} of {hits.toLocaleString()}</span>
          <button type="button" disabled={last >= hits} onClick={() => move(offset + PER_ROW)}>Next →</button>
        </nav>
      )}

      {open && (
        <div className="codex-row-page">
          <div className="codex-row-page-bar">
            <span>{open.surface.split('/')[1]}, line {open.n}</span>
            <button type="button" onClick={() => setOpen(null)}>Close page</button>
          </div>
          <ImageSurface surfaceId={open.surface} lineFocusId={open.id} width={720} apiBase={apiBase} />
        </div>
      )}
    </article>
  );
};
