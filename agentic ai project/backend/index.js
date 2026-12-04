
import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import authRouter from "./routes/auth.routes.js";
import agentRouter from "./routes/agent.routes.js";
import agentChatRouter from "./routes/agentChat.routes.js";
import chatRouter from "./routes/chat.routes.js";
import integrationRouter from "./routes/integration.route.js";
import youtubeRouter from "./routes/youtube.route.js";
import paymentRouter from "./routes/payment.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
const configuredOrigins = [
  clientUrl,
  clientUrl.replace("://", "://www."),
];
const localDevelopmentOrigins = process.env.NODE_ENV === "production"
  ? []
  : ["http://localhost:5173"];
const allowedOrigins = [...new Set([...configuredOrigins, ...localDevelopmentOrigins])];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/readyz", (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? "ready" : "not_ready",
    database: databaseReady ? "connected" : "disconnected",
  });
});

app.use("/api/auth",authRouter)
app.use("/api/agents", agentRouter);
app.use("/api/agent-chat", agentChatRouter);
app.use("/api/chat", chatRouter);
app.use("/api/integrations", integrationRouter);
app.use("/api/youtube", youtubeRouter);
app.use("/api/payment", paymentRouter);


const server = app.listen(PORT, () => {
  console.log(`AInode API running at ${PORT}`);

  connectDB().catch((error) => {
    console.error("MongoDB connection failed:", error.message);
  });
});

const shutdown = (signal) => {
  console.log(`${signal} received; shutting down AInode API.`);
  server.close(() => {
    mongoose.disconnect().finally(() => process.exit(0));
  });
};

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
