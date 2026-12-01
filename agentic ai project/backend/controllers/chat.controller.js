import { randomUUID } from "node:crypto";
import {
  resumeAgentGraph,
  runAgentGraph,
} from "../services/agentGraph.service.js";
import { validateSelectedServices } from "../services/capabilities.service.js";
import { deductCredits } from "../utils/deductCredits.js";

const validThreadId = (threadId) =>
  typeof threadId === "string" && threadId.length >= 1 && threadId.length <= 100;

export const chatWithAI = async (req, res) => {
  try {
    const { message, threadId } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ success: false, message: "Message is required." });
    }
    if (message.length > 10000) {
      return res.status(400).json({ success: false, message: "Message cannot exceed 10000 characters." });
    }
    if (threadId !== undefined && !validThreadId(threadId)) {
      return res.status(400).json({ success: false, message: "Invalid threadId." });
    }

    const selectedServices = await validateSelectedServices(
      req.user._id,
      req.body.selectedServices ?? []
    );
    const conversationId = threadId || randomUUID();
    const result = await runAgentGraph({
      agent: null,
      message: message.trim(),
      threadId: `${req.user._id}:general:${conversationId}`,
      userId: req.user._id,
      selectedServices,
    });

    if (result.interrupted) {
      return res.status(202).json({
        success: true,
        data: { threadId: conversationId, requiresApproval: true, interrupts: result.interrupts },
      });
    }

    await deductCredits({ userId: req.user._id, credits: 5 });
    return res.status(200).json({
      success: true,
      data: { threadId: conversationId, reply: result.reply, model: result.model },
    });
  } catch (error) {
    const message = error?.message || "";
    if (message.includes("selectedServices") || message.includes("selected service") || message.includes("Connect ")) {
      return res.status(400).json({ success: false, message });
    }

    const status = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
    const code = String(error?.code ?? "");
    const name = String(error?.name ?? "");
    if (["MongoServerSelectionError", "MongoNetworkError"].includes(name)) {
      return res.status(503).json({ success: false, message: "Conversation database unavailable. Check the MongoDB connection and try again." });
    }
    if (status === 401 && (name.includes("Authentication") || code === "invalid_api_key")) {
      return res.status(502).json({ success: false, message: "OpenAI rejected the API credentials. Check OPENAI_API_KEY in backend/.env." });
    }
    if (status === 429 || code === "insufficient_quota" || code === "rate_limit_exceeded") {
      return res.status(429).json({ success: false, message: "OpenAI usage limit reached. Check API billing and limits in your OpenAI account." });
    }
    console.error("Chat request failed:", {
      name,
      message,
      code,
      status: Number.isFinite(status) ? status : undefined,
      cause: error?.cause?.message,
    });
    const safeMessage = String(message || "The request could not be completed.")
      .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{20,})\b/g, "[redacted credential]")
      .slice(0, 240);
    return res.status(502).json({ success: false, message: `Chat request failed: ${safeMessage}` });
  }
};

export const approveChatAction = async (req, res) => {
  try {
    const { threadId, approved } = req.body;
    if (!validThreadId(threadId)) {
      return res.status(400).json({ success: false, message: "A valid threadId is required." });
    }
    if (typeof approved !== "boolean") {
      return res.status(400).json({ success: false, message: "approved must be a boolean." });
    }

    const selectedServices = await validateSelectedServices(
      req.user._id,
      req.body.selectedServices ?? []
    );
    const result = await resumeAgentGraph({
      agent: null,
      threadId: `${req.user._id}:general:${threadId}`,
      userId: req.user._id,
      approved,
      selectedServices,
      email: req.body.email,
    });

    if (result.interrupted) {
      return res.status(202).json({
        success: true,
        data: { threadId, requiresApproval: true, interrupts: result.interrupts },
      });
    }

    await deductCredits({ userId: req.user._id, credits: 5 });
    return res.status(200).json({
      success: true,
      data: { threadId, requiresApproval: false, reply: result.reply, model: result.model },
    });
  } catch (error) {
    const message = error?.message || "";
    if (message.includes("selectedServices") || message.includes("selected service") || message.includes("Connect ")) {
      return res.status(400).json({ success: false, message });
    }
    console.error("Chat approval error:", message || error);
    return res.status(500).json({ success: false, message: "Unable to process chat approval." });
  }
};
