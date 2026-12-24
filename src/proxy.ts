import { createIdentityProxy } from "@/lib/estin/identity/web/next";

// Fermé par défaut : toute page hors `/`, `/connexion/*`, `/deconnexion` et `/api/*` exige une
// session Keycloak (socle P1) ; `/admin/*`, `/enseignant/*` et `/etudiant/*` exigent le rôle
// correspondant. Le jeton d'accès (5 min) est renouvelé ici par le jeton de rafraîchissement.
export const proxy = createIdentityProxy();

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
