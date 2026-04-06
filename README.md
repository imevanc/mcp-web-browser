# MCP Web Browser (Vite + Playwright + mcp-use + Zod)

This project provides:

- A Vite + React frontend (`src/`) for entering a search query and viewing a summary.
- A Node + Express backend (`server/`) with a two-provider search pipeline.
- Shared `zod` schemas (`schemas/`) to validate all request and response payloads.

## Search providers (in priority order)

| Priority | Provider | When used |
|----------|----------|-----------|
| 1 | **Google Custom Search JSON API** | `GOOGLE_API_KEY` + `GOOGLE_CSE_ID` set in `.env` |
| 2 | **Bing via Playwright** (headless) | API keys not configured (zero-config fallback) |

## Quick start

```bash
npm install
npx playwright install   # download browser binaries once
cp .env.example .env
npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:8787`

## Google Custom Search API setup (recommended)

Free tier: **100 queries/day**, no credit card required.

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → create an API key.
2. Enable **Custom Search API** for that key.
3. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/) → create a search engine.
   - Enable **"Search the entire web"**.
   - Copy the **Search engine ID (cx)**.
4. Add both values to `.env`:

```env
GOOGLE_API_KEY=AIza...
GOOGLE_CSE_ID=1234567890abc...
```

## Scripts

```bash
npm run dev     # start both frontend and API server
npm run test    # run backend contract tests
npm run build   # production build (client + server)
npm run start   # run built server
```

## Notes

- `mcp-use` integration is optional. Set `MCP_SERVER_URL` in `.env` to enable it.
- Bing Playwright fallback works fully headless without any API key.
- Google scraping (direct) is blocked by bot-detection; use the Custom Search API instead.
