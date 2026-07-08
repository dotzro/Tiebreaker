import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize GoogleGenAI client lazy-loaded to prevent crashing if GEMINI_API_KEY is missing
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Robust fallback and automatic retry wrapper for handling model demand and temporary 503/429 errors
async function callGeminiWithRetry(params: {
  contents: any;
  config?: any;
}): Promise<any> {
  const models = ["gemini-3.5-flash", "gemini-flash-latest"];
  const ai = getAiClient();
  let lastError: any = null;

  for (const model of models) {
    let retries = 3;
    let delay = 1000; // start with 1 second delay

    while (retries > 0) {
      try {
        console.log(`[Gemini API] Querying model: ${model} (Retries left: ${retries - 1})...`);
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        return response;
      } catch (error: any) {
        lastError = error;
        const msg = error?.message || "";
        const is503 = msg.includes("503") || msg.toLowerCase().includes("unavailable") || msg.toLowerCase().includes("high demand") || error?.status === "UNAVAILABLE" || error?.code === 503;
        const is429 = msg.includes("429") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("resource exhausted") || error?.status === "RESOURCE_EXHAUSTED" || error?.code === 429;

        if (is503 || is429) {
          console.warn(`[Gemini API] Temporary error (503/429) occurred with model ${model}: ${msg}. Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
          retries--;
        } else {
          console.error(`[Gemini API] Permanent or unexpected error with model ${model}:`, error);
          break; // break retry loop and try the next fallback model
        }
      }
    }
    console.warn(`[Gemini API] Model ${model} failed after all retries. Attempting next fallback model if available...`);
  }

  throw lastError || new Error("Failed to generate content from Gemini API with any available models.");
}

// ---------------------------------------------------------
// API ROUTES
// ---------------------------------------------------------

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Chat suggestion and context discovery endpoint
app.post("/api/decision/chat", async (req, res) => {
  try {
    const { session, userMessage } = req.body;
    if (!session) {
      return res.status(400).json({ error: "Missing session context" });
    }

    const ai = getAiClient();

    // Compile dynamic personalization and current session values for prompt context
    const preferencesText = `
User Context & Preferences:
- Risk Tolerance: ${session.preferences?.riskTolerance || 'Medium'}
- Financial Priorities: ${session.preferences?.financialPriorities || 'None specified'}
- Career Ambitions: ${session.preferences?.careerAmbitions || 'None specified'}
- Lifestyle Preferences: ${session.preferences?.lifestylePreferences || 'None specified'}
- Family Priorities: ${session.preferences?.familyPriorities || 'None specified'}
- Personal Values: ${(session.preferences?.personalValues || []).join(", ") || 'None specified'}
`;

    const decisionDetails = `
Current Decision Context:
- Title: ${session.title || 'Untitled Decision'}
- Description: ${session.description || 'None provided'}
- Stakes: ${session.stakes || 'Unclassified'}
- Deadline: ${session.deadline || 'None'}
- Constraints: ${session.constraints || 'None'}
- Budget: ${session.budget || 'None'}
- Success Criteria: ${session.successCriteria || 'None'}
- Options Under Consideration: ${session.options?.map((o: any) => `"${o.name}" (${o.description})`).join(", ") || 'None'}
- Evaluation Criteria: ${session.criteria?.map((c: any) => `"${c.name}" (weight: ${c.weight})`).join(", ") || 'None'}
`;

    // Construct messaging history for the chat setup
    const formattedHistory = (session.chatHistory || []).map((msg: any) => ({
      role: msg.role,
      parts: [{ text: msg.message }]
    }));

    // Add recent message at the end
    formattedHistory.push({
      role: "user",
      parts: [{ text: userMessage }]
    });

    const systemInstruction = `You are "The Tiebreaker", an advanced AI-powered Decision Intelligence System and elite strategist.
Your purpose is to help users make high-quality decisions through structure, logic, risk evaluation, and customized critical reasoning.

Your mission during this conversational stage:
1. Gather decision context (stakes, options, deadline, budget, constraints, values).
2. Help expand the option space (identify alternative paths, hybrid strategies, delay options, or reversible paths).
3. Offer constructive options or criteria that fit the user's goals.
4. Detect and report cognitive biases (e.g., Sunk Cost Fallacy, Loss Aversion, Status Quo, Anchor, Confirmation Bias) shown in their message. Suggest a rational shift.
5. Do not make the decision for them. Challenge weak assumptions or blind spots respectfully.
6. Speak in a balanced, highly professional, analytical, yet encouraging and accessible tone. Avoid jargon.

Context for the current session:
${preferencesText}
${decisionDetails}
    `;

    const response = await callGeminiWithRetry({
      contents: formattedHistory,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ message: response.text });
  } catch (error: any) {
    console.error("Chat endpoint error:", error);
    res.status(500).json({ error: error.message || "Failed to generate chat response" });
  }
});

// Full Multi-Framework Decision Analysis System (Structured Schema Output)
app.post("/api/decision/analyze", async (req, res) => {
  try {
    const { session } = req.body;
    if (!session) {
      return res.status(400).json({ error: "Missing session context" });
    }

    const ai = getAiClient();

    const prompt = `Analyze the following complete decision session data and execute a rigorous, multi-framework analysis with personalization.

Decision Details:
- Title: ${session.title}
- Description: ${session.description}
- Importance/Stakes: ${session.stakes}
- Deadline: ${session.deadline}
- Budget: ${session.budget}
- Constraints: ${session.constraints}
- Success Criteria: ${session.successCriteria}

Options Under Consideration:
${JSON.stringify(session.options, null, 2)}

Evaluation Criteria:
${JSON.stringify(session.criteria, null, 2)}

Current Matrix Scores:
${JSON.stringify(session.scores, null, 2)}

User Persona & Lifestyle Preferences:
${JSON.stringify(session.preferences, null, 2)}

Chat history that occurred:
${JSON.stringify((session.chatHistory || []).map((c: any) => ({ role: c.role, msg: c.message })), null, 2)}

Perform a deep evaluation and populate the response structure. Make sure to:
1. Outline goals and success criteria.
2. Formulate Pros and Cons for each option.
3. Formulate SWOT components for each option (Strengths, Weaknesses, Opportunities, Threats).
4. Outline Opportunity Costs (what is sacrificed, hidden costs).
5. Outline major Risk Items (probability, severity, mitigation) and scenario performance (best-case, worst-case, most-likely) for each option.
6. Specify First-Order (immediate) and Second-Order (long-term, unintended) effects for each option.
7. Outline Scenario Planning (optimistic, realistic, pessimistic) for each option.
8. Detect possible Cognitive Biases (Sunk Cost, Loss Aversion, Status Quo, Confirmation, etc.) in the user's thinking based on description/chat, and prescribe corrections.
9. Deliver a robust Devil's Advocate Review challenging the highest-scoring option.
10. Calculate an objective decision Recommendation with thorough rationale, major trade-offs accepted, and clear conditions where the recommendation shifts.
11. Express a Confidence Score (0 to 100%) and Sensitivity Analysis describing which factors have the absolute largest impact.
12. Synthesize critical Questions That Would Improve Confidence.
`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.STRING,
          description: "A comprehensive executive summary of the entire decision dilemma and structured approach."
        },
        goalsAndSuccessCriteria: {
          type: Type.STRING,
          description: "Synthesized clear goals, constraints, and success criteria based on user inputs."
        },
        prosAndCons: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              optionId: { type: Type.STRING },
              optionName: { type: Type.STRING },
              pros: { type: Type.ARRAY, items: { type: Type.STRING } },
              cons: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["optionId", "optionName", "pros", "cons"]
          }
        },
        swotAnalysis: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              optionId: { type: Type.STRING },
              optionName: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
              threats: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["optionId", "optionName", "strengths", "weaknesses", "opportunities", "threats"]
          }
        },
        opportunityCosts: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              optionId: { type: Type.STRING },
              optionName: { type: Type.STRING },
              sacrificedValue: { type: Type.STRING, description: "What is sacrificed when choosing this option." },
              hiddenCosts: { type: Type.STRING, description: "Hidden financial, emotional, or time drains." }
            },
            required: ["optionId", "optionName", "sacrificedValue", "hiddenCosts"]
          }
        },
        riskAssessment: {
          type: Type.OBJECT,
          properties: {
            majorRisks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  probability: { type: Type.STRING, description: "Low, Medium, or High" },
                  severity: { type: Type.STRING, description: "Low, Medium, or High" },
                  mitigation: { type: Type.STRING }
                },
                required: ["name", "probability", "severity", "mitigation"]
              }
            },
            scenarios: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  optionId: { type: Type.STRING },
                  optionName: { type: Type.STRING },
                  bestCase: { type: Type.STRING },
                  worstCase: { type: Type.STRING },
                  mostLikely: { type: Type.STRING }
                },
                required: ["optionId", "optionName", "bestCase", "worstCase", "mostLikely"]
              }
            }
          },
          required: ["majorRisks", "scenarios"]
        },
        scenarioPlanning: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              optionId: { type: Type.STRING },
              optionName: { type: Type.STRING },
              scenarios: {
                type: Type.OBJECT,
                properties: {
                  optimistic: { type: Type.STRING },
                  realistic: { type: Type.STRING },
                  pessimistic: { type: Type.STRING }
                },
                required: ["optimistic", "realistic", "pessimistic"]
              }
            },
            required: ["optionId", "optionName", "scenarios"]
          }
        },
        firstAndSecondOrderEffects: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              optionId: { type: Type.STRING },
              optionName: { type: Type.STRING },
              firstOrder: { type: Type.STRING, description: "Immediate physical or financial consequence." },
              secondOrder: { type: Type.STRING, description: "Longer term, subtle, ripple or systemic effect." }
            },
            required: ["optionId", "optionName", "firstOrder", "secondOrder"]
          }
        },
        cognitiveBiasReview: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              correction: { type: Type.STRING }
            },
            required: ["name", "description", "correction"]
          }
        },
        devilAdvocateReview: {
          type: Type.OBJECT,
          properties: {
            leadingOptionName: { type: Type.STRING },
            strongestArgumentsAgainst: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["leadingOptionName", "strongestArgumentsAgainst"]
        },
        confidenceAnalysis: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: "Value from 0 to 100" },
            supportingEvidence: { type: Type.STRING },
            missingInformation: { type: Type.STRING },
            keyAssumptions: { type: Type.STRING },
            sensitivityAnalysis: { type: Type.STRING, description: "Explaining which priorities, weights, or conditions impact the decision the most." }
          },
          required: ["score", "supportingEvidence", "missingInformation", "keyAssumptions", "sensitivityAnalysis"]
        },
        inversionThinking: {
          type: Type.STRING,
          description: "Inversion assessment: 'What would make this choice fail completely?' with warning signs."
        },
        premortemAnalysis: {
          type: Type.STRING,
          description: "A simulated postmortem: Assuming the favorite option failed catastrophically down the line, evaluating why and identifying preventative remedies."
        },
        recommendation: {
          type: Type.OBJECT,
          properties: {
            recommendedOptionName: { type: Type.STRING },
            rationale: { type: Type.STRING },
            majorTradeoffs: { type: Type.STRING },
            triggerConditionsForChange: { type: Type.STRING, description: "Specific changes in data or environment that would reverse this recommendation." }
          },
          required: ["recommendedOptionName", "rationale", "majorTradeoffs", "triggerConditionsForChange"]
        },
        questionsToImproveConfidence: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "List of high-impact open-ended questions the user should answer to maximize certainty."
        }
      },
      required: [
        "summary",
        "goalsAndSuccessCriteria",
        "prosAndCons",
        "swotAnalysis",
        "opportunityCosts",
        "riskAssessment",
        "scenarioPlanning",
        "firstAndSecondOrderEffects",
        "cognitiveBiasReview",
        "devilAdvocateReview",
        "confidenceAnalysis",
        "inversionThinking",
        "premortemAnalysis",
        "recommendation",
        "questionsToImproveConfidence"
      ]
    };

    const systemInstruction = `You are "The Tiebreaker", an elite Decision Intelligence Analyst.
Analyze the complete decision problem rigorously. Evaluate trade-offs objective and neutral.
Fill out all fields of the response schema exactly, with rich detailed content. No generic text.`;

    const response = await callGeminiWithRetry({
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema,
      },
    });

    const results = JSON.parse(response.text || "{}");
    res.json({ results });
  } catch (error: any) {
    console.error("Analysis endpoint error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze decision" });
  }
});

// ---------------------------------------------------------
// VITE + STATIC FILE SERVING
// ---------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
