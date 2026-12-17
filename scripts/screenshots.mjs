import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome",
  headless: true,
});
const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const errors = [];
const context = await browser.newContext({
  viewport: { width: 1440, height: 1024 },
});
const page = await context.newPage();
function watch(current) {
  current.on("pageerror", (error) => errors.push(error.message));
  current.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + " " + response.url());
  });
}
watch(page);
async function capture(name) {
  await page.locator("body").waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = Array.from(document.images);
    images.forEach((image) => (image.loading = "eager"));
    await Promise.all(images.map((image) => image.decode()));
  });
  await page.screenshot({
    path: "artifacts/" + name + ".png",
    fullPage: true,
    animations: "disabled",
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  );
  if (overflow) throw new Error("Horizontal overflow on " + name);
  const entry = page.locator(".cover-enter");
  if (await entry.count()) {
    const visible = await entry.evaluate((button) => {
      const rect = button.getBoundingClientRect();
      const frame = button.closest(".property-atlas").getBoundingClientRect();
      return rect.left >= frame.left && rect.right <= frame.right;
    });
    if (!visible) throw new Error("Courtyard entry is clipped on " + name);
  }
}
try {
  await page.goto(new URL("/?staff=1", base).href);
  await page
    .getByRole("button", { name: "Explorer la démo Riad Nour" })
    .waitFor();
  await capture("01-welcome-desktop");
  await page
    .getByRole("button", { name: "Explorer la démo Riad Nour" })
    .click();
  await page
    .getByRole("heading", { name: "Aujourd’hui", exact: true })
    .waitFor();
  await capture("02-today-desktop");
  await page.getByRole("button", { name: /6 Prêtes/ }).click();
  await page.getByLabel("Filtrer par disponibilité").waitFor();
  if (
    (await page.getByLabel("Filtrer par disponibilité").inputValue()) !==
    "READY"
  )
    throw new Error("Readiness filter was not applied");
  await page.getByRole("button", { name: "Grille", exact: true }).click();
  await page.locator(".room-card").first().waitFor();
  if ((await page.locator(".room-card").count()) !== 6)
    throw new Error("Readiness filter did not match the demo");
  await capture("08-room-board-grid");
  await page.getByRole("link", { name: "Aujourd’hui", exact: true }).click();
  await page
    .getByRole("heading", { name: "Aujourd’hui", exact: true })
    .waitFor();
  await page
    .locator(".attention")
    .getByRole("button", { name: /suite ambre/i })
    .click();
  await page
    .getByRole("heading", { name: "Suite Ambre", exact: true })
    .waitFor();
  await capture("03-room-desktop");
  await page.getByRole("link", { name: "Rapports", exact: true }).click();
  await page.getByRole("heading", { name: "Rapport quotidien" }).waitFor();
  const downloadStarted = page.waitForEvent("download");
  await page.getByRole("link", { name: "Exporter CSV" }).click();
  const download = await downloadStarted;
  if (
    !download.suggestedFilename().endsWith(".csv") ||
    (await download.failure())
  )
    throw new Error("CSV download failed");
  await page.emulateMedia({ media: "print" });
  if (await page.locator(".atelier-header").isVisible())
    throw new Error("Navigation appeared in the print layout");
  await capture("10-report-print");
  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(new URL("/?staff=1", base).href);
  await page
    .getByRole("heading", { name: "Aujourd’hui", exact: true })
    .waitFor();
  await capture("04-today-tablet");
  await page.getByRole("button", { name: "Passer en arabe" }).click();
  await page.locator("html[dir=rtl]").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("05-today-mobile-ar");
  await page.getByRole("button", { name: "فتح التنقل" }).click();
  await page
    .locator(".atelier-nav-menu")
    .getByRole("link", { name: "الغرف", exact: true })
    .waitFor();
  await capture("09-arabic-navigation");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "التبديل إلى الفرنسية" }).click();
  await page.locator("html[dir=ltr]").waitFor();
  await capture("06-today-mobile-fr");
  const staff = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const staffPage = await staff.newPage();
  watch(staffPage);
  await staffPage.goto(new URL("/?staff=1", base).href);
  await staffPage.getByLabel("Adresse e-mail").fill("fatima@riadnour.test");
  await staffPage
    .getByLabel("Mot de passe", { exact: true })
    .fill(process.env.RIADOPS_DEMO_PASSWORD);
  await staffPage
    .getByRole("button", { name: "Se connecter", exact: true })
    .click();
  await staffPage
    .getByRole("heading", { name: "Mes tâches", exact: true })
    .waitFor();
  await staffPage.getByRole("link", { name: /Suite Cèdre/ }).click();
  await staffPage
    .getByRole("heading", { name: "Suite Cèdre", exact: true })
    .waitFor();
  await staffPage.evaluate(() => document.fonts.ready);
  await staffPage.screenshot({
    path: "artifacts/07-task-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  if (
    await staffPage.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    )
  )
    throw new Error("Task overflow");
  if (errors.length) throw new Error(errors.join("\n"));
  console.log(
    "Captured 10 screenshots with no browser errors or horizontal overflow.",
  );
} finally {
  await browser.close();
}
