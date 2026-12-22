import { expect, test, type Page } from "@playwright/test";

async function logout(page: Page) {
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Adresse email institutionnelle").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

test("student applies, teacher assigns, administration exports", async ({ page }) => {
  const motivation = `Candidature E2E ${Date.now()}`;

  await login(page, "islam.boudja@estin.dz", "Etudiant123!");
  await expect(page).toHaveURL(/\/etudiant$/);

  await page.goto("/etudiant/sujets");
  await page.getByText("Détection de fraude bancaire en temps réel").first().click();
  await expect(page).toHaveURL(/\/etudiant\/sujets\/[0-9a-f-]+$/);

  await page.getByLabel("Motivation (facultative)").fill(motivation);
  await page.getByRole("button", { name: "Déposer ma candidature" }).click();
  await expect(page.getByText("Votre candidature a été enregistrée")).toBeVisible();

  await logout(page);

  await login(page, "y.bouzid@estin.dz", "Prof123!");
  await expect(page).toHaveURL(/\/enseignant$/);

  await page.goto("/enseignant/candidatures");
  const card = page
    .locator('[data-testid^="application-"]')
    .filter({ hasText: motivation });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Accepter et affecter" }).click();
  await expect(page.getByText("La décision a été enregistrée")).toBeVisible();

  await logout(page);

  await login(page, "islam.boudja@estin.dz", "Etudiant123!");
  await expect(page).toHaveURL(/\/etudiant$/);
  await page.goto("/etudiant");
  await expect(
    page.getByText("Détection de fraude bancaire en temps réel").first(),
  ).toBeVisible();

  await logout(page);

  await login(page, "admin@estin.dz", "Admin123!");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/affectations");
  await expect(page.getByText("Boudja Islam").first()).toBeVisible();

  const pdf = await page.request.get("/api/exports/affectations?format=pdf");
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");

  const xlsx = await page.request.get("/api/exports/affectations?format=xlsx");
  expect(xlsx.status()).toBe(200);
  expect(xlsx.headers()["content-type"]).toContain("spreadsheetml");
});
