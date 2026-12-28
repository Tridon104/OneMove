export type Rank = {
  id: string;
  title: string;
  minXp: number;
};

export const RANKS: Rank[] = [
  { id: "pawn", title: "Pawn", minXp: 0 },
  { id: "knight", title: "Knight", minXp: 120 },
  { id: "bishop", title: "Bishop", minXp: 320 },
  { id: "rook", title: "Rook", minXp: 640 },
  { id: "queen", title: "Queen", minXp: 1100 },
  { id: "king", title: "King", minXp: 1700 },
  { id: "master", title: "Club Master", minXp: 2500 },
  { id: "arena-master", title: "Arena Master", minXp: 3500 },
  { id: "elite-master", title: "Elite Master", minXp: 4800 },
  { id: "crown-master", title: "Crown Master", minXp: 6400 },
  { id: "grandmaster", title: "Grandmaster", minXp: 8300 },
  { id: "ruby-guard", title: "Ruby Guard", minXp: 10500 },
  { id: "sapphire-guard", title: "Sapphire Guard", minXp: 13000 },
  { id: "emerald-guard", title: "Emerald Guard", minXp: 16000 },
  { id: "diamond-guard", title: "Diamond Guard", minXp: 19500 },
  { id: "royal-champion", title: "Royal Champion", minXp: 23500 },
  { id: "star-champion", title: "Star Champion", minXp: 28000 },
  { id: "solar-champion", title: "Solar Champion", minXp: 33000 },
  { id: "celestial", title: "Celestial", minXp: 39000 },
  { id: "titan", title: "Titan", minXp: 46000 },
  { id: "mythic", title: "Mythic", minXp: 54000 },
  { id: "legend", title: "Legend", minXp: 63000 },
  { id: "immortal", title: "Immortal", minXp: 75000 },
  { id: "onemove-icon", title: "ChessFive Icon", minXp: 90000 },
];

export type Badge = {
  id: string;
  name: string;
  detail: string;
};

export const BADGES: Badge[] = [
  { id: "cup-eight", name: "Perfect Eight", detail: "Solve all 8 boards in one Pico Cup round." },
  { id: "cup-week", name: "Triple Crown", detail: "Solve at least 4 Cup puzzles on 3 different days in a week." },
  { id: "trio", name: "All-rounder", detail: "Solve a puzzle of each type." },
  { id: "clean-10", name: "Sharp Eye", detail: "Solve 10 puzzles without hints or mistakes." },
  { id: "solves-50", name: "Tactician", detail: "Solve 50 puzzles." },
  { id: "first-solve", name: "First Spark", detail: "Solve your first position." },
  { id: "daily-debut", name: "Morning Board", detail: "Finish your first Daily Five." },
  { id: "perfect-daily", name: "Clean Sweep", detail: "Clear a Daily Five on first tries." },
  { id: "streak-3", name: "Three-Day Flame", detail: "Keep a 3-day streak." },
  { id: "streak-7", name: "Week of Sight", detail: "Keep a 7-day streak." },
  { id: "combo-5", name: "Hot Hands", detail: "Reach a 5-solve combo in Rush." },
  { id: "combo-10", name: "Unbroken", detail: "Reach a 10-solve combo in Rush." },
  { id: "rush-10", name: "Ten Deep", detail: "Solve 10 positions in one Rush." },
  { id: "rush-20", name: "Deep Run", detail: "Solve 20 positions in one Rush." },
  { id: "mate-10", name: "Mate Artist", detail: "Deliver 10 checkmates." },
  { id: "fork-8", name: "Fork Finder", detail: "Land 8 knight forks." },
  { id: "hanging-15", name: "Loose Piece Hawk", detail: "Win 15 hanging pieces." },
  { id: "collector", name: "Cabinet Keeper", detail: "Unlock 4 board themes." },
  { id: "chest-5", name: "Lucky Lid", detail: "Open 5 daily chests." },
];

export type ThemeId = "tidal" | "astral" | "royal" | "rose" | "pine" | "iris" | "honey" | "polar" | (typeof chestBoards)[number]["id"];

export type BoardTheme = {
  id: ThemeId;
  name: string;
  light: string;
  dark: string;
  rim: string;
};

const chestBoards = [
  { id: "walnut", name: "Ivory Club", light: "#fff2d6", dark: "#549694", rim: "#24485a" },
  { id: "midnight", name: "Midnight Hall", light: "#e7eef8", dark: "#3d5f86", rim: "#1a2c42" },
  { id: "tournament", name: "Tournament Green", light: "#f3f0d2", dark: "#5f9a45", rim: "#2f5424" },
  { id: "marble", name: "Marble Court", light: "#f7f4ee", dark: "#6d7f93", rim: "#314050" },
  { id: "ember", name: "Ember Table", light: "#ffe8c8", dark: "#d4653c", rim: "#7a2e16" },
  { id: "aurora", name: "Aurora Glass", light: "#e5fbf7", dark: "#2f9a90", rim: "#164843" },
  { id: "reef", name: "Coral Reef", light: "#fff1da", dark: "#dd655e", rim: "#8f313d" },
  { id: "denim", name: "Blue Denim", light: "#eaf5ff", dark: "#5573a8", rim: "#203455" },
  { id: "lavender", name: "Lavender Fields", light: "#fff1fc", dark: "#9272cf", rim: "#573678" },
  { id: "matcha", name: "Matcha Tea", light: "#f5f8dc", dark: "#86a244", rim: "#455b26" },
  { id: "papaya", name: "Papaya Punch", light: "#fff0cc", dark: "#e17d38", rim: "#97401a" },
  { id: "glacier", name: "Blue Glacier", light: "#ebfcff", dark: "#398abd", rim: "#134870" },
  { id: "cotton", name: "Cotton Candy", light: "#fce5ff", dark: "#cc6da7", rim: "#743274" },
  { id: "cedar", name: "Red Cedar", light: "#fce5c7", dark: "#a85638", rim: "#502717" },
  { id: "cobalt", name: "Cobalt Sky", light: "#f1f3ff", dark: "#435ce1", rim: "#212877" },
  { id: "sage", name: "Wild Sage", light: "#fbf7dd", dark: "#77977f", rim: "#31473b" },
  { id: "lemon", name: "Lemon Grove", light: "#fffbd0", dark: "#a47d12", rim: "#6c4a0d" },
  { id: "plum", name: "Plum Velvet", light: "#ffe9f6", dark: "#8c457d", rim: "#472348" },
  { id: "caribbean", name: "Caribbean Sea", light: "#d8ffff", dark: "#118ca8", rim: "#0b455c" },
  { id: "almond", name: "Toasted Almond", light: "#fff2dc", dark: "#ac8059", rim: "#63452c" },
  { id: "ruby", name: "Ruby Wine", light: "#ffe8e5", dark: "#ac334a", rim: "#62172b" },
  { id: "neon", name: "Neon Nights", light: "#b9ffde", dark: "#424493", rim: "#1d204e" },
  { id: "jade", name: "Jade Temple", light: "#e2ffed", dark: "#228654", rim: "#105031" },
  { id: "storm", name: "Storm Clouds", light: "#ebecff", dark: "#565e77", rim: "#252944" },
  { id: "hibiscus", name: "Hibiscus Bloom", light: "#fff0e2", dark: "#cf417e", rim: "#802353" },
  { id: "parchment", name: "Old Parchment", light: "#f5dfb2", dark: "#886440", rim: "#473621" },
  { id: "lilac", name: "Lilac Mist", light: "#f2eaff", dark: "#7d83c7", rim: "#37356f" },
  { id: "oasis", name: "Desert Oasis", light: "#ffe5b8", dark: "#207778", rim: "#103f4b" },
  { id: "mintchip", name: "Mint Chocolate", light: "#ccffe4", dark: "#744d42", rim: "#392921" },
  { id: "peach", name: "Peach Blossom", light: "#ffe0d7", dark: "#995865", rim: "#592c3d" },
  { id: "volcanic", name: "Volcanic Rock", light: "#ffcd99", dark: "#633438", rim: "#371d27" },
  { id: "indigo", name: "Deep Indigo", light: "#e4e6ff", dark: "#4b3b97", rim: "#251850" },
  { id: "olives", name: "Olive Branch", light: "#fff4cc", dark: "#787a35", rim: "#44481c" },
  { id: "arctic", name: "Arctic Ice", light: "#e5fbff", dark: "#5b91a2", rim: "#24404a" },
  { id: "orchid", name: "Wild Orchid", light: "#ffebff", dark: "#a456c9", rim: "#5d2f70" },
  { id: "sunflower", name: "Sunflower Field", light: "#ffec91", dark: "#786331", rim: "#493814" },
  { id: "bamboo", name: "Bamboo Forest", light: "#eaffbf", dark: "#3d8941", rim: "#1b4e23" },
  { id: "espresso", name: "Espresso Bar", light: "#f9ddc9", dark: "#61403c", rim: "#2c1e19" },
  { id: "twilight", name: "Twilight Sky", light: "#ffcfe1", dark: "#5c4d91", rim: "#2d265d" },
  { id: "ink", name: "Black Ink", light: "#f8f6f1", dark: "#414750", rim: "#181d24" },
  { id: "azure", name: "Azure Coast", light: "#fff2c4", dark: "#3576c2", rim: "#194075" },
  { id: "watermelon", name: "Watermelon", light: "#ffd5dc", dark: "#357c5e", rim: "#16503e" },
] as const;

// These never appear in the random chest pool.
export const WELCOME_BOARDS:BoardTheme[]=[
  {id:"tidal",name:"Tidal Pool",light:"#fff0d4",dark:"#008497",rim:"#0b405c"},
  {id:"astral",name:"Starlight",light:"#ffdf93",dark:"#563797",rim:"#241452"}
];
export const ROYAL_TITLE="Keeper of the Crown";
export const ROYAL_BOARDS=[
  {name:"Lapis",light:"#e5efff",dark:"#3155a1",rim:"#122655"},
  {name:"Jade",light:"#fff3ba",dark:"#12735f",rim:"#0b433b"},
  {name:"Velvet",light:"#ffe2dd",dark:"#923465",rim:"#461a40"}
] as const;
export const WELCOME_TITLES=["Dawn Rider","Treasure Keeper"] as const;
export const THEMES: BoardTheme[] = [...chestBoards];

export const TITLES = [
  "Quiet Eye",
  "Board Sniper",
  "Tactic Spark",
  "Daily Regular",
  "Rush Runner",
  "Pattern Hunter",
  "Checkmate Poet",
  "Fork Captain",
  "Gambit Artist",
  "Last Rook",
  "Center Keeper",
  "Knight Rider",
  "Check Hunter",
  "Endgame Wizard",
  "Silent Bishop",
  "Pawn Storm",
  "Queen’s Guard",
  "King’s Shield",
  "Clock Chaser",
  "Open File",
  "Tactical Fox",
  "Knight Whisperer",
  "Sacrifice Artist",
  "Long Diagonal",
  "First Move",
  "Comeback King",
  "Puzzle Detective",
  "Rook on the Seventh",
  "Royal Fork",
  "Fast Thinker",
  "Passed Pawn",
  "Midnight Player",
  "Opening Explorer",
  "Back Rank Bandit",
  "Queen’s Shadow",
  "Blitz Bolt",
  "Pin Expert",
  "Stalemate Escapee",
  "Castle Builder",
  "Fianchetto Fan",
  "Counterattack Ace",
  "Eagle Eye",
  "Pico’s Sidekick",
  "Last Second Hero",
] as const;

export function rankForXp(xp: number) {
  return [...RANKS].reverse().find((rank) => xp >= rank.minXp) ?? RANKS[0];
}

export function nextRank(xp: number) {
  return RANKS.find((rank) => rank.minXp > xp) ?? null;
}

export function themeById(id: string) {
  return [...THEMES,...LEVEL_BOARDS,...WELCOME_BOARDS].find((theme) => theme.id === id) ?? THEMES[0];
}

// These are earned by level, independently of the chest pool.
export const LEVEL_BOARDS: BoardTheme[] = [
  { id:"royal", name:"Royal Blue", light:"#e7f6ff", dark:"#4672c4", rim:"#254783" },
  { id:"rose", name:"Rose Garden", light:"#fff1eb", dark:"#b75b76", rim:"#74334e" },
  { id:"pine", name:"Pine Grove", light:"#e8f7da", dark:"#337966", rim:"#1a493c" },
  { id:"iris", name:"Iris", light:"#f5ebff", dark:"#8160b4", rim:"#513482" },
  { id:"honey", name:"Honey", light:"#fff6cf", dark:"#b57832", rim:"#775020" },
  { id:"polar", name:"Polar Night", light:"#d2fcfc", dark:"#31506d", rim:"#162945" },
];
