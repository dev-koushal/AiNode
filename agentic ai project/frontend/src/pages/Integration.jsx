import { useCallback, useEffect, useState } from "react";
import {
  Mail,
  CalendarDays,
  Check,
  ArrowLeft,
  ArrowUpRight,
  Unplug,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { FaGithub } from "react-icons/fa";
import { SiNotion } from "react-icons/si";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import api from "@/api";
import { services as integrationServices } from "@/lib/integrations";

const integrationList = [
  {
    id: "gmail",
    name: "Gmail",
    description: "Read, search, draft, and send email from chat or a saved assistant.",
    icon: Mail,
    provider: "google",
  },
  {
    id: "googleCalendar",
    name: "Google Calendar",
    description: "Review and manage calendar events from chat or a saved assistant.",
    icon: CalendarDays,
    provider: "google",
  },
  {
    id: "instagram",
    name: "Instagram",
    description: "Publish images with AI-generated captions and hashtags.",
    icon: FaInstagram,
    provider: "instagram",
  },
  {
    id: "github",
    name: "GitHub",
    description: "Review issues assigned to you across accessible repositories.",
    icon: FaGithub,
    provider: "github",
  },
  {
    id: "notion",
    name: "Notion",
    description: "Search and read pages shared with your connected workspace.",
    icon: SiNotion,
    provider: "notion",
  },
];

export default function Integrations() {
  const [integrations, setIntegrations] = useState({});
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(null);
  const [disconnecting, setDisconnecting] = useState(null);
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("error") || params.get("github") === "error" || params.get("notion") === "error"
      ? "Account connection failed. Please try again."
      : "";
  });
  const [success, setSuccess] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("google") === "connected") return "Google account connected successfully.";
    if (params.get("instagram") === "connected") return "Instagram account connected successfully.";
    if (params.get("github") === "connected") return "GitHub account connected successfully.";
    if (params.get("notion") === "connected") return "Notion workspace connected successfully.";
    return "";
  });

  const fetchIntegrations = useCallback(async () => {
    try {
      const { data } = await api.get("/api/integrations");

      setError("");
      setIntegrations(data.integrations || {});
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load integrations. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);

    const googleStatus = params.get("google");
    const instagramStatus = params.get("instagram");
    const githubStatus = params.get("github");
    const notionStatus = params.get("notion");
    const oauthError = params.get("error");

    if (googleStatus || instagramStatus || githubStatus || notionStatus || oauthError) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    api.get("/api/integrations")
      .then(({ data }) => {
        if (!active) return;
        setError("");
        setIntegrations(data.integrations || {});
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Failed to load integrations. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const handleConnect = async (id) => {
    try {
      setConnecting(id);
      setError("");
      setSuccess("");

      if (id === "gmail" || id === "googleCalendar") {
        const { data } = await api.get(
          "/api/integrations/google/connect"
        );

        if (!data.success || !data.url) {
          throw new Error("Google authorization URL not received.");
        }

        window.location.assign(data.url);
        return;
      }

      if (id === "instagram") {
        const { data } = await api.get(
          "/api/integrations/instagram/auth"
        );

        if (!data.success || !data.url) {
          throw new Error("Instagram authorization URL not received.");
        }

        window.location.assign(data.url);
        return;
      }

      if (id === "github" || id === "notion") {
        const { data } = await api.get(`/api/integrations/${id}/connect`);
        if (!data.success || !data.url) throw new Error(`${integrationList.find((item) => item.id === id)?.name} authorization URL not received.`);
        window.location.assign(data.url);
        return;
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to connect integration."
      );

      setConnecting(null);
    }
  };

  const handleDisconnect = async (id) => {
    const integration = integrationList.find((item) => item.id === id);

    if (!integration) return;

    const confirmed = window.confirm(
      `Are you sure you want to disconnect ${integration.name}?`
    );

    if (!confirmed) return;

    try {
      setDisconnecting(id);
      setError("");
      setSuccess("");

      if (integration.provider === "google") {
        await api.post("/api/integrations/google/disconnect");
      } else if (integration.provider === "instagram") {
        await api.post("/api/integrations/instagram/disconnect");
      } else if (integration.provider === "github" || integration.provider === "notion") {
        await api.post(`/api/integrations/${integration.provider}/disconnect`);
      }

      setSuccess(`${integration.name} disconnected successfully.`);

      await fetchIntegrations();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to disconnect ${integration.name}.`
      );
    } finally {
      setDisconnecting(null);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f7f3ed] px-4 py-8 text-[#352d28] sm:px-8 sm:py-12">

      <div className="relative z-10 mx-auto max-w-3xl space-y-8">
        <Link to="/" className="inline-flex min-h-10 items-center gap-1.5 text-xs text-[#89513f] hover:text-[#352d28]"><ArrowLeft size={14} />Back to chat</Link>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-[-0.04em]">Connected services</h1>
          <p className="max-w-xl text-sm leading-6 text-[#706258]">Connect a service once, then choose when AInode can use it in chat. Saved assistants can keep their own default capabilities.</p>
        </div>

        <Separator className="bg-[#eee5db]" />

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/[0.08] p-4">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-[#e5cfc2] bg-[#f6ece5] p-4">
            <p className="text-sm text-[#89513f]">{success}</p>
          </div>
        )}

        <div className="space-y-4">
          {integrationList.map((item) => {
            const integration = integrations[item.id];
            const connected = Boolean(integration?.connected);
            const Icon = item.icon;

            const isConnecting = connecting === item.id;
            const isDisconnecting =
              disconnecting === item.id ||
              (item.provider === "google" &&
                disconnecting !== null &&
                integrationList.find(
                  (entry) => entry.id === disconnecting
                )?.provider === "google");

            return (
              <Card
                key={item.id}
              className="rounded-xl border border-[#e5d9cd] bg-[#fffdfa] text-[#352d28] shadow-none transition-colors hover:border-[#cda18d]"
              >
                <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e1d4c8] bg-[#f2e8de] text-[#a35e49]">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-medium text-[#352d28]">
                          {item.name}
                        </h2>

                        {!loading && connected && (
                          <Badge
                            variant="secondary"
                            className="gap-1 border border-[#e5cfc2] bg-[#f1e4da] font-normal text-[#89513f]"
                          >
                            <Check className="h-3 w-3" />
                            Connected
                          </Badge>
                        )}
                      </div>

                      <CardTitle className="sr-only">
                        {item.name}
                      </CardTitle>

                      <CardDescription className="max-w-md leading-relaxed text-[#76695f]">
                        {item.description}
                      </CardDescription>

                      {connected && (
                        <p className="pt-1 text-xs text-[#76695f]">
                          {integration.email ||
                            integration.username ||
                            integration.displayName ||
                            ""}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    {connected ? (
                      <Button
                        variant="outline"
                        disabled={loading || isDisconnecting}
                        onClick={() => handleDisconnect(item.id)}
                        className="rounded-xl border-red-400/20 bg-red-400/[0.06] text-red-300 hover:bg-red-400/10 hover:text-red-200"
                      >
                        <Unplug className="mr-2 h-4 w-4" />
                        {isDisconnecting ? "Disconnecting..." : "Disconnect"}
                      </Button>
                    ) : (
                      <Button
                        disabled={loading || isConnecting}
                        onClick={() => handleConnect(item.id)}
                        className="rounded-xl border-0 bg-white text-zinc-900 hover:bg-zinc-200 hover:text-zinc-900"
                      >
                        {loading
                          ? "Loading..."
                          : isConnecting
                            ? "Connecting..."
                            : "Connect"}

                        {!loading && !isConnecting && (
                          <ArrowUpRight className="ml-2 h-4 w-4" />
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-[#76695f]">
          Your account credentials are not displayed here. Connected
          integrations are managed securely by AInode.
        </p>

        <section className="space-y-5 border-t border-[#e5d9cd] pt-7">
          <div><h2 className="text-lg font-semibold tracking-tight">More services are on the way</h2><p className="mt-1 text-sm text-[#706258]">Browse planned integrations by category. They’ll appear in chat after connection support is available.</p></div>
          {Object.entries(integrationServices.filter((service) => !service.provider).reduce((groups, service) => { (groups[service.group] ||= []).push(service); return groups; }, {})).map(([group, items]) => (
            <div key={group} className="grid gap-3 border-t border-[#202a27] pt-4 sm:grid-cols-[140px_1fr]">
              <h3 className="pt-2 text-xs font-medium text-[#665a51]">{group}</h3>
              <div className="flex flex-wrap gap-2">{items.map((service) => {
                const active = Boolean(service.provider);
                return <div key={service.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${active ? "border-[#e5cfc2] bg-[#f7eee7] text-[#dce9e3]" : "border-[#e5d9cd] bg-[#fffdfa] text-[#665a51]"}`}><span className="grid size-5 place-items-center rounded bg-[#f1e9df] font-semibold" style={{ color: service.color }}>{service.mark}</span><span>{service.name}</span><span className={`text-[10px] ${active ? "text-[#a35e49]" : "text-[#76695f]"}`}>{active ? "Available" : "Upcoming"}</span></div>;
              })}</div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
