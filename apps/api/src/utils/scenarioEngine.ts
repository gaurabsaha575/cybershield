export interface ScenarioChoice {
  id: string;
  label: string;
  nextNodeId: string;
  points: number;
  feedback: string;
  caughtRedFlag?: string;
  missedRedFlag?: string;
}

export interface ScenarioNode {
  prompt: string;
  senderName?: string;
  senderRole?: string;
  badgeId?: string;
  timerSec?: number;
  warrantTitle?: string;
  warrantBody?: string;
  upiAmount?: string;
  upiMerchant?: string;
  apkName?: string;
  permissions?: string[];
  redFlagsInStep?: string[];
  choices: ScenarioChoice[];
}

export interface ScenarioScript {
  channelType: "VIDEO_CALL" | "UPI_COLLECT" | "APP_INSTALL" | "COURIER_CHAT" | "JOB_CHAT" | "SMS_INBOX";
  startNodeId: string;
  nodes: Record<string, ScenarioNode>;
}

export interface ScenarioStepInput {
  nodeId: string;
  choiceId: string;
}

export function evaluateScenarioPath(
  script: ScenarioScript,
  path: ScenarioStepInput[]
) {
  let totalScore = 0;
  const redFlagsCaught = new Set<string>();
  const redFlagsMissed = new Set<string>();
  const timeline: Array<{
    nodeId: string;
    prompt: string;
    choiceId: string;
    choiceLabel: string;
    points: number;
    feedback: string;
  }> = [];

  for (const step of path) {
    const node = script.nodes[step.nodeId];
    if (!node) continue;
    const choice = node.choices.find((c) => c.id === step.choiceId);
    if (!choice) continue;

    totalScore += choice.points;
    if (choice.caughtRedFlag) redFlagsCaught.add(choice.caughtRedFlag);
    if (choice.missedRedFlag) redFlagsMissed.add(choice.missedRedFlag);

    if (choice.points >= 70 && node.redFlagsInStep) {
      node.redFlagsInStep.forEach((rf) => redFlagsCaught.add(rf));
    } else if (choice.points === 0 && node.redFlagsInStep) {
      node.redFlagsInStep.forEach((rf) => redFlagsMissed.add(rf));
    }

    timeline.push({
      nodeId: step.nodeId,
      prompt: node.prompt,
      choiceId: choice.id,
      choiceLabel: choice.label,
      points: choice.points,
      feedback: choice.feedback,
    });
  }

  return {
    score: Math.max(0, Math.min(100, totalScore)),
    maxScore: 100,
    timeline,
    redFlagsCaught: Array.from(redFlagsCaught),
    redFlagsMissed: Array.from(redFlagsMissed),
  };
}
