import type { FlowNode } from "./share";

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
};

export function stepNote(node: FlowNode, message: string) {
  const title = node.title.toLowerCase();
  const prompt = message.trim().slice(0, 80);
  if (title.includes("message") || title.includes("trigger") || title.includes("input") || title.includes("question")) {
    return `Input received: “${prompt}”`;
  }
  if (title.includes("instruction") || title.includes("role")) return "Role, objective, and safety rules loaded";
  if (title.includes("web search")) return "Approved websites and simulated results searched";
  if (title.includes("knowledge base") || title.includes("rag")) return "Relevant passages and source references retrieved";
  if (title.includes("document reader")) return "Key facts extracted from preloaded sample document";
  if (title.includes("location") || title.includes("map lookup")) return "Nearby curated places and distances retrieved";
  if (title.includes("calculator")) return "Expression evaluated with step-by-step explanation";
  if (title.includes("visualization")) return "Structured records formatted into a chart or table";
  if (title.includes("sentiment")) return "Sentiment, supporting phrases, and confidence scored";
  if (title.includes("email composer")) return "Email draft created (draft only — not sent)";
  if (title.includes("calendar scheduler")) return "Proposed schedule created (no external booking)";
  if (title.includes("translator")) return "Text translated into the selected language";
  if (title.includes("weather")) return "Preloaded or simulated weather data retrieved";
  if (title.includes("date and time")) return "Date, time difference, or time zone calculated";
  if (title.includes("router") || title.includes("conditional")) return "Request routed using configured condition and rules";
  if (title.includes("code execution")) return "Sandboxed snippet ran (no network or filesystem access)";
  if (title.includes("classif") || title.includes("intent") || title.includes("analy")) return "Request sorted into a matching category";
  if (title.includes("dataset") || title.includes("resource") || title.includes("library") || title.includes("search")) return "Approved records retrieved";
  if (title.includes("filter") || title.includes("match")) return "Unrelated records removed";
  if (title.includes("generat") || title.includes("summar") || title.includes("response") || title.includes("explain")) return "Friendly answer drafted from remaining records";
  if (title.includes("output") || title.includes("chat") || title.includes("display")) return "Response displayed in the testing console";
  if (title.includes("approv") || title.includes("review") || title.includes("human")) return "Human-approval checkpoint passed (simulated)";
  return "Step completed";
}

export function simulateAnswer(message: string, agentName: string): SimulatedAnswer {
  const prompt = message.toLowerCase();
  const kicker = `${agentName.toUpperCase()} · SIMULATED`;
  const footnote = "Source: Approved educational dataset · Simulated results for classroom testing only.";

  if (prompt.includes("food") || prompt.includes("meal") || prompt.includes("hunger")) {
    return {
      kicker,
      intro: "I found two food assistance options in the approved directory:",
      items: [
        { title: "Harbor Community Kitchen", detail: "Weekday evening meals, Harbor District. Walk-ins welcome." },
        { title: "Eastside Food Share", detail: "Grocery boxes on Saturdays, 10 AM–1 PM. Fictional example only." },
      ],
      footnote,
    };
  }

  if (prompt.includes("air quality") || prompt.includes("temperature") || prompt.includes("climate") || prompt.includes("weather") || prompt.includes("heat") || prompt.includes("canopy")) {
    return {
      kicker,
      intro: "Here is a simulated summary from the approved environmental sample records:",
      items: [
        { title: "Neighborhood comparison", detail: "Areas with higher tree canopy show lower peak summer temperatures and slightly cleaner median AQI in the sample data." },
        { title: "Data check", detail: "Illustrative educational records only — compare against additional dates before drawing broad conclusions." },
      ],
      footnote,
    };
  }

  if (prompt.includes("photosynthesis") || prompt.includes("fraction") || prompt.includes("thesis") || prompt.includes("study") || prompt.includes("explain")) {
    return {
      kicker,
      intro: "Here is a step-by-step explanation tailored for practice (without completing graded work):",
      items: [
        { title: "Core idea", detail: "Break the concept into smaller parts first, check the key rule or definition, and connect it to one familiar example." },
        { title: "Try this check", detail: "In one sentence, explain the first step in your own words before moving to the next." },
      ],
      footnote,
    };
  }

  if (prompt.includes("claim") || prompt.includes("headline") || prompt.includes("verify") || prompt.includes("source") || prompt.includes("cure")) {
    return {
      kicker,
      intro: "This claim needs extra verification before sharing:",
      items: [
        { title: "Checkable statement", detail: "Strong words like “every” or “overnight” signal an absolute claim that should be checked against trusted evidence." },
        { title: "Recommended next step", detail: "Look for the original study or official agency guidance and note what remains uncertain." },
      ],
      footnote,
    };
  }

  if (prompt.includes("translate") || prompt.includes("spanish") || prompt.includes("simplify") || prompt.includes("plain language") || prompt.includes("flyer")) {
    return {
      kicker,
      intro: "Here is a simplified, accessible draft (simulated):",
      items: [
        { title: "Plain-language summary", detail: "Free community workshop · Open to beginners · Bring curiosity, no prior experience needed." },
        { title: "Spanish draft", detail: "Taller comunitario gratuito · Abierto a principiantes · No se necesita experiencia previa." },
      ],
      footnote,
    };
  }

  if (prompt.includes("design") || prompt.includes("healthcare") || prompt.includes("conservation") || prompt.includes("career") || prompt.includes("workshop") || prompt.includes("job")) {
    return {
      kicker,
      intro: "I found two career exploration programs that match this request:",
      items: [
        { title: "Future Ready Workshops", detail: "Interest surveys and pathway overviews, Wednesdays after school." },
        { title: "Harbor Career Lab", detail: "Hands-on sessions comparing education options. Fictional example only." },
      ],
      footnote,
    };
  }

  if (prompt.includes("tech") || prompt.includes("coding") || prompt.includes("computer") || prompt.includes("class")) {
    return {
      kicker,
      intro: "I found two free technology programs in the approved directory:",
      items: [
        { title: "Byte Back Community Lab", detail: "Beginner computer and internet skills, Tuesdays at 4 PM." },
        { title: "Northside Tech Connect", detail: "Free coding workshops for ages 13–18, Saturdays." },
      ],
      footnote,
    };
  }

  return {
    kicker,
    intro: `Here is a simulated result for “${message.trim()}”. This agent used only the nodes in the shared workspace.`,
    items: [
      { title: "Matched records", detail: "The workflow returned approved, classroom-safe information." },
      { title: "Next check", detail: "Confirm whether the answer is specific, sourced, and within the agent’s permissions." },
    ],
    footnote,
  };
}
