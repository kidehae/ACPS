import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { admin, toArray } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Download } from "lucide-react";

export const Route = createFileRoute("/_app/admin/stats")({ component: AdminStats });

function AdminStats() {
  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: () => admin.stats() });
  const audit = useQuery({ queryKey: ["admin", "audit"], queryFn: () => admin.auditLog() });

  const d = (stats.data ?? {}) as Record<string, unknown>;
  const byStatus = (d.by_status ?? d.applications_by_status ?? {}) as Record<string, number>;
  const chartData = Object.entries(byStatus).map(([name, value]) => ({ name: name.replace("_", " "), value: Number(value) }));

  async function downloadCsv() {
    try {
      const res = await admin.exportReport();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "acps-report.csv"; a.click(); URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System statistics</h1>
          <p className="mt-1 text-sm text-muted-foreground">Overall throughput, SLA breaches, and audit log.</p>
        </div>
        <Button variant="outline" onClick={downloadCsv}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { l: "Total applications", v: Object.values(byStatus).reduce((a, b) => a + Number(b || 0), 0) || (d.total as number) || 0 },
          { l: "Avg processing", v: String(d.avg_processing_time ?? "—") },
          { l: "SLA breaches", v: String(d.sla_breaches ?? 0) },
        ].map((s) => (
          <Card key={s.l}><CardContent className="p-6"><div className="text-xs uppercase tracking-wider text-muted-foreground">{s.l}</div><div className="mt-1 text-2xl font-bold">{s.v}</div></CardContent></Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>Applications by status</CardTitle></CardHeader>
        <CardContent className="h-72">
          {chartData.length === 0 ? <p className="text-sm text-muted-foreground">No data.</p> :
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Audit log</CardTitle><CardDescription>Recent application status changes.</CardDescription></CardHeader>
        <CardContent>
          {audit.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> :
            <ul className="space-y-2 text-sm">
              {toArray<Record<string, unknown>>(audit.data).slice(0, 50).map((e, i) => (
                <li key={i} className="rounded-md border p-3">
                  <div className="font-medium">{String(e.previous_status ?? "—")} → {String(e.new_status ?? "—")}</div>
                  <div className="text-xs text-muted-foreground">{String(e.actor_name ?? "system")} · {e.timestamp ? new Date(String(e.timestamp)).toLocaleString() : ""}</div>
                </li>
              ))}
              {toArray(audit.data).length === 0 && <p className="text-sm text-muted-foreground">No audit entries.</p>}
            </ul>}
        </CardContent>
      </Card>
    </div>
  );
}
