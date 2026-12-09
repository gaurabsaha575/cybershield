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

  const sampleAlerts = [
    {
      slug: "sample-digital-arrest-pattern",
      title: "Sample: 'Digital Arrest' Video-Call Impersonation Pattern",
      category: "DIGITAL_ARREST" as const,
      severity: "HIGH" as const,
      verificationLevel: "OFFICIAL_ADVISORY" as const,
      confidence: 95,
      status: "PUBLISHED" as const,
      isSample: true,
      isPinned: false,
      summary:
        "Illustrative educational pattern: callers falsely claim to be police, CBI, ED, TRAI, or customs officers on a video call, allege a parcel or SIM misuse case, and pressure victims to stay on camera and transfer money for 'verification'. No genuine Indian agency conducts arrests over video call.",
      howItWorksJson: [
        "Caller creates urgency using a fake parcel, SIM deactivation, or money-laundering pretext.",
        "Victim is moved to a video call showing a fake office/uniform and a forged arrest warrant.",
        "Caller demands secrecy ('do not tell family') and transfers to a 'safe RBI verification account'.",
      ],
      redFlagsJson: [
        "Claims of 'digital arrest' or mandatory continuous video surveillance",
        "Requests to transfer funds for 'verification' or 'bail' via UPI/RTGS",
        "Pressure to stay isolated and not contact local police or family",
      ],
      whoIsTargetedJson: ["Senior citizens", "Working professionals", "Students"],
      whatToDoJson: [
        "Hang up immediately. No Indian law enforcement agency arrests anyone on video call.",
        "Never transfer money for 'verification'. Verify any concern at your local police station.",
        "If money was sent or you were threatened, call 1930 immediately and report at cybercrime.gov.in.",
      ],
      impersonatedBrandsJson: ["Police / CBI / ED (impersonated)", "TRAI / Customs (impersonated)"],
      regionsJson: ["Pan-India"],
      publishedAt: new Date(),
    },
    {
      slug: "sample-fake-bank-kyc-otp",
      title: "Sample: Fake Bank KYC Expiry & OTP Phishing Pattern",
      category: "PHISHING" as const,
      severity: "HIGH" as const,
      verificationLevel: "OFFICIAL_ADVISORY" as const,
      confidence: 95,
      status: "PUBLISHED" as const,
      isSample: true,
      isPinned: false,
      summary:
        "Illustrative educational pattern: SMS or WhatsApp messages warn that a bank account or PAN/KYC will be blocked within 24 hours and include a look-alike link designed to capture netbanking credentials, card details, and OTPs.",
      howItWorksJson: [
        "Urgent SMS/WhatsApp claims account suspension unless KYC is updated immediately.",
        "Link opens a look-alike login page mimicking an Indian bank or UPI portal.",
        "Victim enters credentials and OTP, allowing immediate unauthorized transfers.",
      ],
      redFlagsJson: [
        "24-hour account block threats with shortened or look-alike domain links",
        "Requests for OTP, ATM PIN, CVV, or netbanking password on an unverified page",
        "Sender is an ordinary 10-digit mobile number rather than an official bank header",
      ],
      whoIsTargetedJson: ["Bank & UPI customers", "First-time digital users", "Senior citizens"],
      whatToDoJson: [
        "Never click links in unexpected KYC/account-block messages. Open your bank's official app directly.",
        "No genuine bank ever asks for your OTP, PIN, or CVV.",
        "If you entered details or lost money, call your bank and dial 1930 immediately; file at cybercrime.gov.in.",
      ],
      impersonatedBrandsJson: ["Major Indian Banks (impersonated)", "UPI Apps (impersonated)"],
      regionsJson: ["Pan-India"],
      publishedAt: new Date(Date.now() - 3600_000),
    },
    {
      slug: "sample-whatsapp-apk-trojan",
      title: "Sample: Malicious APK Shared Over WhatsApp/SMS Pattern",
      category: "MALICIOUS_APP" as const,
      severity: "CRITICAL" as const,
      verificationLevel: "OFFICIAL_ADVISORY" as const,
      confidence: 95,
      status: "PUBLISHED" as const,
      isSample: true,
      isPinned: false,
      summary:
        "Illustrative educational pattern: fraudsters send Android .apk installer files disguised as bank KYC updates, traffic e-challans, wedding invites, or courier tracking apps. Once installed, the app abuses SMS and Accessibility permissions to intercept OTPs.",
      howItWorksJson: [
        "Message arrives on WhatsApp/SMS with an .apk attachment instead of a Play Store link.",
        "App requests Accessibility Service, Read SMS, and Overlay permissions.",
        "Hidden service reads incoming bank OTP SMS and forwards them silently.",
      ],
      redFlagsJson: [
        "Any .apk file sent directly in chat or downloaded outside Google Play Store",
        "Requests for Accessibility Service or Device Admin permissions for a simple utility/challan",
      ],
      whoIsTargetedJson: ["Android smartphone users", "Vehicle owners (fake e-challan)", "Bank customers"],
      whatToDoJson: [
        "Never install .apk files from WhatsApp, Telegram, or SMS links.",
        "If installed: switch off mobile data/Wi-Fi, revoke Accessibility/Device Admin in Settings, and uninstall.",
        "Change banking passwords from a clean device, call your bank, dial 1930, and report at cybercrime.gov.in.",
      ],
      impersonatedBrandsJson: ["Traffic e-Challan (impersonated)", "Banks & Couriers (impersonated)"],
      regionsJson: ["Pan-India"],
      publishedAt: new Date(Date.now() - 7200_000),
    },
  ];

  for (const sample of sampleAlerts) {
    await prisma.radarAlert.upsert({
      where: { slug: sample.slug },
      update: {
        title: sample.title,
        category: sample.category,
        severity: sample.severity,
        verificationLevel: sample.verificationLevel,
        confidence: sample.confidence,
        status: sample.status,
        isSample: true,
        summary: sample.summary,
        howItWorksJson: sample.howItWorksJson,
        redFlagsJson: sample.redFlagsJson,
        whoIsTargetedJson: sample.whoIsTargetedJson,
        whatToDoJson: sample.whatToDoJson,
        impersonatedBrandsJson: sample.impersonatedBrandsJson,
        regionsJson: sample.regionsJson,
        deletedAt: null,
      },
      create: sample,
    });
  }
}
