import { useMemo } from "react";
import { Check, ChevronDown, ExternalLink } from "lucide-react";
import { FaGoogle, FaInstagram, FaGithub } from "react-icons/fa";
import { SiNotion } from "react-icons/si";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { services } from "@/lib/integrations";

const icons = { gmail: FaGoogle, googleCalendar: FaGoogle, instagram: FaInstagram, github: FaGithub, notion: SiNotion };
const primaryServices = 3;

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
        className={`inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a35e49] disabled:cursor-not-allowed disabled:opacity-55 ${selected ? "border-[#b8735e] bg-[#f4e5dc] text-[#754331]" : "border-[#e5d9cd] bg-[#fffdfa] text-[#5f5148] hover:border-[#cda18d] hover:bg-[#fbf5ef]"}`}
        title={`${selected ? "Remove" : "Allow"} ${service.name} for this task`}
      >
        {selected ? <Check size={13} aria-hidden="true" /> : Icon ? <Icon size={13} aria-hidden="true" style={{ color: service.color }} /> : null}
        <span className="truncate">{service.name}</span>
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
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visible.map((service) => renderService(service))}
        {overflow.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" disabled={disabled} aria-label={`${overflow.length} more connected services`} className="h-8 shrink-0 gap-1 rounded-lg px-2 text-xs text-[#5f5148] hover:bg-[#f4eee6]">
                +{overflow.length}<ChevronDown size={12} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="mb-2 min-w-48 rounded-xl border border-[#e5d9cd] bg-[#fffdfa] p-1.5 text-[#352d28] shadow-xl">
              {overflow.map((service) => (
                <DropdownMenuItem key={service.id} asChild>
                  <button type="button" aria-pressed={selectedServiceIds.includes(service.id)} onClick={() => onToggle(service.id)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs">
                    {selectedServiceIds.includes(service.id) ? <Check size={13} /> : <span className="size-[13px]" />}
                    {service.name}
                  </button>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <Link to="/integrations" className="inline-flex min-h-8 shrink-0 items-center rounded-lg px-2 text-xs text-[#89513f] transition-colors hover:bg-[#f4eee6] hover:text-[#684331] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a35e49]">
        View all <span className="hidden sm:inline">services</span>
      </Link>
    </div>
  );
}
