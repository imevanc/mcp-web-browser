import {
  SearchRequestSchema,
  SearchResponseSchema,
  type SearchRequest,
  type SearchResponse
} from "../schemas/search";

export async function searchItems(payload: SearchRequest): Promise<SearchResponse> {
  const validRequest = SearchRequestSchema.parse(payload);

  const response = await fetch("/api/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(validRequest)
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof body?.message === "string" ? body.message : "Search request failed";
    throw new Error(message);
  }

  return SearchResponseSchema.parse(body);
}

