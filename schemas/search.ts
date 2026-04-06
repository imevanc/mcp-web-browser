import { z } from "zod";

export const SearchRequestSchema = z.object({
  query: z.string().min(2, "Query must be at least 2 characters long"),
  maxResults: z.number().int().min(1).max(10).default(5),
  headless: z.boolean().default(true)
});

export const SearchItemSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  snippet: z.string().optional()
});

export const SearchResponseSchema = z.object({
  query: z.string(),
  summary: z.string(),
  items: z.array(SearchItemSchema),
  generatedAt: z.string().min(1)
});

export type SearchRequest = z.infer<typeof SearchRequestSchema>;
export type SearchItem = z.infer<typeof SearchItemSchema>;
export type SearchResponse = z.infer<typeof SearchResponseSchema>;
