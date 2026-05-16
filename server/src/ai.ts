import OpenAI from "openai";
import { config } from "./config.js";
import type { DailyGoalEntry, Goal } from "./types.js";

const systemPrompt = `You are a personal goals tracking parser.

The user will provide a daily summary, usually in Russian.
Your task is to map this summary to the existing active goals only.

Rules:
- Use only the provided goal IDs.
- Do not create new goals.
- For every active goal, return exactly one entry.
- Score must be only 0, 1, or 2.
- Default score is 0 with an empty comment.
- Use score 1 when the user did something related to the goal.
- Use score 2 only when the user explicitly says this was strong progress, very good work, or asks to set 2.
- If a goal is not mentioned, return score 0 and an empty comment.
- Comments should be short, factual, and in the same language as the user's input when possible.
- Do not include explanations.
- Output strict JSON matching the provided schema.`;

function buildUserPrompt(date: string, goals: Goal[], text: string): string {
  const goalsText = goals.map((goal) => `- ${goal.id}: ${goal.title}`).join("\n");

  return `Date: ${date}\n\nActive goals:\n${goalsText}\n\nDaily summary:\n${text}`;
}

function defaultEntries(goals: Goal[]): DailyGoalEntry[] {
  return goals.map((goal) => ({ goalId: goal.id, score: 0, comment: "" }));
}

function normalizeScore(input: unknown): 0 | 1 | 2 {
  if (input === 1 || input === 2) {
    return input;
  }
  return 0;
}

export function normalizeAiEntries(goals: Goal[], rawEntries: unknown): DailyGoalEntry[] {
  const activeGoalMap = new Map(goals.map((goal) => [goal.id, goal]));

  const normalizedByGoal = new Map<string, DailyGoalEntry>();

  if (Array.isArray(rawEntries)) {
    for (const candidate of rawEntries) {
      if (!candidate || typeof candidate !== "object") {
        continue;
      }

      const goalId = (candidate as { goalId?: unknown }).goalId;
      if (typeof goalId !== "string" || !activeGoalMap.has(goalId)) {
        continue;
      }

      const score = normalizeScore((candidate as { score?: unknown }).score);
      const commentRaw = (candidate as { comment?: unknown }).comment;
      const comment = typeof commentRaw === "string" ? commentRaw.trim().slice(0, 1000) : "";

      normalizedByGoal.set(goalId, {
        goalId,
        score,
        comment
      });
    }
  }

  return defaultEntries(goals).map((entry) => normalizedByGoal.get(entry.goalId) ?? entry);
}

export async function parseDayWithAi(date: string, goals: Goal[], text: string): Promise<DailyGoalEntry[]> {
  if (!config.openAiApiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const client = new OpenAI({ apiKey: config.openAiApiKey });
  const userPrompt = buildUserPrompt(date, goals, text);

  const completion = await client.chat.completions.create({
    model: config.openAiModel,
    temperature: 0,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "daily_goal_parse",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["date", "entries"],
          properties: {
            date: { type: "string" },
            entries: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["goalId", "score", "comment"],
                properties: {
                  goalId: { type: "string" },
                  score: { type: "integer", enum: [0, 1, 2] },
                  comment: { type: "string" }
                }
              }
            }
          }
        }
      }
    }
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    return defaultEntries(goals);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return defaultEntries(goals);
  }

  const entries = (parsed as { entries?: unknown })?.entries;
  return normalizeAiEntries(goals, entries);
}
