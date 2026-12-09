"use client";

import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Loader2, Play, Plus, Radio, RefreshCw, Trash2, XCircle } from "lucide-react";
import { API_BASE, apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface RadarStatus {
  searchConfigured: boolean;
  searchProvider: string;
  autoPublishEnabled: boolean;
  showSamples: boolean;
  isScanRunning: boolean;
  activeSourcesCount: number;
  totalItemsCount: number;
  pendingReviewCount: number;
  publishedAlertsCount: number;
  lastRun?: RadarRunLog | null;
}

interface RadarScanStepEvent {
  step: string;
  message: string;
  counts?: {
    sourcesChecked?: number;
    itemsFetched?: number;
    itemsNew?: number;
    relevantItems?: number;
    alertsCreated?: number;
    alertsQueued?: number;
    alertsPublished?: number;
    failuresCount?: number;
  };
  timestamp: string;
}

interface RadarRunLog {
  id: string;
  status: string;
  itemsFetched: number;
  itemsNew: number;
  alertsCreated: number;
  failuresCount: number;
  errorSummary?: string | null;
  startedAt: string;
  finishedAt?: string | null;
}

interface AdminRadarAlert {
  id: string;
  slug: string;
  title: string;
  category: string;
  severity: string;
  verificationLevel: string;
  confidence: number;
  status: string;
  isSample: boolean;
  sources: Array<{ id: string; sourceName: string }>;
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

  const [tab, setTab] = useState<"ALERTS" | "SOURCES" | "QUERIES" | "RUNS">("ALERTS");
  const [status, setStatus] = useState<RadarStatus | null>(null);
  const [sources, setSources] = useState<RadarSource[]>([]);
  const [queries, setQueries] = useState<RadarQuery[]>([]);
  const [alerts, setAlerts] = useState<AdminRadarAlert[]>([]);
  const [runs, setRuns] = useState<RadarRunLog[]>([]);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanLogs, setScanLogs] = useState<RadarScanStepEvent[]>([]);

  // New source form
  const [name, setName] = useState("");
  const [type, setType] = useState<RadarSource["type"]>("RSS");
  const [url, setUrl] = useState("");
  const [trustTier, setTrustTier] = useState<RadarSource["trustTier"]>("REPUTABLE_MEDIA");
  const [newQuery, setNewQuery] = useState("");

  async function loadAll() {
    try {
      const [st, src, q, al, rn] = await Promise.all([
        apiFetch<RadarStatus>("/api/admin/radar/status"),
        apiFetch<{ sources: RadarSource[] }>("/api/admin/radar/sources"),
        apiFetch<{ queries: RadarQuery[] }>("/api/admin/radar/queries"),
        apiFetch<{ alerts: AdminRadarAlert[] }>("/api/admin/radar/alerts"),
        apiFetch<{ runs: RadarRunLog[] }>("/api/admin/radar/runs"),
      ]);
      setStatus(st);
      setSources(src.sources);
      setQueries(q.queries);
      setAlerts(al.alerts);
      setRuns(rn.runs);
    } catch {
      // handled by auth guard
    }
  }

  async function toggleSamples() {
    if (!status) return;
    try {
      const nextVal = !status.showSamples;
      await apiFetch("/api/admin/radar/settings", {
        method: "PATCH",
        body: JSON.stringify({ showSamples: nextVal }),
      });
      toast(nextVal ? "Sample alerts enabled on /radar" : "Sample alerts hidden from /radar", "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to update setting", "error");
    }
  }

  async function handleAlertAction(id: string, action: "approve" | "reject" | "unpublish" | "withdraw") {
    try {
      await apiFetch(`/api/admin/radar/alerts/${id}/action`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      toast(`Alert ${action}d`, "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Action failed", "error");
    }
  }

  function getCsrfToken(): string | undefined {
    const m = document.cookie.match(/(?:^|;\s*)cs_csrf=([^;]+)/);
    return m ? decodeURIComponent(m[1]!) : undefined;
  }

  async function runScanNow() {
    if (scanning) return;
    setScanning(true);
    setScanLogs([
      {
        step: "started",
        message: "Connecting to Fraud Radar scanner...",
        timestamp: new Date().toISOString(),
      },
    ]);

    try {
      const csrf = getCsrfToken();
      let streamed = false;
      try {
        const res = await fetch(`${API_BASE}/api/admin/radar/scan`, {
          method: "POST",
          credentials: "include",
          headers: csrf ? { "X-CSRF-Token": csrf } : {},
        });
        if (res.status === 409) {
          toast("Scan already in progress", "info");
          return;
        }
        if (res.ok && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buf = "";
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const lines = buf.split("\n");
            buf = lines.pop() || "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              const ev = JSON.parse(trimmed) as RadarScanStepEvent;
              streamed = true;
              setScanLogs((prev) => [...prev, ev]);
            }
          }
        }
      } catch {
        // Fall back to non-streaming JSON below
      }

      if (!streamed) {
        const res = await apiFetch<{ ok: boolean; steps: RadarScanStepEvent[] }>("/api/admin/radar/scan?stream=0", {
          method: "POST",
        });
        setScanLogs(res.steps || []);
      }

      await loadAll();
      toast("Fraud Radar scan finished", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Scan failed", "error");
    } finally {
      setScanning(false);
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
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={status.searchConfigured ? "low" : "medium"}>
              {status.searchConfigured
                ? `Search: ${status.searchProvider}`
                : "Search: Feed-only mode (no SEARCH_API_KEY)"}
            </Badge>
            <Badge variant="secondary">{status.activeSourcesCount} Active Sources</Badge>
            <Badge variant="outline">{status.pendingReviewCount} Pending Review</Badge>
            <Button variant="outline" size="sm" onClick={toggleSamples}>
              {status.showSamples ? <Eye className="mr-1.5 h-3.5 w-3.5" /> : <EyeOff className="mr-1.5 h-3.5 w-3.5" />}
              {status.showSamples ? "Samples: Visible" : "Samples: Hidden"}
            </Button>
            <Button variant="accent" size="sm" onClick={runScanNow} disabled={scanning}>
              {scanning ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
              {scanning ? "Scanning..." : "Run scan now"}
            </Button>
          </div>
        )}
      </div>

      {scanLogs.length > 0 && (
        <Card className="border-accent/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Live Scan Log</CardTitle>
          </CardHeader>
          <CardContent className="max-h-56 overflow-y-auto space-y-1.5 font-mono text-xs">
            {scanLogs.map((ev, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <Badge variant={ev.step === "error" ? "critical" : ev.step === "completed" ? "low" : "outline"} className="text-[10px]">
                  {ev.step}
                </Badge>
                <span className="text-muted-foreground">{ev.message}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant={tab === "ALERTS" ? "accent" : "outline"} onClick={() => setTab("ALERTS")}>
          Alerts &amp; Review ({alerts.length})
        </Button>
        <Button variant={tab === "SOURCES" ? "accent" : "outline"} onClick={() => setTab("SOURCES")}>
          Sources ({sources.length})
        </Button>
        <Button variant={tab === "QUERIES" ? "accent" : "outline"} onClick={() => setTab("QUERIES")}>
          Search Queries ({queries.length})
        </Button>
        <Button variant={tab === "RUNS" ? "accent" : "outline"} onClick={() => setTab("RUNS")}>
          Run History ({runs.length})
        </Button>
      </div>

      {tab === "ALERTS" && (
        <div className="space-y-3">
          {alerts.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm">{a.title}</span>
                    <Badge variant={a.status === "PUBLISHED" ? "low" : a.status === "PENDING_REVIEW" ? "medium" : "outline"}>
                      {a.status}
                    </Badge>
                    {a.isSample && <Badge variant="outline">Sample alert</Badge>}
                    <Badge variant="secondary">{a.verificationLevel}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {a.category} • {a.severity} • {a.sources.length} cited source(s) • Confidence {a.confidence}%
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {a.status !== "PUBLISHED" && (
                    <Button size="sm" variant="accent" onClick={() => handleAlertAction(a.id, "approve")}>
                      <Check className="mr-1 h-3.5 w-3.5" /> Approve &amp; Publish
                    </Button>
                  )}
                  {a.status === "PENDING_REVIEW" && (
                    <Button size="sm" variant="outline" onClick={() => handleAlertAction(a.id, "reject")}>
                      <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                    </Button>
                  )}
                  {a.status === "PUBLISHED" && (
                    <Button size="sm" variant="outline" onClick={() => handleAlertAction(a.id, "unpublish")}>
                      Unpublish
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === "RUNS" && (
        <div className="space-y-2.5">
          {runs.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold">{new Date(r.startedAt).toLocaleString()}</span>{" "}
                  <Badge variant={r.status === "SUCCESS" ? "low" : "high"}>{r.status}</Badge>
                  {r.errorSummary && <p className="text-red-500 mt-1">{r.errorSummary}</p>}
                </div>
                <div className="text-muted-foreground">
                  Fetched: {r.itemsFetched} • New: {r.itemsNew} • Alerts: {r.alertsCreated} • Failures: {r.failuresCount}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
