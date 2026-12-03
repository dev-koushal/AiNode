
import { google } from "googleapis";
import jwt from "jsonwebtoken";
import axios from "axios";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import IntegrationConnection from "../models/integration.model.js";
import {
  googleOAuthClient,
  GOOGLE_SCOPES,
} from "../config/googleOAuth.js";

import { encrypt, decrypt } from "../utils/encrypt.js";

const youtubeAccessTokenCache = new Map();

// Connect Google account
// Connect Google account
export const connectGoogle = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    const state = jwt.sign(
      {
        userId: String(userId),
        purpose: "google-oauth",
      },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    const url = googleOAuthClient.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: true,
      scope: GOOGLE_SCOPES,
      state,
    });

    return res.status(200).json({
      success: true,
      url,
    });
  } catch (error) {
    console.error("Connect Google:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to connect Google",
    });
  }
};

export const connectYouTube = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Please login first." });
    const state = jwt.sign({ userId: String(userId), purpose: "google-youtube-oauth" }, process.env.JWT_SECRET, { expiresIn: "10m" });
    const url = googleOAuthClient.generateAuthUrl({
      access_type: "offline", prompt: "consent", include_granted_scopes: true,
      scope: ["openid", "email", "profile", "https://www.googleapis.com/auth/youtube.readonly", "https://www.googleapis.com/auth/yt-analytics.readonly", "https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl"],
      state,
    });
    return res.status(200).json({ success: true, url });
  } catch (error) {
    console.error("Connect YouTube:", error.message);
    return res.status(500).json({ success: false, message: "Unable to connect YouTube." });
  }
};

// Google OAuth callback
export const googleCallback = async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).send("Google authorization was cancelled");
    }

    if (typeof code !== "string" || typeof state !== "string") {
      return res.status(400).send("Invalid OAuth callback");
    }

    const decoded = jwt.verify(state, process.env.JWT_SECRET);

    if (!["google-oauth", "google-youtube-oauth"].includes(decoded.purpose) || !decoded.userId) {
      return res.status(400).send("Invalid OAuth state");
    }

    const { tokens } = await googleOAuthClient.getToken(code);

    googleOAuthClient.setCredentials(tokens);

    const oauth2 = google.oauth2({
      version: "v2",
      auth: googleOAuthClient,
    });

    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.id || !profile.email) {
      return res.status(400).send("Unable to identify Google account");
    }

    const filter = {
      userId: decoded.userId,
      provider: "google",
      providerAccountId: profile.id,
    };

    let connection = await IntegrationConnection.findOne(filter)
      .select("+tokens.refreshToken +tokens.accessToken");

    if (!connection) {
      connection = new IntegrationConnection({
        ...filter,
        services: [],
        tokens: {},
      });
    }

    const addedServices = decoded.purpose === "google-youtube-oauth" ? ["youtube"] : ["gmail", "google_calendar"];
    connection.services = [...new Set([...(connection.services || []), ...addedServices])];

    connection.account = {
      ...connection.account?.toObject?.(),
      email: profile.email,
      displayName: profile.name || "",
    };

    connection.scopes = [...new Set([...(connection.scopes || []), ...(tokens.scope ? tokens.scope.split(" ") : addedServices)])];

    if (decoded.purpose === "google-youtube-oauth") {
      const youtube = google.youtube({ version: "v3", auth: googleOAuthClient });
      const { data: channels } = await youtube.channels.list({ part: ["snippet", "id"], mine: true, maxResults: 1 });
      const channel = channels.items?.[0];
      if (!channel) throw new Error("No YouTube channel is available on this Google account.");
      connection.metadata = {
        ...(connection.metadata?.toObject?.() || connection.metadata || {}),
        youtubeChannel: { id: channel.id, title: channel.snippet?.title || "YouTube channel", avatar: channel.snippet?.thumbnails?.default?.url || "" },
      };
    }

    if (tokens.refresh_token) {
      connection.tokens.refreshToken = encrypt(tokens.refresh_token);
    }

    if (tokens.access_token) {
      connection.tokens.accessToken = encrypt(tokens.access_token);
    }

    if (tokens.expiry_date) {
      connection.tokens.expiresAt = new Date(tokens.expiry_date);
    }

    connection.status = "connected";
    connection.connectedAt = new Date();

    await connection.save();

    return res.redirect(`${process.env.FRONTEND_URL}/?${decoded.purpose === "google-youtube-oauth" ? "youtube" : "google"}=connected`);
  } catch (error) {
    console.error("Google OAuth callback:", error.message);

    return res.status(500).send(
      "Google connection failed. Please try again."
    );
  }
};

// Get connected integrations
export const getIntegrations = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    const integrations = await IntegrationConnection.find({
      userId,
      status: "connected",
    }).select("-tokens");

    const googleConnection = integrations.find(
      (item) => item.provider === "google"
    );

    const notionConnection = integrations.find((item) => item.provider === "notion");
    const youtubeConnection = integrations.find((item) => item.provider === "google" && item.services.includes("youtube"));

    res.status(200).json({
      success: true,
      integrations: {
        gmail: {
          connected: googleConnection?.services.includes("gmail") || false,
          email: googleConnection?.account?.email || null,
        },
        googleCalendar: {
          connected:
            googleConnection?.services.includes("google_calendar") || false,
          email: googleConnection?.account?.email || null,
        },
        youtube: {
          connected: Boolean(youtubeConnection),
          email: youtubeConnection?.account?.email || null,
          displayName: youtubeConnection?.metadata?.youtubeChannel?.title || youtubeConnection?.account?.displayName || null,
        },
        notion: {
          connected: Boolean(notionConnection?.services.includes("notion")),
          displayName: notionConnection?.account?.displayName || null,
        },
      },
    });
  } catch (error) {
    console.error("Get integrations:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch integrations",
    });
  }
};

const createOAuthState = (userId, purpose) => jwt.sign(
  { userId: String(userId), purpose },
  process.env.JWT_SECRET,
  { expiresIn: "10m" }
);

const verifyOAuthState = (state, purpose) => {
  const decoded = jwt.verify(state, process.env.JWT_SECRET);
  if (decoded.purpose !== purpose || !decoded.userId) {
    throw new Error("Invalid OAuth state.");
  }
  return decoded.userId;
};

export const connectNotion = async (req, res) => {
  try {
    const clientId = process.env.NOTION_CLIENT_ID;
    const redirectUri = process.env.NOTION_REDIRECT_URI;
    if (!clientId || !redirectUri || !process.env.JWT_SECRET) {
      return res.status(500).json({ success: false, message: "Notion OAuth environment variables are missing." });
    }
    const url = new URL("https://api.notion.com/v1/oauth/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("owner", "user");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("state", createOAuthState(req.user._id, "notion-oauth"));
    return res.status(200).json({ success: true, url: url.toString() });
  } catch (error) {
    console.error("Connect Notion:", error.message);
    return res.status(500).json({ success: false, message: "Unable to connect Notion." });
  }
};

export const notionCallback = async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error || typeof code !== "string" || typeof state !== "string") {
      return res.redirect(`${process.env.FRONTEND_URL}/?notion=error`);
    }
    const userId = verifyOAuthState(state, "notion-oauth");
    const credentials = Buffer.from(`${process.env.NOTION_CLIENT_ID}:${process.env.NOTION_CLIENT_SECRET}`).toString("base64");
    const { data: tokenData } = await axios.post(
      "https://api.notion.com/v1/oauth/token",
      { grant_type: "authorization_code", code, redirect_uri: process.env.NOTION_REDIRECT_URI },
      { headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/json" }, timeout: 15000 }
    );
    if (!tokenData.access_token || !tokenData.workspace_id) throw new Error("Notion did not return workspace credentials.");
    const owner = tokenData.owner?.user;
    await IntegrationConnection.findOneAndUpdate(
      { userId, provider: "notion", providerAccountId: String(tokenData.workspace_id) },
      {
        $set: {
          services: ["notion"],
          account: { email: owner?.person?.email, displayName: tokenData.workspace_name || owner?.name || "Notion workspace" },
          "tokens.accessToken": encrypt(tokenData.access_token),
          scopes: ["search", "read"],
          status: "connected",
          connectedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.redirect(`${process.env.FRONTEND_URL}/?notion=connected`);
  } catch (error) {
    console.error("Notion OAuth callback:", error.response?.data || error.message);
    return res.redirect(`${process.env.FRONTEND_URL}/?notion=error`);
  }
};

const disconnectProvider = async (req, res, provider, label) => {
  const result = await IntegrationConnection.deleteMany({ userId: req.user._id, provider });
  if (!result.deletedCount) {
    return res.status(404).json({ success: false, message: `${label} is not connected.` });
  }
  return res.status(200).json({ success: true, message: `${label} disconnected successfully.` });
};

export const disconnectNotion = async (req, res) => {
  try { return await disconnectProvider(req, res, "notion", "Notion"); }
  catch (error) { console.error("Disconnect Notion:", error.message); return res.status(500).json({ success: false, message: "Unable to disconnect Notion." }); }
};


export const disconnectGoogle = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const connection = await IntegrationConnection.findOne({
      userId,
      provider: "google",
    });

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: "Google account is not connected",
      });
    }

    await IntegrationConnection.deleteOne({
      _id: connection._id,
    });

    return res.status(200).json({
      success: true,
      message: "Google account disconnected successfully",
    });
  } catch (error) {
    console.error("Disconnect Google Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to disconnect Google account",
    });
  }
};

const getYoutubeClient = async (userId) => {
  const connection = await IntegrationConnection.findOne({ userId, provider: "google", status: "connected", services: "youtube" }).select("+tokens.refreshToken");
  if (!connection?.tokens?.refreshToken) throw new Error("Connect YouTube before using this action.");
  const oauth = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI);
  oauth.setCredentials({ refresh_token: decrypt(connection.tokens.refreshToken) });
  return { connection, oauth };
};

export const disconnectYouTube = async (req, res) => {
  try {
    const connection = await IntegrationConnection.findOne({ userId: req.user._id, provider: "google", services: "youtube" });
    if (!connection) return res.status(404).json({ success: false, message: "YouTube is not connected." });
    connection.services = connection.services.filter((service) => service !== "youtube");
    connection.scopes = (connection.scopes || []).filter((scope) => !scope.includes("youtube"));
    connection.markModified("services");
    connection.markModified("scopes");
    if (!connection.services.length) await connection.deleteOne();
    else await connection.save();
    youtubeAccessTokenCache.delete(String(req.user._id));
    return res.json({ success: true, message: "YouTube disconnected." });
  } catch (error) {
    console.error("Disconnect YouTube:", error.message);
    return res.status(500).json({ success: false, message: "Unable to disconnect YouTube." });
  }
};

export const generateYouTubeMetadata = async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ success: false, message: "Metadata drafting is not configured." });
    const { request = "", fileName } = req.body || {};
    if (typeof fileName !== "string" || !fileName.trim()) return res.status(400).json({ success: false, message: "A video filename is required." });
    const model = new ChatOpenAI({ apiKey: process.env.OPENAI_API_KEY, model: "gpt-4.1-mini", temperature: 0.5, maxRetries: 1, timeout: 20000 });
    const answer = await model.invoke([
      new SystemMessage("Draft accurate YouTube metadata using only the user's request and video filename; you have not watched the video, so do not invent its contents. Return only JSON with title (max 100 chars), description (max 5000 chars), tags (up to 15), and categoryId. Use category 27 for education, 28 for science/technology, 22 for people/blogs, or 20 for gaming."),
      new HumanMessage(JSON.stringify({ request: String(request).slice(0, 2000), fileName: fileName.trim().slice(0, 255) })),
    ]);
    const text = typeof answer.content === "string" ? answer.content : answer.content.map((part) => part.text || "").join("");
    const metadata = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    return res.json({ success: true, metadata });
  } catch (error) {
    console.error("YouTube metadata:", error.message);
    return res.status(500).json({ success: false, message: "Could not draft YouTube metadata." });
  }
};

export const createYouTubeUploadSession = async (req, res) => {
  try {
    const { title, description = "", tags = [], categoryId = "27", privacyStatus = "private", fileSize, mimeType } = req.body || {};
    if (!title?.trim() || title.length > 100 || !Number.isSafeInteger(fileSize) || fileSize <= 0 || !String(mimeType).startsWith("video/")) return res.status(400).json({ success: false, message: "Valid video metadata and file details are required." });
    const { oauth } = await getYoutubeClient(req.user._id);
    const { token } = await oauth.getAccessToken();
    if (!token) throw new Error("Google did not return an access token.");
    const response = await axios.post("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      snippet: { title, description, tags, categoryId },
      status: { privacyStatus, selfDeclaredMadeForKids: false, embeddable: true, license: "youtube" },
    }, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": mimeType, "X-Upload-Content-Length": String(fileSize), ...(req.get("origin") ? { Origin: req.get("origin") } : {}) }, timeout: 30000 });
    const uploadUrl = response.headers.location;
    if (!uploadUrl || !isValidYouTubeUploadUrl(uploadUrl)) throw new Error("YouTube did not return a valid upload session URL.");
    youtubeAccessTokenCache.set(String(req.user._id), { token, expiresAt: Date.now() + 50 * 60 * 1000 });
    return res.json({ success: true, uploadUrl });
  } catch (error) {
    console.error("YouTube upload session:", error.response?.data || error.message);
    return res.status(502).json({ success: false, message: error.response?.data?.error?.message || "YouTube could not start the upload. Check channel upload permission and API quota." });
  }
};

const isValidYouTubeUploadUrl = (value) => {
  try { const url = new URL(value); return url.protocol === "https:" && url.hostname === "www.googleapis.com" && url.pathname === "/upload/youtube/v3/videos"; } catch { return false; }
};

const getYouTubeCachedToken = async (userId) => {
  const cached = youtubeAccessTokenCache.get(String(userId));
  if (cached?.expiresAt > Date.now()) return cached.token;
  const { oauth } = await getYoutubeClient(userId);
  const { token } = await oauth.getAccessToken();
  if (!token) throw new Error("Google did not return an access token.");
  youtubeAccessTokenCache.set(String(userId), { token, expiresAt: Date.now() + 50 * 60 * 1000 });
  return token;
};

export const proxyYouTubeUploadChunk = async (req, res) => {
  try {
    const uploadUrl = String(req.query.uploadUrl || "");
    if (!isValidYouTubeUploadUrl(uploadUrl)) return res.status(400).json({ success: false, message: "Invalid YouTube upload session." });
    const token = await getYouTubeCachedToken(req.user._id);
    const response = await axios.put(uploadUrl, req, { headers: { Authorization: `Bearer ${token}`, "Content-Type": req.headers["content-type"] || "video/mp4", "Content-Range": req.headers["content-range"], "Content-Length": req.headers["content-length"] }, maxBodyLength: Infinity, timeout: 120000, validateStatus: (status) => (status >= 200 && status < 300) || status === 308 });
    return res.status(response.status).json({ success: true, range: response.headers.range, result: response.data || null });
  } catch (error) {
    console.error("YouTube upload chunk:", error.response?.data || error.message);
    return res.status(error.response?.status || 502).json({ success: false, message: error.response?.data?.error?.message || "YouTube upload chunk failed." });
  }
};

export const getYouTubeUploadStatus = async (req, res) => {
  try {
    const { uploadUrl, fileSize } = req.body || {};
    if (!isValidYouTubeUploadUrl(uploadUrl) || !Number.isSafeInteger(fileSize) || fileSize <= 0) return res.status(400).json({ success: false, message: "Invalid upload status request." });
    const token = await getYouTubeCachedToken(req.user._id);
    const response = await axios.put(uploadUrl, null, { headers: { Authorization: `Bearer ${token}`, "Content-Length": "0", "Content-Range": `bytes */${fileSize}` }, timeout: 30000, validateStatus: (status) => (status >= 200 && status < 300) || status === 308 });
    return res.json({ success: true, status: response.status, range: response.headers.range, result: response.data || null });
  } catch (error) {
    console.error("YouTube upload status:", error.response?.data || error.message);
    return res.status(502).json({ success: false, message: "Unable to check YouTube upload progress." });
  }
};

export const proxyYouTubeThumbnail = async (req, res) => {
  try {
    const videoId = String(req.query.videoId || "");
    if (!/^[\w-]{11}$/.test(videoId) || !["image/jpeg", "image/png"].includes(req.headers["content-type"])) return res.status(400).json({ success: false, message: "Use a valid video ID and JPEG or PNG thumbnail." });
    const token = await getYouTubeCachedToken(req.user._id);
    const response = await axios.post(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`, req, { headers: { Authorization: `Bearer ${token}`, "Content-Type": req.headers["content-type"] }, maxBodyLength: Infinity, timeout: 60000 });
    return res.json({ success: true, thumbnail: response.data });
  } catch (error) {
    console.error("YouTube thumbnail:", error.response?.data || error.message);
    return res.status(502).json({ success: false, message: error.response?.data?.error?.message || "YouTube could not update the thumbnail." });
  }
};

export const getRecentYouTubeVideos = async (req, res) => {
  try {
    const { oauth } = await getYoutubeClient(req.user._id);
    const youtube = google.youtube({ version: "v3", auth: oauth });
    const { data: channelData } = await youtube.channels.list({ part: ["contentDetails"], mine: true, maxResults: 1 });
    const playlistId = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!playlistId) return res.json({ success: true, videos: [] });
    const { data: uploads } = await youtube.playlistItems.list({ part: ["contentDetails"], playlistId, maxResults: 20 });
    const ids = (uploads.items || []).map((item) => item.contentDetails?.videoId).filter(Boolean);
    const { data } = ids.length ? await youtube.videos.list({ part: ["snippet"], id: ids }) : { data: { items: [] } };
    return res.json({ success: true, videos: data.items.map((video) => ({ id: video.id, title: video.snippet?.title || "Untitled video", thumbnail: video.snippet?.thumbnails?.medium?.url || "", url: `https://www.youtube.com/watch?v=${video.id}` })) });
  } catch (error) {
    console.error("Recent YouTube videos:", error.response?.data || error.message);
    return res.status(502).json({ success: false, message: "Unable to list recent YouTube videos." });
  }
};

export const deleteYouTubeVideo = async (req, res) => {
  try {
    const videoId = String(req.body?.videoId || "");
    if (!/^[\w-]{11}$/.test(videoId)) return res.status(400).json({ success: false, message: "Invalid YouTube video ID." });
    const { oauth } = await getYoutubeClient(req.user._id);
    const youtube = google.youtube({ version: "v3", auth: oauth });
    const [{ data: channel }, { data: video }] = await Promise.all([
      youtube.channels.list({ part: ["id"], mine: true, maxResults: 1 }),
      youtube.videos.list({ part: ["snippet"], id: [videoId] }),
    ]);
    const item = video.items?.[0];
    if (!item || item.snippet?.channelId !== channel.items?.[0]?.id) return res.status(404).json({ success: false, message: "That video does not belong to your connected channel." });
    await youtube.videos.delete({ id: videoId });
    return res.json({ success: true, title: item.snippet.title });
  } catch (error) {
    console.error("Delete YouTube video:", error.response?.data || error.message);
    return res.status(502).json({ success: false, message: error.response?.data?.error?.message || "YouTube denied the deletion. Reconnect YouTube and grant video management access." });
  }
};
