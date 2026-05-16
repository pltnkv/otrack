import { Router } from "express";
import { parseDayWithAi } from "../ai.js";
import { listActiveGoals } from "../goals.js";
import { isIsoDate } from "../lib/date.js";

export const aiRoutes = Router();

aiRoutes.post("/parse-day", async (req, res, next) => {
  try {
    const date = typeof req.body?.date === "string" ? req.body.date : "";
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

    if (!isIsoDate(date)) {
      res.status(400).json({ error: "Invalid date" });
      return;
    }

    if (!text) {
      res.status(400).json({ error: "text is required" });
      return;
    }

    const activeGoals = await listActiveGoals();
    const entries = await parseDayWithAi(date, activeGoals, text);

    res.json({ date, entries });
  } catch (error) {
    const message = (error as Error).message || "Could not parse with AI";
    res.status(502).json({ error: message });
  }
});
