import { expect, test } from "@playwright/test";

test("la página de acceso muestra el formulario y los enlaces", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Crear cuenta" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Olvidé mi contraseña" })).toBeVisible();
});

test("las rutas privadas redirigen a acceso sin sesión", async ({ page }) => {
  await page.goto("/focus");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login/);
});

test("el registro y la recuperación son accesibles", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Crear cuenta" })).toBeVisible();
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Recuperar acceso" })).toBeVisible();
});

test("la interfaz se adapta a móvil", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/login");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
