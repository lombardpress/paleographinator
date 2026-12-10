# Paleographinator

How was a word written? Search for a word and see it in the hand of each manuscript and early printed book,
codex by codex, in date order: a small Cappelli or Derolez for the SCTA's codices. A LombardPress viewer, and the
rebuild of the 2017 Paleographinator on the SCTA lines API. It replaces the old app in the same repository
(`lombardpress/paleographinator`; the old code is on the `legacy` branch) and at the same address,
https://lombardpress.org/paleographinator/.

It is also the worked example of the LombardPress principles (`../lbp-components/docs/principles.md`): the data
comes from the SCTA, the general pieces from lbp-components, and only the layout is the app's own.

## Run it

```bash
npm install        # links ../lbp-components/dist: build the library first (npm run build-library there)
npm run dev        # http://localhost:5173/paleographinator/
npm test           # vitest
npm run build      # type check, then dist/
```

After rebuilding lbp-components, restart the dev server with `npx vite --force`: Vite keeps its own prebuilt copy
of the library and doesn't notice the new build.

The lines API is `https://scta.info/api/lines/v1` unless `VITE_LINES_API` says otherwise
(e.g. `VITE_LINES_API=http://localhost:8010/api/lines/v1 npm run dev` for a local scta-api).

## Deploy

```bash
npm run deploy     # tests, build, then publish dist/ to the gh-pages branch
```

GitHub Pages serves the `gh-pages` branch at https://lombardpress.org/paleographinator/ (the `base` in
`vite.config.ts`). The build runs here, not in a GitHub workflow, because lbp-components is linked from
`../lbp-components/dist`; once the library is a published package the build can move to GitHub Actions. Commit
first: each deploy is labelled with the commit it was built from.

`public/service-worker.js` exists only to remove the old app's service worker from returning visitors' browsers.

## How it works

1. **One request for the picture:** `/search?q=…&limit=0&facets=codex,region&facetLimit=0` (with the filters)
   gives the number of matching lines in each codex and region, and no lines.
2. **The app arranges it:** with `/codices` (type, date, place; loaded once) it orders the codices with hits by
   date, a section per century, undated last (`src/arrange.ts`).
3. **One request per row, when it scrolls into view:** `/search?q=…&codex=X&limit=5&offset=…`.

The search lives in the URL (`?q=quod&type=all&region=France&from=1200&to=1400&view=grid`), so any view can be
bookmarked or cited. The default is manuscripts only; `type=book` or `type=all` adds the printed books.

- **Several words are alternatives:** `opus omnipotens` is sent as `opus OR omnipotens`, for reading an
  abbreviation you can't yet resolve. A query that uses the API's syntax (quotes, `AND`, `OR`, `NOT`, `NEAR`,
  parentheses) goes as written. (`src/query.ts`, `apiQuery`.) The API already had `OR`; only the app's default
  differs from the general search, so this stays in the app.
- **Two views:** *Lines* (the default) shows each line as wide as its row, to read the hand; *Overview* puts five
  side by side, to scan many codices quickly.

## What comes from where

| Piece | From | Why there |
| --- | --- | --- |
| Line search, counts per codex, filters | scta-api lines API | Data: general, used by every viewer that searches lines. |
| Codex type, date, place | the CDFs, through the graph and `/codices` | Data. Dates and places follow the cdf-schema convention. |
| `useLineSearch`, `getCodices`, `queryTerms` | lbp-components | Fetching and query rules defined by the API, not by a layout. |
| `LineHit` (one line: place, image, marked text) | lbp-components | Every line-search viewer shows hits. |
| `ImageSurface` (the page, the line focused) | lbp-components | The general page viewer. |
| Rows of five per codex, sections by century, the filters, URL state | this app | The Paleographinator's own design. |

## Known gaps

- **Data:** about half the manuscripts with lines have no date, and almost none has a place, so most manuscript
  hits fall under "Undated" and "Place unknown". Fixing that is CDF work (`../../scta/cdf-schema/readme.md`).
- **Library packaging,** to fix in lbp-components rather than here:
  - It ships no TypeScript declarations; `src/lbp-components.d.ts` copies the types this app uses.
  - Its `package.json` doesn't export `style.css`; `vite.config.ts` aliases it.
  - It doesn't tree-shake: the library's build is one pre-bundled chunk with its dependencies inside, so an app
    that imports a single constant still gets about 3.7 MB (measured December 2026), and its CSS is one file of
    1.75 MB. Fixing it means building one file per module (`preserveModules`), leaving the dependencies out of
    the bundle, marking `"sideEffects"`, and CSS per component.
  - Its stylesheet has global rules (Bootstrap, and an unscoped `.results`) that reach into the app; the app avoids
    the class name and sets its own base styles after it.
  - Its own `node_modules` has a second React; `vite.config.ts` dedupes it.
