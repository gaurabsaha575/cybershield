import { describe, expect, it } from "vitest";
import { evaluateScenarioPath, type ScenarioScript } from "../utils/scenarioEngine.js";

const SAMPLE_SCRIPT: ScenarioScript = {
  channelType: "VIDEO_CALL",
  startNodeId: "n1",
  nodes: {
    n1: {
      prompt: "Fake officer demands you stay on video call.",
      redFlagsInStep: ["Video call arrest threat", "Secrecy demand"],
      choices: [
        {
          id: "c1",
          label: "Comply and stay on call",
          nextNodeId: "n2",
          points: 0,
          feedback: "Staying on the call lets the scammer escalate.",
          missedRedFlag: "Genuine police never conduct video arrests.",
        },
        {
          id: "c2",
          label: "Hang up and call 1930",
          nextNodeId: "END",
          points: 100,
          feedback: "Great job! Disconnecting stops the scam.",
          caughtRedFlag: "Recognised fake video-call arrest",
        },
      ],
    },
    n2: {
      prompt: "Demands ₹50,000 verification transfer.",
      redFlagsInStep: ["Verification money demand"],
      choices: [
        {
          id: "c3",
          label: "Refuse and hang up",
          nextNodeId: "END",
          points: 70,
          feedback: "Good recovery!",
        },
      ],
    },
  },
};

describe("Stage 2: Scenario Engine", () => {
  it("scores safe resistance as 100 and records caught red flags", () => {
    const res = evaluateScenarioPath(SAMPLE_SCRIPT, [{ nodeId: "n1", choiceId: "c2" }]);
    expect(res.score).toBe(100);
    expect(res.redFlagsCaught).toContain("Recognised fake video-call arrest");
    expect(res.redFlagsCaught).toContain("Video call arrest threat");
    expect(res.redFlagsMissed).toHaveLength(0);
  });

  it("annotates missed red flags when user complies first then recovers", () => {
    const res = evaluateScenarioPath(SAMPLE_SCRIPT, [
      { nodeId: "n1", choiceId: "c1" },
      { nodeId: "n2", choiceId: "c3" },
    ]);
    expect(res.score).toBe(70);
    expect(res.redFlagsMissed).toContain("Genuine police never conduct video arrests.");
    expect(res.timeline).toHaveLength(2);
  });
});
