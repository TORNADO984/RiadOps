import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const out = "artifacts/3d/walk";
await mkdir(out, { recursive: true });
try {
  const p = await b.newPage({
    viewport: { width: 1360, height: 825 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (res) => {
    if (res.status() >= 400 && res.url().includes("/nour/"))
      errors.push(res.status() + " " + res.url());
  });
  await p.goto(
    new URL("/?staff=1", process.env.BETTER_AUTH_URL || "http://localhost:3000")
      .href,
    {
      timeout: 90000,
    },
  );
  await p.getByText("Explorer la démo Riad Nour").click();
  const launch = p.locator(".panorama .walk-launch");
  await launch.waitFor({ timeout: 60000 });
  await p.locator("html[data-light]").waitFor();
  await p.locator(".panorama .riad-cover img").waitFor();
  const shot = async (name) => {
    await p.waitForTimeout(410);
    await p.screenshot({ path: out + "/" + name + ".png" });
  };
  await shot("home");
  await launch.click();
  const world = p.locator(".walk-world"),
    select = p.locator(".walk select");
  await expect(world).toHaveAttribute("data-loaded", "0", {
    timeout: 15000,
  });
  await shot("entry");
  await world.focus();
  const start = await world.getAttribute("data-bearing");
  for (let n = 1; n <= 24; n++) {
    await p.keyboard.press("ArrowRight");
    await expect(world).toHaveAttribute(
      "data-bearing",
      String((Number(start) + 15 * n) % 360),
    );
    if (n === 6 || n === 12 || n === 18) await shot("turn" + n);
  }
  const stops = p.locator(".walk-bottom button");
  for (let r = 100; r <= 112; r++) {
    if (r !== 100) await select.selectOption("nour-" + r);
    for (let i = 0; i < 5; i++) {
      await stops.nth(i).click();
      await expect(world).toHaveAttribute("data-loaded", String(i));
      await expect(world.locator("canvas").first()).toBeVisible();
      if (r !== 100) {
        await expect(world).toHaveAttribute("data-depth", "estimated");
        await expect(p.locator(".walk")).toHaveAttribute("data-photos", "true");
        await expect(p.locator(".walk-pad")).toBeVisible();
      }
      if (r !== 100 && i === 0) {
        const light = p.locator(".walk-mode .nour-light button");
        const bearing = await world.getAttribute("data-bearing");
        await light.last().click();
        await expect(world).toHaveAttribute("data-night-source", "true");
        await expect(world).toHaveAttribute("data-depth", "estimated");
        await expect(world).toHaveAttribute("data-bearing", bearing);
        await light.first().click();
        await expect(world).toHaveAttribute("data-night-source", "false");
      }
      if (
        r === 100 ||
        r === 111 ||
        r === 112 ||
        process.argv.includes("--all") ||
        !i
      )
        await shot(r + "-" + i);
    }
    console.log("Visited", r);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await stops.first().tap();
  await shot("phone");
  await p.locator(".walk-exit").tap();
  await expect(world).toHaveCount(0);
  await p
    .locator("[data-testid=property-atlas-room]")
    .filter({ hasText: "103" })
    .tap();
  await launch.tap();
  await expect(select).toHaveValue("nour-103");
  await stops.nth(2).tap();
  await expect(world).toHaveAttribute("data-loaded", "2");
  const position = await world.getAttribute("data-position");
  await p.locator(".walk-pad button").first().tap();
  await expect(world).not.toHaveAttribute("data-position", position);
  await expect(world).toHaveAttribute("data-loaded", "2");
  await p.keyboard.down("s");
  await expect(world).toHaveAttribute("data-loaded", "0", { timeout: 12000 });
  await p.keyboard.up("s");
  await p.keyboard.down("z");
  await expect(world).toHaveAttribute("data-loaded", "2", { timeout: 12000 });
  await p.keyboard.up("z");
  await expect(p.locator(".walk")).toHaveAttribute("data-photos", "true");
  await p.keyboard.press("Escape");
  await expect(world).toHaveCount(0);
  await expect(errors).toEqual([]);
  console.log(
    "Full rotation, five courtyard stations, twelve rooms and mobile entry passed",
  );
} finally {
  await b.close();
}
