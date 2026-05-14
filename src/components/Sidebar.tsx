import { Link, useLocation } from "@tanstack/react-router";
import { useAuth, normalizeRole, roleLabel } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Building2, LayoutDashboard, FileText, Plus, ClipboardCheck,
  Stamp, Users, BarChart3, Settings, LogOut, User, ShieldCheck,
} from "lucide-react";
import type { Role } from "@/lib/api";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: Role[];
}

const nav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/applications", label: "Applications", icon: FileText },
  { to: "/applications/new", label: "New application", icon: Plus, roles: ["APPLICANT"] },
  { to: "/reviews", label: "Review queue", icon: ClipboardCheck, roles: ["REVIEW_OFFICER"] },
  { to: "/approvals", label: "Approval queue", icon: Stamp, roles: ["SENIOR_OFFICER"] },
  { to: "/admin/stats", label: "System stats", icon: BarChart3, roles: ["ADMIN"] },
  { to: "/admin/users", label: "Users", icon: Users, roles: ["ADMIN"] },
  { to: "/admin/config", label: "Configuration", icon: Settings, roles: ["ADMIN"] },
  { to: "/profile", label: "My profile", icon: User },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const role = normalizeRole(user?.role);

  const items = nav.filter((n) => !n.roles || n.roles.includes(role));

  return (
    <aside className="flex h-screen w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <div className="font-display text-sm font-semibold">ACPS</div>
          <div className="text-[10px] uppercase tracking-wider opacity-70">{roleLabel(role)}</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const active = location.pathname === item.to ||
            (item.to !== "/dashboard" && location.pathname.startsWith(item.to));
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="mb-2 flex items-center gap-2 rounded-md bg-sidebar-accent/40 px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sidebar-primary/20 text-xs font-medium">
            {(user?.full_name ?? user?.email ?? "U").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium">{user?.full_name ?? user?.email}</div>
            <div className="flex items-center gap-1 text-[10px] opacity-70">
              <ShieldCheck className="h-3 w-3" />
              {roleLabel(role)}
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={() => { logout(); window.location.href = "/login"; }}
        >
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </div>
    </aside>
  );
}
