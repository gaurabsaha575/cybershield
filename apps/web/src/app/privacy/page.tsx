import { APP_CONFIG } from "@cybershield/shared";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 space-y-6 text-sm leading-relaxed text-muted-foreground">
      <h1 className="text-3xl font-bold text-foreground">Privacy Policy (India DPDP Act Aware)</h1>
      <p>
        {APP_CONFIG.name} follows data-minimization principles aligned with India&apos;s Digital
        Personal Data Protection (DPDP) Act, 2023.
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Checker Inputs:</strong> URLs and SMS/WhatsApp messages you submit to our threat
          checkers are hashed (SHA-256) by default. Raw text is not persisted unless you explicitly
          opt in.
        </li>
        <li>
          <strong>User Control:</strong> You may delete your check history or opt out of the
          awareness leaderboard at any time from your Profile.
        </li>
        <li>
          <strong>Cookies:</strong> We use strictly necessary `httpOnly` authentication cookies and
          CSRF protection cookies. We do not use third-party advertising trackers.
        </li>
      </ul>
    </div>
  );
}
