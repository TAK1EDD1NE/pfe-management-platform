import { CoreDataError } from "./client";

/**
 * Jeton porté vers l'API du référentiel : celui de l'utilisateur connecté (le noyau applique
 * les règles de rôle et la minimisation des champs), ou `CORE_DATA_TOKEN` pour les tests et
 * les scripts locaux (jeton de maquette P2, ex. sortie de `mock/token.mjs`).
 */
export async function coreDataToken(): Promise<string> {
  const staticToken = process.env.CORE_DATA_TOKEN?.trim();
  if (staticToken) return staticToken;
  const { getAccessToken } = await import("@/lib/estin/identity/web/next");
  const token = await getAccessToken();
  if (!token) {
    throw new CoreDataError(
      401,
      "AUTH_TOKEN_MISSING",
      "Aucune session : impossible d'interroger le référentiel ESTIN.",
    );
  }
  return token;
}
