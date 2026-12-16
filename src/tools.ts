export type ToolSpec = {
  name: string;
  shortDescription: string;
  description: string;
  studentUse: string;
  inputs: string;
  output: string;
  guardrail?: string;
  icon: string;
  groupCode: string;
  groupLabel: string;
  usesDataset?: boolean;
  sampleOutput: Record<string, unknown>;
};

export type ToolGroup = {
  code: string;
  label: string;
  tools: ToolSpec[];
};

const rawGroups: {
  code: string;
  label: string;
  tools: Omit<ToolSpec, "groupCode" | "groupLabel">[];
}[] = [
  {
    code: "A",
    label: "Information and research",
    tools: [
      {
        name: "Web Search",
        shortDescription: "Search approved websites or simulated results",
        description: "Searches an approved collection of websites or simulated search results.",
        studentUse: "Research an environmental issue, compare community resources, find answers to questions.",
        inputs: "search query, result limit",
        output: "titles, snippets, URLs",
        guardrail: "Approved websites or simulated results only.",
        icon: "⌕",
        sampleOutput: {
          query: "community urban cooling programs",
          limit: 2,
          results: [
            { title: "City Shade & Tree Canopy Guide", snippet: "Neighborhood planting grants and cooling center maps.", url: "https://approved.agentlab.edu/shade-guide" },
            { title: "EPA Heat Island Overview", snippet: "How vegetation and reflective roofs reduce summer temperatures.", url: "https://approved.agentlab.edu/heat-island" },
          ],
        },
      },
      {
        name: "Knowledge Base Search (RAG)",
        shortDescription: "Retrieve passages from docs, FAQs, and datasets",
        description: "Retrieves relevant information from documents, FAQs, PDFs, and assigned datasets.",
        studentUse: "Build a school policy assistant or community resource agent.",
        inputs: "question, knowledge source",
        output: "relevant passages and source references",
        icon: "◇",
        sampleOutput: {
          question: "How do students borrow a laptop?",
          source: "School Tech Handbook (PDF)",
          passages: [
            { text: "Students may check out a loaner laptop at the media center with a student ID.", reference: "Section 3.2, p. 11" },
          ],
        },
      },
      {
        name: "Dataset Query",
        shortDescription: "Search and filter structured dataset records",
        description: "Searches, filters, and retrieves records from structured datasets.",
        studentUse: "Find schools with specific programs or identify neighborhoods with particular characteristics.",
        inputs: "dataset, filters, fields",
        output: "matching records",
        icon: "▤",
        usesDataset: true,
        sampleOutput: {
          dataset: "School and Education Dataset",
          filters: { program: "Robotics" },
          records: [
            { school: "Harborview STEM High School", enrollment: 1180, graduation_rate_pct: 94.2 },
          ],
        },
      },
      {
        name: "Document Reader",
        shortDescription: "Extract text and facts from sample files",
        description: "Reads and extracts information from preloaded documents and sample files.",
        studentUse: "Review a grant application, summarize a school handbook, or extract project requirements.",
        inputs: "document, extraction instructions",
        output: "extracted text and key facts",
        icon: "◫",
        sampleOutput: {
          document: "youth-garden-grant-sample.pdf",
          key_facts: [
            "Maximum award: $2,500",
            "Eligibility: Student-led school or neighborhood teams",
            "Deadline: April 15",
          ],
        },
      },
      {
        name: "Location and Map Lookup",
        shortDescription: "Find nearby curated places and distances",
        description: "Retrieves locations, addresses, coordinates, and distances from a curated location dataset.",
        studentUse: "Find nearby community resources, libraries, parks, and public services.",
        inputs: "location, search radius, category",
        output: "matching places and distances",
        icon: "⌖",
        sampleOutput: {
          location: "Eastside Community Center",
          radius_miles: 2,
          category: "Public library",
          places: [
            { name: "Eastside Branch Library", address: "410 Oak Ave", distance_miles: 0.6 },
            { name: "Harbor Learning Commons", address: "88 Canal St", distance_miles: 1.4 },
          ],
        },
      },
    ],
  },
  {
    code: "B",
    label: "Data processing and analysis",
    tools: [
      {
        name: "Calculator",
        shortDescription: "Arithmetic, percentages, averages, and units",
        description: "Performs arithmetic, percentages, averages, ratios, and unit conversions.",
        studentUse: "Budget planning, resource allocation, cost comparisons.",
        inputs: "mathematical expression",
        output: "calculated result and explanation",
        icon: "＋",
        sampleOutput: {
          expression: "(1800 - 1260) / 1800 * 100",
          result: 30,
          explanation: "Remaining budget of $540 is 30% of the $1,800 monthly income.",
        },
      },
      {
        name: "Data Visualization",
        shortDescription: "Turn structured data into charts and tables",
        description: "Converts structured data into charts, graphs, and tables.",
        studentUse: "Visualize population changes, school enrollment, or environmental trends.",
        inputs: "dataset, chart type, variables",
        output: "chart or table",
        icon: "▥",
        usesDataset: true,
        sampleOutput: {
          chart_type: "bar",
          variables: { x: "neighborhood", y: "median_aqi" },
          rows_plotted: 3,
          caption: "Illustrative monthly median air quality index by neighborhood.",
        },
      },
      {
        name: "Text Classifier",
        shortDescription: "Sort text into predefined label categories",
        description: "Categorizes text according to predefined labels.",
        studentUse: "Sort community complaints into transportation, sanitation, safety, or housing categories.",
        inputs: "text, classification labels",
        output: "category and confidence",
        icon: "⑂",
        sampleOutput: {
          text: "The crosswalk signal near 5th Ave stays red for pedestrians.",
          category: "transportation",
          confidence: 0.93,
        },
      },
      {
        name: "Sentiment Analyzer",
        shortDescription: "Detect positive, negative, or neutral tone",
        description: "Identifies positive, negative, and neutral sentiment in text.",
        studentUse: "Analyze fictional customer reviews or community feedback.",
        inputs: "text",
        output: "sentiment, supporting phrases, confidence",
        icon: "◑",
        sampleOutput: {
          sentiment: "positive",
          supporting_phrases: ["clear instructions", "quick support reply"],
          confidence: 0.91,
        },
      },
    ],
  },
  {
    code: "C",
    label: "Communication and productivity",
    tools: [
      {
        name: "Email Composer",
        shortDescription: "Create email drafts without sending",
        description: "Creates email drafts based on instructions and retrieved information.",
        studentUse: "Draft an email to a community organization or respond to a fictional customer inquiry.",
        inputs: "recipient, purpose, tone, context",
        output: "email draft",
        guardrail: "No sending.",
        icon: "✎",
        sampleOutput: {
          status: "draft_only",
          to: "programs@eastsidefoodshare.example",
          subject: "Weekend Volunteer Hours Inquiry",
          body: "Hello, our student group would like to confirm Saturday volunteer hours for next month.",
        },
      },
      {
        name: "Calendar Scheduler",
        shortDescription: "Propose schedules and reminders safely",
        description: "Creates proposed appointments, reminders, and event schedules.",
        studentUse: "Schedule a tutoring session, plan a community event, or organize project milestones.",
        inputs: "date, time, duration, event",
        output: "proposed schedule",
        guardrail: "No external booking.",
        icon: "▦",
        sampleOutput: {
          status: "proposed_only",
          event: "Math Tutoring Session",
          date: "2026-12-21",
          time: "15:30",
          duration_minutes: 45,
        },
      },
      {
        name: "Language Translator",
        shortDescription: "Translate messages into selected languages",
        description: "Translates messages and documents into selected languages.",
        studentUse: "Make community resources accessible to multilingual audiences.",
        inputs: "text, source language, target language",
        output: "translated text",
        icon: "⇄",
        sampleOutput: {
          source_language: "English",
          target_language: "Spanish",
          translated_text: "Las clases gratuitas de tecnología son los martes a las 4:00 p. m.",
        },
      },
    ],
  },
  {
    code: "D",
    label: "External information and environmental",
    tools: [
      {
        name: "Weather Lookup",
        shortDescription: "Check preloaded or simulated weather data",
        description: "Retrieves weather information from a preloaded weather dataset or simulated API.",
        studentUse: "Help plan outdoor events, evaluate weather risks, or compare climate patterns.",
        inputs: "location, date",
        output: "temperature, precipitation, conditions",
        icon: "☼",
        sampleOutput: {
          location: "Harbor District",
          date: "2026-12-19",
          temperature_f: 52,
          precipitation_pct: 15,
          conditions: "Partly cloudy",
        },
      },
      {
        name: "Date and Time Utility",
        shortDescription: "Calculate dates, differences, and time zones",
        description: "Retrieves dates, calculates time differences, and converts time zones.",
        studentUse: "Coordinate events, calculate deadlines, and manage schedules.",
        inputs: "date/time, operation, timezone",
        output: "calculated date or time",
        icon: "◷",
        sampleOutput: {
          operation: "days_until",
          target_date: "2027-01-15",
          timezone: "America/New_York",
          result: "30 days remaining",
        },
      },
    ],
  },
  {
    code: "E",
    label: "Automation and development",
    tools: [
      {
        name: "Conditional Logic / Router",
        shortDescription: "Route requests using rules and conditions",
        description: "Routes information based on rules, conditions, and agent decisions.",
        studentUse: "If a student needs tutoring, route them to a tutoring resource; otherwise, recommend enrichment activities.",
        inputs: "condition, rules, possible routes",
        output: "selected route",
        icon: "⌥",
        sampleOutput: {
          condition: "intent == 'tutoring_help'",
          selected_route: "tutoring_resources",
          available_routes: ["tutoring_resources", "enrichment_activities"],
        },
      },
      {
        name: "Safe Code Execution",
        shortDescription: "Run sandboxed snippets on sample data",
        description: "Runs predefined, sandboxed code snippets for simple data transformations and calculations.",
        studentUse: "Calculate averages, clean sample datasets, or automate repetitive data tasks.",
        inputs: "restricted code and sample data",
        output: "execution result",
        guardrail: "No network or filesystem access.",
        icon: "⟨⟩",
        sampleOutput: {
          sandbox: "isolated",
          result: { mean_score: 4.5, count: 6 },
          network_access: false,
          filesystem_access: false,
        },
      },
    ],
  },
  {
    code: "",
    label: "More tools",
    tools: [
      {
        name: "Text Summarizer",
        shortDescription: "Turns long text into key points",
        description: "Condenses longer passages or retrieved notes into concise bullet points.",
        studentUse: "Summarize articles, policy sections, or survey responses.",
        inputs: "text, length",
        output: "key points summary",
        icon: "≋",
        sampleOutput: {
          bullet_count: 3,
          summary: ["Two free evening classes are open.", "No prior coding experience is required.", "Registration is handled at the front desk."],
        },
      },
    ],
  },
];

export const TOOL_GROUPS: ToolGroup[] = rawGroups.map((group) => ({
  code: group.code,
  label: group.label,
  tools: group.tools.map((tool) => ({
    ...tool,
    groupCode: group.code,
    groupLabel: group.label,
  })),
}));

export const AGENT_TOOLS: ToolSpec[] = TOOL_GROUPS.flatMap((group) => group.tools);

export function findToolSpec(title: string): ToolSpec | undefined {
  const normalized = title.trim().toLowerCase();
  const withoutCopy = normalized.replace(/\s+copy(\s+\d+)?$/, "");
  return AGENT_TOOLS.find((tool) => {
    const name = tool.name.toLowerCase();
    return name === normalized || name === withoutCopy;
  });
}
