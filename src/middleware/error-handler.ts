import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error("API error:", error);
  const status = typeof error?.status === "number" ? error.status : 500;
  const message = status >= 500
    ? "Something went wrong on the server. Please try again."
    : String(error?.message ?? "Request failed.");
  res.status(status).json({ success: false, message });
};
