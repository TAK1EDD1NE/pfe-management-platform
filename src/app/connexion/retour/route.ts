// Retour de Keycloak : vérifie le jeton, ouvre la session chiffrée en cookie.
import { identityRoutes } from "@/lib/estin/identity/web/next";

export const GET = identityRoutes.callback.GET;
