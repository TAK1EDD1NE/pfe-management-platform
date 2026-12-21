import { expect, test, type Page } from "@playwright/test";

const REPORT_PDF = Buffer.from("%PDF-1.4\n% rapport de soutenance E2E\n");

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Adresse email institutionnelle").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

async function logout(page: Page) {
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test("defense is scheduled, reported and visible to the student", async ({ page }) => {
  await login(page, "admin@estin.dz", "Admin123!");
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/soutenances/nouvelle");
  const assignmentValue = await page.getByLabel("Dossier").evaluate(
    (element, name) => {
      const select = element as HTMLSelectElement;
      const option = Array.from(select.options).find((item) =>
        item.text.includes(name),
      );
      return option?.value ?? "";
    },
    "Zerrouki Mohamed",
  );
  expect(assignmentValue).not.toBe("");
  await page.getByLabel("Dossier").selectOption(assignmentValue);
  await page.getByLabel("Date").fill("2030-02-10");
  await page.getByLabel("Début").fill("09:00");
  await page.getByLabel("Fin").fill("10:00");
  await page
    .getByLabel("Président du jury")
    .selectOption({ label: "Benali Karim — Informatique" });
  await page.getByLabel("Membre du jury 1").selectOption({ label: "Benali Karim" });
  await page.getByLabel("Membre du jury 2").selectOption({ label: "Bouzid Yacine" });
  await page.getByLabel("Membre du jury 3").selectOption({ label: "Sahraoui Lila" });
  await page.getByRole("button", { name: "Programmer la soutenance" }).click();

  await expect(page).toHaveURL(/\/admin\/soutenances\/[0-9a-f-]+/);
  await expect(page.getByText("Programmée").first()).toBeVisible();
  await expect(page.getByText("Benali Karim").first()).toBeVisible();

  await logout(page);

  await login(page, "k.benali@estin.dz", "Prof123!");
  await expect(page).toHaveURL(/\/enseignant$/);
  await page.goto("/enseignant/soutenances");
  await page
    .locator("tr")
    .filter({ hasText: "Zerrouki Mohamed" })
    .getByRole("link", { name: "Ouvrir" })
    .click();
  await expect(page).toHaveURL(/\/enseignant\/soutenances\/[0-9a-f-]+/);

  await page.getByLabel("Décision").selectOption("ADMIS");
  await page.getByLabel("Note / 20").fill("16");
  await page.getByLabel("Observations du jury").fill("Travail solide et bien présenté.");
  await page.locator('input[type="file"]').setInputFiles({
    name: "rapport-soutenance.pdf",
    mimeType: "application/pdf",
    buffer: REPORT_PDF,
  });
  await page.getByRole("button", { name: "Déposer le rapport" }).click();

  await expect(page.getByText("Le rapport a été déposé.")).toBeVisible();
  await expect(page.getByText("Admis", { exact: true }).first()).toBeVisible();

  await logout(page);

  await login(page, "mohamed.zerrouki@estin.dz", "Etudiant123!");
  await expect(page).toHaveURL(/\/etudiant$/);
  await page.goto("/etudiant/soutenance");
  await expect(page.getByText("16.00 / 20")).toBeVisible();
  await expect(page.getByText("Admis", { exact: true }).first()).toBeVisible();

  const href = await page
    .getByRole("link", { name: "Télécharger" })
    .first()
    .getAttribute("href");
  const download = await page.request.get(href!);
  expect(download.status()).toBe(200);
  expect(download.headers()["content-type"]).toContain("application/pdf");

  await logout(page);

  await login(page, "admin@estin.dz", "Admin123!");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/soutenances");
  await expect(
    page
      .locator("tr")
      .filter({ hasText: "Zerrouki Mohamed" })
      .getByText("Rapport déposé")
      .first(),
  ).toBeVisible();
});
