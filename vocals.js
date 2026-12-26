// Vocal tags used by the vocal filter chips at the top of the page.
// One code per voice heard on the album, guests included:
//   mc = male clean, mh = male harsh (growls, screams, rasps), fc = female clean, fh = female harsh.
// Per artist, or per album where the vocals change from one record to the next.
// Tagged by hand: from reviews and credits (Metal Archives, Discogs, webzines) for the lesser-known bands,
// from general knowledge for the rest. Least sure: Little Dead Bertha "Two Sides", Decoryah "Fall-Dark Waters",
// Blackthorn (female harsh parts?), Tribunal (harsh vocals may be shared by both singers).
const ARTIST_VOCALS = {
  "7th Moon": "fc fh",
  "A Pale Horse Named Death": "mc",
  "Ad Infinitum": "fc fh",
  "After Forever": { "Decipher": "fc mh mc", "After Forever": "fc mh" },
  "Alunah": "fc",
  "Amorphis": "mh mc",
  "Amberian Dawn": "fc",
  "Anagram to Anna": "fc",
  "Anathema": { "Eternity": "mc fc", "Alternative 4": "mc", "Judgement": "mc fc" },
  "Angellore": "fc mc mh",
  "Angizia": "mc mh fc",
  "AnsoticcA": "fc",
  "As Divine Grace": "fc",
  "Atrox": "fc mh",
  "Autumn Tears": "fc mc",
  "Ava Inferi": { "The Silhouette": "fc", "Onyx": "fc" },
  "Avatarium": "fc",
  "Avrigus": "mc fc",
  "Blackthorn": "fc mh",
  "Blackbriar": "fc",
  "Blood Ceremony": "fc",
  "Candlemass": "mc",
  "Chalice": "fc mh",
  "Chthonic": "mh mc",
  "Cocteau Twins": "fc",
  "Colosseum": "mh",
  "Dark Lunacy": {
    "Silent Storm": "mh", "Devoid": "mh fc", "Forget Me Not": "mh fc", "The Diarist": "mh fc",
    "The Rain After the Snow": "mh fc",
  },
  "Darkher": "fc",
  "Darkwell": { "Suspiria": "fc", "Moloch": "fc mh" },
  "Darling Violetta": "fc mh",
  "Dawn of Solace": "mc mh",
  "Dead Can Dance": "fc mc",
  "Decoryah": "mc mh fc",
  "Delain": "fc mh",
  "Depressed Mode": "mh fc",
  "Devil Doll": "mc",
  "Diablo Swing Orchestra": "fc mc",
  "Dool": "fc",
  "Draconian": {
    "Arcane Rain Fell": "mh fc", "Turning Season Within": "mh fc", "Sovran": "mh fc mc",
    "Under a Godless Veil": "mh fc",
  },
  "Embrace": "fc",
  "Elbereth": "fc mh",
  "Elegeion": "fc mh",
  "Elnordia": "fc mh mc",
  "Enshine": "mh",
  "Epica": "fc mh",
  "Estatic Fear": { "Somnium Obmutum": "mh fc", "A Sombre Dance": "mh mc fc" },
  "Evanescence": { "Evanescence (EP)": "fc", "Fallen": "fc mc", "The Open Door": "fc", "Lost Whispers": "fc" },
  "Flowing Tears": "fc",
  "Flowing Tears & Withered Flowers": "fc mc",
  "Forest of Shadows": "mc mh",
  "Forest Stream": "mh mc",
  "Funeral": "fc mh",
  "Galadriel": "fc mh",
  "Haggard": "mh mc fc",
  "Hamferð": "mh mc",
  "Hanging Garden": "mc mh fc",
  "How Like a Winter": "fc mc mh",
  "Hyubris": "fc",
  "Katatonia": {
    "Brave Murder Day": "mh mc", "Discouraged Ones": "mc", "Viva Emptiness": "mc", "The Great Cold Distance": "mc", "Sanctitude": "mc",
  },
  "Krypteria": "fc",
  "Lacuna Coil": {
    "Lacuna Coil (EP)": "fc mc", "In a Reverie": "fc mc", "Unleashed Memories": "fc mc", "Comalies": "fc mc",
    "Karmacode": "fc mc", "Delirium": "fc mc mh",
  },
  "Leaves' Eyes": "fc mh",
  "Left Hand Solution": "fc",
  "Lethian Dreams": "fc mc mh",
  "Light Field Reverie": "fc mh",
  "Little Dead Bertha": "mh fc",
  "Love Spirals Downwards": "fc",
  "Lycia": "mc fc",
  "Lori Lewis": "fc",
  "Madder Mortem": { "Mercury": "fc", "Desiderata": "fc fh" },
  "Midnattsol": "fc",
  "Molllust": "fc mc",
  "Moonspell": "mh mc fc",
  "Mount Salem": "fc",
  "My Dying Bride": {
    "Turn Loose the Swans": "mc mh", "The Angel and the Dark River": "mc", "Like Gods of the Sun": "mc",
    "The Light at the End of the World": "mc mh", "Songs of Darkness, Words of Light": "mc mh", "Feel the Misery": "mc mh", "A Mortal Binding": "mc mh",
  },
  "Myrkur": "fc",
  "Nightsky Bequest": "fc",
  "Novembre": { "Classica": "mc mh", "Novembrine Waltz": "mc mh fc" },
  "October Tide": "mh",
  "Officium Triste": "mh mc",
  "On Thorns I Lay": "mc fc",
  "Ophelia": "fc",
  "Opia": "fc fh",
  "Paradise Lost": {
    "Icon": "mh mc fc", "Paradise Lost": "mc", "Draconian Times": "mc", "The Plague Within": "mh mc fc",
    "Obsidian": "mh mc fc", "Ascension": "mh mc fc",
  },
  "Pensées Nocturnes": "mh",
  "Rain Fell Within": "fc",
  "Remembrance": "fc mh",
  "Remina": "fc",
  "Sanguine Glacialis": "fc mh",
  "Saturnus": "mh mc",
  "Savn": "fc mc mh",
  "Shape of Despair": {
    "Shades of...": "mh fc", "Angels of Distress": "mh fc", "Illusion's Play": "mh mc fc", "Monotony Fields": "mh fc",
  },
  "Sigh": { "Infidel Art": "mh mc", "Hail Horror Hail": "mh mc", "Ghastly Funeral Theatre": "mh", "Scenario IV: Dread Dreams": "mh mc fc" },
  "Silentium": "mh mc fc",
  "Sinistro": "fc",
  "Sirenia": "fc mh",
  "Slumber": "mh fc",
  "Suldusk": { "Lunar Falls": "fc fh", "Anthesis": "fc fh mc" },
  "Swallow the Sun": { "When a Shadow Is Forced into the Light": "mh mc", "Moonflowers": "mh mc fc", "Emerald Forest and the Blackbird": "mh mc fc" },
  "Symphonian": "fc mh",
  "The 3rd and the Mortal": "fc",
  "The Agonist": "fc fh",
  "The Answer Lies in the Black Void": "fc",
  "The Doomsday Kingdom": "mc",
  "The Gathering": { "Mandylion": "fc", "Nighttime Birds": "fc", "The West Pole": "fc", "Disclosure": "fc mc" },
  "The Sins of Thy Beloved": "fc mh",
  "Theatre of Tragedy": {
    "Theatre of Tragedy": "fc mh", "Velvet Darkness They Fear": "fc mh", "Aégis": "fc mc",
  },
  "Therion": "fc mc",
  "Thorns of the Carrion": "mh fc",
  "Tiamat": "mh mc fc",
  "Todesbonden": "fc",
  "Trees of Eternity": "fc mc",
  "Tribunal": "fc mh",
  "Tristania": "fc mc mh",
  "Unshine": "fc",
  "Valentine Wolfe": "fc mc",
  "Ved Buens Ende": "mc mh",
  "Veil of Secrets": "fc mh",
  "Via Mistica": "fc mh",
  "Wine From Tears": "mh mc fc",
  "Witch Mountain": "fc",
  "Within Temptation": {
    "Enter": "fc mh", "Mother Earth": "fc", "The Silent Force": "fc", "The Heart of Everything": "fc",
  },
  "Yearning": "mc mh",
};

const VOCALS = ["male", "female", "clean", "harsh"];

// The album's voices as [gender, style] pairs; an album with no tags yet has none.
function voicesOf(album) {
  const entry = ARTIST_VOCALS[album.artist];
  const codes = (typeof entry === "object" ? entry[album.title] : entry) || "";
  return codes.split(" ").filter(Boolean)
    .map(([gender, style]) => [gender === "m" ? "male" : "female", style === "c" ? "clean" : "harsh"]);
}

// Selections narrow the list, and gender and style are read together: "female" + "harsh" is a woman's harsh
// vocals; "male" + "female" needs both; all four find the albums with both genders and both styles.
function matchesVocals(album, selected) {
  if (selected.size === 0) return true;
  const genders = ["male", "female"].filter((v) => selected.has(v));
  const styles = ["clean", "harsh"].filter((v) => selected.has(v));
  const voices = voicesOf(album).filter(([gender, style]) =>
    (!genders.length || genders.includes(gender)) && (!styles.length || styles.includes(style)));
  return [...selected].every((v) => voices.some((voice) => voice.includes(v)));
}
