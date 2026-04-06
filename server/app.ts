import express, { type Request, type Response } from "express";
import cors from "cors";
import {
  SearchRequestSchema,
  SearchResponseSchema,
  type SearchItem,
  type SearchRequest
} from "../schemas/search.js";
import { runBrowserSearch } from "./search.js";
import { buildSummary } from "./summary.js";

type SearchFn = (request: SearchRequest) => Promise<SearchItem[]>;

export function createApp(searchFn: SearchFn = runBrowserSearch) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.post("/api/search", async (req: Request, res: Response) => {
    const parsedRequest = SearchRequestSchema.safeParse(req.body);

    if (!parsedRequest.success) {
      return res.status(400).json({
        message: "Invalid search input",
        issues: parsedRequest.error.issues
      });
    }

    try {
      const items = await searchFn(parsedRequest.data);

      const payload = SearchResponseSchema.parse({
        query: parsedRequest.data.query,
        summary: buildSummary(parsedRequest.data.query, items),
        items,
        generatedAt: new Date().toISOString()
      });

      return res.json(payload);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unexpected search error";
      return res.status(500).json({ message });
    }
  });

  return app;
}
