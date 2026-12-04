
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDatabase, getDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { eventsRouter } from "./routes/events.routes.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  try {
    await getDatabase().command({ ping: 1 });

    res.status(200).json({
      success: true,
      status: "healthy",
      services: {
        api: "healthy",
        database: "healthy",
      },
      message: "GoodTogether API is healthy.",
    });
  } catch {
    res.status(503).json({
      success: false,
      status: "unhealthy",
      services: {
        api: "healthy",
        database: "unavailable",
      },
      message: "The database is currently unavailable.",
    });
  }
});

app.use("/api/events", eventsRouter);

app.use(notFound);
app.use(errorHandler);

async function start(): Promise<void> {
  await connectDatabase();

  app.listen(env.port, () => {
    console.log(`GoodTogether API listening on port ${env.port}`);
  });
}

start().catch((error) => {
  console.error("Could not start the API:", error);
  process.exit(1);
});
