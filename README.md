# FileSure company search

The [search engine](docs/search-engine.md) and CSV loader are ready for integration. The preview still shows the starter page.

## Local setup

Use Node.js 24 with npm and Git. Open the folder containing package.json in Codex. From that folder run the following commands in PowerShell or a terminal.

```sh
npm ci
npm run check
npm run dev
```

Open the local URL printed by Vite. Stop the server with Ctrl+C. No .env file, API key, database or Python virtual environment is needed.

## Development

- React and TypeScript render the interface. Vite builds the static site into dist.
- Papa Parse reads the supplied CSV. Fuse.js supports fuzzy name matching.
- npm test runs Vitest. npm run check also type-checks and builds. The GitHub workflow runs these checks on each push and pull request.
- The original CSV is tracked at data/companies.csv. Run `node scripts/evaluate.mjs` for the original evaluation and `node scripts/robustness.mjs` for the [directory-wide checks](docs/search-robustness.md).
- Keep original Markdown conversation exports in ai-chats/ before submitting. Keep secrets out of all project conversations.

## Folder guide

| Path | Purpose |
| --- | --- |
| data/ | Original company CSV |
| src/data/ | CSV parsing and field validation |
| src/search/ | Lookup logic and its tests |
| src/components/ | Reusable React components |
| ai-chats/ | Original Markdown chat exports |

## Windows and Codex

For a new checkout, open PowerShell and run

```powershell
Set-Location $HOME
git clone https://github.com/Raijin-01/filesure-company-search.git
Set-Location filesure-company-search
npm.cmd ci
npm.cmd run check
npm.cmd run dev
```

Open the cloned folder in Codex. The project instructions are in AGENTS.md. For a cloud workspace with Node 24, use npm ci as the setup command and npm run check for verification. The install step needs access to the npm registry.
