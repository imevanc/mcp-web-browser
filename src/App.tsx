import { FormEvent, useState } from "react";
import { searchItems } from "./api";
import type { SearchResponse } from "../schemas/search";

export function App() {
  const [query, setQuery] = useState("");
  const [maxResults, setMaxResults] = useState(5);
  const [headless, setHeadless] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await searchItems({ query, maxResults, headless });
      setResult(data);
    } catch (submitError) {
      const message =
        submitError instanceof Error ? submitError.message : "Unexpected error";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <h1>MCP Browser Search</h1>
      <p className="subtitle">
        Search the web with Playwright automation and summarize results.
      </p>

      <form onSubmit={onSubmit} className="search-form">
        <label>
          What are you looking for?
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. lightweight electric bikes for commuting"
            minLength={2}
            required
          />
        </label>

        <label>
          Max items
          <input
            type="number"
            min={1}
            max={10}
            value={maxResults}
            onChange={(event) => setMaxResults(Number(event.target.value))}
          />
        </label>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={headless}
            onChange={(event) => setHeadless(event.target.checked)}
          />
          Run browser in headless mode
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error ? <p className="error">{error}</p> : null}

      {result ? (
        <section className="result-card">
          <h2>Summary</h2>
          <p>{result.summary}</p>

          <h3>Top matches</h3>
          <ul>
            {result.items.map((item) => (
              <li key={item.url}>
                <a href={item.url} target="_blank" rel="noreferrer">
                  {item.title}
                </a>
                {item.snippet ? <p>{item.snippet}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

