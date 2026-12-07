import { APP_CONFIG } from "@cybershield/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold">About {APP_CONFIG.name}</h1>
        <p className="text-lg text-muted-foreground">
          Empowering citizens across India to recognise online deception before losing money or data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Our Mission &amp; SDG 16 Alignment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Online fraud in India relies on social engineering—fear, urgency, and impersonation—far
            more than technical hacking. {APP_CONFIG.name} translates advisories from the{" "}
            <strong>Indian Cyber Crime Coordination Centre (I4C)</strong> and{" "}
            <strong>CERT-In</strong> into plain-language lessons, interactive simulations, and
            explainable risk checks for students, senior citizens, and first-time digital users.
          </p>
          <p>
            Aligned with <strong>{APP_CONFIG.sdgGoal}</strong>, we promote safer digital access
            and faster reporting through India&apos;s Golden Hour <strong>1930</strong> helpline and{" "}
            <a
              href={APP_CONFIG.cybercrimePortal}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline"
            >
              cybercrime.gov.in
            </a>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
