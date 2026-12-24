import { expect, test } from "@playwright/test";
import { login, logout } from "./helpers";

test("student applies, teacher assigns, administration exports", async ({ page }) => {
  const motivation = `Candidature E2E ${Date.now()}`;

  // etu-0055 (Nassim Mansouri) n'a ni candidature ni affectation dans le jeu de départ.
  await login(page, "etu-0055@estin.dz");
  await expect(page).toHaveURL(/\/etudiant$/);

  await page.goto("/etudiant/sujets");
  await page
    .getByText("Prédiction du trafic urbain par apprentissage automatique")
    .first()
    .click();
  await expect(page).toHaveURL(/\/etudiant\/sujets\/[0-9a-f-]+$/);

  await page.getByLabel("Motivation (facultative)").fill(motivation);
  await page.getByRole("button", { name: "Déposer ma candidature" }).click();
  await expect(page.getByText("Votre candidature a été enregistrée")).toBeVisible();

  await logout(page);

  // ens-0010 (Meriem Lounis) est l'enseignante du sujet « Prédiction du trafic urbain ».
  await login(page, "ens-0010@estin.dz");
  await expect(page).toHaveURL(/\/enseignant$/);

  await page.goto("/enseignant/candidatures");
  const card = page
    .locator('[data-testid^="application-"]')
    .filter({ hasText: motivation });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Accepter et affecter" }).click();
  await expect(page.getByText("La décision a été enregistrée")).toBeVisible();

  await logout(page);

  await login(page, "etu-0055@estin.dz");
  await expect(page).toHaveURL(/\/etudiant$/);
  await page.goto("/etudiant");
  await expect(
    page.getByText("Prédiction du trafic urbain par apprentissage automatique").first(),
  ).toBeVisible();

  await logout(page);

  await login(page, "adm-0001@estin.dz");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/affectations");
  await expect(page.getByText("Mansouri Nassim").first()).toBeVisible();

  const pdf = await page.request.get("/api/exports/affectations?format=pdf");
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");

  const xlsx = await page.request.get("/api/exports/affectations?format=xlsx");
  expect(xlsx.status()).toBe(200);
  expect(xlsx.headers()["content-type"]).toContain("spreadsheetml");
});
