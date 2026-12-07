import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FAQS = [
  {
    q: "Does CyberShield India investigate cybercrimes or recover lost money?",
    a: "No. This is strictly an awareness and education platform. For active fraud in India, call 1930 immediately and file a complaint at cybercrime.gov.in.",
  },
  {
    q: "Are the Link, Message, and App checkers 100% guarantees?",
    a: "No. All checkers use transparent rule-based checks and return indicative results with explanations. Always exercise caution even when a check returns Low Risk.",
  },
  {
    q: "Can Indian Police or CBI arrest someone on a WhatsApp or Skype video call?",
    a: "No. No genuine law enforcement agency conducts 'digital arrests' over video calls or demands money for verification or bail.",
  },
  {
    q: "Do you store the SMS messages or URLs I paste into the checkers?",
    a: "By default, we do not store your raw message or URL—only a one-way cryptographic hash and risk summary. You can delete your check history at any time.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
      <h1 className="text-3xl sm:text-4xl font-bold">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {FAQS.map((item) => (
          <Card key={item.q}>
            <CardHeader>
              <CardTitle className="text-base">{item.q}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              {item.a}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
