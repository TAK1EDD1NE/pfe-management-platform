import { expect, type Page } from "@playwright/test";

/** Mot de passe public des comptes de test du realm `estin` (socle P1). */
export const ESTIN_PASSWORD = "estin-dev";

/**
 * Connexion via le socle : formulaire de la plateforme (adresse @estin.dz) puis page
 * Keycloak du realm `estin`. Le compte n'existe plus dans la base du module PFE.
 */
export async function login(
  page: Page,
  email: string,
  password: string = ESTIN_PASSWORD,
): Promise<void> {
  await page.goto("/connexion");
  await page.getByLabel(/Adresse électronique institutionnelle/).fill(email);
  await page.getByRole("button", { name: /Continuer vers la connexion ESTIN/ }).click();
  await page.waitForURL(/\/realms\/estin\/protocol\/openid-connect\/auth/);
  await page.locator("#username").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("#kc-login").click();
}

/** Déconnexion : POST /deconnexion, fin de session Keycloak, retour au formulaire. */
export async function logout(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/connexion(\?.*)?$/);
}
