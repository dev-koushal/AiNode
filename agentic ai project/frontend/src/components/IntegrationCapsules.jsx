import { useEffect, useState } from "react";
import { Check, ArrowUpRight } from "lucide-react";
import { FaGithub, FaGoogleDrive, FaGoogle, FaLinkedin, FaSlack, FaInstagram, FaDiscord, FaTelegram, FaWhatsapp, FaDropbox, FaMicrosoft, FaTrello, FaJira, FaYoutube } from "react-icons/fa";
import { SiNotion, SiGooglesheets, SiShopify, SiStripe } from "react-icons/si";
import { Link } from "react-router-dom";
import api from "@/api";
import { services } from "@/lib/integrations";

const serviceIcons = { github: FaGithub, googleDrive: FaGoogleDrive, gmail: FaGoogle, googleCalendar: FaGoogle, googleSheets: SiGooglesheets, linkedin: FaLinkedin, slack: FaSlack, instagram: FaInstagram, discord: FaDiscord, notion: SiNotion, telegram: FaTelegram, whatsapp: FaWhatsapp, dropbox: FaDropbox, outlook: FaMicrosoft, teams: FaMicrosoft, trello: FaTrello, jira: FaJira, youtube: FaYoutube, shopify: SiShopify, stripe: SiStripe };

export default function IntegrationCapsules({ compact = false }) {
  const [connections, setConnections] = useState({});
  const [connecting, setConnecting] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/api/integrations").then(({ data }) => {
      if (active) setConnections(data.integrations || {});
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const connect = async (service) => {
    if (connections[service.id]?.connected) return;
    if (!service.provider) return;
    try {
      setConnecting(service.id);
      const path = service.id === "instagram"
        ? "/api/integrations/instagram/auth"
        : `/api/integrations/${service.provider}/connect`;
      const { data } = await api.get(path);
      if (!data.success || !data.url) throw new Error("Authorization link unavailable.");
      window.location.assign(data.url);
    } catch {
      setConnecting("");
    }
  };

  const visible = compact ? services.filter((item) => item.provider || connections[item.id]?.connected).slice(0, 6) : services;
  return (
    <div className="min-w-0">
      {!compact && <div className="mb-3 flex items-end justify-between gap-2"><div><p className="text-[13px] font-medium text-[#493d35]">Give your agent more reach</p><p className="mt-0.5 text-[11px] text-[#76695f]">Connect the tools you already use</p></div><Link to="/integrations" className="inline-flex min-h-10 shrink-0 items-center gap-1 text-xs text-[#89513f] transition-colors hover:text-[#352d28]">All services <ArrowUpRight size={13} /></Link></div>}
      <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin] [scrollbar-color:#d8c9bb_transparent]" aria-label="Available integrations">
        {visible.map((service) => {
          const connected = Boolean(connections[service.id]?.connected);
          const available = Boolean(service.provider);
          const Icon = serviceIcons[service.id];
          return <button key={service.id} type="button" onClick={() => connect(service)} disabled={!available || connecting === service.id} title={connected ? `${service.name} connected` : available ? `Connect ${service.name}` : `${service.name} upcoming`} className={`group inline-flex min-h-[46px] shrink-0 items-center gap-2.5 rounded-xl border bg-[#fffdfa] px-3.5 text-xs transition-[border-color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b83bb] ${connected ? "border-[#afa0c6] bg-[#f5f1fa] text-[#493d35]" : available ? "border-[#e2d6ca] text-[#51453d] hover:-translate-y-0.5 hover:border-[#cda18d] hover:bg-[#fcf8f3]" : "border-[#e5d9cd] text-[#76695f]"}`}>
            <span className="grid size-7 place-items-center rounded-lg bg-[#f4eee6]" style={{ color: service.color }}>{connected ? <Check size={14} /> : Icon ? <Icon size={15} /> : service.mark}</span>
            <span className="whitespace-nowrap">{service.name}</span>{connected ? <span className="text-[10px] text-[#58785c]">Connected</span> : !available ? <span className="rounded-full bg-[#f3eee8] px-2 py-1 text-[10px] text-[#76695f]">Upcoming</span> : <span className="text-[10px] text-[#89513f]">Connect</span>}
          </button>;
        })}
      </div>
    </div>
  );
}
