"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  Palette, 
  Briefcase, 
  Users, 
  Settings, 
  ExternalLink, 
  LogOut,
  Sparkles,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Board } from "@/types/database";

interface SidebarProps {
  board: Board | null;
}

export function Sidebar({ board }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const navItems = [
    {
      name: "Board Builder",
      href: "/dashboard/builder",
      icon: Palette,
      description: "Themes, logo, blocks",
    },
    {
      name: "Job Postings",
      href: "/dashboard/postings",
      icon: Briefcase,
      description: "Manage listings & questions",
    },
    {
      name: "Applicant ATS",
      href: "/dashboard/applicants",
      icon: Users,
      description: "Kanban pipeline & notes",
    },
    {
      name: "Settings & Billing",
      href: "/dashboard/settings",
      icon: Settings,
      description: "Stripe subscription & URLs",
    },
  ];

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
    router.push("/login");
    router.refresh();
  };

  const isPublished = board?.status === "published";

  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col justify-between h-screen sticky top-0 shrink-0">
      {/* Top Header & Board Status */}
      <div>
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              JB
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 leading-none truncate max-w-[140px]">
                {board?.name || "NicheBoard"}
              </p>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5 leading-none">
                /b/{board?.slug || "loading"}
              </p>
            </div>
          </Link>
        </div>

        {/* Board Status Pill & Live Link */}
        {board && (
          <div className="p-4 mx-3 mt-3 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Status
              </span>
              <span
                className={cn(
                  "px-2 py-0.5 text-[11px] font-semibold rounded-full uppercase tracking-wider",
                  isPublished
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                )}
              >
                {board.status}
              </span>
            </div>

            <a
              href={`/b/${board.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-xs font-medium text-blue-600 hover:text-blue-700 group pt-1"
            >
              <span>View Public Board</span>
              <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
            </a>
          </div>
        )}

        {/* Nav Links */}
        <nav className="p-3 space-y-1 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition group",
                  isActive
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={cn(
                      "w-4 h-4 transition",
                      isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"
                    )}
                  />
                  <span>{item.name}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-blue-600" />}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile & Sign out */}
      <div className="p-4 border-t border-slate-100 space-y-2">
        <button
          onClick={handleSignOut}
          className="w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
