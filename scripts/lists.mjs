/**
 * Rewrites the lists in README.md from the site's own data, and copies the small pictures they use into art/.
 * Run it when I add a game, an essay, a project or a trip.
 *
 *   node scripts/lists.mjs <tanmay-singh-landing checkout>
 *
 * Needs cwebp (brew install webp). It fails if any link on the page is dead.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const SITE = "https://tanmay-singh.com", here = resolve(import.meta.dirname, ".."), site = resolve(process.argv[2]);
// The site's TypeScript leaves out file extensions and imports JSON the way a bundler does.
registerHooks({
  resolve: (name, context, next) => { try { return next(name, context); } catch (error) { if (!/^[./]/.test(name)) throw error; return next(`${name}.ts`, context); } },
  load: (url, context, next) => next(url, url.endsWith(".json") ? { ...context, importAttributes: { type: "json" } } : context),
});
process.chdir(site); // The essays are read from the folder it runs in.
const load = file => import(pathToFileURL(join(site, "src", file)).href);
const [{ games }, { getShelf }, { PROJECTS, TOOLS }, { ROOM_OBJECTS, spriteFor }, { travelPlaces }] = await Promise.all(
  ["content/games.ts", "lib/writing/shelf.ts", "app/portfolio/projects.ts", "components/dollhouse-prototype/roomObjects.ts", "content/travel/catalog.ts"].map(load));
const { repos } = await (await fetch(`${SITE}/api/portfolio/repos`)).json();

mkdirSync(join(here, "art/covers"), { recursive: true });
mkdirSync(join(here, "art/things"), { recursive: true });
const html = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const url = href => href.startsWith("/") ? SITE + href : href;
/** A cover at twice the size it's shown. */
function cover(name, { src, alt }, href) {
  execFileSync("cwebp", ["-quiet", "-q", "72", "-m", "6", "-resize", "240", "0", join(site, "public", src), "-o", join(here, `art/covers/${name}.webp`)]);
  return `<a href="${url(href)}"><img src="art/covers/${name}.webp" width="120" alt="${html(alt)}"></a>`;
}
function thing(sprite) {
  copyFileSync(join(site, `public/sprites/${sprite}-tile.png`), join(here, `art/things/${sprite}.png`));
  return `<img src="art/things/${sprite}.png" width="28" height="28" alt="">`;
}
const row = (picture, words) => `<tr><td width="136">${picture}</td><td>${words}</td></tr>`;
const table = rows => `<table>\n${rows.join("\n")}\n</table>`;
const links = list => list.map(link => `<a href="${url(link.href)}">${html(link.label)}</a>`).join(" · ");

// The calendar is my sleep and the closet is still being filled, so neither is listed. The sofa opens the television, and
// travel has its own list.
const things = Object.entries(ROOM_OBJECTS).filter(([id]) => !["calendar", "closet", "sofa", "travel"].includes(id));
const countries = Map.groupBy(travelPlaces(), place => `${place.flag} ${place.country}`);
const place = one => `<a href="${SITE}/travel?city=${encodeURIComponent(one.id)}">${html(one.name)}</a>`;

const lists = `### Games

${table(games.map(game => row(cover(game.id, game.cover, game.path), `<b><a href="${url(game.path)}">${html(game.title)}</a></b><br>${html(game.description)}.<br><sub>${html(game.players)}</sub>`)))}

### Writing

${table(getShelf().map(book => row(book.cover ? cover(book.slug, book.cover, `/writing/${book.slug}`) : "", `<b><a href="${SITE}/writing/${book.slug}">${html(book.title)}</a></b><br>${html(book.blurb)}<br><sub>${book.displayDate} · ${book.minutes} min</sub>`)))}

### Work

${table(PROJECTS.filter(project => project.id !== "this-site").map(project => row(cover(project.id, project.picture, project.links[0].href), `<b>${html(project.title)}</b> · ${html(project.from)}<br>${html(project.text)}<br>${links(project.links)}`)))}

### Repos

${[...TOOLS.map(tool => ({ name: tool.name, url: tool.href, description: tool.text })), ...repos.filter(repo => !repo.isPrivate && !TOOLS.some(tool => tool.href === repo.url))]
  .map(repo => `- [${repo.name}](${repo.url}): ${repo.description}`).join("\n")}

### Things to open in the apartment

${table(things.map(([id, { name, title }]) => `<tr><td>${thing(spriteFor(id))}</td><td><a href="${SITE}/?open=${id}">${html(name)}</a></td><td>${html(title)}</td></tr>`))}

### Places I've been

${[...countries].map(([country, places]) => places.length > 12
  ? `<details><summary>${country}, ${places.length} places</summary><br>\n\n${places.map(place).join(", ")}\n\n</details>`
  : `${country}: ${places.map(place).join(", ")}`).join("\n\n")}`;

const file = join(here, "README.md"), marked = /(<!-- lists -->\n)[\s\S]*(\n<!-- \/lists -->)/, before = readFileSync(file, "utf8");
if (!marked.test(before)) throw new Error("README.md has lost its <!-- lists --> markers");
const readme = before.replace(marked, (_, open, close) => `${open}\n${lists}\n${close}`);
writeFileSync(file, readme);

const every = [...new Set([...readme.matchAll(/href="(https?:[^"]+)"|\]\((https?:[^)]+)\)/g)].map(match => (match[1] ?? match[2]).replaceAll("&amp;", "&")))];
const dead = [];
for (let i = 0; i < every.length; i += 8) await Promise.all(every.slice(i, i + 8).map(async link => {
  // npm's site turns scripts away, but its registry answers for the same package.
  const status = await fetch(link.replace("https://www.npmjs.com/package/", "https://registry.npmjs.org/"), { signal: AbortSignal.timeout(20_000) }).then(response => response.status, error => error.message);
  if (status !== 200) dead.push(`${status} ${link}`);
}));
console.log(`${every.length} links, ${dead.length} dead`);
if (dead.length) { console.error(dead.join("\n")); process.exitCode = 1; }
