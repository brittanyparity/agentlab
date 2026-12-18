import { APPROVED_DATASETS, type ApprovedDataset, type DatasetRecord } from "./datasets";
import { scoreText, searchKnowledge, tokenize, type KnowledgePassage } from "./knowledge";

export type PacketField = "question" | "records" | "facts" | "notes" | "draft";
export type ReceiveFrom = "previous" | "question" | "dataset";
export type MatchMode = "keywords" | "all" | "filter";

export type NodeMapping = {
  receiveFrom: ReceiveFrom;
  matchMode: MatchMode;
  searchFields: string[];
  filterText: string;
  passForward: PacketField[];
  resultLimit: number;
};

export type MappedRecord = {
  dataset: string;
  label: string;
  detail: string;
  values: Record<string, string>;
  score: number;
};

export type DraftAnswer = {
  intro: string;
  items: { title: string; detail: string }[];
};

export type WorkflowPacket = {
  question: string;
  keywords: string[];
  role: string;
  objective: string;
  style: string;
  records: MappedRecord[];
  facts: string[];
  notes: string[];
  draft: DraftAnswer | null;
  sources: string[];
};

export type NodeRunOutput = {
  nodeId: number;
  title: string;
  received: string[];
  produced: string[];
  packet: WorkflowPacket;
  note: string;
};

export type WorkflowInstructions = {
  role: string;
  objective: string;
  style: string;
};

export type MappableNode = {
  id: number;
  title: string;
  subtitle: string;
  mapping?: NodeMapping;
};

export const PACKET_FIELDS: { id: PacketField; label: string }[] = [
  { id: "question", label: "User question" },
  { id: "records", label: "Matched records" },
  { id: "facts", label: "Facts and passages" },
  { id: "notes", label: "Step notes" },
  { id: "draft", label: "Draft answer" },
];

const ALL_FIELDS: PacketField[] = ["question", "records", "facts", "notes", "draft"];

export function emptyPacket(question: string, instructions: WorkflowInstructions): WorkflowPacket {
  return {
    question,
    keywords: tokenize(question),
    role: instructions.role,
    objective: instructions.objective,
    style: instructions.style,
    records: [],
    facts: [],
    notes: [],
    draft: null,
    sources: [],
  };
}

function titleOf(node: MappableNode): string {
  return node.title.trim().toLowerCase();
}

export function nodeUsesDataset(node: MappableNode): boolean {
  const title = titleOf(node);
  return title.includes("dataset") || title.includes("visualization") || title.includes("resource") || Boolean(findDatasetForNode(node));
}

export function findDatasetForNode(node: MappableNode): ApprovedDataset | undefined {
  return APPROVED_DATASETS.find((dataset) => node.subtitle.includes(dataset.name) || node.title === dataset.name);
}

export function datasetFieldKeys(dataset: ApprovedDataset): string[] {
  const keys = new Set<string>();
  dataset.samples.forEach((record) => Object.keys(record).forEach((key) => keys.add(key)));
  return [...keys];
}

function isTrigger(node: MappableNode): boolean {
  const title = titleOf(node);
  return title.includes("message") || title.includes("trigger") || title.includes("input");
}

function isInstructions(node: MappableNode): boolean {
  return titleOf(node).includes("instruction") || titleOf(node).includes("role");
}

function isRetriever(node: MappableNode): boolean {
  const title = titleOf(node);
  return nodeUsesDataset(node)
    || title.includes("search")
    || title.includes("knowledge")
    || title.includes("rag")
    || title.includes("document")
    || title.includes("weather")
    || title.includes("location")
    || title.includes("map lookup");
}

function isFilter(node: MappableNode): boolean {
  const title = titleOf(node);
  return title.includes("filter") || title.includes("classif") || title.includes("intent") || title.includes("router") || title.includes("if / else") || title.includes("conditional");
}

function isGenerator(node: MappableNode): boolean {
  const title = titleOf(node);
  return title.includes("generat") || title.includes("ai model") || title.includes("summar") || title.includes("response");
}

function isOutput(node: MappableNode): boolean {
  const title = titleOf(node);
  return title.includes("output") || title.includes("chat") || title.includes("display");
}

export function defaultMappingForNode(node: MappableNode): NodeMapping {
  if (isTrigger(node)) {
    return { receiveFrom: "question", matchMode: "all", searchFields: [], filterText: "", passForward: ["question"], resultLimit: 3 };
  }
  if (isInstructions(node)) {
    return { receiveFrom: "previous", matchMode: "all", searchFields: [], filterText: "", passForward: ["question", "notes"], resultLimit: 3 };
  }
  if (isRetriever(node)) {
    return {
      receiveFrom: nodeUsesDataset(node) ? "dataset" : "previous",
      matchMode: "keywords",
      searchFields: [],
      filterText: "",
      passForward: ["question", "records", "facts", "notes"],
      resultLimit: 3,
    };
  }
  if (isFilter(node)) {
    return { receiveFrom: "previous", matchMode: "keywords", searchFields: [], filterText: "", passForward: ["question", "records", "facts", "notes"], resultLimit: 3 };
  }
  if (isGenerator(node) || isOutput(node)) {
    return { receiveFrom: "previous", matchMode: "all", searchFields: [], filterText: "", passForward: [...ALL_FIELDS], resultLimit: 4 };
  }
  return { receiveFrom: "previous", matchMode: "all", searchFields: [], filterText: "", passForward: ["question", "records", "facts", "notes"], resultLimit: 3 };
}

export function resolveMapping(node: MappableNode): NodeMapping {
  const defaults = defaultMappingForNode(node);
  const mapping = node.mapping;
  if (!mapping) return defaults;
  const passForward = Array.isArray(mapping.passForward)
    ? mapping.passForward.filter((field): field is PacketField => ALL_FIELDS.includes(field))
    : defaults.passForward;
  return {
    receiveFrom: mapping.receiveFrom === "question" || mapping.receiveFrom === "dataset" ? mapping.receiveFrom : mapping.receiveFrom === "previous" ? "previous" : defaults.receiveFrom,
    matchMode: mapping.matchMode === "all" || mapping.matchMode === "filter" || mapping.matchMode === "keywords" ? mapping.matchMode : defaults.matchMode,
    searchFields: Array.isArray(mapping.searchFields) ? mapping.searchFields.filter((field) => typeof field === "string" && field.trim()).slice(0, 12) : defaults.searchFields,
    filterText: typeof mapping.filterText === "string" ? mapping.filterText.slice(0, 80) : "",
    passForward: passForward.length > 0 ? passForward : defaults.passForward,
    resultLimit: Number.isFinite(mapping.resultLimit) ? Math.min(8, Math.max(1, Math.round(mapping.resultLimit))) : defaults.resultLimit,
  };
}

export function sanitizeMapping(raw: unknown): NodeMapping | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  return resolveMapping({ id: 0, title: "", subtitle: "", mapping: raw as NodeMapping });
}

function recordValues(record: DatasetRecord): Record<string, string> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, String(value)]));
}

function recordLabel(values: Record<string, string>): string {
  const preferred = ["organization", "title", "school_name", "persona", "term", "topic", "station_name", "area", "scenario", "business_category", "ticket_id", "month", "station_region"];
  for (const key of preferred) {
    if (values[key]) return values[key];
  }
  return Object.values(values)[0] ?? "Record";
}

function recordDetail(values: Record<string, string>, fields: string[]): string {
  const keys = fields.length > 0 ? fields.filter((field) => values[field]) : Object.keys(values);
  return keys
    .filter((key) => values[key] !== recordLabel(values))
    .slice(0, 4)
    .map((key) => `${key.replace(/_/g, " ")}: ${values[key]}`)
    .join(" · ");
}

function haystackFor(record: DatasetRecord, fields: string[]): string {
  const values = recordValues(record);
  const keys = fields.length > 0 ? fields : Object.keys(values);
  let text = keys.map((key) => `${key} ${values[key] ?? ""}`).join(" ");
  if (/\baqi\b/i.test(text)) text += " air quality index";
  if (/\btemp\b/i.test(text) || /avg_temp/i.test(text)) text += " temperature";
  return text;
}

function applyPassForward(packet: WorkflowPacket, mapping: NodeMapping): WorkflowPacket {
  return {
    ...packet,
    question: packet.question,
    records: mapping.passForward.includes("records") ? packet.records : [],
    facts: mapping.passForward.includes("facts") ? packet.facts : [],
    notes: mapping.passForward.includes("notes") ? packet.notes : [],
    draft: mapping.passForward.includes("draft") ? packet.draft : null,
  };
}

function describePacket(packet: WorkflowPacket): string[] {
  const parts = [`question`];
  if (packet.records.length) parts.push(`${packet.records.length} record${packet.records.length === 1 ? "" : "s"}`);
  if (packet.facts.length) parts.push(`${packet.facts.length} fact${packet.facts.length === 1 ? "" : "s"}`);
  if (packet.notes.length) parts.push(`${packet.notes.length} note${packet.notes.length === 1 ? "" : "s"}`);
  if (packet.draft) parts.push("draft answer");
  return parts;
}

function matchRecords(dataset: ApprovedDataset, packet: WorkflowPacket, mapping: NodeMapping): MappedRecord[] {
  const fields = mapping.searchFields;
  const filter = mapping.filterText.trim().toLowerCase();
  const scored = dataset.samples.map((record) => {
    const values = recordValues(record);
    const text = haystackFor(record, fields);
    const keywordScore = scoreText(text, packet.keywords);
    const filterScore = filter ? (text.toLowerCase().includes(filter) ? 2 : 0) : 1;
    const score = mapping.matchMode === "all" ? 1 : mapping.matchMode === "filter" ? filterScore : keywordScore + (filter ? filterScore - 1 : 0);
    return {
      dataset: dataset.name,
      label: recordLabel(values),
      detail: recordDetail(values, fields),
      values,
      score,
    };
  });

  const minScore = mapping.matchMode === "keywords" && packet.keywords.length >= 3 ? 2 : 1;
  const matched = scored
    .filter((record) => (mapping.matchMode === "all" ? true : record.score >= minScore))
    .sort((a, b) => b.score - a.score)
    .slice(0, mapping.resultLimit);

  if (matched.length > 0 || mapping.matchMode === "filter" || mapping.matchMode === "all") return matched;
  return [];
}

function addUnique(list: string[], values: string[]): string[] {
  const next = [...list];
  values.forEach((value) => {
    if (value && !next.includes(value)) next.push(value);
  });
  return next;
}

function retrieveKnowledge(packet: WorkflowPacket, mapping: NodeMapping, sourceLabel: string): { facts: string[]; sources: string[]; passages: KnowledgePassage[] } {
  const passages = searchKnowledge(packet.question, mapping.resultLimit);
  return {
    passages,
    facts: passages.map((passage) => `${passage.topic}: ${passage.text}`),
    sources: passages.length ? [sourceLabel, ...passages.map((passage) => passage.source)] : [sourceLabel],
  };
}

function numericValuesForField(records: MappedRecord[], field: string): number[] {
  const measureField = /aqi|temp|income|expense|rate|enrollment|ridership|score|percent/i.test(field);
  return records
    .map((record) => {
      const raw = String(record.values[field] ?? "").trim();
      const direct = Number(raw);
      if (raw !== "" && Number.isFinite(direct)) return direct;
      if (!measureField) return NaN;
      const matched = raw.match(/-?\d+(\.\d+)?/);
      return matched ? Number(matched[0]) : NaN;
    })
    .filter((value) => Number.isFinite(value));
}

function numericField(records: MappedRecord[], keywords: string[]): { field: string; values: number[] } | null {
  const fields = [...new Set(records.flatMap((record) => Object.keys(record.values)))];
  const ranked = fields
    .map((field) => ({
      field,
      hits: keywords.filter((keyword) => field.toLowerCase().includes(keyword) || (keyword === "aqi" && field.toLowerCase().includes("aqi")) || (keyword === "temp" && field.toLowerCase().includes("temp"))).length,
      values: numericValuesForField(records, field),
    }))
    .filter((item) => item.values.length > 0)
    .sort((a, b) => b.hits - a.hits || b.values.length - a.values.length);
  const chosen = ranked.find((item) => item.hits > 0) ?? ranked[0];
  if (!chosen) return null;
  return { field: chosen.field, values: chosen.values };
}

function composeDraft(packet: WorkflowPacket): DraftAnswer {
  const style = packet.style.toLowerCase();
  const usedRecords = packet.records.filter((record) => record.score > 0);
  const nearbyRecords = packet.records.filter((record) => record.score === 0);
  const items: { title: string; detail: string }[] = [];
  const seen = new Set<string>();
  const pushItem = (title: string, detail: string) => {
    const key = `${title}::${detail}`;
    if (seen.has(key) || items.length >= 5) return;
    seen.add(key);
    items.push({ title, detail });
  };

  packet.facts.slice(0, 3).forEach((fact, index) => {
    const splitAt = fact.indexOf(": ");
    if (splitAt > 0 && splitAt < 72) pushItem(fact.slice(0, splitAt), fact.slice(splitAt + 2));
    else pushItem(`Key point ${index + 1}`, fact);
  });

  usedRecords.slice(0, 3).forEach((record) => {
    pushItem(record.label, record.detail || `From ${record.dataset}`);
  });

  if (usedRecords.length === 0 && nearbyRecords.length > 0) {
    nearbyRecords.slice(0, 2).forEach((record) => {
      pushItem(
        `Closest record: ${record.label}`,
        `${record.detail || record.dataset}. This was a nearby match, not an exact keyword hit.`,
      );
    });
  }

  packet.notes
    .filter((note) => /calculated|average|tone check|spanish draft|prepared a table|summarized/i.test(note))
    .slice(-2)
    .forEach((note) => pushItem("Workflow result", note));

  if (items.length === 0) {
    items.push({
      title: "What I can use so far",
      detail: "This run did not receive dataset records or retrieved facts. Connect a dataset or knowledge node and pass those results forward to build a more complete answer.",
    });
  }

  const question = packet.question.trim();
  let intro: string;
  if (style.includes("step")) {
    intro = `Let's work through “${question}” step by step, using only the data this workflow mapped forward.`;
  } else if (style.includes("concise")) {
    intro = `Here is a concise simulated answer for “${question}”, based on the mapped workflow data.`;
  } else {
    const role = packet.role.toLowerCase();
    const article = /^[aeiou]/.test(role) ? "an" : "a";
    intro = `You asked “${question}”. As ${article} ${role}, I put together a simulated answer from the information earlier nodes passed along.`;
  }

  if (packet.objective.toLowerCase().includes("without completing graded") || packet.objective.toLowerCase().includes("practice")) {
    items.push({
      title: "Practice check",
      detail: "Try explaining the first idea in your own words. I can help you practice, and I will not complete graded work for you.",
    });
  }

  return { intro, items: items.slice(0, 6) };
}

function runNodeLogic(node: MappableNode, incoming: WorkflowPacket, mapping: NodeMapping): { packet: WorkflowPacket; note: string } {
  const packet: WorkflowPacket = {
    ...incoming,
    records: [...incoming.records],
    facts: [...incoming.facts],
    notes: [...incoming.notes],
    sources: [...incoming.sources],
  };
  const title = titleOf(node);

  if (isTrigger(node)) {
    packet.notes = addUnique(packet.notes, [`Captured the learner question: “${packet.question}”`]);
    return { packet, note: `Captured question and mapped it forward as ${mapping.passForward.join(", ")}.` };
  }

  if (isInstructions(node)) {
    packet.notes = addUnique(packet.notes, [`Role: ${packet.role}`, `Objective: ${packet.objective}`, `Style: ${packet.style}`]);
    return { packet, note: `Loaded role, objective, and ${packet.style.toLowerCase()} style for later nodes.` };
  }

  if (nodeUsesDataset(node)) {
    const dataset = findDatasetForNode(node) ?? APPROVED_DATASETS[0];
    const records = matchRecords(dataset, packet, mapping);
    packet.records = records;
    packet.sources = addUnique(packet.sources, [dataset.name]);
    const matched = records.filter((record) => record.score > 0).length;
    const fieldNote = mapping.searchFields.length ? mapping.searchFields.join(", ") : "all fields";
    return {
      packet,
      note: matched
        ? `Searched ${dataset.name} (${fieldNote}) and mapped ${matched} matching record${matched === 1 ? "" : "s"} forward.`
        : `Searched ${dataset.name} (${fieldNote}). No records matched this question, so later nodes will not receive dataset rows.`,
    };
  }

  if (title.includes("search") || title.includes("knowledge") || title.includes("rag") || title.includes("document")) {
    const retrieved = retrieveKnowledge(packet, mapping, node.title);
    packet.facts = addUnique(packet.facts, retrieved.facts);
    packet.sources = addUnique(packet.sources, retrieved.sources);
    return {
      packet,
      note: retrieved.passages.length
        ? `Retrieved ${retrieved.passages.length} approved passage${retrieved.passages.length === 1 ? "" : "s"} and mapped them into facts.`
        : "No approved passage closely matched this question, so later nodes will rely on other mapped data.",
    };
  }

  if (title.includes("weather")) {
    const retrieved = retrieveKnowledge({ ...packet, question: `${packet.question} weather outdoor temperature` }, mapping, "Preloaded weather notes");
    packet.facts = addUnique(packet.facts, retrieved.facts.length ? retrieved.facts : ["Sample weather check: compare temperature, rain chance, and air quality before outdoor plans."]);
    packet.sources = addUnique(packet.sources, ["Preloaded classroom weather notes"]);
    return { packet, note: "Added preloaded weather facts to the workflow packet." };
  }

  if (title.includes("calculator") || title.includes("date and time") || title.includes("code execution")) {
    const numeric = numericField(packet.records, packet.keywords);
    if (numeric && numeric.values.length > 0) {
      const avg = numeric.values.reduce((sum, value) => sum + value, 0) / numeric.values.length;
      const fact = `Average ${numeric.field.replace(/_/g, " ")} across ${numeric.values.length} mapped records: ${avg.toFixed(1)}.`;
      packet.facts = addUnique(packet.facts, [fact]);
      packet.notes = addUnique(packet.notes, [fact]);
      return { packet, note: fact };
    }
    const numbers = packet.question.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    if (numbers.length >= 2) {
      const fact = `Calculated ${numbers[0]} + ${numbers[1]} = ${numbers[0] + numbers[1]} from numbers in the question.`;
      packet.facts = addUnique(packet.facts, [fact]);
      return { packet, note: fact };
    }
    return { packet, note: "No mapped numbers were available yet, so the calculator passed the current packet forward." };
  }

  if (title.includes("filter") || title.includes("classif") || title.includes("intent")) {
    const before = packet.records.length;
    if (packet.records.length > 0) {
      const filter = mapping.filterText.trim().toLowerCase();
      packet.records = packet.records.filter((record) => {
        const text = `${record.label} ${record.detail} ${Object.values(record.values).join(" ")}`.toLowerCase();
        if (mapping.matchMode === "all") return true;
        if (mapping.matchMode === "filter") return filter ? text.includes(filter) : true;
        return record.score > 0 || packet.keywords.some((keyword) => text.includes(keyword));
      }).slice(0, mapping.resultLimit);
    }
    const category = packet.keywords[0] || "general";
    packet.notes = addUnique(packet.notes, [`Classified this request around “${category}”.`]);
    return { packet, note: before ? `Filtered mapped records from ${before} to ${packet.records.length}.` : `Classified the question around “${category}”.` };
  }

  if (title.includes("sentiment")) {
    const text = `${packet.question} ${packet.facts.join(" ")}`.toLowerCase();
    const positive = ["thank", "love", "great", "helpful", "clear", "good"].filter((word) => text.includes(word));
    const negative = ["hate", "bad", "broken", "angry", "cure every", "worst"].filter((word) => text.includes(word));
    const sentiment = negative.length > positive.length ? "cautionary or negative" : positive.length ? "positive" : "neutral";
    const fact = `Tone check: the mapped text looks ${sentiment}.`;
    packet.facts = addUnique(packet.facts, [fact]);
    return { packet, note: fact };
  }

  if (title.includes("summar")) {
    const bullets = [...packet.facts, ...packet.records.map((record) => `${record.label}: ${record.detail}`)].slice(0, mapping.resultLimit);
    packet.facts = bullets.length ? bullets : packet.facts;
    packet.notes = addUnique(packet.notes, [`Summarized ${bullets.length || 0} mapped points.`]);
    return { packet, note: `Summarized mapped facts and records into ${Math.max(bullets.length, 1)} short points.` };
  }

  if (title.includes("translat")) {
    const flyer = packet.facts.find((fact) => fact.toLowerCase().includes("workshop") || fact.toLowerCase().includes("beginner"));
    const translated = flyer
      ? "Spanish draft: Taller comunitario gratuito. Abierto a principiantes. No se necesita experiencia previa."
      : "Spanish draft prepared from the mapped English text using the classroom phrase bank.";
    packet.facts = addUnique(packet.facts, [translated]);
    packet.sources = addUnique(packet.sources, ["Classroom phrase bank (simulated translation)"]);
    return { packet, note: "Added a simulated Spanish draft from the mapped text." };
  }

  if (title.includes("email")) {
    packet.notes = addUnique(packet.notes, ["Email draft created for classroom review. Nothing was sent."]);
    return { packet, note: "Created a draft only. Sending stays disabled." };
  }

  if (title.includes("calendar") || title.includes("scheduler")) {
    packet.notes = addUnique(packet.notes, ["Proposed a classroom schedule. No external booking was made."]);
    return { packet, note: "Added a proposed schedule note. Booking stays disabled." };
  }

  if (title.includes("visual")) {
    const fact = packet.records.length
      ? `Prepared a table view of ${packet.records.length} mapped records from ${packet.records[0]?.dataset}.`
      : "No mapped records were available to chart yet.";
    packet.facts = addUnique(packet.facts, [fact]);
    return { packet, note: fact };
  }

  if (title.includes("approv") || title.includes("human") || title.includes("review")) {
    packet.notes = addUnique(packet.notes, ["Human-approval checkpoint passed in simulation."]);
    return { packet, note: "Paused for simulated human review, then continued with the mapped packet." };
  }

  if (isGenerator(node) || isOutput(node)) {
    if (isGenerator(node) || packet.facts.length === 0) {
      const retrieved = retrieveKnowledge(packet, mapping, "Approved classroom knowledge");
      packet.facts = addUnique(packet.facts, retrieved.facts);
      packet.sources = addUnique(packet.sources, retrieved.sources);
    }
    packet.draft = composeDraft(packet);
    return {
      packet,
      note: isOutput(node)
        ? "Displayed the simulated answer built from the mapped packet."
        : `Predicted a classroom response from ${describePacket(packet).join(", ")}. No live AI model was used.`,
    };
  }

  packet.notes = addUnique(packet.notes, [`${node.title} passed the current packet to the next node.`]);
  return { packet, note: `${node.title} received the mapped packet and passed it forward.` };
}

export function runMappedWorkflow(
  nodes: MappableNode[],
  question: string,
  instructions: WorkflowInstructions,
): { packet: WorkflowPacket; outputs: NodeRunOutput[] } {
  let packet = emptyPacket(question.trim(), instructions);
  const outputs: NodeRunOutput[] = [];

  nodes.forEach((node) => {
    const mapping = resolveMapping(node);
    const incoming = mapping.receiveFrom === "question"
      ? { ...emptyPacket(question.trim(), instructions), notes: packet.notes, role: packet.role, objective: packet.objective, style: packet.style }
      : packet;
    const received = describePacket(incoming);
    const ran = runNodeLogic(node, incoming, mapping);
    packet = applyPassForward(ran.packet, mapping);
    outputs.push({
      nodeId: node.id,
      title: node.title,
      received,
      produced: describePacket(packet),
      packet,
      note: ran.note,
    });
  });

  if (!packet.draft) packet = { ...packet, draft: composeDraft(packet) };
  return { packet, outputs };
}

export function mappingSummary(node: MappableNode, previousTitle?: string, nextTitle?: string): string {
  const mapping = resolveMapping(node);
  const receive = mapping.receiveFrom === "question"
    ? "the user question"
    : mapping.receiveFrom === "dataset"
      ? `the selected dataset${previousTitle ? ` plus data from ${previousTitle}` : ""}`
      : previousTitle
        ? `the packet from ${previousTitle}`
        : "the starting question";
  const send = nextTitle ? nextTitle : "the testing console";
  return `Receives ${receive}. Passes ${mapping.passForward.join(", ")} to ${send}.`;
}
