import { Router } from "express";
import { clearAuthCookie, isRequestAuthenticated, setAuthCookie } from "../auth.js";
import { config } from "../config.js";

export const authRoutes = Router();

authRoutes.post("/login", (req, res) => {
  const accessKey = typeof req.body?.accessKey === "string" ? req.body.accessKey : "";

  if (!config.appAccessKey || accessKey !== config.appAccessKey) {
    res.status(401).json({ ok: false, error: "Invalid access key" });
    return;
  }

  setAuthCookie(res);
  res.json({ ok: true });
});

authRoutes.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRoutes.get("/me", (req, res) => {
  res.json({ authenticated: isRequestAuthenticated(req) });
});
