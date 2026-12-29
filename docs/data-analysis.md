# Phase 1 · Company data and search design

**Use the company number as the record key.** All 600 numbers are unique, but 308 records share a registered spelling with another company. Even after filtering by state and status, eight pairs remain indistinguishable by those three fields. Show the number beside each registered name and offer incorporation date as a second way to tell records apart.

## Reproduce the analysis

Place the supplied original at `data/companies.csv` in a checkout with Node 24. From the repository root run

```sh
npm ci
node scripts/analyze.mjs
```

The input is supplied separately. Its SHA-256 is `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`. Compare the printed digest before comparing counts. Node 24.11.1 may print an experimental SQLite warning.

JavaScript decodes UTF-8 strictly and Papa Parse reads comma-delimited strings. The TypeScript checks in [profile.ts](../scripts/profile.ts) profile each record. [analyze.mjs](../scripts/analyze.mjs) runs SQLite SQL in memory, including group counts and a self-join across different numbers. No database file or transformed CSV is written. Parse and header errors stop the run. A wrong record count or row validation error sets a failing exit code. Width errors exclude that row from SQL, so resolve errors before interpreting counts.

## Structure and quality

600 data records as expected, seven columns, valid UTF-8, no BOM and no double quotes. No CSV errors, wrong-width rows, blank required fields or failed format checks. No duplicate numbers or identical full rows. These checks measure internal consistency only. They cannot establish registry accuracy.

| CSV field | Proposed TypeScript property | Evidence and conversion |
| --- | --- | --- |
| company_number | `companyNumber: string` | All 21 characters. U, five digits, two uppercase letters, four-digit incorporation year, PTC (506) or PLC (94), six digits. Preserve every digit. |
| name | `name: string` | Required, up to 45 characters. Retain exact spelling. |
| old_name | `oldName: string \| null` | 510 empty → null. 90 populated, up to 37 characters. No punctuation or multiple-name delimiters observed. Keep as one alias. |
| state | `state: string` | Ten values. Derive options from data. |
| incorporated | `incorporated: string` | Calendar-valid YYYY-MM-DD, 1985-01-05 through 2024-12-17. All years agree with the number. Keep as date-only text to avoid time zone shifts. |
| status | `status: Status` | Use a string literal union of the four labels below. Flag unexpected labels on import. |
| paid_up_capital_inr | `paidUpCapitalInr: number` | Digit strings, all safe integers, ₹200,000–₹49,900,000. Validate before conversion. |

Treat the number pattern as a finding about this file. Keep all seven raw fields as strings until validation succeeds.

### Filter populations

| State | Records | State | Records |
| --- | ---: | --- | ---: |
| Delhi | 70 | Maharashtra | 60 |
| Uttar Pradesh | 70 | West Bengal | 57 |
| Gujarat | 67 | Kerala | 52 |
| Rajasthan | 65 | Tamil Nadu | 52 |
| Karnataka | 62 | Telangana | 45 |

| Status | Records |
| --- | ---: |
| Active | 339 |
| Amalgamated | 91 |
| Strike Off | 85 |
| Under Liquidation | 85 |

Each distribution totals 600. Default to all statuses so the 261 records outside Active remain discoverable.

## Identity and formatting

A repeated group has at least two rows. The involved count includes every row in those groups, including the first. Raw comparisons use SQLite binary equality.

| Grouping | Distinct groups | Repeated groups | Rows involved | Largest group |
| --- | ---: | ---: | ---: | ---: |
| Number | 600 | 0 | 0 | 1 |
| Registered name | 424 | 132 | 308 | 5 |
| Registered name + state + status | 592 | 8 | 16 | 2 |
| Nonempty former name | 86 | 4 | 8 | 2 |
| Normalized registered name | 417 | 138 | 321 | 5 |
| Normalized name without legal suffix | 371 | 164 | 393 | 6 |

Devgiri Chemicals Private Limited occurs five times. Even its two Active Tamil Nadu entries have different numbers, `U52469TN2007PTC116303` and `U82121TN2018PTC174117`. A name lookup must retain a list of candidates.

Current names end in Private Limited (506) or standalone Limited (94). Former names end in Private Limited (42), Pvt Ltd (35) or standalone Limited (13). Twenty current names contain parentheses around India, including 16 ending in Private Limited. No other punctuation, leading or trailing whitespace, or repeated whitespace appeared in either name column.

For the normalized comparison, lowercase, replace parentheses with spaces, trim and collapse whitespace, and expand terminal Pvt Ltd to Private Limited. Keep India as a word. For example, Aarohan Infra India Private Limited (`U63509RJ2008PTC123427`) and Aarohan Infra (India) Private Limited (`U81513WB1996PTC161102`) converge. Preserve the user's exact spelling as a tie-breaker.

Removing legal suffixes loses another 46 distinct keys. Manthan Logistics Limited (`U10105KL2018PLC137675`) joins five private companies under the same base name. Use that grouping only for broader discovery when a query omits the suffix.

### Former names that are also current names

| Comparison | Shared name keys | Former-name records | Current-name records | Cross-record pairs |
| --- | ---: | ---: | ---: | ---: |
| Raw | 29 | 30 | 46 | 48 |
| Normalized | 49 | 53 | 71 | 77 |

Each pair links a record carrying an alias to one carrying that current name. A single alias can match multiple records. No normalized alias equals its own current name. A shared name provides no evidence that the records are legally related.

- Harbourly Electricals Private Limited is current for `U78609RJ2019PTC145210` and former for Manthan Logistics Private Limited (`U16488TG1997PTC100685`).
- Quillon Packaging Pvt Ltd is former for Westbrooke Textiles Private Limited (`U11134TN2000PTC130551`). Expansion matches Quillon Packaging Private Limited (`U54976MH1996PTC143292`).
- Aarohan Foods Pvt Ltd itself occurs as an alias on both `U86370TN2015PTC152471` and `U96869UP1985PTC178638`.

## Proposed browser architecture

1. **Data layer** in `src/data/` loads the CSV once via a Vite asset URL. Parse with Papa Parse, validate headers, rows and number uniqueness, and return readonly company records or actionable loading errors. Keep the analysis scripts and SQLite outside the browser bundle.
2. **Normalization** in `src/search/` derives full names, token lists and optional suffix-free variants separately for current and former names. Keep raw display strings untouched. Build a number map and a flat array of search fields once. A scan covers just 600 records and 90 aliases.
3. **Retrieval and ranking** apply state AND status before final selection. Prefer exact number, full current name, full former name, prefix, all meaningful query tokens, then bounded typo suggestions. Within a tier prefer original spelling, then registered name and company number for stable order. Retain one result per number with its best match reason and matched alias. Keep number queries separate from name fuzziness.
4. **React** owns query and filter state and renders results, explaining former and approximate matches. Empty input shows the filtered directory. Distinguish loading failure, no match and matches excluded by filters.

### Algorithm choice

| Approach | Benefit | Cost and proposed role |
| --- | --- | --- |
| Custom relevance tiers | Explicit precedence and reproducible explanations for overlapping names | Requires tests for each rule. Use as the primary ordering mechanism. |
| Fuse.js | Already installed. Handles approximate partial text and weighted fields | Scores depend on configuration and shared words can give weak hits. Use for fallback candidates on distinctive tokens, with a tuned threshold and a result cap. |
| Levenshtein distance | Transparent insertion, deletion and substitution count | Standard dynamic programming costs O(m × n) per string pair. Whole-name distance penalizes missing suffixes and ordinary transpositions cost two edits. Consider a one-edit bound on full-length number suggestions after an exact miss. |

Start with deterministic tiers and measure Fuse.js against labeled examples before choosing a threshold. Suppress fuzzy matching for very short or suffix-only input. Bound fuzzy work for long pasted text. No performance benchmark or relevance test has been run in this phase.

### Proposed acceptance cases for review

These are expected outcomes for future tests. Typo and negative inputs are synthetic.

| Input | Expected behavior |
| --- | --- |
| `Devgiri Agro Private Limited`, Uttar Pradesh, Active | Keep both `U68945UP1997PTC109727` (1997-02-19) and `U83523UP2008PTC136853` (2008-05-25). |
| `Harbourly Electricals Private Limited` | Show the Rajasthan current match before the Telangana former match. Filtering to Telangana retains the alias match. |
| `  QUILLON   packaging pvt. ltd.  ` | Accept periods as a query variation. Rank the current full name before the labeled Westbrooke alias. Keep Quillon Packaging India Private Limited (`U66126DL1989PTC149731`) below both. |
| `U63241UP2023PTC100000` | Exact Chandika Textiles Private Limited, including its Strike Off status. A final digit changed to 1 may yield a labeled suggestion only. |
| `Chandka Textiles` | Check whether fallback retrieves `U63241UP2023PTC100000` despite a missing letter. |
| `zzqxv Private Limited` | Zero hits. Shared legal words alone cannot justify a match. |
| Spaces only, punctuation only, or 10,000 repeated letters | Spaces reset the query. Punctuation alone and long nonsense should yield no matches without triggering broad fuzzy results. |
