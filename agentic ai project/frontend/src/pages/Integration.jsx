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
import IntegrationCapsules from "@/components/IntegrationCapsules";
import { services as integrationServices } from "@/lib/integrations";

const integrationList = [
  {
    id: "gmail",
    name: "Gmail",
    description: "Send and manage emails through your AI agent.",
    icon: Mail,
    provider: "google",
  },
  {
    id: "googleCalendar",
    name: "Google Calendar",
    description: "Manage calendar events using your AI agent.",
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
];

export default function Integrations() {
  const [integrations, setIntegrations] = useState({});
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(null);
  const [disconnecting, setDisconnecting] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchIntegrations = useCallback(async () => {
    try {
      setError("");

      const { data } = await api.get("/api/integrations");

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
    const params = new URLSearchParams(window.location.search);

    const googleStatus = params.get("google");
    const instagramStatus = params.get("instagram");
    const oauthError = params.get("error");

    if (googleStatus === "connected") {
      setSuccess("Google account connected successfully.");
    } else if (instagramStatus === "connected") {
      setSuccess("Instagram account connected successfully.");
    } else if (oauthError) {
      setError("Account connection failed. Please try again.");
    }

    if (googleStatus || instagramStatus || oauthError) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    fetchIntegrations();
  }, [fetchIntegrations]);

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
          <p className="max-w-xl text-sm leading-6 text-[#706258]">Give your agents access to the tools you already use. Connect in one step, then choose capabilities when you create an agent.</p>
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
          <div><h2 className="text-lg font-semibold tracking-tight">Explore the AInode ecosystem</h2><p className="mt-1 text-sm text-[#706258]">More services are on the way. Upcoming services are clearly marked and cannot be connected yet.</p></div>
          <IntegrationCapsules />
          {Object.entries(integrationServices.reduce((groups, service) => { (groups[service.group] ||= []).push(service); return groups; }, {})).map(([group, items]) => (
            <div key={group} className="grid gap-3 border-t border-[#202a27] pt-4 sm:grid-cols-[140px_1fr]">
              <h3 className="pt-2 text-xs font-medium text-[#665a51]">{group}</h3>
              <div className="flex flex-wrap gap-2">{items.map((service) => {
                const active = ["gmail", "googleCalendar", "instagram"].includes(service.id);
                return <div key={service.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${active ? "border-[#e5cfc2] bg-[#f7eee7] text-[#dce9e3]" : "border-[#e5d9cd] bg-[#fffdfa] text-[#665a51]"}`}><span className="grid size-5 place-items-center rounded bg-[#f1e9df] font-semibold" style={{ color: service.color }}>{service.mark}</span><span>{service.name}</span><span className={`text-[10px] ${active ? "text-[#a35e49]" : "text-[#76695f]"}`}>{active ? "Available" : "Upcoming"}</span></div>;
              })}</div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
