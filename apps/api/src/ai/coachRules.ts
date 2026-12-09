import { LOCALES } from "@cybershield/shared";

export type CoachLocale = (typeof LOCALES)[number];

export interface DeterministicCoachRuleMatch {
  ruleId: string;
  replyText: string;
  citation: {
    title: string;
    url: string;
    kind: "LESSON";
  };
}

interface RuleCopy {
  en: string;
  hi: string;
  kn: string;
  lessonSlug: string;
  lessonTitle: string;
}

type RuleId =
  | "OTP_BANK_REQUEST"
  | "DIGITAL_ARREST"
  | "UPI_PIN_COLLECT"
  | "APK_BY_CHAT"
  | "PARCEL_CUSTOMS_FEE";

const RULES: Record<RuleId, RuleCopy> = {
  OTP_BANK_REQUEST: {
    lessonSlug: "spotting-fake-bank-kyc-sms",
    lessonTitle: "Spotting Fake Bank & KYC Expiry SMS",
    en: [
      "No genuine bank, RBI, or government agency asks for your OTP, PIN or CVV.",
      "",
      "What to do right now:",
      "• Do NOT share the OTP, PIN, CVV, or click any link in that message.",
      "• Genuine banks never verify your account or prevent a block by asking for an OTP over SMS, WhatsApp, or phone call.",
      "• Delete and block the sender. If you want to check your account, open your bank's official app or call the number printed on the back of your card.",
      "• If you already shared an OTP or noticed a debit, call 1930 and your bank immediately, and report at https://cybercrime.gov.in.",
    ].join("\n"),
    hi: [
      "कोई भी असली बैंक, RBI या सरकारी एजेंसी आपसे कभी OTP, PIN या CVV नहीं मांगती।",
      "",
      "अभी क्या करें:",
      "• OTP, PIN या CVV बिल्कुल साझा न करें और न ही मैसेज के किसी लिंक पर क्लिक करें।",
      "• असली बैंक कभी SMS, WhatsApp या कॉल पर OTP मांगकर खाता या KYC अपडेट नहीं करते।",
      "• इस नंबर को ब्लॉक करें और केवल अपने बैंक के आधिकारिक ऐप या कार्ड के पीछे दिए नंबर से जांच करें।",
      "• यदि आपने OTP दे दिया है या पैसे कट गए हैं, तो तुरंत 1930 और अपने बैंक को कॉल करें तथा https://cybercrime.gov.in पर रिपोर्ट करें।",
    ].join("\n"),
    kn: [
      "ಯಾವುದೇ ನಿಜವಾದ ಬ್ಯಾಂಕ್, RBI ಅಥವಾ ಸರ್ಕಾರಿ ಸಂಸ್ಥೆಯು ನಿಮ್ಮ OTP, PIN ಅಥವಾ CVV ಕೇಳುವುದಿಲ್ಲ.",
      "",
      "ಈಗಲೇ ಏನು ಮಾಡಬೇಕು:",
      "• OTP, PIN ಅಥವಾ CVV ಹಂಚಿಕೊಳ್ಳಬೇಡಿ ಮತ್ತು ಸಂದೇಶದಲ್ಲಿರುವ ಲಿಂಕ್‌ಗಳನ್ನು ಕ್ಲಿಕ್ ಮಾಡಬೇಡಿ.",
      "• ನಿಜವಾದ ಬ್ಯಾಂಕ್‌ಗಳು SMS, WhatsApp ಅಥವಾ ಕರೆ ಮೂಲಕ OTP ಕೇಳಿ ಖಾತೆ ಪರಿಶೀಲಿಸುವುದಿಲ್ಲ.",
      "• ಕಳುಹಿಸಿದವರನ್ನು ಬ್ಲಾಕ್ ಮಾಡಿ ಮತ್ತು ಬ್ಯಾಂಕ್‌ನ ಅಧಿಕೃತ ಆ್ಯಪ್ ಅಥವಾ ಕಾರ್ಡ್ ಹಿಂಭಾಗದ ಸಂಖ್ಯೆಯ ಮೂಲಕ ಮಾತ್ರ ಪರಿಶೀಲಿಸಿ.",
      "• ಈಗಾಗಲೇ OTP ಹಂಚಿಕೊಂಡಿದ್ದರೆ ಅಥವಾ ಹಣ ಕಡಿತಗೊಂಡಿದ್ದರೆ, ತಕ್ಷಣ 1930 ಮತ್ತು ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ ಹಾಗೂ https://cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
    ].join("\n"),
  },
  DIGITAL_ARREST: {
    lessonSlug: "what-is-digital-arrest-scam",
    lessonTitle: "What Is a Digital Arrest Scam?",
    en: [
      "No genuine police, CBI, ED, or customs officer ever arrests anyone over a video call or demands money for 'verification'.",
      "",
      "What to do right now:",
      "• Hang up the video call immediately — 'digital arrest' does not exist in Indian law.",
      "• Do NOT transfer money to any 'safe account' or 'RBI verification account', and do NOT stay isolated on camera.",
      "• Tell a family member or visit your nearest police station to verify if you are worried.",
      "• Report the caller and numbers at https://cybercrime.gov.in or call 1930 immediately if money was sent.",
    ].join("\n"),
    hi: [
      "कोई भी असली पुलिस, CBI, ED या कस्टम अधिकारी वीडियो कॉल पर किसी को गिरफ्तार नहीं करता और न ही 'वेरिफिकेशन' के लिए पैसे मांगता है।",
      "",
      "अभी क्या करें:",
      "• वीडियो कॉल तुरंत काट दें — भारतीय कानून में 'डिजिटल अरेस्ट' जैसा कुछ नहीं होता।",
      "• किसी भी 'सेफ अकाउंट' में पैसे न भेजें और न ही डरकर किसी से बात छिपाएं।",
      "• परिवार को बताएं या नजदीकी पुलिस थाने से पुष्टि करें।",
      "• यदि पैसे भेजे हैं या धमकी मिली है, तो तुरंत 1930 पर कॉल करें और https://cybercrime.gov.in पर रिपोर्ट करें।",
    ].join("\n"),
    kn: [
      "ಯಾವುದೇ ನಿಜವಾದ ಪೊಲೀಸ್, CBI, ED ಅಥವಾ ಕಸ್ಟಮ್ಸ್ ಅಧಿಕಾರಿ ವೀಡಿಯೊ ಕರೆಯಲ್ಲಿ ಬಂಧಿಸುವುದಿಲ್ಲ ಮತ್ತು 'ಪರಿಶೀಲನೆ'ಗಾಗಿ ಹಣ ಕೇಳುವುದಿಲ್ಲ.",
      "",
      "ಈಗಲೇ ಏನು ಮಾಡಬೇಕು:",
      "• ವೀಡಿಯೊ ಕರೆಯನ್ನು ತಕ್ಷಣ ಕಟ್ ಮಾಡಿ — ಭಾರತೀಯ ಕಾನೂನಿನಲ್ಲಿ 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್' ಎಂಬುದಿಲ್ಲ.",
      "• ಯಾವುದೇ 'ಸೇಫ್ ಅಕೌಂಟ್'ಗೆ ಹಣ ವರ್ಗಾಯಿಸಬೇಡಿ ಮತ್ತು ಕ್ಯಾಮೆರಾ ಮುಂದೆ ಒಬ್ಬರೇ ಇರಬೇಡಿ.",
      "• ಕುಟುಂಬದವರಿಗೆ ತಿಳಿಸಿ ಅಥವಾ ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
      "• ಹಣ ಕಳುಹಿಸಿದ್ದರೆ ಅಥವಾ ಬೆದರಿಕೆ ಇದ್ದರೆ, ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು https://cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
    ].join("\n"),
  },
  UPI_PIN_COLLECT: {
    lessonSlug: "upi-collect-request-and-qr-scams",
    lessonTitle: "UPI Collect Requests and QR Code Scams",
    en: [
      "You NEVER need to enter your UPI PIN or scan a QR code to RECEIVE money. Entering your UPI PIN always sends money out of your account.",
      "",
      "What to do right now:",
      "• Decline the UPI collect request or close the link immediately.",
      "• Never tap 'Pay' or enter your UPI PIN for refunds, cashback, lottery prizes, or marketplace buyers.",
      "• If money was deducted, call 1930 and your bank right away, and report at https://cybercrime.gov.in.",
    ].join("\n"),
    hi: [
      "पैसे प्राप्त (RECEIVE) करने के लिए कभी भी UPI PIN डालने या QR कोड स्कैन करने की जरूरत नहीं होती। UPI PIN डालने से हमेशा आपके खाते से पैसे कटते हैं।",
      "",
      "अभी क्या करें:",
      "• UPI कलेक्ट रिक्वेस्ट को तुरंत Decline करें और लिंक बंद करें।",
      "• रिफंड, कैशबैक या खरीदार के कहने पर कभी भी PIN न डालें।",
      "• यदि पैसे कट गए हैं, तो तुरंत 1930 और अपने बैंक को कॉल करें तथा https://cybercrime.gov.in पर रिपोर्ट करें।",
    ].join("\n"),
    kn: [
      "ಹಣ ಪಡೆಯಲು (RECEIVE) ಎಂದಿಗೂ UPI PIN ನಮೂದಿಸಬೇಕಾಗಿಲ್ಲ ಅಥವಾ QR ಕೋಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಬೇಕಾಗಿಲ್ಲ. UPI PIN ನಮೂದಿಸಿದರೆ ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಹಣ ಕಡಿತವಾಗುತ್ತದೆ.",
      "",
      "ಈಗಲೇ ಏನು ಮಾಡಬೇಕು:",
      "• UPI ಕಲೆಕ್ಟ್ ವಿನಂತಿಯನ್ನು ತಕ್ಷಣ ತಿರಸ್ಕರಿಸಿ ಮತ್ತು ಲಿಂಕ್ ಮುಚ್ಚಿ.",
      "• ರೀಫಂಡ್, ಕ್ಯಾಶ್‌ಬ್ಯಾಕ್ ಅಥವಾ ಖರೀದಿದಾರರ ಹೆಸರಿನಲ್ಲಿ PIN ನಮೂದಿಸಬೇಡಿ.",
      "• ಹಣ ಕಡಿತವಾಗಿದ್ದರೆ ತಕ್ಷಣ 1930 ಮತ್ತು ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ, https://cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
    ].join("\n"),
  },
  APK_BY_CHAT: {
    lessonSlug: "apk-files-on-whatsapp-and-sms",
    lessonTitle: "Why APK Files on WhatsApp and SMS Are Dangerous",
    en: [
      "Never install .apk files shared on WhatsApp, SMS, or Telegram. Genuine banks, couriers, and traffic police only distribute apps through the official Google Play Store or Apple App Store.",
      "",
      "What to do right now:",
      "• Do NOT open or install the APK file; delete the chat message.",
      "• If you already installed it: turn off mobile data and Wi-Fi immediately, revoke Accessibility/Device Admin permissions in Settings, uninstall the app, and change banking passwords from a clean device.",
      "• Call 1930 and your bank immediately if any unauthorized activity occurred, and report at https://cybercrime.gov.in.",
    ].join("\n"),
    hi: [
      "WhatsApp, SMS या Telegram पर भेजी गई .apk फाइलें कभी इंस्टॉल न करें। असली बैंक या सरकारी विभाग केवल Google Play Store / Apple App Store से ही ऐप देते हैं।",
      "",
      "अभी क्या करें:",
      "• APK फाइल न खोलें और न इंस्टॉल करें; मैसेज डिलीट करें।",
      "• यदि इंस्टॉल कर लिया है: तुरंत मोबाइल डेटा/Wi-Fi बंद करें, Settings में Device Admin/Accessibility हटाएं, ऐप अनइंस्टॉल करें और किसी सुरक्षित डिवाइस से पासवर्ड बदलें।",
      "• किसी भी संदिग्ध लेनदेन पर तुरंत 1930 और बैंक को कॉल करें तथा https://cybercrime.gov.in पर रिपोर्ट करें।",
    ].join("\n"),
    kn: [
      "WhatsApp, SMS ಅಥವಾ Telegram ಮೂಲಕ ಕಳುಹಿಸಿದ .apk ಫೈಲ್‌ಗಳನ್ನು ಎಂದಿಗೂ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಡಿ. ನಿಜವಾದ ಬ್ಯಾಂಕ್ ಅಥವಾ ಸರ್ಕಾರಿ ಆ್ಯಪ್‌ಗಳು Google Play Store ಅಥವಾ Apple App Store ನಲ್ಲಿ ಮಾತ್ರ ಲಭ್ಯ.",
      "",
      "ಈಗಲೇ ಏನು ಮಾಡಬೇಕು:",
      "• APK ಫೈಲ್ ತೆರೆಯಬೇಡಿ ಅಥವಾ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಡಿ; ಸಂದೇಶವನ್ನು ಅಳಿಸಿ.",
      "• ಈಗಾಗಲೇ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದ್ದರೆ: ತಕ್ಷಣ ಮೊಬೈಲ್ ಡೇಟಾ/Wi-Fi ಆಫ್ ಮಾಡಿ, Settings ನಲ್ಲಿ Device Admin/Accessibility ಅನುಮತಿ ತೆಗೆದುಹಾಕಿ, ಆ್ಯಪ್ ಅನ್‌ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ ಮತ್ತು ಬೇರೆ ಸಾಧನದಿಂದ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ.",
      "• ಯಾವುದೇ ಅನುಮಾನಾಸ್ಪದ ವಹಿವಾಟು ನಡೆದರೆ ತಕ್ಷಣ 1930 ಮತ್ತು ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ, https://cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
    ].join("\n"),
  },
  PARCEL_CUSTOMS_FEE: {
    lessonSlug: "fake-trai-courier-aadhaar-pretexts",
    lessonTitle: "Fake TRAI, Courier, and Aadhaar Pretexts",
    en: [
      "Be alert: scammers impersonate couriers (FedEx, DHL, India Post) or Customs claiming a seized parcel contains illegal items and demand a clearance fee.",
      "",
      "What to do right now:",
      "• Do NOT pay any customs duty, clearance fee, or 'verification' charge via links or UPI.",
      "• If you are expecting a parcel, check tracking directly on the official courier website by typing the address yourself.",
      "• Block the caller/sender and report the attempt at https://cybercrime.gov.in or call 1930 if money was paid.",
    ].join("\n"),
    hi: [
      "सावधान रहें: ठग कूरियर कंपनी (FedEx, DHL, India Post) या कस्टम अधिकारी बनकर पार्सल जब्त होने का डर दिखाते हैं और क्लीयरेंस फीस मांगते हैं।",
      "",
      "अभी क्या करें:",
      "• किसी भी लिंक या UPI से कस्टम ड्यूटी या क्लीयरेंस फीस न भरें।",
      "• यदि आपने कोई पार्सल मंगाया है, तो खुद आधिकारिक वेबसाइट टाइप करके ट्रैकिंग जांचें।",
      "• कॉलर को ब्लॉक करें और https://cybercrime.gov.in पर रिपोर्ट करें; पैसे कटने पर तुरंत 1930 पर कॉल करें।",
    ].join("\n"),
    kn: [
      "ಎಚ್ಚರಿಕೆ: ವಂಚಕರು ಕೊರಿಯರ್ (FedEx, DHL, India Post) ಅಥವಾ ಕಸ್ಟಮ್ಸ್ ಅಧಿಕಾರಿಗಳಂತೆ ನಟಿಸಿ ಪಾರ್ಸೆಲ್ ಜಪ್ತಿ ಆಗಿದೆ ಎಂದು ಹೇಳಿ ಶುಲ್ಕ ಕೇಳುತ್ತಾರೆ.",
      "",
      "ಈಗಲೇ ಏನು ಮಾಡಬೇಕು:",
      "• ಲಿಂಕ್ ಅಥವಾ UPI ಮೂಲಕ ಯಾವುದೇ ಕಸ್ಟಮ್ಸ್ ಅಥವಾ ಕ್ಲಿಯರೆನ್ಸ್ ಶುಲ್ಕ ಪಾವತಿಸಬೇಡಿ.",
      "• ನಿಜವಾಗಿಯೂ ಪಾರ್ಸೆಲ್ ನಿರೀಕ್ಷಿಸುತ್ತಿದ್ದರೆ, ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ವಿಳಾಸವನ್ನು ನೀವೇ ಟೈಪ್ ಮಾಡಿ ಪರಿಶೀಲಿಸಿ.",
      "• ಕರೆ ಮಾಡಿದವರನ್ನು ಬ್ಲಾಕ್ ಮಾಡಿ ಮತ್ತು https://cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ; ಹಣ ಪಾವತಿಸಿದ್ದರೆ ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ.",
    ].join("\n"),
  },
};

export function matchDeterministicCoachRule(
  query: string,
  locale: CoachLocale = "en",
  victimUrgent = false
): DeterministicCoachRuleMatch | null {
  const q = query.toLowerCase();

  let matchedId: RuleId | null = null;

  // 1. APK shared via chat/SMS
  if (/\b\.?apk\b/.test(q) || (/install/.test(q) && /(whatsapp|telegram|sms|chat|link)/.test(q))) {
    matchedId = "APK_BY_CHAT";
  }
  // 2. Parcel / courier / customs fee (check before Digital Arrest so customs/parcel queries get courier guidance)
  else if (
    /(parcel|courier|fedex|dhl|india\s*post|seized)/.test(q) &&
    /(fee|duty|charge|pay|money|illegal|drugs|aadhaar|clearance|customs)/.test(q)
  ) {
    matchedId = "PARCEL_CUSTOMS_FEE";
  }
  // 3. Digital arrest / police / CBI / ED / customs video call + money/arrest
  else if (
    /(digital\s*arrest|police|cbi|ed\b|ncb|enforcement|crime\s*branch|cyber\s*cell)/.test(q) &&
    /(video\s*call|whatsapp|skype|money|transfer|pay|verif|arrest|warrant|secret|freeze)/.test(q)
  ) {
    matchedId = "DIGITAL_ARREST";
  }
  // 4. UPI PIN / QR / link to receive money
  else if (
    (/(upi\s*pin|mpin|collect\s*request|qr\s*code)/.test(q) &&
      /(receive|get|refund|cashback|prize|link|ask|enter|scan|money)/.test(q)) ||
    (/(link)/.test(q) && /(upi\s*pin|pin\s*to\s*receive)/.test(q))
  ) {
    matchedId = "UPI_PIN_COLLECT";
  }
  // 5. Bank/official asking for OTP, PIN, or CVV
  else if (
    /(otp|pin|cvv|ओटीपी|पिन)/.test(q) &&
    /(bank|official|rbi|kyc|send|share|ask|message|sms|call|tell|give|मांग|भेज)/.test(q)
  ) {
    matchedId = "OTP_BANK_REQUEST";
  }

  if (!matchedId) return null;

  const rule = RULES[matchedId];
  const baseBody = rule[locale] || rule.en;

  const urgentPrefix = victimUrgent
    ? locale === "hi"
      ? "तुरंत गोल्डन आवर कदम: अभी 1930 पर कॉल करें, https://cybercrime.gov.in पर रिपोर्ट करें और अपना कार्ड/UPI ब्लॉक करने के लिए बैंक को कॉल करें।\n\n"
      : locale === "kn"
        ? "ತುರ್ತು ಗೋಲ್ಡನ್ ಅವರ್ ಕ್ರಮಗಳು: ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ, https://cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ ಮತ್ತು ಕಾರ್ಡ್/UPI ಬ್ಲಾಕ್ ಮಾಡಲು ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ.\n\n"
        : "URGENT GOLDEN HOUR STEPS: Call 1930 immediately, report at https://cybercrime.gov.in, and call your bank to block your card/UPI right away.\n\n"
    : "";

  return {
    ruleId: matchedId,
    replyText: `${urgentPrefix}${baseBody}`,
    citation: {
      title: rule.lessonTitle,
      url: `/learn/${rule.lessonSlug}`,
      kind: "LESSON",
    },
  };
}
