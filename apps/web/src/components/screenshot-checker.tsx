"use client";

import { useState } from "react";
import type { CheckResultDTO } from "@cybershield/shared";
import { ImageUp, Lock, SearchCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { extractUrlsFromText } from "@/lib/mediaExtract";
import { RiskResultPanel } from "@/components/risk-result-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ScreenshotChecker() {
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msgResult, setMsgResult] = useState<CheckResultDTO | null>(null);
  const [linkResult, setLinkResult] = useState<CheckResultDTO | null>(null);
  const [foundUrl, setFoundUrl] = useState<string>("");

  async function processFile(file: File) {
    setError(null);
    setMsgResult(null);
    setLinkResult(null);
    setOcrProgress(0);

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(["eng", "hin"], 1, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      const { data } = await worker.recognize(file);
      await worker.terminate();
      setExtractedText(data.text.trim());
      setOcrProgress(null);
    } catch {
      setOcrProgress(null);
      setError("Could not read text from this image. Try a clearer screenshot or paste the text manually below.");
    }
  }

  async function runCheckers() {
    if (extractedText.trim().length < 5) return;
    setChecking(true);
    setError(null);
    try {
      const urls = extractUrlsFromText(extractedText);
      const firstUrl = urls[0] || "";
      setFoundUrl(firstUrl);

      const [mRes, lRes] = await Promise.all([
        apiFetch<CheckResultDTO>("/api/check/message", {
          method: "POST",
          body: JSON.stringify({ text: extractedText }),
        }),
        firstUrl
          ? apiFetch<CheckResultDTO>("/api/check/link", {
              method: "POST",
              body: JSON.stringify({ url: firstUrl }),
            })
          : Promise.resolve(null),
      ]);

      setMsgResult(mRes);
      setLinkResult(lRes);
    } catch {
      setError("Unable to run checks right now.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Screenshot OCR Checker (English + Hindi)</CardTitle>
          <CardDescription className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-accent" />
            Privacy guarantee: OCR runs 100% in your browser—your screenshot never leaves your device.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) void processFile(f);
            }}
            className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-8 text-center cursor-pointer hover:border-accent transition-colors"
          >
            <ImageUp className="h-8 w-8 text-accent mb-2" />
            <span className="text-sm font-medium">Drag &amp; drop a screenshot here, or click to select</span>
            <span className="text-xs text-muted-foreground mt-1">PNG, JPG, or WEBP</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processFile(f);
              }}
            />
          </label>

          {ocrProgress !== null && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Reading text in browser... {ocrProgress}%</p>
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                <div className="h-full bg-accent transition-all" style={{ width: `${ocrProgress}%` }} />
              </div>
            </div>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground">
              Extracted Text (editable before checking):
            </label>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-input bg-background p-3 text-sm"
              placeholder="Extracted screenshot text will appear here..."
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
            />
          </div>

          <Button
            variant="accent"
            disabled={checking || extractedText.trim().length < 5}
            onClick={() => void runCheckers()}
          >
            <SearchCheck className="h-4 w-4" />
            {checking ? "Checking..." : "Check Extracted Text & Links"}
          </Button>
        </CardContent>
      </Card>

      {msgResult && <RiskResultPanel result={msgResult} inputPreview={extractedText} />}
      {linkResult && <RiskResultPanel result={linkResult} inputPreview={foundUrl} />}
    </div>
  );
}
