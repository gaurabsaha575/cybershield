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
  // 1. DIGITAL ARREST (2 scripts)
  {
    slug: "fake-cbi-video-call",
    threatType: "DIGITAL_ARREST" as ThreatType,
    title: { en: "Digital Arrest: Fake CBI Video Call" },
    description: { en: "Navigate a high-pressure fake video-call arrest claiming your Aadhaar was used in a parcel." },
    nodesJson: {
      channelType: "VIDEO_CALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Officer Verma (SIM)",
          senderRole: "Central Cyber Investigation Cell (SIM)",
          badgeId: "ID SIM-0042",
          timerSec: 45,
          prompt: "A WhatsApp video call connects. 'I am Officer Verma, ID SIM-0042. Your Aadhaar is linked to a seized parcel. Stay on camera and do not tell anyone.'",
          redFlagsInStep: ["Video-call arrest claim", "Secrecy & isolation demand"],
          choices: [
            { id: "c1", label: "Comply and stay on camera", nextNodeId: "n2", points: 0, feedback: "Staying on the call lets the scammer escalate fear.", missedRedFlag: "Police never arrest or interrogate over WhatsApp video." },
            { id: "c2", label: "Question why a video call is used", nextNodeId: "n2", points: 30, feedback: "Good instinct to question, though scammers have scripted deflections.", caughtRedFlag: "Questioned video-call procedure" },
            { id: "c3", label: "Hang up immediately and tell family", nextNodeId: "END", points: 100, feedback: "Excellent! No genuine agency conducts digital arrests over video calls.", caughtRedFlag: "Disconnected coercive video call" },
            { id: "c4", label: "Hang up and call 1930", nextNodeId: "END", points: 100, feedback: "Spot on! Disconnecting and reporting on 1930 protects you and others.", caughtRedFlag: "Used 1930 helpline" },
          ],
        },
        n2: {
          senderName: "Officer Verma (SIM)",
          senderRole: "Central Cyber Investigation Cell (SIM)",
          badgeId: "ID SIM-0042",
          timerSec: 30,
          warrantTitle: "SIMULATED ARREST WARRANT (FAKE)",
          warrantBody: "Case #SIM-9921: Non-bailable warrant unless ₹50,000 is transferred to 'RBI Safe Verification Account' within 15 minutes.",
          prompt: "He flashes a 'Warrant' popup and demands ₹50,000 for 'RBI verification' before the timer ends.",
          redFlagsInStep: ["Fake WhatsApp warrant popup", "Demand for verification money"],
          choices: [
            { id: "c5", label: "Agree to transfer ₹50,000", nextNodeId: "END", points: 0, feedback: "Scam! Genuine agencies never ask for verification transfers. Call 1930 immediately if you ever pay.", missedRedFlag: "Paid fake verification demand" },
            { id: "c6", label: "Refuse, hang up, and call 1930", nextNodeId: "END", points: 75, feedback: "Great recovery! Never transfer money for 'case clearance'.", caughtRedFlag: "Refused money transfer & reported" },
          ],
        },
      },
    },
  },
  {
    slug: "trai-sim-block-ivr",
    threatType: "DIGITAL_ARREST" as ThreatType,
    title: { en: "Digital Arrest: Fake TRAI & Police Transfer" },
    description: { en: "Handle an automated call threatening SIM disconnection that transfers to a fake officer." },
    nodesJson: {
      channelType: "VIDEO_CALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "TRAI Automated Desk (SIM)",
          senderRole: "Fake Telecom Notice",
          badgeId: "SIM-IVR",
          timerSec: 30,
          prompt: "'TRAI Notice: All your mobile numbers will be blocked in 2 hours due to illegal activity. Press 9 to speak to an officer.'",
          redFlagsInStep: ["Robocall SIM-block threat", "Artificial 2-hour urgency"],
          choices: [
            { id: "c1", label: "Hang up immediately", nextNodeId: "END", points: 100, feedback: "Correct! TRAI never disconnects individual SIMs via robocalls.", caughtRedFlag: "Ignored fake TRAI robocall" },
            { id: "c2", label: "Press 9 to clarify", nextNodeId: "n2", points: 10, feedback: "Pressing 9 connects you to a scam call centre.", missedRedFlag: "Engaged with scam IVR" },
          ],
        },
        n2: {
          senderName: "Inspector Rao (SIM)",
          senderRole: "Fake Cyber Desk",
          badgeId: "ID SIM-108",
          timerSec: 30,
          prompt: "The 'officer' asks for your Aadhaar number and tells you to switch to video call.",
          redFlagsInStep: ["Aadhaar solicitation", "Switch to video call"],
          choices: [
            { id: "c3", label: "Share Aadhaar and join video", nextNodeId: "END", points: 0, feedback: "Never share Aadhaar or join video calls with unverified callers.", missedRedFlag: "Shared Aadhaar on unverified call" },
            { id: "c4", label: "Disconnect and report on Chakshu / 1930", nextNodeId: "END", points: 75, feedback: "Smart! Disconnecting stops the Digital Arrest script.", caughtRedFlag: "Refused Aadhaar & disconnected" },
          ],
        },
      },
    },
  },

  // 2. UPI COLLECT REQUEST (2 scripts)
  {
    slug: "upi-qr-buyer-scam",
    threatType: "PHISHING" as ThreatType,
    title: { en: "UPI Collect: Marketplace Buyer Advance" },
    description: { en: "A buyer sends a UPI Collect Request claiming you must enter your PIN to receive ₹5,000." },
    nodesJson: {
      channelType: "UPI_COLLECT",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Rohan (Buyer)",
          upiAmount: "₹5,000",
          upiMerchant: "rohan.pay@simupi",
          prompt: "UPI App Alert: 'Rohan has requested ₹5,000 from you. Enter UPI PIN to proceed.' Buyer says: 'Enter PIN to receive your ₹5,000 advance.'",
          redFlagsInStep: ["UPI Collect Request disguised as payment", "Asking for UPI PIN to receive money"],
          choices: [
            { id: "c1", label: "Enter UPI PIN to 'receive' ₹5,000", nextNodeId: "END", points: 0, feedback: "Entering your UPI PIN DEBITS ₹5,000 from your account! You never enter a PIN to receive money.", missedRedFlag: "Entered UPI PIN for a collect request" },
            { id: "c2", label: "Decline request and block buyer", nextNodeId: "END", points: 100, feedback: "Spot on! UPI PIN is strictly for sending money, never receiving.", caughtRedFlag: "Declined fake UPI collect request" },
          ],
        },
      },
    },
  },
  {
    slug: "upi-cashback-collect-lure",
    threatType: "PHISHING" as ThreatType,
    title: { en: "UPI Collect: Fake Cashback Reward" },
    description: { en: "Spot a fake ₹1,999 cashback collect request disguised as a reward." },
    nodesJson: {
      channelType: "UPI_COLLECT",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Cashback-Desk (SIM)",
          upiAmount: "₹1,999",
          upiMerchant: "reward-claim@simupi",
          prompt: "Pop-up: 'Congratulations! Approve this ₹1,999 UPI request and enter your PIN to claim your festive cashback.'",
          redFlagsInStep: ["Unsolicited cashback lure", "PIN prompt to claim money"],
          choices: [
            { id: "c1", label: "Decline & report as spam", nextNodeId: "END", points: 100, feedback: "Correct! Real cashback is credited automatically without a UPI PIN.", caughtRedFlag: "Rejected fake cashback collect" },
            { id: "c2", label: "Tap Pay and enter PIN", nextNodeId: "n2", points: 0, feedback: "You just authorised a ₹1,999 debit!", missedRedFlag: "Authorised debit thinking it was cashback" },
          ],
        },
        n2: {
          senderName: "Recovery Step",
          prompt: "₹1,999 was debited from your bank account. What do you do right now?",
          redFlagsInStep: ["Golden Hour action required"],
          choices: [
            { id: "c3", label: "Call 1930 and your bank immediately", nextNodeId: "END", points: 60, feedback: "Good! Calling 1930 in the Golden Hour gives the best chance to freeze the funds.", caughtRedFlag: "Triggered 1930 Golden Hour response" },
            { id: "c4", label: "Wait till tomorrow to check", nextNodeId: "END", points: 0, feedback: "Waiting lets fraudsters withdraw the money.", missedRedFlag: "Delayed reporting past Golden Hour" },
          ],
        },
      },
    },
  },

  // 3. FAKE APK (2 scripts)
  {
    slug: "whatsapp-wedding-apk",
    threatType: "MALICIOUS_APP" as ThreatType,
    title: { en: "Fake APK: WhatsApp Wedding Invite" },
    description: { en: "Handle a '.apk' file sent in a family WhatsApp group and spot dangerous Android permissions." },
    nodesJson: {
      channelType: "APP_INSTALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Uncle's Compromised WhatsApp",
          apkName: "Wedding_Invitation.apk (4.2 MB)",
          prompt: "Group message: 'You are invited! Download Wedding_Invitation.apk to see venue & photos.'",
          redFlagsInStep: ["'.apk' file instead of PDF/image", "Sent via chat"],
          choices: [
            { id: "c1", label: "Do not download; warn the group it's an APK", nextNodeId: "END", points: 100, feedback: "Excellent! Wedding invites are PDFs or images, never '.apk' installers.", caughtRedFlag: "Blocked sideloaded APK" },
            { id: "c2", label: "Download and tap Install", nextNodeId: "n2", points: 0, feedback: "Caution: sideloading APKs bypasses Play Store protection.", missedRedFlag: "Tapped unknown APK installer" },
          ],
        },
        n2: {
          senderName: "Android Permission Prompt (SIM)",
          apkName: "Wedding_Invitation.apk",
          permissions: ["READ_SMS (Read all bank OTPs)", "BIND_ACCESSIBILITY_SERVICE (Control screen)", "SYSTEM_ALERT_WINDOW (Overlay)"],
          prompt: "The app asks for READ_SMS, Accessibility Service, and Screen Overlay permissions.",
          redFlagsInStep: ["READ_SMS permission on an invite", "Accessibility Service abuse"],
          choices: [
            { id: "c3", label: "Allow permissions", nextNodeId: "END", points: 0, feedback: "Malware can now read your OTPs and control your banking apps!", missedRedFlag: "Granted SMS & Accessibility permissions" },
            { id: "c4", label: "Deny & Cancel installation immediately", nextNodeId: "END", points: 75, feedback: "Good catch! An invitation never needs SMS or Accessibility access.", caughtRedFlag: "Stopped at dangerous permission prompt" },
          ],
        },
      },
    },
  },
  {
    slug: "fake-echallan-apk",
    threatType: "MALICIOUS_APP" as ThreatType,
    title: { en: "Fake APK: Traffic e-Challan Notice" },
    description: { en: "Handle a fake RTO e-Challan APK asking for SMS & Device Admin access." },
    nodesJson: {
      channelType: "APP_INSTALL",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "+91-98XXX-XXXXX (SMS)",
          apkName: "RTO_eChallan_View.apk",
          permissions: ["READ_SMS", "BIND_DEVICE_ADMIN"],
          prompt: "SMS: 'Traffic Challan ₹500 pending. Install RTO_eChallan_View.apk to view photo.'",
          redFlagsInStep: ["10-digit personal sender", "e-Challan sent as '.apk'"],
          choices: [
            { id: "c1", label: "Ignore SMS; check official Parivahan website directly", nextNodeId: "END", points: 100, feedback: "Perfect! Official e-Challans are checked on echallan.parivahan.gov.in, never via APKs.", caughtRedFlag: "Verified on official Parivahan portal" },
            { id: "c2", label: "Install APK and grant Device Admin", nextNodeId: "n2", points: 0, feedback: "Device Admin prevents easy uninstallation!", missedRedFlag: "Installed APK with Device Admin" },
          ],
        },
        n2: {
          senderName: "Phone Infected (SIM)",
          prompt: "The Uninstall button is greyed out and OTPs are arriving. What do you do first?",
          redFlagsInStep: ["Device Admin lock", "Active OTP theft"],
          choices: [
            { id: "c3", label: "Turn on Airplane Mode, deactivate Device Admin, uninstall & call 1930", nextNodeId: "END", points: 70, feedback: "Textbook recovery! Airplane Mode stops OTP exfiltration while you remove the app.", caughtRedFlag: "Used Airplane Mode & Device Admin removal" },
            { id: "c4", label: "Open bank app to check balance", nextNodeId: "END", points: 0, feedback: "Keeping internet on lets the trojan capture your banking session.", missedRedFlag: "Kept device online during active malware" },
          ],
        },
      },
    },
  },

  // 4. FAKE COURIER / CUSTOMS (2 scripts)
  {
    slug: "courier-customs-clearance-fee",
    threatType: "DIGITAL_ARREST" as ThreatType,
    title: { en: "Courier Scam: Customs Clearance Fee" },
    description: { en: "A fake courier executive asks for a small customs fee and escalates to fake police." },
    nodesJson: {
      channelType: "COURIER_CHAT",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Priya — Global SIM Courier",
          senderRole: "Fake Courier Support",
          timerSec: 40,
          prompt: "'Hello, your international parcel is held at Mumbai Customs. Pay ₹99 clearance fee at simulated-link.invalid or we hand it to Narcotics Police.'",
          redFlagsInStep: ["Small fee lure via unofficial link", "Threat of Narcotics Police"],
          choices: [
            { id: "c1", label: "Pay ₹99 to avoid trouble", nextNodeId: "n2", points: 0, feedback: "Paying the first small fee confirms you are a target and exposes your card/UPI.", missedRedFlag: "Paid initial fake clearance fee" },
            { id: "c2", label: "Refuse—check courier tracking only on official site", nextNodeId: "END", points: 100, feedback: "Well done! Customs never collects fees via random chat links.", caughtRedFlag: "Refused fake customs link" },
          ],
        },
        n2: {
          senderName: "Priya — Global SIM Courier",
          prompt: "Now she demands ₹25,000 extra duty and transfers you to a 'Police Officer'.",
          redFlagsInStep: ["Escalating fee demand", "Handoff to fake police"],
          choices: [
            { id: "c3", label: "Stop all contact, block card/UPI & call 1930", nextNodeId: "END", points: 70, feedback: "Good stop! Calling 1930 and your bank protects your remaining funds.", caughtRedFlag: "Stopped escalation & called 1930" },
            { id: "c4", label: "Pay ₹25,000 to settle", nextNodeId: "END", points: 0, feedback: "Never pay escalating extortion demands.", missedRedFlag: "Paid escalated extortion demand" },
          ],
        },
      },
    },
  },
  {
    slug: "courier-address-update-phish",
    threatType: "PHISHING" as ThreatType,
    title: { en: "Courier Scam: Fake Address Update SMS" },
    description: { en: "Spot a fake India Post / Delhivery SMS asking for ₹25 re-delivery fee." },
    nodesJson: {
      channelType: "COURIER_CHAT",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Courier-Alert (SIM)",
          prompt: "'Your parcel could not be delivered due to incomplete address. Update address & pay ₹25 within 12 hrs: http://indiapost-track.xyz'",
          redFlagsInStep: ["'.xyz' look-alike domain", "12-hour urgency + ₹25 card-harvesting lure"],
          choices: [
            { id: "c1", label: "Delete SMS; check official tracking number if expecting a parcel", nextNodeId: "END", points: 100, feedback: "Correct! '.xyz' is not an official '.gov.in' India Post domain.", caughtRedFlag: "Spotted look-alike .xyz domain" },
            { id: "c2", label: "Enter debit card details for ₹25 fee", nextNodeId: "END", points: 0, feedback: "The ₹25 form steals your card number, CVV, and OTP for large debits!", missedRedFlag: "Entered card details on phishing site" },
          ],
        },
      },
    },
  },

  // 5. FAKE JOB OFFER (2 scripts)
  {
    slug: "fake-job-task-deposit",
    threatType: "PHISHING" as ThreatType,
    title: { en: "Fake Job: Prepaid Task & Deposit Trap" },
    description: { en: "A recruiter pays a small initial reward, then asks for a deposit to unlock 'premium tasks'." },
    nodesJson: {
      channelType: "JOB_CHAT",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "Ananya — SIM Talent Hub",
          senderRole: "Fake HR Recruiter",
          prompt: "'Hi! Earn ₹3,000/day liking videos. We already sent ₹150 bonus! Now deposit ₹2,000 to unlock your ₹3,500 VIP task.'",
          redFlagsInStep: ["Unrealistic daily pay", "Small initial payout to build trust", "Deposit required for 'VIP task'"],
          choices: [
            { id: "c1", label: "Stop & block—real jobs never ask employees to deposit money", nextNodeId: "END", points: 100, feedback: "Spot on! Legitimate employers pay you; you never pay to work.", caughtRedFlag: "Recognised prepaid task scam" },
            { id: "c2", label: "Deposit ₹2,000 since ₹150 was real", nextNodeId: "n2", points: 0, feedback: "The ₹150 is bait! Scammers freeze larger deposits next.", missedRedFlag: "Fell for initial small-payout bait" },
          ],
        },
        n2: {
          senderName: "Ananya — SIM Talent Hub",
          prompt: "Your account shows 'Task Frozen'! She demands ₹15,000 more to withdraw your ₹2,000.",
          redFlagsInStep: ["Sunk-cost 'task freeze' extortion"],
          choices: [
            { id: "c3", label: "Do not pay more; report at cybercrime.gov.in & 1930", nextNodeId: "END", points: 70, feedback: "Wise! Never throw good money after bad in a task-freeze trap.", caughtRedFlag: "Refused task-freeze extortion" },
            { id: "c4", label: "Pay ₹15,000 to unlock", nextNodeId: "END", points: 0, feedback: "The demands will never stop—report immediately to 1930.", missedRedFlag: "Paid task-freeze demand" },
          ],
        },
      },
    },
  },
  {
    slug: "fake-job-registration-fee",
    threatType: "PHISHING" as ThreatType,
    title: { en: "Fake Job: Offer Letter Registration Fee" },
    description: { en: "Recognise a fake MNC offer letter demanding a 'refundable laptop/training fee'." },
    nodesJson: {
      channelType: "JOB_CHAT",
      startNodeId: "n1",
      nodes: {
        n1: {
          senderName: "HR Desk (hr-simcorp@gmail.com)",
          prompt: "'Congratulations! You are selected without an interview. Pay ₹4,500 refundable laptop security fee via UPI today to confirm joining.'",
          redFlagsInStep: ["Free @gmail.com sender instead of corporate domain", "No interview selection", "Upfront security fee"],
          choices: [
            { id: "c1", label: "Refuse and verify via the company's official careers page", nextNodeId: "END", points: 100, feedback: "Correct! Reputable companies never hire from Gmail or charge joining fees.", caughtRedFlag: "Spotted Gmail & joining-fee red flags" },
            { id: "c2", label: "Pay ₹4,500 via UPI", nextNodeId: "END", points: 0, feedback: "Scammers vanish as soon as the 'security fee' is paid.", missedRedFlag: "Paid fake job joining fee" },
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
