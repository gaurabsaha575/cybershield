import { AWARENESS_DISCLAIMER, INDICATIVE_CHECK_DISCLAIMER } from "@cybershield/shared";

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 space-y-6 text-sm leading-relaxed text-muted-foreground">
      <h1 className="text-3xl font-bold text-foreground">Platform Disclaimer</h1>
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100 space-y-3">
        <p className="font-semibold">{AWARENESS_DISCLAIMER}</p>
        <p>{INDICATIVE_CHECK_DISCLAIMER}</p>
      </div>
    </div>
  );
}
