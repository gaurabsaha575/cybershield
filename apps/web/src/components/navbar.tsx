"use client";

import Link from "next/link";
import { useState } from "react";
import { APP_CONFIG, LOCALES, type SupportedLocale } from "@cybershield/shared";
import {
  AlertOctagon,
  ChevronDown,
  Contrast,
  Menu,
  Moon,
  PhoneCall,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Type,
  User,
  X,
} from "lucide-react";
import { useA11y, useAuth } from "./providers";
import { useMessages } from "@/lib/translations";
import { Button } from "./ui/button";

const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: "EN",
  hi: "हिं",
  kn: "ಕ",
};

export function Navbar() {
  const { user, logout } = useAuth();
  const {
    theme,
    toggleTheme,
    largeText,
    toggleLargeText,
    highContrast,
    toggleHighContrast,
    locale,
    setLocale,
  } = useA11y();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const t = useMessages(locale);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {/* Slim Helpline Bar */}
      <div className="bg-primary text-primary-foreground text-xs py-1.5 px-4 text-center flex flex-wrap items-center justify-center gap-3">
        <span>{t.nav.helplineNotice}</span>
        <a
          href="tel:1930"
          className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-90"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          {t.nav.helplineNumber}
        </a>
      </div>

      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
      >
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-foreground shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>{APP_CONFIG.name}</span>
        </Link>

        {/* Clean Center Navigation */}
        <div className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <Link href="/radar" className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground">
            <span>{t.nav.radar}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              {t.nav.live}
            </span>
          </Link>
          <Link href="/learn" className="text-muted-foreground transition-colors hover:text-foreground">
            {t.nav.learn}
          </Link>
          <Link href="/checkers" className="text-muted-foreground transition-colors hover:text-foreground">
            {t.nav.checkers}
          </Link>

          {/* Practice Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setPracticeOpen(true)}
            onMouseLeave={() => setPracticeOpen(false)}
          >
            <button
              type="button"
              onClick={() => setPracticeOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground py-1"
              aria-expanded={practiceOpen}
            >
              <span>{t.nav.practice}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {practiceOpen && (
              <div className="absolute left-0 top-full pt-1 w-56 z-50">
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg space-y-0.5">
                  <Link
                    href="/quizzes"
                    onClick={() => setPracticeOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary"
                  >
                    {t.nav.quizzes} &amp; {t.nav.scenarios}
                  </Link>
                  <Link
                    href="/trainer"
                    onClick={() => setPracticeOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary"
                  >
                    {t.nav.trainer}
                  </Link>
                  <Link
                    href="/coach"
                    onClick={() => setPracticeOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary"
                  >
                    {t.nav.coach}
                  </Link>
                  <Link
                    href="/threats"
                    onClick={() => setPracticeOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary"
                  >
                    {t.footer.threats}
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link href="/report-assistant" className="text-muted-foreground transition-colors hover:text-foreground">
            {t.nav.report}
          </Link>

          {user && (
            <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-foreground">
              {t.nav.dashboard}
            </Link>
          )}

          {user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
            <Link href="/admin" className="font-semibold text-accent hover:underline">
              {t.nav.admin}
            </Link>
          )}
        </div>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Link href="/panic">
            <Button variant="destructive" size="sm" className="font-semibold rounded-full px-3.5">
              <AlertOctagon className="h-4 w-4" />
              {t.nav.panic} / 1930
            </Button>
          </Link>

          {/* Compact Accessibility & Language Popover */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setA11yOpen((v) => !v)}
              aria-label="Language and accessibility settings"
              aria-expanded={a11yOpen}
              className="gap-1.5"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{LOCALE_LABELS[locale]}</span>
            </Button>
            {a11yOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-border bg-card p-3 shadow-xl z-50 space-y-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">Language</p>
                  <div className="grid grid-cols-3 gap-1">
                    {LOCALES.map((loc) => (
                      <Button
                        key={loc}
                        size="sm"
                        variant={locale === loc ? "accent" : "outline"}
                        onClick={() => setLocale(loc)}
                      >
                        {LOCALE_LABELS[loc]}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5 pt-2 border-t border-border">
                  <p className="text-xs font-semibold text-muted-foreground">{t.nav.a11yMenu}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs">{theme === "dark" ? t.nav.lightMode : t.nav.darkMode}</span>
                    <Button size="sm" variant="outline" onClick={toggleTheme}>
                      {theme === "dark" ? <Sun className="h-3.5 w-3.5 mr-1" /> : <Moon className="h-3.5 w-3.5 mr-1" />}
                      {theme === "dark" ? t.nav.lightMode : t.nav.darkMode}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs">{t.nav.largeText}</span>
                    <Button size="sm" variant={largeText ? "accent" : "outline"} onClick={toggleLargeText}>
                      <Type className="h-3.5 w-3.5 mr-1" /> {largeText ? "On" : "Off"}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs">{t.nav.highContrast}</span>
                    <Button size="sm" variant={highContrast ? "accent" : "outline"} onClick={toggleHighContrast}>
                      <Contrast className="h-3.5 w-3.5 mr-1" /> {highContrast ? "On" : "Off"}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link href="/profile">
                <Button variant="outline" size="sm">
                  <User className="h-4 w-4" />
                  {user.name.split(" ")[0]}
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => void logout()}>
                {t.nav.signOut}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link href="/auth/login">
                <Button variant="ghost" size="sm">{t.nav.signIn}</Button>
              </Link>
              <Link href="/auth/register">
                <Button variant="accent" size="sm">{t.nav.getStarted}</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          className="lg:hidden rounded-lg p-2 text-foreground hover:bg-secondary"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-background px-4 py-4 space-y-3">
          <Link href="/panic" onClick={() => setMobileOpen(false)} className="block">
            <Button variant="destructive" className="w-full font-semibold">
              <AlertOctagon className="h-4 w-4" />
              Panic Mode / Call 1930
            </Button>
          </Link>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            {[
              { href: "/radar", label: "Fraud Radar (Live)" },
              { href: "/learn", label: "Learn" },
              { href: "/checkers", label: "Checkers" },
              { href: "/quizzes", label: "Quizzes" },
              { href: "/trainer", label: "AI Trainer" },
              { href: "/coach", label: "Scam Coach" },
              { href: "/report-assistant", label: "Report Help" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-border px-3 py-2 hover:bg-secondary text-center"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-border">
            {LOCALES.map((loc) => (
              <Button
                key={loc}
                size="sm"
                variant={locale === loc ? "default" : "outline"}
                onClick={() => setLocale(loc)}
              >
                {LOCALE_LABELS[loc]}
              </Button>
            ))}
            <Button size="sm" variant="outline" onClick={toggleLargeText}>A+</Button>
            <Button size="sm" variant="outline" onClick={toggleTheme}>
              {theme === "dark" ? "Light" : "Dark"}
            </Button>
          </div>
          <div className="flex gap-2 pt-2">
            {user ? (
              <>
                <Link href="/profile" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full" variant="outline">Profile</Button>
                </Link>
                <Button className="flex-1" variant="ghost" onClick={() => void logout()}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full" variant="outline">Sign in</Button>
                </Link>
                <Link href="/auth/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full" variant="accent">Register</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
