import { z } from "zod";

export const defenseSchema = z.object({
  assignmentId: z.string().uuid("Dossier invalide"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure de début invalide"),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure de fin invalide"),
  roomId: z.string().uuid("Salle invalide"),
  jury1: z.string().uuid("Membre du jury invalide"),
  jury2: z.string().uuid("Membre du jury invalide"),
  jury3: z.string().uuid("Membre du jury invalide"),
  presidentId: z.string().uuid("Président du jury invalide"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const reportSchema = z.object({
  decision: z.enum(["ADMIS", "ADMIS_RESERVES", "ADJOURNE"]),
  grade: z.coerce
    .number()
    .min(0, "La note doit être comprise entre 0 et 20")
    .max(20, "La note doit être comprise entre 0 et 20"),
  observations: z.string().trim().max(4000).optional().or(z.literal("")),
});
