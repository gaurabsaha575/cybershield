import Link from "next/link";
import { AlertTriangle, ArrowRight, ShieldAlert, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ThreatsLibraryPage() {
  const categories = [
    {
      type: "PHISHING",
      title: "Phishing & Credential Theft",
      summary:
        "Fake bank KYC SMS, look-alike URLs, UPI collect requests, and fake customer-care numbers.",
      icon: ShieldAlert,
      signs: ["Urgent account-block deadlines", "Look-alike or shortened URLs", "Requests for OTP, PIN, or CVV"],
    },
    {
      type: "DIGITAL_ARREST",
      title: "Digital Arrest Scams",
      summary:
        "Impersonation of Police, CBI, ED, TRAI, or Customs over video calls demanding money or secrecy.",
      icon: AlertTriangle,
      signs: ["Fake uniform video interrogation", "Threat of immediate arrest", "Demand for 'verification' transfer"],
    },
    {
      type: "MALICIOUS_APP",
      title: "Malicious APK Apps",
      summary:
        "Unknown `.apk` files shared via WhatsApp/SMS (e-Challan, wedding invite, rewards) that abuse permissions.",
      icon: Smartphone,
      signs: ["`.apk` file in chat instead of Play Store", "Requests READ_SMS or Accessibility", "Hides icon after install"],
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold">Threat Library</h1>
        <p className="text-muted-foreground mt-2">
          Understand the three primary cyber-fraud patterns targeting Indian citizens.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {categories.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.type} className="flex flex-col justify-between">
              <CardHeader>
                <Icon className="h-8 w-8 text-accent mb-2" aria-hidden="true" />
                <CardTitle>{c.title}</CardTitle>
                <CardDescription className="pt-1">{c.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                  {c.signs.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <Link href={`/learn?threat=${c.type}`} className="flex-1">
                    <Button variant="outline" className="w-full" size="sm">
                      Lessons <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/checkers" className="flex-1">
                    <Button variant="accent" className="w-full" size="sm">
                      Check Now
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
