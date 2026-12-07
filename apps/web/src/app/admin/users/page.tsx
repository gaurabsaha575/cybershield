"use client";

import { useEffect, useState } from "react";
import type { UserRole } from "@cybershield/shared";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  language: string;
}

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);

  async function load() {
    try {
      const res = await apiFetch<{ users: UserRow[] }>("/api/admin/users");
      setUsers(res.users);
    } catch {
      setUsers([]);
    }
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      void load();
    }
  }, [user]);

  async function changeRole(id: string, role: UserRole) {
    try {
      await apiFetch(`/api/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      toast("Role updated", "success");
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Only SUPER_ADMIN can change roles", "error");
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <h1 className="text-3xl font-bold">Users &amp; Role Management</h1>
      <div className="space-y-2">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold text-sm">{u.name}</p>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{u.role}</Badge>
                {user.role === "SUPER_ADMIN" && u.id !== user.id && (
                  <select
                    value={u.role}
                    onChange={(e) => void changeRole(u.id, e.target.value as UserRole)}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    aria-label={`Change role for ${u.email}`}
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </select>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
