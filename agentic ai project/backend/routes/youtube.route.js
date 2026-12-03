import express from "express";
import { createYouTubeUploadSession } from "../controllers/integration.controller.js";
import { protect } from "../middleware/protect.js";

const youtubeRouter = express.Router();
youtubeRouter.post("/upload-session", protect, createYouTubeUploadSession);

export default youtubeRouter;
