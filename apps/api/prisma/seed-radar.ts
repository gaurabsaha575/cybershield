import type { PrismaClient, RadarSourceType, RadarTrustTier } from "@prisma/client";
import { RADAR_USER_AGENT } from "../src/radar/fetcher.js";

const CANDIDATE_SOURCES: Array<{
  name: string;
  type: RadarSourceType;
  url: string;
  trustTier: RadarTrustTier;
  language: string;
}> = [
  {
    name: "CERT-In Advisories",
    type: "WEBPAGE_WATCH",
    url: "https://www.cert-in.org.in/",
    trustTier: "OFFICIAL",
    language: "en",
  },
  {
    name: "I4C National Cyber Crime Portal",
    type: "WEBPAGE_WATCH",
    url: "https://cybercrime.gov.in/",
    trustTier: "OFFICIAL",
    language: "en",
  },
  {
    name: "RBI Press Releases",
    type: "WEBPAGE_WATCH",
    url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx",
    trustTier: "OFFICIAL",
    language: "en",
  },
  {
    name: "PIB India Official RSS",
    type: "RSS",
    url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
    trustTier: "OFFICIAL",
    language: "en",
  },
  {
    name: "NPCI Official Portal",
    type: "WEBPAGE_WATCH",
    url: "https://www.npci.org.in/",
    trustTier: "OFFICIAL",
    language: "en",
  },
  {
    name: "The Hindu Technology RSS",
    type: "RSS",
    url: "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
    trustTier: "REPUTABLE_MEDIA",
    language: "en",
  },
  {
    name: "The Indian Express Technology RSS",
    type: "RSS",
    url: "https://indianexpress.com/section/technology/feed/",
    trustTier: "REPUTABLE_MEDIA",
    language: "en",
  },
];

const SEED_QUERIES = [
  "new cyber fraud India advisory",
  "digital arrest scam new tactic India",
  "UPI fraud new modus operandi India",
  "fake loan app India advisory",
  "malicious APK scam India",
];

async function verifyUrlReachable(url: string): Promise<boolean> {
  if (process.env.VERIFY_RADAR_SOURCES === "false") return true;
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { "User-Agent": RADAR_USER_AGENT },
      signal: AbortSignal.timeout(7000),
    });
    return res.status < 400;
  } catch {
    return false;
  }
}

export async function seedRadar(prisma: PrismaClient): Promise<void> {
  for (const src of CANDIDATE_SOURCES) {
    const ok = await verifyUrlReachable(src.url);
    if (!ok) {
      console.warn(`[Radar Seed] Skipping unreachable source: ${src.name} (${src.url})`);
      continue;
    }

    await prisma.radarSource.upsert({
      where: { url: src.url },
      update: {
        name: src.name,
        type: src.type,
        trustTier: src.trustTier,
        language: src.language,
        deletedAt: null,
      },
      create: src,
    });
  }

  for (const q of SEED_QUERIES) {
    await prisma.radarQuery.upsert({
      where: { query: q },
      update: {},
      create: { query: q, language: "en", isActive: true },
    });
  }
}
