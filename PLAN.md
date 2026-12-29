# Implementation plan

The audience is a CA, lawyer or business owner verifying which entity a name refers to. Success means finding the correct record and distinguishing it from close alternatives.

## 1. Inspect and import the CSV
Place the supplied file at data/companies.csv. Inspect encoding, headers, quoted fields, missing values, former-name separators, duplicate identifiers and near-twins. Confirm 600 records and document any discrepancy. Parse once with Papa Parse. Keep raw display values and build separate search keys. Surface malformed data as a loading error.

## 2. Define relevance with tests
Select examples from the actual records and record expected identifiers before tuning. Compare exact, partial and typo matches. Normalize case, whitespace and punctuation. Test suffix variants without merging distinct entities. Start with exact identifiers first, then exact current or former names, prefix and token matches, then bounded fuzzy matches using Fuse.js. Test a mistyped number separately and label approximate matches clearly. Break ties deterministically. Check that unrelated strings return zero results and filters combine with AND.

## 3. Build the page
Use a clear search label, state and status selectors, result count and reset control. Show the directory on empty input. Keep registered name, number, state and status visible together. Explain former-name matches. Switch compact desktop rows to mobile cards. When no results remain, distinguish restrictive filters from an unknown query and offer the appropriate reset.

## 4. Verify and publish
Run npm run check. Verify keyboard focus, readable contrast, phone and laptop layouts, pasted long text, punctuation, whitespace, no results and failed data loading. Review actual failures and add regression tests. Deploy dist to a free static host. Check the public URL in a signed-out browser.

## 5. Submit once
Use the original chat exports in ai-chats/ and the corresponding share links. Verify the public repository, live page, chat links and personal screen-and-camera walkthrough without signing in. Deadline is 1 January 2027 at 11:59 pm IST.
