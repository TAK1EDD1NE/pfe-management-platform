// Le flux OIDC (PKCE, redirection vers Keycloak) vient de @estin/identity-web (socle P1).
import { identityRoutes } from "@/lib/estin/identity/web/next";

export const GET = identityRoutes.login.GET;
export const POST = identityRoutes.login.POST;
