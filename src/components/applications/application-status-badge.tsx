import { Badge } from "@/components/ui/badge";
import type { ApplicationStatus } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { fr } from "@/lib/i18n/fr";

const STYLES: Record<ApplicationStatus, string> = {
  PENDING: "border-blue-200 bg-blue-50 text-blue-700",
  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REFUSED: "border-red-200 bg-red-50 text-red-700",
  WITHDRAWN: "border-slate-200 bg-slate-50 text-slate-500",
};

export function ApplicationStatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(STYLES[status], className)}>
      {fr.applicationStatuses[status]}
    </Badge>
  );
}
