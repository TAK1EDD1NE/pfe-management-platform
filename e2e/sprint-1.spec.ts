import { expect, test } from "@playwright/test";
import { ESTIN_PASSWORD, login, logout } from "./helpers";

test("a teacher submits a topic that the administration validates", async ({
  page,
}) => {
  const title = `Sujet E2E ${Date.now()}`;

  await login(page, "ens-0010@estin.dz");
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

  await logout(page);

  await login(page, "adm-0001@estin.dz");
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
  await login(page, "etu-0083@estin.dz");
  await expect(page).toHaveURL(/\/etudiant$/);

  await page.goto("/admin");
  await expect(page.getByText("Accès refusé")).toBeVisible();
  await expect(page).toHaveURL(/\/admin$/);
});

test("wrong credentials are refused by the identity server", async ({ page }) => {
  await login(page, "ens-0010@estin.dz", "mauvais-mot-de-passe");
  await expect(page).toHaveURL(/\/realms\/estin\/login-actions\//);
  await expect(page.getByText(/mot de passe invalide/i)).toBeVisible();
});

test("an account without socle role is refused everywhere", async ({ page }) => {
  await login(page, "tst-0001@estin.dz", ESTIN_PASSWORD);
  // Le compte existe (mot de passe accepté par Keycloak) mais n'a aucun rôle du socle :
  // la plateforme reste fermée et renvoie vers le formulaire de connexion.
  await expect(page).toHaveURL(/\/connexion(\?.*)?$/);
});
