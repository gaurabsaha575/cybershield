"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface CampaignRow {
  id: string;
  title: string;
  institution: string;
  inviteCode: string;
  _count: { members: number };
}

interface CampaignReport {
  memberCount: number;
  completionRatePct: number;
  avgScorePct: number;
  weakestTopics: Array<{ threatType: string; avgScorePct: number }>;
}

export default function AdminCampaignsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [report, setReport] = useState<{ title: string; id: string; data: CampaignReport } | null>(null);

  const [title, setTitle] = useState("");
  const [institution, setInstitution] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const [alertTitle, setAlertTitle] = useState("");
  const [alertSummary, setAlertSummary] = useState("");

  async function load() {
    try {
      const res = await apiFetch<{ campaigns: CampaignRow[] }>("/api/campaigns");
      setCampaigns(res.campaigns);
    } catch {
      setCampaigns([]);
    }
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      void load();
    }
  }, [user]);

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/campaigns", {
        method: "POST",
        body: JSON.stringify({ title, institution, inviteCode: inviteCode.toUpperCase() }),
      });
      toast("Campaign created", "success");
      setTitle("");
      setInstitution("");
      setInviteCode("");
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create campaign", "error");
    }
  }

  async function viewReport(c: CampaignRow) {
    try {
      const res = await apiFetch<{ report: CampaignReport }>(`/api/campaigns/${c.id}/report`);
      setReport({ title: c.title, id: c.id, data: res.report });
    } catch {
      toast("Could not load report", "error");
    }
  }

  async function updateScamAlert(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/campaigns/scam-of-the-week", {
        method: "POST",
        body: JSON.stringify({
          title: alertTitle,
          summary: alertSummary,
          sourceName: "I4C (cybercrime.gov.in)",
          sourceUrl: "https://cybercrime.gov.in",
          threatType: "DIGITAL_ARREST",
        }),
      });
      toast("Scam of the Week updated", "success");
      setAlertTitle("");
      setAlertSummary("");
    } catch {
      toast("Failed to update Scam of the Week", "error");
    }
  }

  async function refreshFeeds() {
    try {
      const res = await apiFetch<{ count: number }>("/api/campaigns/feeds/refresh", { method: "POST" });
      toast(`Threat feeds refreshed (${res.count} entries processed)`, "success");
    } catch {
      toast("Feed refresh failed (offline or rate limited)", "error");
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Campus Campaigns, Trust &amp; Threat Feeds</h1>
        <Button variant="outline" size="sm" onClick={() => void refreshFeeds()}>
          <RefreshCw className="h-4 w-4" /> Refresh URLhaus / OpenPhish Feeds
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Campus Campaign</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createCampaign} className="space-y-3">
              <Input placeholder="Campaign Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <Input placeholder="Institution Name" value={institution} onChange={(e) => setInstitution(e.target.value)} required />
              <Input placeholder="Invite Code (e.g. CAMPUS-2026)" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} required />
              <Button type="submit" variant="accent" className="w-full">Create Campaign</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Update Scam of the Week Banner</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={updateScamAlert} className="space-y-3">
              <Input placeholder="Alert Title" value={alertTitle} onChange={(e) => setAlertTitle(e.target.value)} required />
              <textarea
                rows={3}
                className="w-full rounded-lg border border-input bg-background p-2.5 text-sm"
                placeholder="Plain-language advisory citing I4C / CERT-In..."
                value={alertSummary}
                onChange={(e) => setAlertSummary(e.target.value)}
                required
              />
              <Button type="submit" variant="outline" className="w-full">Publish Scam of the Week</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Active Campaigns</h2>
        {campaigns.map((c) => (
          <Card key={c.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold text-sm">{c.title} — {c.institution}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary">{c.inviteCode}</Badge>
                  <span className="text-xs text-muted-foreground">{c._count.members} member(s)</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => void viewReport(c)}>View Class Report</Button>
                <a href={`${API_BASE}/api/campaigns/${c.id}/export?format=csv`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline"><Download className="h-3.5 w-3.5" /> CSV</Button>
                </a>
                <a href={`${API_BASE}/api/campaigns/${c.id}/export?format=pdf`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="accent"><Download className="h-3.5 w-3.5" /> PDF</Button>
                </a>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {report && (
        <Card className="border-accent">
          <CardHeader>
            <CardTitle>Aggregate Class Report: {report.title}</CardTitle>
            <CardDescription>Privacy-preserving aggregates only (no individual shaming).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-3 gap-4">
              <div><strong>Members:</strong> {report.data.memberCount}</div>
              <div><strong>Completion Rate:</strong> {report.data.completionRatePct}%</div>
              <div><strong>Avg Quiz Score:</strong> {report.data.avgScorePct}%</div>
            </div>
            <div>
              <p className="font-semibold text-xs uppercase text-muted-foreground mb-1">Weakest Topics</p>
              {report.data.weakestTopics.map((t) => (
                <p key={t.threatType} className="text-xs">{t.threatType}: {t.avgScorePct}%</p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
