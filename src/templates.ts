import { defaultEdgesForNodes, type FlowNode } from "./share";
import type { SavedWorkspace, WorkspaceInstructions } from "./workspace";
import { generateWorkspaceId, nextUniqueName } from "./workspace";

type TemplateNodeTuple = [title: string, subtitle: string, icon: string, color: string];

export type StarterTemplate = {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  instructions: WorkspaceInstructions;
  defaultPrompt: string;
  examplePrompts: [label: string, prompt: string][];
  steps: TemplateNodeTuple[];
};

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "research-assistant",
    name: "Research Assistant",
    description: "Search approved sources and turn findings into a cited summary.",
    category: "Research",
    color: "violet",
    instructions: {
      role: "Classroom research assistant",
      objective: "Gather facts from approved sources, extract key evidence, and summarize findings with clear citations.",
      style: "Friendly and clear",
    },
    defaultPrompt: "How do urban tree canopy programs help cool neighborhoods?",
    examplePrompts: [
      ["Urban heat", "How do urban tree canopy programs help cool neighborhoods?"],
      ["Renewable energy", "Compare solar and wind options for a school campus."],
      ["Water quality", "What are the main causes of urban stormwater runoff?"],
    ],
    steps: [
      ["User Message", "Capture the research question", "↗", "violet"],
      ["Research Instructions", "Use approved sources and cite evidence", "≡", "blue"],
      ["Web Search", "Search approved websites or simulated results", "⌕", "cyan"],
      ["Knowledge Base Search (RAG)", "Retrieve passages from docs, FAQs, and datasets", "◇", "cyan"],
      ["Document Reader", "Extract text and facts from sample files", "◫", "cyan"],
      ["Chat Output", "Show cited summary and sources", "□", "green"],
    ],
  },
  {
    id: "homework-study-assistant",
    name: "Homework Study Assistant",
    description: "Explain concepts and create low-stakes practice questions.",
    category: "Education",
    color: "cyan",
    instructions: {
      role: "Supportive study tutor",
      objective: "Explain concepts step by step without completing graded work, and check understanding with a practice question.",
      style: "Step-by-step",
    },
    defaultPrompt: "Can you explain how photosynthesis converts light into energy?",
    examplePrompts: [
      ["Photosynthesis", "Can you explain how photosynthesis converts light into energy?"],
      ["Fractions", "Help me review how to add fractions with different denominators."],
      ["Essay thesis", "What makes a clear thesis statement for a history essay?"],
    ],
    steps: [
      ["User Message", "Capture the concept or question", "↗", "violet"],
      ["Tutor Instructions", "Explain without completing graded work", "≡", "blue"],
      ["Text Classifier", "Identify subject and difficulty level", "⑂", "cyan"],
      ["Dataset Query", "Study Skills Library", "▤", "amber"],
      ["Generate Response", "Build explanation and practice check", "✦", "green"],
      ["Chat Output", "Show lesson and practice prompt", "□", "green"],
    ],
  },
  {
    id: "career-exploration-agent",
    name: "Career Exploration Agent",
    description: "Match interests to career paths using an approved dataset.",
    category: "Careers",
    color: "green",
    instructions: {
      role: "Exploratory career guide",
      objective: "Help students compare multiple career pathways, training options, and skills without narrowing choices too early.",
      style: "Friendly and clear",
    },
    defaultPrompt: "I enjoy graphic design and coding. What careers combine both?",
    examplePrompts: [
      ["Design & tech", "I enjoy graphic design and coding. What careers combine both?"],
      ["Healthcare", "What entry-level healthcare careers require two years of training or less?"],
      ["Outdoor work", "Show me careers focused on environmental conservation."],
    ],
    steps: [
      ["User Message", "Collect interests and favorite subjects", "↗", "violet"],
      ["Career Coach Instructions", "Offer exploratory, non-prescriptive guidance", "≡", "blue"],
      ["Text Classifier", "Group interests and strengths", "⑂", "cyan"],
      ["Dataset Query", "Future Careers Explorer", "▤", "amber"],
      ["Conditional Logic / Router", "Route to college or training pathways", "⌥", "cyan"],
      ["Human Approval", "Review recommendations for fairness", "✓", "green"],
      ["Chat Output", "Display several possible pathways", "□", "green"],
    ],
  },
  {
    id: "environmental-data-assistant",
    name: "Environmental Data Assistant",
    description: "Compare climate and air quality records and explain patterns.",
    category: "Science",
    color: "cyan",
    instructions: {
      role: "Environmental data analyst",
      objective: "Compare environmental indicators accurately, calculate summaries, and explain patterns without overstating causes.",
      style: "Concise",
    },
    defaultPrompt: "Compare summer air quality index across the neighborhoods in the dataset.",
    examplePrompts: [
      ["Air quality", "Compare summer air quality index across the neighborhoods in the dataset."],
      ["Temperature", "What is the average seasonal temperature change in the sample data?"],
      ["Outdoor plan", "Check whether weather conditions look safe for Saturday park cleanup."],
    ],
    steps: [
      ["User Message", "Choose an environmental measure", "↗", "violet"],
      ["Analyst Instructions", "Explain trends without overstating results", "≡", "blue"],
      ["Dataset Query", "Environment and Climate Dataset", "▤", "amber"],
      ["Calculator", "Arithmetic, percentages, averages, and units", "＋", "cyan"],
      ["Data Visualization", "Environment and Climate Dataset", "▥", "cyan"],
      ["Weather Lookup", "Check preloaded or simulated weather data", "☼", "cyan"],
      ["Chat Output", "Display comparison and limitations", "□", "green"],
    ],
  },
  {
    id: "misinformation-awareness",
    name: "Misinformation Awareness",
    description: "Flag claims that need checking and communicate uncertainty.",
    category: "AI literacy",
    color: "orange",
    instructions: {
      role: "Media literacy coach",
      objective: "Separate checkable claims from opinions, note persuasive framing, and communicate uncertainty clearly.",
      style: "Friendly and clear",
    },
    defaultPrompt: "A post claims drinking lemon water cures every cold overnight. How should I check it?",
    examplePrompts: [
      ["Health claim", "A post claims drinking lemon water cures every cold overnight. How should I check it?"],
      ["Headline tone", "Check whether this viral headline uses emotional framing."],
      ["Source check", "What clues help verify whether a chart comes from a reliable source?"],
    ],
    steps: [
      ["User Message", "Capture a claim to examine", "↗", "violet"],
      ["Literacy Instructions", "Communicate uncertainty clearly", "≡", "blue"],
      ["Text Classifier", "Identify checkable vs. opinion statements", "⑂", "cyan"],
      ["Web Search", "Search approved websites or simulated results", "⌕", "cyan"],
      ["Dataset Query", "Responsible AI Glossary", "▤", "amber"],
      ["Sentiment Analyzer", "Detect positive, negative, or neutral tone", "◑", "cyan"],
      ["Chat Output", "Show evidence and what needs verification", "□", "green"],
    ],
  },
  {
    id: "accessibility-assistant",
    name: "Accessibility Assistant",
    description: "Transform approved text into clear, structured, multilingual formats.",
    category: "Accessibility",
    color: "violet",
    instructions: {
      role: "Plain-language accessibility helper",
      objective: "Simplify complex notices into clear headings and bullet points while preserving essential details and offering translations.",
      style: "Concise",
    },
    defaultPrompt: "Turn this community workshop flyer into simple bullet points and translate it to Spanish.",
    examplePrompts: [
      ["Simplify flyer", "Turn this community workshop flyer into simple bullet points and translate it to Spanish."],
      ["Plain language", "Rewrite a school policy paragraph at an easier reading level."],
      ["Key deadlines", "Pull out the main dates and requirements from a sample handbook."],
    ],
    steps: [
      ["User Message", "Receive approved text to adapt", "↗", "violet"],
      ["Accessibility Instructions", "Preserve meaning and key details", "≡", "blue"],
      ["Document Reader", "Extract text and facts from sample files", "◫", "cyan"],
      ["Text Summarizer", "Turns long text into key points", "≋", "cyan"],
      ["Language Translator", "Translate messages into selected languages", "⇄", "cyan"],
      ["Chat Output", "Display structured, accessible output", "□", "green"],
    ],
  },
];

export const TEMPLATE_CATEGORIES = ["All templates", ...Array.from(new Set(STARTER_TEMPLATES.map((t) => t.category)))];

export function findTemplate(templateId?: string): StarterTemplate | undefined {
  if (!templateId) return undefined;
  return STARTER_TEMPLATES.find((t) => t.id === templateId);
}

export function buildTemplateNodes(steps: TemplateNodeTuple[]): Omit<FlowNode, "status">[] {
  return steps.map(([title, subtitle, icon, color], index) => ({
    id: index + 1,
    title,
    subtitle,
    icon,
    color,
    x: 42 + index * 218,
    y: 210,
  }));
}

export function createWorkspaceFromTemplate(template: StarterTemplate, existing: SavedWorkspace[]): SavedWorkspace {
  const now = new Date().toISOString();
  const nodes = buildTemplateNodes(template.steps);
  return {
    id: generateWorkspaceId(),
    name: nextUniqueName(template.name, existing),
    description: template.description,
    category: template.category,
    color: template.color,
    templateId: template.id,
    nodes,
    edges: defaultEdgesForNodes(nodes),
    instructions: { ...template.instructions },
    createdAt: now,
    updatedAt: now,
    runs: 0,
  };
}
