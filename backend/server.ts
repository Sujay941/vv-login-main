import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";
import applicationRoutes from "./routes/applications";
import { sendError } from "./shared/errors";
import type { ApiResponse } from "./shared/types";

const app = express();
const port = Number(process.env.BACKEND_PORT) || 3001;
const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS."));
    },
  })
);
app.use(express.json({ limit: "10kb" }));
app.get("/api/openapi.json", async (_request, response, next) => {
  try {
    response.json(await Bun.file(new URL("./openapi.json", import.meta.url)).json());
  } catch (error) {
    next(error);
  }
});
app.get("/api/health", (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    status: connected ? "healthy" : "unhealthy",
    services: { mongodb: connected ? "connected" : "disconnected" },
  });
});
app.use("/api", authRoutes);
app.use("/api/applications", applicationRoutes);

app.use((error: unknown, _request: express.Request, response: express.Response<ApiResponse>, _next: express.NextFunction) => {
  const status = typeof error === "object" && error !== null && "status" in error
    ? Number((error as { status: unknown }).status)
    : 500;
  if (status === 413) {
    sendError(response, 413, "PAYLOAD_TOO_LARGE", "Request body must not exceed 10kb.");
    return;
  }
  if (status === 400) {
    sendError(response, 400, "VALIDATION_ERROR", "Request body contains invalid JSON.");
    return;
  }
  console.error("Unhandled API error:", error);
  sendError(response, 500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
});

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("MONGODB_URI is missing. Add it to the project root .env file.");
  process.exit(1);
}
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters when configured.");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas");
  app.listen(port, () => {
    console.log(`VV Login API is running at http://localhost:${port}`);
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error("Could not connect to MongoDB:", message);
  process.exit(1);
}
