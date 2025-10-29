"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "~/lib/utils";
import {
  IconHome,
  IconFolder,
  IconDatabase,
  IconSettings,
} from "@tabler/icons-react";

interface SidebarProps {
  role: "Atasan" | "Staf";
}

// ✅ FIXED: Aligned with Feature Sitemap
// Dashboard will have 3 internal tabs: Proyek, Ringkasan, Log Aktifitas
const atasanMenuItems = [
  { icon: IconHome, label: "Dashboard", href: "/dashboard/atasan" }, // Has 3 tabs inside
  { icon: IconDatabase, label: "Master Data", href: "/dashboard/atasan/master" },
  { icon: IconSettings, label: "Pengaturan", href: "/dashboard/atasan/settings" },
];

const stafMenuItems = [
  { icon: IconHome, label: "Dashboard", href: "/dashboard/staf" },
  { icon: IconFolder, label: "Proyek Saya", href: "/dashboard/staf/projects" },
];

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const menuItems = role === "Atasan" ? atasanMenuItems : stafMenuItems;

  return (
    <aside className="flex h-screen w-64 flex-col border-r bg-slate-50">
      <div className="border-b px-6 py-4">
        <h1 className="text-xl font-bold text-slate-900">e-PRABU</h1>
        <p className="text-xs text-slate-500">Sistem RAB</p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}