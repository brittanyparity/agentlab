import type { NodeRunOutput, WorkflowInstructions, WorkflowPacket } from "./mapping";
import { runMappedWorkflow, type MappableNode } from "./mapping";

export type RunLog = {
  title: string;
  text: string;
  time: string;
};

export type SimulatedAnswer = {
  kicker: string;
  intro: string;
  items: { title: string; detail: string }[];
  footnote: string;
  sources?: string[];
};

export function stepNote(output: NodeRunOutput): string {
  return output.note;
}

export function simulateWorkflow(
  message: string,
  agentName: string,
  nodes: MappableNode[],
  instructions: WorkflowInstructions,
): { answer: SimulatedAnswer; outputs: NodeRunOutput[]; packet: WorkflowPacket } {
  const { packet, outputs } = runMappedWorkflow(nodes, message, instructions);
  const draft = packet.draft ?? {
    intro: `Here is a simulated result for “${message.trim()}”.`,
    items: [{ title: "Mapped data", detail: "The workflow finished without a draft answer." }],
  };
  const sources = packet.sources.length > 0 ? packet.sources : ["Approved classroom materials"];
  return {
    packet,
    outputs,
    answer: {
      kicker: `${agentName.toUpperCase()} · SIMULATED`,
      intro: draft.intro,
      items: draft.items,
      sources,
      footnote: `Sources: ${sources.join(" · ")}. Simulated classroom predictor using mapped workflow data only — no live AI model.`,
    },
  };
}

export function simulateAnswer(message: string, agentName: string): SimulatedAnswer {
  return simulateWorkflow(message, agentName, [], {
    role: "Helpful classroom assistant",
    objective: "Answer questions clearly using only approved datasets, safe tools, and verifiable steps.",
    style: "Friendly and clear",
  }).answer;
}
