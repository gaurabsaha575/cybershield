"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface VerifyResponse {
  valid: boolean;
  certificateCode: string;
  title?: string;
  holderName?: string;
  issuedAt?: string;
}

export default function VerifyCertificatePage() {
  const { code } = useParams<{ code: string }>();
  const [data, setData] = useState<VerifyResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<VerifyResponse>(`/api/quizzes/certificates/verify/${encodeURIComponent(code)}`)
      .then(setData)
      .catch(() => setData({ valid: false, certificateCode: code }))
      .finally(() => setLoading(false));
  }, [code]);

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Certificate Verification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {loading ? (
            <p className="text-muted-foreground">Checking certificate {code}...</p>
          ) : data?.valid ? (
            <div className="space-y-3">
              <Badge variant="low" className="gap-1 text-sm px-3 py-1">
                <CheckCircle2 className="h-4 w-4" /> Verified Authentic
              </Badge>
              <p><strong>Holder:</strong> {data.holderName}</p>
              <p><strong>Title:</strong> {data.title}</p>
              <p><strong>Certificate ID:</strong> {data.certificateCode}</p>
              <p><strong>Issued:</strong> {data.issuedAt ? new Date(data.issuedAt).toLocaleDateString() : ""}</p>
            </div>
          ) : (
            <div className="space-y-2">
              <Badge variant="critical" className="gap-1">
                <XCircle className="h-4 w-4" /> Not Found
              </Badge>
              <p className="text-muted-foreground">
                No valid CyberShield India certificate was found for code <code>{code}</code>.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
