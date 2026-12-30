/**
 * Records the room on tanmay-singh.com for the profile README: one loop of me shooting hoops, by day and by night.
 * Every live feed is blocked, so nothing about what I'm listening to, playing or sleeping can end up in the picture.
 *
 *   node scripts/capture-room.mjs <folder with @playwright/test installed>
 *
 * Needs a GPU, and img2webp and cwebp (brew install webp). Writes art/room-{day,night}.webp and the still versions.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const { chromium } = createRequire(join(resolve(process.argv[2] ?? "."), "x.js"))("@playwright/test");
const art = resolve(import.meta.dirname, "../art");
/** The hoop routine takes 12.6 seconds (two makes, a miss, then a dunk). The toy car does three laps in about the same. */
const SECONDS = 12.6, FPS = 12, FRAMES = Math.round(SECONDS * FPS);
/** Where the room sits in the window once it's zoomed out, with a little air around it. */
const CLIP = { x: 240, y: 154, width: 1216, height: 800 };
const TIMES = { night: "2026-11-10T21:30:00-05:00", day: "2026-11-10T13:00:00-05:00" };
/** The frame used when motion is off: mid dunk. Set STILL if a new recording starts somewhere else in the routine. */
const STILL = Number(process.env.STILL ?? 92);

const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
await Promise.all(Object.entries(TIMES).map(async ([name, time]) => {
  const page = await browser.newPage({ viewport: { width: 1720, height: 1060 }, timezoneId: "America/New_York" });
  await page.clock.install({ time: new Date(time) });
  await page.route("**/api/room/**", route => route.fulfill({
    json: route.request().url().includes("weather") ? { weather: { scenery: "clear", temperature: 52, updatedAt: Date.parse(time), sun: null } } : {},
  }));
  await page.goto("https://tanmay-singh.com/", { waitUntil: "domcontentloaded" });
  await page.locator('button:enabled:text-is("Reset view")').waitFor({ state: "attached", timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /^Look around/ }).click();
  await page.getByRole("button", { name: "Shoot some hoops" }).click();
  await page.locator('[data-resident-activity="hoop"]').waitFor({ timeout: 60_000 });
  await page.mouse.move(860, 560);
  for (let i = 0; i < 2; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(150); }
  await page.waitForTimeout(1500);
  await page.mouse.move(5, 5);
  // Only the room, on nothing, so it sits on GitHub's own background.
  await page.addStyleTag({ content: "html,body,body *{background:transparent!important;box-shadow:none!important}body *{visibility:hidden!important}canvas{visibility:visible!important}" });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  const frames = mkdtempSync(join(tmpdir(), `room-${name}-`)), files = [];
  for (let i = 0, at = 0; i < FRAMES; i++) {
    const next = Math.round((i + 1) * 1000 / FPS);
    await page.clock.runFor(next - at); at = next;
    files.push(join(frames, `${String(i).padStart(3, "0")}.png`));
    await page.screenshot({ path: files[i], omitBackground: true, clip: CLIP });
  }
  execFileSync("img2webp", ["-loop", "0", "-kmin", "0", "-kmax", "0", "-lossy", "-q", "62", "-m", "6", "-d", String(Math.round(1000 / FPS)), ...files, "-o", join(art, `room-${name}.webp`)], { stdio: "ignore" });
  execFileSync("cwebp", ["-quiet", "-q", "82", "-m", "6", files[STILL], "-o", join(art, `room-${name}-still.webp`)]);
  console.log(name, frames);
}));
await browser.close();
