import { NextResponse } from "next/server";

const API_INTERNAL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  let itemsXml = "";
  try {
    const res = await fetch(`${API_INTERNAL}/api/radar/feed.json`, { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        items?: Array<{
          id: string;
          url: string;
          title: string;
          content_text: string;
          date_published: string;
        }>;
      };
      itemsXml = (json.items || [])
        .map(
          (item) => `<item>
  <guid isPermaLink="false">${escapeXml(item.id)}</guid>
  <title>${escapeXml(item.title)}</title>
  <link>${escapeXml(item.url)}</link>
  <description>${escapeXml(item.content_text)}</description>
  <pubDate>${new Date(item.date_published).toUTCString()}</pubDate>
</item>`
        )
        .join("\n");
    }
  } catch {
    itemsXml = "";
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>CyberShield India Fraud Radar</title>
    <link>${escapeXml(APP_URL)}/radar</link>
    <description>Verified consumer cyber-fraud alerts compiled from cited official and reputable sources. Educational awareness only.</description>
    ${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
