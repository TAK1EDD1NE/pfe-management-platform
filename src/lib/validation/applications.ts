import { z } from "zod";

export const applicationSchema = z.object({
  subjectId: z.string().uuid("Sujet invalide"),
  motivation: z
    .string()
    .trim()
    .max(2000, "La motivation est trop longue")
    .optional()
    .or(z.literal("")),
});

export const applicationDecisionSchema = z.object({
  applicationId: z.string().uuid("Candidature invalide"),
  decision: z.enum(["ACCEPTED", "REFUSED"]),
  note: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const cancelAssignmentSchema = z.object({
  assignmentId: z.string().uuid("Affectation invalide"),
  reason: z
    .string()
    .trim()
    .min(5, "Le motif d'annulation est obligatoire"),
});
