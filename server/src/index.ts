import cookieParser from "cookie-parser";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requireAuth } from "./auth.js";
import { config } from "./config.js";
import { initializeDataDir } from "./storage.js";
import { aiRoutes } from "./routes/aiRoutes.js";
import { analyticsRoutes } from "./routes/analyticsRoutes.js";
import { authRoutes } from "./routes/authRoutes.js";
import { entryRoutes } from "./routes/entryRoutes.js";
import { goalRoutes } from "./routes/goalRoutes.js";

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/goals", requireAuth, goalRoutes);
app.use("/api/entries", requireAuth, entryRoutes);
app.use("/api/ai", requireAuth, aiRoutes);
app.use("/api/analytics", requireAuth, analyticsRoutes);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distRoot = path.resolve(__dirname, "..");
const projectRoot = path.resolve(distRoot, "..");

const staticDirCandidates = [
  path.resolve(projectRoot, "client-dist"),
  path.resolve(projectRoot, "client", "dist"),
  path.resolve(process.cwd(), "client-dist")
];

const staticDir = staticDirCandidates.find((dir) => fs.existsSync(path.join(dir, "index.html")));

if (staticDir) {
  app.use(express.static(staticDir));

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      next();
      return;
    }
    res.sendFile(path.join(staticDir, "index.html"));
  });
}

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.status(404).send("Not found");
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

async function start(): Promise<void> {
  await initializeDataDir();

  app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
    console.log(`Data directory: ${config.dataDir}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
