import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import { APP_CONFIG } from "@cybershield/shared";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { AppProviders } from "@/components/providers";
import { PwaRegister } from "@/components/pwa-register";
import { ScamCoachWidget } from "@/components/scam-coach-widget";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: {
    default: `${APP_CONFIG.name} — Cyber Security Awareness Platform`,
    template: `%s | ${APP_CONFIG.name}`,
  },
  description:
    "Learn to recognise Phishing, Digital Arrest scams, and Malicious APKs in India. Rule-based indicative threat checkers, interactive simulations, and 1930 reporting guidance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col font-sans">
        <AppProviders>
          <PwaRegister />
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <ScamCoachWidget />
        </AppProviders>
      </body>
    </html>
  );
}
