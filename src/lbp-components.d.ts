// Types for the parts of lbp-components this app uses. The library's build ships no type declarations yet;
// these copy its interfaces (src/components/SearchLines/api.ts, LineHit, ImageSurface). Remove this file once
// the library publishes its own .d.ts.
declare module 'lbp-components' {
  import type { ComponentType } from 'react';

  export const DEFAULT_LINES_API: string;

  export interface LineSearchHit {
    id: string; n: number; column: string | null; region: number;
    box: number[] | null; regionBox: number[] | null; text: string | null;
    image: string | null; surface: string; canvas: string | null;
  }
  export type LineFacetName = 'codex' | 'codexType' | 'region' | 'century';
  export interface LineFacet { count: number; values: { id: string; title: string; count: number }[] }
  export interface LineSearchFilters {
    codexType?: 'manuscript' | 'book'; region?: string[]; dateFrom?: number; dateTo?: number;
  }
  export interface LineSearchOptions extends LineSearchFilters {
    codex?: string | null; limit?: number; offset?: number; facets?: LineFacetName[]; facetLimit?: number;
  }
  export interface LineSearchResponse {
    q: string; codex: string | null; filters?: LineSearchFilters; total: number; limit: number; offset: number;
    results: LineSearchHit[]; facets?: Partial<Record<LineFacetName, LineFacet>>;
  }
  export interface CodexDate { label: string; notBefore: number | null; notAfter: number | null }
  export interface CodexPlace { label: string; region: string | null }
  export interface CodexSummary {
    codex: string; title?: string; type?: 'manuscript' | 'book' | null;
    date?: CodexDate | null; place?: CodexPlace | null; pages: number; lines: number; matched: number;
  }
  export interface Term { words: string[]; prefix: boolean }
  export interface LineSearchState { response: LineSearchResponse | null; error: string | null; loading: boolean }

  export function getCodices(apiBase?: string): Promise<CodexSummary[]>;
  export function queryTerms(q: string): Term[];
  export function useLineSearch(q: string, options?: LineSearchOptions, apiBase?: string, enabled?: boolean): LineSearchState;

  export interface WordSegment { paragraph: string; witness: string; first: number; last: number; id: string }
  export interface LineWordSelection {
    hit: LineSearchHit; line: string; text: string; tokens: [number, number]; segments: WordSegment[]; exact: boolean;
    rect: DOMRect | null;
  }
  export type RangeAction = 'open' | 'readingRoom' | 'link' | 'edit' | 'cite' | 'image' | 'comments' | 'dictionary';
  /** The library's text menu (RangeMenu) for words picked in a line, under the words. */
  export const LineWordsToolTip: ComponentType<{
    selection: Omit<LineWordSelection, 'hit'> | null; actions?: RangeAction[];
    handleChangeInfo?: (resourceid: string) => void; handleChangeDictInfo?: (word: string) => void; onClose?: () => void;
  }>;
  export const LineHit: ComponentType<{
    hit: LineSearchHit; query?: string; terms?: Term[]; codexTitle?: string; showId?: boolean;
    onSelect?: (hit: LineSearchHit) => void; fitText?: boolean; markOnImage?: boolean;
    onSelectWords?: (selection: LineWordSelection) => void; apiBase?: string;
  }>;
  export const ImageSurface: ComponentType<{
    surfaceId: string; lineFocusId?: string; view?: 'page' | 'lines'; width?: number; apiBase?: string;
    zoom?: 'click' | 'always' | 'none';
  }>;
}
