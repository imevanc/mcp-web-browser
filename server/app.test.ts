import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("search api", () => {
  it("returns validated summary payload", async () => {
    const app = createApp(async () => [
      {
        title: "Example Domain",
        url: "https://example.com",
        snippet: "Used for illustrative examples"
      }
    ]);

    const response = await request(app).post("/api/search").send({
      query: "example domain",
      maxResults: 5,
      headless: true
    });

    expect(response.status).toBe(200);
    expect(response.body.query).toBe("example domain");
    expect(response.body.summary).toContain("Found 1 result");
    expect(response.body.items).toHaveLength(1);
  });

  it("rejects invalid input", async () => {
    const app = createApp(async () => []);

    const response = await request(app).post("/api/search").send({
      query: "x",
      maxResults: 99
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid search input");
  });
});
