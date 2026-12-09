import Link from "next/link";
import { APP_CONFIG, AWARENESS_DISCLAIMER } from "@cybershield/shared";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card text-card-foreground mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-amber-300/70 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-4 mb-10 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
          <strong>Important Disclaimer:</strong> {AWARENESS_DISCLAIMER}
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <ShieldCheck className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>{APP_CONFIG.name}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Public cyber-fraud awareness for students, senior citizens, and first-time digital
              users across India. Aligned with {APP_CONFIG.sdgGoal}.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/radar" className="hover:text-foreground">Fraud Radar (Live)</Link></li>
              <li><Link href="/learn" className="hover:text-foreground">Awareness Learning Hub</Link></li>
              <li><Link href="/checkers" className="hover:text-foreground">Threat Checkers</Link></li>
              <li><Link href="/quizzes" className="hover:text-foreground">Quizzes &amp; Scenarios</Link></li>
              <li><Link href="/report-help" className="hover:text-foreground">1930 Reporting Wizard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Resources</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">About Us</Link></li>
              <li><Link href="/threats" className="hover:text-foreground">Threat Library</Link></li>
              <li><Link href="/faq" className="hover:text-foreground">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-foreground">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Legal &amp; Official Helplines</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy (DPDP Aware)</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Use</Link></li>
              <li><Link href="/disclaimer" className="hover:text-foreground">Awareness Disclaimer</Link></li>
              <li>
                <a href="tel:1930" className="font-semibold text-accent hover:underline">
                  Call 1930 (National Helpline)
                </a>
              </li>
              <li>
                <a
                  href={APP_CONFIG.cybercrimePortal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground underline"
                >
                  cybercrime.gov.in (I4C)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} {APP_CONFIG.name}. Educational &amp; Awareness Platform.</p>
          <p>Sources referenced: I4C (cybercrime.gov.in) &amp; CERT-In Advisories.</p>
        </div>
      </div>
    </footer>
  );
}
