import express from "express";
import {
  connectGoogle,
  getIntegrations,
  googleCallback,
  disconnectGoogle,
  connectInstagram,
  instagramCallback,
  getInstagramStatus,
  disconnectInstagram,
  connectGithub,
  githubCallback,
  disconnectGithub,
  connectNotion,
  notionCallback,
  disconnectNotion,
} from "../controllers/integration.controller.js";

import { protect } from "../middleware/protect.js";

const integrationRouter = express.Router();

// Google Integration
integrationRouter.get("/google/connect", protect, connectGoogle);
integrationRouter.get("/google/callback", googleCallback);
integrationRouter.post("/google/disconnect", protect, disconnectGoogle);

// Instagram Integration
integrationRouter.get("/instagram/auth", protect, connectInstagram);
integrationRouter.get("/instagram/callback", instagramCallback);
integrationRouter.get("/instagram/status", protect, getInstagramStatus);
integrationRouter.post("/instagram/disconnect", protect, disconnectInstagram);

// GitHub and Notion
integrationRouter.get("/github/connect", protect, connectGithub);
integrationRouter.get("/github/callback", githubCallback);
integrationRouter.post("/github/disconnect", protect, disconnectGithub);
integrationRouter.get("/notion/connect", protect, connectNotion);
integrationRouter.get("/notion/callback", notionCallback);
integrationRouter.post("/notion/disconnect", protect, disconnectNotion);

// Get all integrations
integrationRouter.get("/", protect, getIntegrations);

export default integrationRouter;
