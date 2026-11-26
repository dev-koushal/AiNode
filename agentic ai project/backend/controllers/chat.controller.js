import { randomUUID } from "node:crypto";
import { HumanMessage } from "@langchain/core/messages";
import { getChatGraph } from "../services/chatGraph.service.js";
import { deductCredits } from "../utils/deductCredits.js";

export const chatWithAI = async (req, res) => {
  try {
    const { message, threadId } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required.",
      });
    }

    if (message.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 10000 characters.",
      });
    }

    if (
      threadId !== undefined &&
      (
        typeof threadId !== "string" ||
        threadId.length < 1 ||
        threadId.length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid threadId.",
      });
    }

    const conversationId = threadId || randomUUID();

    // Isolate conversation memory by authenticated user.
    const scopedThreadId = `${req.user._id}:${conversationId}`;

    const graph = await getChatGraph();

    const result = await graph.invoke(
      {
        messages: [
          new HumanMessage(message.trim()),
        ],
      },
      {
        configurable: {
          thread_id: scopedThreadId,
        },
      }
    );
      
       await deductCredits({
      userId:req.user._id,
      credits: 5,
    });
    const lastMessage = result.messages.at(-1);

    return res.status(200).json({
      success: true,
      data: {
        threadId: conversationId,
        reply: lastMessage.content,
      },
    });
  } catch (error) {
    const status = Number(error?.status ?? error?.statusCode);
    const code = String(error?.code ?? "");
    const name = String(error?.name ?? "");

    if (["MongoServerSelectionError", "MongoNetworkError"].includes(name)) {
      return res.status(503).json({
        success: false,
        message: "Conversation database unavailable. Check the MongoDB connection and try again.",
      });
    }

    if (status === 401 || status === 403) {
      return res.status(502).json({
        success: false,
        message: "OpenAI rejected the API credentials. Check OPENAI_API_KEY in backend/.env.",
      });
    }

    if (status === 429 || code === "insufficient_quota") {
      return res.status(429).json({
        success: false,
        message: "OpenAI usage limit reached. Check API billing and limits in your OpenAI account.",
      });
    }

    return res.status(502).json({
      success: false,
      message: "AI request failed. Check the backend connection and OpenAI API setup, then try again.",
    });
  }
};
