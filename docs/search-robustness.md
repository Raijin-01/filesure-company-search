# Phase 2.1 · Search robustness

The original 92 tests passed on `2dbf35a`. Independent reproduction confirmed all four reported problems. Of 20 new regression tests, 12 failed before the fixes. All 112 now pass. The original fixtures and evaluation script are unchanged.

## Reproduce

From the repository root with Node 24, run

```sh
npm ci
npm run check
node scripts/evaluate.mjs
node scripts/robustness.mjs
node scripts/robustness.mjs 0.35
```

For the baseline, use a separate checkout of `a5aa811`. That commit adds only [the robustness script](../scripts/robustness.mjs) to the old engine. Run the same commands there. The optional argument selects the threshold. The default benchmark uses 0.30.

## What changed

- **Legal endings.** Unknown suffix fragments previously became required words absent from the index. [Query normalization](../src/search/normalize.ts) now allows one edit to terminal Limited and to Private immediately before a recognized Limited. Three-letter Ltd and Pvt allow adjacent swaps only. Known meaningful vocabulary is protected. No arbitrary trailing token is discarded. Both Devgiri Agro Private Limted and Devgiri Agro Pvt Ldt went from zero to the same three CINs as the correct spelling. The hit retains the match tier and sets `approximate` to true.
- **CINs.** The [one-edit check](../src/search/edit.ts) compares the remainder after the first difference, including the possibility of two reversed neighbors. This implements the distance-one Damerau-Levenshtein bound in linear time. Exact lookup still takes priority. U68945UP1997PTC109772 now suggests U68945UP1997PTC109727 with `kind: 'suggestion'` and `approximate: true`. Two swaps still fail.
- **Short words.** Fuse can charge two edits for a swap. The old engine at 0.35 recovered Grinar Infra and Ginrar Infra, but also returned three rows for Girder Infra. At 0.30 it missed both typos. The [new fallback](../src/search/fuzzy.ts) scans the small vocabulary for an exact adjacent swap of an unknown word, charging 1 / word length against the existing threshold. Both queries now recover the same three companies as Girnar Infra. The old 0.35 setting recovered 4,232/4,270 transposition targets in the top five. The targeted rule at 0.30 recovered all 4,270 without those false hits.
- **Result completeness.** Both suggestion paths previously sliced the ranked set at five. The engine now returns the complete filtered set with the strongest hit per CIN. For ashodeep Agro Private Limited and anthan Logistics Private Limited the count rose from five to seven each. At equal fuzzy cost, a query ending in Limited favors the same private/public wording and meaningful word count. This puts the four Yashodeep and five Manthan registrations with the requested full form first. Other variants remain available. Pagination belongs to a future consumer.

## Before and after

Each cell shows old hits → new hits / eligible targets. Top-1 counts queries with a single intended CIN after ambiguity checks. Top-5 and full recall count distinct query–CIN pairs in each suite. The full column includes results beyond position five.

| Suite | Queries | Top-1 | Top-5 | Full |
| --- | ---: | ---: | ---: | ---: |
| Delete | 3,439 | 1,404 → 2,021 / 2,021 | 4,826 → 4,870 / 4,870 | 4,826 → 4,870 / 4,870 |
| Substitute | 3,505 | 1,431 → 2,059 / 2,059 | 4,918 → 4,965 / 4,965 | 4,918 → 4,965 / 4,965 |
| Swap neighbors | 3,015 | 1,180 → 1,773 / 1,773 | 4,085 → 4,270 / 4,270 | 4,085 → 4,270 / 4,270 |
| Limted | 424 | 0 → 248 / 248 | 0 → 600 / 600 | 0 → 600 / 600 |
| Ldt with Pvt where applicable | 424 | 0 → 248 / 248 | 0 → 600 / 600 | 0 → 600 / 600 |
| CIN final pair | 540 | 0 → 540 / 540 | 0 → 540 / 540 | 0 → 540 / 540 |
| Historical mutations | 2,028 | 322 → 822 / 822 | 2,005 → 2,127 / 2,127 | 2,005 → 2,127 / 2,127 |
| Shared first two words | 177 | N/A | 511 → 511 / 517 | 517 → 517 / 517 |

The 30 negative queries produced zero rows before and after at 0.30. They include the 12 original negatives, substring regressions, unrelated trailing words, suffix-only input and an incorrect CIN. The original evaluation still gives 28/28 top-1 and 72/72 top-five targets at 0.30. The new rule also passed both suites at 0.25. Keeping 0.30 preserves the existing tolerance for other typos. One warm Node 24.11.1 Windows x64 run measured median index construction of 0.652 ms and median/p95 search of 0.017/0.087 ms using the [original timing protocol](search-engine.md#timing).

## Interpretation and limits

- The generator visits all 600 registered names and 90 populated aliases. It deletes each character, substitutes x (z for x), and swaps each unequal adjacent pair within the first word. Historical results pool these operations. Suffix mutations cover all 600 records separately. The 60 unchanged final CIN pairs are excluded. Every generated mutation is checked for a case-insensitive change.
- Repeated lowercase queries share the set of originating CINs. Top-1 excludes multi-target queries and names shared across current or historical records after removing parentheses and expanding Pvt Ltd. Recall credits the originating records for each suite. Similar-name probes use all registered records sharing the first two words. Some groups exceed five, so six targets fall outside the top five even with complete retrieval.
- This measures recovery on a fixed snapshot. It does not test every word, arbitrary substitutions, real query frequencies or precision on positive queries. An unknown word close to a legal ending can still be misinterpreted. A follow-up regression check recovered all 4,550 registered and 695 historical second-word deletion cases, previously missing 184 and 21 respectively. A three-letter query word can match a four-letter word by one deletion only when a different meaningful word matches exactly in the same name. Standalone short queries still cannot trigger fuzzy search. Exact vocabulary words do not receive typo expansion. Returning every hit can expose more weak alternatives on broad queries. The negative sample is too small to establish a general false-positive rate.
