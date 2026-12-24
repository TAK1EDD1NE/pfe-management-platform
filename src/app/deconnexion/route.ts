// Déconnexion (POST) : révoque le jeton de rafraîchissement, efface la session, ferme Keycloak.
import { identityRoutes } from "@/lib/estin/identity/web/next";

export const POST = identityRoutes.logout.POST;
