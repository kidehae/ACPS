import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { users, toArray, ApiError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/admin/users")({ component: AdminUsers });

interface U { id?: string | number; full_name?: string; email?: string; role?: string; status?: string; }

function AdminUsers() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin", "users"], queryFn: () => users.list() });
  const items = toArray<U>(list.data);

  const [form, setForm] = useState({ full_name: "", email: "", phone: "", role: "REVIEW_OFFICER", subcity_id: "" });
  const create = useMutation({
    mutationFn: () => users.create(form),
    onSuccess: () => { toast.success("Officer created"); setForm({ full_name: "", email: "", phone: "", role: "REVIEW_OFFICER", subcity_id: "" }); qc.invalidateQueries({ queryKey: ["admin", "users"] }); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });
  const deactivate = useMutation({
    mutationFn: (id: string | number) => users.deactivate(id),
    onSuccess: () => { toast.success("Deactivated"); qc.invalidateQueries({ queryKey: ["admin", "users"] }); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">User management</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create officer accounts and deactivate users.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Create officer account</CardTitle><CardDescription>Officers are created by admins only.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>Full name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="REVIEW_OFFICER">Review Officer</SelectItem>
                <SelectItem value="SENIOR_OFFICER">Senior Officer</SelectItem>
                <SelectItem value="INSPECTOR">Inspector</SelectItem>
                <SelectItem value="ADMIN">Administrator</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Subcity</Label><Input value={form.subcity_id} onChange={(e) => setForm({ ...form, subcity_id: e.target.value })} /></div>
          <div className="sm:col-span-2"><Button onClick={() => create.mutate()} disabled={create.isPending || !form.email || !form.full_name}>{create.isPending ? "Creating…" : "Create officer"}</Button></div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>All users ({items.length})</CardTitle></CardHeader>
        <CardContent>
          {list.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> :
            items.length === 0 ? <p className="text-sm text-muted-foreground">No users.</p> :
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="px-4 py-2">Name</th><th className="px-4 py-2">Email</th><th className="px-4 py-2">Role</th><th className="px-4 py-2">Status</th><th className="px-4 py-2 text-right">Action</th></tr>
                </thead>
                <tbody>
                  {items.map((u) => (
                    <tr key={String(u.id)} className="border-t">
                      <td className="px-4 py-2">{u.full_name ?? "—"}</td>
                      <td className="px-4 py-2">{u.email ?? "—"}</td>
                      <td className="px-4 py-2 text-xs uppercase">{u.role ?? "—"}</td>
                      <td className="px-4 py-2"><StatusBadge status={u.status} /></td>
                      <td className="px-4 py-2 text-right">
                        <Button variant="ghost" size="sm" onClick={() => { if (u.id && confirm("Deactivate this user?")) deactivate.mutate(u.id); }}>Deactivate</Button>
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
