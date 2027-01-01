import translations from "./locales.json";
export const languages = {it:"Italiano",es:"Español",fr:"Français",pt:"Português",en:"English"} as const;
export type Language = keyof typeof languages;
export const languageCodes = Object.keys(languages) as Language[];
export function asLanguage(tag?:string|null): Language {
  const code=tag?.toLowerCase().split(/[-_]/)[0];
  return code && Object.hasOwn(languages,code) ? code as Language : "en";
}

const catalog:Record<string,string[]> = translations;
const column = {es:0,fr:1,pt:2};
const fragments:Record<string,string[]> = {
  king:["rey","roi","rei"],queen:["dama","dame","dama"],rook:["torre","tour","torre"],
  bishop:["alfil","fou","bispo"],knight:["caballo","cavalier","cavalo"],pawn:["peón","pion","peão"],
  "a check":["un jaque","un échec","um xeque"],"a follow-up":["cómo continuar","une suite","uma continuação"],
  " with check":[" con jaque"," avec échec"," com xeque"],"on your next move":["en tu próxima jugada","au prochain coup","no próximo lance"],
};
function fragment(value:string|number,index:number){
  const key=String(value);
  if(Object.hasOwn(fragments,key))return fragments[key][index];
  const count=key.match(/^in (\d+) more moves$/);
  return count ? ["en "+count[1]+" jugadas","en "+count[1]+" coups","em "+count[1]+" lances"][index] : key;
}
export const labels = (language: Language) =>
  (italian: string, english: string, ...args:(number|string)[]) => {
    if(language==="it") return italian;
    const i=language==="en"?-1:column[language];
    const text=i>=0 && Object.hasOwn(catalog,english) ? catalog[english][i] : english;
    if(!args.length)return text;
    return text.replace(/\{(\d+)\}/g,(_,n)=>i<0?String(args[+n]):fragment(args[+n],i));
  };

const italianNames: Record<string, string> = {
  "Royal Blue":"Blu reale", "Rose Garden":"Roseto", "Pine Grove":"Pineta",
  Iris:"Iris", Honey:"Miele", "Polar Night":"Notte polare",
  "Arena Master": "Maestro d’arena",
  "Elite Master": "Maestro élite",
  "Crown Master": "Maestro reale",
  "Grandmaster": "Grande maestro",
  "Ruby Guard": "Guardia rubino",
  "Sapphire Guard": "Guardia zaffiro",
  "Emerald Guard": "Guardia smeraldo",
  "Diamond Guard": "Guardia diamante",
  "Royal Champion": "Campione reale",
  "Star Champion": "Campione stellare",
  "Solar Champion": "Campione solare",
  "Celestial": "Celestiale",
  "Titan": "Titano",
  "Mythic": "Mitico",
  "Legend": "Leggenda",
  "Immortal": "Immortale",
  "ChessFive Icon": "Icona ChessFive",
  Pawn: "Pedone", Knight: "Cavallo", Bishop: "Alfiere", Rook: "Torre", Queen: "Regina",
  King: "Re", "Club Master": "Maestro",
  "Quiet Eye": "Occhio attento", "Board Sniper": "Tiratore scelto",
  "Tactic Spark": "Scintilla tattica", "Daily Regular": "Sempre presente",
  "Rush Runner": "Velocista", "Pattern Hunter": "Cacciatore di schemi",
  "Checkmate Poet": "Poeta del matto", "Fork Captain": "Re del doppio",
  "Coral Reef": "Barriera corallina",
  "Blue Denim": "Jeans blu",
  "Lavender Fields": "Lavanda",
  "Matcha Tea": "Tè matcha",
  "Papaya Punch": "Papaya",
  "Blue Glacier": "Ghiacciaio",
  "Cotton Candy": "Zucchero filato",
  "Red Cedar": "Cedro rosso",
  "Cobalt Sky": "Cielo cobalto",
  "Wild Sage": "Salvia",
  "Lemon Grove": "Limoneto",
  "Plum Velvet": "Velluto prugna",
  "Caribbean Sea": "Caraibi",
  "Toasted Almond": "Mandorla",
  "Ruby Wine": "Rosso rubino",
  "Neon Nights": "Notte al neon",
  "Jade Temple": "Tempio di giada",
  "Storm Clouds": "Tempesta",
  "Hibiscus Bloom": "Ibisco",
  "Old Parchment": "Pergamena",
  "Lilac Mist": "Nebbia lilla",
  "Desert Oasis": "Oasi",
  "Mint Chocolate": "Menta e cacao",
  "Peach Blossom": "Fiori di pesco",
  "Volcanic Rock": "Lava",
  "Deep Indigo": "Indaco",
  "Olive Branch": "Ulivo",
  "Arctic Ice": "Ghiaccio artico",
  "Wild Orchid": "Orchidea",
  "Sunflower Field": "Girasoli",
  "Bamboo Forest": "Bambù",
  "Espresso Bar": "Caffè espresso",
  "Twilight Sky": "Crepuscolo",
  "Black Ink": "Inchiostro",
  "Azure Coast": "Costa azzurra",
  "Watermelon": "Anguria",
  "Gambit Artist": "Artista del gambetto",
  "Last Rook": "Ultima torre",
  "Center Keeper": "Guardiano del centro",
  "Knight Rider": "Cavaliere errante",
  "Check Hunter": "Cacciatore di scacchi",
  "Endgame Wizard": "Mago dei finali",
  "Silent Bishop": "Alfiere silenzioso",
  "Pawn Storm": "Tempesta di pedoni",
  "Queen’s Guard": "Guardia della regina",
  "King’s Shield": "Scudo del re",
  "Clock Chaser": "Sfida al tempo",
  "Open File": "Colonna aperta",
  "Tactical Fox": "Volpe tattica",
  "Knight Whisperer": "Domatore di cavalli",
  "Sacrifice Artist": "Asso dei sacrifici",
  "Long Diagonal": "Lunga diagonale",
  "First Move": "Prima mossa",
  "Comeback King": "Re delle rimonte",
  "Puzzle Detective": "Detective dei puzzle",
  "Rook on the Seventh": "Torre in settima",
  "Royal Fork": "Doppio reale",
  "Fast Thinker": "Pensiero lampo",
  "Passed Pawn": "Pedone passato",
  "Midnight Player": "Giocatore di mezzanotte",
  "Opening Explorer": "Esploratore di aperture",
  "Back Rank Bandit": "Pirata dell’ultima traversa",
  "Queen’s Shadow": "Ombra della regina",
  "Blitz Bolt": "Fulmine del blitz",
  "Pin Expert": "Asso delle inchiodature",
  "Stalemate Escapee": "Salvo per stallo",
  "Castle Builder": "Re dell’arrocco",
  "Fianchetto Fan": "Amante del fianchetto",
  "Counterattack Ace": "Asso del contrattacco",
  "Eagle Eye": "Occhio d’aquila",
  "Pico’s Sidekick": "Spalla di Pico",
  "Keeper of the Crown":"Custode della corona", "Lapis":"Lapislazzuli", "Jade":"Giada", "Velvet":"Velluto",
  "Tidal Pool":"Marea", "Starlight":"Luce stellare", "Dawn Rider":"Cavaliere dell’alba", "Treasure Keeper":"Custode del tesoro",
  "Last Second Hero": "Eroe allo scadere",
  "Ivory Club": "Laguna", "Midnight Hall": "Mezzanotte", "Tournament Green": "Prato",
  "Marble Court": "Marmo", "Ember Table": "Tramonto", "Aurora Glass": "Aurora",
};

export function localName(value: string, language: Language) {
  return labels(language)(italianNames[value] ?? value,value);
}

// Friendly labels for the five progressively harder daily stages.
export function dailyDifficulty(index: number, language: Language) {
  const it = ["Base", "Facile", "Medio", "Difficile", "Esperto"];
  const en = ["Starter", "Easy", "Medium", "Hard", "Expert"];
  return labels(language)(it[index] ?? "Puzzle", en[index] ?? "Puzzle");
}
