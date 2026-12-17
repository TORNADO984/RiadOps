import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect as playwrightExpect } from "@playwright/test";
import { roomCollection } from "./room-collection.mjs";

// A cold Next dev server may still be compiling the demo login and detail routes.
const expect = playwrightExpect.configure({ timeout: 20_000 });

const output = "artifacts/3d";
const origin = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const sizes = {
  desktop: { width: 1440, height: 1024 },
  tablet: { width: 768, height: 1024 },
  phone: { width: 390, height: 844 },
};
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const problems = [];
await mkdir(output, { recursive: true });
await mkdir(`${output}/rooms`, { recursive: true });
await mkdir(`${output}/interiors`, { recursive: true });

function observe(page) {
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("response", (response) => {
    if (
      response.status() >= 400 &&
      new URL(response.url()).origin === new URL(origin).origin
    )
      problems.push(response.status() + " " + new URL(response.url()).pathname);
  });
}

async function capture(page, name) {
  await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await document.fonts.ready;
    const images = [...document.images].filter(
      (image) => image.getClientRects().length > 0,
    );
    // Wake deferred images by bringing them into the viewport. Changing
    // loading attributes during React hydration would invalidate the markup.
    for (const image of images) {
      if (image.complete || image.loading !== "lazy") continue;
      image.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
      await new Promise(requestAnimationFrame);
    }
    window.scrollTo(0, 0);
    await Promise.all(images.map((image) => image.decode()));
  });
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert.ok(
    widths.content <= widths.viewport + 1,
    `${name}: horizontal overflow ${widths.content}px > ${widths.viewport}px`,
  );
  await page.screenshot({
    path: `${output}/${name}.png`,
    fullPage: true,
    animations: "disabled",
  });
}

async function assertRenderer(scope, mode = "webgl") {
  const toggle = scope.locator(".visit-switch").first();
  await toggle.waitFor();
  if ((await toggle.getAttribute("aria-pressed")) === "false") {
    await expect(scope.locator(".visit-frame img").first()).toBeVisible();
    await toggle.click();
  }
  const stage = scope.locator("[data-room-stage]").first();
  await expect(stage).toHaveAttribute("data-room-renderer", mode, {
    timeout: 25_000,
  });
  await expect(stage).toHaveAttribute("data-room-angle", /^-?\d+$/);
  const canvas = stage.locator("canvas");
  await expect(canvas).toBeVisible();
  assert.ok(
    await canvas.evaluate((element) => element.width > 0 && element.height > 0),
    "3D canvas has no drawable area",
  );
  return stage;
}

async function building(atlas, mode = "webgl") {
  const stage = atlas.locator("[data-building-stage]");
  await expect(stage).toHaveAttribute("data-building-renderer", mode, {
    timeout: 25_000,
  });
  // Projection of the pins happens at the end of the first rendered frame.
  await expect(stage).toHaveAttribute("data-angle", /^-?\d+\.\d+$/, {
    timeout: 25_000,
  });
  await expect(stage.locator("canvas")).toBeVisible();
  return stage;
}

async function openFloor(atlas, zone, action = "click", mode = "webgl") {
  const tab = atlas.locator(`[data-zone="${zone}"]`);
  await tab[action]();
  await expect(tab).toHaveAttribute("aria-pressed", "true");
  return building(atlas, mode);
}

async function enterPin(atlas, number, action = "click", mode = "webgl") {
  const pin = atlas.locator(`[data-building-room="${number}"]`);
  await expect(pin).toBeVisible();
  const name = await pin.getAttribute("title");
  const status = await pin.getAttribute("data-status");
  await pin[action]();
  const room = await assertRenderer(atlas, mode);
  await expect(room).toHaveAttribute("aria-label", name);
  await expect(room).toHaveAttribute("data-room-status", status);
  await expect(atlas.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(
    atlas.getByTestId("property-atlas-room").filter({
      hasText: new RegExp("^" + number),
    }),
  ).toHaveAttribute("aria-pressed", "true");
  return room;
}

async function checkGallery(page, number) {
  const gallery = page.locator(".nour-gallery");
  const large = gallery.locator(".nour-feature");
  for (const [name, file] of [
    ["Chambre", "bed"],
    ["Salle de bain", "bath"],
    ["Salon", "salon"],
    ["Extérieur", "out"],
    ["Chambre", "bed"],
  ]) {
    const tab = gallery.getByRole("button", { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    const path = `/nour/tour/${number}-${file}.webp`;
    await expect(large).toHaveAttribute("href", path);
    const image = large.getByRole("img");
    await expect(image).toBeVisible();
    const displayed = await image.evaluate(async (img) => {
      await img.decode();
      const url = new URL(img.currentSrc);
      return url.searchParams.get("url") ?? url.pathname;
    });
    assert.equal(displayed, path);
  }
}

async function selectPart(stage, scope, part) {
  const marker = stage.locator(`[data-room-part="${part}"]`).first();
  // The camera hides pins on its next rendered frame. Return to the full
  // model even if React has updated the selection before that frame.
  await stage.locator('[data-room-control="reset"]').click();
  await expect(stage).toHaveAttribute("data-room-view", "overview");
  await expect(marker).toBeVisible();
  await marker.click();
  await expect(marker).toHaveAttribute("aria-pressed", "true");
  if (["bed", "bath", "mirror", "furniture", "terrace"].includes(part)) {
    await expect(stage).toHaveAttribute("data-room-view", part);
  }
  await expect(scope.getByTestId("room-part-context")).toHaveAttribute(
    "data-part",
    part,
  );
}

async function chooseRoom(atlas, number, status, occupancy) {
  const room = atlas.getByTestId(`atlas-room-${number}`);
  await expect(room).toHaveAttribute("data-room-status", status);
  if (occupancy)
    await expect(room).toHaveAttribute("data-room-occupancy", occupancy);
  await room.click();
  await expect(room).toHaveAttribute("aria-pressed", "true");
  await expect(
    atlas.getByRole("link", { name: /ouvrir la chambre/i }),
  ).toBeVisible();
  const stage = await assertRenderer(atlas);
  await expect(stage).toHaveAttribute(
    "aria-label",
    await room.locator("strong").innerText(),
  );
}

async function pickModelPart(page, stage, part) {
  const marker = stage.locator(`[data-room-part="${part}"]`).first();
  await marker.scrollIntoViewIfNeeded();
  const label = await marker.boundingBox();
  assert.ok(label, `Missing projected marker for ${part}`);
  const throughMarkers = await page.addStyleTag({
    content:
      "[data-room-part], [data-room-part] * { pointer-events: none !important; }",
  });
  try {
    const context = page.getByTestId("room-part-context");
    for (const [dx, dy] of [
      [-15, 12],
      [0, 0],
      [15, 12],
      [0, 28],
      [0, -14],
    ]) {
      await page.mouse.click(
        label.x + label.width / 2 + dx,
        label.y + label.height / 2 + dy,
      );
      if (
        await expect(context)
          .toHaveAttribute("data-part", part, { timeout: 500 })
          .then(
            () => true,
            () => false,
          )
      )
        return;
    }
    assert.fail(`Clicking the ${part} geometry did not select it`);
  } finally {
    await throughMarkers.evaluate((style) => style.remove());
  }
}

try {
  const desktop = await browser.newContext({
    viewport: sizes.desktop,
    reducedMotion: "reduce",
  });
  const page = await desktop.newPage();
  observe(page);
  await page.goto(new URL("/?staff=1", origin).href);
  await expect(
    page.getByRole("heading", { name: "Bienvenue chez vous." }),
  ).toBeVisible();
  await expect(page.locator(".staff-photo")).toBeVisible();
  await capture(page, "01-accueil");

  await page
    .getByRole("button", { name: "Explorer la démo Riad Nour" })
    .click();

  const header = page.locator("header.atelier-header");
  const navigation = header.locator("nav.atelier-nav");
  await expect(
    navigation.getByRole("link", { name: "Chambres", exact: true }),
  ).toBeVisible();
  await expect(page.locator("aside.sidebar")).toHaveCount(0);
  const propertyAtlas = page.getByTestId("property-atlas");
  await expect(propertyAtlas.locator(".riad-cover")).toBeVisible();
  await propertyAtlas.getByRole("button", { name: "Le riad" }).click();
  await expect(propertyAtlas.locator(".riad-cover img")).toBeVisible();
  await capture(page, "02-riad-nour");
  await propertyAtlas.getByRole("button", { name: "Explorer en 3D" }).click();
  const exterior = await building(propertyAtlas);
  await expect(
    exterior.getByRole("button", { name: "Vue aérienne" }),
  ).toHaveAttribute("aria-pressed", "true");
  await exterior.getByRole("button", { name: "Piscine" }).click();
  await expect(exterior).toHaveAttribute("data-elevation", "0.130");
  await expect(
    exterior.getByRole("button", { name: "Piscine" }),
  ).toHaveAttribute("aria-pressed", "true");
  await capture(page, "02-riads-3d-building");
  const aerial = exterior.getByRole("button", { name: "Vue aérienne" });
  await aerial.click();
  await expect(aerial).toHaveAttribute("aria-pressed", "true");
  await expect(exterior).not.toHaveAttribute("data-elevation", "0.130");
  await capture(page, "02-vue-aerienne");
  await propertyAtlas.getByRole("button", { name: "Vue immersive" }).click();
  await expect(propertyAtlas.locator(".atlas-nav")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(propertyAtlas.locator(".atlas-nav")).toBeVisible();
  await exterior.getByRole("button", { name: "Piscine" }).click();
  await expect(exterior).toHaveAttribute("data-elevation", "0.130");

  // The two green-roofed pavilions and the pool are actual mesh hit targets.
  for (const [x, y, destination] of [
    [0.28, 0.235, "Penthouse Menthe"],
    [0.7, 0.235, "Penthouse Cannelle"],
    [0.5, 0.84, "Patio"],
  ]) {
    const current = await building(propertyAtlas);
    await current.getByRole("button", { name: "Piscine" }).click();
    await expect(current).toHaveAttribute("data-elevation", "0.130");
    const surface = current.locator("canvas");
    const rect = await surface.boundingBox();
    assert.ok(rect);
    await surface.click({
      position: { x: x * rect.width, y: y * rect.height },
    });
    if (destination === "Patio") {
      await expect(
        propertyAtlas.locator('[data-zone="Patio"]'),
      ).toHaveAttribute("aria-pressed", "true");
    } else {
      await expect(
        propertyAtlas.getByRole("heading", { name: destination }),
      ).toBeVisible();
      await propertyAtlas.getByRole("button", { name: "Cour en 3D" }).click();
    }
  }

  for (const [zone, first, screenshot, departments] of [
    [
      "Patio",
      101,
      "02-rez-de-chaussee",
      ["Accueil", "Cuisine", "Cour intérieure"],
    ],
    ["Étage 1", 105, "02-premier-etage", ["Lingerie", "Maintenance"]],
    ["Terrasse", 109, "02b-toit-terrasse", ["Salon", "Restauration"]],
  ]) {
    const floor = await openFloor(propertyAtlas, zone);
    const numbers = Array.from({ length: 4 }, (_, index) => first + index);
    await expect(floor.locator("[data-building-room]")).toHaveText(
      numbers.map(String),
    );
    const serviceBar = floor.locator(".building-services");
    for (const name of departments) {
      const button = serviceBar.getByRole("button", { name, exact: true });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(
        floor.locator(".plan-service").filter({ hasText: name }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(serviceBar.getByRole("status")).toHaveText(/\S/);
    }
    if (zone === "Terrasse") {
      await expect(serviceBar.getByRole("status")).toContainText(
        "Repas avec vue sur le toit",
      );
    }
    await capture(page, screenshot);
    if (zone === "Patio") {
      await serviceBar.getByRole("button", { name: "Explorer en 3D" }).click();
      await expect(
        (await building(propertyAtlas)).locator(".building-preset"),
      ).toBeVisible();
      await openFloor(propertyAtlas, zone);
    }
    for (const number of numbers) {
      if (number !== first) await openFloor(propertyAtlas, zone);
      await enterPin(propertyAtlas, number);
      if (number === 102) {
        await expect(
          propertyAtlas.getByRole("heading", { name: "Chambre Safran" }),
        ).toBeVisible();
      }
      if (number === 111 || number === 112) {
        await expect(
          propertyAtlas.getByRole("heading", { name: /Penthouse/ }),
        ).toBeVisible();
        await capture(page, `02-penthouse-${number}`);
        await propertyAtlas
          .getByRole("link", { name: "Ouvrir la chambre" })
          .click();
        await assertRenderer(page.getByTestId("detail-room-model"));
        await checkGallery(page, number);
        await capture(page, `04-galerie-${number}`);
        await navigation
          .getByRole("link", { name: "Aujourd’hui", exact: true })
          .click();
        await expect(propertyAtlas).toBeVisible();
      }
    }
  }
  await propertyAtlas
    .getByTestId("property-atlas-room")
    .filter({ hasText: "101" })
    .click();
  await assertRenderer(propertyAtlas);
  await expect(
    propertyAtlas.getByRole("heading", { name: "Suite Ambre" }),
  ).toBeVisible();
  await capture(page, "02-atelier-desktop");
  await propertyAtlas.getByRole("button", { name: "Le riad" }).click();
  await expect(propertyAtlas.locator(".riad-cover")).toBeVisible();

  await navigation.getByRole("link", { name: "Chambres", exact: true }).click();
  const atlas = page.getByTestId("room-atlas");
  await expect(atlas).toBeVisible();
  await expect(page.getByRole("button", { name: "Vue 3D" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  for (const [number, status, occupancy] of [
    ["102", "INSPECTION"],
    ["103", "IN_PROGRESS"],
    ["104", "TODO"],
    ["105", "READY"],
    ["106", "REWORK"],
    ["111", "READY", "OCCUPIED"],
    ["101", "BLOCKED"],
  ]) {
    await chooseRoom(atlas, number, status, occupancy);
  }
  const filter = page.getByRole("combobox", {
    name: "Filtrer par disponibilité",
  });
  await filter.selectOption("BLOCKED");
  await expect(atlas.getByTestId("atlas-room-105")).toHaveCount(0);
  await expect(atlas.getByTestId("atlas-room-101")).toBeVisible();
  await filter.selectOption("");
  await expect(atlas.getByTestId("atlas-room-105")).toBeVisible();

  const rooms = [];
  for (let number = 101; number <= 112; number += 1) {
    const tile = atlas.getByTestId(`atlas-room-${number}`);
    await tile.click();
    const stage = await assertRenderer(atlas);
    await expect(stage).toHaveAttribute(
      "aria-label",
      await tile.locator("strong").innerText(),
    );
    const pins = stage.getByRole("button", { name: "Points interactifs" });
    await pins.click();
    await expect(stage.locator("[data-room-part=bed]")).toBeHidden();
    const world = stage.locator(".room-stage-world");
    await world.screenshot({
      path: `${output}/rooms/${number}.png`,
      animations: "disabled",
    });
    const area = (
      await atlas.locator(".room-atlas-overline").textContent()
    )?.match(/\d+\s*m²/)?.[0];
    assert.ok(area, "Missing room area for " + number);
    rooms.push({
      number,
      name: await tile.locator("strong").innerText(),
      area,
    });
    if (
      process.argv.includes("--interiors") ||
      number === 111 ||
      number === 112
    ) {
      for (const view of ["bed", "bath", "mirror", "furniture", "terrace"]) {
        await stage.locator(`[data-room-tour="${view}"]`).click();
        await expect(stage).toHaveAttribute("data-room-view", view);
        await world.screenshot({
          path: `${output}/interiors/${number}-${view}.png`,
          animations: "disabled",
        });
      }
    }
  }
  await roomCollection(output, rooms);
  await atlas.getByTestId("atlas-room-101").click();

  const atlasStage = await assertRenderer(atlas);
  await selectPart(atlasStage, atlas, "bath");
  await expect(atlas.getByTestId("room-part-context")).toContainText(
    "Fuite sous le lavabo",
  );
  await capture(page, "03-atlas-desktop");

  await atlas.getByRole("link", { name: /ouvrir la chambre/i }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: /Suite Ambre/ }),
  ).toBeVisible();
  const detail = page.getByTestId("detail-room-model");
  const detailStage = await assertRenderer(detail);
  await checkGallery(page, 101);
  for (const part of [
    "terrace",
    "floor",
    "furniture",
    "walls",
    "climate",
    "linen",
    "mirror",
  ]) {
    await selectPart(detailStage, page, part);
  }
  const bed = detailStage.locator('[data-room-part="bed"]').first();
  await detailStage.locator('[data-room-control="reset"]').click();
  await expect(bed).toBeVisible();
  await bed.focus();
  await page.keyboard.press("Enter");
  await expect(bed).toHaveAttribute("aria-pressed", "true");
  await expect(detailStage).toHaveAttribute("data-room-view", "bed");
  await expect(page.getByTestId("room-part-context")).toHaveAttribute(
    "data-part",
    "bed",
  );
  await expect(page.getByTestId("room-part-context")).toContainText(
    /aérer|tadelakt/i,
  );
  await selectPart(detailStage, page, "bath");
  await expect(page.getByTestId("room-part-context")).toContainText(
    "Fuite sous le lavabo",
  );
  const reset = detailStage.locator('[data-room-control="reset"]');
  await reset.click();
  await expect(detailStage).toHaveAttribute("data-room-angle", "29");
  await pickModelPart(page, detailStage, "bed");
  await expect(detailStage).toHaveAttribute("data-room-view", "bed");
  await selectPart(detailStage, page, "bath");
  const originalAngle = await detailStage.getAttribute("data-room-angle");
  assert.notEqual(originalAngle, null);
  await detailStage.locator('[data-room-control="right"]').click();
  await expect(detailStage).not.toHaveAttribute(
    "data-room-angle",
    originalAngle,
  );
  await reset.click();
  await expect(detailStage).toHaveAttribute("data-room-angle", "29");
  await detailStage
    .getByRole("button", { name: "Miroir", exact: true })
    .last()
    .click();
  await expect(
    detailStage.getByRole("button", { name: "Miroir", exact: true }).last(),
  ).toHaveAttribute("aria-pressed", "true");
  await capture(page, "04b-chambre-miroir");
  await reset.click();

  const roomUrl = page.url();
  const canvas = detailStage.locator("canvas");
  const box = await canvas.boundingBox();
  assert.ok(box, "The room view does not have a draggable surface");
  const center = { x: box.x + box.width * 0.46, y: box.y + box.height * 0.66 };
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 95, center.y - 24, { steps: 8 });
  await page.mouse.up();
  await expect(detailStage).not.toHaveAttribute("data-room-angle", "29");
  await reset.click();
  await capture(page, "04-chambre-desktop");

  await page.setViewportSize(sizes.tablet);
  await capture(page, "05-chambre-tablette");
  const storage = await desktop.storageState();
  const mobile = await browser.newContext({
    viewport: sizes.phone,
    storageState: storage,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const phone = await mobile.newPage();
  observe(phone);
  await phone.goto(roomUrl);
  const phoneStage = await assertRenderer(
    phone.getByTestId("detail-room-model"),
  );
  await phoneStage.locator('[data-room-part="bath"]').first().tap();
  await expect(phone.getByTestId("room-part-context")).toContainText(
    "Fuite sous le lavabo",
  );
  await capture(phone, "06-chambre-mobile");

  await phone.goto(new URL("/?staff=1", origin).href);
  const phoneAtlas = phone.getByTestId("property-atlas");
  await expect(phoneAtlas.locator(".riad-cover")).toBeVisible();
  await capture(phone, "06-aerienne-mobile");
  await phoneAtlas.getByRole("button", { name: "Le riad" }).tap();
  await expect(phoneAtlas.locator(".riad-cover img")).toBeVisible();
  await capture(phone, "06-couverture-mobile");
  await phoneAtlas.getByRole("button", { name: "Explorer en 3D" }).tap();
  await building(phoneAtlas);
  await phoneAtlas.getByRole("button", { name: "Piscine" }).tap();
  await capture(phone, "06b-riad-mobile");
  const phoneFloor = await openFloor(phoneAtlas, "Terrasse", "tap");
  await phoneFloor.locator(".plan-service").filter({ hasText: "Salon" }).tap();
  await expect(phoneFloor.getByRole("status")).toContainText(
    "Détente sur la terrasse",
  );
  await capture(phone, "06c-toit-mobile");
  await enterPin(phoneAtlas, 111, "tap");
  await expect(
    phoneAtlas.getByRole("heading", { name: "Penthouse Menthe" }),
  ).toBeVisible();
  await capture(phone, "06d-penthouse-mobile");
  await phone.goto(roomUrl);

  await phone.getByRole("button", { name: "Passer en arabe" }).tap();
  await expect(phone.locator("html")).toHaveAttribute("dir", "rtl");
  await assertRenderer(phone.getByTestId("detail-room-model"));
  await capture(phone, "07-chambre-mobile-ar");
  const mobileMenu = phone.getByRole("button", { name: "فتح التنقل" });
  await mobileMenu.tap();
  await expect(
    phone.getByRole("link", { name: "الغرف", exact: true }).last(),
  ).toBeVisible();
  await capture(phone, "08-navigation-mobile-ar");

  const noWebGL = await browser.newContext({
    viewport: sizes.phone,
    storageState: storage,
    reducedMotion: "reduce",
  });
  await noWebGL.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === "webgl2" || type === "webgl") return null;
      return getContext.call(this, type, ...args);
    };
  });
  const fallback = await noWebGL.newPage();
  observe(fallback);
  await fallback.goto(new URL("/?staff=1", origin).href);
  const fallbackAtlas = fallback.getByTestId("property-atlas");

  await fallbackAtlas.locator(".cover-enter").click();
  await expect(fallbackAtlas.locator(".building-fallback")).toBeVisible();
  const fallbackFloor = await openFloor(
    fallbackAtlas,
    "Patio",
    "click",
    "fallback",
  );
  await expect(fallbackFloor.locator(".plan-service")).toHaveCount(3);
  await capture(fallback, "09-patio-sans-webgl");
  await enterPin(fallbackAtlas, 101, "click", "fallback");
  await fallback.goto(roomUrl);
  const fallbackStage = await assertRenderer(
    fallback.getByTestId("detail-room-model"),
    "fallback",
  );
  await selectPart(fallbackStage, fallback, "bath");
  await expect(fallback.getByTestId("room-part-context")).toContainText(
    "Fuite sous le lavabo",
  );
  await capture(fallback, "09-chambre-sans-webgl");

  const staff = await browser.newContext({
    viewport: sizes.phone,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const staffPage = await staff.newPage();
  observe(staffPage);
  await staffPage.goto(new URL("/?staff=1", origin).href);
  await staffPage.getByLabel("Adresse e-mail").fill("fatima@riadnour.test");
  await staffPage
    .getByLabel("Mot de passe", { exact: true })
    .fill(process.env.RIADOPS_DEMO_PASSWORD);
  await staffPage
    .getByRole("button", { name: "Se connecter", exact: true })
    .tap();
  await staffPage.getByRole("link", { name: /Suite Cèdre/ }).tap();
  const staffDisclosure = staffPage.locator(".room-model-disclosure");
  await staffDisclosure.waitFor();
  await staffPage.waitForLoadState("networkidle");
  await staffDisclosure.locator("summary").tap();
  await expect(staffDisclosure).toHaveAttribute("open", "");
  const staffStage = await assertRenderer(staffPage, "fallback");
  await staffStage.locator('[data-room-part="linen"]').first().tap();
  await expect(staffPage.getByTestId("room-part-context")).toContainText(
    /linge/i,
  );
  await capture(staffPage, "10-menage-mobile");

  assert.deepEqual(problems, []);
  console.log(
    "Verified the courtyard, aerial view, each floor and department, room pins, penthouses, galleries, room states, model picking, drag/reset, mobile touch, Arabic RTL, housekeeping access, and software rendering.",
  );
} finally {
  await browser.close();
}
