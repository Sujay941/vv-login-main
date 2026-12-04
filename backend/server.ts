import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";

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
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/api", authRoutes);

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("MONGODB_URI is missing. Add it to the project root .env file.");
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
