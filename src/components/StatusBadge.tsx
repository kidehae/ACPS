import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const map: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft", cls: "bg-muted text-muted-foreground" },
  PAYMENT_PENDING: { label: "Payment pending", cls: "bg-amber-100 text-amber-900" },
  AWAITING_ASSIGNMENT: { label: "Awaiting assignment", cls: "bg-sky-100 text-sky-900" },
  UNDER_REVIEW: { label: "Under review", cls: "bg-blue-100 text-blue-900" },
  REVISION_REQUIRED: { label: "Revision required", cls: "bg-orange-100 text-orange-900" },
  AWAITING_SENIOR_APPROVAL: { label: "Awaiting senior approval", cls: "bg-violet-100 text-violet-900" },
  CONSENT_ISSUED: { label: "Consent issued", cls: "bg-emerald-100 text-emerald-900" },
  PERMIT_ISSUED: { label: "Permit issued", cls: "bg-emerald-200 text-emerald-900" },
  COMPLETED: { label: "Completed", cls: "bg-emerald-300 text-emerald-950" },
  REJECTED: { label: "Rejected", cls: "bg-rose-100 text-rose-900" },
  APPROVED: { label: "Approved", cls: "bg-emerald-100 text-emerald-900" },
  RESOLVED: { label: "Resolved", cls: "bg-emerald-100 text-emerald-900" },
  OPEN: { label: "Open", cls: "bg-amber-100 text-amber-900" },
  PAID: { label: "Paid", cls: "bg-emerald-100 text-emerald-900" },
  ACTIVE: { label: "Active", cls: "bg-emerald-100 text-emerald-900" },
  INACTIVE: { label: "Inactive", cls: "bg-muted text-muted-foreground" },
};

export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return <Badge variant="outline">—</Badge>;
  const key = String(status).toUpperCase();
  const conf = map[key] ?? { label: status, cls: "bg-muted text-muted-foreground" };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", conf.cls)}>{conf.label}</span>;
}
