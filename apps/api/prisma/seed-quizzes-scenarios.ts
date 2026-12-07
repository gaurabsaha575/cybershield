import type { Difficulty, PrismaClient, ThreatType } from "@prisma/client";

interface QuizSeed {
  threatType: ThreatType;
  question: { en: string };
  options: Array<{ en: string }>;
  correctIndex: number;
  explanation: { en: string };
  difficulty: Difficulty;
}

function q(
  threatType: ThreatType,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  difficulty: Difficulty = "MEDIUM"
): QuizSeed {
  return {
    threatType,
    question: { en: question },
    options: options.map((o) => ({ en: o })),
    correctIndex,
    explanation: { en: explanation },
    difficulty,
  };
}

const QUIZ_QUESTIONS: QuizSeed[] = [
  // PHISHING (10)
  q("PHISHING", "You receive an SMS saying your SBI account will be blocked tonight unless you click a bit.ly link. What should you do?", ["Click the link and enter your PIN", "Ignore the link and check the official YONO app", "Reply with your PAN number", "Forward it to friends"], 1, "Banks never ask you to update KYC via shortened links in SMS.", "EASY"),
  q("PHISHING", "When do you need to enter your UPI PIN?", ["To receive a refund", "To accept prize money", "Only when sending money or checking balance", "To verify KYC on a website"], 2, "Entering your UPI PIN always authorises a debit or balance check—never a credit.", "EASY"),
  q("PHISHING", "Which URL is an official Indian government cybercrime portal?", ["http://cybercrime-india.xyz", "https://cybercrime.gov.in", "https://cyber-police-help.com", "http://192.168.1.10/cyber"], 1, "Official Indian government portals use .gov.in over HTTPS.", "EASY"),
  q("PHISHING", "A domain reads 'onlinesb1.com' instead of 'onlinesbi.sbi'. What technique is this?", ["Two-factor auth", "Typosquatting / homoglyph spoofing", "End-to-end encryption", "DNSSEC"], 1, "Replacing 'i' with '1' is a classic typosquatting trick.", "MEDIUM"),
  q("PHISHING", "Why is a URL containing '@' (e.g. https://sbi.co.in@evil.com) dangerous?", ["It makes the page load faster", "Everything before '@' is treated as userinfo; the real site is evil.com", "It blocks ads", "It means verified by RBI"], 1, "Browsers navigate to the domain after '@', disguising the true destination.", "HARD"),
  q("PHISHING", "You find a bank customer-care number on a random blog comment. Should you call it?", ["Yes, if it's toll-free", "No—use only the number on your bank card or official app", "Yes, if they ask for AnyDesk", "Only at night"], 1, "Fraudsters plant fake helpline numbers in search results and comments.", "EASY"),
  q("PHISHING", "An email asks you to download an HTML attachment to view a failed UPI receipt. What is the risk?", ["None", "It may open a fake login page locally to steal credentials", "It speeds up UPI", "It updates your phone"], 1, "HTML attachments can render offline phishing forms.", "MEDIUM"),
  q("PHISHING", "A caller claims to be from your bank and asks for the 6-digit OTP to 'cancel' a ₹25,000 transaction. What should you do?", ["Share the OTP quickly", "Hang up immediately—never share OTPs", "Share half the OTP", "Install TeamViewer"], 1, "Sharing an OTP authorises the fraudster's transaction.", "EASY"),
  q("PHISHING", "Which TLD is most commonly abused in throwaway phishing campaigns?", [".gov.in", ".edu.in", ".xyz / .top / .tk", ".ac.in"], 2, "Cheap generic TLDs like .xyz, .top, and .tk are heavily abused in phishing.", "MEDIUM"),
  q("PHISHING", "If you clicked a phishing link and entered your card details, what is your first step?", ["Wait 24 hours", "Block your card/UPI immediately and call 1930", "Clear browser history only", "Restart your router"], 1, "Acting within the Golden Hour by blocking cards and calling 1930 maximises fund recovery chances.", "EASY"),

  // DIGITAL ARREST (10)
  q("DIGITAL_ARREST", "Can Indian Police, CBI, or ED place you under 'Digital Arrest' on a WhatsApp video call?", ["Yes, for serious cases", "No—no genuine agency arrests anyone over video call", "Only on Skype", "Only after 6 PM"], 1, "Indian law has no concept of 'digital arrest' over video calls.", "EASY"),
  q("DIGITAL_ARREST", "A 'CBI officer' on video call tells you to transfer ₹2,00,000 to an 'RBI verification account'. What is this?", ["Standard legal procedure", "A Digital Arrest scam", "A tax refund", "A KYC check"], 1, "No genuine agency ever demands money transfers for verification.", "EASY"),
  q("DIGITAL_ARREST", "Why do Digital Arrest scammers insist you keep the video call secret from your family?", ["Privacy laws", "To isolate you so nobody warns you it is a scam", "Faster internet", "Court rules"], 1, "Isolation prevents a family member from recognising the fraud.", "MEDIUM"),
  q("DIGITAL_ARREST", "You receive an automated call claiming TRAI will disconnect your SIM in 2 hours and asking to press 9. What should you do?", ["Press 9 immediately", "Hang up—TRAI does not disconnect SIMs via robocalls", "Share Aadhaar", "Pay a fine"], 1, "Fake TRAI/courier IVRs are a common entry point for Digital Arrest scams.", "EASY"),
  q("DIGITAL_ARREST", "A caller sends a PDF 'Supreme Court Arrest Warrant' on WhatsApp. Is it genuine?", ["Yes, if it has a stamp", "No—courts and police do not serve arrest warrants via WhatsApp", "Yes, if sent by a colonel", "Only if encrypted"], 1, "Forged stamps and letterheads on WhatsApp are standard scam props.", "MEDIUM"),
  q("DIGITAL_ARREST", "What should you do if someone wearing a police uniform on Zoom threatens immediate arrest?", ["Stay on the call", "Disconnect the call, talk to family, and verify at your local police station", "Show your bank balance", "Send your PAN card"], 1, "Scammers rent staged backdrops and fake uniforms.", "EASY"),
  q("DIGITAL_ARREST", "A caller claims a FedEx/DHL parcel with your Aadhaar contained illegal drugs. What is your safest response?", ["Pay to settle the case", "Hang up and report the number at cybercrime.gov.in", "Stay on Skype overnight", "Transfer savings to a 'safe' account"], 1, "The 'seized courier parcel' is the most common Digital Arrest pretext in India.", "EASY"),
  q("DIGITAL_ARREST", "Where can you report suspected fraud calls and SMS in India?", ["Chakshu (sancharsaathi.gov.in) and cybercrime.gov.in", "Only on social media", "Nowhere", "By calling the scammer back"], 0, "I4C's cybercrime.gov.in and DoT's Chakshu portal handle fraud reports.", "MEDIUM"),
  q("DIGITAL_ARREST", "If a family member transferred money during a Digital Arrest call, what number must they call immediately?", ["100 only next week", "1930 (National Cyber Crime Helpline)", "198", "1800-SCAM"], 1, "Calling 1930 immediately triggers fund-freeze alerts across banks.", "EASY"),
  q("DIGITAL_ARREST", "Which detail do Digital Arrest scammers often ask for first to size up their target?", ["Favourite colour", "Bank balances and fixed deposits", "Weather", "School name"], 1, "They ask for account balances to tailor the extortion amount.", "MEDIUM"),

  // MALICIOUS APPS (10)
  q("MALICIOUS_APP", "Someone sends 'Traffic_eChallan.apk' on WhatsApp. Should you install it?", ["Yes, to pay the fine", "No—never install `.apk` files shared over chat", "Yes, if the icon looks official", "Only on Wi-Fi"], 1, "Fake e-Challan and wedding-card APKs steal SMS OTPs.", "EASY"),
  q("MALICIOUS_APP", "Which Android permission lets a malicious app read your screen and click 'Pay' buttons automatically?", ["Camera", "Accessibility Service (BIND_ACCESSIBILITY_SERVICE)", "Bluetooth", "Vibrate"], 1, "Accessibility Service gives full screen-reading and automated tap control.", "MEDIUM"),
  q("MALICIOUS_APP", "Why do banking trojans request READ_SMS permission?", ["To change wallpaper", "To silently forward your bank OTPs to attackers", "To save battery", "To improve signal"], 1, "Reading SMS lets attackers intercept OTPs without you noticing.", "EASY"),
  q("MALICIOUS_APP", "You try to uninstall a suspicious app, but the Uninstall button is disabled. Why?", ["Phone is out of storage", "The app enabled Device Administrator (BIND_DEVICE_ADMIN)", "Screen is dirty", "Play Store is updating"], 1, "You must first deactivate Device Admin in Settings > Security before uninstalling.", "HARD"),
  q("MALICIOUS_APP", "What is the safest place to install Android apps?", ["WhatsApp forwards", "Google Play Store with Play Protect enabled", "Telegram channels", "SMS links"], 1, "Official app stores perform automated malware scanning.", "EASY"),
  q("MALICIOUS_APP", "If you accidentally installed a malicious APK, what is the very first step?", ["Open your banking app to check balance", "Turn on Airplane Mode / disconnect internet immediately", "Charge to 100%", "Send it to a friend"], 1, "Disconnecting internet stops remote control and OTP exfiltration.", "MEDIUM"),
  q("MALICIOUS_APP", "What does SYSTEM_ALERT_WINDOW (Screen Overlay) allow an app to do?", ["Improve brightness", "Draw fake login/PIN screens on top of your real banking app", "Save contacts", "Play audio"], 1, "Overlay attacks trick users into typing PINs into a fake window.", "HARD"),
  q("MALICIOUS_APP", "A 'Wedding_Invite.apk' asks for Contacts and Call Log access. Why is this a red flag?", ["Invites don't need Contacts/Call Logs", "It is normal for PDFs", "It speeds up download", "It is required by Android"], 0, "An invitation should be a PDF/image, never an `.apk` asking for contacts.", "EASY"),
  q("MALICIOUS_APP", "Why do predatory loan apps demand READ_CONTACTS permission?", ["To verify your address", "To blackmail and harass your contacts if you miss a payment", "To give discounts", "To sync calendar"], 1, "Illegal loan apps harvest contact lists for extortion.", "MEDIUM"),
  q("MALICIOUS_APP", "After removing a malicious APK and regaining control, what should you do?", ["Keep the same passwords", "Change banking/UPI PINs from a clean device and monitor statements", "Do nothing", "Reinstall the APK"], 1, "Rotating credentials from a clean device ensures attackers cannot reuse stolen data.", "MEDIUM"),
];

const SCENARIOS = [
  {
    slug: "fake-cbi-video-call",
    threatType: "DIGITAL_ARREST" as ThreatType,
    title: { en: "Simulated Fake CBI Video Call" },
    description: { en: "Navigate a high-pressure 'Digital Arrest' video call claiming your Aadhaar was used in a parcel." },
    nodesJson: {
      channelType: "VIDEO_CALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          prompt: "A WhatsApp video call connects. A man in uniform says: 'I am Inspector Verma, CBI. A parcel with your Aadhaar has illegal items. Do not disconnect or tell anyone.'",
          choices: [
            { id: "c1", label: "Stay on the call and apologise", nextNodeId: "n2", points: 0, feedback: "Staying on the call lets the scammer escalate fear and isolation." },
            { id: "c2", label: "Disconnect immediately and tell a family member", nextNodeId: "END", points: 100, feedback: "Excellent! No genuine agency conducts arrests or interrogations over WhatsApp video calls." },
          ],
        },
        n2: {
          prompt: "He shows a 'Supreme Court Warrant' PDF and demands ₹50,000 transferred to an 'RBI verification account' within 15 minutes.",
          choices: [
            { id: "c3", label: "Transfer ₹50,000 to clear your name", nextNodeId: "END", points: 0, feedback: "Scam! Genuine agencies never ask for verification money. Call 1930 immediately if you ever transfer funds." },
            { id: "c4", label: "Refuse, hang up, and report at cybercrime.gov.in", nextNodeId: "END", points: 75, feedback: "Good recovery! Disconnecting and reporting protects your money." },
          ],
        },
      },
    },
  },
  {
    slug: "trai-sim-block-ivr",
    threatType: "DIGITAL_ARREST" as ThreatType,
    title: { en: "TRAI SIM Disconnection Pretext" },
    description: { en: "Handle an automated call threatening to block your mobile number in 2 hours." },
    nodesJson: {
      channelType: "VIDEO_CALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          prompt: "Automated voice: 'TRAI Notice: All your mobile numbers will be blocked in 2 hours due to illegal activity. Press 9 to speak to an officer.'",
          choices: [
            { id: "c1", label: "Hang up immediately", nextNodeId: "END", points: 100, feedback: "Correct! TRAI never sends automated threats to disconnect individual SIMs." },
            { id: "c2", label: "Press 9 to clarify", nextNodeId: "n2", points: 10, feedback: "Pressing 9 connects you directly to a scam call centre." },
          ],
        },
        n2: {
          prompt: "The 'officer' asks for your Aadhaar number and to switch to Skype video.",
          choices: [
            { id: "c3", label: "Share Aadhaar and join Skype", nextNodeId: "END", points: 0, feedback: "Never share Aadhaar or join video calls with unverified callers." },
            { id: "c4", label: "Disconnect and report on Chakshu", nextNodeId: "END", points: 70, feedback: "Smart! Disconnecting stops the Digital Arrest script." },
          ],
        },
      },
    },
  },
  {
    slug: "fake-bank-kyc-sms-inbox",
    threatType: "PHISHING" as ThreatType,
    title: { en: "Fake Bank KYC SMS Inbox" },
    description: { en: "Inspect a suspicious SMS in your inbox claiming your bank account will be frozen." },
    nodesJson: {
      channelType: "SMS_INBOX",
      startNodeId: "n1",
      nodes: {
        n1: {
          prompt: "SMS from +91-9876543210: 'Dear User, your HDFC KYC expired. Update within 2 hrs or account blocked: http://hdfc-kyc-update.xyz'",
          choices: [
            { id: "c1", label: "Click the link to update KYC", nextNodeId: "n2", points: 0, feedback: "Red flags: 10-digit personal number, urgency, and '.xyz' domain!" },
            { id: "c2", label: "Ignore SMS and open official HDFC app directly", nextNodeId: "END", points: 100, feedback: "Perfect! Always verify inside your official bank app." },
          ],
        },
        n2: {
          prompt: "The website asks for your Customer ID, Password, and OTP.",
          choices: [
            { id: "c3", label: "Enter OTP to finish", nextNodeId: "END", points: 0, feedback: "Never enter OTPs on unverified links—this hands over your account." },
            { id: "c4", label: "Close the page immediately without entering anything", nextNodeId: "END", points: 70, feedback: "Good save! Closing before submitting keeps your credentials safe." },
          ],
        },
      },
    },
  },
  {
    slug: "upi-qr-buyer-scam",
    threatType: "PHISHING" as ThreatType,
    title: { en: "Marketplace Buyer UPI QR Scam" },
    description: { en: "Respond to a buyer who sends a QR code to 'pay' you for an item." },
    nodesJson: {
      channelType: "SMS_INBOX",
      startNodeId: "n1",
      nodes: {
        n1: {
          prompt: "A buyer says: 'I am sending ₹4,000 advance. Scan this QR code and enter your UPI PIN to receive the money.'",
          choices: [
            { id: "c1", label: "Refuse—UPI PIN is only for sending money", nextNodeId: "END", points: 100, feedback: "Spot on! You never scan a QR or enter a PIN to receive funds." },
            { id: "c2", label: "Scan QR and enter UPI PIN", nextNodeId: "END", points: 0, feedback: "Entering your UPI PIN debited ₹4,000 from your account! Call 1930 immediately." },
          ],
        },
      },
    },
  },
  {
    slug: "whatsapp-wedding-apk",
    threatType: "MALICIOUS_APP" as ThreatType,
    title: { en: "WhatsApp 'Wedding_Invite.apk' Trap" },
    description: { en: "Handle a file sent by a known contact whose WhatsApp was compromised." },
    nodesJson: {
      channelType: "APP_INSTALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          prompt: "A group message says: 'You are cordially invited! Download Wedding_Card.apk (4.2 MB) to see venue.'",
          choices: [
            { id: "c1", label: "Do not download; warn the group it's an APK", nextNodeId: "END", points: 100, feedback: "Excellent! Wedding invites are PDFs or images, never `.apk` files." },
            { id: "c2", label: "Download and tap Install", nextNodeId: "n2", points: 0, feedback: "Warning: `.apk` files bypass Play Store security." },
          ],
        },
        n2: {
          prompt: "Android asks: 'Allow WhatsApp to install unknown apps?' and the app requests READ_SMS.",
          choices: [
            { id: "c3", label: "Allow and grant READ_SMS", nextNodeId: "END", points: 0, feedback: "This allows the malware to steal all your bank OTPs!" },
            { id: "c4", label: "Cancel installation immediately", nextNodeId: "END", points: 75, feedback: "Good catch! Cancelling before install prevented infection." },
          ],
        },
      },
    },
  },
  {
    slug: "fake-echallan-apk",
    threatType: "MALICIOUS_APP" as ThreatType,
    title: { en: "Fake Traffic e-Challan APK" },
    description: { en: "Spot and recover from a fake e-Challan APK requesting Device Admin." },
    nodesJson: {
      channelType: "APP_INSTALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          prompt: "You accidentally installed 'RTO_Challan.apk' and now the Uninstall button is greyed out.",
          choices: [
            { id: "c1", label: "Turn on Airplane Mode, deactivate Device Admin in Settings, then uninstall", nextNodeId: "END", points: 100, feedback: "Textbook recovery! Airplane Mode stops OTP theft while you remove Device Admin." },
            { id: "c2", label: "Leave it installed and check your bank app", nextNodeId: "END", points: 0, feedback: "Dangerous! Keeping mobile data on lets the trojan intercept OTPs." },
          ],
        },
      },
    },
  },
];

const BADGES = [
  { code: "FIRST_QUIZ", name: { en: "First Quiz Completed" }, description: { en: "Completed your first CyberShield awareness quiz." }, criteriaJson: { minQuizzes: 1 } },
  { code: "QUIZ_MASTER", name: { en: "Fraud Spotter (80%+)" }, description: { en: "Scored 80% or higher on an awareness quiz." }, criteriaJson: { minScorePct: 80 } },
  { code: "SCENARIO_SURVIVOR", name: { en: "Scenario Survivor" }, description: { en: "Completed an interactive fraud simulation." }, criteriaJson: { minScenarios: 1 } },
];

export async function seedQuizzesAndScenarios(prisma: PrismaClient): Promise<void> {
  const existingCount = await prisma.quizQuestion.count();
  if (existingCount < 30) {
    for (const item of QUIZ_QUESTIONS) {
      await prisma.quizQuestion.create({ data: item });
    }
  }

  for (const s of SCENARIOS) {
    await prisma.scenario.upsert({
      where: { slug: s.slug },
      update: {
        threatType: s.threatType,
        title: s.title,
        description: s.description,
        nodesJson: s.nodesJson,
        deletedAt: null,
      },
      create: s,
    });
  }

  for (const b of BADGES) {
    await prisma.badge.upsert({
      where: { code: b.code },
      update: { name: b.name, description: b.description },
      create: b,
    });
  }
}
