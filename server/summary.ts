import type { SearchItem } from "../schemas/search.js";

export function buildSummary(query: string, items: SearchItem[]): string {
  if (items.length === 0) {
    return `No results found for \"${query}\".`;
  }

  const titles = items.slice(0, 3).map((item) => item.title);
  return `Found ${items.length} result(s) for \"${query}\". Top matches: ${titles.join(
    "; "
  )}.`;
}
