import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth, normalizeRole, roleLabel } from "@/lib/auth-context";
import { applications, reviews, approvals, admin, toArray } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Plus, FileText, ClipboardCheck, Stamp, Users, Activity, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_app/dashboard")({
  component: Dashboard,
});

interface AppItem {
  id?: string | number;
  arn?: string;
  status?: string;
  building_category?: string;
  intended_use?: string;
  created_at?: string;
  applicant_name?: string;
  calculated_fee?: number | string;
}

function Dashboard() {
  const { user } = useAuth();
  const role = normalizeRole(user?.role);

  const appsQ = useQuery({
    queryKey: ["applications", "mine"],
    queryFn: () => applications.list(),
  });

  const reviewerQ = useQuery({
    queryKey: ["reviews", "queue"],
    queryFn: () => reviews.myQueue(),
    enabled: role === "REVIEW_OFFICER",
  });

  const seniorQ = useQuery({
    queryKey: ["approvals", "queue"],
    queryFn: () => approvals.queue(),
    enabled: role === "SENIOR_OFFICER",
  });

  const adminQ = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: () => admin.stats(),
    enabled: role === "ADMIN",
  });

  const allApps = toArray<AppItem>(appsQ.data);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome, {user?.full_name ?? user?.email}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Signed in as {roleLabel(role)}.
          </p>
        </div>
        {role === "APPLICANT" && (
          <Link to="/applications/new">
            <Button><Plus className="mr-2 h-4 w-4" /> New application</Button>
          </Link>
        )}
      </div>

      {/* Role-specific stat cards */}
      {role === "APPLICANT" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={FileText} label="Total applications" value={allApps.length} />
          <StatCard icon={Activity} label="In progress" value={allApps.filter((a) => !["PERMIT_ISSUED", "COMPLETED", "REJECTED"].includes(String(a.status))).length} />
          <StatCard icon={CheckCircle2} label="Permits issued" value={allApps.filter((a) => ["PERMIT_ISSUED", "COMPLETED"].includes(String(a.status))).length} />
        </div>
      )}
      {role === "REVIEW_OFFICER" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard icon={ClipboardCheck} label="In your queue" value={toArray(reviewerQ.data).length} />
          <StatCard icon={FileText} label="All assigned" value={allApps.length} />
        </div>
      )}
      {role === "SENIOR_OFFICER" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard icon={Stamp} label="Awaiting approval" value={toArray(seniorQ.data).length} />
          <StatCard icon={FileText} label="All applications" value={allApps.length} />
        </div>
      )}
      {role === "ADMIN" && (
        <AdminStats data={adminQ.data} loading={adminQ.isLoading} />
      )}

      {/* Recent applications */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent applications</CardTitle>
            <CardDescription>
              {role === "APPLICANT" ? "Your submitted applications." : "Applications visible to your role."}
            </CardDescription>
          </div>
          <Link to="/applications">
            <Button variant="outline" size="sm">View all</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {appsQ.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : appsQ.error ? (
            <p className="text-sm text-destructive">{(appsQ.error as Error).message}</p>
          ) : allApps.length === 0 ? (
            <EmptyState
              title="No applications yet"
              body={role === "APPLICANT" ? "Start your first construction permit application." : "There are no applications to show."}
              action={role === "APPLICANT" ? <Link to="/applications/new"><Button><Plus className="mr-2 h-4 w-4" /> New application</Button></Link> : undefined}
            />
          ) : (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2">ARN</th>
                    <th className="px-4 py-2">Use</th>
                    <th className="px-4 py-2">Category</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {allApps.slice(0, 6).map((a) => (
                    <tr key={String(a.id)} className="border-t">
                      <td className="px-4 py-2 font-mono text-xs">{a.arn ?? a.id}</td>
                      <td className="px-4 py-2">{a.intended_use ?? "—"}</td>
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

function StatCard({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number | string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="text-2xl font-bold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminStats({ data, loading }: { data: unknown; loading: boolean }) {
  if (loading) return <p className="text-sm text-muted-foreground">Loading stats…</p>;
  const d = (data ?? {}) as Record<string, unknown>;
  const byStatus = (d.by_status ?? d.applications_by_status ?? {}) as Record<string, number>;
  const total = Object.values(byStatus).reduce((a, b) => a + Number(b || 0), 0);
  return (
    <div className="grid gap-4 sm:grid-cols-4">
      <StatCard icon={FileText} label="Total applications" value={total || (d.total as number) || 0} />
      <StatCard icon={Activity} label="Avg. processing" value={String(d.avg_processing_time ?? "—")} />
      <StatCard icon={ClipboardCheck} label="SLA breaches" value={String(d.sla_breaches ?? 0)} />
      <StatCard icon={Users} label="Active users" value={String(d.active_users ?? "—")} />
    </div>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-md border border-dashed p-10 text-center">
      <h3 className="font-display text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
