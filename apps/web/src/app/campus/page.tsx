"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface CampaignItem {
  id: string;
  title: string;
  institution: string;
  inviteCode: string;
}

export default function CampusPage() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [inviteCode, setInviteCode] = useState("");
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);

  async function loadMy() {
    try {
      const res = await apiFetch<{ campaigns: CampaignItem[] }>("/api/campaigns/my");
      setCampaigns(res.campaigns);
    } catch {
      setCampaigns([]);
    }
  }

  useEffect(() => {
    if (user) void loadMy();
  }, [user]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/campaigns/join", {
        method: "POST",
        body: JSON.stringify({ inviteCode: inviteCode.trim().toUpperCase() }),
      });
      toast("Joined institution campaign!", "success");
      setInviteCode("");
      await loadMy();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Invalid invite code", "error");
    }
  }

  if (loading) return <div className="mx-auto max-w-3xl px-4 py-12 text-sm">Loading...</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Campus &amp; Institution Mode</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to join your college, school, or organisation&apos;s cyber-awareness campaign.
        </p>
        <Link href="/auth/login">
          <Button variant="accent">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <GraduationCap className="h-7 w-7 text-accent" /> Campus &amp; Institution Campaigns
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Enter an invite code from your institution. Only aggregate class scores are shown to admins unless you opt in.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Join a Campaign</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={join} className="flex gap-2">
            <Input
              placeholder="Invite Code (e.g. IITB-2026)"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              required
            />
            <Button type="submit" variant="accent">Join</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Your Campaigns</h2>
        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              You haven&apos;t joined any institution campaign yet.
            </CardContent>
          </Card>
        ) : (
          campaigns.map((c) => (
            <Card key={c.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">{c.title}</CardTitle>
                  <CardDescription>{c.institution}</CardDescription>
                </div>
                <Badge variant="secondary">{c.inviteCode}</Badge>
              </CardHeader>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
