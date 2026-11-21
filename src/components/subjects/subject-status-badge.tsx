import { Badge } from "@/components/ui/badge";
import type { SubjectStatus } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { fr } from "@/lib/i18n/fr";

const STYLES: Record<SubjectStatus, string> = {
  DRAFT: "border-slate-200 bg-slate-100 text-slate-600",
  SUBMITTED: "border-blue-200 bg-blue-50 text-blue-700",
  UNDER_REVIEW: "border-amber-200 bg-amber-50 text-amber-700",
  CHANGES_REQUESTED: "border-orange-200 bg-orange-50 text-orange-700",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REFUSED: "border-red-200 bg-red-50 text-red-700",
  CLOSED: "border-slate-200 bg-slate-50 text-slate-400",
};

export function SubjectStatusBadge({
  status,
  className,
}: {
  status: SubjectStatus;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(STYLES[status], className)}>
      {fr.statuses[status]}
    </Badge>
  );
}
