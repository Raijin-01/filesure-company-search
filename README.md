# FileSure Company Search

A browser-based directory for checking company identities. Search registered and former names or company identification numbers (CINs), then compare records by state, status, incorporation date and paid-up capital.

## Setup

Use Node.js 24, npm and Git. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Stop the server with Ctrl+C. No API keys, environment variables or database are required. Installing dependencies requires access to the npm registry.

## Checks and production preview

```sh
npm test
npm run check
npm run build
npm run preview
```

`npm test` runs Vitest. `npm run check` runs the tests, TypeScript checks and production build. The build writes static files to `dist/`. Preview serves that build locally.

With Chrome installed, run the production browser checks after building

```sh
node scripts/browser-check.mjs
```

The Playwright checks cover five viewport widths, keyboard interaction, copying, filtering, pagination and simulated data failures. Screenshots are saved locally in the ignored `test-results/` directory.

## Search and directory

- Search updates as you type. Results prioritize exact CINs, exact registered names, exact former names, normalized names, prefixes, token matches and fuzzy names.
- Name matching ignores case and extra whitespace, treats punctuation as separators and expands Pvt and Ltd. A final token of at least three characters can match a word prefix, including in a single-word query.
- Controlled fuzzy matching handles spelling errors, adjacent swaps and some suffix mistakes. Approximate results are labelled. CIN lookup removes non-alphanumeric characters and can suggest a number within one edit, including an adjacent swap.
- Former-name hits show the matching alias. Distinct CINs remain separate even when names match.
- State and status filters combine. Empty search shows the directory, with 10 results per page. Changing the query or filters resets the page.
- Expand a company to see its registered and former names and full capital amount. Copy CIN provides confirmation. Use Tab to move between controls, Enter or Space to activate buttons, and Escape in the search field to clear it.

## Dataset and implementation

The tracked `data/companies.csv` contains 600 records, 600 unique CINs, 424 distinct registered names and 90 populated former names. It covers 10 states and four statuses. The columns are `company_number`, `name`, `old_name`, `state`, `incorporated`, `status` and `paid_up_capital_inr`.

React and TypeScript render the interface. Vite handles development and production builds, Papa Parse loads and validates the CSV, Fuse.js supports fuzzy matching, Lucide supplies icons and Inter supplies typography. Search runs locally in the browser. Data validation lives in `src/data/`, ranking in `src/search/` and UI components in `src/components/`.

## Verification and limitations

The latest check passed 130 tests and the production build. Earlier production browser checks covered 1440, 1280, 768, 390 and 360px in Chrome. See the [production review](docs/production-verification.md), [data analysis](docs/data-analysis.md) and [search robustness report](docs/search-robustness.md) for methodology and earlier measurements.

Reproduce the search evaluations with `node scripts/evaluate.mjs` and `node scripts/robustness.mjs`. Their results describe the supplied dataset and test queries. Search can miss heavily misspelled names. Queries over 128 characters return no results. The directory reflects the supplied CSV and does not verify live registry records. Clipboard access depends on browser permissions and a secure context.

## Live demo

https://filesure-company-search-kappa-three.vercel.app/
