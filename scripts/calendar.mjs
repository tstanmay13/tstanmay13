/** The contribution calendar everybody sees on my profile, and the shape of the building that shows it. */
export const CELL = 15, FLOOR = 20, WEEKS = 53;
const from = 42, top = 104;
export const BLOCK = { width: 880, height: top + FLOOR * 7 + 54, from, to: from + CELL * WEEKS, top, street: top + FLOOR * 7 };

/** Reads the public profile page, so it needs no token and always agrees with the grid under it. Throws if GitHub changes the page. */
export async function getCalendar(user) {
  const response = await fetch(`https://github.com/users/${user}/contributions`);
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const html = await response.text();
  const tips = new Map([...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)].map(m => [m[1], m[2]]));
  const days = [...html.matchAll(/<td[^>]*\bdata-date="[^>]*>/g)].map(([tag]) => {
    const attribute = name => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const count = tips.get(attribute("id"))?.match(/^(No|[\d,]+) contributions?\b/)?.[1];
    if (count === undefined) throw new Error(`No count for ${attribute("data-date")}`);
    const [, floor, week] = attribute("id").match(/-(\d+)-(\d+)$/).map(Number);
    return { date: attribute("data-date"), week, floor, count: count === "No" ? 0 : Number(count.replaceAll(",", "")) };
  }).sort((a, b) => a.date.localeCompare(b.date));
  const total = Number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1].replaceAll(",", ""));
  const sum = days.reduce((all, day) => all + day.count, 0);
  if (days.length < 364 || sum !== total) throw new Error(`Counted ${sum} over ${days.length} days, but GitHub says ${total}`);
  return { days, total };
}

/** How brightly a day is lit, 0 to 4. GitHub measures against my biggest day, which leaves nearly every other day looking the same. */
export const brightness = count => [1, 5, 15, 40].filter(step => count >= step).length;
