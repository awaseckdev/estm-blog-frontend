import { expect, test } from "@playwright/test";

const MEMBER_EMAIL = "member@example.test";
const LOCAL_PASSPHRASE = "local-test-passphrase";

test("affiche les liens d’accueil, de publication, d’inscription et de connexion pour un visiteur", async ({ page }) => {
  await page.goto("/");

  const accountNavigation = page.getByRole("navigation", { name: "Compte" });
  await expect(accountNavigation.getByRole("link", { name: "Accueil", exact: true })).toBeVisible();
  await expect(accountNavigation.getByRole("link", { name: "Publier un sujet", exact: true })).toBeVisible();
  await expect(accountNavigation.getByRole("link", { name: "Inscription", exact: true })).toBeVisible();
  await expect(accountNavigation.getByRole("link", { name: "Connexion", exact: true })).toBeVisible();
  await expect(accountNavigation.getByRole("link", { name: "Créer un compte" })).toHaveCount(0);
  await expect(accountNavigation.getByRole("link", { name: "Se connecter", exact: true })).toHaveCount(0);
});

test("publier un sujet redirige un visiteur vers la connexion", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Compte" })
    .getByRole("link", { name: "Publier un sujet", exact: true })
    .click();

  await expect(page).toHaveURL(/\/login\?next=%2Fnouveau-sujet$/);
});

test("demande puis confirme une inscription sans confirmer une réponse 202", async ({ page }) => {
  await page.goto("/inscription");

  await page.getByLabel("Adresse e-mail").fill("nouveau@example.test");
  await page.getByRole("button", { name: "Demander un code" }).click();
  await expect(page.getByText("Code demandé pour nouveau@example.test")).toBeVisible();

  await page.getByLabel("Code reçu").fill("123456");
  await page.getByLabel("Nom affiché").fill("Nouveau membre");
  await page.getByLabel("Mot de passe").fill("motdepasse1234");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();

  await expect(page.getByRole("heading", { name: "Compte créé" })).toBeVisible();
  await expect(page.getByText("Votre compte membre a été confirmé.")).toBeVisible();
});

async function submitLogin(
  page: import("@playwright/test").Page,
  email: string,
  passphrase = LOCAL_PASSPHRASE,
) {
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(passphrase);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

test("connecte via le serveur, restaure la page demandée et protège la session par cookie", async ({
  page,
  context,
}) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  await submitLogin(page, MEMBER_EMAIL);

  try {
    await expect(page).toHaveURL("/account");
  } catch {
    const messages = await page.getByRole("alert").allInnerTexts();
    throw new Error(
      `Connexion non redirigée (${new URL(page.url()).pathname}); message: ${messages.join(" | ") || "absent"}`,
    );
  }
  await expect(page.getByRole("heading", { name: "Mon compte" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Compte" }).getByText("Membre fictif")).toBeVisible();
  await expect(page.getByText(MEMBER_EMAIL)).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Compte" }).getByRole("link", {
    name: "Mon compte",
  })).toBeVisible();
  const accountNavigation = await page.getByRole("navigation", { name: "Compte" }).boundingBox();
  const brand = await page.getByRole("link", { name: "Blog ESTM" }).boundingBox();
  if ((page.viewportSize()?.width ?? 0) > 736) {
    expect(brand?.x).toBeLessThan(accountNavigation?.x ?? 0);
  } else {
    expect(accountNavigation?.x).toBeLessThan(brand?.x ?? 0);
  }

  const sessionCookie = (await context.cookies()).find((cookie) =>
    cookie.name === "estm_member_session");
  expect(sessionCookie).toMatchObject({ httpOnly: true, secure: false, sameSite: "Lax" });
  expect(await page.evaluate(() => document.cookie)).not.toContain("estm_member_session");
  expect(await page.evaluate(() => ({
    localStorage: window.localStorage.length,
    sessionStorage: window.sessionStorage.length,
  }))).toEqual({ localStorage: 0, sessionStorage: 0 });
});

test("refuse les identifiants invalides et distingue les refus, limites et indisponibilités", async ({
  page,
}) => {
  await page.goto("/login");

  await submitLogin(page, MEMBER_EMAIL, "wrong-local-password");
  await expect(page.getByRole("alert")
    .filter({ hasText: /adresse e-mail ou le mot de passe/i })).toBeVisible();
  await expect(page).toHaveURL("/login");

  await submitLogin(page, "forbidden@example.test");
  await expect(page.getByRole("alert").filter({ hasText: /pas autorisé/i })).toBeVisible();

  await submitLogin(page, "limited@example.test");
  await expect(page.getByRole("alert")
    .filter({ hasText: /attendez avant de réessayer/i })).toBeVisible();

  await submitLogin(page, "unavailable@example.test");
  await expect(page.getByRole("alert")
    .filter({ hasText: /temporairement indisponible/i })).toBeVisible();
});

const accountErrorCases = [
  ["403", "account-forbidden@example.test", /n’est pas autorisée/i],
  ["429", "account-limited@example.test", /attendez avant de réessayer/i],
  ["503", "account-unavailable@example.test", /temporairement indisponible/i],
] as const;

for (const [status, email, message] of accountErrorCases) {
  test(`affiche le refus ${status} renvoyé pour le compte courant`, async ({ page }) => {
    await page.goto("/login");
    await submitLogin(page, email);
    await expect(page).toHaveURL("/account");
    await expect(page.getByRole("heading", {
      name: "Compte temporairement indisponible",
    })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: message }).first()).toBeVisible();
  });
}

test("redirige uniquement vers une destination locale après connexion", async ({ page }) => {
  await page.goto("/login?next=%2F%2Fevil.example");
  await submitLogin(page, MEMBER_EMAIL);

  await expect(page).toHaveURL("/account");
  await expect(page.getByRole("heading", { name: "Mon compte" })).toBeVisible();
});

test("un membre crée un sujet dans une catégorie puis voit sa publication", async ({ page }) => {
  await page.goto("/login?next=%2Fnouveau-sujet");
  await submitLogin(page, MEMBER_EMAIL);
  await expect(page).toHaveURL("/nouveau-sujet");

  await page.getByLabel("Titre").fill("Sujet créé depuis le site");
  await page.getByLabel("Catégorie").selectOption("8");
  await page.getByLabel("Contenu").fill("Contenu publié depuis le formulaire membre.");
  await page.getByRole("button", { name: "Publier le sujet" }).click();

  await expect(page).toHaveURL(/\/topics\/sujet-cree-depuis-le-site-43\?topic=published$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sujet créé depuis le site" })).toBeVisible();
  await expect(page.getByText("Contenu publié depuis le formulaire membre.", { exact: true })).toBeVisible();
});

test("publie un commentaire avec la session membre puis l’affiche", async ({ page }) => {
  await page.goto("/login?next=%2Ftopics%2Faccessibilite-react-42");
  await submitLogin(page, MEMBER_EMAIL);
  await expect(page).toHaveURL("/topics/accessibilite-react-42");

  await page.getByLabel("Votre commentaire").fill("Commentaire de recette.");
  await page.getByRole("button", { name: "Publier le commentaire" }).click();

  await expect(page).toHaveURL(/\/topics\/accessibilite-react-42\?comment=published$/);
  await expect(page.getByRole("status").filter({ hasText: /a été publié/i })).toBeVisible();
  await expect(page.getByText("Commentaire de recette.").first()).toBeVisible();
  await expect(page.getByText("Membre fictif").last()).toBeVisible();
});

test("le formulaire de connexion reste lisible et sans débordement à 320 et 375 pixels", async ({
  page,
}) => {
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/login");

    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    await expect(page.getByLabel("Mot de passe")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("la déconnexion invalide la session locale et l'accès au compte redemande une connexion", async ({
  page,
  context,
}) => {
  await page.goto("/login");
  await submitLogin(page, MEMBER_EMAIL);
  await expect(page).toHaveURL("/account");

  await page.getByRole("navigation", { name: "Compte" })
    .getByRole("button", { name: "Se déconnecter" })
    .click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation", { name: "Compte" })
    .getByRole("link", { name: "Connexion", exact: true })).toBeVisible();
  await expect((await context.cookies()).find((cookie) =>
    cookie.name === "estm_member_session")).toBeUndefined();

  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
});

test("une session expirée renvoie à la connexion avec un message explicite", async ({ page, context }) => {
  await page.goto("/login");
  await submitLogin(page, "expires@example.test");
  await expect(page.getByRole("heading", { name: "Session expirée" })).toBeVisible();
  await page.getByRole("button", { name: "Se reconnecter" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Faccount&reason=expired$/);
  await expect(page.getByRole("status")
    .filter({ hasText: /session a expiré/i })).toBeVisible();
  await expect((await context.cookies()).find((cookie) =>
    cookie.name === "estm_member_session")).toBeUndefined();
});

test("la session locale est supprimée même si la révocation distante est limitée", async ({
  page,
  context,
}) => {
  await page.goto("/login");
  await submitLogin(page, "logout-limited@example.test");
  await expect(page).toHaveURL("/account");

  await page.getByRole("navigation", { name: "Compte" })
    .getByRole("button", { name: "Se déconnecter" })
    .click();

  await expect(page).toHaveURL(/\/login\?notice=rate-limited$/);
  await expect(page.getByRole("status")
    .filter({ hasText: /session locale a été supprimée/i })).toBeVisible();
  await expect((await context.cookies()).find((cookie) =>
    cookie.name === "estm_member_session")).toBeUndefined();
});
