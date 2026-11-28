import express from "express";
import { approveChatAction, chatWithAI } from "../controllers/chat.controller.js";
import { protect } from "../middleware/protect.js";


const chatRouter = express.Router();

chatRouter.post("/", protect, chatWithAI);
chatRouter.post("/approve", protect, approveChatAction);

export default chatRouter;
