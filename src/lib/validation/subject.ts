import { z } from "zod";

export const subjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Le titre doit contenir au moins 5 caractères")
    .max(160, "Le titre est trop long"),
  description: z
    .string()
    .trim()
    .min(40, "La description doit contenir au moins 40 caractères"),
  problem: z
    .string()
    .trim()
    .min(20, "La problématique doit contenir au moins 20 caractères"),
  objectives: z
    .string()
    .trim()
    .min(20, "Les objectifs doivent contenir au moins 20 caractères"),
  technologies: z
    .string()
    .trim()
    .min(3, "Indiquez au moins une technologie ou un outil"),
  skills: z
    .string()
    .trim()
    .min(3, "Indiquez les compétences attendues"),
  conditions: z.string().trim().max(2000).optional().or(z.literal("")),
  capacity: z.coerce
    .number()
    .int("La capacité doit être un nombre entier")
    .min(1, "La capacité minimale est de 1 étudiant")
    .max(4, "La capacité maximale est de 4 étudiants"),
});

export type SubjectInput = z.infer<typeof subjectSchema>;

export const reviewSchema = z.object({
  subjectId: z.string().uuid(),
  decision: z.enum(["APPROVED", "REFUSED", "CHANGES_REQUESTED"]),
  comment: z.string().trim().max(2000).optional().or(z.literal("")),
});

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Données invalides";
}
