import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { applications, payments, ApiError, toArray } from "@/lib/api";
import { useAuth, normalizeRole } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "sonner";
import { Upload, FileText, ArrowLeft, MessageSquare, History, CreditCard, CheckCircle2, XCircle, Stamp, FileSignature, Download } from "lucide-react";

export const Route = createFileRoute("/_app/applications/$id")({ component: ApplicationDetail });

interface AppDetail {
  id: string | number;
  arn?: string;
  status?: string;
  building_category?: string;
  intended_use?: string;
  plot_address?: string;
  woreda?: string;
  height_m?: number;
  floors_above?: number;
  floors_below?: number;
  floor_area_sqm?: number;
  project_value_etb?: number;
  calculated_fee?: number;
  architect_name?: string;
  contractor_name?: string;
  documents?: Document[];
  comments?: Comment[];
  history?: HistoryItem[];
  invoice_id?: string | number;
  invoice?: { id?: string | number; status?: string; amount_etb?: number };
  permit?: { permit_number?: string; permit_pdf_url?: string };
  consent?: { consent_pdf_url?: string };
}
interface Document { id: string | number; document_type?: string; file_path?: string; file_url?: string; uploaded_at?: string; validation_status?: string; }
interface Comment { id: string | number; author_name?: string; category?: string; content?: string; created_at?: string; resolution_status?: string; }
interface HistoryItem { id: string | number; previous_status?: string; new_status?: string; actor_name?: string; timestamp?: string; }

const DOC_TYPES = [
  "ARCHITECTURAL", "STRUCTURAL", "SANITARY", "ELECTRICAL",
  "SOIL_TEST", "PROFESSIONAL_LICENSE", "FIRE_SAFETY",
];
const COMMENT_CATEGORIES = [
  { v: "MISSING_INFO", l: "Missing information" },
  { v: "DRAWING_ERROR", l: "Drawing error" },
  { v: "CODE_NON_COMPLIANCE", l: "Code non-compliance" },
  { v: "CLARIFICATION", l: "Clarification needed" },
  { v: "OTHER", l: "Other" },
];

function ApplicationDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const role = normalizeRole(user?.role);
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ["application", id],
    queryFn: () => applications.get(id),
  });

  const timeline = useQuery({
    queryKey: ["application", id, "timeline"],
    queryFn: () => applications.timeline(id),
  });

  const fee = useQuery({
    queryKey: ["application", id, "fee"],
    queryFn: () => applications.fee(id),
  });

  if (detail.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading application…</p>;
  }
  if (detail.error) {
    return <p className="text-sm text-destructive">{(detail.error as Error).message}</p>;
  }

  const app = (detail.data ?? {}) as AppDetail;
  const status = String(app.status ?? "").toUpperCase();
  const docs = (app.documents ?? toArray<Document>(app as unknown)) as Document[];
  const comments = (app.comments ?? []) as Comment[];
  const history = toArray<HistoryItem>(timeline.data) ?? app.history ?? [];

  const canEdit = role === "APPLICANT" && (status === "DRAFT" || status === "REVISION_REQUIRED");
  const canSubmit = role === "APPLICANT" && status === "DRAFT";
  const canPay = role === "APPLICANT" && status === "PAYMENT_PENDING";
  const canReview = role === "REVIEW_OFFICER" && (status === "UNDER_REVIEW" || status === "AWAITING_ASSIGNMENT" || status === "REVISION_REQUIRED");
  const canApprove = role === "SENIOR_OFFICER" && (status === "AWAITING_SENIOR_APPROVAL" || status === "CONSENT_ISSUED");

  return (
    <div className="space-y-6">
      <div>
        <Link to="/applications" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to applications
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">Application {app.arn ?? app.id}</h1>
            <StatusBadge status={app.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {app.intended_use ?? "—"} &middot; Category {app.building_category ?? "—"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSubmit && <SubmitButton id={id} onDone={() => qc.invalidateQueries({ queryKey: ["application", id] })} />}
          {canPay && <PayButton invoiceId={(app.invoice?.id ?? app.invoice_id ?? id) as string | number} onDone={() => qc.invalidateQueries({ queryKey: ["application", id] })} />}
          {canApprove && <SeniorActions id={id} status={status} onDone={() => qc.invalidateQueries({ queryKey: ["application", id] })} />}
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="mr-1 h-4 w-4" /> Documents ({docs.length})</TabsTrigger>
          <TabsTrigger value="comments"><MessageSquare className="mr-1 h-4 w-4" /> Comments ({comments.length})</TabsTrigger>
          <TabsTrigger value="timeline"><History className="mr-1 h-4 w-4" /> Timeline</TabsTrigger>
          {canReview && <TabsTrigger value="review">Review</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Building details</CardTitle></CardHeader>
              <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
                <Detail label="Intended use" value={app.intended_use} />
                <Detail label="Category" value={app.building_category} />
                <Detail label="Height" value={app.height_m ? `${app.height_m} m` : undefined} />
                <Detail label="Floors above / below" value={`${app.floors_above ?? 0} / ${app.floors_below ?? 0}`} />
                <Detail label="Floor area" value={app.floor_area_sqm ? `${app.floor_area_sqm} sqm` : undefined} />
                <Detail label="Project value" value={app.project_value_etb ? `ETB ${Number(app.project_value_etb).toLocaleString()}` : undefined} />
                <Detail label="Plot address" value={app.plot_address} wide />
                <Detail label="Woreda" value={app.woreda} />
                <Detail label="Architect" value={app.architect_name} />
                <Detail label="Contractor" value={app.contractor_name} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> Fee</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="text-3xl font-bold">
                  ETB {Number((fee.data as { total?: number })?.total ?? app.calculated_fee ?? 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">Calculated permit fee.</p>
                {(app.permit?.permit_pdf_url || app.consent?.consent_pdf_url) && (
                  <div className="mt-4 space-y-2">
                    {app.consent?.consent_pdf_url && (
                      <a href={app.consent.consent_pdf_url} target="_blank" rel="noreferrer">
                        <Button variant="outline" size="sm" className="w-full"><Download className="mr-2 h-4 w-4" /> Planning consent PDF</Button>
                      </a>
                    )}
                    {app.permit?.permit_pdf_url && (
                      <a href={app.permit.permit_pdf_url} target="_blank" rel="noreferrer">
                        <Button variant="outline" size="sm" className="w-full"><Download className="mr-2 h-4 w-4" /> Permit PDF</Button>
                      </a>
                    )}
                  </div>
                )}
                {app.permit?.permit_number && (
                  <div className="mt-2 rounded-md border bg-muted/40 p-2 text-xs">
                    Permit number: <span className="font-mono font-semibold">{app.permit.permit_number}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsPanel id={id} docs={docs} canUpload={canEdit} onChange={() => qc.invalidateQueries({ queryKey: ["application", id] })} />
        </TabsContent>

        <TabsContent value="comments">
          <CommentsPanel id={id} comments={comments} role={role} canComment={canReview} onChange={() => qc.invalidateQueries({ queryKey: ["application", id] })} />
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader><CardTitle>Status history</CardTitle></CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No history entries yet.</p>
              ) : (
                <ol className="relative space-y-4 border-l pl-6">
                  {history.map((h) => (
                    <li key={String(h.id)} className="relative">
                      <span className="absolute -left-[27px] top-1 flex h-3 w-3 items-center justify-center rounded-full bg-primary" />
                      <div className="text-sm">
                        <span className="font-medium">{h.previous_status ?? "—"} → {h.new_status ?? "—"}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {h.actor_name ?? "System"} · {h.timestamp ? new Date(h.timestamp).toLocaleString() : ""}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {canReview && (
          <TabsContent value="review">
            <ReviewDecisionPanel id={id} onDone={() => qc.invalidateQueries({ queryKey: ["application", id] })} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function Detail({ label, value, wide }: { label: string; value?: string | number | null; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5">{value ?? "—"}</div>
    </div>
  );
}

function SubmitButton({ id, onDone }: { id: string | number; onDone: () => void }) {
  const m = useMutation({
    mutationFn: () => applications.submit(id),
    onSuccess: () => { toast.success("Submitted for payment"); onDone(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to submit"),
  });
  return <Button onClick={() => m.mutate()} disabled={m.isPending}><CheckCircle2 className="mr-2 h-4 w-4" />{m.isPending ? "Submitting…" : "Submit application"}</Button>;
}

function PayButton({ invoiceId, onDone }: { invoiceId: string | number; onDone: () => void }) {
  const m = useMutation({
    mutationFn: () => payments.pay(invoiceId),
    onSuccess: () => { toast.success("Payment confirmed"); onDone(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Payment failed"),
  });
  return <Button onClick={() => m.mutate()} disabled={m.isPending}><CreditCard className="mr-2 h-4 w-4" />{m.isPending ? "Processing…" : "Pay now (mock)"}</Button>;
}

function SeniorActions({ id, status, onDone }: { id: string | number; status: string; onDone: () => void }) {
  const consent = useMutation({
    mutationFn: () => applications.issueConsent(id),
    onSuccess: () => { toast.success("Planning consent issued"); onDone(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });
  const permit = useMutation({
    mutationFn: () => applications.issuePermit(id),
    onSuccess: () => { toast.success("Permit issued"); onDone(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });
  const reject = useMutation({
    mutationFn: () => applications.rejectFinal(id, { reason: "Rejected at senior approval" }),
    onSuccess: () => { toast.success("Application rejected"); onDone(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });
  return (
    <div className="flex gap-2">
      {status !== "CONSENT_ISSUED" && (
        <Button variant="outline" onClick={() => consent.mutate()} disabled={consent.isPending}><FileSignature className="mr-2 h-4 w-4" />Issue consent</Button>
      )}
      <Button onClick={() => permit.mutate()} disabled={permit.isPending}><Stamp className="mr-2 h-4 w-4" />Issue permit</Button>
      <Button variant="destructive" onClick={() => { if (confirm("Reject this application?")) reject.mutate(); }} disabled={reject.isPending}><XCircle className="mr-2 h-4 w-4" />Reject</Button>
    </div>
  );
}

function DocumentsPanel({ id, docs, canUpload, onChange }: { id: string | number; docs: Document[]; canUpload: boolean; onChange: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState("ARCHITECTURAL");
  const [uploading, setUploading] = useState(false);

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("document_type", type);
      await applications.uploadDocument(id, fd);
      toast.success("Document uploaded");
      onChange();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-4">
      {canUpload && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upload document</CardTitle>
            <CardDescription>PDF or DWG, up to 20MB.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div className="space-y-2">
              <Label>Document type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="w-[240px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((d) => <SelectItem key={d} value={d}>{d.replace("_", " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Input ref={fileRef} type="file" accept=".pdf,.dwg" className="w-[280px]" onChange={(e) => {
              const f = e.target.files?.[0]; if (f) void handleUpload(f);
            }} />
            <Button disabled={uploading} onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> {uploading ? "Uploading…" : "Choose file"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Submitted documents</CardTitle></CardHeader>
        <CardContent>
          {docs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="px-4 py-2">Type</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Uploaded</th><th className="px-4 py-2 text-right">View</th></tr>
                </thead>
                <tbody>
                  {docs.map((d) => (
                    <tr key={String(d.id)} className="border-t">
                      <td className="px-4 py-2">{d.document_type?.replace("_", " ") ?? "—"}</td>
                      <td className="px-4 py-2"><StatusBadge status={d.validation_status} /></td>
                      <td className="px-4 py-2 text-muted-foreground">{d.uploaded_at ? new Date(d.uploaded_at).toLocaleString() : "—"}</td>
                      <td className="px-4 py-2 text-right">
                        {(d.file_url || d.file_path) && (
                          <a href={d.file_url ?? d.file_path} target="_blank" rel="noreferrer">
                            <Button variant="ghost" size="sm">Open</Button>
                          </a>
                        )}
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

function CommentsPanel({ id, comments, role, canComment, onChange }: { id: string | number; comments: Comment[]; role: string; canComment: boolean; onChange: () => void }) {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("MISSING_INFO");

  const add = useMutation({
    mutationFn: () => applications.comment(id, { category, content }),
    onSuccess: () => { setContent(""); toast.success("Comment posted"); onChange(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });

  const resolve = useMutation({
    mutationFn: (cid: string | number) => applications.resolveComment(id, cid),
    onSuccess: () => { toast.success("Marked resolved"); onChange(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });

  return (
    <div className="space-y-4">
      {canComment && (
        <Card>
          <CardHeader><CardTitle className="text-base">Add review comment</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COMMENT_CATEGORIES.map((c) => <SelectItem key={c.v} value={c.v}>{c.l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Describe the issue or required change…" />
            <Button disabled={!content.trim() || add.isPending} onClick={() => add.mutate()}>
              {add.isPending ? "Posting…" : "Post comment"}
            </Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle className="text-base">All comments</CardTitle></CardHeader>
        <CardContent>
          {comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li key={String(c.id)} className="rounded-md border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{c.author_name ?? "Reviewer"}</span>
                        <span>·</span>
                        <span>{c.category?.replace("_", " ")}</span>
                        <span>·</span>
                        <span>{c.created_at ? new Date(c.created_at).toLocaleString() : ""}</span>
                        <StatusBadge status={c.resolution_status} />
                      </div>
                      <p className="text-sm">{c.content}</p>
                    </div>
                    {role === "REVIEW_OFFICER" && c.resolution_status !== "RESOLVED" && (
                      <Button variant="outline" size="sm" onClick={() => resolve.mutate(c.id)}>Mark resolved</Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ReviewDecisionPanel({ id, onDone }: { id: string | number; onDone: () => void }) {
  const [notes, setNotes] = useState("");
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED">("APPROVED");
  const m = useMutation({
    mutationFn: () => applications.reviewDecision(id, { decision, notes }),
    onSuccess: () => { toast.success(`Decision recorded: ${decision}`); onDone(); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed"),
  });
  return (
    <Card>
      <CardHeader><CardTitle>Submit review decision</CardTitle><CardDescription>Approval forwards to senior approval. Rejection requires detailed notes.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <Select value={decision} onValueChange={(v) => setDecision(v as "APPROVED" | "REJECTED")}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="APPROVED">Approve</SelectItem>
            <SelectItem value="REJECTED">Reject</SelectItem>
          </SelectContent>
        </Select>
        <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={decision === "REJECTED" ? "Explain rejection (min 100 chars) and cite regulation…" : "Optional notes…"} />
        <Button onClick={() => m.mutate()} disabled={m.isPending || (decision === "REJECTED" && notes.length < 100)}>
          {m.isPending ? "Submitting…" : `Submit ${decision.toLowerCase()}`}
        </Button>
      </CardContent>
    </Card>
  );
}
