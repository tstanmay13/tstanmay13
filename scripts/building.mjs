/**
 * My year on GitHub as an apartment building. A column is a week, a floor is a day of the week, and a window is
 * brighter the more I did that day. I walk past and the lights come on. Gengar lives in the busiest day.
 *
 *   node scripts/building.mjs <user> <folder>
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { BLOCK, brightness, CELL, FLOOR, getCalendar } from "./calendar.mjs";

const { width: W, height: H, from, to, top, street } = BLOCK;
const LOOP = 48, WALK = 22;
const block = readFileSync(resolve(import.meta.dirname, "../art/block.png")).toString("base64");
const LIGHTS = ["", "#6f5838", "#b58747", "#f0c070", "#fff0c4"];
const GLYPHS = { 0: "6999996", 1: "2622227", 2: "e11e88f", 3: "e11611e", 4: "999f111", 5: "f88e11e", 6: "e88e99e", 7: "f112244", 8: "e99699e", 9: "e99f11e", ",": "0000224", C: "7888887", O: "6999996", N: "9ddbb99", T: "7222222", R: "e99ea99", I: "7222227", B: "e99e99e", U: "9999996", S: "788611e" };
/** Letters four squares wide, as one path. */
function sign(text, x, y, size) {
  let d = "";
  for (const letter of text) {
    if (GLYPHS[letter]) [...GLYPHS[letter]].forEach((row, v) => { for (let u = 0; u < 4; u++) if (parseInt(row, 16) & (8 >> u)) d += `M${x + u * size} ${y + v * size}h${size}v${size}h-${size}z`; });
    x += size * 5;
  }
  return d;
}
/** Pixel art from rows of letters, one path a color. */
const pixels = (rows, colors, size = 1) => Object.entries(colors).map(([key, color]) => `<path fill="${color}" d="${rows.flatMap((row, y) => [...row].map((c, x) => c === key ? `M${x * size} ${y * size}h${size}v${size}h-${size}z` : "")).join("")}"/>`).join("");
const HEAD = ["..hhhh..", ".hhhhhh.", ".hhhsss.", ".hhsses.", ".hsssss.", "..bbbs..", "..bbb..."], BODY = [".kkkkk..", ".kkkkk..", ".kkkkk..", ".kkkks..", ".kkkkk.."];
const STEPS = [["..jjj...", "..jjjj..", ".jj.jj..", ".jj..jj.", "jj...jj.", "ww...ww."], ["..jjj...", "..jjj...", "..jjj...", "..jjj...", "..jjj...", "..www..."]];
const ME = { h: "#15161b", s: "#c48f6b", e: "#1a1512", b: "#3a2a23", k: "#262b36", j: "#3f5876", w: "#e9e3d5" };
const GENGAR = ["g.....g", "gg...gg", "ggggggg", "grgggrg", "ggggggg", "gwwwwwg", "ggggggg"];

/** `still` leaves the motion out, with every light on. Browsers don't all pass the reduced motion setting into an image. */
export function building({ days, total }, theme, still = false) {
  const sky = theme === "night" ? ["#0f1524", "#1b2540", "#33405f"] : ["#4d6485", "#b07e74", "#e9b184"];
  const busiest = days.reduce((best, day) => day.count > best.count ? day : best);
  const at = week => from + week * CELL;
  const reach = week => (at(week) + 60) / (W + 80) * WALK;
  const weeks = Map.groupBy(days, day => day.week);
  let glass = "", lit = "";
  for (const [week, list] of weeks) {
    const paths = ["", "", "", "", ""];
    for (const day of list) {
      const x = at(week) + 3, y = top + day.floor * FLOOR + 4;
      paths[brightness(day.count)] += `M${x} ${y}h9v12h-9z`; glass += `M${x} ${y}h9v12h-9z`;
    }
    const lamps = LIGHTS.map((color, i) => i && paths[i] ? `<path fill="${color}"${i === 4 ? ' filter="url(#glow)"' : ""} d="${paths[i]}"/>` : "").join("");
    if (lamps) lit += `<g class="on" style="animation-delay:${reach(week).toFixed(2)}s">${lamps}</g>`;
  }
  const words = `${total.toLocaleString("en-US")} CONTRIBUTIONS`, size = 3, long = words.length * size * 5 - size, left = Math.round((from + to - long) / 2);
  const letters = sign(words, left, 34, size), posts = [0.1, 0.5, 0.9].map(p => `M${Math.round(left + long * p)} 60h2v${top - 60}h-2z`).join("");
  const stars = Array.from({ length: 46 }, (_, i) => `M${(i * 379 + 61) % W} ${(i * i * 23 + i * 13) % 76 + 4}h1v1h-1z`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t"><title id="t">${total.toLocaleString("en-US")} contributions in the year to ${days.at(-1).date}, as the windows of an apartment building. The busiest day was ${busiest.date}, with ${busiest.count}.</title>
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset=".5" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient><filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="neon" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><clipPath id="card"><rect width="${W}" height="${H}" rx="14"/></clipPath>
<pattern id="brick" width="16" height="8" patternUnits="userSpaceOnUse"><path fill="#5b4239" d="M0 0h16v8H0z"/><path fill="#66483c" d="M0 0h7v3H0zM12 4h4v3h-4z"/><path fill="#46322a" d="M0 3h16v1H0zM0 7h16v1H0zM7 0h1v3H7zM11 4h1v3h-1z"/></pattern></defs>
${still ? "<style>.b{opacity:0}.me{transform:translate(300px)}</style>" : `<style>.on{animation:on ${LOOP}s linear infinite backwards}.me{animation:walk ${LOOP}s linear infinite}.a{animation:step .5s steps(1) infinite}.b{opacity:0;animation:step .5s steps(1) -.25s infinite}.hi{animation:hi 7s ease-in-out infinite}
@keyframes on{0%{opacity:.16}.8%,46%{opacity:1}47.5%,100%{opacity:.16}}
@keyframes walk{0%{transform:translate(-30px)}${(WALK / LOOP * 100).toFixed(2)}%,100%{transform:translate(${W + 20}px)}}
@keyframes step{0%{opacity:1}50%,100%{opacity:0}}
@keyframes hi{0%,30%,100%{transform:translateY(0)}40%,90%{transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.on,.me,.a,.b,.hi{animation:none}.b{opacity:0}.me{transform:translate(300px)}}</style>`}
<g clip-path="url(#card)"><path fill="url(#sky)" d="M0 0h${W}v${H}H0z"/>${theme === "night" ? `<path fill="#cfd8f2" opacity=".7" d="${stars}"/>` : ""}
<g shape-rendering="crispEdges"><image width="${W}" height="${H}" href="data:image/png;base64,${block}" style="image-rendering:pixelated"/>
<path fill="#4a525e" d="${posts}M${left - 6} 58h${long + 12}v2h-${long + 12}z"/>
<path fill="url(#brick)" d="M${from - 4} ${top}h${to - from + 8}v${street - top}h-${to - from + 8}z"/><path fill="#a48b77" d="M${from - 7} ${top - 3}h${to - from + 14}v4h-${to - from + 14}z"/>
<path fill="#87654f" d="${[1, 2, 3, 4, 5, 6].map(i => `M${from - 4} ${top + i * FLOOR}h${to - from + 8}v1h-${to - from + 8}z`).join("")}"/><path fill="#1b222d" d="${glass}"/></g>
<path filter="url(#neon)" fill="#f29aa8" shape-rendering="crispEdges" d="${letters}"/>
<g shape-rendering="crispEdges">${lit}
<svg x="${at(busiest.week) + 3}" y="${top + busiest.floor * FLOOR + 4}" width="9" height="12"><g class="hi"><g transform="translate(1 7)">${pixels(GENGAR, { g: "#77619a", r: "#c9384a", w: "#f3ecdf" })}</g></g></svg>
<g class="me"><g transform="translate(0 ${H - 9 - 2 - 18})">${pixels([...HEAD, ...BODY], ME)}${STEPS.map((legs, i) => `<g class="${"ab"[i]}" transform="translate(0 12)">${pixels(legs, ME)}</g>`).join("")}</g></g></g></g></svg>`;
}

if (process.argv[1] === import.meta.filename) {
  const [user, folder] = process.argv.slice(2), calendar = await getCalendar(user);
  mkdirSync(folder, { recursive: true });
  for (const theme of ["night", "dusk"]) {
    writeFileSync(join(folder, `building-${theme}.svg`), building(calendar, theme));
    writeFileSync(join(folder, `building-${theme}-still.svg`), building(calendar, theme, true));
  }
  console.log(`${calendar.total} contributions over ${calendar.days.length} days, up to ${calendar.days.at(-1).date}`);
}
