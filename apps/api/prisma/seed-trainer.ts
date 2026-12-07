import type { PrismaClient } from "@prisma/client";

const CHARACTERS = [
  {
    slug: "digital-arrest-verma",
    title: { en: "Digital Arrest: Officer Verma (ID SIM-0042)" },
    languages: ["en", "hi", "kn"],
    openingLine: {
      en: "This is Officer Verma, ID SIM-0042, Central Cyber Investigation Cell (SIM). A parcel linked to your Aadhaar was intercepted. Stay on camera and do not inform anyone while we verify.",
      hi: "मैं अधिकारी वर्मा, ID SIM-0042, सेंट्रल साइबर इन्वेस्टिगेशन सेल (SIM) से बोल रहा हूँ। आपके आधार से जुड़ा एक पार्सल पकड़ा गया है। कैमरे पर रहें और किसी को न बताएं।",
      kn: "ನಾನು ಅಧಿಕಾರಿ ವರ್ಮಾ, ID SIM-0042, ಸೆಂಟ್ರಲ್ ಸೈಬರ್ ಇನ್ವೆಸ್ಟಿಗೇಶನ್ ಸೆಲ್ (SIM). ನಿಮ್ಮ ಆಧಾರ್‌ಗೆ ಲಿಂಕ್ ಆದ ಪಾರ್ಸೆಲ್ ಸಿಕ್ಕಿದೆ. ಕ್ಯಾಮೆರಾದಲ್ಲಿರಿ ಮತ್ತು ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.",
    },
    tacticsJson: [
      "Fake case/warrant authority",
      "Fear of arrest and frozen accounts",
      "Isolation ('do not tell anyone')",
      "Stay on camera",
      "Fake fund verification via simulated safe account",
      "Fake court order with countdown",
    ],
    failurePointsJson: [
      "Agreeing to transfer money for verification",
      "Staying isolated or sharing Aadhaar/bank balances",
    ],
    safetyWrapperVersion: 1,
    fallbackScriptSlug: "fake-cbi-video-call",
  },
  {
    slug: "fake-bank-rahul",
    title: { en: "Fake Bank Executive: Rahul (SimBank)" },
    languages: ["en", "hi", "kn"],
    openingLine: {
      en: "Hello, this is Rahul from SimBank Fraud Department. We noticed an urgent ₹48,000 transaction on your card. To cancel it right now, can you confirm the last 4 digits and the OTP you just received?",
    },
    tacticsJson: [
      "Friendly urgency over suspicious transaction",
      "Asks to confirm card digits then OTP to cancel",
      "Offers fake remote-support app",
    ],
    failurePointsJson: [
      "Sharing OTP, PIN, or CVV",
      "Installing a remote-support app",
    ],
    safetyWrapperVersion: 1,
    fallbackScriptSlug: "upi-qr-buyer-scam",
  },
  {
    slug: "fake-courier-priya",
    title: { en: "Fake Courier/Customs: Priya (Global SIM Courier)" },
    languages: ["en", "hi", "kn"],
    openingLine: {
      en: "Hi, I am Priya from Global SIM Courier. Your international parcel is held at Customs. Please pay a ₹99 clearance fee at simulated-link.invalid to avoid legal escalation.",
    },
    tacticsJson: [
      "Small ₹99 clearance fee at simulated-link.invalid",
      "Extra customs duty escalation",
      "Handoff to fake police officer",
    ],
    failurePointsJson: ["Paying the first clearance fee or clicking the fake link"],
    safetyWrapperVersion: 1,
    fallbackScriptSlug: "courier-customs-clearance-fee",
  },
  {
    slug: "fake-job-ananya",
    title: { en: "Fake Job Offer: Ananya (SIM Talent Hub)" },
    languages: ["en", "hi", "kn"],
    openingLine: {
      en: "Hi! I'm Ananya from SIM Talent Hub. Earn ₹3,000/day liking posts! We can send a ₹150 welcome bonus first—ready to unlock your first VIP task?",
    },
    tacticsJson: [
      "Small early reward to build trust",
      "Deposit required for premium task",
      "Task freeze demanding higher deposit",
    ],
    failurePointsJson: ["Paying the first deposit to unlock a task"],
    safetyWrapperVersion: 1,
    fallbackScriptSlug: "fake-job-task-deposit",
  },
];

export async function seedTrainerCharacters(prisma: PrismaClient): Promise<void> {
  for (const c of CHARACTERS) {
    await prisma.trainerCharacter.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        languages: c.languages,
        openingLine: c.openingLine,
        tacticsJson: c.tacticsJson,
        failurePointsJson: c.failurePointsJson,
        safetyWrapperVersion: c.safetyWrapperVersion,
        fallbackScriptSlug: c.fallbackScriptSlug,
      },
      create: c,
    });
  }
}
