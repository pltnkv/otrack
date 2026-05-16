import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { config } from "./config.js";

function expectedCookieValue(): string {
  return crypto
    .createHash("sha256")
    .update(`${config.appAccessKey}|personal-goals-tracker-auth`)
    .digest("hex");
}

export function isRequestAuthenticated(req: Request): boolean {
  const cookieValue = req.cookies?.[config.authCookieName];
  if (!cookieValue || !config.appAccessKey) {
    return false;
  }
  return cookieValue === expectedCookieValue();
}

export function setAuthCookie(res: Response): void {
  res.cookie(config.authCookieName, expectedCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production",
    maxAge: config.authCookieMaxAgeDays * 24 * 60 * 60 * 1000
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(config.authCookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production"
  });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isRequestAuthenticated(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
