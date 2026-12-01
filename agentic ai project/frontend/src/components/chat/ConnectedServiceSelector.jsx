import { useMemo } from "react";
import { Check, ChevronDown, ExternalLink } from "lucide-react";
import { FaGoogle, FaYoutube } from "react-icons/fa";
import { SiNotion } from "react-icons/si";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { services } from "@/lib/integrations";

const icons = { gmail: FaGoogle, googleCalendar: FaGoogle, notion: SiNotion, youtube: FaYoutube };
const primaryServices = 4;

export default function ConnectedServiceSelector({
  connectedServiceIds = [],
  selectedServiceIds = [],
  onToggle,
  disabled = false,
  loading = false,
}) {
  const connected = useMemo(() => services.filter(
    (service) => connectedServiceIds.includes(service.id)
  ), [connectedServiceIds]);

  const renderService = (service, compact = false) => {
    const Icon = icons[service.id];
    const selected = selectedServiceIds.includes(service.id);
    return (
      <button
        key={service.id}
        type="button"
        aria-pressed={selected}
        disabled={disabled}
        onClick={() => onToggle(service.id)}
        className={`inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-[background-color,border-color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a35e49] disabled:cursor-not-allowed disabled:opacity-75 ${selected ? "border-[#a35e49] bg-[#f5e2d8] text-[#512c22] shadow-[0_1px_3px_rgba(117,67,49,0.16)] ring-1 ring-[#d9ab97]" : "border-[#d7c3b4] bg-white text-[#40342d] shadow-[0_1px_2px_rgba(70,48,35,0.08)] hover:-translate-y-px hover:border-[#ae725c] hover:bg-[#fffaf6] hover:shadow-[0_3px_8px_rgba(70,48,35,0.12)]"}`}
        title={`${selected ? "Remove" : "Allow"} ${service.name} for this task`}
      >
        {Icon && <Icon size={14} aria-hidden="true" style={{ color: service.color }} />}
        <span className="truncate">{service.name}</span>
        {selected && <span className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full bg-[#a35e49] text-white"><Check size={10} aria-hidden="true" /></span>}
        {!compact && selected && <span className="sr-only">selected</span>}
      </button>
    );
  };

  if (loading) {
    return <div className="px-2 pt-2 text-xs text-[#76695f]" aria-live="polite">Loading connected services…</div>;
  }

  if (!connected.length) {
    return (
      <div className="flex min-h-9 items-center px-2 pt-1">
        <Link to="/integrations" className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-[#76695f] transition-colors hover:bg-[#f4eee6] hover:text-[#89513f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a35e49]">
          Connect tools to give AInode more reach <ExternalLink size={12} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const visible = connected.slice(0, primaryServices);
  const overflow = connected.slice(primaryServices);

  return (
    <div className="flex min-w-0 items-center gap-2 px-2 pt-2" aria-label="Choose connected services for this task">
      <span className="hidden shrink-0 text-[11px] text-[#76695f] sm:inline">Tools for this task</span>
      <div className="relative flex min-w-0 flex-1 flex-nowrap items-center gap-1.5">
        {visible.map((service) => renderService(service))}
        {overflow.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" disabled={disabled} aria-label={`More connected services (${overflow.length})`} className="relative z-[2] ml-auto h-8 shrink-0 gap-1 rounded-lg border border-dashed border-[#cda18d] bg-[#fffdfa] px-3 text-xs text-[#89513f] shadow-[0_2px_5px_rgba(83,57,40,0.12)] hover:border-[#a35e49] hover:bg-[#f4eee6]">
                + Services <ChevronDown size={12} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="mb-2 min-w-52 rounded-xl border border-[#e5d9cd] bg-[#fffdfa] p-2 text-[#352d28] shadow-xl data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
              <div className="mb-2 px-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#9b8678]">Connected services</div>
              <div className="flex max-w-72 flex-wrap gap-1.5">
                {overflow.map((service) => renderService(service, true))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link to="/integrations" className="relative z-[2] ml-auto inline-flex min-h-8 shrink-0 items-center rounded-lg border border-dashed border-[#cda18d] bg-[#fffdfa] px-3 text-xs text-[#89513f] shadow-[0_2px_5px_rgba(83,57,40,0.12)] transition-colors hover:border-[#a35e49] hover:bg-[#f4eee6] hover:text-[#684331] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a35e49]">
            + Services
          </Link>
        )}
      </div>
    </div>
  );
}
