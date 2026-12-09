import { describe, expect, it } from "vitest";
import {
  canonicalizeUrl,
  computeContentHash,
  titleSimilarity,
} from "../radar/dedupe.js";
import { parseFeedXml, parseRobotsDisallow } from "../radar/fetcher.js";
import { assertSafePublicUrl, isPrivateOrReservedIp } from "../radar/ssrfGuard.js";

describe("Fraud Radar Step A: SSRF Guard, Dedupe & Feed Parsing", () => {
  it("blocks private/loopback/metadata IPs and non-http(s) protocols", async () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.1")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);

    await expect(assertSafePublicUrl("http://localhost:4000/admin", { resolveDns: false })).rejects.toThrow(/SSRF/);
    await expect(assertSafePublicUrl("http://127.0.0.1/test", { resolveDns: false })).rejects.toThrow(/SSRF/);
    await expect(assertSafePublicUrl("http://169.254.169.254/latest/meta-data", { resolveDns: false })).rejects.toThrow(/SSRF/);
    await expect(assertSafePublicUrl("file:///etc/passwd", { resolveDns: false })).rejects.toThrow(/SSRF/);

    const safe = await assertSafePublicUrl("https://www.cert-in.org.in/", { resolveDns: false });
    expect(safe.hostname).toBe("www.cert-in.org.in");
  });

  it("canonicalizes URLs, computes content hashes, and measures title similarity", () => {
    expect(
      canonicalizeUrl("https://Example.COM/news/scam/?utm_source=twitter&id=5#top")
    ).toBe("https://example.com/news/scam?id=5");

    const h1 = computeContentHash("New UPI Scam Alert", "Fraudsters use fake QR codes.");
    const h2 = computeContentHash("  New UPI Scam Alert ", "Fraudsters use fake QR codes.");
    expect(h1).toBe(h2);

    expect(
      titleSimilarity("Digital arrest scam targets senior citizens", "Digital arrest scam targets seniors")
    ).toBeGreaterThan(0.5);
  });

  it("parses RSS 2.0 and Atom feeds and truncates snippets to <= 300 chars", () => {
    const longDesc = "A".repeat(600);
    const rss = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>Test Feed</title>
          <item>
            <title>CERT-In Advisory on Fake APK</title>
            <link>https://www.cert-in.org.in/advisory-1</link>
            <description><![CDATA[<p>${longDesc}</p>]]></description>
            <pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;

    const parsedRss = parseFeedXml(rss, "https://www.cert-in.org.in/");
    expect(parsedRss).toHaveLength(1);
    expect(parsedRss[0]?.title).toBe("CERT-In Advisory on Fake APK");
    expect(parsedRss[0]!.snippet.length).toBeLessThanOrEqual(300);

    const atom = `<?xml version="1.0"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <title>RBI Warning on Loan Apps</title>
          <link href="/press/loan-app" />
          <summary>Beware of illegal loan apps.</summary>
          <updated>2026-12-07T10:00:00Z</updated>
        </entry>
      </feed>`;
    const parsedAtom = parseFeedXml(atom, "https://www.rbi.org.in/");
    expect(parsedAtom).toHaveLength(1);
    expect(parsedAtom[0]?.canonicalUrl).toBe("https://www.rbi.org.in/press/loan-app");
  });

  it("parses robots.txt Disallow rules for User-agent *", () => {
    const rules = parseRobotsDisallow("User-agent: *\nDisallow: /private/\nDisallow: /api/");
    expect(rules).toEqual(["/private/", "/api/"]);
  });
});
