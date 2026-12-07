import type { CheckerType, PrismaClient } from "@prisma/client";

interface PatternSeed {
  checkerType: CheckerType;
  ruleKey: string;
  version?: number;
  severityWeight: number;
  explanation: { en: string; hi?: string; kn?: string } | string;
  recommendation: { en: string; hi?: string; kn?: string } | string;
}

const PATTERNS: PatternSeed[] = [
  // LINK (12)
  { checkerType: "LINK", ruleKey: "LINK_MISSING_HTTPS", severityWeight: 20, explanation: "Link uses unencrypted HTTP.", recommendation: "Never enter credentials on HTTP." },
  { checkerType: "LINK", ruleKey: "LINK_AT_TRICK", severityWeight: 40, explanation: "Contains '@' userinfo trick.", recommendation: "Avoid links with '@' before the domain." },
  { checkerType: "LINK", ruleKey: "LINK_IP_LITERAL", severityWeight: 45, explanation: "Uses raw IP address.", recommendation: "Avoid direct IP links." },
  { checkerType: "LINK", ruleKey: "LINK_URL_SHORTENER", severityWeight: 25, explanation: "Uses URL shortener.", recommendation: "Expand shortened URLs before trusting." },
  { checkerType: "LINK", ruleKey: "LINK_SUSPICIOUS_TLD", severityWeight: 25, explanation: "Uses high-risk TLD (.xyz/.top/.tk).", recommendation: "Verify official .in/.gov.in/.com domain." },
  { checkerType: "LINK", ruleKey: "LINK_EXCESSIVE_SUBDOMAINS", severityWeight: 20, explanation: "Excessive subdomain nesting.", recommendation: "Check the rightmost root domain." },
  { checkerType: "LINK", ruleKey: "LINK_PUNYCODE_HOMOGLYPH", severityWeight: 40, explanation: "Punycode or look-alike characters.", recommendation: "Inspect domain spelling carefully." },
  { checkerType: "LINK", ruleKey: "LINK_BRAND_TYPOSQUAT", severityWeight: 45, explanation: "Look-alike of Indian bank/UPI/govt brand.", recommendation: "Use the official app or typed domain." },
  { checkerType: "LINK", ruleKey: "LINK_URGENCY_IN_PATH", severityWeight: 20, explanation: "Urgency/KYC terms in URL path.", recommendation: "Never update KYC via SMS links." },
  { checkerType: "LINK", ruleKey: "LINK_EXECUTABLE_OR_APK", severityWeight: 45, explanation: "Direct APK/executable download.", recommendation: "Use Play Store / App Store only." },
  { checkerType: "LINK", ruleKey: "LINK_MALFORMED", severityWeight: 60, explanation: "Malformed URL.", recommendation: "Do not open obfuscated links." },
  { checkerType: "LINK", ruleKey: "LINK_LONG_QUERY_OBFUSCATION", severityWeight: 10, explanation: "Unusually long query parameters.", recommendation: "Check link source carefully." },

  // LINK v2 (Brand-in-domain, Scam keywords, Combination bonus & updated recommendations)
  {
    checkerType: "LINK",
    ruleKey: "LINK_BRAND_IN_DOMAIN",
    version: 2,
    severityWeight: 35,
    explanation: {
      en: "The website name contains a bank or agency brand name, but it is not an official website. Scammers copy brand names to trick you.",
      hi: "वेबसाइट के नाम में किसी बैंक या संस्था का नाम शामिल है, लेकिन यह आधिकारिक वेबसाइट नहीं है। ठग आपको धोखा देने के लिए बैंक के नाम की नकल करते हैं।",
      kn: "ವೆಬ್‌ಸೈಟ್ ಹೆಸರಿನಲ್ಲಿ ಬ್ಯಾಂಕ್ ಅಥವಾ ಸಂಸ್ಥೆಯ ಹೆಸರಿದೆ, ಆದರೆ ಇದು ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಅಲ್ಲ. ವಂಚಕರು ನಿಮ್ಮನ್ನು ಮೋಸಗೊಳಿಸಲು ಬ್ಯಾಂಕ್ ಹೆಸರುಗಳನ್ನು ನಕಲು ಮಾಡುತ್ತಾರೆ.",
    },
    recommendation: {
      en: "Type the bank's official website address yourself or use its official app. Never trust a link received by SMS, WhatsApp or email.",
      hi: "बैंक की आधिकारिक वेबसाइट का पता स्वयं टाइप करें या आधिकारिक ऐप का उपयोग करें। SMS, WhatsApp या ईमेल से प्राप्त लिंक पर कभी भरोसा न करें।",
      kn: "ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ವಿಳಾಸವನ್ನು ನೀವೇ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಅಧಿಕೃತ ಆ್ಯಪ್ ಬಳಸಿ. SMS, WhatsApp ಅಥವಾ ಇಮೇಲ್ ಮೂಲಕ ಬಂದ ಲಿಂಕ್ ಅನ್ನು ಎಂದಿಗೂ ನಂಬಬೇಡಿ.",
    },
  },
  {
    checkerType: "LINK",
    ruleKey: "LINK_SCAM_KEYWORDS",
    version: 2,
    severityWeight: 15,
    explanation: {
      en: "The domain or path contains high-pressure scam keywords (such as kyc, update, verify, login, refund, or claim).",
      hi: "डोमेन या पथ में दबाव डालने वाले शब्द (जैसे kyc, update, verify, login, refund, या claim) मौजूद हैं।",
      kn: "ಡೊಮೇನ್ ಅಥವಾ ಪಥದಲ್ಲಿ ಒತ್ತಡ ಹೇರುವ ವಂಚನೆಯ ಪದಗಳು (kyc, update, verify, login, refund, ಅಥವಾ claim) ಇವೆ.",
    },
    recommendation: {
      en: "Do not enter passwords, OTP, card or UPI PIN on this page. If you already did, call your bank immediately and dial 1930.",
      hi: "इस पेज पर पासवर्ड, OTP, कार्ड या UPI पिन दर्ज न करें। यदि आप पहले ही ऐसा कर चुके हैं, तो तुरंत अपने बैंक को कॉल करें और 1930 डायल करें।",
      kn: "ಈ ಪುಟದಲ್ಲಿ ಪಾಸ್‌ವರ್ಡ್, OTP, ಕಾರ್ಡ್ ಅಥವಾ UPI ಪಿನ್ ನಮೂದಿಸಬೇಡಿ. ಈಗಾಗಲೇ ನಮೂದಿಸಿದ್ದರೆ, ತಕ್ಷಣ ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು 1930 ಡಯಲ್ ಮಾಡಿ.",
    },
  },
  {
    checkerType: "LINK",
    ruleKey: "LINK_COMBINATION_RISK",
    version: 2,
    severityWeight: 25,
    explanation: {
      en: "This link combines a brand name with multiple suspicious technical signals (such as missing HTTPS or a high-risk domain).",
      hi: "यह लिंक किसी ब्रांड नाम को कई संदिग्ध तकनीकी संकेतों (जैसे HTTPS की कमी या जोखिम भरे डोमेन) के साथ जोड़ता है।",
      kn: "ಈ ಲಿಂಕ್ ಬ್ರ್ಯಾಂಡ್ ಹೆಸರನ್ನು ಹಲವು ಅನುಮಾನಾಸ್ಪದ ತಾಂತ್ರಿಕ ಸಂಕೇತಗಳೊಂದಿಗೆ (HTTPS ಇಲ್ಲದಿರುವುದು ಅಥವಾ ಅಪಾಯಕಾರಿ ಡೊಮೇನ್) ಸಂಯೋಜಿಸುತ್ತದೆ.",
    },
    recommendation: {
      en: "Do not enter passwords, OTP, card or UPI PIN on this page. If you already did, call your bank immediately and dial 1930.",
      hi: "इस पेज पर पासवर्ड, OTP, कार्ड या UPI पिन दर्ज न करें। यदि आप पहले ही ऐसा कर चुके हैं, तो तुरंत अपने बैंक को कॉल करें और 1930 डायल करें।",
      kn: "ಈ ಪುಟದಲ್ಲಿ ಪಾಸ್‌ವರ್ಡ್, OTP, ಕಾರ್ಡ್ ಅಥವಾ UPI ಪಿನ್ ನಮೂದಿಸಬೇಡಿ. ಈಗಾಗಲೇ ನಮೂದಿಸಿದ್ದರೆ, ತಕ್ಷಣ ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು 1930 ಡಯಲ್ ಮಾಡಿ.",
    },
  },
  {
    checkerType: "LINK",
    ruleKey: "LINK_BRAND_TYPOSQUAT",
    version: 2,
    severityWeight: 40,
    explanation: {
      en: "This website name looks almost identical to a known brand or top domain but is spelled differently. Scammers register look-alike names to trick you.",
      hi: "यह वेबसाइट का नाम किसी प्रसिद्ध ब्रांड या वेबसाइट जैसा ही दिखता है, लेकिन इसकी स्पेलिंग अलग है। ठग आपको धोखा देने के लिए मिलते-जुलते नाम रजिस्टर करते हैं।",
      kn: "ಈ ವೆಬ್‌ಸೈಟ್ ಹೆಸರು ಪ್ರಸಿದ್ಧ ಬ್ರ್ಯಾಂಡ್ ಅಥವಾ ವೆಬ್‌ಸೈಟ್‌ನಂತೆಯೇ ಕಾಣುತ್ತದೆ, ಆದರೆ ಅಕ್ಷರಗಳು ಬೇರೆಯಾಗಿವೆ. ವಂಚಕರು ನಿಮ್ಮನ್ನು ಮೋಸಗೊಳಿಸಲು ಇಂತಹ ಹೆಸರುಗಳನ್ನು ನೋಂದಾಯಿಸುತ್ತಾರೆ.",
    },
    recommendation: {
      en: "Type the bank's official website address yourself or use its official app. Never trust a link received by SMS, WhatsApp or email.",
      hi: "बैंक की आधिकारिक वेबसाइट का पता स्वयं टाइप करें या आधिकारिक ऐप का उपयोग करें। SMS, WhatsApp या ईमेल से प्राप्त लिंक पर कभी भरोसा न करें।",
      kn: "ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ವಿಳಾಸವನ್ನು ನೀವೇ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಅಧಿಕೃತ ಆ್ಯಪ್ ಬಳಸಿ. SMS, WhatsApp ಅಥವಾ ಇಮೇಲ್ ಮೂಲಕ ಬಂದ ಲಿಂಕ್ ಅನ್ನು ಎಂದಿಗೂ ನಂಬಬೇಡಿ.",
    },
  },
  {
    checkerType: "LINK",
    ruleKey: "LINK_HOMOGLYPH_OR_TRICK",
    version: 2,
    severityWeight: 15,
    explanation: {
      en: "Uses a common spoofing trick (such as doubled letters, 'rn' for 'm', or '0' for 'o') to mimic a trusted domain.",
      hi: "भरोसेमंद वेबसाइट की नकल करने के लिए दोहरे अक्षर, 'm' की जगह 'rn', या 'o' की जगह '0' जैसी तरकीब का उपयोग किया गया है।",
      kn: "ನಂಬಲರ್ಹ ವೆಬ್‌ಸೈಟ್‌ನಂತೆ ಕಾಣಲು ಎರಡು ಅಕ್ಷರಗಳು, 'm' ಬದಲು 'rn', ಅಥವಾ 'o' ಬದಲು '0' ಬಳಸುವ ತಂತ್ರವನ್ನು ಬಳಸಲಾಗಿದೆ.",
    },
    recommendation: {
      en: "Do not enter passwords, OTP, card or UPI PIN on this page. If you already did, call your bank immediately and dial 1930.",
      hi: "इस पेज पर पासवर्ड, OTP, कार्ड या UPI पिन दर्ज न करें। यदि आप पहले ही ऐसा कर चुके हैं, तो तुरंत अपने बैंक को कॉल करें और 1930 डायल करें।",
      kn: "ಈ ಪುಟದಲ್ಲಿ ಪಾಸ್‌ವರ್ಡ್, OTP, ಕಾರ್ಡ್ ಅಥವಾ UPI ಪಿನ್ ನಮೂದಿಸಬೇಡಿ. ಈಗಾಗಲೇ ನಮೂದಿಸಿದ್ದರೆ, ತಕ್ಷಣ ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು 1930 ಡಯಲ್ ಮಾಡಿ.",
    },
  },
  {
    checkerType: "LINK",
    ruleKey: "LINK_SUSPICIOUS_TLD",
    version: 2,
    severityWeight: 25,
    explanation: {
      en: "The domain uses a high-risk extension frequently abused in phishing campaigns.",
      hi: "यह डोमेन एक उच्च-जोखिम वाले एक्सटेंशन का उपयोग करता है जिसका दुरुपयोग फ़िशिंग में होता है।",
      kn: "ಈ ಡೊಮೇನ್ ಫಿಶಿಂಗ್ ಅಭಿಯಾನಗಳಲ್ಲಿ ಹೆಚ್ಚಾಗಿ ಬಳಸಲಾಗುವ ಅಪಾಯಕಾರಿ ಎಕ್ಸ್‌ಟೆನ್ಶನ್ ಅನ್ನು ಬಳಸುತ್ತದೆ.",
    },
    recommendation: {
      en: "Type the bank's official website address yourself or use its official app. Never trust a link received by SMS, WhatsApp or email.",
      hi: "बैंक की आधिकारिक वेबसाइट का पता स्वयं टाइप करें या आधिकारिक ऐप का उपयोग करें। SMS, WhatsApp या ईमेल से प्राप्त लिंक पर कभी भरोसा न करें।",
      kn: "ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ವಿಳಾಸವನ್ನು ನೀವೇ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಅಧಿಕೃತ ಆ್ಯಪ್ ಬಳಸಿ. SMS, WhatsApp ಅಥವಾ ಇಮೇಲ್ ಮೂಲಕ ಬಂದ ಲಿಂಕ್ ಅನ್ನು ಎಂದಿಗೂ ನಂಬಬೇಡಿ.",
    },
  },

  // MESSAGE (12)
  { checkerType: "MESSAGE", ruleKey: "MSG_URGENCY_EN", severityWeight: 20, explanation: "High-urgency English wording.", recommendation: "Pause and verify independently." },
  { checkerType: "MESSAGE", ruleKey: "MSG_URGENCY_HI", severityWeight: 20, explanation: "High-urgency Hindi wording.", recommendation: "Do not panic; check official app." },
  { checkerType: "MESSAGE", ruleKey: "MSG_OTP_PIN_CVV", severityWeight: 35, explanation: "Requests OTP, PIN, or CVV.", recommendation: "Never share OTP/PIN/CVV." },
  { checkerType: "MESSAGE", ruleKey: "MSG_KYC_BILL_THREAT", severityWeight: 25, explanation: "Fake KYC or utility cut threat.", recommendation: "Verify inside official bank/utility app." },
  { checkerType: "MESSAGE", ruleKey: "MSG_FAKE_AUTHORITY", severityWeight: 30, explanation: "Claims Police/CBI/ED/TRAI/RBI.", recommendation: "Verify with local police." },
  { checkerType: "MESSAGE", ruleKey: "MSG_SECRECY_PRESSURE", severityWeight: 25, explanation: "Asks to keep matter secret.", recommendation: "Talk to family immediately." },
  { checkerType: "MESSAGE", ruleKey: "MSG_EMBEDDED_LINK", severityWeight: 15, explanation: "Contains embedded URL.", recommendation: "Check URL with Link Checker." },
  { checkerType: "MESSAGE", ruleKey: "MSG_LOTTERY_PRIZE", severityWeight: 20, explanation: "Unsolicited prize/cashback.", recommendation: "Ignore fake lottery claims." },
  { checkerType: "MESSAGE", ruleKey: "MSG_REMOTE_ACCESS", severityWeight: 35, explanation: "Mentions remote access app.", recommendation: "Never install AnyDesk/TeamViewer for callers." },
  { checkerType: "MESSAGE", ruleKey: "MSG_APK_MENTION", severityWeight: 35, explanation: "Prompts to install APK.", recommendation: "Never install APKs from chat." },
  { checkerType: "MESSAGE", ruleKey: "MSG_UPI_COLLECT_LURE", severityWeight: 25, explanation: "Asks to enter PIN to receive money.", recommendation: "PIN is only for sending money." },
  { checkerType: "MESSAGE", ruleKey: "MSG_PERSONAL_NUMBER_SENDER", severityWeight: 15, explanation: "Bank alert from 10-digit mobile.", recommendation: "Banks use official 6-char sender IDs." },

  // DIGITAL ARREST (8)
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_CLAIMED_AGENCY", severityWeight: 20, explanation: "Impersonated Police/CBI/ED/TRAI.", recommendation: "Verify at local police station." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_VIDEO_CALL", severityWeight: 25, explanation: "Video call interrogation/arrest.", recommendation: "Disconnect the video call." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_DEMANDED_MONEY", severityWeight: 35, explanation: "Demanded money for verification.", recommendation: "Never transfer money; call 1930." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_SECRECY", severityWeight: 20, explanation: "Told to keep call secret.", recommendation: "Alert family immediately." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_ARREST_THREAT", severityWeight: 20, explanation: "Threatened immediate arrest.", recommendation: "Report at cybercrime.gov.in." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_DOCS_OR_BANK", severityWeight: 15, explanation: "Asked for Aadhaar/PAN/bank balance.", recommendation: "Never share financial info on video calls." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_FAKE_WARRANT_PDF", severityWeight: 25, explanation: "Sent fake warrant/RBI notice on chat.", recommendation: "Courts do not serve warrants via WhatsApp." },
  { checkerType: "DIGITAL_ARREST", ruleKey: "DA_FAKE_UNIFORM_BACKDROP", severityWeight: 20, explanation: "Caller wore uniform in staged room.", recommendation: "Do not trust uniforms on video calls." },

  // APP (12)
  { checkerType: "APP", ruleKey: "APP_UNTRUSTED_SOURCE", severityWeight: 35, explanation: "Installed outside Play Store / App Store.", recommendation: "Uninstall sideloaded apps." },
  { checkerType: "APP", ruleKey: "APP_UNKNOWN_APK", severityWeight: 25, explanation: "Unknown APK file.", recommendation: "Enable Airplane Mode and uninstall." },
  { checkerType: "APP", ruleKey: "APP_PERM_ACCESSIBILITY", severityWeight: 35, explanation: "Requests Accessibility Service.", recommendation: "Revoke Accessibility access immediately." },
  { checkerType: "APP", ruleKey: "APP_PERM_DEVICE_ADMIN", severityWeight: 30, explanation: "Requests Device Admin.", recommendation: "Deactivate Device Admin before uninstalling." },
  { checkerType: "APP", ruleKey: "APP_PERM_READ_SMS", severityWeight: 25, explanation: "Requests READ_SMS.", recommendation: "Revoke SMS access to protect OTPs." },
  { checkerType: "APP", ruleKey: "APP_PERM_RECEIVE_SMS", severityWeight: 20, explanation: "Requests RECEIVE_SMS.", recommendation: "Revoke SMS interception permission." },
  { checkerType: "APP", ruleKey: "APP_PERM_OVERLAY", severityWeight: 20, explanation: "Requests Screen Overlay.", recommendation: "Disable Display Over Other Apps." },
  { checkerType: "APP", ruleKey: "APP_PERM_INSTALL_PKGS", severityWeight: 20, explanation: "Requests Install Unknown Apps.", recommendation: "Disable Install Unknown Apps." },
  { checkerType: "APP", ruleKey: "APP_PERM_CONTACTS", severityWeight: 10, explanation: "Requests Contacts access.", recommendation: "Revoke unnecessary Contacts access." },
  { checkerType: "APP", ruleKey: "APP_PERM_CALL_LOG", severityWeight: 10, explanation: "Requests Call Log access.", recommendation: "Revoke unnecessary Call Log access." },
  { checkerType: "APP", ruleKey: "APP_PERM_LOCATION", severityWeight: 5, explanation: "Requests Precise Location.", recommendation: "Limit location access." },
  { checkerType: "APP", ruleKey: "APP_PERM_CAMERA", severityWeight: 5, explanation: "Requests Camera access.", recommendation: "Limit camera access." },
];

export async function seedThreatPatterns(prisma: PrismaClient): Promise<void> {
  for (const p of PATTERNS) {
    const version = p.version ?? 1;
    const explanation = typeof p.explanation === "string" ? { en: p.explanation } : p.explanation;
    const recommendation =
      typeof p.recommendation === "string" ? { en: p.recommendation } : p.recommendation;

    await prisma.threatPattern.upsert({
      where: {
        checkerType_ruleKey_version: {
          checkerType: p.checkerType,
          ruleKey: p.ruleKey,
          version,
        },
      },
      update: {
        severityWeight: p.severityWeight,
        explanation,
        recommendation,
      },
      create: {
        checkerType: p.checkerType,
        ruleKey: p.ruleKey,
        version,
        isActive: true,
        severityWeight: p.severityWeight,
        patternConfig: {},
        explanation,
        recommendation,
      },
    });
  }
}
