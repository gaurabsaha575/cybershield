import { XMLParser } from "fast-xml-parser";
import { computeContentHash, canonicalizeUrl, normalizeText } from "./dedupe.js";
import { assertSafePublicUrl } from "./ssrfGuard.js";

export const RADAR_USER_AGENT =
  "CyberShieldIndia-FraudRadar/1.0 (+https://cybercrime.gov.in; awareness-aggregator)";

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB
const MIN_DOMAIN_INTERVAL_MS = 1500;
const domainLastFetch = new Map<string, number>();
const robotsCache = new Map<string, { disallow: string[]; expiresAt: number }>();

export interface DiscoveredItemDTO {
  originalUrl: string;
  canonicalUrl: string;
  title: string;
  snippet: string;
  publishedAt: Date | null;
  contentHash: string;
}

export interface FetchSourceResult {
  notModified: boolean;
  etag?: string;
  lastModified?: string;
  items: DiscoveredItemDTO[];
}

function truncateSnippet(raw: string, maxLen = 300): string {
  const clean = normalizeText(raw);
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trim()}...`;
}

async function waitForDomainRateLimit(host: string): Promise<void> {
  const last = domainLastFetch.get(host) ?? 0;
  const elapsed = Date.now() - last;
  if (elapsed < MIN_DOMAIN_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, MIN_DOMAIN_INTERVAL_MS - elapsed));
  }
  domainLastFetch.set(host, Date.now());
}

export function parseRobotsDisallow(robotsTxt: string): string[] {
  const lines = robotsTxt.split(/\r?\n/);
  const disallows: string[] = [];
  let applies = false;

  for (const rawLine of lines) {
    const line = rawLine.split("#")[0]?.trim() || "";
    if (!line) continue;
    const [keyPart, ...rest] = line.split(":");
    const key = keyPart?.trim().toLowerCase();
    const val = rest.join(":").trim();

    if (key === "user-agent") {
      applies = val === "*" || val.toLowerCase().includes("cybershield");
    } else if (applies && key === "disallow" && val) {
      disallows.push(val);
    }
  }
  return disallows;
}

export async function isAllowedByRobots(targetUrl: URL): Promise<boolean> {
  const origin = targetUrl.origin;
  const cached = robotsCache.get(origin);
  let disallows: string[] = [];

  if (cached && cached.expiresAt > Date.now()) {
    disallows = cached.disallow;
  } else {
    try {
      const res = await fetch(`${origin}/robots.txt`, {
        headers: { "User-Agent": RADAR_USER_AGENT },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const text = await res.text();
        disallows = parseRobotsDisallow(text.slice(0, 64_000));
      }
    } catch {
      disallows = [];
    }
    robotsCache.set(origin, { disallow: disallows, expiresAt: Date.now() + 30 * 60 * 1000 });
  }

  return !disallows.some((prefix) => prefix === "/" || targetUrl.pathname.startsWith(prefix));
}

export function parseFeedXml(xmlText: string, baseUrl: string): DiscoveredItemDTO[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const doc = parser.parse(xmlText) as Record<string, unknown>;
  const items: DiscoveredItemDTO[] = [];

  // RSS 2.0
  const rss = doc.rss as { channel?: { item?: unknown } } | undefined;
  const rssItems = rss?.channel?.item;
  const rawList = Array.isArray(rssItems) ? rssItems : rssItems ? [rssItems] : [];

  for (const entry of rawList.slice(0, 40)) {
    const e = entry as Record<string, unknown>;
    const title = normalizeText(String(e.title ?? ""));
    const link = String(e.link ?? "").trim();
    const desc = String(e.description ?? e["content:encoded"] ?? title);
    const pubRaw = e.pubDate ? String(e.pubDate) : undefined;
    if (!title || !link) continue;

    try {
      const absUrl = new URL(link, baseUrl).toString();
      const canonicalUrl = canonicalizeUrl(absUrl);
      const snippet = truncateSnippet(desc);
      const publishedAt = pubRaw && !Number.isNaN(Date.parse(pubRaw)) ? new Date(pubRaw) : null;
      items.push({
        originalUrl: absUrl,
        canonicalUrl,
        title: title.slice(0, 240),
        snippet,
        publishedAt,
        contentHash: computeContentHash(title, snippet),
      });
    } catch {
      // skip invalid item URL
    }
  }

  // Atom
  const feed = doc.feed as { entry?: unknown } | undefined;
  const atomEntries = feed?.entry;
  const atomList = Array.isArray(atomEntries) ? atomEntries : atomEntries ? [atomEntries] : [];

  for (const entry of atomList.slice(0, 40)) {
    const e = entry as Record<string, unknown>;
    const rawTitle = e.title as { "#text"?: string } | string | undefined;
    const title = normalizeText(
      typeof rawTitle === "object" ? String(rawTitle?.["#text"] ?? "") : String(rawTitle ?? "")
    );
    const rawLink = e.link as { "@_href"?: string } | Array<{ "@_href"?: string }> | string | undefined;
    const link = Array.isArray(rawLink)
      ? String(rawLink[0]?.["@_href"] ?? "")
      : typeof rawLink === "object"
      ? String(rawLink?.["@_href"] ?? "")
      : String(rawLink ?? "");
    const desc = String(e.summary ?? e.content ?? title);
    const pubRaw = e.updated || e.published ? String(e.updated || e.published) : undefined;

    if (!title || !link) continue;
    try {
      const absUrl = new URL(link, baseUrl).toString();
      const canonicalUrl = canonicalizeUrl(absUrl);
      const snippet = truncateSnippet(desc);
      const publishedAt = pubRaw && !Number.isNaN(Date.parse(pubRaw)) ? new Date(pubRaw) : null;
      items.push({
        originalUrl: absUrl,
        canonicalUrl,
        title: title.slice(0, 240),
        snippet,
        publishedAt,
        contentHash: computeContentHash(title, snippet),
      });
    } catch {
      // skip
    }
  }

  return items;
}

export function parseWebpageWatch(htmlText: string, baseUrl: string): DiscoveredItemDTO[] {
  const titleMatch = htmlText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch = htmlText.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i
  );
  const pageTitle = normalizeText(titleMatch?.[1] || "");
  const pageSnippet = truncateSnippet(descMatch?.[1] || pageTitle);

  const items: DiscoveredItemDTO[] = [];
  if (pageTitle) {
    const canonicalUrl = canonicalizeUrl(baseUrl);
    items.push({
      originalUrl: baseUrl,
      canonicalUrl,
      title: pageTitle.slice(0, 240),
      snippet: pageSnippet,
      publishedAt: null,
      contentHash: computeContentHash(pageTitle, pageSnippet),
    });
  }
  return items;
}

export async function fetchRadarSource(params: {
  url: string;
  type: "RSS" | "ATOM" | "SEARCH_QUERY" | "WEBPAGE_WATCH";
  etag?: string | null;
  lastModified?: string | null;
}): Promise<FetchSourceResult> {
  if (params.type === "SEARCH_QUERY") {
    return { notModified: false, items: [] };
  }

  const parsedUrl = await assertSafePublicUrl(params.url);
  const allowed = await isAllowedByRobots(parsedUrl);
  if (!allowed) {
    throw new Error("ROBOTS_DISALLOWED");
  }

  await waitForDomainRateLimit(parsedUrl.hostname);

  const headers: Record<string, string> = {
    "User-Agent": RADAR_USER_AGENT,
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html",
  };
  if (params.etag) headers["If-None-Match"] = params.etag;
  if (params.lastModified) headers["If-Modified-Since"] = params.lastModified;

  let res: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(parsedUrl.toString(), {
        headers,
        signal: AbortSignal.timeout(10_000),
      });
      if (res.status < 500) break;
    } catch (err) {
      if (attempt === 1) throw err;
    }
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }

  if (!res) throw new Error("FETCH_FAILED");
  if (res.status === 304) {
    return { notModified: true, items: [] };
  }
  if (!res.ok) {
    throw new Error(`FETCH_HTTP_${res.status}`);
  }

  const contentLength = Number(res.headers.get("content-length") || "0");
  if (contentLength > MAX_BODY_BYTES) {
    throw new Error("FETCH_BODY_TOO_LARGE");
  }

  const text = (await res.text()).slice(0, MAX_BODY_BYTES);
  const etag = res.headers.get("etag") || undefined;
  const lastModified = res.headers.get("last-modified") || undefined;

  const items =
    params.type === "WEBPAGE_WATCH"
      ? parseWebpageWatch(text, parsedUrl.toString())
      : parseFeedXml(text, parsedUrl.toString());

  return { notModified: false, etag, lastModified, items };
}
