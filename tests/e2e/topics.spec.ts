import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

async function tabTo(page: Page, target: Locator) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("Le lien attendu n'est pas atteignable par tabulation.");
}

test("le lien d'evitement place le focus sur le contenu", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /aller au contenu/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.locator("#contenu")).toBeFocused();
  await expect(page).toHaveURL(/#contenu$/);
});

test("parcourt la liste puis le detail d'un sujet", async ({ page }) => {
  page.on("pageerror", (error) => console.log("BROWSER_PAGE_ERROR", error.stack));
  page.on("console", (message) => {
    if (message.type() === "error") console.log("BROWSER_CONSOLE_ERROR", message.text());
  });
  page.on("requestfailed", (request) => console.log("BROWSER_REQUEST_FAILED", request.url(), request.failure()?.errorText));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(4);
  await expect(page.getByRole("navigation", { name: "Catégories" }).getByText("Actualités ESTM")).toBeVisible();
  await page.getByRole("link", { name: /forum estm/i }).click();
  try {
    await expect(page.getByRole("heading", { level: 1, name: /forum estm/i })).toBeVisible();
    await expect(page).toHaveURL(/\/topics\/forum-estm-mode-emploi$/);
  } catch {
    const alert = await page.getByRole("alert").innerText().catch(() => "aucune alerte");
    throw new Error(`URL après clic: ${page.url()}; alerte: ${alert}`);
  }
  await expect(page.getByText("Ce forum de démonstration permet de partager une question, une ressource ou un retour d'expérience. Les données affichées ici sont entièrement fictives.")).toBeVisible();
  await expect(page.getByRole("article").getByText("Actualités ESTM")).toBeVisible();
  await expect(page.getByText("Publié par Arona")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /commentaires/i })).toBeVisible();
  await expect(page.getByText("Aucun commentaire pour le moment.")).toBeVisible();
});

test("affiche un etat explicite pour un sujet inconnu", async ({ page }) => {
  await page.goto("/topics/sujet-inconnu");
  await expect(page.getByRole("heading", { level: 1, name: /introuvable/i })).toBeVisible();
  const returnLink = page.getByRole("link", { name: /revenir aux sujets/i });
  await tabTo(page, returnLink);
  await expect(returnLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
});

test("les huit catégories sont nommées", async ({ page }) => {
  await page.goto("/");

  const categories = page.getByRole("navigation", { name: "Catégories" });
  for (const name of [
    "Actualités ESTM",
    "Vie étudiante",
    "Technologie",
    "Management & entrepreneuriat",
    "Projets étudiants",
    "Carrières & stages",
    "Événements",
    "Ressources & conseils",
  ]) {
    await expect(categories.getByText(name)).toBeVisible();
  }
});

test("la navigation clavier et le contenu restent utilisables aux petites largeurs", async ({ page }) => {
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: /aller au contenu/i });
    await expect(skipLink).toBeFocused();
    const focusStyle = await skipLink.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(focusStyle.outlineStyle).not.toBe("none");
    expect(focusStyle.outlineWidth).not.toBe("0px");

    await page.keyboard.press("Enter");
    await expect(page.locator("#contenu")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const topicLink = page.getByRole("link", { name: /forum estm/i });
    await tabTo(page, topicLink);
    await expect(topicLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: /forum estm/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const returnLink = page.getByRole("link", { name: /retour aux sujets/i });
    await tabTo(page, returnLink);
    await expect(returnLink).toBeFocused();
    const returnFocus = await returnLink.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(returnFocus.outlineStyle).not.toBe("none");
    expect(returnFocus.outlineWidth).not.toBe("0px");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
  }
});
