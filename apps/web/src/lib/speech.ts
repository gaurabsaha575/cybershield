import type { SupportedLocale } from "@cybershield/shared";

const LANG_MAP: Record<SupportedLocale, string> = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
};

const FEMALE_NAME_HINTS = [
  "neerja",
  "swara",
  "sapna",
  "heera",
  "veena",
  "lekha",
  "kalpana",
  "priya",
  "ananya",
  "kajal",
  "aditi",
  "raveena",
  "isha",
  "kavya",
  "shruti",
  "nisha",
  "female",
  "woman",
  "google हिन्दी",
  "google ಕನ್ನಡ",
];

const MALE_NAME_HINTS = [
  "prabhat",
  "madhur",
  "gagan",
  "hemant",
  "ravi",
  "rishi",
  "arjun",
  "david",
  "mark",
  "george",
  "guy",
  "daniel",
  "male",
];

const NATURAL_ENGINE_HINTS = ["natural", "neural", "online", "google", "microsoft"];

export function selectIndianFemaleVoice(
  voices: SpeechSynthesisVoice[],
  locale: SupportedLocale
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const targetLang = LANG_MAP[locale] || "en-IN";
  const targetPrefix = targetLang.split("-")[0]!.toLowerCase();

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const v of voices) {
    const lang = v.lang.toLowerCase();
    const name = v.name.toLowerCase();
    let score = 0;

    if (lang === targetLang.toLowerCase()) score += 120;
    else if (lang.endsWith("-in")) score += 70;
    else if (lang.startsWith(targetPrefix)) score += 45;
    else score -= 30;

    if (NATURAL_ENGINE_HINTS.some((h) => name.includes(h))) score += 55;
    if (FEMALE_NAME_HINTS.some((h) => name.includes(h))) score += 65;
    if (MALE_NAME_HINTS.some((h) => name.includes(h))) score -= 90;
    if (name.includes("espeak") || name.includes("compact")) score -= 60;
    if (!v.localService) score += 15; // Cloud/Online neural voices sound much more human

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return best;
}

export function cleanTextForNaturalSpeech(raw: string): string {
  return raw
    .replace(/<END_SCENE>/g, "")
    .replace(/https?:\/\/cybercrime\.gov\.in/gi, "cybercrime dot gov dot in")
    .replace(/https?:\/\/[^\s]+/gi, "link")
    .replace(/[*_`#>•]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitIntoNaturalChunks(text: string, maxLen = 175): string[] {
  const sentences = text.split(/(?<=[.!?।\n])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((current + " " + trimmed).trim().length <= maxLen) {
      current = (current + " " + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length <= maxLen) {
        current = trimmed;
      } else {
        // Fallback split on commas/spaces for very long sentences
        const words = trimmed.split(/\s+/);
        let part = "";
        for (const w of words) {
          if ((part + " " + w).trim().length > maxLen) {
            if (part) chunks.push(part);
            part = w;
          } else {
            part = (part + " " + w).trim();
          }
        }
        current = part;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return existing;

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      resolve(window.speechSynthesis.getVoices());
    }, 300);

    const onChange = () => {
      window.clearTimeout(timer);
      window.speechSynthesis.removeEventListener("voiceschanged", onChange);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener("voiceschanged", onChange);
  });
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakNaturalIndianFemale(
  rawText: string,
  locale: SupportedLocale = "en",
  options?: { onStart?: () => void; onEnd?: () => void }
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options?.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const cleaned = cleanTextForNaturalSpeech(rawText);
  if (!cleaned) {
    options?.onEnd?.();
    return;
  }

  const voices = await loadVoices();
  const chosenVoice = selectIndianFemaleVoice(voices, locale);
  const chunks = splitIntoNaturalChunks(cleaned);
  const lang = LANG_MAP[locale] || "en-IN";

  options?.onStart?.();

  chunks.forEach((chunk, index) => {
    const utter = new SpeechSynthesisUtterance(chunk);
    utter.lang = chosenVoice?.lang || lang;
    if (chosenVoice) utter.voice = chosenVoice;
    // Slightly calm normal human conversational rate & natural warm female pitch
    utter.rate = 0.96;
    utter.pitch = 1.03;

    if (index === chunks.length - 1) {
      utter.onend = () => options?.onEnd?.();
      utter.onerror = () => options?.onEnd?.();
    }
    window.speechSynthesis.speak(utter);
  });
}
