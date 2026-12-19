import { Badge } from "@/components/ui/badge";
import type { DefenseStatus } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { fr } from "@/lib/i18n/fr";

const STYLES: Record<DefenseStatus, string> = {
  SCHEDULED: "border-blue-200 bg-blue-50 text-blue-700",
  HELD: "border-amber-200 bg-amber-50 text-amber-700",
  REPORT_SUBMITTED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border-slate-200 bg-slate-50 text-slate-400",
};

export function DefenseStatusBadge({
  status,
  className,
}: {
  status: DefenseStatus;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(STYLES[status], className)}>
      {fr.defenseStatuses[status]}
    </Badge>
  );
}
