import { APP_CONFIG, AWARENESS_DISCLAIMER } from "@cybershield/shared";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 space-y-6 text-sm leading-relaxed text-muted-foreground">
      <h1 className="text-3xl font-bold text-foreground">Terms of Use</h1>
      <p>{AWARENESS_DISCLAIMER}</p>
      <p>
        By using {APP_CONFIG.name}, you agree to use the threat checkers only for lawful,
        educational, and personal fraud-awareness purposes. Automated scraping, abuse, or attempts
        to bypass rate limits are prohibited.
      </p>
    </div>
  );
}
