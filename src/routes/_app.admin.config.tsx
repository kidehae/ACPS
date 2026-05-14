import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { admin, ApiError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/admin/config")({ component: AdminConfig });

function AdminConfig() {
  const [fee, setFee] = useState({ small_divisor: "2000", small_fixed: "300", large_rate: "0.0008", large_fixed: "1000", threshold: "2500000" });
  const [sla, setSla] = useState({ review_days: "10", reminder_days: "7" });

  async function saveFee() {
    try { await admin.updateFeeSchedule(fee); toast.success("Fee schedule updated"); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Failed"); }
  }
  async function saveSla() {
    try { await admin.updateSlaThresholds(sla); toast.success("SLA thresholds updated"); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Failed"); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configuration</h1>
        <p className="mt-1 text-sm text-muted-foreground">Fee schedule and SLA thresholds.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Fee schedule</CardTitle><CardDescription>Used to calculate the permit fee.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(fee) as (keyof typeof fee)[]).map((k) => (
            <div key={k} className="space-y-2"><Label className="capitalize">{k.replace("_", " ")}</Label><Input value={fee[k]} onChange={(e) => setFee({ ...fee, [k]: e.target.value })} /></div>
          ))}
          <div className="sm:col-span-2"><Button onClick={saveFee}>Save fee schedule</Button></div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>SLA thresholds</CardTitle><CardDescription>Working days for review and reminders.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(sla) as (keyof typeof sla)[]).map((k) => (
            <div key={k} className="space-y-2"><Label className="capitalize">{k.replace("_", " ")}</Label><Input value={sla[k]} onChange={(e) => setSla({ ...sla, [k]: e.target.value })} /></div>
          ))}
          <div className="sm:col-span-2"><Button onClick={saveSla}>Save SLA thresholds</Button></div>
        </CardContent>
      </Card>
    </div>
  );
}
