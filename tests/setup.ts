import { installCoreDataMock } from "./helpers/core-data";

// Le module PFE n'a plus de comptes locaux : l'identité vient du socle (Keycloak, P1) et
// les données de référence de l'API du noyau (P2, maquette `fetch` simulée ici).
process.env.IDENTITY_SESSION_SECRET ??=
  "dev-session-secret-change-me-0123456789abcdef";
installCoreDataMock();
