import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";

const FEED_CACHE_TTL_MS = 15 * 60 * 1000;
let cachedHosts: { hosts: Set<string>; urls: Set<string>; expiresAt: number } | null = null;

export async function refreshThreatFeeds(): Promise<{ count: number }> {
  const entries: Array<{ url: string; host: string; source: string }> = [];

  const fetchFeed = async (feedUrl: string, source: string) => {
    try {
      const res = await fetch(feedUrl, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return;
      const text = await res.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.startsWith("http://") || l.startsWith("https://"))
        .slice(0, 300);

      for (const u of lines) {
        try {
          const parsed = new URL(u);
          entries.push({ url: u.slice(0, 500), host: parsed.hostname.toLowerCase(), source });
        } catch {
          // skip malformed
        }
      }
    } catch {
      logger.warn({ source }, "Threat feed fetch skipped (offline or timeout); using cached/rules");
    }
  };

  await Promise.all([
    fetchFeed("https://openphish.com/feed.txt", "OpenPhish"),
    fetchFeed("https://urlhaus.abuse.ch/downloads/text_online/", "URLhaus"),
  ]);

  if (entries.length > 0) {
    for (const e of entries.slice(0, 200)) {
      await prisma.threatFeedUrl.upsert({
        where: { url: e.url },
        update: { source: e.source },
        create: e,
      });
    }
    cachedHosts = null; // invalidate cache
  }

  return { count: entries.length };
}

export async function getThreatFeedSets(): Promise<{ hosts: Set<string>; urls: Set<string> }> {
  const now = Date.now();
  if (cachedHosts && cachedHosts.expiresAt > now) {
    return { hosts: cachedHosts.hosts, urls: cachedHosts.urls };
  }

  try {
    const rows = await prisma.threatFeedUrl.findMany({
      select: { url: true, host: true },
      take: 1000,
    });
    const hosts = new Set(rows.map((r) => r.host.toLowerCase()));
    const urls = new Set(rows.map((r) => r.url.toLowerCase()));
    cachedHosts = { hosts, urls, expiresAt: now + FEED_CACHE_TTL_MS };
    return { hosts, urls };
  } catch {
    return { hosts: new Set(), urls: new Set() };
  }
}
