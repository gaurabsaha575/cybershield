"use client";

import Link from "next/link";
import { APP_CONFIG } from "@cybershield/shared";
import { ShieldCheck } from "lucide-react";
import { useA11y } from "./providers";
import { useMessages } from "@/lib/translations";

export function Footer() {
  const { locale } = useA11y();
  const t = useMessages(locale);

  return (
    <footer className="border-t border-border bg-card text-card-foreground mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-amber-300/70 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-4 mb-10 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
          <strong>{t.footer.disclaimerLabel}</strong> {t.footer.disclaimerText}
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <ShieldCheck className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>{APP_CONFIG.name}</span>
            </div>
            <p className="text-sm text-muted-foreground">{t.footer.tagline}</p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">{t.footer.platformTitle}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/radar" className="hover:text-foreground">{t.nav.radar} ({t.nav.live})</Link></li>
              <li><Link href="/learn" className="hover:text-foreground">{t.learn.title}</Link></li>
              <li><Link href="/checkers" className="hover:text-foreground">{t.checkers.title}</Link></li>
              <li><Link href="/quizzes" className="hover:text-foreground">{t.nav.quizzes} &amp; {t.nav.scenarios}</Link></li>
              <li><Link href="/report-help" className="hover:text-foreground">{t.reportTitle}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">{t.footer.resourcesTitle}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">{t.footer.about}</Link></li>
              <li><Link href="/threats" className="hover:text-foreground">{t.footer.threats}</Link></li>
              <li><Link href="/faq" className="hover:text-foreground">{t.footer.faq}</Link></li>
              <li><Link href="/contact" className="hover:text-foreground">{t.footer.contact}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">{t.footer.legalTitle}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">{t.footer.privacy}</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">{t.footer.terms}</Link></li>
              <li><Link href="/disclaimer" className="hover:text-foreground">{t.footer.disclaimer}</Link></li>
              <li>
                <a href="tel:1930" className="font-semibold text-accent hover:underline">
                  {t.footer.call1930}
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
          <p>&copy; {new Date().getFullYear()} {APP_CONFIG.name}. {t.footer.copyright}</p>
          <p>{t.footer.sources}</p>
        </div>
      </div>
    </footer>
  );
}
