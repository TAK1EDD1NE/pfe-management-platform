import { expect, test, type Page } from "@playwright/test";

const PDF = Buffer.from("%PDF-1.4\n% document de test E2E\n");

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

async function uploadPdf(page: Page, form: ReturnType<Page["locator"]>) {
  await form.locator('input[type="file"]').setInputFiles({
    name: "document-e2e.pdf",
    mimeType: "application/pdf",
    buffer: PDF,
  });
  await form.locator('button[type="submit"]').click();
}

test("documents complete the dossier and become downloadable", async ({ page }) => {
  await login(page, "y.bouzid@estin.dz", "Prof123!");
  await expect(page).toHaveURL(/\/enseignant$/);

  await page.goto("/enseignant/etudiants");
  await page
    .locator("tr")
    .filter({ hasText: "Bensalem" })
    .getByRole("link", { name: "Dossier" })
    .click();
  await expect(page).toHaveURL(/\/enseignant\/etudiants\/[0-9a-f-]+$/);
  await expect(page.getByText("Dossier incomplet")).toBeVisible();

  await uploadPdf(page, page.locator("form").filter({ hasText: "Autorisation" }));
  await expect(page.getByText("Le document a été déposé.")).toBeVisible();

  await logout(page);

  await login(page, "ilyes.bensalem@estin.dz", "Etudiant123!");
  await expect(page).toHaveURL(/\/etudiant$/);
  await page.goto("/etudiant/projet");
  await expect(page.getByText("Dossier incomplet")).toBeVisible();

  await uploadPdf(page, page.locator("form").filter({ hasText: "Mémoire final" }));
  await expect(page.getByText("Le document a été déposé.")).toBeVisible();

  await uploadPdf(
    page,
    page.locator("form").filter({ hasText: "Rapport de plagiat" }),
  );
  await expect(page.getByText("Dossier complet")).toBeVisible();

  const downloadHref = await page
    .getByRole("link", { name: "Télécharger" })
    .first()
    .getAttribute("href");
  expect(downloadHref).toBeTruthy();
  const download = await page.request.get(downloadHref!);
  expect(download.status()).toBe(200);
  expect(download.headers()["content-type"]).toContain("application/pdf");

  await logout(page);

  await login(page, "admin@estin.dz", "Admin123!");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/dossiers");
  await expect(
    page.locator("tr").filter({ hasText: "Bensalem" }).getByText("Complet").first(),
  ).toBeVisible();
});
