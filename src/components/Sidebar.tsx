"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, ScrollText, Music, LogOut, ArrowRightLeft, UserCircle } from "lucide-react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { useSidebar } from "./SidebarContext";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tenants", label: "Jamaats", icon: Users },
  { href: "/members", label: "Members", icon: UserCircle },
  { href: "/analytics", label: "Analytics", icon: ArrowRightLeft },
  { href: "/audit-logs", label: "Audit Logs", icon: ScrollText },
  { href: "/vocal-sessions", label: "Vocal Sessions", icon: Music },
];

interface SidebarProps {
  user: {
    userid: string;
    role: string;
  };
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const { isOpen, close } = useSidebar();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={close}
        />
      )}

      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r border-border/50 bg-card flex flex-col shrink-0 transition-transform duration-300 md:static md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
      {/* Brand */}
      <div className="p-6 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl overflow-hidden shadow-sm border border-border flex shrink-0">
            <Image src="/logo.png" alt="Zakereen Logo" width={36} height={36} className="object-cover" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight">Zakereen</h1>
            <p className="text-[11px] text-muted-foreground leading-none mt-0.5">Admin Console</p>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-border/60" />

      {/* Navigation */}
      <nav className="flex-1 p-3 pt-4 space-y-0.5">
        {NAV_ITEMS.filter(item => {
          if (user.role === "superadmin") {
            return !["/tenants", "/audit-logs"].includes(item.href);
          }
          return true;
        }).map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                active
                  ? "bg-accent text-accent-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              <item.icon className={cn("w-[18px] h-[18px]", active && "text-primary")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-border/50">
        <div className="flex items-center gap-3 px-2 mb-3">
          <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center font-bold text-xs text-primary">
            {user.role === "rootadmin" ? "RA" : "SA"}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium leading-none truncate">{user.userid}</span>
            <span className="text-[10px] text-muted-foreground mt-1.5 uppercase tracking-wider font-semibold">
              {user.role === "rootadmin" ? "Root Admin" : user.role}
            </span>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
    </>
  );
}
