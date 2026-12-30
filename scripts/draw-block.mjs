/**
 * Draws the still parts of the apartment block (the town, the roof, the shops and the street) with the site's own
 * painter, and saves them as art/block.png. Only needed again if the building changes shape.
 *
 *   node scripts/draw-block.mjs <tanmay-singh-landing checkout with node_modules>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire, stripTypeScriptTypes } from "node:module";
import { join, resolve } from "node:path";
import { BLOCK } from "./calendar.mjs";

const site = resolve(process.argv[2] ?? "."), { chromium } = createRequire(join(site, "x.js"))("@playwright/test");
const read = file => stripTypeScriptTypes(readFileSync(join(site, "src", file), "utf8")).replace(/^import .*$/gm, "").replace(/^export /gm, "");
const seed = read("lib/home/nightLife.ts").match(/function seed[\s\S]*?\n}/)[0];
const browser = await chromium.launch(), page = await browser.newPage();
const png = await page.evaluate(`(() => { ${seed}; ${read("components/dollhouse-prototype/blockArt.ts")};
  const canvas = Object.assign(document.createElement("canvas"), { width: ${BLOCK.width}, height: ${BLOCK.height} });
  paintBlock(canvas.getContext("2d"), ${JSON.stringify({ ...BLOCK, roof: { y: BLOCK.top, from: BLOCK.from + 40, to: BLOCK.to - 4 } })});
  return canvas.toDataURL("image/png").split(",")[1]; })()`);
writeFileSync(resolve(import.meta.dirname, "../art/block.png"), Buffer.from(png, "base64"));
await browser.close();
