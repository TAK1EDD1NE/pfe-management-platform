import { expect, test } from "@playwright/test";
import { login, logout } from "./helpers";

const REPORT_PDF = Buffer.from("%PDF-1.4\n% rapport de soutenance E2E\n");

test("defense is scheduled, reported and visible to the student", async ({ page }) => {
  // etu-0083 (Karim Ouali) a un dossier complet sur le sujet d'ens-0009 (télémédecine).
  await login(page, "adm-0001@estin.dz");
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
    "Ouali Karim",
  );
  expect(assignmentValue).not.toBe("");
  await page.getByLabel("Dossier").selectOption(assignmentValue);
  await page.getByLabel("Date").fill("2030-02-10");
  await page.getByLabel("Début").fill("09:00");
  await page.getByLabel("Fin").fill("10:00");
  // Jury : encadrant ens-0009 exclu ; président ens-0010 (Lounis Meriem), membres ens-0001, ens-0002.
  await page.getByLabel("Président du jury").selectOption("ens-0010");
  await page.getByLabel("Membre du jury 1").selectOption("ens-0010");
  await page.getByLabel("Membre du jury 2").selectOption("ens-0001");
  await page.getByLabel("Membre du jury 3").selectOption("ens-0002");
  await page.getByRole("button", { name: "Programmer la soutenance" }).click();

  await expect(page).toHaveURL(/\/admin\/soutenances\/[0-9a-f-]+/);
  await expect(page.getByText("Programmée").first()).toBeVisible();
  await expect(page.getByText("Lounis Meriem").first()).toBeVisible();

  await logout(page);

  // Le président du jury (ens-0010) dépose le rapport de soutenance.
  await login(page, "ens-0010@estin.dz");
  await expect(page).toHaveURL(/\/enseignant$/);
  await page.goto("/enseignant/soutenances");
  await page
    .locator("tr")
    .filter({ hasText: "Ouali Karim" })
    .getByRole("link", { name: "Ouvrir" })
    .click();
  await expect(page).toHaveURL(/\/enseignant\/soutenances\/[0-9a-f-]+$/);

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

  await login(page, "etu-0083@estin.dz");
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

  await login(page, "adm-0001@estin.dz");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/soutenances");
  await expect(
    page
      .locator("tr")
      .filter({ hasText: "Ouali Karim" })
      .getByText("Rapport déposé")
      .first(),
  ).toBeVisible();
});
