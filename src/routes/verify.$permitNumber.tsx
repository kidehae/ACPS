import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { API_BASE } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Building2, ShieldCheck, ShieldAlert, Search } from "lucide-react";

export const Route = createFileRoute("/verify/$permitNumber")({ component: VerifyPage });

interface VerifyResult { valid?: boolean; status?: string; permit_number?: string; issue_date?: string; expiry_date?: string; applicant_name?: string; plot_address?: string; building_category?: string; }

function VerifyPage() {
  const { permitNumber } = Route.useParams();
  const [input, setInput] = useState(permitNumber || "");

  const q = useQuery({
    queryKey: ["verify", permitNumber],
    enabled: !!permitNumber,
    queryFn: async (): Promise<VerifyResult | null> => {
      const res = await fetch(`${API_BASE}/verify/${encodeURIComponent(permitNumber)}/`);
      if (!res.ok) return { valid: false };
      const ct = res.headers.get("content-type") ?? "";
      if (ct.includes("application/json")) return res.json();
      return { valid: true };
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground"><Building2 className="h-5 w-5" /></div>
            <span className="font-display text-lg font-semibold">ACPS · Public verification</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Card>
          <CardHeader>
            <CardTitle>Verify a construction permit</CardTitle>
            <CardDescription>Enter a permit number to check validity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              className="flex gap-2"
              onSubmit={(e) => { e.preventDefault(); if (input) window.location.href = `/verify/${encodeURIComponent(input)}`; }}
            >
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. CP-2025-000123" />
              <Button type="submit"><Search className="mr-2 h-4 w-4" /> Verify</Button>
            </form>

            {permitNumber && (
              q.isLoading ? <p className="text-sm text-muted-foreground">Checking…</p> :
              q.data?.valid === false ? (
                <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4">
                  <ShieldAlert className="mt-0.5 h-5 w-5 text-destructive" />
                  <div>
                    <div className="font-semibold text-destructive">Not a valid permit</div>
                    <div className="text-sm text-muted-foreground">No record found for {permitNumber}.</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4">
                    <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-700" />
                    <div>
                      <div className="font-semibold text-emerald-900">Valid permit</div>
                      <div className="text-sm text-emerald-900/80">{q.data?.permit_number ?? permitNumber}</div>
                    </div>
                  </div>
                  <dl className="grid gap-3 rounded-md border bg-card p-4 text-sm sm:grid-cols-2">
                    {q.data?.applicant_name && <Field k="Applicant" v={q.data.applicant_name} />}
                    {q.data?.plot_address && <Field k="Plot address" v={q.data.plot_address} />}
                    {q.data?.building_category && <Field k="Category" v={q.data.building_category} />}
                    {q.data?.issue_date && <Field k="Issued" v={new Date(q.data.issue_date).toLocaleDateString()} />}
                    {q.data?.expiry_date && <Field k="Expires" v={new Date(q.data.expiry_date).toLocaleDateString()} />}
                  </dl>
                </div>
              )
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{k}</dt>
      <dd className="mt-0.5">{v}</dd>
    </div>
  );
}
