import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import api from "@/api";

const UploadContext = createContext(null);
const CHUNK_SIZE = 8 * 1024 * 1024;
const sleep = (ms, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new DOMException("Upload paused", "AbortError")); }, { once: true });
});

function parseRange(range) {
  const match = range?.match(/-(\d+)$/);
  return match ? Number(match[1]) + 1 : 0;
}

function request(url, { method = "PUT", body = null, headers = {}, signal, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value));
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded);
    xhr.onload = () => resolve({ status: xhr.status, range: xhr.getResponseHeader("Range"), text: xhr.responseText });
    xhr.onerror = () => reject(new Error("Network error while contacting YouTube."));
    xhr.onabort = () => reject(new DOMException("Upload paused", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}

export function UploadProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const jobsRef = useRef(new Map());
  const controllers = useRef(new Map());
  const patchJob = useCallback((id, patch) => setJobs((items) => items.map((job) => job.id === id ? { ...job, ...patch } : job)), []);

  const runJob = useCallback(async (id) => {
    const job = jobsRef.current.get(id);
    if (!job) return;
    const controller = new AbortController();
    controllers.current.set(id, controller);
    patchJob(id, { status: "uploading", errorMessage: "" });
    try {
      const resumingSession = Boolean(job.uploadUrl);
      let uploadUrl = job.uploadUrl;
      if (!uploadUrl) {
        patchJob(id, { status: "initializing" });
        const { data } = await api.post("/api/youtube/upload-session", {
          title: job.metadata.title, description: job.metadata.description, tags: job.metadata.tags,
          privacyStatus: job.metadata.privacyStatus, categoryId: job.metadata.categoryId,
          mimeType: job.file.type || "video/*", fileSize: job.file.size,
        }, { signal: controller.signal });
        uploadUrl = data.uploadUrl;
        job.uploadUrl = uploadUrl;
      }
      let offset = job.uploadedBytes || 0;
      if (resumingSession) {
        const probe = await request(uploadUrl, { body: null, signal: controller.signal, headers: { "Content-Range": `bytes */${job.file.size}` } });
        if (probe.status === 200 || probe.status === 201) {
          const result = JSON.parse(probe.text || "{}");
          if (!result.id) throw new Error("YouTube completed the upload but returned no video ID.");
          if (job.metadata.thumbnail) await api.post("/api/integrations/youtube/thumbnail", job.metadata.thumbnail, { params: { videoId: result.id }, headers: { "Content-Type": job.metadata.thumbnail.type } });
          patchJob(id, { status: "completed", uploadedBytes: job.file.size, percentage: 100, videoUrl: `https://youtu.be/${result.id}`, videoId: result.id });
          return;
        }
        if (probe.status !== 308) throw new Error(`Could not resume YouTube upload (HTTP ${probe.status}).`);
        offset = parseRange(probe.range);
        job.uploadedBytes = offset;
        patchJob(id, { uploadedBytes: offset, percentage: Math.floor(offset / job.file.size * 100) });
      }
      let retries = 0;
      while (offset < job.file.size) {
        if (controller.signal.aborted) throw new DOMException("Upload paused", "AbortError");
        const endExclusive = Math.min(offset + CHUNK_SIZE, job.file.size);
        try {
          const response = await request(uploadUrl, {
            body: job.file.slice(offset, endExclusive), signal: controller.signal,
            headers: { "Content-Type": job.file.type || "video/*", "Content-Range": `bytes ${offset}-${endExclusive - 1}/${job.file.size}` },
            onProgress: (loaded) => {
              const uploadedBytes = Math.max(offset, Math.min(job.file.size, offset + loaded));
              patchJob(id, { uploadedBytes, percentage: Math.floor(uploadedBytes / job.file.size * 100) });
            },
          });
          if (response.status === 200 || response.status === 201) {
            const result = JSON.parse(response.text || "{}");
            const videoId = result.id;
            if (!videoId) throw new Error("YouTube finished the upload but returned no video ID.");
            if (job.metadata.thumbnail) await api.post("/api/integrations/youtube/thumbnail", job.metadata.thumbnail, { params: { videoId }, headers: { "Content-Type": job.metadata.thumbnail.type } });
            patchJob(id, { status: "completed", uploadedBytes: job.file.size, percentage: 100, videoUrl: `https://youtu.be/${videoId}`, videoId });
            return;
          }
          if (response.status !== 308) {
            const error = new Error(`YouTube upload failed (HTTP ${response.status}).`);
            error.status = response.status;
            throw error;
          }
          offset = response.range ? parseRange(response.range) : endExclusive;
          job.uploadedBytes = offset;
          patchJob(id, { uploadedBytes: offset, percentage: Math.floor(offset / job.file.size * 100) });
          retries = 0;
        } catch (error) {
          if (controller.signal.aborted || error.name === "AbortError") throw error;
          if (error.status && error.status < 500) throw error;
          if (++retries > 6) throw error;
          await sleep(Math.min(1000 * (2 ** (retries - 1)), 30000), controller.signal);
          const probe = await request(uploadUrl, { body: null, signal: controller.signal, headers: { "Content-Range": `bytes */${job.file.size}` } });
          if (probe.status === 200 || probe.status === 201) {
            const result = JSON.parse(probe.text || "{}");
            if (!result.id) throw new Error("YouTube completed the upload but returned no video ID.");
            if (job.metadata.thumbnail) await api.post("/api/integrations/youtube/thumbnail", job.metadata.thumbnail, { params: { videoId: result.id }, headers: { "Content-Type": job.metadata.thumbnail.type } });
            patchJob(id, { status: "completed", uploadedBytes: job.file.size, percentage: 100, videoUrl: `https://youtu.be/${result.id}`, videoId: result.id });
            return;
          }
          if (probe.status !== 308) throw error;
          offset = parseRange(probe.range);
          job.uploadedBytes = offset;
          patchJob(id, { uploadedBytes: offset, percentage: Math.floor(offset / job.file.size * 100) });
        }
      }
    } catch (error) {
      if (controller.signal.aborted || error.name === "AbortError") patchJob(id, { status: "paused" });
      else patchJob(id, { status: "error", errorMessage: error?.response?.data?.message || error.message || "Upload failed." });
    } finally {
      controllers.current.delete(id);
    }
  }, [patchJob]);

  const enqueue = useCallback((file, metadata) => {
    const id = crypto.randomUUID();
    const job = { id, file, metadata, name: file.name, uploadUrl: "", uploadedBytes: 0, totalBytes: file.size, percentage: 0, status: "initializing", videoUrl: "", errorMessage: "" };
    jobsRef.current.set(id, job);
    setJobs((items) => [...items, job]);
    void runJob(id);
    return id;
  }, [runJob]);
  const pause = useCallback((id) => controllers.current.get(id)?.abort(), []);
  const resume = useCallback((id) => { const job = jobsRef.current.get(id); if (job) void runJob(id); }, [runJob]);
  const cancel = useCallback((id) => { controllers.current.get(id)?.abort(); jobsRef.current.delete(id); setJobs((items) => items.filter((job) => job.id !== id)); }, []);
  const dismiss = useCallback((id) => { jobsRef.current.delete(id); setJobs((items) => items.filter((job) => job.id !== id)); }, []);

  const value = useMemo(() => ({ jobs, enqueue, pause, resume, cancel, dismiss }), [jobs, enqueue, pause, resume, cancel, dismiss]);
  return <UploadContext.Provider value={value}>{children}</UploadContext.Provider>;
}

export function useUploads() {
  const context = useContext(UploadContext);
  if (!context) throw new Error("useUploads must be used within UploadProvider.");
  return context;
}
