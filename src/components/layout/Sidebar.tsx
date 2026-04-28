"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HIERARCHY_VIEWS = [
  { href: "/dashboard/executive", label: "Executive Summary", icon: "\u25A3" },
  { href: "/dashboard/rom", label: "ROM View", icon: "\u25A1" },
  { href: "/dashboard/rs", label: "RS View", icon: "\u25CB" },
  { href: "/dashboard/rep", label: "Rep View", icon: "\u25C7" },
];

const CROSS_VIEWS = [
  { href: "/dashboard/client", label: "Client View", icon: "\u25B7" },
  { href: "/dashboard/chain", label: "Chain View", icon: "\u25BD" },
  { href: "/dashboard/attention", label: "Client Attention", icon: "\u26A0" },
  { href: "/dashboard/actions", label: "Action Items", icon: "\u26A1" },
  { href: "/dashboard/location", label: "Red Flags", icon: "\u25C9" },
  { href: "/dashboard/scorecard", label: "Scorecard", icon: "\u25C6" },
];

/**
 * Sidebar navigation for dashboard views.
 * Green 4 background with active route highlighted in Green 2.
 * Grouped into hierarchy and cross-hierarchy sections.
 */
export function Sidebar() {
  const pathname = usePathname();

  function renderItem(item: { href: string; label: string; icon: string }) {
    const isActive = pathname?.startsWith(item.href);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all ${
            isActive
              ? "bg-adv-green-2 text-adv-green-4 font-bold shadow-sm"
              : "text-cream/80 hover:bg-adv-green-3/50 hover:text-cream"
          }`}
        >
          <span className="text-xs leading-none opacity-70">{item.icon}</span>
          {item.label}
        </Link>
      </li>
    );
  }

  return (
    <nav className="w-60 bg-adv-green-4 p-4 shrink-0 border-r border-adv-green-3/30">
      <div className="mb-6">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-adv-green-2 mb-2 px-3">
          Hierarchy
        </p>
        <ul className="space-y-1">{HIERARCHY_VIEWS.map(renderItem)}</ul>
      </div>
      <div className="border-t border-adv-green-3/30 pt-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-adv-green-2 mb-2 px-3">
          Cross-View
        </p>
        <ul className="space-y-1">{CROSS_VIEWS.map(renderItem)}</ul>
      </div>
    </nav>
  );
}
