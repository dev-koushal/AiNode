import express from "express";
import {
  connectGoogle,
  connectYouTube,
  getIntegrations,
  googleCallback,
  disconnectGoogle,
  disconnectYouTube,
  createYouTubeUploadSession,
  proxyYouTubeUploadChunk,
  getYouTubeUploadStatus,
  proxyYouTubeThumbnail,
  getRecentYouTubeVideos,
  deleteYouTubeVideo,
  generateYouTubeMetadata,
  connectNotion,
  notionCallback,
  disconnectNotion,
} from "../controllers/integration.controller.js";

import { protect } from "../middleware/protect.js";

const integrationRouter = express.Router();

// Google Integration
integrationRouter.get("/google/connect", protect, connectGoogle);
integrationRouter.get("/youtube/connect", protect, connectYouTube);
integrationRouter.post("/youtube/disconnect", protect, disconnectYouTube);
integrationRouter.post("/youtube/upload-session", protect, createYouTubeUploadSession);
integrationRouter.put("/youtube/upload-chunk", protect, proxyYouTubeUploadChunk);
integrationRouter.post("/youtube/upload-status", protect, getYouTubeUploadStatus);
integrationRouter.post("/youtube/thumbnail", protect, proxyYouTubeThumbnail);
integrationRouter.get("/youtube/recent-videos", protect, getRecentYouTubeVideos);
integrationRouter.post("/youtube/delete-video", protect, deleteYouTubeVideo);
integrationRouter.post("/youtube/generate-metadata", protect, generateYouTubeMetadata);
integrationRouter.get("/google/callback", googleCallback);
integrationRouter.post("/google/disconnect", protect, disconnectGoogle);

// Notion
integrationRouter.get("/notion/connect", protect, connectNotion);
integrationRouter.get("/notion/callback", notionCallback);
integrationRouter.post("/notion/disconnect", protect, disconnectNotion);

// Get all integrations
integrationRouter.get("/", protect, getIntegrations);

export default integrationRouter;
