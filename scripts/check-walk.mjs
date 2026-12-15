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
  await p.goto(process.env.BETTER_AUTH_URL || "http://localhost:3000", {
    timeout: 90000,
  });
  await p.getByText("Explorer la démo Riad Nour").click();
  const launch = p.locator(".panorama .walk-launch");
  await launch.waitFor({ timeout: 60000 });
  await p.locator(".panorama [data-angle]").waitFor();
  const shot = async (name) => {
    await p.waitForTimeout(160);
    await p.screenshot({ path: out + "/" + name + ".png" });
  };
  await shot("home");
  await launch.click();
  const world = p.locator(".walk-world"),
    select = p.locator(".walk select");
  await expect(world).toHaveAttribute("data-height", "1.700", {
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
      await expect(world).toHaveAttribute("data-station", String(i));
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
  await p.keyboard.press("Escape");
  await expect(world).toHaveCount(0);
  await expect(errors).toEqual([]);
  console.log(
    "Full rotation, five courtyard stations, twelve rooms and mobile entry passed",
  );
} finally {
  await b.close();
}
