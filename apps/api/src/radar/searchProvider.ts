import { env } from "../config/env.js";
import { canonicalizeUrl, computeContentHash } from "./dedupe.js";
import type { DiscoveredItemDTO } from "./fetcher.js";

export interface SearchProvider {
  isConfigured(): boolean;
  search(query: string): Promise<DiscoveredItemDTO[]>;
}

export class EnvSearchProvider implements SearchProvider {
  isConfigured(): boolean {
    return (
      env.SEARCH_PROVIDER !== "none" &&
      Boolean(env.SEARCH_API_KEY) &&
      !env.SEARCH_API_KEY.includes("replace-with")
    );
  }

  async search(query: string): Promise<DiscoveredItemDTO[]> {
    if (!this.isConfigured()) return [];

    if (env.SEARCH_PROVIDER === "serper") {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": env.SEARCH_API_KEY,
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ q: query, gl: "in", num: 5 }),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        organic?: Array<{ title?: string; link?: string; snippet?: string }>;
      };
      return (data.organic || [])
        .filter((o) => o.title && o.link)
        .map((o) => {
          const title = String(o.title).slice(0, 240);
          const snippet = String(o.snippet || title).slice(0, 300);
          return {
            originalUrl: String(o.link),
            canonicalUrl: canonicalizeUrl(String(o.link)),
            title,
            snippet,
            publishedAt: null,
            contentHash: computeContentHash(title, snippet),
          };
        });
    }

    return [];
  }
}

export const searchProvider = new EnvSearchProvider();
