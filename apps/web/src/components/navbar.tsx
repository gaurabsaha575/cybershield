"use client";

import Link from "next/link";
import { useState } from "react";
import { APP_CONFIG, LOCALES, type SupportedLocale } from "@cybershield/shared";
import {
  AlertOctagon,
  Contrast,
  Menu,
  Moon,
  PhoneCall,
  ShieldCheck,
  Sun,
  Type,
  User,
  X,
} from "lucide-react";
import { useA11y, useAuth } from "./providers";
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

  const navLinks = [
    { href: "/learn", label: "Learn" },
    { href: "/checkers", label: "Checkers" },
    { href: "/quizzes", label: "Quizzes & Scenarios" },
    { href: "/trainer", label: "AI Trainer" },
    { href: "/coach", label: "Scam Coach" },
    { href: "/report-help", label: "Report 1930" },
    { href: "/threats", label: "Threat Library" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="bg-primary text-primary-foreground text-xs py-1.5 px-4 text-center flex flex-wrap items-center justify-center gap-3">
        <span>
          Awareness &amp; Education Tool Only — Indicative checks, never guarantees.
        </span>
        <a
          href="tel:1930"
          className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-90"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          Cyber Fraud Helpline: 1930
        </a>
      </div>

      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>{APP_CONFIG.name}</span>
        </Link>

        <div className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
          {user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
            <Link
              href="/admin"
              className="font-semibold text-accent hover:underline"
            >
              Admin
            </Link>
          )}
        </div>

        <div className="hidden lg:flex items-center gap-2">
          <Link href="/report-assistant">
            <Button variant="outline" size="sm" className="font-semibold border-accent text-accent">
              Report with AI help
            </Button>
          </Link>
          <Link href="/panic">
            <Button variant="destructive" size="sm" className="font-semibold">
              <AlertOctagon className="h-4 w-4" />
              I&apos;ve Been Scammed
            </Button>
          </Link>
          <div className="flex items-center rounded-lg border border-border p-0.5" role="group" aria-label="Language switcher">
            {LOCALES.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors ${
                  locale === loc
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-pressed={locale === loc}
              >
                {LOCALE_LABELS[loc]}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleLargeText}
            aria-label="Toggle large text mode"
            aria-pressed={largeText}
            title="Large Text"
          >
            <Type className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleHighContrast}
            aria-label="Toggle high contrast mode"
            aria-pressed={highContrast}
            title="High Contrast"
          >
            <Contrast className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {user ? (
            <div className="flex items-center gap-2 ml-1">
              <Link href="/profile">
                <Button variant="outline" size="sm">
                  <User className="h-4 w-4" />
                  {user.name.split(" ")[0]}
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => void logout()}>
                Sign out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-1">
              <Link href="/auth/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/auth/register">
                <Button variant="accent" size="sm">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>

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

      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-background px-4 py-4 space-y-3">
          <Link href="/panic" onClick={() => setMobileOpen(false)} className="block">
            <Button variant="destructive" className="w-full font-semibold">
              <AlertOctagon className="h-4 w-4" />
              I&apos;ve Been Scammed (Panic Mode)
            </Button>
          </Link>
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary"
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
            <Button size="sm" variant="outline" onClick={toggleLargeText}>
              A+
            </Button>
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
