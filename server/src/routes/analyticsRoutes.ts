import { Router } from "express";
import { computeMonthlyAnalytics } from "../analytics.js";
import { isIsoMonth } from "../lib/date.js";

export const analyticsRoutes = Router();

analyticsRoutes.get("/month/:month", async (req, res, next) => {
  try {
    const month = req.params.month;
    if (!isIsoMonth(month)) {
      res.status(400).json({ error: "Invalid month" });
      return;
    }

    const analytics = await computeMonthlyAnalytics(month);
    res.json(analytics);
  } catch (error) {
    next(error);
  }
});
