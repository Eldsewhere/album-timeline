// The timeline spans from the earliest to the latest album year (never narrower than 1990-2025).
const START_YEAR = Math.min(1990, ...ALBUMS.map((a) => a.year));
const END_YEAR = Math.max(2025, ...ALBUMS.map((a) => a.year));
document.getElementById("subtitle").textContent = `${START_YEAR}–${END_YEAR}`;

function renderTimeline(container, albums) {
  container.innerHTML = "";

  // Years are grouped by decade; each decade gets a divider line and an album count.
  const firstDecade = Math.floor(START_YEAR / 10) * 10;
  for (let decadeStart = firstDecade; decadeStart <= END_YEAR; decadeStart += 10) {
    const decade = document.createElement("div");
    decade.className = "decade";

    const from = Math.max(decadeStart, START_YEAR);
    const to = Math.min(decadeStart + 9, END_YEAR);
    const decadeCount = albums.filter((album) => album.year >= from && album.year <= to).length;

    const header = document.createElement("div");
    header.className = "decade-header";
    header.innerHTML = `<span class="decade-name"></span><span class="decade-count"></span>`;
    header.querySelector(".decade-name").textContent = `${decadeStart}s`;
    header.querySelector(".decade-count").textContent =
      `${decadeCount} ${decadeCount === 1 ? "album" : "albums"}`;

    const years = document.createElement("div");
    years.className = "decade-years";
    for (let year = from; year <= to; year++) {
      years.appendChild(createYearColumn(year, albums));
    }

    decade.append(header, years);
    container.appendChild(decade);
  }
}

function createYearColumn(year, albums) {
  const column = document.createElement("div");
  column.className = "year";
  column.dataset.year = year;

  const label = document.createElement("div");
  label.className = "year-label";
  label.textContent = year;

  const tick = document.createElement("div");
  tick.className = "tick";

  const albumSlot = document.createElement("div");
  albumSlot.className = "albums";

  const yearAlbums = albums.filter((album) => album.year === year);
  yearAlbums.forEach((album) => albumSlot.appendChild(createAlbumCard(album)));

  const count = document.createElement("div");
  count.className = "year-count";

  if (yearAlbums.length > 0) {
    column.classList.add("has-albums");
    count.textContent = `${yearAlbums.length} ${yearAlbums.length === 1 ? "album" : "albums"}`;
  }

  column.append(label, tick, count, albumSlot);
  return column;
}

function createAlbumCard(album) {
  const card = document.createElement("figure");
  card.className = "album";
  card.title = `${album.artist} – ${album.title} (${album.year})`; // full text on hover

  // The card takes the color of the first genre listed for the artist.
  const primary = genresOf(album)[0];
  if (primary) card.classList.add(`genre-${primary}`);

  if (album.cover) {
    const img = document.createElement("img");
    img.src = album.cover;
    img.alt = `${album.title} cover`;
    img.loading = "lazy";
    card.appendChild(img);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "cover-placeholder";
    placeholder.textContent = album.title;
    card.appendChild(placeholder);
  }

  const caption = document.createElement("figcaption");
  caption.innerHTML = `<span class="album-title"></span><span class="album-artist"></span>`;
  caption.querySelector(".album-title").textContent = album.title;
  caption.querySelector(".album-artist").textContent = album.artist;

  card.appendChild(caption);
  return card;
}

const timelineEl = document.getElementById("timeline");
const filtersEl = document.getElementById("genre-filters");
const activeGenres = new Set();

function visibleAlbums() {
  if (activeGenres.size === 0) return ALBUMS;
  return ALBUMS.filter((album) => genresOf(album).some((g) => activeGenres.has(g)));
}

function refresh() {
  renderTimeline(timelineEl, visibleAlbums());

  filtersEl.querySelectorAll(".chip").forEach((chip) => {
    const genre = chip.dataset.genre;
    const on = genre === "all" ? activeGenres.size === 0 : activeGenres.has(genre);
    chip.classList.toggle("active", on);
    chip.setAttribute("aria-pressed", on);
  });
}

function createChip(label, genre) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip";
  chip.dataset.genre = genre;
  if (genre !== "all") chip.classList.add(`genre-${genre}`);
  chip.textContent = label;
  chip.addEventListener("click", () => {
    if (genre === "all") {
      activeGenres.clear();
    } else if (activeGenres.has(genre)) {
      activeGenres.delete(genre);
    } else {
      activeGenres.add(genre);
    }
    refresh();
  });
  return chip;
}

filtersEl.appendChild(createChip("all", "all"));
// Only genres that at least one album has get a chip.
GENRES.filter((genre) => ALBUMS.some((album) => genresOf(album).includes(genre)))
  .forEach((genre) => filtersEl.appendChild(createChip(genre, genre)));

// View buttons: vertical / horizontal timeline, covers only / covers with names, and artist names under the titles.
const viewControls = document.createElement("div");
viewControls.className = "view-controls";

// Button icons, one per label: each shows what a press does.
const ICON_PATHS = {
  "Vertical view": '<path d="M6 3v18"/><circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><rect x="12" y="4" width="8" height="6" rx="1"/><rect x="12" y="14" width="8" height="6" rx="1"/>',
  "Horizontal view": '<path d="M3 6h18"/><circle cx="7" cy="6" r="2"/><circle cx="17" cy="6" r="2"/><rect x="4" y="12" width="6" height="8" rx="1"/><rect x="14" y="12" width="6" height="8" rx="1"/>',
  "Show artists": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
  "Hide artists": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/><path d="M3 3l18 18"/>',
  "Covers only": '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M4 19l6-6 4 4 2-2 4 4"/>',
  "Show names": '<rect x="5" y="2" width="14" height="12" rx="2"/><path d="M5 18h14M5 22h9"/>',
};

// Turning the timeline keeps the year at the start of the view in place.
function keepYearInView(turn) {
  const scroller = document.querySelector(".timeline-scroll");
  const isVertical = () => document.body.classList.contains("vertical");
  const box = scroller.getBoundingClientRect();
  const atStart = (isVertical() ? scroller.scrollTop : scroller.scrollLeft) < 1;
  const year = [...timelineEl.querySelectorAll(".year")].find((el) => {
    const r = el.getBoundingClientRect();
    return isVertical() ? r.bottom > box.top + 40 : r.right > box.left + 32;
  })?.dataset.year;

  turn();
  scroller.scrollTo(0, 0);
  if (atStart || !year) return;
  const r = timelineEl.querySelector(`.year[data-year="${year}"]`).getBoundingClientRect();
  if (isVertical()) scroller.scrollTop = r.top - box.top - 40; // below the sticky decade header
  else scroller.scrollLeft = r.left - box.left - 32;
}

function createToggle(className, storageKey, labelOn, labelOff, bodyClass, around = (change) => change()) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `view-toggle ${className}`;
  function set(on) {
    document.body.classList.toggle(bodyClass, on);
    const label = on ? labelOn : labelOff;
    btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[label]}</svg><span class="view-label">${label}</span>`;
    btn.title = label;
    btn.setAttribute("aria-label", label); // the text is hidden on small screens
    btn.setAttribute("aria-pressed", on);
    try { localStorage.setItem(storageKey, on ? "1" : "0"); } catch (e) {}
  }
  btn.addEventListener("click", () => around(() => set(!document.body.classList.contains(bodyClass))));
  let saved = null;
  try { saved = localStorage.getItem(storageKey); } catch (e) {}
  set(saved === "1");
  return btn;
}

viewControls.append(
  createToggle("direction-toggle", "vertical", "Horizontal view", "Vertical view", "vertical", keepYearInView),
  createToggle("artist-toggle", "showArtist", "Hide artists", "Show artists", "show-artist"),
  createToggle("covers-toggle", "coversOnly", "Show names", "Covers only", "covers-only")
);
filtersEl.appendChild(viewControls);

refresh();
