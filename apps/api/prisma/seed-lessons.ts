import type { PrismaClient, ThreatType } from "@prisma/client";

const I4C_SOURCE = { name: "I4C National Cyber Crime Portal", url: "https://cybercrime.gov.in" };
const CERTIN_SOURCE = { name: "CERT-In Advisories", url: "https://www.cert-in.org.in" };

interface LessonSeed {
  slug: string;
  threatType: ThreatType;
  order: number;
  title: { en: string; hi?: string; kn?: string };
  summary: { en: string; hi?: string; kn?: string };
  content: {
    overview: { en: string; hi?: string; kn?: string };
    examples: Array<{ en: string }>;
    redFlags: Array<{ en: string }>;
    whatToDo: Array<{ en: string }>;
    whatNeverToDo: Array<{ en: string }>;
  };
  sources: Array<{ name: string; url: string }>;
}

const LESSONS: LessonSeed[] = [
  // PHISHING (3)
  {
    slug: "spotting-fake-bank-kyc-sms",
    threatType: "PHISHING",
    order: 1,
    title: {
      en: "Spotting Fake Bank & KYC Expiry SMS",
      hi: "नकली बैंक और KYC समाप्ति SMS की पहचान",
      kn: "ನಕಲಿ ಬ್ಯಾಂಕ್ ಮತ್ತು KYC SMS ಗುರುತಿಸುವುದು",
    },
    summary: {
      en: "Learn why fraudsters send urgent PAN/KYC expiry texts and how to verify official bank domains.",
    },
    content: {
      overview: {
        en: "Phishing SMS messages pretend to be from your bank, electricity board, or telecom provider. They create panic by claiming your account will be blocked tonight unless you click a short link and enter your netbanking password, PIN, or OTP.",
      },
      examples: [
        { en: "\"Dear Customer, your SBI YONO account will be blocked today. Update PAN immediately: http://sbi-kyc-update.xyz\"" },
        { en: "\"Electricity disconnected tonight at 9:30 PM due to unpaid bill. Call or click bit.ly/bill-verify\"" },
      ],
      redFlags: [
        { en: "Urgent deadline like 'today', 'within 2 hours', or 'account suspended'." },
        { en: "Shortened links (bit.ly, tinyurl) or look-alike domains (.xyz, .top, sbi-update.com)." },
        { en: "Sent from a 10-digit personal mobile number instead of an official 6-character sender ID." },
      ],
      whatToDo: [
        { en: "Open your bank's official app directly or type the official domain yourself." },
        { en: "Check the domain carefully before entering any credential." },
        { en: "Report suspicious messages on Chakshu (sancharsaathi.gov.in) or cybercrime.gov.in." },
      ],
      whatNeverToDo: [
        { en: "Never click links inside unexpected KYC, electricity, or courier SMS messages." },
        { en: "Never share OTP, ATM PIN, CVV, or netbanking password on any web form." },
      ],
    },
    sources: [I4C_SOURCE, CERTIN_SOURCE],
  },
  {
    slug: "upi-collect-request-and-qr-scams",
    threatType: "PHISHING",
    order: 2,
    title: {
      en: "UPI Collect Requests & Fake QR Code Scams",
      hi: "UPI कलेक्ट रिक्वेस्ट और नकली QR कोड धोखाधड़ी",
      kn: "UPI ಕಲೆಕ್ಟ್ ವಿನಂತಿ ಮತ್ತು ನಕಲಿ QR ಕೋಡ್ ವಂಚನೆ",
    },
    summary: {
      en: "Understand why you never enter your UPI PIN to receive money.",
    },
    content: {
      overview: {
        en: "Scammers posing as buyers on classifieds or customer care agents send a UPI 'Collect' request or QR code claiming you will receive a refund or payment. Entering your UPI PIN always debits money from your account.",
      },
      examples: [
        { en: "A buyer on an online marketplace sends a QR code saying 'Scan and enter PIN to receive ₹5,000 advance'." },
      ],
      redFlags: [
        { en: "Anyone asking you to scan a QR code or approve a collect request to RECEIVE money." },
        { en: "Screen says 'Pay' or asks for your UPI PIN." },
      ],
      whatToDo: [
        { en: "Decline unexpected collect requests immediately." },
        { en: "If money is debited fraudulently, call 1930 immediately." },
      ],
      whatNeverToDo: [
        { en: "Never enter your UPI PIN to receive a refund, prize, or payment." },
      ],
    },
    sources: [I4C_SOURCE],
  },
  {
    slug: "lookalike-domains-and-homoglyphs",
    threatType: "PHISHING",
    order: 3,
    title: {
      en: "Look-Alike Domains & Fake Customer Care Numbers",
      hi: "मिलते-जुलते नकली डोमेन और फर्जी कस्टमर केयर नंबर",
      kn: "ನಕಲಿ ಡೊಮೇನ್‌ಗಳು ಮತ್ತು ನಕಲಿ ಕಸ್ಟಮರ್ ಕೇರ್ ಸಂಖ್ಯೆಗಳು",
    },
    summary: {
      en: "How attackers swap letters (e.g. rn instead of m, 1 instead of l) and plant fake helpline numbers in search ads.",
    },
    content: {
      overview: {
        en: "Typosquatting uses domains like hdfcbank-support.in or onlinesb1.com to trick hurried users. Search engine ads can also surface fake customer care numbers.",
      },
      examples: [
        { en: "paytm-care-refund.top instead of paytm.com" },
        { en: "Fake helpline numbers listed in unverified blog comments or sponsored search results." },
      ],
      redFlags: [
        { en: "Extra words attached to a brand name with hyphens (-kyc, -care, -support)." },
        { en: "Missing HTTPS padlock or strange country/generic TLDs (.tk, .click, .xyz)." },
      ],
      whatToDo: [
        { en: "Find customer care numbers only on the back of your bank card or the official app." },
        { en: "Use our Link Checker to inspect suspicious URLs before opening." },
      ],
      whatNeverToDo: [
        { en: "Never install remote-support apps (AnyDesk, TeamViewer) for a helpline caller." },
      ],
    },
    sources: [CERTIN_SOURCE, I4C_SOURCE],
  },

  // DIGITAL ARREST (3)
  {
    slug: "what-is-digital-arrest-scam",
    threatType: "DIGITAL_ARREST",
    order: 1,
    title: {
      en: "What Is a 'Digital Arrest' Scam?",
      hi: "'डिजिटल अरेस्ट' स्कैम क्या है?",
      kn: "'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್' ವಂಚನೆ ಎಂದರೇನು?",
    },
    summary: {
      en: "Recognise fake Police, CBI, ED, TRAI, and Customs video calls—and know the law.",
    },
    content: {
      overview: {
        en: "No Indian law enforcement agency—Police, CBI, ED, NCB, RBI, or Customs—ever conducts an arrest or interrogation over WhatsApp, Skype, or Zoom video calls, nor demands money for 'RBI verification'.",
      },
      examples: [
        { en: "A caller claims a FedEx/DHL parcel with your Aadhaar contained illegal items and connects you to a 'CBI officer' on video call in uniform." },
      ],
      redFlags: [
        { en: "Caller demands you stay on video call continuously and not tell family members." },
        { en: "Fake arrest warrants or RBI/Supreme Court letters sent on WhatsApp." },
        { en: "Demand to transfer money to a 'safe' or 'verification' bank account." },
      ],
      whatToDo: [
        { en: "Disconnect the video call immediately." },
        { en: "Talk to a family member or visit your local police station to verify." },
        { en: "Report the number at cybercrime.gov.in or call 1930." },
      ],
      whatNeverToDo: [
        { en: "Never transfer money for 'case clearance', 'bail', or 'RBI verification'." },
        { en: "Never isolate yourself or keep the call secret from family." },
      ],
    },
    sources: [I4C_SOURCE, CERTIN_SOURCE],
  },
  {
    slug: "psychological-pressure-tactics-digital-arrest",
    threatType: "DIGITAL_ARREST",
    order: 2,
    title: {
      en: "How Scammers Use Fear, Isolation & Fake Uniforms",
      hi: "ठग डर, अकेलेपन और नकली वर्दी का इस्तेमाल कैसे करते हैं",
      kn: "ವಂಚಕರು ಭಯ ಮತ್ತು ನಕಲಿ ಸಮವಸ್ತ್ರವನ್ನು ಹೇಗೆ ಬಳಸುತ್ತಾರೆ",
    },
    summary: {
      en: "Spot the psychological script used to target senior citizens, students, and professionals.",
    },
    content: {
      overview: {
        en: "Digital arrest scammers use loud authority, fake police station backdrops, and 'non-disclosure agreements' to stop victims from asking a relative or friend for a second opinion.",
      },
      examples: [
        { en: "\"This is a national security matter. If you tell your son or daughter, they will also be arrested.\"" },
      ],
      redFlags: [
        { en: "Secrecy instruction: 'Do not talk to anyone while on this call'." },
        { en: "Threat of immediate arrest within 30 minutes unless you cooperate." },
      ],
      whatToDo: [
        { en: "Pause, mute, and speak to a trusted family member right away." },
        { en: "Use our Digital Arrest Checker to verify the call's warning signs." },
      ],
      whatNeverToDo: [
        { en: "Never stay on a coercive video call out of fear." },
      ],
    },
    sources: [I4C_SOURCE],
  },
  {
    slug: "fake-trai-courier-aadhaar-pretexts",
    threatType: "DIGITAL_ARREST",
    order: 3,
    title: {
      en: "Fake TRAI, Courier & Aadhaar Pretext Calls",
      hi: "नकली TRAI, कूरियर और आधार बहाने वाली कॉल्स",
      kn: "ನಕಲಿ TRAI, ಕೊರಿಯರ್ ಮತ್ತು ಆಧಾರ್ ಕರೆಗಳು",
    },
    summary: {
      en: "Automated IVR calls claiming your mobile number will be disconnected in 2 hours.",
    },
    content: {
      overview: {
        en: "Many digital arrest scams start with an automated voice message claiming TRAI is disconnecting your SIM or a courier parcel is seized, then transfer you to a fake officer.",
      },
      examples: [
        { en: "\"TRAI Notice: Your mobile number will be blocked in 2 hours. Press 9 to speak to customer care.\"" },
      ],
      redFlags: [
        { en: "Automated IVR asking you to press 1 or 9 to avoid SIM disconnection." },
        { en: "Transferring from 'courier support' directly to 'Mumbai Cyber Police'." },
      ],
      whatToDo: [
        { en: "Hang up immediately; TRAI does not disconnect individual SIMs via robocalls." },
        { en: "Report suspected fraud calls on Chakshu (sancharsaathi.gov.in)." },
      ],
      whatNeverToDo: [
        { en: "Never share Aadhaar, PAN, or bank balances with an unverified caller." },
      ],
    },
    sources: [I4C_SOURCE, CERTIN_SOURCE],
  },

  // MALICIOUS APPS (3)
  {
    slug: "apk-files-on-whatsapp-and-sms",
    threatType: "MALICIOUS_APP",
    order: 1,
    title: {
      en: "Why APK Files Shared on WhatsApp & SMS Are Dangerous",
      hi: "WhatsApp और SMS पर भेजी गई APK फाइलें क्यों खतरनाक हैं",
      kn: "WhatsApp ಮತ್ತು SMS ಮೂಲಕ ಬರುವ APK ಫೈಲ್‌ಗಳು ಏಕೆ ಅಪಾಯಕಾರಿ",
    },
    summary: {
      en: "Fake wedding invites, challan notices, and bank reward APKs can steal your OTPs silently.",
    },
    content: {
      overview: {
        en: "Android `.apk` files sent via WhatsApp or Telegram—disguised as 'RTO e-Challan.apk', 'Wedding Invitation.apk', or 'PM Kisan.apk'—bypass Play Store security checks and install spyware.",
      },
      examples: [
        { en: "\"Traffic e-Challan ₹500 pending. Download Challan_View.apk to see photo.\"" },
        { en: "\"You are invited! Open Wedding_Card.apk\"" },
      ],
      redFlags: [
        { en: "File ends in `.apk` instead of a PDF/image or official Play Store link." },
        { en: "Phone asks you to enable 'Install unknown apps' from WhatsApp or Chrome." },
      ],
      whatToDo: [
        { en: "Install apps only from Google Play Store or Apple App Store." },
        { en: "Check Play Protect is enabled in your Google Play settings." },
      ],
      whatNeverToDo: [
        { en: "Never install `.apk` files received in chats, SMS, or random websites." },
      ],
    },
    sources: [CERTIN_SOURCE, I4C_SOURCE],
  },
  {
    slug: "dangerous-android-permissions-explained",
    threatType: "MALICIOUS_APP",
    order: 2,
    title: {
      en: "Dangerous Permissions: SMS, Accessibility & Screen Overlay",
      hi: "खतरनाक अनुमतियां: SMS, Accessibility और Screen Overlay",
      kn: "ಅಪಾಯಕಾರಿ ಅನುಮತಿಗಳು: SMS, Accessibility ಮತ್ತು Screen Overlay",
    },
    summary: {
      en: "Understand what READ_SMS, Accessibility Service, and Device Admin allow an app to do.",
    },
    content: {
      overview: {
        en: "Malicious apps abuse Android's Accessibility Service to read everything on your screen, click buttons automatically, and forward your bank OTPs to attackers.",
      },
      examples: [
        { en: "A simple 'Wedding Card' or 'Loan' app asking for Accessibility Service and Read SMS permissions." },
      ],
      redFlags: [
        { en: "Utility or invite app requesting `READ_SMS`, `BIND_ACCESSIBILITY_SERVICE`, or `BIND_DEVICE_ADMIN`." },
        { en: "App hides its icon from the home screen after installation." },
      ],
      whatToDo: [
        { en: "Review app permissions in Settings > Apps and revoke unnecessary SMS/Accessibility access." },
        { en: "Use our App Safety Checker to evaluate suspicious permissions." },
      ],
      whatNeverToDo: [
        { en: "Never grant Accessibility or Device Admin access to unverified apps." },
      ],
    },
    sources: [CERTIN_SOURCE],
  },
  {
    slug: "what-to-do-if-malicious-app-installed",
    threatType: "MALICIOUS_APP",
    order: 3,
    title: {
      en: "Installed a Suspicious APK? Immediate Recovery Steps",
      hi: "संदिग्ध APK इंस्टॉल हो गया? तुरंत सुरक्षा कदम उठाएं",
      kn: "ಅನುಮಾನಾಸ್ಪದ APK ಇನ್‌ಸ್ಟಾಲ್ ಆಗಿದೆಯೇ? ತಕ್ಷಣದ ಕ್ರಮಗಳು",
    },
    summary: {
      en: "Airplane mode, revoking Device Admin, uninstalling safely, and alerting your bank.",
    },
    content: {
      overview: {
        en: "If you accidentally installed a suspicious APK, every minute matters. Disconnecting from the internet stops remote control and OTP forwarding while you remove the app.",
      },
      examples: [
        { en: "Phone becomes slow, battery drains fast, or banking apps open on their own." },
      ],
      redFlags: [
        { en: "Uninstall button is greyed out because Device Admin is enabled." },
        { en: "Unexpected OTPs arriving for transactions you did not start." },
      ],
      whatToDo: [
        { en: "Turn on Airplane Mode or switch off Wi-Fi & mobile data immediately." },
        { en: "Go to Settings > Security > Device Admin Apps and deactivate the suspicious app, then uninstall it." },
        { en: "Call 1930 and your bank from another phone if any money was debited." },
      ],
      whatNeverToDo: [
        { en: "Never leave the infected phone connected to mobile data while entering bank passwords." },
      ],
    },
    sources: [I4C_SOURCE, CERTIN_SOURCE],
  },
];

export async function seedLessons(prisma: PrismaClient): Promise<void> {
  for (const lesson of LESSONS) {
    await prisma.lesson.upsert({
      where: { slug: lesson.slug },
      update: {
        threatType: lesson.threatType,
        order: lesson.order,
        isPublished: true,
        title: lesson.title,
        summary: lesson.summary,
        content: lesson.content,
        sources: lesson.sources,
        deletedAt: null,
      },
      create: {
        slug: lesson.slug,
        threatType: lesson.threatType,
        order: lesson.order,
        isPublished: true,
        title: lesson.title,
        summary: lesson.summary,
        content: lesson.content,
        sources: lesson.sources,
      },
    });
  }
}
