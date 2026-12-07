"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilePage() {
  const { user, loading, refreshUser } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Sign in required</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to view your learning progress, quiz history, and certificates.
        </p>
        <Link href="/auth/login">
          <Button variant="accent">Sign in</Button>
        </Link>
      </div>
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim() }),
      });
      await refreshUser();
      setName("");
      toast("Profile updated", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Update failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleLeaderboard() {
    if (!user) return;
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ leaderboardOptIn: !user.leaderboardOptIn }),
      });
      await refreshUser();
      toast("Privacy preference updated", "success");
    } catch {
      toast("Failed to update preference", "error");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{user.name}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{user.role}</Badge>
          <Badge variant={user.emailVerifiedAt ? "low" : "medium"}>
            {user.emailVerifiedAt ? "Email Verified" : "Email Unverified"}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account &amp; Privacy Settings</CardTitle>
          <CardDescription>
            Manage your display name and opt-in leaderboard visibility (DPDP Act compliant).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSave} className="flex gap-2">
            <Input
              placeholder="Update display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </form>

          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <p className="text-sm font-medium">Show my name on the Awareness Leaderboard</p>
              <p className="text-xs text-muted-foreground">
                Opt-in only. Off by default to protect your privacy.
              </p>
            </div>
            <Button
              variant={user.leaderboardOptIn ? "accent" : "outline"}
              size="sm"
              onClick={toggleLeaderboard}
            >
              {user.leaderboardOptIn ? "Opted In" : "Opted Out"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
