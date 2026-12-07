"use client";

import { useEffect, useRef, useState } from "react";
import type { CheckResultDTO } from "@cybershield/shared";
import jsQR from "jsqr";
import { Camera, ImageUp, Lock, QrCode, StopCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { classifyQrPayload } from "@/lib/mediaExtract";
import { RiskResultPanel } from "@/components/risk-result-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function QrChecker() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [decoded, setDecoded] = useState<string>("");
  const [upiWarning, setUpiWarning] = useState(false);
  const [result, setResult] = useState<CheckResultDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  function stopCamera() {
    setCameraActive(false);
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  async function evaluateDecodedPayload(payload: string) {
    setDecoded(payload);
    setError(null);
    const classified = classifyQrPayload(payload);
    setUpiWarning(classified.kind === "UPI");

    try {
      if (classified.kind === "URL" && classified.url) {
        const res = await apiFetch<CheckResultDTO>("/api/check/link", {
          method: "POST",
          body: JSON.stringify({ url: classified.url }),
        });
        setResult(res);
      } else {
        const res = await apiFetch<CheckResultDTO>("/api/check/message", {
          method: "POST",
          body: JSON.stringify({ text: payload }),
        });
        setResult(res);
      }
    } catch {
      setError("Could not evaluate QR content right now.");
    }
  }

  async function handleFileUpload(file: File) {
    setError(null);
    setResult(null);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) {
        void evaluateDecodedPayload(code.data);
      } else {
        setError("No QR code detected in this image.");
      }
    };
    img.src = URL.createObjectURL(file);
  }

  async function startCameraScan() {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraActive(true);

      const scanFrame = () => {
        if (!videoRef.current || !canvasRef.current || !videoRef.current.srcObject) return;
        const v = videoRef.current;
        const c = canvasRef.current;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext("2d");
          if (ctx) {
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const imgData = ctx.getImageData(0, 0, c.width, c.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code?.data) {
              stopCamera();
              void evaluateDecodedPayload(code.data);
              return;
            }
          }
        }
        requestAnimationFrame(scanFrame);
      };
      requestAnimationFrame(scanFrame);
    } catch {
      setError("Camera access unavailable or denied. Please upload a QR image instead.");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-accent" /> QR Code Checker
          </CardTitle>
          <CardDescription className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-accent" />
            Decoded locally in your browser. Inspects URLs inside QR codes before you open them.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium cursor-pointer hover:bg-secondary">
              <ImageUp className="h-4 w-4 text-accent" />
              Upload QR Image
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileUpload(f);
                }}
              />
            </label>

            {cameraActive ? (
              <Button variant="destructive" onClick={stopCamera}>
                <StopCircle className="h-4 w-4" /> Stop Camera
              </Button>
            ) : (
              <Button variant="outline" onClick={() => void startCameraScan()}>
                <Camera className="h-4 w-4" /> Scan with Camera
              </Button>
            )}
          </div>

          <video
            ref={videoRef}
            className={cameraActive ? "w-full max-w-sm rounded-xl border border-border" : "hidden"}
            muted
            playsInline
          />
          <canvas ref={canvasRef} className="hidden" />

          {error && <p className="text-xs text-red-600">{error}</p>}

          {decoded && (
            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs space-y-1">
              <p className="font-semibold">Decoded QR Content:</p>
              <p className="font-mono break-all">{decoded}</p>
            </div>
          )}

          {upiWarning && (
            <div className="rounded-lg border border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40 p-3 text-xs text-red-950 dark:text-red-100 font-medium">
              UPI Payment QR Detected: Scanning a QR code and entering your UPI PIN ALWAYS sends money—never receives a refund or prize!
            </div>
          )}
        </CardContent>
      </Card>

      {result && <RiskResultPanel result={result} inputPreview={decoded} />}
    </div>
  );
}
