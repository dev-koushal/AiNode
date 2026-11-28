import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  Plus,
  Search,
  Trash2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

import {
  fetchAgentsApi,
  deleteAgentApi,
} from "@/features/agents/agentApi";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ---------------- SENSE-STYLE DARK UI ----------------

const darkPanel =
  "border border-[#e5d9cd] bg-[#fffdfa] shadow-[0_12px_32px_rgba(83,57,40,0.07)] backdrop-blur-xl";

const whiteBtn =
  "rounded-xl border-0 bg-white text-zinc-900 hover:bg-zinc-200 hover:text-zinc-900";

function Agents() {
  const [agents, setAgents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAgentsApi()
      .then((response) => {
        if (!active) return;
        const agentList = Array.isArray(response)
          ? response
          : response?.agents ?? response?.data?.agents ?? response?.data ?? [];
        setAgents(Array.isArray(agentList) ? agentList : []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Failed to load agents.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleDelete = async (agent) => {
    const agentId = agent._id ?? agent.id;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${agent.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(agentId);
      setError("");

      await deleteAgentApi(agentId);

      setAgents((previous) =>
        previous.filter(
          (item) => (item._id ?? item.id) !== agentId
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete agent."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredAgents = agents.filter((agent) => {
    const query = search.toLowerCase();

    return (
      agent.name?.toLowerCase().includes(query) ||
      agent.description?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="relative min-h-dvh bg-[#f7f3ed] text-[#352d28]">
      {/* soft vignette */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
      />

      <div className="relative z-10">
        {/* Header */}
        <header>
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-xl border border-[#e5d9cd] bg-[#f4eee6] px-3 py-2 text-sm text-[#5f5148] transition hover:bg-[#eee5db] hover:text-[#352d28]"
            >
              <ArrowLeft size={16} />
              Back to chat
            </Link>

            <Link to="/" className="flex items-center gap-2.5">
              <BrandLogo className="h-auto w-[110px] sm:w-[124px]" />
            </Link>
          </div>
        </header>

        {/* Main */}
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          {/* Page heading */}
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[#a35e49]">
                <Bot size={15} />
                Agent workspace
              </div>

              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                My Agents
              </h1>

              <p className="mt-2 text-sm text-[#76695f]">
                Save assistants for workflows you repeat. General chat can use connected services without an agent.
              </p>
            </div>

            <Button
              asChild
              className={`h-10 items-center gap-2 ${whiteBtn}`}
            >
              <Link to="/agents/new" className="inline-flex items-center gap-2">
                <Plus size={17} className="shrink-0" />
                <span>Create agent</span>
              </Link>
            </Button>
          </div>

          {/* Search and count */}
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76695f]"
              />

              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search agents..."
                className="h-10 rounded-xl border-[#e5d9cd] bg-[#fffdfa] pl-9 text-[#352d28] backdrop-blur-xl placeholder:text-[#76695f] focus-visible:border-[#d2c2b4] focus-visible:ring-white/10"
              />
            </div>

            <p className="text-xs text-[#76695f]">
              {agents.length} {agents.length === 1 ? "agent" : "agents"}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.08] p-4 text-sm text-red-300">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-[#76695f]">
              <RefreshCw size={22} className="animate-spin text-[#5f5148]" />
              <p className="text-sm">Loading your agents...</p>
            </div>
          ) : filteredAgents.length > 0 ? (
            /* Agent grid */
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAgents.map((agent) => {
                const agentId = agent._id ?? agent.id;

                return (
                  <article
                    key={agentId}
                    className={`group flex min-h-56 flex-col rounded-2xl p-5 transition hover:border-[#d2c2b4] hover:bg-[#f1e9df] ${darkPanel}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid size-11 place-items-center rounded-xl bg-white text-zinc-900 shadow-[0_8px_24px_rgba(255,255,255,0.1)]">
                        <Bot size={22} />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(agent)}
                        disabled={deletingId === agentId}
                        aria-label={`Delete ${agent.name}`}
                        className="rounded-lg p-2 text-[#76695f] transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                      >
                        {deletingId === agentId ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    </div>

                    <h2 className="mt-5 truncate text-base font-medium text-[#352d28]">
                      {agent.name || "Untitled Agent"}
                    </h2>

                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-[#76695f]">
                      {agent.description || "No description provided."}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#e7ddd3] pt-4">
                      <span className="text-xs text-[#887b71]">
                        AI Agent
                      </span>

                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 rounded-lg text-[#5f5148] hover:bg-[#eee5db] hover:text-[#352d28]"
                      >
                        <Link
                          to="/"
                          state={{ selectedAgentId: agentId }}
                          className="inline-flex items-center gap-1.5"
                        >
                          <span>Use agent</span>
                          <ArrowLeft size={16} className="rotate-180 shrink-0" />
                        </Link>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Empty state */
            <div className="mt-6 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[#ded1c4] bg-[#f8f4ee] px-5 text-center">
              <div className="grid size-12 place-items-center rounded-xl bg-white text-zinc-900">
                <Bot size={23} />
              </div>

              <h2 className="mt-4 text-base font-medium text-[#352d28]">
                {search ? "No agents found" : "No agents yet"}
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-[#76695f]">
                {search
                  ? "Try searching with another name or keyword."
                  : "Create your first AI agent to get started."}
              </p>

              {search ? (
                <Button
                  variant="outline"
                  onClick={() => setSearch("")}
                  className="mt-5 rounded-xl border-[#e5d9cd] bg-[#fffdfa] text-[#493d35] hover:bg-[#eee5db] hover:text-[#352d28]"
                >
                  Clear search
                </Button>
              ) : (
                <Button
                  asChild
                  className={`mt-5 inline-flex h-10 items-center gap-2 ${whiteBtn}`}
                >
                  <Link to="/agents/new">
                    <Plus size={17} className="shrink-0 inline mr-1" />
                    <span>Create agent</span>
                  </Link>
                </Button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Agents;
