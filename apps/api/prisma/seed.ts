import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";
import { seedLessons } from "./seed-lessons.js";
import { seedThreatPatterns } from "./seed-patterns.js";
import { seedQuizzesAndScenarios } from "./seed-quizzes-scenarios.js";
import { seedRadar } from "./seed-radar.js";
import { seedReportGuides } from "./seed-reports.js";
import { seedTrainerCharacters } from "./seed-trainer.js";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CyberShield India database...");

  const isProd = process.env.NODE_ENV === "production";
  const allowDemoSeed = !isProd || process.env.SEED_DEMO === "true";

  if (allowDemoSeed) {
    console.warn(
      "[SECURITY WARNING] Seeding demo accounts with the default demo password. Disable SEED_DEMO or change passwords before exposing to the public."
    );
    const defaultPass = await argon2.hash("Shield@2026!", { type: argon2.argon2id });

    await prisma.user.upsert({
      where: { email: "superadmin@cybershield.in" },
      update: {},
      create: {
        email: "superadmin@cybershield.in",
        name: "Super Admin",
        passwordHash: defaultPass,
        role: "SUPER_ADMIN",
        language: "en",
        emailVerifiedAt: new Date(),
      },
    });

    await prisma.user.upsert({
      where: { email: "admin@cybershield.in" },
      update: {},
      create: {
        email: "admin@cybershield.in",
        name: "Content Admin",
        passwordHash: defaultPass,
        role: "ADMIN",
        language: "en",
        emailVerifiedAt: new Date(),
      },
    });

    await prisma.user.upsert({
      where: { email: "citizen@cybershield.in" },
      update: {},
      create: {
        email: "citizen@cybershield.in",
        name: "Aarav Sharma",
        passwordHash: defaultPass,
        role: "USER",
        language: "en",
        emailVerifiedAt: new Date(),
        leaderboardOptIn: true,
      },
    });
  } else {
    console.log("Production mode detected (SEED_DEMO != true): skipping demo user accounts.");
  }

  const brands = [
    { brandName: "State Bank of India (SBI)", category: "BANK", officialDomains: ["onlinesbi.sbi", "sbi.co.in"] },
    { brandName: "HDFC Bank", category: "BANK", officialDomains: ["hdfcbank.com"] },
    { brandName: "ICICI Bank", category: "BANK", officialDomains: ["icicibank.com"] },
    { brandName: "Axis Bank", category: "BANK", officialDomains: ["axisbank.com"] },
    { brandName: "Punjab National Bank", category: "BANK", officialDomains: ["pnbindia.in"] },
    { brandName: "Kotak Mahindra Bank", category: "BANK", officialDomains: ["kotak.com"] },
    { brandName: "PhonePe", category: "UPI", officialDomains: ["phonepe.com"] },
    { brandName: "Google Pay", category: "UPI", officialDomains: ["pay.google.com"] },
    { brandName: "Paytm", category: "UPI", officialDomains: ["paytm.com"] },
    { brandName: "BHIM / NPCI", category: "UPI", officialDomains: ["bhimupi.org.in", "npci.org.in"] },
    { brandName: "CyberCrime Portal (I4C)", category: "GOVT", officialDomains: ["cybercrime.gov.in"] },
    { brandName: "Income Tax India", category: "GOVT", officialDomains: ["incometax.gov.in"] },
    { brandName: "UIDAI Aadhaar", category: "GOVT", officialDomains: ["uidai.gov.in"] },
    { brandName: "EPFO", category: "GOVT", officialDomains: ["epfindia.gov.in"] },
    { brandName: "RBI", category: "GOVT", officialDomains: ["rbi.org.in"] },
    { brandName: "DigiLocker", category: "GOVT", officialDomains: ["digilocker.gov.in"] },
    { brandName: "IRCTC", category: "GOVT", officialDomains: ["irctc.co.in"] },
    // GLOBAL_TECH
    { brandName: "Microsoft", category: "GLOBAL_TECH", officialDomains: ["microsoft.com", "microsoftonline.com", "live.com", "office.com"] },
    { brandName: "Google", category: "GLOBAL_TECH", officialDomains: ["google.com", "gmail.com", "accounts.google.com"] },
    { brandName: "Apple", category: "GLOBAL_TECH", officialDomains: ["apple.com", "icloud.com"] },
    { brandName: "Netflix", category: "GLOBAL_TECH", officialDomains: ["netflix.com"] },
    // ECOMMERCE
    { brandName: "Amazon", category: "ECOMMERCE", officialDomains: ["amazon.in", "amazon.com"] },
    { brandName: "Flipkart", category: "ECOMMERCE", officialDomains: ["flipkart.com"] },
    { brandName: "Meesho", category: "ECOMMERCE", officialDomains: ["meesho.com"] },
    { brandName: "Myntra", category: "ECOMMERCE", officialDomains: ["myntra.com"] },
    { brandName: "Zomato", category: "ECOMMERCE", officialDomains: ["zomato.com"] },
    { brandName: "Swiggy", category: "ECOMMERCE", officialDomains: ["swiggy.com"] },
    // SOCIAL
    { brandName: "WhatsApp", category: "SOCIAL", officialDomains: ["whatsapp.com", "wa.me"] },
    { brandName: "Instagram", category: "SOCIAL", officialDomains: ["instagram.com"] },
    { brandName: "Facebook", category: "SOCIAL", officialDomains: ["facebook.com"] },
    { brandName: "Telegram", category: "SOCIAL", officialDomains: ["telegram.org", "t.me"] },
    // TELECOM
    { brandName: "Jio", category: "TELECOM", officialDomains: ["jio.com"] },
    { brandName: "Airtel", category: "TELECOM", officialDomains: ["airtel.in"] },
    { brandName: "Vi (Vodafone Idea)", category: "TELECOM", officialDomains: ["myvi.in"] },
    { brandName: "BSNL", category: "TELECOM", officialDomains: ["bsnl.co.in"] },
    // COURIER
    { brandName: "India Post", category: "COURIER", officialDomains: ["indiapost.gov.in"] },
    { brandName: "Delhivery", category: "COURIER", officialDomains: ["delhivery.com"] },
    { brandName: "BlueDart", category: "COURIER", officialDomains: ["bluedart.com"] },
    { brandName: "DTDC", category: "COURIER", officialDomains: ["dtdc.in"] },
    { brandName: "DHL", category: "COURIER", officialDomains: ["dhl.com"] },
    { brandName: "FedEx", category: "COURIER", officialDomains: ["fedex.com"] },
  ];

  for (const b of brands) {
    await prisma.brandEntry.upsert({
      where: { brandName: b.brandName },
      update: { officialDomains: b.officialDomains, category: b.category },
      create: b,
    });
  }

  await seedLessons(prisma);
  await seedThreatPatterns(prisma);
  await seedQuizzesAndScenarios(prisma);
  await seedReportGuides(prisma);
  await seedTrainerCharacters(prisma);
  await seedRadar(prisma);

  const existingAlert = await prisma.scamAlert.count({ where: { isActive: true } });
  if (existingAlert === 0) {
    await prisma.scamAlert.create({
      data: {
        title: { en: "Fake 'Digital Arrest' Video Calls & e-Challan APKs" },
        summary: {
          en: "I4C warns citizens: No Police, CBI, ED, or Customs officer ever arrests anyone over WhatsApp/Skype video calls or demands verification transfers. Never install .apk files from SMS or WhatsApp.",
        },
        sourceName: "I4C (cybercrime.gov.in)",
        sourceUrl: "https://cybercrime.gov.in",
        threatType: "DIGITAL_ARREST",
        isActive: true,
      },
    });
  }

  console.log("Seed completed.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
