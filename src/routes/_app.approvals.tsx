import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { approvals, toArray } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";

export const Route = createFileRoute("/_app/approvals")({ component: ApprovalQueue });

interface Item { id?: string | number; arn?: string; status?: string; building_category?: string; intended_use?: string; }

function ApprovalQueue() {
  const q = useQuery({ queryKey: ["approvals", "queue"], queryFn: () => approvals.queue() });
  const items = toArray<Item>(q.data);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Approval queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">Applications awaiting senior approval.</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Awaiting ({items.length})</CardTitle></CardHeader>
        <CardContent>
          {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> :
            q.error ? <p className="text-sm text-destructive">{(q.error as Error).message}</p> :
            items.length === 0 ? <p className="rounded-md border border-dashed p-10 text-center text-sm text-muted-foreground">Nothing awaiting approval.</p> :
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="px-4 py-2">ARN</th><th className="px-4 py-2">Use</th><th className="px-4 py-2">Category</th><th className="px-4 py-2">Status</th><th className="px-4 py-2 text-right">Action</th></tr>
                </thead>
                <tbody>
                  {items.map((a) => (
                    <tr key={String(a.id)} className="border-t">
                      <td className="px-4 py-2 font-mono text-xs">{a.arn ?? a.id}</td>
                      <td className="px-4 py-2">{a.intended_use ?? "—"}</td>
                      <td className="px-4 py-2">{a.building_category ?? "—"}</td>
                      <td className="px-4 py-2"><StatusBadge status={a.status} /></td>
                      <td className="px-4 py-2 text-right">
                        <Link to="/applications/$id" params={{ id: String(a.id) }}><Button variant="ghost" size="sm">Open</Button></Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
        </CardContent>
      </Card>
    </div>
  );
}
