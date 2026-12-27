import { expect, test } from "@playwright/test";

const apiControl = "http://127.0.0.1:3101/__test/mode";
const topicPath = "/topics/accessibilite-react-42";

test.beforeEach(async ({ request }) => {
  await request.post(apiControl, { data: { mode: "normal" } });
});

test("affiche les sujets distants et traduit le slug local en identifiant API", async ({ page }) => {
  await page.goto("/");

  const topicLink = page.getByRole("link", { name: /accessibilité react/i });
  await expect(topicLink).toHaveAttribute("href", topicPath);
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(
    page.getByRole("navigation", { name: "Catégories" }).getByText("Technologie"),
  ).toBeVisible();
  const routeStatuses: number[] = [];
  const browserErrorNames: string[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname === topicPath) routeStatuses.push(response.status());
  });
  page.on("pageerror", (error) => browserErrorNames.push(error.name));
  await topicLink.click();

  try {
    await expect(page).toHaveURL(topicPath);
  } catch {
    throw new Error(
      `Route non atteinte; statuts de navigation=${routeStatuses.join(",")}; erreurs navigateur=${browserErrorNames.join(",") || "aucune"}`,
    );
  }
  await expect(page.getByRole("heading", { level: 1, name: "Accessibilité React" })).toBeVisible();
  await expect(
    page.getByRole("article").first().getByText("Structure sémantique et navigation clavier."),
  ).toBeVisible();
  await expect(page.getByText("Merci pour ces repères.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
});

test("une ouverture directe retrouve le sujet et sa discussion", async ({ page }) => {
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(topicPath);

    await expect(page.getByRole("heading", { level: 1, name: "Accessibilité React" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Commentaires" })).toBeVisible();
    await expect(page.getByText("Merci pour ces repères.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Accessibilité React" })).toBeVisible();
    await expect(page.getByText("Merci pour ces repères.")).toBeVisible();
  }
});

test("affiche un état vide explicite lorsque l’API ne renvoie aucun commentaire", async ({ page, request }) => {
  await request.post(apiControl, { data: { mode: "empty-comments" } });
  await page.goto(topicPath);

  await expect(page.getByText("Aucun commentaire pour le moment.")).toBeVisible();
});

test("traduit un sujet API absent en page introuvable", async ({ page }) => {
  await page.goto("/topics/sujet-introuvable-999");

  await expect(page.getByRole("heading", { level: 1, name: /sujet introuvable/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /revenir aux sujets/i })).toBeVisible();
});

test("signale une panne sans réafficher le contenu fictif", async ({ page, request }) => {
  await request.post(apiControl, { data: { mode: "unavailable" } });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /publications temporairement indisponibles/i })).toBeVisible();
  await expect(
    page.getByRole("alert").filter({ hasText: /impossible de charger les données publiques/i }),
  ).toBeVisible();
  await expect(page.getByText("Forum ESTM : mode d'emploi")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /réessayer/i })).toHaveAttribute("href", "/");
});
