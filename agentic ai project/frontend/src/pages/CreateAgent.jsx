import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { ArrowLeft, Bot, CalendarDays, Check, ChevronDown, Code2, ExternalLink, Plus, ScanEye, Search as SearchIcon } from "lucide-react";
import { FaGoogle, FaYoutube } from "react-icons/fa";
import { SiNotion } from "react-icons/si";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createAgentApi } from "@/features/agents/agentApi";
import BrandLogo from "@/components/BrandLogo";
import api from "@/api";
import { agentCapabilityCategories, agentServiceCatalog } from "@/lib/agentCapabilities";

// ---------------- SENSE-STYLE DARK UI ----------------

const darkPanel =
  "border border-[#e5d9cd] bg-[#fffdfa] shadow-[0_12px_32px_rgba(83,57,40,0.07)] backdrop-blur-xl";

const fieldCls =
  "rounded-xl border-[#e5d9cd] bg-[#fffdfa] text-sm text-[#352d28] backdrop-blur-xl placeholder:text-[#76695f] focus-visible:border-[#d2c2b4] focus-visible:ring-0";

const serviceIcons = {
  gmail: FaGoogle,
  googleCalendar: CalendarDays,
  notion: SiNotion,
  youtube: FaYoutube,
  imageAnalysis: ScanEye,
};
const categoryStyles = {
  Communication: "bg-sky-50 text-sky-800",
  Productivity: "bg-violet-50 text-violet-800",
  Social: "bg-pink-50 text-pink-800",
  Developer: "bg-emerald-50 text-emerald-800",
  Search: "bg-amber-50 text-amber-800",
  Other: "bg-[#eee5db] text-[#5f5148]",
};

export default function CreateAgent() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    description: "",
    instructions: "",
    model: "gpt-4.1-mini",
    tools: [],
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [expandedService, setExpandedService] = useState(null);
  const [integrations, setIntegrations] = useState({});

  useEffect(() => {
    let active = true;
    api.get("/api/integrations")
      .then(({ data }) => { if (active) setIntegrations(data.integrations || {}); })
      .catch(() => { if (active) setIntegrations({}); });
    return () => { active = false; };
  }, []);

  const visibleServices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return agentServiceCatalog.filter((service) => {
      if (category !== "All" && service.category !== category) return false;
      if (!query) return true;
      return [service.id === "googleCalendar" ? "Google Calendar" : service.name, service.description, service.category, ...service.capabilities.flatMap((capability) => [capability.name, capability.description])]
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [category, search]);

  const connectedServices = agentServiceCatalog.filter((service) => !service.builtIn && integrations[service.id]?.connected);
  const selectedCapabilityCount = agentServiceCatalog.reduce(
    (total, service) => total + service.capabilities.filter((capability) => form.tools.includes(capability.id)).length,
    0,
  );
  const availableCapabilityCount = agentServiceCatalog.reduce((total, service) => total + service.capabilities.length, 0);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const toggleTool = (toolId) => {
    setForm((previous) => ({
      ...previous,
      tools: previous.tools.includes(toolId)
        ? previous.tools.filter((item) => item !== toolId)
        : [...previous.tools, toolId],
    }));
  };

 
const handleSubmit = async (event) => {
  event.preventDefault();
  setError("");

  if (!form.name.trim() || !form.instructions.trim()) {
    setError("Agent name and instructions are required.");
    return;
  }

  setSaving(true);

  try {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
      model: form.model,
      tools: form.tools,
    };

    await createAgentApi(payload);

    navigate("/agents", {
      replace: true,
      state: {
        successMessage: "Agent created successfully!",
      },
    });
  } catch (error) {
    setError(
      error.response?.data?.message ||
        "Unable to create agent. Please try again."
    );
  } finally {
    setSaving(false);
  }
};

  return (
    <div className="relative min-h-screen bg-[#f7f3ed] text-[#352d28]">
      {/* soft vignette */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
      />

      <div className="relative z-10">
        {/* Header */}
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-auto w-[110px] sm:w-[124px]" />
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl border border-[#e5d9cd] bg-[#f4eee6] px-3 py-2 text-xs text-[#5f5148] transition hover:bg-[#eee5db] hover:text-[#352d28]"
          >
            <ArrowLeft size={14} />
            <span>Back to chat</span>
          </Link>
        </header>

        {/* Form */}
        <main className="mx-auto w-full max-w-2xl px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
          <div className="mb-9">
            <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-white text-zinc-900 shadow-[0_10px_40px_rgba(255,255,255,0.12)]">
              <Bot size={24} />
            </div>

            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Create a specialized assistant
            </h1>

            <p className="mt-2 text-sm text-[#76695f]">
              Save a reusable assistant with its own instructions and default capabilities. For one-off tasks, use general chat and select tools there.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className={`space-y-7 rounded-3xl p-5 sm:p-7 ${darkPanel}`}
          >
            {/* Basic details */}
            <section className="space-y-5">
              <div>
                <label
                  htmlFor="agent-name"
                  className="mb-2 block text-xs font-medium text-[#5f5148]"
                >
                  Agent name <span className="text-[#a35e49]">*</span>
                </label>

                <Input
                  id="agent-name"
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="e.g. Research Assistant"
                  maxLength={100}
                  required
                  className={`h-11 ${fieldCls}`}
                />
              </div>

              <div>
                <label
                  htmlFor="agent-description"
                  className="mb-2 block text-xs font-medium text-[#5f5148]"
                >
                  Description
                </label>

                <Input
                  id="agent-description"
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="What does your agent do?"
                  maxLength={500}
                  className={`h-11 ${fieldCls}`}
                />
              </div>

              <div>
                <label
                  htmlFor="agent-instructions"
                  className="mb-2 block text-xs font-medium text-[#5f5148]"
                >
                  Instructions <span className="text-[#a35e49]">*</span>
                </label>

                <Textarea
                  id="agent-instructions"
                  value={form.instructions}
                  onChange={(event) =>
                    updateField("instructions", event.target.value)
                  }
                  placeholder="You are a helpful AI assistant. Your job is to..."
                  required
                  className={`min-h-40 resize-y leading-6 ${fieldCls}`}
                />
              </div>
            </section>

            {/* Model */}
            <section>
              <label
                htmlFor="agent-model"
                className="mb-2 block text-xs font-medium text-[#5f5148]"
              >
                AI model
              </label>

              <select
                id="agent-model"
                value={form.model}
                onChange={(event) =>
                  updateField("model", event.target.value)
                }
                className="h-11 w-full rounded-xl border border-[#e5d9cd] bg-[#fffdfa] px-3 text-sm text-[#493d35] outline-none transition [color-scheme:light] focus:border-[#d2c2b4] [&>option]:bg-[#1d2026] [&>option]:text-[#493d35]"
              >
                <option value="gpt-4.1-mini">
                  GPT-4.1 mini
                </option>

                <option value="gpt-4.1">
                  GPT-4.1
                </option>

               
              </select>
            </section>

            <section className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-[#352d28]">Choose what this agent can access</h2>
                <p className="mt-1 text-xs text-[#76695f]">Choose services, then enable only the actions you need.</p>
              </div>

              <label className="flex h-10 items-center gap-2.5 rounded-xl border border-[#e5d9cd] bg-[#fffdfa] px-3 focus-within:border-[#b8735e]">
                <SearchIcon size={15} className="text-[#8d7b70]" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search apps & capabilities..." className="min-w-0 flex-1 bg-transparent text-xs text-[#352d28] outline-none placeholder:text-[#9b8678]" />
              </label>

              <div className="flex flex-wrap gap-1.5" aria-label="Filter service categories">
                {agentCapabilityCategories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} className={`rounded-full border px-3 py-1.5 text-[11px] transition ${category === item ? "border-[#a35e49] bg-[#f5e2d8] font-medium text-[#512c22]" : "border-[#e5d9cd] bg-[#fffdfa] text-[#76695f] hover:bg-[#f4eee6]"}`}>{item}</button>)}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {visibleServices.map((service) => {
                  const Icon = serviceIcons[service.id] || Code2;
                  const connected = service.builtIn || Boolean(integrations[service.id]?.connected);
                  const selectedCount = service.capabilities.filter((capability) => form.tools.includes(capability.id)).length;
                  const expanded = expandedService === service.id;
                  return <div key={service.id} className="min-w-0">
                    <button type="button" aria-expanded={expanded} onClick={() => setExpandedService(expanded ? null : service.id)} className={`flex min-h-[84px] w-full items-center gap-3 rounded-xl border p-3 text-left transition ${expanded ? "border-[#b8735e] bg-[#f7eee8] ring-1 ring-[#dfb8a7]" : "border-[#e5d9cd] bg-[#fffdfa] hover:border-[#cda18d] hover:bg-[#fbf7f2]"}`}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f4eee6] text-[#7f4b3a]">{service.id === "notion" ? <SiNotion size={18} /> : service.id === "youtube" ? <FaYoutube size={18} /> : service.id === "gmail" ? <FaGoogle size={18} /> : <Icon size={18} />}</span>
                      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-1.5"><span className="truncate text-xs font-semibold text-[#352d28]">{service.id === "googleCalendar" ? "Google Calendar" : service.name}</span><span className={`rounded-full px-1.5 py-0.5 text-[9px] ${categoryStyles[service.category]}`}>{service.category}</span>{selectedCount > 0 && <span className="rounded-full bg-[#f5e2d8] px-1.5 py-0.5 text-[9px] font-medium text-[#7a4939]">{selectedCount} enabled</span>}</span><span className="mt-0.5 block truncate text-[11px] text-[#76695f]">{service.description}</span><span className="mt-1 flex items-center gap-1 text-[10px] text-[#9b8678]">{service.capabilities.length} {service.capabilities.length === 1 ? "capability" : "capabilities"}<span aria-hidden="true">·</span><span className={connected ? "text-emerald-700" : "text-[#9b8678]"}>{service.builtIn ? "Built in" : connected ? "Connected" : "Not connected"}</span></span></span>
                      <ChevronDown size={15} className={`shrink-0 text-[#8d7b70] transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                    {expanded && <div className="mt-1 space-y-1 rounded-xl border border-[#e9dfd5] bg-[#f8f4ee] p-2">
                      {service.capabilities.map((capability) => {
                        const enabled = form.tools.includes(capability.id);
                        return <button key={capability.id} type="button" aria-pressed={enabled} onClick={() => toggleTool(capability.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#fffdfa]">
                          <span className={`grid size-4 shrink-0 place-items-center rounded border ${enabled ? "border-[#a35e49] bg-[#a35e49] text-white" : "border-[#cdbbad] bg-white text-transparent"}`}><Check size={11} /></span>
                          <span className="min-w-0 flex-1"><span className="block text-[11px] font-medium text-[#493d35]">{capability.name}</span><span className="block text-[10px] text-[#8d7b70]">{capability.description}</span></span>
                        </button>;
                      })}
                      {!connected && !service.builtIn && <Link to="/integrations" className="mt-1 inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] text-[#89513f] hover:underline">Connect {service.id === "googleCalendar" ? "Google Calendar" : service.name}<ExternalLink size={11} /></Link>}
                    </div>}
                  </div>;
                })}
                {!visibleServices.length && <p className="col-span-full rounded-xl border border-dashed border-[#d8c9bb] p-5 text-center text-xs text-[#76695f]">No apps or capabilities match that search.</p>}
              </div>

              <div className="rounded-xl border border-[#eee5db] bg-[#f8f4ee] px-3.5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px]">
                  <p className="font-medium text-[#493d35]">Connected services: {connectedServices.length}</p>
                  <p className="font-medium text-[#493d35]">Available capabilities: {availableCapabilityCount}</p>
                </div>
                <p className="mt-1 truncate text-[10px] text-[#76695f]">{connectedServices.map((service) => service.id === "googleCalendar" ? "Calendar" : service.name).join(" · ") || "No services connected yet"}</p>
                <p className="mt-1 text-[10px] text-[#9b8678]">Enabled for this agent: {selectedCapabilityCount} · Connect a service to use its selected capabilities.</p>
              </div>
            </section>

            {/* Error */}
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-xs text-red-300"
              >
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-[#e7ddd3] pt-5">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate("/")}
                className="rounded-xl text-xs text-[#706258] hover:bg-[#eee5db] hover:text-[#352d28]"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={saving}
                className="h-10 rounded-xl bg-white px-5 text-xs font-medium text-zinc-900 hover:bg-zinc-200"
              >
                {saving ? "Creating..." : "Create agent"}
                {!saving && <Plus size={15} className="ml-2" />}
              </Button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
