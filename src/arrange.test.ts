import type { CodexSummary } from 'lbp-components';
import { arrange, centuryTitle, placeYear } from './arrange';

const codex = (id: string, notBefore: number | null, notAfter: number | null, title = id): CodexSummary => ({
  codex: id, title, pages: 1, lines: 1, matched: 1,
  date: notBefore === null && notAfter === null ? null : { label: '', notBefore, notAfter },
});

describe('arranging codices by date', () => {
  it('places a codex at the middle of its range, or its one known end', () => {
    expect(placeYear(codex('a', 1275, 1300))).toBe(1287);
    expect(placeYear(codex('b', 779, null))).toBe(779);
    expect(placeYear(codex('c', null, 1300))).toBe(1300);
    expect(placeYear(codex('d', null, null))).toBeNull();
  });

  it('names centuries', () => {
    expect(centuryTitle(1287)).toBe('13th century');
    expect(centuryTitle(1401)).toBe('15th century');
    expect(centuryTitle(790)).toBe('8th century');
    expect(centuryTitle(1100)).toBe('12th century');
  });

  it('keeps only codices with hits, by century, oldest first, undated last', () => {
    const codices = [codex('late', 1450, 1470), codex('none', null, null), codex('early', 1201, 1210),
                     codex('mid', 1220, 1240), codex('nohits', 1250, 1250)];
    const sections = arrange(codices, { late: 3, none: 5, early: 1, mid: 2 });
    expect(sections.map((s) => s.title)).toEqual(['13th century', '15th century', 'Undated']);
    expect(sections[0].rows.map((r) => [r.codex.codex, r.hits])).toEqual([['early', 1], ['mid', 2]]);
  });
});
