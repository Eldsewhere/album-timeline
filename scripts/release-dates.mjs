// Looks up each album's release month on MusicBrainz and writes releases.js:
//   node scripts/release-dates.mjs
// Only albums not in releases.js yet are asked for, one request at a time, at most one a second (MusicBrainz's
// limit): the artist's whole list when genre-sources.json has their MusicBrainz link, else a search.
// A date is kept only if its year is the album's year in albums.js; the others are listed at the end,
// to be added to releases.js by hand ("YYYY-MM").
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const ALBUMS = new Function(`${read("albums.js")}; return ALBUMS;`)();
const SOURCES = JSON.parse(read("genre-sources.json"));
const OUT = new URL("releases.js", root);
const released = fs.existsSync(OUT) ? new Function(`${fs.readFileSync(OUT, "utf8")}; return RELEASED;`)() : {};

const key = (a) => `${a.artist} | ${a.title}`;
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\(ep\)/, "").replace(/&/g, "and").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const quote = (s) => `"${s.replace(/\(EP\)/, "").trim().replace(/["\\]/g, " ")}"`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let next = 0; // when the next request may go out
async function ask(params) {
  const url = `https://musicbrainz.org/ws/2/release-group?fmt=json&${new URLSearchParams(params)}`;
  let why = "";
  for (let attempt = 0; attempt < 6; attempt++) {
    await sleep(Math.max(0, next - Date.now()));
    next = Date.now() + 1100;
    try {
      const res = await fetch(url, { headers: { "User-Agent": "release-date-lookup/1.0" }, signal: AbortSignal.timeout(20000) });
      if (res.ok) return await res.json();
      why = `HTTP ${res.status}`;
      next = Date.now() + 1000 * Math.max(Number(res.headers.get("retry-after")) || 0, 1.5 * (attempt + 1));
    } catch (e) { why = e.message; }
  }
  throw new Error(`MusicBrainz does not answer (${why})`);
}

async function groupsOf(artistId) {
  const all = [];
  for (let offset = 0; ; offset += 100) {
    const page = await ask({ artist: artistId, limit: 100, offset });
    all.push(...page["release-groups"]);
    if (all.length >= page["release-group-count"] || !page["release-groups"].length) return all;
  }
}

function keep(album, groups) {
  const same = groups.filter((g) => plain(g.title) === plain(album.title) && g["first-release-date"]);
  const best = same.filter((g) => g["first-release-date"].startsWith(String(album.year)))
    .sort((a, b) => b["first-release-date"].length - a["first-release-date"].length)[0];
  if (best?.["first-release-date"].length >= 7) {
    released[key(album)] = best["first-release-date"].slice(0, 7);
    return "";
  }
  return same.map((g) => `${g["first-release-date"]} ${g["primary-type"]}`).join(", ") || "not found";
}

function save() {
  const lines = Object.keys(released).sort((a, b) => a.localeCompare(b)).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(released[k])},`);
  fs.writeFileSync(OUT, `// Release month of each album ("YYYY-MM"), shown in its popover.
// From MusicBrainz (node scripts/release-dates.mjs adds the missing ones); some set by hand.
const RELEASED = {
${lines.join("\n")}
};
`);
  return lines.length;
}

const problems = [];
const byArtist = Map.groupBy(ALBUMS.filter((a) => !released[key(a)]), (a) => a.artist);
for (const [artist, albums] of byArtist) {
  const id = SOURCES[artist]?.sources.map((s) => s.match(/musicbrainz\.org\/artist\/([\w-]+)/)?.[1]).find(Boolean);
  try {
    const list = id ? await groupsOf(id) : null;
    for (const album of albums) {
      const found = list ?? (await ask({ limit: 15, query: `releasegroup:${quote(album.title)} AND artist:${quote(artist)}` }))["release-groups"];
      const problem = keep(album, found);
      if (problem) problems.push(`${key(album)} (${album.year}): ${problem}${id ? "" : " [search]"}`);
    }
  } catch (e) { problems.push(`${artist}: ${e.message}`); }
  save();
}
console.log(`${save()} of ${ALBUMS.length} albums have a month.`);
if (problems.length) console.log(`No month found:\n  ${problems.join("\n  ")}`);
