// Replaces the images in covers/ with Cover Art Archive's, wherever it has one:
//   node scripts/cover-art.mjs
// The album is matched to a MusicBrainz release group: from the artist's whole list when genre-sources.json
// has their MusicBrainz link, else by a search for artist and title. The title must match and the first
// release year be within one of the year in albums.js. Albums already in scripts/cover-sources.json are
// skipped; those with no cover there keep the image they had. Delete an entry to try it again.
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const ALBUMS = new Function(`${read("albums.js")}; return ALBUMS;`)();
const SOURCES = JSON.parse(read("genre-sources.json"));
const OUT = new URL("scripts/cover-sources.json", root);
const done = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};

const AGENT = "cover-art-lookup/1.0";
const plain = (s) => s.toLowerCase().replace(/\(ep\)/, "").replace(/&/g, "and").normalize("NFKD")
  .replace(/[^\p{L}\p{N}]/gu, "");
const quote = (s) => `"${s.replace(/\(EP\)/, "").trim().replace(/["\\]/g, " ")}"`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One request at a time, at most one a second; MusicBrainz often answers 503 when it is busy.
async function get(url) {
  let why = "";
  for (let attempt = 1; attempt <= 20; attempt++) {
    await sleep(1100);
    try {
      const res = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(60000) });
      if (res.status === 404) return null;
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      why = `HTTP ${res.status}`;
    } catch (e) { why = e.message; }
    await sleep(Math.min(2000 * attempt, 20000));
  }
  throw new Error(`no answer from ${new URL(url).host} (${why})`);
}

const ask = async (params) =>
  JSON.parse(await get(`https://musicbrainz.org/ws/2/release-group?fmt=json&${new URLSearchParams(params)}`));

async function groupsOf(artistId) {
  const all = [];
  for (let offset = 0; ; offset += 100) {
    const page = await ask({ artist: artistId, limit: 100, offset });
    all.push(...page["release-groups"]);
    if (all.length >= page["release-group-count"] || !page["release-groups"].length) return all;
  }
}

async function search(album) {
  const found = await ask({ limit: 25, query: `releasegroup:${quote(album.title)} AND artist:${quote(album.artist)}` });
  return found["release-groups"].filter((g) => g["artist-credit"]?.some((c) =>
    [c.name, c.artist.name].some((n) => plain(n ?? "") === plain(album.artist))));
}

// Matching release groups, the closest year first, albums and EPs before singles and the like.
function matches(album, groups) {
  const rank = (g) => {
    const gap = Math.abs(Number(g["first-release-date"]?.slice(0, 4) || 0) - album.year);
    const wanted = /\(EP\)/.test(album.title) ? "EP" : "Album";
    return gap > 1 ? null : gap * 2 + (g["primary-type"] === wanted ? 0 : 1);
  };
  return groups.filter((g) => plain(g.title) === plain(album.title) && rank(g) !== null)
    .sort((a, b) => rank(a) - rank(b));
}

// Width of a JPEG, to fetch the size nearest the image being replaced.
function width(jpeg) {
  for (let i = 2; i < jpeg.length - 9;) {
    if (jpeg[i] !== 0xff) { i++; continue; }
    if (jpeg[i + 1] >= 0xc0 && jpeg[i + 1] <= 0xc3) return jpeg.readUInt16BE(i + 7);
    i += 2 + jpeg.readUInt16BE(i + 2);
  }
  return 0;
}

const lists = new Map();
const problems = [];
for (const [i, album] of ALBUMS.entries()) {
  const key = `${album.artist} | ${album.title}`;
  if (!(key in done) && album.cover?.startsWith("covers/")) {
    try {
      const id = SOURCES[album.artist]?.sources.map((s) => s.match(/musicbrainz\.org\/artist\/([\w-]+)/)?.[1]).find(Boolean);
      if (id && !lists.has(id)) lists.set(id, await groupsOf(id));
      let groups = matches(album, id ? lists.get(id) : await search(album));
      if (id && !groups.length) groups = matches(album, await search(album));
      const file = new URL(album.cover, root);
      const size = fs.existsSync(file) && width(fs.readFileSync(file)) > 250 ? 500 : 250; // a new album has no image yet
      done[key] = null;
      for (const group of groups) {
        const url = `https://coverartarchive.org/release-group/${group.id}/front-${size}`;
        const image = await get(url);
        if (image?.[0] !== 0xff || image[1] !== 0xd8) continue; // none, or not a JPEG
        fs.writeFileSync(file, image);
        done[key] = url;
        break;
      }
      fs.writeFileSync(OUT, `${JSON.stringify(done, null, 1)}\n`);
    } catch (e) { problems.push(`${key}: ${e.message}`); }
  }
  if ((i + 1) % 20 === 0 || i + 1 === ALBUMS.length) console.log(`${i + 1}/${ALBUMS.length}`);
}

const values = Object.values(done);
console.log(`${values.filter(Boolean).length} covers from Cover Art Archive, ${values.filter((v) => !v).length} without one there.`);
if (problems.length) console.log(`Not looked up (run again):\n  ${problems.join("\n  ")}`);
