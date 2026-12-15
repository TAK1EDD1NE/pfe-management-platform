import type { DefenseStatus } from "@/lib/db/schema";

export const DEFENSE_DECISION_LABELS: Record<string, string> = {
  ADMIS: "Admis",
  ADMIS_RESERVES: "Admis avec réserves",
  ADJOURNE: "Adjourné",
};

export const DEFENSE_STATUS_ORDER: DefenseStatus[] = [
  "SCHEDULED",
  "HELD",
  "REPORT_SUBMITTED",
  "CANCELLED",
];
