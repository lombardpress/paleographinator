import { apiFilters, apiQuery, readSearch, writeSearch } from './query';

describe('the search in the URL', () => {
  it('reads and writes the same search', () => {
    const s = readSearch('?q=quod&type=all&region=France&region=Italy&from=1200&to=1400&view=grid');
    expect(s).toEqual({ q: 'quod', type: 'all', regions: ['France', 'Italy'], from: 1200, to: 1400, view: 'grid' });
    expect(writeSearch(s)).toBe('?q=quod&type=all&region=France&region=Italy&from=1200&to=1400&view=grid');
  });

  it('defaults to manuscripts, and leaves the default out of the URL', () => {
    const s = readSearch('?q=quod&type=nonsense&from=abc');
    expect(s.type).toBe('manuscript');
    expect(s.from).toBeNull();
    expect(s.view).toBe('lines');
    expect(writeSearch(s)).toBe('?q=quod');
  });

  it('turns into the lines API filters, only what is set', () => {
    expect(apiFilters(readSearch('?q=quod&type=all'))).toEqual({});
    expect(apiFilters(readSearch('?q=quod&region=Iberia&from=1300'))).toEqual(
      { codexType: 'manuscript', region: ['Iberia'], dateFrom: 1300 });
  });
});

describe('the query sent to the API', () => {
  it('makes plain words alternatives', () => {
    expect(apiQuery('opus')).toBe('opus');
    expect(apiQuery('  opus   omnipotens ')).toBe('opus OR omnipotens');
    expect(apiQuery('op* omnipot*')).toBe('op* OR omnipot*');
  });

  it('sends a query that uses the syntax as written', () => {
    expect(apiQuery('opus AND dei')).toBe('opus AND dei');
    expect(apiQuery('"opus dei"')).toBe('"opus dei"');
    expect(apiQuery('opus NOT dei')).toBe('opus NOT dei');
    expect(apiQuery('(opus omnipotens)')).toBe('(opus omnipotens)');
  });
});
