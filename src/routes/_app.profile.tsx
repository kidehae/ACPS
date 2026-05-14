import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useEffect } from "react";
import { users, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

export const Route = createFileRoute("/_app/profile")({ component: ProfilePage });

interface MyDoc { id?: string | number; document_type?: string; status?: string; uploaded_at?: string; }

function ProfilePage() {
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", tin: "", land_certificate: "" });

  const me = useQuery({ queryKey: ["me"], queryFn: () => users.me() });
  useEffect(() => {
    const m = me.data as Record<string, unknown> | undefined;
    if (m) setForm({
      full_name: String(m.full_name ?? ""), email: String(m.email ?? ""),
      phone: String(m.phone ?? ""), tin: String(m.tin ?? ""), land_certificate: String(m.land_certificate ?? ""),
    });
  }, [me.data]);

  const docsQ = useQuery({ queryKey: ["me", "documents"], queryFn: () => users.myDocuments() });

  const save = useMutation({
    mutationFn: () => users.updateMe(form),
    onSuccess: (u) => { toast.success("Profile updated"); setUser({ ...(user ?? { role: "APPLICANT" }), ...(u as object) }); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });

  const fileRef = useRef<HTMLInputElement>(null);
  async function uploadDoc(f: File) {
    const fd = new FormData(); fd.append("file", f);
    try { await users.uploadMyDocument(fd); toast.success("Uploaded"); qc.invalidateQueries({ queryKey: ["me", "documents"] }); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Upload failed"); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Personal details and verification documents.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Account details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {(["full_name", "email", "phone", "tin", "land_certificate"] as const).map((k) => (
            <div key={k} className="space-y-2">
              <Label className="capitalize">{k.replace("_", " ")}</Label>
              <Input value={form[k]} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} />
            </div>
          ))}
          <div className="sm:col-span-2"><Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save changes"}</Button></div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>ID documents</CardTitle><CardDescription>National ID, passport, or TIN certificate.</CardDescription></CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center gap-3">
            <Input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="w-[300px]" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadDoc(f); }} />
            <Button onClick={() => fileRef.current?.click()}><Upload className="mr-2 h-4 w-4" /> Upload</Button>
          </div>
          {docsQ.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> :
            <ul className="space-y-2">
              {(docsQ.data as MyDoc[] | undefined ?? []).map((d) => (
                <li key={String(d.id)} className="flex items-center justify-between rounded-md border p-3 text-sm">
                  <span>{d.document_type ?? "Document"}</span>
                  <StatusBadge status={d.status} />
                </li>
              ))}
              {((docsQ.data as MyDoc[] | undefined) ?? []).length === 0 && <p className="text-sm text-muted-foreground">No documents uploaded.</p>}
            </ul>}
        </CardContent>
      </Card>
    </div>
  );
}
