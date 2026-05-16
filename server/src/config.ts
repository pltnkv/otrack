import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

type Config = {
  nodeEnv: string;
  port: number;
  appAccessKey: string;
  authCookieName: string;
  authCookieMaxAgeDays: number;
  openAiApiKey: string;
  openAiModel: string;
  dataDir: string;
  timezone: string;
};

const env = process.env;

const defaultDataDir = path.resolve(process.cwd(), "data");

const configuredDataDir = env.DATA_DIR
  ? path.resolve(process.cwd(), env.DATA_DIR)
  : defaultDataDir;

export const config: Config = {
  nodeEnv: env.NODE_ENV ?? "development",
  port: Number(env.PORT ?? 3000),
  appAccessKey: env.APP_ACCESS_KEY ?? "",
  authCookieName: env.AUTH_COOKIE_NAME ?? "personal_goals_auth",
  authCookieMaxAgeDays: Number(env.AUTH_COOKIE_MAX_AGE_DAYS ?? 365),
  openAiApiKey: env.OPENAI_API_KEY ?? "",
  openAiModel: env.OPENAI_MODEL ?? "gpt-5.5-mini",
  dataDir: configuredDataDir,
  timezone: env.TZ ?? "Europe/Berlin"
};

if (!config.appAccessKey) {
  console.warn("APP_ACCESS_KEY is not set. Login will fail until configured.");
}
