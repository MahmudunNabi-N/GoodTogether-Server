import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongoUrl: required("MONGODB_URL"),
  mongoDbName: process.env.MONGODB_DB_NAME?.trim() || "goodtogether",
  betterAuthUrl: required("BETTER_AUTH_URL").replace(/\/$/, ""),
  clientUrl: required("CLIENT_URL").replace(/\/$/, ""),
};

if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error("PORT must be a valid TCP port number.");
}
