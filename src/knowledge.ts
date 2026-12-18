export type KnowledgePassage = {
  id: string;
  topic: string;
  keywords: string[];
  source: string;
  text: string;
};

export const APPROVED_KNOWLEDGE: KnowledgePassage[] = [
  {
    id: "photosynthesis",
    topic: "Photosynthesis",
    keywords: ["photosynthesis", "chlorophyll", "glucose", "plant energy"],
    source: "AgentLab science explainer",
    text: "Photosynthesis is how green plants turn light energy into chemical energy. Chlorophyll in the leaves captures sunlight. The plant uses that energy to combine water and carbon dioxide into glucose, and it releases oxygen as a byproduct.",
  },
  {
    id: "fractions",
    topic: "Adding fractions",
    keywords: ["fraction", "fractions", "denominator", "numerator", "common denominator"],
    source: "AgentLab math practice notes",
    text: "To add fractions with different denominators, first rewrite each fraction with a common denominator. Then add the numerators and keep the shared denominator. Simplify the result if a common factor remains.",
  },
  {
    id: "thesis",
    topic: "Thesis statements",
    keywords: ["thesis", "essay", "thesis statement", "history essay"],
    source: "AgentLab writing lab notes",
    text: "A clear thesis is one specific claim a reader can agree or disagree with. It names the topic, takes a position, and hints at the reasons the essay will use. It should be narrow enough to support in the assigned length.",
  },
  {
    id: "canopy",
    topic: "Urban tree canopy",
    keywords: ["canopy", "tree", "trees", "urban heat", "shade", "cool", "neighborhood", "heat island"],
    source: "AgentLab environment explainer",
    text: "Urban tree canopy cools neighborhoods by shading pavement and releasing water vapor from leaves. Sample city programs often plant street trees, protect mature canopy, and measure afternoon temperature differences between shaded and unshaded blocks.",
  },
  {
    id: "renewables",
    topic: "Solar and wind on a campus",
    keywords: ["solar", "wind", "renewable", "solar panels", "wind turbine"],
    source: "AgentLab energy comparison notes",
    text: "Solar panels work well on sunny roofs and are easier to site at a school. Small wind turbines need steady wind and more clearance. A campus comparison usually looks at roof space, average sun, local wind, maintenance, and how much electricity the school uses.",
  },
  {
    id: "stormwater",
    topic: "Urban stormwater runoff",
    keywords: ["stormwater", "runoff", "water quality", "rain", "pollution", "drain"],
    source: "AgentLab environment explainer",
    text: "Urban stormwater runoff starts when rain hits roofs, roads, and parking lots instead of soaking into soil. The water can pick up oil, litter, fertilizer, and pet waste, then carry those pollutants into streams through storm drains.",
  },
  {
    id: "cold-claim",
    topic: "Checking a health claim",
    keywords: ["lemon", "cold", "cure", "overnight", "health claim"],
    source: "AgentLab media literacy notes",
    text: "A claim that one drink cures every cold overnight is an absolute health statement. Check the original source, look for trusted medical guidance, and notice whether the post offers evidence or only a personal story. Colds are caused by viruses and usually improve with rest, not a single home remedy.",
  },
  {
    id: "headline-tone",
    topic: "Emotional headlines",
    keywords: ["headline", "emotional", "framing", "viral", "tone", "clickbait"],
    source: "AgentLab media literacy notes",
    text: "Emotional headlines often use urgent words, all-or-nothing claims, or fear and outrage to get clicks. A useful check is to separate the feeling of the headline from the facts in the article, then look for a second source that reports the same event more calmly.",
  },
  {
    id: "chart-source",
    topic: "Verifying a chart",
    keywords: ["chart", "graph", "reliable source", "verify chart", "data visualization"],
    source: "AgentLab media literacy notes",
    text: "A reliable chart names its source, date, units, and sample. Watch for missing axes, cropped scales, or a screenshot with no original publisher. If you cannot find the original dataset or agency page, treat the chart as unverified.",
  },
  {
    id: "workshop-flyer",
    topic: "Community workshop flyer",
    keywords: ["flyer", "workshop", "community workshop", "beginner", "translate", "spanish"],
    source: "AgentLab sample community flyer",
    text: "Free community workshop. Open to beginners. Bring curiosity. No prior experience needed. Meet at the community center. Ask a coordinator about accessibility and language support.",
  },
  {
    id: "plain-language",
    topic: "Plain language rewriting",
    keywords: ["plain language", "easier reading", "simplify", "rewrite", "policy"],
    source: "AgentLab accessibility notes",
    text: "Plain language uses short sentences, everyday words, and clear headings. Keep required details such as dates, eligibility, and next steps. Replace jargon with a short explanation the first time it appears.",
  },
  {
    id: "handbook-dates",
    topic: "Handbook dates and requirements",
    keywords: ["handbook", "deadline", "deadlines", "requirements", "dates"],
    source: "AgentLab sample student handbook",
    text: "Sample handbook notes: club applications are due September 18. Media-center laptop loans require a student ID. After-school tutoring meets Tuesday and Thursday at 3:30 p.m. Permission slips are due two days before a field trip.",
  },
  {
    id: "design-coding",
    topic: "Design and coding careers",
    keywords: ["graphic design", "coding", "design", "ux", "developer", "interface"],
    source: "AgentLab career explorer notes",
    text: "Careers that combine graphic design and coding include UX/UI design, front-end development, accessibility design, and interactive media. Students often build a portfolio with a few small projects rather than choosing one job title immediately.",
  },
  {
    id: "healthcare-paths",
    topic: "Entry-level healthcare training",
    keywords: ["healthcare", "nursing", "medical assisting", "two years", "entry-level"],
    source: "AgentLab career explorer notes",
    text: "Some healthcare pathways take about two years or less, such as medical assisting, pharmacy technician training, or certain community-college health programs. Requirements vary by state, so students should compare program length, clinical hours, and certification steps.",
  },
  {
    id: "conservation",
    topic: "Environmental conservation careers",
    keywords: ["conservation", "environment", "outdoor", "ecology", "sustainability"],
    source: "AgentLab career explorer notes",
    text: "Conservation pathways include park stewardship, environmental education, water-quality sampling, and habitat restoration. Some roles start with a certificate or associate program plus field experience; others continue to a bachelor's degree.",
  },
  {
    id: "air-quality",
    topic: "Reading air quality data",
    keywords: ["air quality", "aqi", "ozone", "pm2.5", "pollutant"],
    source: "AgentLab environment explainer",
    text: "The air quality index, or AQI, summarizes how clean or polluted the air is. Lower numbers are cleaner. Sample classroom records often compare AQI with temperature, weather, and the main pollutant so students can describe a pattern without claiming a single cause.",
  },
  {
    id: "seasonal-temp",
    topic: "Seasonal temperature change",
    keywords: ["temperature", "seasonal", "summer", "winter", "average"],
    source: "AgentLab environment explainer",
    text: "Seasonal temperature change is the difference between warmer and cooler periods in the same place. A classroom comparison should use the same station or region, note the months, and treat a few sample rows as illustrations rather than a full climate record.",
  },
  {
    id: "outdoor-safety",
    topic: "Outdoor activity weather check",
    keywords: ["outdoor", "park", "cleanup", "weather", "heat", "rain", "safe"],
    source: "AgentLab weather planning notes",
    text: "Before an outdoor cleanup, check temperature, rain chance, air quality, and whether heat or storm advisories are in effect. If sample conditions look hot, humid, or stormy, suggest water, shade, and a backup indoor plan.",
  },
  {
    id: "vocabulary-memory",
    topic: "Remembering vocabulary",
    keywords: ["vocabulary", "quiz", "remember", "memorize", "flashcard"],
    source: "AgentLab study skills notes",
    text: "To remember vocabulary, practice retrieving each word without looking, then review the missed words again later. Short quizzes and flashcards work better than rereading the list once.",
  },
  {
    id: "budget-basics",
    topic: "Simple student budgets",
    keywords: ["budget", "income", "expense", "savings", "save"],
    source: "AgentLab financial literacy notes",
    text: "A simple budget lists money coming in, money going out, and a savings goal. Remaining money is income minus expenses. Students can compare that remainder with the savings goal and note any constraint, such as a changing work schedule.",
  },
  {
    id: "food-access",
    topic: "Food access planning",
    keywords: ["food", "grocery", "pantry", "meal", "hunger", "food access"],
    source: "AgentLab community resource notes",
    text: "Food access depends on nearby grocery stores, transit, cost, and community programs such as pantries, kitchens, and mobile markets. Classroom records are fictional or illustrative, so students should treat them as planning examples.",
  },
  {
    id: "transit-access",
    topic: "Accessible transit",
    keywords: ["transit", "bus", "subway", "station", "accessibility", "elevator", "route"],
    source: "AgentLab mobility notes",
    text: "An accessible transit choice looks at step-free entrances, elevator or ramp access, service frequency, and the routes that stop there. A station with stairs only at one entrance may still be usable if another entrance has a ramp or elevator.",
  },
];

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "to", "of", "in", "on", "for", "with", "how", "what", "when",
  "where", "why", "who", "is", "are", "do", "does", "can", "you", "me", "my", "i", "this",
  "that", "from", "about", "into", "please", "help",
]);

export function tokenize(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+\s-]/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
  const lower = text.toLowerCase();
  if (lower.includes("air quality") || lower.includes("aqi")) tokens.push("aqi");
  if (lower.includes("temperature") || lower.includes("temp")) tokens.push("temp");
  return [...new Set(tokens)];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function hasTerm(text: string, term: string): boolean {
  const haystack = text.toLowerCase();
  const needle = term.toLowerCase().trim();
  if (!needle) return false;
  if (needle.includes(" ")) return haystack.includes(needle);
  return new RegExp(`\\b${escapeRegExp(needle)}\\b`, "i").test(haystack);
}

export function scoreText(text: string, keywords: string[]): number {
  if (keywords.length === 0) return 0;
  return keywords.reduce((score, keyword) => (hasTerm(text, keyword) ? score + 1 : score), 0);
}

export function searchKnowledge(question: string, limit = 3): KnowledgePassage[] {
  return APPROVED_KNOWLEDGE
    .map((passage) => {
      const keywordHits = passage.keywords.filter((keyword) => hasTerm(question, keyword));
      const genericTopic = new Set(["careers", "career", "check", "planning", "simple", "activity", "student", "community", "reading", "data", "change", "using", "adding", "entry", "level"]);
      const topicHits = tokenize(passage.topic).filter((token) => token.length > 3 && !genericTopic.has(token) && hasTerm(question, token));
      return { passage, keywordHits: keywordHits.length, topicHits: topicHits.length, score: keywordHits.length * 3 + topicHits.length };
    })
    .filter((item) => item.topicHits > 0 || item.keywordHits >= 2 || (item.keywordHits === 1 && item.passage.keywords.some((keyword) => keyword.length > 6 && hasTerm(question, keyword))))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.passage);
}
