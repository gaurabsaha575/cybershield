"use client";

import { useEffect, useState } from "react";
import { Play, Plus, Radio, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface RadarStatus {
  searchConfigured: boolean;
  searchProvider: string;
  autoPublishEnabled: boolean;
  activeSourcesCount: number;
  totalItemsCount: number;
}

interface RadarSource {
  id: string;
  name: string;
  type: "RSS" | "ATOM" | "SEARCH_QUERY" | "WEBPAGE_WATCH";
  url: string;
  trustTier: "OFFICIAL" | "REPUTABLE_MEDIA" | "COMMUNITY";
  language: string;
  isActive: boolean;
  lastFetchedAt: string | null;
  failureCount: number;
}

interface RadarQuery {
  id: string;
  query: string;
  language: string;
  isActive: boolean;
}

export default function AdminRadarPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<"SOURCES" | "QUERIES">("SOURCES");
  const [status, setStatus] = useState<RadarStatus | null>(null);
  const [sources, setSources] = useState<RadarSource[]>([]);
  const [queries, setQueries] = useState<RadarQuery[]>([]);
  const [testingId, setTestingId] = useState<string | null>(null);

  // New source form
  const [name, setName] = useState("");
  const [type, setType] = useState<RadarSource["type"]>("RSS");
  const [url, setUrl] = useState("");
  const [trustTier, setTrustTier] = useState<RadarSource["trustTier"]>("REPUTABLE_MEDIA");
  const [newQuery, setNewQuery] = useState("");

  async function loadAll() {
    try {
      const [st, src, q] = await Promise.all([
        apiFetch<RadarStatus>("/api/admin/radar/status"),
        apiFetch<{ sources: RadarSource[] }>("/api/admin/radar/sources"),
        apiFetch<{ queries: RadarQuery[] }>("/api/admin/radar/queries"),
      ]);
      setStatus(st);
      setSources(src.sources);
      setQueries(q.queries);
    } catch {
      // handled by auth guard
    }
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      void loadAll();
    }
  }, [user]);

  async function addSource(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/radar/sources", {
        method: "POST",
        body: JSON.stringify({ name, type, url, trustTier, language: "en", isActive: true }),
      });
      toast("Radar source added", "success");
      setName("");
      setUrl("");
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to add source", "error");
    }
  }

  async function testSource(id: string) {
    setTestingId(id);
    try {
      const res = await apiFetch<{
        fetchedCount: number;
        newSavedCount: number;
        notModified: boolean;
      }>(`/api/admin/radar/sources/${id}/test`, { method: "POST" });
      toast(
        res.notModified
          ? "Source unchanged (304 Not Modified)"
          : `Fetched ${res.fetchedCount} items (${res.newSavedCount} new)`,
        "success"
      );
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Fetch failed", "error");
    } finally {
      setTestingId(null);
    }
  }

  async function toggleSource(s: RadarSource) {
    await apiFetch(`/api/admin/radar/sources/${s.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    await loadAll();
  }

  async function deleteSource(id: string) {
    await apiFetch(`/api/admin/radar/sources/${id}`, { method: "DELETE" });
    toast("Source archived", "info");
    await loadAll();
  }

  async function addQuery(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/radar/queries", {
        method: "POST",
        body: JSON.stringify({ query: newQuery, language: "en", isActive: true }),
      });
      toast("Search query added", "success");
      setNewQuery("");
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to add query", "error");
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Radio className="h-7 w-7 text-accent" /> Fraud Radar Control Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitors selected official and reputable Indian sources (RSS, Atom, Webpage Watch).
          </p>
        </div>
        {status && (
          <div className="flex flex-wrap gap-2">
            <Badge variant={status.searchConfigured ? "low" : "medium"}>
              {status.searchConfigured
                ? `Search: ${status.searchProvider}`
                : "Search: Feed-only mode (no SEARCH_API_KEY)"}
            </Badge>
            <Badge variant="secondary">{status.activeSourcesCount} Active Sources</Badge>
            <Badge variant="outline">{status.totalItemsCount} Items Discovered</Badge>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant={tab === "SOURCES" ? "accent" : "outline"} onClick={() => setTab("SOURCES")}>
          Sources ({sources.length})
        </Button>
        <Button variant={tab === "QUERIES" ? "accent" : "outline"} onClick={() => setTab("QUERIES")}>
          Search Queries ({queries.length})
        </Button>
      </div>

      {tab === "SOURCES" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Plus className="h-4 w-4 text-accent" /> Add Radar Source
              </CardTitle>
              <CardDescription>SSRF-protected: only public http(s) URLs are accepted.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={addSource} className="grid gap-3 sm:grid-cols-4">
                <Input placeholder="Source Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as RadarSource["type"])}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="RSS">RSS</option>
                  <option value="ATOM">ATOM</option>
                  <option value="WEBPAGE_WATCH">WEBPAGE_WATCH</option>
                </select>
                <select
                  value={trustTier}
                  onChange={(e) => setTrustTier(e.target.value as RadarSource["trustTier"])}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="OFFICIAL">OFFICIAL</option>
                  <option value="REPUTABLE_MEDIA">REPUTABLE_MEDIA</option>
                  <option value="COMMUNITY">COMMUNITY</option>
                </select>
                <Input placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} required />
                <Button type="submit" variant="accent" className="sm:col-span-4">
                  Add Source
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-2.5">
            {sources.map((s) => (
              <Card key={s.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{s.name}</span>
                      <Badge variant={s.trustTier === "OFFICIAL" ? "low" : "secondary"}>
                        {s.trustTier}
                      </Badge>
                      <Badge variant="outline">{s.type}</Badge>
                      {s.failureCount > 0 && (
                        <Badge variant="critical">Failures: {s.failureCount}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{s.url}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Last fetched: {s.lastFetchedAt ? new Date(s.lastFetchedAt).toLocaleString() : "Never"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={testingId === s.id}
                      onClick={() => void testSource(s.id)}
                    >
                      <Play className="h-3.5 w-3.5 text-accent" />
                      {testingId === s.id ? "Fetching..." : "Test Fetch"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void toggleSource(s)}>
                      {s.isActive ? "Pause" : "Enable"}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => void deleteSource(s.id)}
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "QUERIES" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rotating Search Queries</CardTitle>
              <CardDescription>
                Used when SEARCH_PROVIDER &amp; SEARCH_API_KEY are configured.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={addQuery} className="flex gap-2">
                <Input
                  placeholder="e.g. fake courier scam India advisory"
                  value={newQuery}
                  onChange={(e) => setNewQuery(e.target.value)}
                  required
                />
                <Button type="submit" variant="accent">Add Query</Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {queries.map((q) => (
              <Card key={q.id}>
                <CardContent className="flex items-center justify-between p-3.5 text-sm">
                  <span>{q.query}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={q.isActive ? "low" : "outline"}>
                      {q.isActive ? "Active" : "Paused"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await apiFetch(`/api/admin/radar/queries/${q.id}`, { method: "PATCH" });
                        await loadAll();
                      }}
                    >
                      Toggle
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
