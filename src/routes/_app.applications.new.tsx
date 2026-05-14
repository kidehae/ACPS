import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { applications, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/applications/new")({ component: NewApplication });

interface FormData {
  building_category: string;
  intended_use: string;
  height_m: string;
  floors_above: string;
  floors_below: string;
  floor_area_sqm: string;
  plot_address: string;
  plot_gps_lat: string;
  plot_gps_lng: string;
  subcity_id: string;
  woreda: string;
  architect_name: string;
  architect_license: string;
  contractor_name: string;
  contractor_license: string;
  project_value_etb: string;
}

const initial: FormData = {
  building_category: "B",
  intended_use: "",
  height_m: "",
  floors_above: "",
  floors_below: "0",
  floor_area_sqm: "",
  plot_address: "",
  plot_gps_lat: "",
  plot_gps_lng: "",
  subcity_id: "",
  woreda: "",
  architect_name: "",
  architect_license: "",
  contractor_name: "",
  contractor_license: "",
  project_value_etb: "",
};

function autoCategory(form: FormData): string {
  const floors = Number(form.floors_above || 0);
  const span = Number(form.height_m || 0);
  if (floors <= 1 && span <= 7) return "A";
  return form.building_category === "C" ? "C" : "B";
}

function NewApplication() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<FormData>(initial);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof FormData>(k: K, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  const detected = autoCategory(form);
  const project = Number(form.project_value_etb || 0);
  const fee = project < 2_500_000 ? Math.round(project / 2000 + 300) : Math.round(project * 0.0008 + 1000);

  async function submit() {
    setLoading(true);
    try {
      const payload = {
        building_category: detected,
        intended_use: form.intended_use,
        height_m: Number(form.height_m || 0),
        floors_above: Number(form.floors_above || 0),
        floors_below: Number(form.floors_below || 0),
        floor_area_sqm: Number(form.floor_area_sqm || 0),
        plot_address: form.plot_address,
        plot_gps_lat: form.plot_gps_lat ? Number(form.plot_gps_lat) : null,
        plot_gps_lng: form.plot_gps_lng ? Number(form.plot_gps_lng) : null,
        subcity_id: form.subcity_id || null,
        woreda: form.woreda,
        architect_name: form.architect_name,
        architect_license: form.architect_license,
        contractor_name: form.contractor_name,
        contractor_license: form.contractor_license,
        project_value_etb: project,
      };
      const res = (await applications.create(payload)) as { id?: string | number; arn?: string };
      toast.success(`Draft created${res.arn ? ` — ${res.arn}` : ""}`);
      if (res.id) navigate({ to: "/applications/$id", params: { id: String(res.id) } });
      else navigate({ to: "/applications" });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create application");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">New construction permit application</h1>
        <p className="mt-1 text-sm text-muted-foreground">Step {step} of 3</p>
      </div>

      <div className="flex gap-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= step ? "bg-primary" : "bg-muted"}`} />
        ))}
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Building details</CardTitle>
            <CardDescription>Specifications used to auto-classify the building category.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Intended use">
                <Input value={form.intended_use} onChange={(e) => set("intended_use", e.target.value)} placeholder="Residential / Office / Mixed-use" />
              </Field>
              <Field label="Estimated project value (ETB)">
                <Input type="number" min="0" value={form.project_value_etb} onChange={(e) => set("project_value_etb", e.target.value)} />
              </Field>
              <Field label="Height (m)">
                <Input type="number" min="0" value={form.height_m} onChange={(e) => set("height_m", e.target.value)} />
              </Field>
              <Field label="Floors above ground">
                <Input type="number" min="0" value={form.floors_above} onChange={(e) => set("floors_above", e.target.value)} />
              </Field>
              <Field label="Floors below ground">
                <Input type="number" min="0" value={form.floors_below} onChange={(e) => set("floors_below", e.target.value)} />
              </Field>
              <Field label="Floor area (sqm)">
                <Input type="number" min="0" value={form.floor_area_sqm} onChange={(e) => set("floor_area_sqm", e.target.value)} />
              </Field>
              <Field label="Building category override">
                <Select value={form.building_category} onValueChange={(v) => set("building_category", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Category A — single-story, ≤7m span</SelectItem>
                    <SelectItem value="B">Category B — multi-story / larger</SelectItem>
                    <SelectItem value="C">Category C — fire-safety required</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="rounded-md border bg-muted/40 p-4 text-sm">
              <div><span className="font-medium">Auto-detected category:</span> {detected}</div>
              <div className="mt-1 text-muted-foreground">Estimated fee: <span className="font-semibold text-foreground">ETB {fee.toLocaleString()}</span></div>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Plot &amp; location</CardTitle>
            <CardDescription>Where will construction take place?</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Plot address" wide>
              <Textarea value={form.plot_address} onChange={(e) => set("plot_address", e.target.value)} rows={2} />
            </Field>
            <Field label="Subcity">
              <Input value={form.subcity_id} onChange={(e) => set("subcity_id", e.target.value)} placeholder="e.g. Bole" />
            </Field>
            <Field label="Woreda">
              <Input value={form.woreda} onChange={(e) => set("woreda", e.target.value)} />
            </Field>
            <Field label="GPS latitude">
              <Input value={form.plot_gps_lat} onChange={(e) => set("plot_gps_lat", e.target.value)} placeholder="9.0123" />
            </Field>
            <Field label="GPS longitude">
              <Input value={form.plot_gps_lng} onChange={(e) => set("plot_gps_lng", e.target.value)} placeholder="38.7468" />
            </Field>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Professionals</CardTitle>
            <CardDescription>Registered architect and contractor details.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Architect name">
              <Input value={form.architect_name} onChange={(e) => set("architect_name", e.target.value)} />
            </Field>
            <Field label="Architect license">
              <Input value={form.architect_license} onChange={(e) => set("architect_license", e.target.value)} />
            </Field>
            <Field label="Contractor name">
              <Input value={form.contractor_name} onChange={(e) => set("contractor_name", e.target.value)} />
            </Field>
            <Field label="Contractor license">
              <Input value={form.contractor_license} onChange={(e) => set("contractor_license", e.target.value)} />
            </Field>
            <div className="sm:col-span-2 rounded-md border bg-muted/40 p-4 text-sm">
              <div className="font-medium">Summary</div>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>Category: <span className="text-foreground">{detected}</span></li>
                <li>Use: <span className="text-foreground">{form.intended_use || "—"}</span></li>
                <li>Address: <span className="text-foreground">{form.plot_address || "—"}</span></li>
                <li>Estimated fee: <span className="text-foreground font-medium">ETB {fee.toLocaleString()}</span></li>
              </ul>
              <p className="mt-3 text-xs">After creating, you'll upload required documents on the application page, then submit for review.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-between">
        <Button variant="outline" disabled={step === 1} onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>Back</Button>
        {step < 3 ? (
          <Button onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}>Continue</Button>
        ) : (
          <Button onClick={submit} disabled={loading}>{loading ? "Creating…" : "Create draft"}</Button>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`space-y-2 ${wide ? "sm:col-span-2" : ""}`}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
