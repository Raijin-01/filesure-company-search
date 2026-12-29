# Phase 2 · Company search

The engine runs locally in the browser. The starter page is unchanged. From the repo root on Node 24 run

```sh
npm ci
npm run check
node scripts/analyze.mjs
node scripts/evaluate.mjs
```

The SQLite script reproduces the [dataset profile](data-analysis.md). The [evaluation script](../scripts/evaluate.mjs) reads the tracked CSV and invokes the same TypeScript parser and search code as the browser. SQLite is only used offline.

## Calling the engine

```ts
import { loadCompanies } from './data/companies'
import { createSearch } from './search/search'

const search = createSearch(await loadCompanies())
const hits = search('Harbourly Electricals Private Limited', {
  state: 'Telangana', status: 'Active',
})
```

This returns Manthan Logistics Private Limited, number `U16488TG1997PTC100685`. The hit has `kind: 'historical'`, `field: 'oldName'`, the original alias in `matchedValue`, and `approximate: false`. Render the registered spelling from `company.name`. Show the alias when it explains the match. Fuzzy names, corrected suffixes and number suggestions are marked approximate. Only fuzzy hits have a numeric score, where lower is closer.

### Data and indexing

- [companies.ts](../src/data/companies.ts) loads the original CSV through Vite's lazy raw import. Calls share a promise. A failure rejects and clears the cached promise. Papa Parse preserves text, including number strings. The parser checks the exact header, 600 records, seven fields per record, required values, known statuses, unique numbers, number shape, calendar dates, embedded year and safe nonnegative capital. It rejects invalid input before returning a directory. Empty historical names become null. State labels come from the supplied file.
- [index.ts](../src/search/index.ts) builds a number map, 690 name entries (600 registered, 90 former) and a vocabulary for Fuse. Call `createSearch` once per directory. A linear scan is small here and preserves every collision. [match.ts](../src/search/match.ts) applies state and status together before ranking, including for approximate results.
- [normalize.ts](../src/search/normalize.ts) builds lookup strings independently of display values. Literal comparisons apply Unicode NFKC, case folding via lowercase and whitespace cleanup. The second key treats punctuation as separators and expands whole words Pvt and Ltd. India remains significant.

### Ranking and boundaries

[search.ts](../src/search/search.ts) routes queries. [rank.ts](../src/search/rank.ts) orders hits and retains the best reason per company number. Distinct numbers always remain distinct.

1. Exact number wins. Digit-bearing queries use the number path because no name in this snapshot contains digits. Ignore whitespace and case. On a miss, consider only 20–22 alphanumeric characters. [edit.ts](../src/search/edit.ts) accepts one insertion, deletion, substitution or adjacent swap. Short number fragments give no suggestions.
2. Exact registered spelling precedes exact historical spelling. For Harbourly Electricals Private Limited the current Rajasthan record comes first without filters.
3. Exact historical spelling precedes normalized names. For Aarohan Foods Pvt Ltd the two exact historical hits precede both registrations ending in Private Limited. For Quillon Packaging Pvt. Ltd. the periods make both matches normalized, so the current record wins.
4. Normalized equality precedes a full-name prefix, then unordered meaningful words. Private and Limited are excluded at the word stage. The last word of a multiword query may be a prefix of at least three characters. A suffix-only or punctuation-only query returns nothing. Empty or whitespace-only input returns the filtered directory. Inputs over 128 characters after whitespace cleanup return nothing.
5. If direct matches are absent, Fuse searches unknown words of length 4–32 against the vocabulary. Known words must match exactly. All words must match the same name entry. Require each score and the relative length difference (absolute length gap divided by query word length) to be at most 0.30. Average the best per-word scores. A verified adjacent swap costs one edit divided by word length. Return all ranked matches.

Within a tier, break ties by fuzzy score when present, matching legal form and word count for fuzzy full names, current before former, then registered name and number using English collation. This keeps the ordering stable when input rows are reversed.

## Phase 2 baseline evaluation (2dbf35a)

See [Phase 2.1 robustness results](search-robustness.md) for the current measurements and suffix correction rules.

[Hand-labeled cases](../src/search/scenarios.ts) were committed in `4a62925` before implementation. The 44 positive queries contain 72 target occurrences, counting a number again when it is relevant to another query. They include 28 single-target queries and 16 multi-target queries. The 12 unrelated queries include plausible near misses. Seven additional boundary inputs, empty directory queries and regression probes are tested separately.

Top-1 accuracy counts correct first results among single-target cases. Top-5 recall divides the total labeled targets found in the first five by 72 (micro-average). A negative query is a false positive if it returns any row. The final column counts those returned rows. All settings use the same labels and the same threshold for Fuse and the length guard.

| Threshold | Top-1 / 28 | Top-5 / 72 | Negative queries with hits / 12 | False rows |
| ---: | ---: | ---: | ---: | ---: |
| 0.15 | 23 | 64 | 0 | 0 |
| 0.20 | 25 | 66 | 0 | 0 |
| 0.25 | 27 | 68 | 0 | 0 |
| **0.30** | **28** | **72** | **0** | **0** |
| 0.35 | 28 | 72 | 1 | 3 |
| 0.40 | 28 | 72 | 1 | 3 |

**0.30** was the lowest tested setting with 100% top-1 and 100% top-5 recall. At 0.25, Devgrii Agro and Manhtan Logistics missed four targets. At 0.35 and 0.40, Girder Infra returned three irrelevant companies.

### Timing

Measured on Windows x64, Node 24.11.1, using performance.now and nearest-rank percentiles. The script warms up ten builds and ten passes of the 56 queries, then records 100 builds and 100 passes in fixture order. Construction includes name normalization, maps and Fuse setup. Query times include filtering and ranking on a reused index.

| Operation | Samples | Median | p95 |
| --- | ---: | ---: | ---: |
| Index construction | 100 | 0.7878 ms | 1.2463 ms |
| Search | 5,600 | 0.0176 ms | 0.0896 ms |

These are warm local measurements. They exclude loading, CSV parsing, directory browsing, rendering and network time. Browser and device timings will vary. The hand-labeled set was used for tuning and contains several variations of the same names. It does not estimate unseen-query accuracy or measure precision among lower-ranked alternatives. The default can miss short or heavily mistyped words, and exact vocabulary words suppress fuzzy corrections.

### Failures and corrections

The first search test run could not import the engine before it existed. The initial implementation passed the original cases. Additional probes then exposed seven false positives, including hand matching Chandika and ware matching Software. Infra Girn also fell through to fuzzy matching. All eight regression tests failed before the fixes. The length guard rejects disproportionate substring matches and the final partial word now receives deterministic token handling. The original labels were unchanged.

The final suite also looks up every company by number, every registered name and every nonempty old name. It checks identity retention, reversed input order, combined filters and invalid data. The production app still uses the starter entry point, so the data and search entry points were also bundled in memory with Vite to verify browser compatibility.
