import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bot, Check, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createAgentApi } from "@/features/agents/agentApi";
import BrandLogo from "@/components/BrandLogo";

// ---------------- SENSE-STYLE DARK UI ----------------

const darkPanel =
  "border border-[#e5d9cd] bg-[#fffdfa] shadow-[0_12px_32px_rgba(83,57,40,0.07)] backdrop-blur-xl";

const fieldCls =
  "rounded-xl border-[#e5d9cd] bg-[#fffdfa] text-sm text-[#352d28] backdrop-blur-xl placeholder:text-[#76695f] focus-visible:border-[#d2c2b4] focus-visible:ring-0";

const availableTools = [
  
  {
    id: "web.search",
    name: "Web Search",
    description: "Search for information on the web",
  },
  {
    id: "gmail.read",
    name: "Read Emails",
    description: "Read and summarize emails",
  },
  {
    id: "gmail.send",
    name: "Send Emails",
    description: "Draft and send emails",
  },
  {
    id: "event.schedule",
    name: "Create calendar events",
    description: "Schedule events in Google Calendar",
  },
  {
    id: "event.read",
    name: "Read calendar events",
    description: "Find and review events in Google Calendar",
  },
  {
    id: "image.analyze",
    name: "Analyze Image",
    description: "analyze image",
  },
  {
    id: "post.instagram",
    name: "Post on Instagram",
    description: "publish Post on Instagram",
  },
  {
    id: "github.issue.read",
    name: "Review GitHub issues",
    description: "Read open issues assigned to you",
  },
  {
    id: "notion.search",
    name: "Search Notion",
    description: "Find pages in connected workspaces",
  },
  {
    id: "notion.read",
    name: "Read Notion pages",
    description: "Read page content returned by search",
  },
];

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

            {/* Tools */}
            <section>
              <div className="mb-3">
                <h2 className="text-xs font-medium text-[#5f5148]">
                  Default capabilities
                </h2>

                <p className="mt-1 text-xs text-[#76695f]">
                  Choose the services and actions this assistant should keep ready.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e5d9cd]">
                {availableTools.map((tool, index) => {
                  const selected = form.tools.includes(tool.id);

                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => toggleTool(tool.id)}
                      className={`flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition ${
                        index !== 0 ? "border-t border-[#e7ddd3]" : ""
                      } ${
                        selected
                          ? "bg-[#eee5db]"
                          : "bg-[#f8f4ee] hover:bg-[#f4eee6]"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-medium text-[#352d28]">
                          {tool.name}
                        </p>

                        <p className="mt-1 text-[11px] text-[#76695f]">
                          {tool.description}
                        </p>
                      </div>

                      <span
                        className={`flex size-[18px] shrink-0 items-center justify-center rounded-md border ${
                          selected
                            ? "border-white bg-white text-zinc-900"
                            : "border-[#d8c9bb] text-transparent"
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })}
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
