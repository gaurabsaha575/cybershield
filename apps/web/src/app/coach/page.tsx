import { ScamCoachChat } from "@/components/scam-coach-chat";
import { Card, CardContent } from "@/components/ui/card";

export default function CoachPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Scam Coach</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Ask questions grounded in CyberShield India&apos;s lessons, threat rules, and 1930 reporting guides. No legal advice or recovery guarantees.
        </p>
      </div>

      <Card>
        <CardContent className="p-5">
          <ScamCoachChat />
        </CardContent>
      </Card>
    </div>
  );
}
