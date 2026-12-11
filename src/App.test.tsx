import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { App } from './App';

// The library is tested in lbp-components; here it is replaced by stand-ins that record what the app asks.
const searches: { q: string; options: Record<string, unknown>; enabled: boolean }[] = [];
vi.mock('lbp-components', () => ({
  DEFAULT_LINES_API: 'http://test/api/lines/v1',
  getCodices: async () => [
    { codex: 'ms-late', title: 'Late MS', type: 'manuscript', date: { label: '14XX', notBefore: 1400, notAfter: 1499 },
      place: { label: 'Paris, France', region: 'France' }, pages: 1, lines: 1, matched: 1 },
    { codex: 'ms-early', title: 'Early MS', type: 'manuscript', date: { label: '1275/1300', notBefore: 1275, notAfter: 1300 },
      place: null, pages: 1, lines: 1, matched: 1 },
  ],
  queryTerms: () => [],
  LineWordsToolTip: () => null,
  useLineSearch: (q: string, options: Record<string, unknown> = {}, _api?: string, enabled = true) => {
    searches.push({ q, options, enabled });
    if (!q || !enabled) return { response: null, error: null, loading: false };
    if (options.limit === 0) {
      return { loading: false, error: null, response: { q, codex: null, total: 12, limit: 0, offset: 0, results: [], facets: {
        codex: { count: 2, values: [{ id: 'ms-late', title: 'Late MS', count: 9 }, { id: 'ms-early', title: 'Early MS', count: 3 }] },
        region: { count: 1, values: [{ id: 'France', title: 'France', count: 9 }] } } } };
    }
    return { loading: false, error: null, response: { q, codex: options.codex, total: 3, limit: 5, offset: 0,
      results: [{ id: `${options.codex}/1r/1`, n: 1, column: null, region: 0, box: null, regionBox: null,
                  text: 'quod', image: null, surface: `${options.codex}/1r`, canvas: null }] } };
  },
  LineHit: ({ hit, onSelect }: { hit: { id: string }; onSelect?: (h: unknown) => void }) =>
    <button type="button" onClick={() => onSelect?.(hit)}>hit {hit.id}</button>,
  ImageSurface: ({ lineFocusId }: { lineFocusId: string }) => <div data-testid="page">{lineFocusId}</div>,
}));

beforeEach(() => { searches.length = 0; window.history.replaceState(null, '', '/'); });

describe('the Paleographinator', () => {
  it('counts the hits per codex once, then shows codices oldest first, a row of hits each', async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Word to find'), { target: { value: 'quod' } });
    fireEvent.click(screen.getByText('Search'));

    expect(await screen.findByText('13th century')).toBeInTheDocument();
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(['Early MS', 'Late MS']);
    expect(screen.getByText(/lines in/)).toHaveTextContent('12 lines in 2 codices, oldest first.');
    expect(screen.getByText('hit ms-early/1r/1')).toBeInTheDocument();
    expect(window.location.search).toBe('?q=quod');

    const counting = searches.find((s) => s.options.limit === 0)!;
    expect(counting.options).toEqual({ codexType: 'manuscript', limit: 0, facets: ['codex', 'region'], facetLimit: 0 });
    const row = searches.find((s) => s.options.codex === 'ms-late')!;
    expect(row.options).toEqual({ codex: 'ms-late', limit: 5, offset: 0 });
  });

  it('opens the page of a clicked line under its row', async () => {
    window.history.replaceState(null, '', '/?q=quod');
    render(<App />);
    fireEvent.click(await screen.findByText('hit ms-late/1r/1'));
    expect(screen.getByTestId('page')).toHaveTextContent('ms-late/1r/1');
    fireEvent.click(screen.getByText('Close page'));
    expect(screen.queryByTestId('page')).not.toBeInTheDocument();
  });

  it('searches several words as alternatives, and switches to the overview', async () => {
    window.history.replaceState(null, '', '/?q=opus%20omnipotens');
    render(<App />);
    expect(await screen.findByText(/Any of the words/)).toHaveTextContent('opus OR omnipotens');
    expect(searches.filter((s) => s.q === 'opus OR omnipotens').length).toBeGreaterThan(0);
    expect(searches.some((s) => s.q === 'opus omnipotens')).toBe(false);
    expect(document.querySelector('.codex-row')).toHaveClass('view-lines');
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));
    expect(document.querySelector('.codex-row')).toHaveClass('view-grid');
    expect(window.location.search).toBe('?q=opus+omnipotens&view=grid');
  });

  it('passes the filters to the count and keeps them in the URL', async () => {
    window.history.replaceState(null, '', '/?q=quod');
    render(<App />);
    fireEvent.click(await screen.findByLabelText(/France/));
    fireEvent.click(screen.getByLabelText('Both'));
    await waitFor(() => expect(window.location.search).toBe('?q=quod&type=all&region=France'));
    const last = searches.filter((s) => s.options.limit === 0).at(-1)!;
    expect(last.options).toEqual({ region: ['France'], limit: 0, facets: ['codex', 'region'], facetLimit: 0 });
  });
});
