import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Adresse email institutionnelle").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

test("a teacher submits a topic that the administration validates", async ({
  page,
}) => {
  const title = `Sujet E2E ${Date.now()}`;

  await login(page, "k.benali@estin.dz", "Prof123!");
  await expect(page).toHaveURL(/\/enseignant$/);

  await page.goto("/enseignant/sujets/nouveau");
  await page.getByLabel(/Titre du sujet/).fill(title);
  await page
    .getByLabel(/Description détaillée/)
    .fill(
      "Plateforme de démonstration couvrant la gestion complète des projets de fin d'études.",
    );
  await page
    .getByLabel(/Problématique/)
    .fill("Le processus de gestion des PFE est encore manuel et dispersé.");
  await page
    .getByLabel(/Objectifs et résultats/)
    .fill("Centraliser les sujets, les candidatures et les documents.");
  await page.getByLabel(/Technologies et outils/).fill("Next.js, PostgreSQL");
  await page.getByLabel(/Compétences préalables/).fill("TypeScript, SQL");
  await page.getByRole("button", { name: "Soumettre à validation" }).click();

  await expect(page).toHaveURL(/\/enseignant\/sujets\/[0-9a-f-]+(\?.*)?$/);
  await expect(page.getByText("Soumis", { exact: true }).first()).toBeVisible();
  const teacherUrl = new URL(page.url());
  const subjectId = teacherUrl.pathname.split("/").pop();

  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await login(page, "admin@estin.dz", "Admin123!");
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto(`/admin/sujets/${subjectId}`);
  await page
    .getByLabel(/Commentaire/)
    .fill("Sujet conforme au cahier des charges du module.");
  await page.getByRole("button", { name: "Valider et publier" }).click();

  await expect(page.getByText("La décision a été enregistrée")).toBeVisible();
  await expect(page.getByText("Validé", { exact: true }).first()).toBeVisible();

  await page.goto("/admin/journal");
  await expect(page.getByText("a validé un sujet").first()).toBeVisible();
});

test("a student cannot reach the administration area", async ({ page }) => {
  await login(page, "amine.mansouri@estin.dz", "Etudiant123!");
  await expect(page).toHaveURL(/\/etudiant$/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/etudiant$/);
});

test("wrong credentials get a French error message", async ({ page }) => {
  await login(page, "k.benali@estin.dz", "mauvais-mot-de-passe");
  await expect(
    page.getByText("Email ou mot de passe incorrect."),
  ).toBeVisible();
});
