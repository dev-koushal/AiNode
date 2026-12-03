import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Pause, Play, X } from "lucide-react";
import { useUploads } from "@/components/UploadProvider";

function formatBytes(bytes) {
  const gb = 1024 ** 3;
  return bytes >= gb ? `${(bytes / gb).toFixed(1)} GB` : `${Math.max(0, bytes / (1024 ** 2)).toFixed(0)} MB`;
}

export default function UploadCapsule() {
  const { jobs, pause, resume, cancel, dismiss } = useUploads();
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState("");
  if (!jobs.length) return null;
  const active = jobs.filter((job) => ["initializing", "uploading", "paused"].includes(job.status));
  const featured = active[0] || jobs[jobs.length - 1];

  const copyLink = async (job) => {
    await navigator.clipboard?.writeText(job.videoUrl);
    setCopied(job.id);
    setTimeout(() => setCopied(""), 1500);
  };

  return <aside className="pointer-events-none fixed bottom-5 right-5 z-[70] flex max-w-[calc(100vw-2.5rem)] flex-col items-end gap-2 sm:bottom-6 sm:right-6" aria-label="Video uploads">
    {expanded && <section className="pointer-events-auto max-h-[min(70vh,34rem)] w-[min(25rem,calc(100vw-2.5rem))] overflow-y-auto rounded-2xl border border-[#e5d9cd] bg-[#fffdfa] p-3 text-[#352d28] shadow-2xl shadow-[#533928]/20">
      <header className="mb-2 flex items-center justify-between px-1"><strong className="text-sm">Video uploads</strong><button className="rounded-md p-1 text-[#76695f] hover:bg-[#f4eee6]" onClick={() => setExpanded(false)} aria-label="Collapse uploads"><ChevronDown size={17} /></button></header>
      <div className="space-y-2">
        {jobs.map((job) => <article key={job.id} className="rounded-xl border border-[#eee5db] bg-white p-3">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-xs font-semibold">{job.name}</p><p className="mt-1 text-[11px] text-[#76695f]">{job.status === "completed" ? <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><Check size={12} /> Complete</span> : job.status === "error" ? "Upload needs attention" : `${formatBytes(job.uploadedBytes)} / ${formatBytes(job.totalBytes)} · ${job.percentage}%`}</p></div><span className="shrink-0 text-[11px] text-[#76695f]">{job.status}</span></div>
          {job.status !== "completed" && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#eee5db]"><div className={`h-full rounded-full transition-[width] duration-300 ${job.status === "error" ? "bg-red-500" : "bg-[#a35e49]"}`} style={{ width: `${job.percentage}%` }} /></div>}
          {job.errorMessage && <p className="mt-2 text-xs text-red-700">{job.errorMessage}</p>}
          {job.videoUrl && <div className="mt-2 flex flex-wrap items-center gap-3 text-xs"><a className="font-semibold text-emerald-700 underline underline-offset-2" href={job.videoUrl} target="_blank" rel="noreferrer">Open on YouTube</a><button onClick={() => copyLink(job)} className="inline-flex items-center gap-1 text-[#76695f] hover:text-[#352d28]"><Copy size={12} />{copied === job.id ? "Copied" : "Copy link"}</button></div>}
          <div className="mt-2 flex items-center gap-2">
            {job.status === "uploading" || job.status === "initializing" ? <button className="inline-flex items-center gap-1 rounded-md bg-[#f4eee6] px-2 py-1 text-[11px] hover:bg-[#eee5db]" onClick={() => pause(job.id)}><Pause size={12} />Pause</button> : job.status !== "completed" ? <button className="inline-flex items-center gap-1 rounded-md bg-[#f4eee6] px-2 py-1 text-[11px] hover:bg-[#eee5db]" onClick={() => resume(job.id)}><Play size={12} />{job.status === "error" ? "Retry / Resume" : "Resume"}</button> : null}
            {job.status !== "completed" && <button className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-red-700 hover:bg-red-50" onClick={() => cancel(job.id)}><X size={12} />Cancel</button>}
            {(job.status === "completed" || job.status === "error") && <button className="ml-auto rounded-md px-2 py-1 text-[11px] text-[#76695f] hover:bg-[#f4eee6]" onClick={() => dismiss(job.id)}>Dismiss</button>}
          </div>
        </article>)}
      </div>
    </section>}
    <button className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full border border-[#e5d9cd] bg-[#fffdfa] px-4 py-2.5 text-left text-[#352d28] shadow-xl shadow-[#533928]/15 transition hover:-translate-y-0.5 hover:shadow-2xl" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
      <span className={`size-2 shrink-0 rounded-full ${active.length ? "animate-pulse bg-[#a35e49]" : "bg-emerald-600"}`} />
      <span className="min-w-0"><span className="block truncate text-xs font-semibold">{active.length ? `${active.length} upload${active.length === 1 ? "" : "s"} · ${featured.name}` : "Uploads complete"}</span>{active.length > 0 && <span className="block text-[10px] text-[#76695f]">{featured.percentage}% · {formatBytes(featured.uploadedBytes)} / {formatBytes(featured.totalBytes)}</span>}</span>
      {active.length > 0 && <span className="h-1 w-12 shrink-0 overflow-hidden rounded-full bg-[#eee5db]"><span className="block h-full rounded-full bg-[#a35e49] transition-[width]" style={{ width: `${featured.percentage}%` }} /></span>}
      {expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
    </button>
  </aside>;
}
