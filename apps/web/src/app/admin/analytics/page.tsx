"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface AnalyticsData {
  totalUsers: number;
  totalLessonsCompleted: number;
  totalQuizAttempts: number;
  totalChecks: number;
  checksByType: Array<{ type: string; count: number }>;
  topTriggeredRules: Array<{ ruleKey: string; count: number }>;
  quizTopicStats: Array<{ threatType: string; attempts: number; avgScorePct: number }>;
}

export default function AdminAnalyticsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      apiFetch<AnalyticsData>("/api/admin/analytics")
        .then(setData)
        .catch(() => setData(null));
    }
  }, [user]);

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Platform Analytics</h1>
        <div className="flex gap-2">
          <a href={`${API_BASE}/api/admin/analytics/export?format=csv`} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </a>
          <a href={`${API_BASE}/api/admin/analytics/export?format=pdf`} target="_blank" rel="noopener noreferrer">
            <Button variant="accent" size="sm">
              <Download className="h-4 w-4" /> Export PDF
            </Button>
          </a>
        </div>
      </div>

      {!data ? (
        <p className="text-sm text-muted-foreground">Loading analytics...</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { label: "Registered Users", value: data.totalUsers },
              { label: "Lessons Completed", value: data.totalLessonsCompleted },
              { label: "Quiz Attempts", value: data.totalQuizAttempts },
              { label: "Threat Checks", value: data.totalChecks },
            ].map((k) => (
              <Card key={k.label}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground font-medium">{k.label}</CardTitle>
                </CardHeader>
                <CardContent className="text-3xl font-bold">{k.value}</CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Checks Per Threat Type</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.checksByType}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="type" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Average Quiz Score % by Topic</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.quizTopicStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="threatType" fontSize={11} />
                    <YAxis domain={[0, 100]} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="avgScorePct" fill="#16325b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
