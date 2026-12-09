/// <reference lib="webworker" />

import { runApkStaticAnalysis } from "../lib/apk/analyzeApk";
import { ApkGuardError } from "../lib/apk/zipGuard";
import type { WorkerMessage, WorkerRequest } from "../lib/apk/types";

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { fileName, buffer, locale, ruleOverrides } = event.data;

  const post = (msg: WorkerMessage) => self.postMessage(msg);

  try {
    const report = await runApkStaticAnalysis({
      fileName,
      buffer,
      locale,
      ruleOverrides,
      onProgress: (stage, pct, message) => {
        post({ type: "progress", stage, pct, message });
      },
    });
    post({ type: "result", report });
  } catch (err) {
    if (err instanceof ApkGuardError) {
      post({ type: "error", code: err.code, message: err.message });
    } else {
      post({
        type: "error",
        code: "ANALYSIS_FAILED",
        message: err instanceof Error ? err.message : "Could not analyze APK file.",
      });
    }
  }
};
