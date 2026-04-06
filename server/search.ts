import { chromium } from "playwright-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import type { Page } from "playwright";
import type { SearchItem, SearchRequest } from "../schemas/search.js";
import { runMcpAssistedSearch } from "./mcp.js";

chromium.use(StealthPlugin());

type RawResult = {
  title?: unknown;
  url?: unknown;
  snippet?: unknown;
};

// ---------------------------------------------------------------------------
// Entrypoint
// ---------------------------------------------------------------------------

export async function runBrowserSearch(input: SearchRequest): Promise<SearchItem[]> {
  await runMcpAssistedSearch(input.query);

  // Use official Google Custom Search API when credentials are configured.
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_CSE_ID) {
    return runGoogleApiSearch(input);
  }

  // Fall back to Bing via Playwright (reliably works headless, no bot-wall).
  return runBingPlaywrightSearch(input);
}

// ---------------------------------------------------------------------------
// Provider 1: Google Custom Search JSON API
// ---------------------------------------------------------------------------

type GoogleCseItem = {
  title?: string;
  link?: string;
  snippet?: string;
};

type GoogleCseResponse = {
  items?: GoogleCseItem[];
  error?: { message?: string };
};

async function runGoogleApiSearch(input: SearchRequest): Promise<SearchItem[]> {
  const params = new URLSearchParams({
    key: process.env.GOOGLE_API_KEY!,
    cx: process.env.GOOGLE_CSE_ID!,
    q: input.query,
    num: String(input.maxResults),
    hl: "en",
    gl: "us"
  });

  const response = await fetch(
    `https://www.googleapis.com/customsearch/v1?${params.toString()}`
  );
  const data = (await response.json()) as GoogleCseResponse;

  if (!response.ok || data.error) {
    throw new Error(
      `Google Custom Search API error: ${data.error?.message ?? response.statusText}`
    );
  }

  const items: SearchItem[] = (data.items ?? []).slice(0, input.maxResults).map((item) => ({
    title: item.title ?? "(no title)",
    url: item.link ?? "",
    snippet: item.snippet
  }));

  return items.filter((item) => item.url.startsWith("http"));
}

// ---------------------------------------------------------------------------
// Provider 2: Bing via Playwright (headless-safe fallback)
// ---------------------------------------------------------------------------

async function runBingPlaywrightSearch(input: SearchRequest): Promise<SearchItem[]> {
  const browser = await chromium.launch({ headless: input.headless });
  const context = await browser.newContext({
    locale: "en-US",
    timezoneId: "America/New_York",
    viewport: { width: 1280, height: 900 },
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
  });
  const page = await context.newPage();
  await page.setExtraHTTPHeaders({ "accept-language": "en-US,en;q=0.9" });

  try {
    const searchUrl = `https://www.bing.com/search?q=${encodeURIComponent(input.query)}&setlang=en&cc=US&mkt=en-US&count=10`;
    await page.goto(searchUrl, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined);

    const rawItems = await extractBingResults(page);

    if (rawItems.length === 0) {
      throw new Error(
        "Bing search returned no results. Check your query or network connection."
      );
    }

    return normalizeResults(rawItems, input.maxResults);
  } finally {
    await context.close();
    await browser.close();
  }
}

async function extractBingResults(page: Page): Promise<RawResult[]> {
  return page.evaluate(() => {
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("#b_results li.b_algo")
    ).slice(0, 20);

    return cards.map((card) => {
      const link = card.querySelector<HTMLAnchorElement>("h2 a");
      const title = link?.textContent?.trim();
      const url = link?.getAttribute("href");
      const snippet =
        (
          card.querySelector<HTMLElement>(".b_caption p, .b_snippet, .b_descript")
        )?.textContent?.trim();

      return { title, url, snippet };
    });
  });
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function normalizeResults(rawItems: RawResult[], maxResults: number): SearchItem[] {
  const items: SearchItem[] = [];
  const seenUrls = new Set<string>();

  for (const item of rawItems) {
    if (items.length >= maxResults) break;
    if (typeof item.title !== "string" || item.title.length === 0) continue;
    if (typeof item.url !== "string" || item.url.length === 0) continue;

    const normalizedUrl = normalizeBingUrl(item.url);
    if (!normalizedUrl.startsWith("http") || seenUrls.has(normalizedUrl)) continue;

    seenUrls.add(normalizedUrl);
    items.push({
      title: item.title,
      url: normalizedUrl,
      snippet: typeof item.snippet === "string" && item.snippet ? item.snippet : undefined
    });
  }

  return items;
}

function normalizeBingUrl(url: string): string {
  // Bing wraps real URLs as: /ck/a?...&u=a1<base64url>&...
  if (url.includes("bing.com/ck/a") || url.startsWith("/ck/a")) {
    try {
      const parsed = new URL(url, "https://www.bing.com");
      const encoded = parsed.searchParams.get("u");
      if (encoded) {
        // Strip leading "a1" marker then base64-decode
        const b64 = encoded.startsWith("a1") ? encoded.slice(2) : encoded;
        return Buffer.from(b64, "base64url").toString("utf-8");
      }
    } catch {
      // Fall through and return original url
    }
  }

  if (url.startsWith("//")) return `https:${url}`;
  if (url.startsWith("/")) return new URL(url, "https://www.bing.com").toString();
  return url;
}
