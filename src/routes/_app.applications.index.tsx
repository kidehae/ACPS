import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { applications, toArray } from "@/lib/api";
import { useAuth, normalizeRole } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Search } from "lucide-react";

export const Route = createFileRoute("/_app/applications/")({ component: ApplicationsList });

interface AppItem {
  id?: string | number;
  arn?: string;
  status?: string;
  building_category?: string;
  intended_use?: string;
  plot_address?: string;
  created_at?: string;
}

function ApplicationsList() {
  const { user } = useAuth();
  const role = normalizeRole(user?.role);
  const [q, setQ] = useState("");

  const query = useQuery({
    queryKey: ["applications"],
    queryFn: () => applications.list(),
  });

  const items = toArray<AppItem>(query.data).filter((a) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return [a.arn, a.intended_use, a.plot_address, a.status, a.building_category]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(s));
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Applications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {role === "APPLICANT" ? "All applications you have created." : "Applications visible to your role."}
          </p>
        </div>
        {role === "APPLICANT" && (
          <Link to="/applications/new">
            <Button><Plus className="mr-2 h-4 w-4" /> New application</Button>
          </Link>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base">All ({items.length})</CardTitle>
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ARN, address, status…" className="pl-8" />
          </div>
        </CardHeader>
        <CardContent>
          {query.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : query.error ? (
            <p className="text-sm text-destructive">{(query.error as Error).message}</p>
          ) : items.length === 0 ? (
            <div className="rounded-md border border-dashed p-12 text-center text-sm text-muted-foreground">
              No applications found.
            </div>
          ) : (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2">ARN</th>
                    <th className="px-4 py-2">Use</th>
                    <th className="px-4 py-2">Address</th>
                    <th className="px-4 py-2">Category</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((a) => (
                    <tr key={String(a.id)} className="border-t hover:bg-muted/30">
                      <td className="px-4 py-2 font-mono text-xs">{a.arn ?? a.id}</td>
                      <td className="px-4 py-2">{a.intended_use ?? "—"}</td>
                      <td className="px-4 py-2 max-w-[16rem] truncate">{a.plot_address ?? "—"}</td>
                      <td className="px-4 py-2">{a.building_category ?? "—"}</td>
                      <td className="px-4 py-2"><StatusBadge status={a.status} /></td>
                      <td className="px-4 py-2 text-right">
                        <Link to="/applications/$id" params={{ id: String(a.id) }}>
                          <Button variant="ghost" size="sm">Open</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
