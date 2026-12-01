import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUp, Bot, CalendarDays, Check, ChevronDown, Clock, Coins, ImagePlus,
  LogOut, Mail, Plus, Settings, UserRound, Workflow, X, Trash2,
  Menu,
} from "lucide-react";
import { FaYoutube } from "react-icons/fa";

import { fetchAgentsApi } from "@/features/agents/agentApi";
import { sendMessageApi, agentChat, approveEmailApi, approveChatActionApi } from "@/features/chat";
import { logoutApi } from "@/features/auth.js";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "@/redux/userSlice";
import BrandLogo from "@/components/BrandLogo";
import ChatMessage from "@/components/chat/ChatMessage";
import ConnectedServiceSelector from "@/components/chat/ConnectedServiceSelector";
import api from "@/api";
import { agentServiceCatalog } from "@/lib/agentCapabilities";

const hideScrollbar =
  "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const darkPanel =
  "border border-[#e5d9cd] bg-[#fffdfa] shadow-[0_12px_32px_rgba(83,57,40,0.07)] backdrop-blur-xl";
const menuContent =
  "rounded-2xl border border-[#e5d9cd] bg-[#fffdfa] p-1.5 text-[#352d28] shadow-2xl shadow-[#533928]/10 backdrop-blur-xl";
const menuItem = "rounded-xl text-[#5f5148] focus:bg-[#eee5db] focus:text-[#352d28]";
const menuSeparator = "bg-[#eee5db]";
const iconBtn =
  "size-9 rounded-xl border border-[#e5d9cd] bg-[#f4eee6] p-0 text-[#5f5148] hover:bg-[#eee5db] hover:text-[#352d28]";
const whiteBtn =
  "rounded-xl border-0 bg-white text-zinc-900 hover:bg-zinc-200 hover:text-zinc-900";

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

function getInterrupt(response) {
  const item = response?.interrupts?.[0];
  return item?.value ?? item;
}

function normalizeAssistantReply(reply) {
  if (typeof reply === "string") return reply;
  if (reply == null) return "";
  try {
    return JSON.stringify(reply, null, 2);
  } catch {
    return String(reply);
  }
}

function servicesForAgent(agent, connectedServiceIds = []) {
  const tools = new Set(agent?.tools || []);
  return agentServiceCatalog
    .filter((service) => !service.builtIn && service.capabilities.some((capability) => tools.has(capability.id)))
    .map((service) => service.id)
    .filter((serviceId) => connectedServiceIds.includes(serviceId));
}

export default function Home() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const thumbnailInputRef = useRef(null);
  const { user: currentUser } = useSelector((state) => state.auth);

  const [prompt, setPrompt] = useState("");
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [connectedServiceIds, setConnectedServiceIds] = useState([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [capabilitySelectionTouched, setCapabilitySelectionTouched] = useState(false);
  const [integrationsLoading, setIntegrationsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [agentsError, setAgentsError] = useState("");
  const [messages, setMessages] = useState([]);
  const [threadId, setThreadId] = useState(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [youtubeUploadProgress, setYoutubeUploadProgress] = useState(0);
  const [selectedThumbnail, setSelectedThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageDescription, setImageDescription] = useState("");
  const textareaRef = useRef(null);

  const resizeComposer = (textarea = textareaRef.current) => {
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 176)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 176 ? "auto" : "hidden";
  };

  const handlePromptChange = (event) => {
    setPrompt(event.target.value);
    resizeComposer(event.target);
  };

  useEffect(() => {
    let active = true;
    const loadAgents = async () => {
      try {
        setLoading(true);
        setAgentsError("");
        const response = await fetchAgentsApi();
        const list = Array.isArray(response)
          ? response
          : response?.agents ?? response?.data?.agents ?? [];
        if (active) setAgents(list);
      } catch (error) {
        if (active) {
          setAgentsError(error?.response?.data?.message || "Failed to load agents.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAgents();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/api/integrations")
      .then(({ data }) => {
        if (!active) return;
        const integrationState = data.integrations || {};
        setConnectedServiceIds(
          Object.entries(integrationState)
            .filter(([, integration]) => integration?.connected)
            .map(([serviceId]) => serviceId)
        );
      })
      .catch(() => {
        if (active) setConnectedServiceIds([]);
      })
      .finally(() => {
        if (active) setIntegrationsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    };
  }, [imagePreview, thumbnailPreview]);

  const clearSelectedImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(null);
    setSelectedVideo(null);
    setImagePreview("");
    setUploadedImage(null);
    setImageDescription("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setChatError("");

    if (file.type.startsWith("video/")) {
      if (file.size > 20 * 1024 * 1024 * 1024) {
        setChatError("YouTube videos must be 20 GB or smaller.");
        event.target.value = "";
        return;
      }
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setSelectedImage(null);
      setSelectedVideo(file);
      setUploadedImage(null);
      setImagePreview(URL.createObjectURL(file));
      return;
    }

    if (!file.type.startsWith("image/")) {
      setChatError("Please select a valid image file.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setChatError("Image must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setUploadedImage(null);
  };

  // Uploads the selected image directly to Cloudinary using an unsigned upload preset.
  const uploadImageToCloudinary = async () => {
    if (uploadedImage?.secure_url) return uploadedImage;
    if (!selectedImage) return null;

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
      throw new Error(
        "Cloudinary config missing. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in frontend .env."
      );
    }

    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedImage);
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
      formData.append("folder", "automate-ai/instagram");

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData }
      );
      const data = await response.json();

      if (!response.ok || !data?.secure_url) {
        throw new Error(data?.error?.message || "Cloudinary image upload failed.");
      }

      const image = {
        secure_url: data.secure_url,
        public_id: data.public_id,
        width: data.width,
        height: data.height,
        format: data.format,
      };
      setUploadedImage(image);
      return image;
    } finally {
      setImageUploading(false);
    }
  };

  const createApprovalFromResponse = (response, fallbackAgentId, fallbackThreadId, selectedServices) => {
    const approvalData = getInterrupt(response);
    if (!approvalData) return false;

    const common = {
      agentId: fallbackAgentId,
      threadId: response?.threadId ?? fallbackThreadId,
      selectedServices,
    };

    if (approvalData.type === "email_approval" && approvalData.email) {
      setEditingEmail(false);
      setPendingApproval({
        ...common,
        type: "email",
        email: {
          to: approvalData.email.to ?? "",
          subject: approvalData.email.subject ?? "",
          body: approvalData.email.body ?? "",
        },
      });
      setMessages((previous) => [...previous, {
        role: "assistant",
        content: "Review the email details and approve before sending.",
      }]);
      return true;
    }

    if (approvalData.type === "calendar_approval" && approvalData.event) {
      setPendingApproval({
        ...common,
        type: "calendar",
        event: {
          summary: approvalData.event.summary ?? "",
          description: approvalData.event.description ?? "",
          startDateTime: approvalData.event.startDateTime ?? "",
          endDateTime: approvalData.event.endDateTime ?? "",
          timeZone: approvalData.event.timeZone ?? "Asia/Kolkata",
        },
      });
      setMessages((previous) => [...previous, {
        role: "assistant",
        content: "Review the event details and approve before creating it.",
      }]);
      return true;
    }

    // Expected interrupt payload from LangGraph:
    // { type: "instagram_publish_approval", imageUrl, caption, topic, imageDescription, hashtags }
    if (
      ["instagram_publish_approval", "instagram_approval", "publish_instagram_image_approval"]
        .includes(approvalData.type)
    ) {
      setPendingApproval({
        ...common,
        type: "instagram",
        imageUrl: approvalData.imageUrl ?? approvalData.image_url ?? "",
        caption: approvalData.caption ?? "",
        topic: approvalData.topic ?? "",
        imageDescription: approvalData.imageDescription ?? "",
        hashtags: Array.isArray(approvalData.hashtags)
          ? approvalData.hashtags
          : [],
      });
      setMessages((previous) => [...previous, {
        role: "assistant",
        content: "Instagram par publish karne se pehle image aur caption review karein.",
      }]);
      return true;
    }
    return false;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const userPrompt = prompt.trim();
    if (
      (!userPrompt && !selectedImage && !selectedVideo) ||
      chatLoading || approvalLoading || logoutLoading ||
      imageUploading || pendingApproval
    ) return;

    const isYoutubeDeleteRequest = /\b(delete|remove|take down)\b/i.test(userPrompt) &&
      (effectiveSelectedServiceIds.includes("youtube") || /\byoutube\b/i.test(userPrompt));
    if (isYoutubeDeleteRequest && connectedServiceIds.includes("youtube")) {
      setChatError("");
      setChatLoading(true);
      try {
        const { data } = await api.get("/api/integrations/youtube/recent-videos");
        setMessages((previous) => [...previous, { role: "user", content: userPrompt }]);
        if (!data.videos?.length) {
          setMessages((previous) => [...previous, { role: "assistant", content: "I couldn’t find any recent videos on your connected YouTube channel." }]);
        } else {
          setPendingApproval({ type: "youtube_delete_choose", videos: data.videos });
          setMessages((previous) => [...previous, { role: "assistant", content: "Choose the exact video you want to delete. I’ll ask you to confirm before permanently deleting it." }]);
        }
      } catch (error) {
        setChatError(error?.response?.data?.message || "Could not load your recent YouTube videos.");
      } finally {
        setPrompt("");
        setChatLoading(false);
      }
      return;
    }

    if (selectedImage && selectedServiceIds.includes("youtube") && /\b(upload|publish|post)\b.*\byoutube\b/i.test(userPrompt)) {
      setChatError("YouTube requires a video file. The attached image can be added as a thumbnail later.");
      return;
    }

    const youtubePublishingRequest = (text) =>
      /\b(upload|publish|post|put)\b/i.test(text) && /\b(video|youtube)\b/i.test(text);
    const priorYoutubeRequest = [...messages].reverse().find((message) =>
      message.role === "user" && typeof message.content === "string" && youtubePublishingRequest(message.content)
    );
    const isBriefConfirmation = /^(yes|yeah|yep|sure|ok|okay|please do)[.! ]*$/i.test(userPrompt);
    const uploadToConnectedYouTube =
      connectedServiceIds.includes("youtube") &&
      (selectedServiceIds.includes("youtube") || /\byoutube\b/i.test(userPrompt) || (isBriefConfirmation && priorYoutubeRequest));

    if (uploadToConnectedYouTube && !selectedVideo && (youtubePublishingRequest(userPrompt) || (isBriefConfirmation && priorYoutubeRequest))) {
      const reply = "Sure. Attach the video file with the paperclip and send it here. I’ll draft the title, description, and tags for you to edit, then upload the video directly from your browser to YouTube. You don’t need a video URL.";
      setMessages((previous) => [...previous, { role: "user", content: userPrompt }, { role: "assistant", content: reply }]);
      setPrompt("");
      setChatError("");
      return;
    }

    if (selectedVideo && (selectedServiceIds.includes("youtube") || /\byoutube\b/i.test(userPrompt))) {
      setChatError("");
      setChatLoading(true);
      try {
        const { data } = await api.post("/api/integrations/youtube/generate-metadata", {
          request: userPrompt,
          fileName: selectedVideo.name,
        });
        const metadata = data.metadata;
        setMessages((previous) => [...previous, { role: "user", content: userPrompt || `Upload ${selectedVideo.name} to YouTube`, videoName: selectedVideo.name }]);
        setPendingApproval({
          type: "youtube",
          video: selectedVideo,
          title: metadata.title,
          description: metadata.description,
          tags: metadata.tags.join(", "),
          categoryId: metadata.categoryId,
          privacyStatus: "public",
        });
        setSelectedThumbnail(null);
        setThumbnailPreview("");
        setPrompt("");
        clearSelectedImage();
      } catch (error) {
        setChatError(error?.response?.data?.message || "Could not draft YouTube details. Please try again.");
      } finally {
        setChatLoading(false);
      }
      return;
    }

    setChatError("");
    setChatLoading(true);

    try {
      let image = uploadedImage;
      if (selectedImage && !image?.secure_url) {
        image = await uploadImageToCloudinary();
      }

      // Attach the public image URL and description to the message so the agent/MCP tool
      // can use the actual Cloudinary URL. The URL alone does not describe image contents.
      let message = userPrompt || "Publish this image to my Instagram account.";
      if (image?.secure_url) {
        message += `\n\nImage URL: ${image.secure_url}`;
        message += `\nImage public ID: ${image.public_id || ""}`;
        if (imageDescription.trim()) {
          message += `\nImage description: ${imageDescription.trim()}`;
        }
        message += "\nIf I asked to publish this on Instagram, prepare a caption and request approval before publishing.";
      }

      setMessages((previous) => [...previous, {
        role: "user",
        content: message,
        imageUrl: image?.secure_url || imagePreview || "",
      }]);
      setPrompt("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";

      const agentId = selectedAgent?._id ?? selectedAgent?.id;
      const selectedServices = selectedAgent && !capabilitySelectionTouched
        ? undefined
        : selectedServiceIds;
      const response = selectedAgent
        ? await agentChat({ message, threadId, agentId, selectedServices })
        : await sendMessageApi({ message, threadId, selectedServices: selectedServiceIds });

      const resolvedThreadId = response?.threadId ?? threadId;
      if (resolvedThreadId) setThreadId(resolvedThreadId);

      if (
        (response?.requiresApproval || response?.interrupted) &&
        createApprovalFromResponse(response, agentId, resolvedThreadId, selectedServices)
      ) {
        clearSelectedImage();
        return;
      }

      setMessages((previous) => [...previous, {
        role: "assistant",
        content: normalizeAssistantReply(response?.reply ?? response?.message ?? "Done."),
      }]);
      clearSelectedImage();
    } catch (error) {
      setChatError(
        error?.response?.data?.message ||
        error?.message ||
        "Unable to complete the request. Please try again."
      );
    } finally {
      setChatLoading(false);
    }
  };
  // Uses the existing resume/approval endpoint for email, calendar and Instagram interrupts.
  // Backend must resume the same LangGraph thread with Command({ resume: { approved } }).
  const handleApproval = async (approved) => {
    if (!pendingApproval || approvalLoading) return;
    if (!pendingApproval.threadId || (selectedAgent && !pendingApproval.agentId)) {
      setChatError("Approval details are missing. Please start a new conversation.");
      return;
    }

    setApprovalLoading(true);
    setChatError("");
    try {
      const response = pendingApproval.agentId
        ? await approveEmailApi({
            agentId: pendingApproval.agentId,
            threadId: pendingApproval.threadId,
            approved,
            selectedServices: pendingApproval.selectedServices,
            email: pendingApproval.type === "email" ? pendingApproval.email : undefined,
          })
        : await approveChatActionApi({
            threadId: pendingApproval.threadId,
            approved,
            selectedServices: pendingApproval.selectedServices || [],
            email: pendingApproval.type === "email" ? pendingApproval.email : undefined,
          });

      if (
        (response?.requiresApproval || response?.interrupted) &&
        createApprovalFromResponse(
          response,
          pendingApproval.agentId,
          response?.threadId ?? pendingApproval.threadId,
          pendingApproval.selectedServices
        )
      ) {
        return;
      }

      setPendingApproval(null);
      setEditingEmail(false);
      setMessages((previous) => [...previous, {
        role: "assistant",
        content: normalizeAssistantReply(
          response?.reply ||
          (approved
            ? pendingApproval.type === "instagram"
              ? "Instagram publish workflow resumed. Verify the publish result above."
              : "Approval process complete. Verify the action status."
            : "The action was declined.")
        ),
      }]);
    } catch (error) {
      setChatError(
        error?.response?.data?.message ||
        error?.message ||
        "Approval process failed. Please try again."
      );
    } finally {
      setApprovalLoading(false);
    }
  };

  const uploadVideoChunk = async ({ url, file, start, end }) => {
    const { data } = await api.put("/api/integrations/youtube/upload-chunk", file.slice(start, end), {
      params: { uploadUrl: url },
      headers: { "Content-Type": file.type || "video/mp4", "Content-Range": `bytes ${start}-${end - 1}/${file.size}` },
      validateStatus: (status) => (status >= 200 && status < 300) || status === 308,
      onUploadProgress: (event) => {
        if (event.total) setYoutubeUploadProgress(Math.min(99, Math.round(((start + event.loaded) / file.size) * 100)));
      },
    });
    return data;
  };

  const uploadYoutubeThumbnail = ({ videoId, file }) =>
    api.post("/api/integrations/youtube/thumbnail", file, {
      params: { videoId },
      headers: { "Content-Type": file.type },
    });

  const publishYoutubeVideo = async () => {
    if (pendingApproval?.type !== "youtube" || approvalLoading) return;
    const file = pendingApproval.video;
    if (!file || !file.type.startsWith("video/")) {
      setChatError("Choose a video file before publishing to YouTube.");
      return;
    }
    setApprovalLoading(true);
    setChatError("");
    setYoutubeUploadProgress(0);
    try {
      const { data: session } = await api.post("/api/integrations/youtube/upload-session", {
        title: pendingApproval.title,
        description: pendingApproval.description,
        tags: pendingApproval.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        categoryId: pendingApproval.categoryId,
        privacyStatus: pendingApproval.privacyStatus,
        fileSize: file.size,
        mimeType: file.type || "video/mp4",
      });
      const chunkSize = 8 * 1024 * 1024;
      let offset = 0;
      let result;
      let attempts = 0;
      while (offset < file.size) {
        const end = Math.min(offset + chunkSize, file.size);
        try {
          const uploaded = await uploadVideoChunk({ url: session.uploadUrl, file, start: offset, end });
          if (uploaded.range) offset = Number(uploaded.range.match(/-(\d+)$/)?.[1] || end - 1) + 1;
          else offset = end;
          const uploadResult = typeof uploaded.result === "string" ? JSON.parse(uploaded.result || "null") : uploaded.result;
          if (uploadResult?.id) result = uploadResult;
          attempts = 0;
        } catch (error) {
          if (error.message.includes("cancelled") || attempts >= 4) throw error;
          attempts += 1;
          await new Promise((resolve) => setTimeout(resolve, 700 * (2 ** attempts)));
          const { data: probe } = await api.post("/api/integrations/youtube/upload-status", { uploadUrl: session.uploadUrl, fileSize: file.size });
          if (probe.status === 200 || probe.status === 201) {
            result = typeof probe.result === "string" ? JSON.parse(probe.result) : probe.result;
            offset = file.size;
          } else {
            const range = probe.range;
            offset = range ? Number(range.match(/-(\d+)$/)?.[1] || -1) + 1 : 0;
          }
        }
      }
      setYoutubeUploadProgress(100);
      const videoId = result?.id;
      let thumbnailNotice = "";
      if (videoId && selectedThumbnail) {
        try {
          await uploadYoutubeThumbnail({ videoId, file: selectedThumbnail });
        } catch (error) {
          thumbnailNotice = ` ${error.message}`;
        }
      }
      setPendingApproval(null);
      clearSelectedImage();
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
      setThumbnailPreview("");
      setSelectedThumbnail(null);
      setMessages((previous) => [...previous, {
        role: "assistant",
        content: videoId ? `Published **${pendingApproval.title}** to YouTube. [Open video](https://www.youtube.com/watch?v=${videoId}).${thumbnailNotice}` : `The video was uploaded to YouTube. Check your channel to confirm processing.${thumbnailNotice}`,
      }]);
    } catch (error) {
      setChatError(error?.response?.data?.message || error.message || "YouTube upload failed. Your video remains on this device; try again.");
    } finally {
      setApprovalLoading(false);
    }
  };

  const confirmDeleteYoutubeVideo = async () => {
    if (pendingApproval?.type !== "youtube_delete_confirm" || approvalLoading) return;
    setApprovalLoading(true);
    setChatError("");
    try {
      const { data } = await api.post("/api/integrations/youtube/delete-video", { videoId: pendingApproval.video.id });
      setPendingApproval(null);
      setMessages((previous) => [...previous, { role: "assistant", content: `Deleted **${data.title}** from YouTube. This action can’t be undone.` }]);
    } catch (error) {
      setChatError(error?.response?.data?.message || "Could not delete that YouTube video.");
    } finally {
      setApprovalLoading(false);
    }
  };

  const handleThumbnailSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setChatError("Choose a JPEG or PNG thumbnail.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setChatError("YouTube thumbnails must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    setSelectedThumbnail(file);
    setThumbnailPreview(URL.createObjectURL(file));
    setChatError("");
  };

  const handleNewChat = () => {
    if (chatLoading || approvalLoading || pendingApproval) return;
    setMessages([]);
    setThreadId(null);
    setPrompt("");
    setSelectedServiceIds(servicesForAgent(selectedAgent, connectedServiceIds));
    setCapabilitySelectionTouched(false);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setChatError("");
    clearSelectedImage();
  };

  const handleLogout = async () => {
    if (logoutLoading) return;
    try {
      setLogoutLoading(true);
      setChatError("");
      await logoutApi();
      dispatch(clearUser());
      navigate("/login", { replace: true });
    } catch (error) {
      setChatError(error?.response?.data?.message || "Logout failed. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  const firstName = currentUser?.name?.split(" ")[0] || "there";
  const isBusy = chatLoading || approvalLoading || logoutLoading || imageUploading;
  const effectiveSelectedServiceIds = selectedAgent && !capabilitySelectionTouched
    ? servicesForAgent(selectedAgent, connectedServiceIds)
    : selectedServiceIds;
  const toggleService = (serviceId) => {
    setCapabilitySelectionTouched(true);
    setSelectedServiceIds((current) => {
      const base = selectedAgent && !capabilitySelectionTouched
        ? servicesForAgent(selectedAgent, connectedServiceIds)
        : current;
      return base.includes(serviceId)
        ? base.filter((id) => id !== serviceId)
        : [...base, serviceId];
    });
  };
  const chooseAgent = (agent) => {
    setSelectedAgent(agent);
    setSelectedServiceIds(servicesForAgent(agent, connectedServiceIds));
    setCapabilitySelectionTouched(false);
    setMessages([]);
    setThreadId(null);
    setPendingApproval(null);
    setEditingEmail(false);
    setPrompt("");
    setChatError("");
    clearSelectedImage();
  };

  const renderApprovalDetails = () => {
    if (!pendingApproval) return null;
    if (pendingApproval.type === "youtube_delete_choose") {
      return <div className="space-y-2 rounded-xl border border-[#e9dfd5] bg-[#f2ece5] p-3.5">
        {pendingApproval.videos.map((video) => <div key={video.id} className="flex items-center gap-3 rounded-lg bg-[#fffdfa] p-2.5">
          {video.thumbnail && <img src={video.thumbnail} alt="" className="aspect-video w-24 rounded-md object-cover" />}
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{video.title}</p><p className="text-xs text-[#76695f]">{video.publishedAt ? new Date(video.publishedAt).toLocaleDateString() : "Publication date unavailable"}</p></div>
          <Button type="button" variant="outline" disabled={approvalLoading} onClick={() => setPendingApproval({ type: "youtube_delete_confirm", video })} className="shrink-0 rounded-lg text-red-700">Select</Button>
        </div>)}
      </div>;
    }
    if (pendingApproval.type === "youtube_delete_confirm") {
      return <div className="space-y-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3.5">
        {pendingApproval.video.thumbnail && <img src={pendingApproval.video.thumbnail} alt="Selected YouTube video" className="aspect-video max-h-48 rounded-lg object-cover" />}
        <p className="text-sm font-semibold">{pendingApproval.video.title}</p>
        <p className="text-sm text-red-800">This permanently deletes the video from your YouTube channel. This can’t be undone.</p>
      </div>;
    }
    if (pendingApproval.type === "youtube") {
      const field = "mt-1 w-full rounded-lg border border-[#e5d9cd] bg-[#fffdfa] px-3 py-2 text-sm text-[#352d28] outline-none focus:border-[#b8735e]";
      return <div className="space-y-4 rounded-xl border border-[#e9dfd5] bg-[#f2ece5] p-3.5">
        <div className="flex items-center gap-3 rounded-lg bg-[#fffdfa] p-3"><video src={imagePreview || undefined} className="h-20 w-32 rounded-md bg-black object-cover" muted playsInline /><div className="min-w-0"><p className="truncate text-sm font-medium">{pendingApproval.video.name}</p><p className="text-xs text-[#76695f]">{(pendingApproval.video.size / (1024 * 1024)).toFixed(1)} MB · Uploads directly from this browser to YouTube</p></div></div>
        <label className="block text-xs text-[#76695f]">Title<input maxLength={100} value={pendingApproval.title} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, title: event.target.value }))} className={field} /></label>
        <label className="block text-xs text-[#76695f]">Description<textarea maxLength={5000} rows={4} value={pendingApproval.description} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, description: event.target.value }))} className={`${field} resize-y`} /></label>
        <label className="block text-xs text-[#76695f]">Tags <span className="opacity-70">(comma separated)</span><input value={pendingApproval.tags} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, tags: event.target.value }))} className={field} placeholder="AI, tutorials, LangGraph" /></label>
        <div className="space-y-2"><p className="text-xs text-[#76695f]">Thumbnail <span className="opacity-70">(optional)</span></p><div className="flex items-center gap-3">{thumbnailPreview ? <img src={thumbnailPreview} alt="YouTube thumbnail preview" className="aspect-video w-32 rounded-lg border border-[#e5d9cd] object-cover" /> : <div className="flex aspect-video w-32 items-center justify-center rounded-lg border border-dashed border-[#cda18d] bg-[#fffdfa] text-xs text-[#9b8678]">No thumbnail</div>}<div><input ref={thumbnailInputRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={handleThumbnailSelect} /><Button type="button" variant="outline" disabled={approvalLoading} onClick={() => thumbnailInputRef.current?.click()} className="rounded-lg">{thumbnailPreview ? "Change thumbnail" : "Choose thumbnail"}</Button><p className="mt-1 text-[11px] text-[#76695f]">JPEG or PNG, up to 2 MB. Sent directly to YouTube.</p></div></div></div>
        <div className="grid grid-cols-2 gap-3"><label className="block text-xs text-[#76695f]">Category<select value={pendingApproval.categoryId} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, categoryId: event.target.value }))} className={field}><option value="27">Education</option><option value="28">Science &amp; Technology</option><option value="22">People &amp; Blogs</option><option value="20">Gaming</option></select></label><label className="block text-xs text-[#76695f]">Visibility<select value={pendingApproval.privacyStatus} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, privacyStatus: event.target.value }))} className={field}><option value="public">Public</option><option value="unlisted">Unlisted</option><option value="private">Private</option></select></label></div>
        {approvalLoading && <div aria-live="polite" className="space-y-1"><div className="flex justify-between text-xs text-[#76695f]"><span>Uploading directly to YouTube</span><span>{youtubeUploadProgress}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#e5d9cd]"><div className="h-full rounded-full bg-[#a35e49] transition-[width] duration-200" style={{ width: `${youtubeUploadProgress}%` }} /></div></div>}
      </div>;
    }
    if (pendingApproval.type === "email") {
      return (
        <div className="space-y-3 rounded-xl border border-[#e9dfd5] bg-[#f2ece5] p-3.5">
          <label className="block text-xs text-[#76695f]">To<input type="email" required value={pendingApproval.email.to} readOnly={!editingEmail} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, email: { ...current.email, to: event.target.value } }))} className="mt-1 w-full rounded-lg border border-[#e5d9cd] bg-[#fffdfa] px-3 py-2 text-sm text-[#352d28] outline-none read-only:bg-[#f7f3ee] focus:border-[#b8735e]" /></label>
          <label className="block text-xs text-[#76695f]">Subject<input required value={pendingApproval.email.subject} readOnly={!editingEmail} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, email: { ...current.email, subject: event.target.value } }))} className="mt-1 w-full rounded-lg border border-[#e5d9cd] bg-[#fffdfa] px-3 py-2 text-sm text-[#352d28] outline-none read-only:bg-[#f7f3ee] focus:border-[#b8735e]" /></label>
          <label className="block text-xs text-[#76695f]">Message<textarea required rows={6} value={pendingApproval.email.body} readOnly={!editingEmail} disabled={approvalLoading} onChange={(event) => setPendingApproval((current) => ({ ...current, email: { ...current.email, body: event.target.value } }))} className="mt-1 w-full resize-y rounded-lg border border-[#e5d9cd] bg-[#fffdfa] px-3 py-2 text-sm leading-6 text-[#352d28] outline-none read-only:bg-[#f7f3ee] focus:border-[#b8735e]" /></label>
        </div>
      );
    }
    if (pendingApproval.type === "calendar") {
      const event = pendingApproval.event;
      return (
        <div className="space-y-3 rounded-xl border border-[#e9dfd5] bg-[#f2ece5] p-3.5">
          <div><p className="mb-1 text-xs text-[#76695f]">Event title</p><p className="text-sm font-medium">{event.summary || "Untitled event"}</p></div>
          {event.description && <div><p className="mb-1 text-xs text-[#76695f]">Description</p><p className="whitespace-pre-wrap text-sm text-[#5f5148]">{event.description}</p></div>}
          <div><p className="mb-1 text-xs text-[#76695f]">Start</p><p className="flex items-center gap-2 text-sm"><CalendarDays size={15} />{event.startDateTime ? new Date(event.startDateTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: event.timeZone }) : "Not provided"}</p></div>
          <div><p className="mb-1 text-xs text-[#76695f]">End</p><p className="flex items-center gap-2 text-sm"><Clock size={15} />{event.endDateTime ? new Date(event.endDateTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: event.timeZone }) : "Not provided"}</p></div>
          <p className="text-xs text-[#76695f]">Timezone: {event.timeZone}</p>
        </div>
      );
    }
    return (
      <div className="space-y-3 rounded-xl border border-[#e9dfd5] bg-[#f2ece5] p-3.5">
        {pendingApproval.imageUrl && (
          <img src={pendingApproval.imageUrl} alt="Instagram post preview" className="max-h-72 w-full rounded-lg object-contain" />
        )}
        <div>
          <p className="mb-1 text-xs text-[#76695f]">Caption</p>
          <p className="whitespace-pre-wrap break-words text-sm text-[#493d35]">{pendingApproval.caption || "No caption provided"}</p>
        </div>
        {pendingApproval.topic && <p className="text-xs text-[#706258]">Topic: {pendingApproval.topic}</p>}
        {pendingApproval.hashtags.length > 0 && <p className="break-words text-sm text-[#a35e49]">{pendingApproval.hashtags.map((tag) => tag.startsWith("#") ? tag : `#${tag}`).join(" ")}</p>}
        {pendingApproval.imageUrl && <a href={pendingApproval.imageUrl} target="_blank" rel="noreferrer" className="break-all text-xs text-blue-300 underline">Open image URL</a>}
      </div>
    );
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#f7f3ed] text-[#352d28]">
      <a href="#chat-main" className="sr-only z-50 rounded-lg bg-[#fffdfa] px-4 py-2 text-sm text-[#352d28] focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:ring-2 focus:ring-[#a35e49]">Skip to chat</a>
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-[#e8dfd5] bg-[#fbf8f3]/90 px-4 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-auto w-[104px] sm:w-[124px]" />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {[["Chat", "/", Workflow], ["Agents", "/agents", Bot], ["Integrations", "/integrations", Plus], ["Usage", "/pricing", Coins]].map(([label, href, Icon]) => <Link key={href} to={href} aria-current={href === "/" ? "page" : undefined} className={`relative flex h-9 items-center gap-2 rounded-lg px-3 text-xs transition-colors ${href === "/" ? "text-[#89513f] after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-[#bc927e]" : "text-[#665a51] hover:bg-[#f4ede5] hover:text-[#352d28]"}`}><Icon size={15} />{label}</Link>)}
          </nav>
          <div className="flex items-center gap-2.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" aria-label="Open menu" className={iconBtn}><Menu size={16} /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={`w-56 ${menuContent}`}>
                <DropdownMenuItem asChild className={menuItem}><Link to="/agents" className="flex items-center gap-2.5 py-2.5"><Bot size={16} />My agents</Link></DropdownMenuItem>
                <DropdownMenuSeparator className={menuSeparator} />
                <DropdownMenuItem asChild className={menuItem}><Link to="/agents/new" className="flex items-center gap-2.5 py-2.5"><Plus size={16} />Create new agent</Link></DropdownMenuItem>
                <DropdownMenuSeparator className={menuSeparator} />
                <DropdownMenuItem  className={`gap-2.5 py-2.5  ${menuItem}`}><Link to="/integrations" className="flex items-center gap-2.5 py-2.5"><Settings size={16} />Integrations </Link></DropdownMenuItem>
                <DropdownMenuSeparator className={menuSeparator} />
<DropdownMenuItem asChild className={menuItem}>
  <Link to="/pricing" className="flex items-center gap-2.5 py-2.5">
    <Coins size={16} />
    Pricing
  </Link>
</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Open profile menu" className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-[#e5d9cd] bg-[#f4eee6]">
                  {currentUser?.profilePicture ? <img src={currentUser.profilePicture} alt="Profile" referrerPolicy="no-referrer" className="size-full object-cover" /> : <UserRound size={17} className="text-[#5f5148]" />}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={`w-64 ${menuContent}`}>
                <DropdownMenuItem asChild className={`${menuItem} cursor-pointer`}>
  <Link
    to="/pricing"
    className="flex items-center justify-between gap-3 py-2.5"
  >
    <span className="flex items-center gap-2.5">
      <Coins size={16} className="text-[#a35e49]" />
      <span className="text-sm">Credits</span>
    </span>
 
    <span className="flex items-center gap-2">
      <span className="rounded-full bg-[#eee5db] px-2.5 py-0.5 text-xs font-medium text-[#352d28]">
        {Number(currentUser?.credits ?? 0).toLocaleString("en-IN")}
      </span>
      <span className="text-[11px] text-[#76695f]">Buy more</span>
    </span>
  </Link>
</DropdownMenuItem>
<DropdownMenuSeparator className={menuSeparator} />
                <div className="flex items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{currentUser?.name || "User"}</p><p className="truncate text-xs text-[#76695f]">{currentUser?.email || ""}</p></div>
                </div>
                <DropdownMenuSeparator className={menuSeparator} />
                <DropdownMenuItem onClick={(event) => { event.preventDefault(); handleLogout(); }} disabled={logoutLoading} className="cursor-pointer gap-2.5 rounded-xl py-2.5 text-red-400 focus:bg-red-500/10 focus:text-red-400"><LogOut size={16} />{logoutLoading ? "Logging out..." : "Logout"}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="chat-main" className={`flex min-h-0 flex-1 flex-col ${messages.length === 0 ? "justify-center" : ""}`}>
          <section className={`flex min-h-0 flex-1 flex-col ${messages.length === 0 ? "flex-none" : ""}`}>
            <div className={`min-h-0 flex-1 overflow-y-auto ${messages.length === 0 ? "flex-none overflow-visible" : ""} ${hideScrollbar}`}>
              <div className={`mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-5 sm:px-8 sm:py-7 ${messages.length === 0 ? "min-h-0" : "min-h-full"}`}>
                {messages.length === 0 && (
                  <div className="home-hero flex flex-1 flex-col items-center justify-start pt-2 text-center sm:pt-5">
                    <BrandLogo className="mb-4 h-auto w-[88px] sm:w-[100px]" />
                    <p className="text-[13px] text-[#806c60]">Good to see you, {firstName}</p>
                    <h1 className="mt-2 max-w-2xl text-balance font-[Georgia,serif] text-[clamp(2.25rem,5vw,3.65rem)] font-normal leading-[1.08] tracking-[-0.045em] text-[#352d28]">What would you like AInode to do?</h1>
                    <p className="mt-3 max-w-md text-[13px] leading-6 text-[#74665c]">Ask anything, or choose connected tools for a task.</p>
                  </div>
                )}

                {messages.map((message, index) => (
                  <ChatMessage key={`${message.role}-${index}`} message={message} />
                ))}

                {pendingApproval && (
                  <div className={`rounded-2xl p-4 ${darkPanel}`}>
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-[#f1e4da]">
                        {pendingApproval.type.startsWith("youtube") ? <FaYoutube className="size-5 text-red-500" /> : pendingApproval.type === "calendar" ? <CalendarDays className="size-5 text-[#a35e49]" /> : pendingApproval.type === "instagram" ? <ImagePlus className="size-5 text-pink-400" /> : <Mail className="size-5 text-amber-400" />}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold">{pendingApproval.type === "youtube" ? "Publish to YouTube" : pendingApproval.type === "youtube_delete_choose" ? "Choose a YouTube video" : pendingApproval.type === "youtube_delete_confirm" ? "Confirm permanent deletion" : pendingApproval.type === "calendar" ? "Review calendar event" : pendingApproval.type === "instagram" ? "Review Instagram post" : "Ready to send"}</h3>
                        <p className="text-xs text-[#706258]">{pendingApproval.type === "youtube" ? "AI drafted these details from your request and filename. Edit anything before publishing; video and thumbnail upload directly from this browser to YouTube." : pendingApproval.type.startsWith("youtube_delete") ? "Deletion requires your confirmation." : pendingApproval.type === "instagram" ? "Review the image and caption before publishing." : pendingApproval.type === "calendar" ? "Review the event before creating it." : "Check the recipient, subject, and message before sending."}</p>
                      </div>
                    </div>
                    {renderApprovalDetails()}
                    <div className="mt-4 flex justify-end gap-2">
                      {pendingApproval.type === "youtube" ? <><Button type="button" variant="outline" disabled={approvalLoading} onClick={() => { setPendingApproval(null); setYoutubeUploadProgress(0); if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview); setThumbnailPreview(""); setSelectedThumbnail(null); }} className="rounded-xl">Cancel</Button><Button type="button" disabled={approvalLoading || !pendingApproval.title.trim()} onClick={publishYoutubeVideo} className={whiteBtn}><FaYoutube className="mr-2 size-4 text-red-500" />{approvalLoading ? "Uploading..." : "Publish to YouTube"}</Button></> : pendingApproval.type === "youtube_delete_choose" ? <Button type="button" variant="outline" onClick={() => setPendingApproval(null)} className="rounded-xl">Cancel</Button> : pendingApproval.type === "youtube_delete_confirm" ? <><Button type="button" variant="outline" disabled={approvalLoading} onClick={() => setPendingApproval(null)} className="rounded-xl">Cancel</Button><Button type="button" disabled={approvalLoading} onClick={confirmDeleteYoutubeVideo} className="rounded-xl bg-red-700 text-white hover:bg-red-800"><Trash2 className="mr-2 size-4" />{approvalLoading ? "Deleting..." : "Delete permanently"}</Button></> : <>
                      {pendingApproval.type === "email" && <Button type="button" variant="outline" disabled={approvalLoading} onClick={() => setEditingEmail((value) => !value)} className="rounded-xl border-[#e5d9cd] bg-transparent text-[#5f5148] hover:bg-[#eee5db]">{editingEmail ? "Done editing" : "Edit email"}</Button>}
                      <Button type="button" variant="outline" disabled={approvalLoading} onClick={() => handleApproval(false)} className="rounded-xl border-red-500/25 bg-transparent text-red-400 hover:bg-red-500/10 hover:text-red-300"><X className="mr-2 size-4" />{approvalLoading ? "Processing..." : "Reject"}</Button>
                      <Button type="button" disabled={approvalLoading} onClick={() => handleApproval(true)} className={whiteBtn}><Check className="mr-2 size-4" />{approvalLoading ? "Processing..." : pendingApproval.type === "calendar" ? "Approve & Create" : pendingApproval.type === "instagram" ? "Approve & Publish" : "Approve & Send"}</Button>
                      </>}
                    </div>
                  </div>
                )}

                {chatLoading && <div className="flex items-center gap-3"><BrandLogo className="h-auto w-[76px] animate-pulse" alt="AInode is working" /><div className="text-sm text-[#706258]">{imageUploading ? "Uploading image to Cloudinary..." : "AInode is thinking..."}</div></div>}
                {(chatError || agentsError) && <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-300">{chatError || agentsError}</div>}
              </div>
            </div>

            <div className="z-20 w-full shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-4">
              <form onSubmit={handleSubmit} className={`composer-arrive mx-auto w-full max-w-3xl rounded-[16px] border border-[#e1d4c8] bg-[#fffdfa] p-2.5 shadow-[0_8px_24px_rgba(83,57,40,0.06)] transition-[border-color,box-shadow] duration-200 focus-within:border-[#b8735e] focus-within:shadow-[0_10px_28px_rgba(83,57,40,0.08)] ${messages.length === 0 ? "" : "chat-composer-active"}`}>
                {imagePreview && (
                  <div className="mb-3 flex items-start gap-3 rounded-xl border border-[#e5d9cd] bg-[#f2ece5] p-2.5">
                    {selectedVideo ? <video src={imagePreview} aria-label="Selected video preview" className="size-20 rounded-lg bg-black object-cover" muted /> : <img src={imagePreview} alt="Selected upload preview" className="size-20 rounded-lg object-cover" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-[#5f5148]">{selectedVideo?.name || selectedImage?.name}</p>
                      <p className="mt-1 text-[11px] text-[#76695f]">{selectedVideo ? "Video stays on this device until direct YouTube upload." : uploadedImage ? "Uploaded to Cloudinary" : "Will upload to Cloudinary when sent"}</p>
                      {!selectedVideo && <input value={imageDescription} onChange={(e) => setImageDescription(e.target.value)} placeholder="Image description (optional)" className="mt-2 w-full border-b border-[#e5d9cd] bg-transparent py-1 text-xs text-[#352d28] outline-none placeholder:text-[#76695f]" />}
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove image" onClick={clearSelectedImage} className="size-8 text-[#706258] hover:text-red-400"><Trash2 size={15} /></Button>
                  </div>
                )}
                <Textarea ref={textareaRef} aria-label="Task for AInode" value={prompt} onChange={handlePromptChange} onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }} placeholder={selectedAgent ? `Message ${selectedAgent.name}...` : "Ask AInode to do something..."} disabled={isBusy || Boolean(pendingApproval)} rows={1} className={`min-h-10 max-h-44 resize-none border-0 !bg-transparent px-2 py-2 text-[15px] leading-6 text-[#352d28] shadow-none placeholder:text-[#76695f] focus-visible:ring-0 ${hideScrollbar}`} />
                <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleImageSelect} />
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button type="button" variant="ghost" aria-label="Attach image" title="Attach image" disabled={isBusy || Boolean(pendingApproval)} onClick={() => fileInputRef.current?.click()} className="size-8 rounded-lg text-[#5f5148] hover:bg-[#eee5db] hover:text-[#352d28]"><ImagePlus size={17} /></Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button type="button" variant="ghost" disabled={isBusy || Boolean(pendingApproval)} className="h-8 max-w-48 gap-2 rounded-lg border border-[#e5d9cd] bg-[#f4eee6] px-2.5 text-xs text-[#5f5148] hover:bg-[#eee5db] hover:text-[#352d28]"><Bot size={14} className="shrink-0" /><span className="truncate">{loading ? "Loading agents..." : selectedAgent?.name || "General assistant"}</span><ChevronDown size={12} /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="start" side="top" className={`mb-2 w-60 ${menuContent}`}>
                        {loading && <DropdownMenuItem disabled className={menuItem}>Loading agents...</DropdownMenuItem>}
                        {!loading && <DropdownMenuItem onClick={() => chooseAgent(null)} className={`cursor-pointer gap-2 ${menuItem}`}><Bot size={15} className="shrink-0 text-[#a35e49]" /><span>General assistant</span>{!selectedAgent && <Check size={13} className="ml-auto text-[#a35e49]" />}</DropdownMenuItem>}
                        {!loading && !agents.length && <DropdownMenuItem disabled className={menuItem}>No saved agents yet</DropdownMenuItem>}
                        {agents.map((agent) => {
                          const id = String(agent._id ?? agent.id);
                          const selectedId = String(selectedAgent?._id ?? selectedAgent?.id ?? "");
                          return <DropdownMenuItem key={id} onClick={() => chooseAgent(agent)} className={`cursor-pointer gap-2 ${menuItem}`}><Bot size={15} className="shrink-0 text-[#a35e49]" /><span className="truncate">{agent.name}</span>{selectedId === id && <Check size={13} className="ml-auto text-[#a35e49]" />}</DropdownMenuItem>;
                        })}
                        <DropdownMenuSeparator className={menuSeparator} />
                        <DropdownMenuItem asChild className={menuItem}><Link to="/agents/new" className="flex items-center gap-2"><Plus size={15} />Create new agent</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild className={menuItem}><Link to="/agents" className="flex items-center gap-2"><Settings size={15} />Manage agents</Link></DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="ghost" disabled={isBusy || Boolean(pendingApproval)} onClick={handleNewChat} className="h-8 rounded-lg px-3 text-xs text-[#706258] hover:bg-[#eee5db] hover:text-[#352d28]">New chat</Button>
                    <Button type="submit" size="icon" disabled={isBusy || Boolean(pendingApproval) || (!prompt.trim() && !selectedImage && !selectedVideo)} aria-label="Send message" className="size-9 shrink-0 rounded-xl border-0 bg-[#a35e49] text-white hover:bg-[#874a38] disabled:bg-[#eee5db] disabled:text-[#76695f]"><ArrowUp size={17} /></Button>
                  </div>
                </div>
              </form>
              <div className="mx-auto w-full max-w-3xl">
                <ConnectedServiceSelector
                  connectedServiceIds={connectedServiceIds}
                  selectedServiceIds={effectiveSelectedServiceIds}
                  onToggle={toggleService}
                  disabled={isBusy || Boolean(pendingApproval)}
                  loading={integrationsLoading}
                />
              </div>
              <p className="mx-auto mt-2 w-full max-w-3xl text-center text-[10px] text-[#76695f]">AInode can make mistakes. Verify important information.</p>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
