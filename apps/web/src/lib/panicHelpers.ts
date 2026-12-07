import type { IncidentType } from "@cybershield/shared";

export interface PanicDraftInputs {
  incidentType: IncidentType;
  amount: string;
  utrOrRef: string;
  bankOrApp: string;
  dateTime: string;
  notes: string;
}

export const PANIC_INCIDENT_META: Record<
  IncidentType,
  { label: string; checklist: string[] }
> = {
  MONEY_LOST: {
    label: "Money Lost (UPI / Card / NetBanking)",
    checklist: [
      "Call your bank's 24x7 fraud helpline to freeze your account / block Debit or Credit Card & UPI.",
      "Call 1930 (National Cyber Crime Helpline) immediately—Golden Hour reporting helps freeze fraudster accounts.",
      "File a formal complaint at https://cybercrime.gov.in and note your Acknowledgement Number.",
      "Preserve evidence: screenshot the UPI UTR/Transaction ID, bank SMS, call log, and chat messages.",
      "Visit your nearest Cyber Cell / Police Station with the Acknowledgement Number and bank statement.",
    ],
  },
  OTP_SHARED: {
    label: "Shared OTP / PIN / CVV",
    checklist: [
      "Call your bank immediately to block your card, UPI ID, and NetBanking.",
      "Check your bank statement for any unauthorised debits.",
      "If any money was debited, call 1930 right away and file at https://cybercrime.gov.in.",
      "Change your NetBanking, UPI PIN, and primary email passwords from a clean device.",
      "Save screenshots of the call log and SMS messages.",
    ],
  },
  MALICIOUS_APP_INSTALLED: {
    label: "Installed Suspicious APK / Remote App",
    checklist: [
      "Turn on Airplane Mode / switch off Wi-Fi and Mobile Data immediately.",
      "Go to Settings > Security > Device Admin Apps and deactivate any unknown app.",
      "Uninstall the suspicious app (and revoke Accessibility Service access).",
      "From another clean phone, call your bank to freeze UPI/NetBanking, call 1930 if money was lost, and report at https://cybercrime.gov.in.",
      "Consider a Factory Reset if suspicious behaviour continues.",
    ],
  },
  PHISHING_LINK_CLICKED: {
    label: "Clicked Phishing Link / Entered Details",
    checklist: [
      "Close the browser tab immediately without submitting further details.",
      "If you entered passwords or card details, change passwords and block your card right away.",
      "Call 1930 immediately if any money was debited.",
      "Report the phishing URL at https://cybercrime.gov.in and Chakshu (sancharsaathi.gov.in).",
      "Enable 2-Factor Authentication on your email and banking accounts.",
    ],
  },
  DIGITAL_ARREST_CALL: {
    label: "Digital Arrest / Fake Police Video Call",
    checklist: [
      "Disconnect the video call immediately—no genuine agency arrests over video call.",
      "Speak to a family member or trusted friend right away.",
      "If you transferred any money, call 1930 and your bank immediately.",
      "Preserve screenshots of the caller's number, WhatsApp/Skype ID, and fake warrant PDFs.",
      "Report the incident at https://cybercrime.gov.in.",
    ],
  },
};

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function buildBankEmailDraft(input: PanicDraftInputs): string {
  return `Subject: URGENT: Request to Freeze Account / Block Unauthorised Transaction

Dear ${input.bankOrApp || "[Bank Name]"} Fraud & Dispute Team,

I am reporting a suspected cyber-fraud incident (${PANIC_INCIDENT_META[input.incidentType].label}).
- Date & Time: ${input.dateTime || "[Date & Time]"}
- Amount Involved: ${input.amount || "[Amount in INR]"}
- Transaction / UTR Reference: ${input.utrOrRef || "[UTR / Reference ID]"}

Please immediately block my card/UPI/NetBanking to prevent further debits, mark this transaction as disputed/fraudulent, and preserve transaction logs for my complaint on 1930 / cybercrime.gov.in.

Additional Details: ${input.notes || "N/A"}

Regards,
[Your Name]
[Registered Mobile Number]`;
}

export function buildComplaintSummaryDraft(input: PanicDraftInputs): string {
  return `Incident Category: ${PANIC_INCIDENT_META[input.incidentType].label}
Date & Time: ${input.dateTime || "[Date & Time]"}
Bank / App Used: ${input.bankOrApp || "[Bank / UPI App]"}
Amount Lost: ${input.amount || "[Amount in INR]"}
Transaction / UTR ID: ${input.utrOrRef || "[UTR / Reference ID]"}
Summary: ${input.notes || "Suspected online fraud reported within Golden Hour."}
Action Taken: Contacting bank to block payment instruments and reporting via 1930 / cybercrime.gov.in.`;
}
