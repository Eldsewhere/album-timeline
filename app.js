// The timeline spans from the earliest to the latest album year (never narrower than 1990-2025).
const START_YEAR = Math.min(1990, ...ALBUMS.map((a) => a.year));
const END_YEAR = Math.max(2025, ...ALBUMS.map((a) => a.year));
document.getElementById("subtitle").textContent = `${START_YEAR}–${END_YEAR}`;

// The genres in the order of the filter chips: the ones with the most albums first, and last the ones that are
// no album's main genre (the first tag, which sets the card color).
const genreCount = (genre) => ALBUMS.filter((album) => genresOf(album).includes(genre)).length;
const isMain = (genre) => ALBUMS.some((album) => genresOf(album)[0] === genre);
let genreOrderCache;
function genreOrder() {
  genreOrderCache ??= GENRES.filter((genre) => genreCount(genre) > 0)
    .sort((a, b) => isMain(b) - isMain(a) || genreCount(b) - genreCount(a));
  return genreOrderCache;
}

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

    decade.classList.toggle("no-albums", decadeCount === 0);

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

// The dot of a year grows with its number of albums: its area, roughly, so a few busy years don't dwarf the rest.
// The scale is that of the fullest year of all, so a year keeps its size whatever the filters leave elsewhere.
const DOT_MIN = 18;
const DOT_MAX = 36; // style.css keeps this much room for the dot
const MOST_IN_A_YEAR = Math.max(...Object.values(Object.groupBy(ALBUMS, (a) => a.year)).map((list) => list.length));
const dotSize = (count) => Math.round(DOT_MIN + (DOT_MAX - DOT_MIN) * (Math.sqrt(count) - 1) / Math.max(1, Math.sqrt(MOST_IN_A_YEAR) - 1));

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

  // Within a year the albums go by main genre, in the order of the genre chips, then by artist and title.
  const order = genreOrder();
  const yearAlbums = albums.filter((album) => album.year === year).sort((a, b) =>
    order.indexOf(genresOf(a)[0]) - order.indexOf(genresOf(b)[0]) || a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
  yearAlbums.forEach((album) => albumSlot.appendChild(createAlbumCard(album)));

  if (yearAlbums.length > 0) {
    column.classList.add("has-albums");
    label.tabIndex = 0;
    label.setAttribute("role", "button");
    label.title = `Show only ${year}`;
    tick.textContent = yearAlbums.length;
    tick.title = `${yearAlbums.length} ${yearAlbums.length === 1 ? "album" : "albums"}`;
    tick.style.setProperty("--dot", `${dotSize(yearAlbums.length)}px`);
  }

  column.append(label, tick, albumSlot);
  return column;
}

const cardAlbums = new WeakMap(); // each card's album

function createAlbumCard(album) {
  const card = document.createElement("figure");
  card.className = "album";
  card.title = `${album.artist} – ${album.title} (${album.year})`; // full text on hover

  // The card takes the color of the first genre listed for the artist.
  const primary = genresOf(album)[0];
  if (primary) card.classList.add(`genre-${primary}`);

  card.appendChild(createCover(album));

  // A folded corner in the color of the second genre, when the artist has one.
  const secondary = genresOf(album)[1];
  if (secondary) {
    const fold = document.createElement("span");
    fold.className = `genre-fold genre-${secondary}`;
    fold.title = secondary;
    card.appendChild(fold);
  }

  const caption = document.createElement("figcaption");
  caption.innerHTML = `<span class="album-title"></span><span class="album-artist"></span>`;
  caption.querySelector(".album-title").textContent = album.title;
  caption.querySelector(".album-artist").textContent = album.artist;

  card.appendChild(caption);

  // A click (or Enter / Space) opens the album's popover; a click on the open album closes it.
  cardAlbums.set(card, album);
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
    name: "Discogs",
    url: (q) => `https://www.discogs.com/search/?q=${q}&type=release`,
    icon: '<circle cx="12" cy="12" r="11" fill="#333"/><circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="1.3"/><circle cx="12" cy="12" r="2.2" fill="#fff"/>',
  },
  {
    name: "Metal Archives",
    url: (q, album) => `https://www.metal-archives.com/search?searchString=${encodeURIComponent(album.title.replace(/ \(EP\)$/, ''))}&type=album_title`,
    icon: '<circle cx="12" cy="12" r="11" fill="#1a1a1a" stroke="#888" stroke-width="1"/><path d="M12 5l1.4 5.1L18.5 12l-5.1 1.9L12 19l-1.4-5.1L5.5 12l5.1-1.9z" fill="#ddd"/>',
  },
  {
    name: "Metal Storm",
    url: (q, album) => `https://metalstorm.net/bands/albums.php?a_where=a.albumname&a_what=${encodeURIComponent(album.title.replace(/ \(EP\)$/, ''))}`,
    icon: '<circle cx="12" cy="12" r="11" fill="#8a1c1c"/><path d="M13.5 4.5L7.5 13h3.6l-1 6.5L16.5 11h-3.7z" fill="#fff"/>',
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

function openAlbum(album, card) {
  popoverTrail = [album];
  setPopoverCard(card);
  fillPopover(album);
  if (!popoverEl.matches(":popover-open")) popoverEl.showPopover();
  placePopover();
}

function setPopoverCard(card) {
  popoverCard?.classList.remove("current");
  popoverCard = card;
  popoverCard?.classList.add("current");
}

// The albums before and after the one on show, in the timeline's order and among those the filters leave.
function neighbours() {
  const cards = [...timelineEl.querySelectorAll(".album")];
  const shown = cards.findIndex((card) => cardAlbums.get(card) === popoverTrail.at(-1));
  const at = shown >= 0 ? shown : cards.indexOf(popoverCard); // an artist's album can be filtered out
  return { prev: cards[at - 1], next: cards[at + 1] };
}

const stepBtns = { prev: popoverEl.querySelector(".popover-step.prev"), next: popoverEl.querySelector(".popover-step.next") };

function step(way) {
  const card = neighbours()[way];
  if (!card) return;
  const from = popoverCard.getBoundingClientRect();
  popoverTrail = [cardAlbums.get(card)];
  setPopoverCard(card);
  fillPopover(popoverTrail[0]);
  followCard(from);
  if (stepBtns[way].disabled && popoverEl.contains(document.activeElement)) stepBtns[way === "next" ? "prev" : "next"].focus();
}

for (const way of ["prev", "next"]) stepBtns[way].addEventListener("click", () => step(way));
document.addEventListener("keydown", (e) => {
  const way = { ArrowLeft: "prev", ArrowRight: "next" }[e.key];
  if (!way || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || !popoverEl.matches(":popover-open")) return;
  e.preventDefault();
  step(way);
});

// After a step the popover stays where it is, so its buttons stay under the pointer; the timeline moves only
// when the new card is out of view or under the popover, bringing it to where the last one was.
const scrollerEl = document.querySelector(".timeline-scroll");
let placedAt = null; // the scroll position set here, not by the user

function followCard(from) {
  const box = scrollerEl.getBoundingClientRect();
  const pop = popoverEl.getBoundingClientRect();
  const isPanel = pop.width >= innerWidth - 1;
  const top = box.top + (document.body.classList.contains("vertical") ? 36 : 4); // below the decade header
  const inSight = () => {
    const r = popoverCard.getBoundingClientRect();
    const under = r.right > pop.left && r.left < pop.right && r.bottom > pop.top && r.top < pop.bottom;
    return !under && r.left >= box.left && r.right <= box.right && r.top >= top && r.bottom <= box.bottom;
  };
  if (!inSight()) {
    const r = popoverCard.getBoundingClientRect();
    const within = (value, min, max) => Math.max(min, Math.min(value, max));
    const x = isPanel ? (box.left + box.right - r.width) / 2 : within(from.left, box.left, box.right - r.width);
    const y = isPanel ? Math.max(top, (top + pop.top - r.height) / 2) : within(from.top, top, box.bottom - r.height);
    scrollerEl.scrollLeft += r.left - x;
    scrollerEl.scrollTop += r.top - y;
    placedAt = [scrollerEl.scrollLeft, scrollerEl.scrollTop];
  }
  if (isPanel) return;
  if (!inSight()) return placePopover(); // at the ends of the timeline
  const fits = Math.max(10, Math.min(pop.top, innerHeight - popoverEl.offsetHeight - 10));
  popoverEl.style.setProperty("--top", `${fits}px`);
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

// Bands that changed their name, so that their albums still link to each other: earlier name -> later name.
const RENAMED = { "Flowing Tears & Withered Flowers": "Flowing Tears" };
const bandOf = (album) => RENAMED[album.artist] ?? album.artist;

const thumbTitle = (album) => `${album.title} (${album.year})`;

function fillPopover(album) {
  popoverEl.querySelector(".popover-cover").replaceChildren(createCover(album));
  popoverEl.querySelector(".popover-title").textContent = album.title;
  popoverEl.querySelector(".popover-artist").textContent = album.artist;
  popoverEl.querySelector(".popover-date").textContent = album.year;
  const { singers, guests } = vocalistsOf(album);
  const vocalists = popoverEl.querySelector(".popover-vocalists");
  vocalists.hidden = singers.length === 0;
  vocalists.textContent = `Vocals: ${singers.join(", ")}`
    + (guests.length ? ` · ${guests.length > 1 ? "Guests" : "Guest"}: ${guests.join(", ")}` : "");
  popoverEl.querySelector(".popover-genres").replaceChildren(...genresOf(album).map((genre) => {
    const tag = document.createElement("li");
    tag.className = `genre-${genre}`;
    tag.textContent = genre;
    return tag;
  }));

  const query = encodeURIComponent(`${album.artist} ${album.title}`);
  popoverEl.querySelector(".popover-links").replaceChildren(...SERVICES.map((service) => {
    const link = document.createElement("a");
    link.href = service.url(query, album);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${service.icon}</svg><span>${service.name}</span>`;
    return link;
  }));

  const others = ALBUMS.filter((other) => bandOf(other) === bandOf(album) && other !== album)
    .sort((a, b) => a.year - b.year);
  popoverEl.querySelector(".popover-more").hidden = others.length === 0;
  popoverEl.querySelector(".popover-more-label").textContent = `More by ${bandOf(album)}`;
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
  for (const [way, card] of Object.entries(neighbours())) {
    const btn = stepBtns[way];
    btn.disabled = !card;
    btn.title = card ? `${way === "next" ? "Next" : "Previous"}: ${cardAlbums.get(card).title}` : "";
    btn.setAttribute("aria-label", btn.title || (way === "next" ? "No next album" : "No previous album"));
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

popoverEl.addEventListener("toggle", (e) => { if (e.newState === "closed") setPopoverCard(null); });
// It would be left behind when its card moves.
scrollerEl.addEventListener("scroll", () => {
  if (placedAt && placedAt[0] === scrollerEl.scrollLeft && placedAt[1] === scrollerEl.scrollTop) return;
  placedAt = null;
  closeAlbum();
}, { passive: true });
addEventListener("resize", closeAlbum);

const timelineEl = document.getElementById("timeline");
const filtersEl = document.getElementById("genre-filters");
const vocalFiltersEl = document.getElementById("vocal-filters");
const activeGenres = new Set();
let onlyGenre = false; // the one selected genre, and only the albums that have no other
const activeVocals = new Set();
const searchEl = document.getElementById("search");
let searchWords = []; // what is typed, lowercased and without accents, split into words

const LETTERS = { "ð": "d", "þ": "th", "ø": "o", "æ": "ae", "œ": "oe", "ł": "l", "ß": "ss" }; // letters with no accent to strip
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[ðþøæœłß]/g, (c) => LETTERS[c]);
function matchesSearch(album) {
  if (searchWords.length === 0) return true;
  const text = plain(`${album.artist} ${album.title} ${album.year}`);
  return searchWords.every((word) => text.includes(word));
}

function visibleAlbums() {
  return ALBUMS.filter((album) =>
    matchesSearch(album) && (onlyGenre ? genresOf(album).length === 1 && activeGenres.has(genresOf(album)[0]) : activeGenres.size === 0 || genresOf(album).some((g) => activeGenres.has(g))) && matchesVocals(album, activeVocals));
}

function refresh() {
  renderTimeline(timelineEl, visibleAlbums());
  // With a filter or a search on, the years and decades that have no album left are hidden.
  document.body.classList.toggle("narrowed", activeGenres.size + activeVocals.size + searchWords.length > 0);

  filtersEl.querySelectorAll(".chip").forEach((chip) => {
    const genre = chip.dataset.genre;
    setChip(chip, genre === "all" ? activeGenres.size + activeVocals.size + searchWords.length === 0 : activeGenres.has(genre));
  });
  vocalFiltersEl.querySelectorAll(".chip").forEach((chip) => setChip(chip, activeVocals.has(chip.dataset.vocal)));
  filtersEl.querySelectorAll(".only-btn").forEach((btn) => {
    const on = onlyGenre && activeGenres.has(btn.parentNode.dataset.genre);
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on);
  });
  fitGenres();
  showFirstMatch();
}

// The genre chips keep to two rows; the button at its end shows the others ("+3") and folds them again.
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
    return new Set(shown.map((el) => el.offsetTop)).size <= 2; // fits in two rows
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
  const count = document.createElement("span"); // how many albums have this voice
  count.className = "chip-count";
  count.textContent = ALBUMS.filter((album) => matchesVocals(album, new Set([vocal]))).length;
  chip.appendChild(count);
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
  // A genre that is no album's main one (the first tag, which sets the card color) is shown fainter.
  if (genre !== "all" && !isMain(genre)) chip.classList.add("never-main");
  chip.textContent = label;
  const count = document.createElement("span"); // how many albums have this genre
  count.className = "chip-count";
  count.textContent = genre === "all" ? ALBUMS.length : ALBUMS.filter((album) => genresOf(album).includes(genre)).length;
  chip.appendChild(count);
  if (genre !== "all") {
    // Shown on the selected genre: only the albums that have this genre and no other.
    const only = document.createElement("span");
    only.className = "only-btn";
    only.setAttribute("role", "button");
    only.tabIndex = 0;
    const onlyCount = ALBUMS.filter((album) => genresOf(album).length === 1 && genresOf(album)[0] === genre).length;
    only.textContent = `Only ${onlyCount}`;
    const pick = (e) => {
      e.stopPropagation();
      onlyGenre = !(onlyGenre && activeGenres.has(genre));
      activeGenres.clear();
      activeGenres.add(genre);
      refresh();
    };
    only.addEventListener("click", pick);
    only.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); }
    });
    chip.appendChild(only);
  }
  chip.addEventListener("click", () => {
    onlyGenre = false;
    if (genre === "all") {
      activeGenres.clear();
      activeVocals.clear();
      searchEl.value = "";
      searchWords = [];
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
// Only genres that at least one album has get a chip: the ones with the most albums first,
// and last the ones that are no album's main genre (the first tag).
genreOrder()
  .forEach((genre) => filtersEl.appendChild(createChip(genre, genre)));

filtersEl.appendChild(moreGenres);

function search(text) {
  searchEl.value = text;
  searchWords = plain(text).split(/\s+/).filter(Boolean);
  refresh();
}
searchEl.addEventListener("input", () => search(searchEl.value));

// A year on the timeline: click it to show only that year, click it again to bring the others back.
function pickYear(event) {
  const label = event.target.closest(".year.has-albums .year-label");
  if (!label) return;
  const year = label.parentNode.dataset.year;
  search(searchEl.value.trim() === year ? "" : year);
}
timelineEl.addEventListener("click", pickYear);
timelineEl.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  pickYear(e);
});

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

// Phones: the grip under the filters resizes them by dragging; a tap on it folds them away or brings them back,
// and so does dragging it up almost to the top.
{
  const grip = document.getElementById("filters-grip"), box = document.querySelector(".filters");
  const setMin = (min) => {
    document.body.classList.toggle("filters-min", min);
    grip.setAttribute("aria-expanded", String(!min));
  };
  let drag = null, frame = 0;
  grip.addEventListener("pointerdown", (e) => {
    drag = { y: e.clientY, h: box.getBoundingClientRect().height, moved: false };
    grip.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  grip.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (Math.abs(e.clientY - drag.y) > 5) drag.moved = true;
    if (!drag.moved) return;
    if (document.body.classList.contains("filters-min")) { setMin(false); drag.h = 0; }
    const h = Math.min(box.scrollHeight, Math.max(0, drag.h + e.clientY - drag.y));
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; box.style.setProperty("--filters-h", h + "px"); });
    drag.last = h;
  });
  const end = () => {
    if (!drag) return;
    const tap = !drag.moved, last = drag.last;
    drag = null;
    if (tap) setMin(!document.body.classList.contains("filters-min"));
    // dragged almost to the top: fold them away
    else if (last < 40) { box.style.removeProperty("--filters-h"); setMin(true); }
  };
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
  grip.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setMin(!document.body.classList.contains("filters-min")); }
  });
}
