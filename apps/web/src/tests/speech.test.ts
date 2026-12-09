import { describe, expect, it } from "vitest";
import {
  cleanTextForNaturalSpeech,
  selectIndianFemaleVoice,
  splitIntoNaturalChunks,
} from "../lib/speech";

function makeVoice(name: string, lang: string, localService = false): SpeechSynthesisVoice {
  return {
    name,
    lang,
    localService,
    default: false,
    voiceURI: name,
  } as SpeechSynthesisVoice;
}

describe("Natural Indian female voice & fluency helper", () => {
  it("prefers natural Indian female voice over robotic or male voices", () => {
    const voices = [
      makeVoice("Microsoft Ravi - English (India)", "en-IN", true),
      makeVoice("Microsoft David - English (United States)", "en-US", true),
      makeVoice("Microsoft Neerja Online (Natural) - English (India)", "en-IN", false),
      makeVoice("eSpeak en-IN", "en-IN", true),
    ];

    const chosenEn = selectIndianFemaleVoice(voices, "en");
    expect(chosenEn?.name).toContain("Neerja");

    const hiVoices = [
      makeVoice("Microsoft Madhur Online (Natural) - Hindi (India)", "hi-IN", false),
      makeVoice("Microsoft Swara Online (Natural) - Hindi (India)", "hi-IN", false),
    ];
    const chosenHi = selectIndianFemaleVoice(hiVoices, "hi");
    expect(chosenHi?.name).toContain("Swara");

    const knVoices = [
      makeVoice("Microsoft Gagan Online (Natural) - Kannada (India)", "kn-IN", false),
      makeVoice("Microsoft Sapna Online (Natural) - Kannada (India)", "kn-IN", false),
    ];
    const chosenKn = selectIndianFemaleVoice(knVoices, "kn");
    expect(chosenKn?.name).toContain("Sapna");
  });

  it("cleans markdown/URLs and splits long text into natural sentence chunks", () => {
    const cleaned = cleanTextForNaturalSpeech(
      "**Alert:** Visit https://cybercrime.gov.in or call 1930."
    );
    expect(cleaned).toBe("Alert: Visit cybercrime dot gov dot in or call 1930.");

    const long =
      "First sentence explains the scam clearly. Second sentence gives steps to verify safely! Third sentence tells you to call 1930 immediately if money is lost.";
    const chunks = splitIntoNaturalChunks(long, 90);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks.every((c) => c.length <= 90)).toBe(true);
  });
});
