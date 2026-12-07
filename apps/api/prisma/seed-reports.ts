import type { IncidentType, PrismaClient } from "@prisma/client";

const GUIDES: Array<{
  incidentType: IncidentType;
  title: { en: string; hi?: string; kn?: string };
  stepsJson: string[];
  helplinesJson: Array<{ name: string; value: string }>;
}> = [
  {
    incidentType: "MONEY_LOST",
    title: {
      en: "Money Lost via UPI, Card, or NetBanking",
      hi: "UPI, कार्ड या नेटबैंकिंग से पैसे कट गए",
      kn: "UPI, ಕಾರ್ಡ್ ಅಥವಾ ನೆಟ್‌ಬ್ಯಾಂಕಿಂಗ್ ಮೂಲಕ ಹಣ ಕಳೆದುಹೋಗಿದೆ",
    },
    stepsJson: [
      "GOLDEN HOUR: Call 1930 immediately (within 1–2 hours is critical to freeze the fraudster's account).",
      "File a financial cyber-fraud complaint at https://cybercrime.gov.in and save the Acknowledgement Number.",
      "Call your bank's official 24x7 fraud helpline (number on the back of your card) to block your Debit/Credit card, UPI ID, and NetBanking.",
      "Preserve evidence: take screenshots of UPI Transaction ID (UTR), SMS alerts, fraudster's phone number, and chat history.",
      "Visit your nearest police station / Cyber Cell with your Acknowledgement Number and bank statement.",
    ],
    helplinesJson: [
      { name: "National Cyber Crime Helpline", value: "1930" },
      { name: "National Cyber Crime Portal", value: "https://cybercrime.gov.in" },
    ],
  },
  {
    incidentType: "OTP_SHARED",
    title: {
      en: "Shared OTP, PIN, or CVV by Mistake",
      hi: "गलती से OTP, PIN या CVV साझा हो गया",
      kn: "ತಪ್ಪಾಗಿ OTP, PIN ಅಥವಾ CVV ಹಂಚಿಕೊಂಡಿದ್ದೀರಿ",
    },
    stepsJson: [
      "Immediately block your card and disable UPI / NetBanking from your official bank app or by calling your bank.",
      "Check recent transactions for any unauthorised debits.",
      "If any money was debited, call 1930 immediately and report at cybercrime.gov.in.",
      "Change your NetBanking password, UPI PIN, and email password from a clean device.",
    ],
    helplinesJson: [
      { name: "National Cyber Crime Helpline", value: "1930" },
      { name: "National Cyber Crime Portal", value: "https://cybercrime.gov.in" },
    ],
  },
  {
    incidentType: "MALICIOUS_APP_INSTALLED",
    title: {
      en: "Installed a Suspicious APK (e-Challan / Wedding / Remote App)",
      hi: "संदिग्ध APK ऐप इंस्टॉल हो गया",
      kn: "ಅನುಮಾನಾಸ್ಪದ APK ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಆಗಿದೆ",
    },
    stepsJson: [
      "Turn on Airplane Mode or switch off Wi-Fi and Mobile Data immediately to stop remote control.",
      "Go to Settings > Security > Device Admin Apps and deactivate any suspicious app.",
      "Go to Settings > Apps and uninstall the suspicious app (also check Accessibility Services).",
      "From another clean phone, call your bank to temporarily freeze NetBanking/UPI and call 1930 if money was lost.",
      "If unsure the phone is clean, back up essential photos/contacts and perform a Factory Reset.",
    ],
    helplinesJson: [
      { name: "National Cyber Crime Helpline", value: "1930" },
      { name: "National Cyber Crime Portal", value: "https://cybercrime.gov.in" },
    ],
  },
  {
    incidentType: "PHISHING_LINK_CLICKED",
    title: {
      en: "Clicked a Phishing Link or Entered Details on Fake Site",
      hi: "नकली लिंक पर क्लिक किया या जानकारी दर्ज की",
      kn: "ನಕಲಿ ಲಿಂಕ್ ಕ್ಲಿಕ್ ಮಾಡಿದ್ದೀರಿ ಅಥವಾ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿದ್ದೀರಿ",
    },
    stepsJson: [
      "Close the browser tab immediately and clear browser site data.",
      "If you entered banking passwords or card details, change your password and block your card right away.",
      "Enable 2-Factor Authentication on your email and banking accounts.",
      "Report the phishing URL on Chakshu (sancharsaathi.gov.in) or cybercrime.gov.in.",
    ],
    helplinesJson: [
      { name: "Chakshu Fraud Reporting", value: "https://sancharsaathi.gov.in" },
      { name: "National Cyber Crime Portal", value: "https://cybercrime.gov.in" },
    ],
  },
  {
    incidentType: "DIGITAL_ARREST_CALL",
    title: {
      en: "Received a Fake Police / CBI / TRAI 'Digital Arrest' Call",
      hi: "नकली पुलिस / CBI / TRAI 'डिजिटल अरेस्ट' कॉल आया",
      kn: "ನಕಲಿ ಪೊಲೀಸ್ / CBI / TRAI 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್' ಕರೆ ಬಂದಿದೆ",
    },
    stepsJson: [
      "Remember: No genuine agency arrests anyone over a video call or demands verification money.",
      "Disconnect the video call immediately and inform a family member.",
      "Save screenshots of the caller's number, WhatsApp/Skype profile, and any fake warrant PDFs.",
      "Report the number on cybercrime.gov.in and Chakshu (sancharsaathi.gov.in).",
      "If you already transferred money, call 1930 immediately.",
    ],
    helplinesJson: [
      { name: "National Cyber Crime Helpline", value: "1930" },
      { name: "National Cyber Crime Portal", value: "https://cybercrime.gov.in" },
    ],
  },
];

export async function seedReportGuides(prisma: PrismaClient): Promise<void> {
  for (const g of GUIDES) {
    await prisma.reportGuide.upsert({
      where: { incidentType: g.incidentType },
      update: {
        title: g.title,
        stepsJson: g.stepsJson,
        helplinesJson: g.helplinesJson,
      },
      create: g,
    });
  }
}
