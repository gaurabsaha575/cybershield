"use client";

import Link from "next/link";
import { BookOpen, ClipboardList, GraduationCap, Radio, ShieldAlert, Users, BarChart3, History } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminHubPage() {
  const { user, loading } = useAuth();

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-sm">Loading...</div>;

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-2">
        <h1 className="text-2xl font-bold">Admin Access Required</h1>
        <p className="text-sm text-muted-foreground">
          You must sign in with an ADMIN or SUPER_ADMIN account to view this dashboard.
        </p>
      </div>
    );
  }

  const cards = [
    { href: "/admin/lessons", title: "Lessons CMS", desc: "Create, edit, and publish awareness lessons.", icon: BookOpen },
    { href: "/admin/patterns", title: "Threat Patterns", desc: "Manage versioned rules for the 4 threat checkers.", icon: ShieldAlert },
    { href: "/admin/quizzes", title: "Quiz Bank", desc: "Add and update timed quiz questions.", icon: ClipboardList },
    { href: "/admin/radar", title: "Fraud Radar", desc: "Manage sourced scam feeds, review queue, and radar runs.", icon: Radio },
    { href: "/admin/campaigns", title: "Campus & Trust", desc: "Manage campus campaigns, Scam of the Week, and threat feeds.", icon: GraduationCap },
    { href: "/admin/analytics", title: "Analytics & Exports", desc: "Engagement, failed topics, CSV/PDF reports.", icon: BarChart3 },
    { href: "/admin/users", title: "Users & Roles", desc: "Manage citizen and admin roles.", icon: Users },
    { href: "/admin/audit", title: "Audit History", desc: "Filterable log of all admin changes.", icon: History },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Admin Control Center</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Signed in as {user.name} ({user.role})
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.href} href={c.href}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader>
                  <Icon className="h-6 w-6 text-accent mb-2" />
                  <CardTitle>{c.title}</CardTitle>
                  <CardDescription>{c.desc}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs font-semibold text-accent">
                  Open module &rarr;
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
