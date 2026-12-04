
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { connectDatabase, getDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { eventsRouter } from "./routes/events.routes.js";

const app = express();

// Hide Express information
app.disable("x-powered-by");

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.clientUrl,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Request body parser
app.use(express.json({ limit: "1mb" }));

// API health check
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
  } catch (error) {
    console.error("Database health check failed:", error);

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

// Event routes
app.use("/api/events", eventsRouter);

// Handle unknown routes
app.use(notFound);

// Global error handler
app.use(errorHandler);

// Start server
async function start(): Promise<void> {
  try {
    // Connect to MongoDB before starting the server
    await connectDatabase();

    const port = env.port;

    app.listen(port, "0.0.0.0", () => {
      console.log(`GoodTogether API listening on port ${port}`);
      console.log("Environment:", env.nodeEnv);
    });
  } catch (error) {
    console.error("Could not start GoodTogether API:", error);
    process.exit(1);
  }
}

start();
