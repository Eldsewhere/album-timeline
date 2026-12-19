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

  card.appendChild(createCover(album));

  const caption = document.createElement("figcaption");
  caption.innerHTML = `<span class="album-title"></span><span class="album-artist"></span>`;
  caption.querySelector(".album-title").textContent = album.title;
  caption.querySelector(".album-artist").textContent = album.artist;

  card.appendChild(caption);

  // A click (or Enter / Space) opens the album's popover; a click on the open album closes it.
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-haspopup", "dialog");
  card.setAttribute("aria-label", card.title);
  let wasOpen = false; // the popover closes by itself before the click arrives
  card.addEventListener("pointerdown", () => { wasOpen = popoverCard === card; });
  card.addEventListener("click", () => {
    if (!wasOpen) openAlbum(album, card);
    wasOpen = false;
  });
  card.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    openAlbum(album, card);
    popoverEl.querySelector(".popover-links a").focus();
  });
  return card;
}

function createCover(album) {
  if (album.cover) {
    const img = document.createElement("img");
    img.src = album.cover;
    img.alt = `${album.title} cover`;
    img.loading = "lazy";
    return img;
  }
  const placeholder = document.createElement("div");
  placeholder.className = "cover-placeholder";
  placeholder.textContent = album.title;
  return placeholder;
}

// Each service's search for the album (the data has no links of its own).
const SERVICES = [
  {
    name: "YouTube Music",
    url: (q) => `https://music.youtube.com/search?q=${q}`,
    icon: '<circle cx="12" cy="12" r="11" fill="#f03"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M10 8.8v6.4l5.2-3.2z" fill="#fff"/>',
  },
  {
    name: "Spotify",
    url: (q) => `https://open.spotify.com/search/${q}/albums`,
    icon: '<circle cx="12" cy="12" r="11" fill="#1ed760"/><g fill="none" stroke="#121014" stroke-linecap="round"><path d="M6 9c4-1.2 8.5-.8 12 1.2" stroke-width="2"/><path d="M6.8 12.5c3.4-1 7-.6 10 1.1" stroke-width="1.7"/><path d="M7.5 15.7c2.8-.8 5.6-.5 8.2 1" stroke-width="1.4"/></g>',
  },
  {
    name: "Rate Your Music",
    url: (q) => `https://rateyourmusic.com/search?searchterm=${q}&searchtype=l`,
    icon: '<circle cx="12" cy="12" r="11" fill="#2f6db5"/><path d="M12 5.5l1.9 4.2 4.6.5-3.4 3.1.9 4.5-4-2.3-4 2.3.9-4.5-3.4-3.1 4.6-.5z" fill="#fff"/>',
  },
  {
    name: "Last.fm",
    url: (q) => `https://www.last.fm/search/albums?q=${q}`,
    icon: '<circle cx="12" cy="12" r="11" fill="#d51007"/><text x="12" y="16" text-anchor="middle" font-size="12" font-weight="700" font-family="system-ui, sans-serif" fill="#fff">as</text>',
  },
];

const popoverEl = document.getElementById("album-popover");
const backBtn = popoverEl.querySelector(".popover-back");
let popoverCard = null; // the album card the popover was opened from
let popoverTrail = []; // the albums shown since then; the last one is on show

// "March 1996", or the year alone when the month is not known (releases.js).
function releaseDate(album) {
  const [year, month] = (RELEASED[`${album.artist} | ${album.title}`] ?? String(album.year)).split("-").map(Number);
  if (!month) return String(year);
  return new Date(year, month - 1).toLocaleDateString("en", { month: "long", year: "numeric" });
}

function openAlbum(album, card) {
  popoverTrail = [album];
  fillPopover(album);
  if (!popoverEl.matches(":popover-open")) popoverEl.showPopover();
  popoverCard = card;
  placePopover();
}

// To another album by the same artist, and back.
function goToAlbum(album) {
  popoverTrail.push(album);
  fillPopover(album);
  placePopover();
  backBtn.focus();
}

backBtn.addEventListener("click", () => {
  const left = popoverTrail.pop();
  fillPopover(popoverTrail.at(-1));
  placePopover();
  const thumb = [...popoverEl.querySelectorAll(".popover-more-covers button")].find((btn) => btn.title === thumbTitle(left));
  (backBtn.hidden ? thumb : backBtn)?.focus({ preventScroll: true });
});

const thumbTitle = (album) => `${album.title} (${album.year})`;

function fillPopover(album) {
  popoverEl.querySelector(".popover-cover").replaceChildren(createCover(album));
  popoverEl.querySelector(".popover-title").textContent = album.title;
  popoverEl.querySelector(".popover-artist").textContent = album.artist;
  popoverEl.querySelector(".popover-date").textContent = releaseDate(album);
  popoverEl.querySelector(".popover-genres").replaceChildren(...genresOf(album).map((genre) => {
    const tag = document.createElement("li");
    tag.className = `genre-${genre}`;
    tag.textContent = genre;
    return tag;
  }));

  const query = encodeURIComponent(`${album.artist} ${album.title}`);
  popoverEl.querySelector(".popover-links").replaceChildren(...SERVICES.map((service) => {
    const link = document.createElement("a");
    link.href = service.url(query);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${service.icon}</svg><span>${service.name}</span>`;
    return link;
  }));

  const others = ALBUMS.filter((other) => other.artist === album.artist && other !== album)
    .sort((a, b) => a.year - b.year);
  popoverEl.querySelector(".popover-more").hidden = others.length === 0;
  popoverEl.querySelector(".popover-more-label").textContent = `More by ${album.artist}`;
  popoverEl.querySelector(".popover-more-covers").replaceChildren(...others.map((other) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.title = thumbTitle(other);
    btn.setAttribute("aria-label", btn.title);
    btn.appendChild(createCover(other));
    btn.addEventListener("click", () => goToAlbum(other));
    return btn;
  }));

  const previous = popoverTrail.at(-2);
  backBtn.hidden = !previous;
  if (previous) {
    backBtn.title = `Back to ${previous.title}`;
    backBtn.setAttribute("aria-label", backBtn.title);
  }
  popoverEl.scrollTop = 0;
}

function placePopover() {
  // Beside the card, on the side with room, within the window (on small screens, style.css makes it a panel at the bottom).
  const gap = 10;
  const r = popoverCard.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = popoverEl;
  let left = r.right + gap;
  if (left + w > innerWidth - gap) left = r.left - gap - w;
  left = Math.max(gap, Math.min(left, innerWidth - w - gap));
  const top = Math.max(gap, Math.min(r.top, innerHeight - h - gap));
  popoverEl.style.setProperty("--left", `${left}px`);
  popoverEl.style.setProperty("--top", `${top}px`);
}

function closeAlbum() {
  if (popoverEl.matches(":popover-open")) popoverEl.hidePopover();
}

popoverEl.addEventListener("toggle", (e) => { if (e.newState === "closed") popoverCard = null; });
// It would be left behind when its card moves.
document.querySelector(".timeline-scroll").addEventListener("scroll", closeAlbum, { passive: true });
addEventListener("resize", closeAlbum);

const timelineEl = document.getElementById("timeline");
const filtersEl = document.getElementById("genre-filters");
const vocalFiltersEl = document.getElementById("vocal-filters");
const activeGenres = new Set();
const activeVocals = new Set();

function visibleAlbums() {
  return ALBUMS.filter((album) =>
    (activeGenres.size === 0 || genresOf(album).some((g) => activeGenres.has(g))) && matchesVocals(album, activeVocals));
}

function refresh() {
  renderTimeline(timelineEl, visibleAlbums());

  filtersEl.querySelectorAll(".chip").forEach((chip) => {
    const genre = chip.dataset.genre;
    setChip(chip, genre === "all" ? activeGenres.size + activeVocals.size === 0 : activeGenres.has(genre));
  });
  vocalFiltersEl.querySelectorAll(".chip").forEach((chip) => setChip(chip, activeVocals.has(chip.dataset.vocal)));
  fitGenres();
  showFirstMatch();
}

// The genre chips keep to one row; the button at its end shows the others ("+3") and folds them again.
// Selected genres stay in the row: the others make room first.
const moreGenres = document.createElement("button");
moreGenres.type = "button";
moreGenres.className = "more-genres";
moreGenres.setAttribute("aria-controls", "genre-filters");
let genresOpen = false;
moreGenres.addEventListener("click", () => {
  genresOpen = !genresOpen;
  fitGenres();
});

function fitGenres() {
  const chips = [...filtersEl.querySelectorAll(".chip")];
  const oneRow = () => {
    const shown = [...filtersEl.children].filter((el) => !el.hidden);
    return shown.at(-1).offsetTop < shown[0].offsetTop + shown[0].offsetHeight;
  };
  const label = (text, name) => {
    moreGenres.innerHTML = `<span>${text}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
    moreGenres.setAttribute("aria-label", name);
    moreGenres.title = name;
  };
  chips.forEach((chip) => { chip.hidden = false; });
  moreGenres.hidden = true;
  if (oneRow()) return;

  moreGenres.hidden = false;
  moreGenres.setAttribute("aria-expanded", genresOpen);
  if (genresOpen) return label("Less", "Show fewer genres");

  const last = chips.slice(1).reverse(); // "all" always stays
  const isOn = (chip) => chip.classList.contains("active");
  let count = 0;
  for (const chip of [...last.filter((c) => !isOn(c)), ...last.filter(isOn)]) {
    label(`+${count}`, `Show ${count} more genres`);
    if (count > 0 && oneRow()) break;
    chip.hidden = true;
    count++;
  }
  label(`+${count}`, count === 1 ? "Show 1 more genre" : `Show ${count} more genres`);
}

let filtersWidth = 0;
new ResizeObserver(([entry]) => {
  if (entry.contentRect.width === filtersWidth) return; // only its height changed
  filtersWidth = entry.contentRect.width;
  fitGenres();
}).observe(filtersEl.parentNode);

// When a filter leaves no album in view, the timeline moves to the first one.
function showFirstMatch() {
  const scroller = document.querySelector(".timeline-scroll");
  const box = scroller.getBoundingClientRect();
  const years = [...timelineEl.querySelectorAll(".year.has-albums")];
  const inView = years.some((el) => {
    const r = el.getBoundingClientRect();
    return r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < box.bottom;
  });
  if (inView || years.length === 0) return;
  const r = years[0].getBoundingClientRect();
  if (document.body.classList.contains("vertical")) scroller.scrollTop += r.top - box.top - 40; // below the decade header
  else scroller.scrollLeft += r.left - box.left - 32;
}

function setChip(chip, on) {
  chip.classList.toggle("active", on);
  chip.setAttribute("aria-pressed", on);
}

function createVocalChip(vocal) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip vocal-chip";
  chip.dataset.vocal = vocal;
  chip.textContent = vocal;
  chip.addEventListener("click", () => {
    if (!activeVocals.delete(vocal)) activeVocals.add(vocal);
    refresh();
  });
  return chip;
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
      activeVocals.clear();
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

filtersEl.appendChild(moreGenres);

VOCALS.forEach((vocal) => vocalFiltersEl.appendChild(createVocalChip(vocal)));

// View buttons: vertical / horizontal timeline, covers only / covers with names, and artist names under the titles.
const viewControls = document.getElementById("view-controls");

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

refresh();
