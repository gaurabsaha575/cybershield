import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";
import { seedLessons } from "./seed-lessons.js";
import { seedThreatPatterns } from "./seed-patterns.js";
import { seedQuizzesAndScenarios } from "./seed-quizzes-scenarios.js";
import { seedReportGuides } from "./seed-reports.js";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CyberShield India database...");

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
