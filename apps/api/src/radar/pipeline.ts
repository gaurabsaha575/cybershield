import crypto from "node:crypto";
import type { RadarCategory, RadarTrustTier, RadarVerificationLevel, RiskLevel } from "@prisma/client";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import { fetchRadarSource } from "./fetcher.js";

export interface RadarScanStepEvent {
  step:
    | "started"
    | "fetching_sources"
    | "deduplicating"
    | "classifying"
    | "clustering"
    | "drafting"
    | "verifying"
    | "completed"
    | "error";
  message: string;
  counts?: {
    sourcesChecked?: number;
    itemsFetched?: number;
    itemsNew?: number;
    relevantItems?: number;
    alertsCreated?: number;
    alertsQueued?: number;
    alertsPublished?: number;
    failuresCount?: number;
  };
  timestamp: string;
}

let scanLock = false;
let showSamplesRuntime: boolean = env.RADAR_SHOW_SAMPLES;
let lastBackgroundTriggerAt = 0;

export const RADAR_STALE_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours
const BACKGROUND_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes

export function isRadarScanRunning(): boolean {
  return scanLock;
}

export function verifyRadarCronSecret(provided: string | undefined, expected: string): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function triggerStaleRadarScanIfNeeded(lastScanAt: Date | null): boolean {
  if (scanLock) return false;
  const now = Date.now();
  if (now - lastBackgroundTriggerAt < BACKGROUND_COOLDOWN_MS) return false;
  const isStale = !lastScanAt || now - lastScanAt.getTime() > RADAR_STALE_INTERVAL_MS;
  if (!isStale) return false;

  lastBackgroundTriggerAt = now;
  logger.info({ lastScanAt }, "Triggering background Fraud Radar scan because last scan is stale");
  void runRadarPipeline().catch((err) => {
    logger.warn({ err }, "Background Fraud Radar scan failed");
  });
  return true;
}

export function getRadarShowSamples(): boolean {
  return showSamplesRuntime;
}

export function setRadarShowSamples(value: boolean): void {
  showSamplesRuntime = value;
}

const FRAUD_CATEGORY_KEYWORDS: Array<{ category: RadarCategory; keywords: string[] }> = [
  { category: "DIGITAL_ARREST", keywords: ["digital arrest", "cbi", "ed ", "trai", "fake police", "video call arrest"] },
  { category: "UPI_PAYMENT_FRAUD", keywords: ["upi", "collect request", "qr code", "npci", "bhim", "paytm", "phonepe", "gpay"] },
  { category: "MALICIOUS_APP", keywords: ["apk", "malware", "trojan", "spyware", "play store", "accessibility", "remote access"] },
  { category: "PHISHING", keywords: ["phishing", "kyc", "otp", "smishing", "look-alike", "typosquat", "fake link", "bank sms"] },
  { category: "LOAN_APP", keywords: ["loan app", "instant loan", "harassment", "extortion"] },
  { category: "COURIER_CUSTOMS", keywords: ["courier", "customs", "fedex", "dhl", "parcel", "seized"] },
  { category: "JOB_SCAM", keywords: ["job scam", "task scam", "work from home", "part-time", "telegram task"] },
  { category: "INVESTMENT_TASK_SCAM", keywords: ["investment", "crypto", "trading scam", "ponzi", "double money"] },
  { category: "SEXTORTION", keywords: ["sextortion", "blackmail", "intimate video"] },
];

const GENERAL_INDIA_CYBER_TERMS = [
  "scam",
  "fraud",
  "cyber",
  "cybercrime",
  "phishing",
  "rbi",
  "cert-in",
  "i4c",
  "1930",
  "otp",
  "upi",
  "apk",
  "impersonat",
  "advisory",
  "digital arrest",
];

export function classifyFraudItem(title: string, snippet: string): {
  relevant: boolean;
  category: RadarCategory;
  reason: string;
} {
  const hay = `${title} ${snippet}`.toLowerCase();
  for (const entry of FRAUD_CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => hay.includes(kw))) {
      return {
        relevant: true,
        category: entry.category,
        reason: `Matched ${entry.category} keyword`,
      };
    }
  }

  if (GENERAL_INDIA_CYBER_TERMS.some((kw) => hay.includes(kw))) {
    return {
      relevant: true,
      category: "OTHER",
      reason: "Matched general cyber-fraud/advisory keyword",
    };
  }

  return {
    relevant: false,
    category: "OTHER",
    reason: "No consumer cyber-fraud keywords matched",
  };
}

export function computeVerificationLevel(
  sources: Array<{ sourceDomain: string; trustTier: RadarTrustTier }>
): { level: RadarVerificationLevel; eligibleForAutoPublish: boolean } {
  const hasOfficial = sources.some((s) => s.trustTier === "OFFICIAL");
  if (hasOfficial) {
    return { level: "OFFICIAL_ADVISORY", eligibleForAutoPublish: true };
  }
  const uniqueDomains = new Set(sources.map((s) => s.sourceDomain.toLowerCase()));
  if (uniqueDomains.size >= 2) {
    return { level: "MULTI_SOURCE_CONFIRMED", eligibleForAutoPublish: true };
  }
  return { level: "SINGLE_SOURCE_REVIEW", eligibleForAutoPublish: false };
}

function buildFeedOnlySummary(category: RadarCategory, sourceNames: string[]): {
  title: string;
  summary: string;
  severity: RiskLevel;
  howItWorks: string[];
  redFlags: string[];
  whoIsTargeted: string[];
  whatToDo: string[];
} {
  const label = category.replace(/_/g, " ").toLowerCase();
  const cited = Array.from(new Set(sourceNames)).join(", ");
  return {
    title: `Advisory Watch: ${category.replace(/_/g, " ")} Signals Reported`,
    summary: `Recent consumer-fraud reporting from ${cited} highlights activity related to ${label}. Review the cited source links directly and follow standard verification precautions.`,
    severity: category === "MALICIOUS_APP" || category === "DIGITAL_ARREST" ? "HIGH" : "MEDIUM",
    howItWorks: [
      `Scammers use ${label} pretexts to create urgency or impersonate trusted entities.`,
      "Victims are pressured to click unverified links, share OTPs/PINs, or transfer funds.",
    ],
    redFlags: [
      "Urgent demands for money, OTP, PIN, or app installation",
      "Unverified links or pressure to act without checking official channels",
    ],
    whoIsTargeted: ["General digital users", "Bank & UPI customers"],
    whatToDo: [
      "Verify independently via official websites or apps typed manually.",
      "If money was lost or credentials shared, call 1930 immediately and report at cybercrime.gov.in.",
    ],
  };
}

export async function runRadarPipeline(options?: {
  onStep?: (ev: RadarScanStepEvent) => void;
}): Promise<{
  runId: string;
  itemsFetched: number;
  itemsNew: number;
  alertsCreated: number;
  alertsPublished: number;
  alertsQueued: number;
  failuresCount: number;
}> {
  if (scanLock) {
    throw new Error("RADAR_SCAN_IN_PROGRESS");
  }
  scanLock = true;

  const emit = (
    step: RadarScanStepEvent["step"],
    message: string,
    counts?: RadarScanStepEvent["counts"]
  ) => {
    options?.onStep?.({
      step,
      message,
      counts,
      timestamp: new Date().toISOString(),
    });
  };

  const startedAt = new Date();
  let itemsFetched = 0;
  let itemsNew = 0;
  let relevantItemsCount = 0;
  let alertsCreated = 0;
  let alertsPublished = 0;
  let alertsQueued = 0;
  let failuresCount = 0;
  const errors: string[] = [];

  try {
    emit(
      "started",
      `Starting Fraud Radar scan (${env.AI_ENABLED ? "AI-assisted" : "feed-only deterministic"} mode, search: ${env.SEARCH_PROVIDER})...`
    );

    const sources = await prisma.radarSource.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: [{ trustTier: "asc" }, { name: "asc" }],
    });

    emit("fetching_sources", `Fetching ${sources.length} active monitored source(s)...`, {
      sourcesChecked: 0,
    });

    const newlySavedIds: string[] = [];

    for (let idx = 0; idx < sources.length; idx++) {
      const source = sources[idx]!;
      try {
        const fetched = await fetchRadarSource({
          url: source.url,
          type: source.type,
          etag: source.etag,
          lastModified: source.lastModified,
        });
        itemsFetched += fetched.items.length;

        let sourceNew = 0;
        for (const item of fetched.items) {
          const exists = await prisma.radarItem.findFirst({
            where: {
              OR: [{ canonicalUrl: item.canonicalUrl }, { contentHash: item.contentHash }],
            },
            select: { id: true },
          });
          if (!exists) {
            const created = await prisma.radarItem.create({
              data: {
                sourceId: source.id,
                canonicalUrl: item.canonicalUrl,
                originalUrl: item.originalUrl,
                title: item.title,
                snippet: item.snippet,
                publishedAt: item.publishedAt,
                contentHash: item.contentHash,
              },
            });
            newlySavedIds.push(created.id);
            itemsNew += 1;
            sourceNew += 1;
          }
        }

        await prisma.radarSource.update({
          where: { id: source.id },
          data: {
            lastFetchedAt: new Date(),
            failureCount: 0,
            ...(fetched.etag ? { etag: fetched.etag } : {}),
            ...(fetched.lastModified ? { lastModified: fetched.lastModified } : {}),
          },
        });

        emit(
          "fetching_sources",
          `${source.name}: ${fetched.notModified ? "304 unchanged" : `${fetched.items.length} fetched, ${sourceNew} new`}`,
          { sourcesChecked: idx + 1, itemsFetched, itemsNew, failuresCount }
        );
      } catch (err) {
        failuresCount += 1;
        const msg = err instanceof Error ? err.message : "Fetch error";
        errors.push(`${source.name}: ${msg}`);
        await prisma.radarSource.update({
          where: { id: source.id },
          data: { failureCount: { increment: 1 } },
        });
        emit("fetching_sources", `${source.name}: failed (${msg})`, {
          sourcesChecked: idx + 1,
          itemsFetched,
          itemsNew,
          failuresCount,
        });
      }
    }

    emit("deduplicating", `Deduplication complete: ${itemsFetched} scanned, ${itemsNew} unique new items saved.`, {
      itemsFetched,
      itemsNew,
    });

    // Classify & cluster PENDING items
    const pendingItems = await prisma.radarItem.findMany({
      where: { relevanceStatus: "PENDING" },
      include: { source: true },
      take: 40,
    });

    const groupedByCategory = new Map<RadarCategory, typeof pendingItems>();

    for (const item of pendingItems) {
      const cls = classifyFraudItem(item.title, item.snippet);
      if (!cls.relevant) {
        await prisma.radarItem.update({
          where: { id: item.id },
          data: { relevanceStatus: "IRRELEVANT", relevanceReason: cls.reason },
        });
        continue;
      }
      relevantItemsCount += 1;
      const list = groupedByCategory.get(cls.category) ?? [];
      list.push(item);
      groupedByCategory.set(cls.category, list);
    }

    emit(
      "classifying",
      `Classified ${pendingItems.length} pending item(s): ${relevantItemsCount} consumer-fraud relevant.`,
      { relevantItems: relevantItemsCount }
    );

    if (groupedByCategory.size > 0) {
      emit(
        "clustering",
        `Grouped relevant items into ${groupedByCategory.size} incident cluster(s).`,
        { relevantItems: relevantItemsCount }
      );

      for (const [category, clusterItems] of groupedByCategory.entries()) {
        const topicKey = `${category.toLowerCase()}-${new Date().toISOString().slice(0, 10)}`;
        const cluster = await prisma.radarCluster.upsert({
          where: { topicKey },
          update: {},
          create: { topicKey },
        });

        for (const it of clusterItems) {
          await prisma.radarItem.update({
            where: { id: it.id },
            data: { relevanceStatus: "RELEVANT", clusterId: cluster.id },
          });
        }

        const sourceInfos = clusterItems.map((it) => ({
          itemId: it.id,
          sourceName: it.source.name,
          sourceDomain: new URL(it.canonicalUrl).hostname,
          sourceUrl: it.canonicalUrl,
          trustTier: it.source.trustTier,
          publishedAt: it.publishedAt,
        }));

        if (sourceInfos.length === 0) {
          continue;
        }

        const draft = buildFeedOnlySummary(
          category,
          sourceInfos.map((s) => s.sourceName)
        );
        emit("drafting", `Drafted alert "${draft.title}" from ${sourceInfos.length} cited source(s).`);

        const verification = computeVerificationLevel(sourceInfos);
        const confidence = verification.level === "OFFICIAL_ADVISORY" ? 85 : verification.level === "MULTI_SOURCE_CONFIRMED" ? 75 : 55;
        const canAutoPublish =
          env.RADAR_AUTO_PUBLISH &&
          verification.eligibleForAutoPublish &&
          confidence >= env.RADAR_MIN_CONFIDENCE &&
          sourceInfos.length > 0;

        const status = canAutoPublish ? "PUBLISHED" : "PENDING_REVIEW";
        const slug = `${category.toLowerCase().replace(/_/g, "-")}-${crypto.randomBytes(3).toString("hex")}`;

        await prisma.radarAlert.create({
          data: {
            slug,
            clusterId: cluster.id,
            title: draft.title,
            category,
            severity: draft.severity,
            verificationLevel: verification.level,
            confidence,
            status,
            isSample: false,
            summary: draft.summary,
            howItWorksJson: draft.howItWorks,
            redFlagsJson: draft.redFlags,
            whoIsTargetedJson: draft.whoIsTargeted,
            whatToDoJson: draft.whatToDo,
            impersonatedBrandsJson: [],
            regionsJson: ["India"],
            publishedAt: status === "PUBLISHED" ? new Date() : null,
            sources: {
              create: sourceInfos.map((s) => ({
                itemId: s.itemId,
                sourceName: s.sourceName,
                sourceDomain: s.sourceDomain,
                sourceUrl: s.sourceUrl,
                trustTier: s.trustTier,
                publishedAt: s.publishedAt,
              })),
            },
          },
        });

        alertsCreated += 1;
        if (status === "PUBLISHED") alertsPublished += 1;
        else alertsQueued += 1;

        emit(
          "verifying",
          `${draft.title}: ${verification.level} (${confidence}%) -> ${status === "PUBLISHED" ? "Published" : "Queued for review"}`,
          { alertsCreated, alertsPublished, alertsQueued }
        );
      }
    }

    const runLog = await prisma.radarRunLog.create({
      data: {
        status: failuresCount > 0 && itemsFetched === 0 ? "PARTIAL_FAILURE" : "SUCCESS",
        itemsFetched,
        itemsNew,
        alertsCreated,
        alertsUpdated: 0,
        failuresCount,
        tokensUsed: 0,
        errorSummary: errors.length > 0 ? errors.slice(0, 5).join(" | ") : null,
        startedAt,
        finishedAt: new Date(),
      },
    });

    emit(
      "completed",
      `Scan complete: ${itemsFetched} fetched, ${itemsNew} new, ${alertsPublished} published, ${alertsQueued} queued for review.`,
      { itemsFetched, itemsNew, relevantItems: relevantItemsCount, alertsCreated, alertsPublished, alertsQueued, failuresCount }
    );

    logger.info({ runId: runLog.id, itemsFetched, itemsNew, alertsCreated, failuresCount }, "Radar pipeline finished");

    return {
      runId: runLog.id,
      itemsFetched,
      itemsNew,
      alertsCreated,
      alertsPublished,
      alertsQueued,
      failuresCount,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Pipeline failed";
    emit("error", msg);
    await prisma.radarRunLog.create({
      data: {
        status: "FAILED",
        itemsFetched,
        itemsNew,
        alertsCreated,
        failuresCount: failuresCount + 1,
        errorSummary: msg,
        startedAt,
        finishedAt: new Date(),
      },
    });
    throw err;
  } finally {
    scanLock = false;
  }
}
