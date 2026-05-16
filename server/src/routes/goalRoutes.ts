import { Router } from "express";
import { createGoal, listGoals, patchGoal } from "../goals.js";
import { normalizeTitle, validateTitle } from "../lib/validation.js";

export const goalRoutes = Router();

goalRoutes.get("/", async (_req, res, next) => {
  try {
    const goals = await listGoals();
    res.json({ goals });
  } catch (error) {
    next(error);
  }
});

goalRoutes.post("/", async (req, res, next) => {
  try {
    const title = typeof req.body?.title === "string" ? normalizeTitle(req.body.title) : "";
    const validationError = validateTitle(title);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const goal = await createGoal(title);
    res.status(201).json({ goal });
  } catch (error) {
    next(error);
  }
});

goalRoutes.patch("/:goalId", async (req, res, next) => {
  try {
    const patch: { title?: string; completed?: boolean; order?: number } = {};

    if ("title" in req.body) {
      if (typeof req.body.title !== "string") {
        res.status(400).json({ error: "title must be a string" });
        return;
      }
      const normalized = normalizeTitle(req.body.title);
      const validationError = validateTitle(normalized);
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }
      patch.title = normalized;
    }

    if ("completed" in req.body) {
      if (typeof req.body.completed !== "boolean") {
        res.status(400).json({ error: "completed must be boolean" });
        return;
      }
      patch.completed = req.body.completed;
    }

    if ("order" in req.body) {
      if (typeof req.body.order !== "number" || Number.isNaN(req.body.order)) {
        res.status(400).json({ error: "order must be a number" });
        return;
      }
      patch.order = Math.floor(req.body.order);
    }

    const goal = await patchGoal(req.params.goalId, patch);
    if (!goal) {
      res.status(404).json({ error: "Goal not found" });
      return;
    }

    res.json({ goal });
  } catch (error) {
    next(error);
  }
});
