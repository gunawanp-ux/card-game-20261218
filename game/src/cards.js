// cards.js — the four suits and every card in Emberfall Duel.
// A card definition is plain data: cost, suit, and a list of effects the
// engine resolves. Effect kinds: damage, pierce, shield, heal, draw,
// burn, focus, sap, drain (damage that also heals), energy.

export const SUITS = {
  ember: { label: "Ember", glyph: "♨", role: "damage" },
  tide:  { label: "Tide",  glyph: "≈", role: "shield & draw" },
  grove: { label: "Grove", glyph: "❧", role: "heal & grow" },
  storm: { label: "Storm", glyph: "ϟ", role: "tricks" },
};

export const CARD_POOL = [
  // ---- Ember: direct damage -------------------------------------------
  { id: "spark",      name: "Loose Spark",    suit: "ember", cost: 0, glyph: "✦",
    effects: [{ kind: "damage", n: 2 }], text: "Deal <b>2</b> damage." },
  { id: "cinder",     name: "Cinder Jab",     suit: "ember", cost: 1, glyph: "♨",
    effects: [{ kind: "damage", n: 4 }], text: "Deal <b>4</b> damage." },
  { id: "brand",      name: "Kindled Brand",  suit: "ember", cost: 2, glyph: "♜",
    effects: [{ kind: "damage", n: 3 }, { kind: "burn", n: 2 }],
    text: "Deal <b>3</b> damage. <b>Burn 2</b>." },
  { id: "lance",      name: "Ember Lance",    suit: "ember", cost: 3, glyph: "†",
    effects: [{ kind: "pierce", n: 6 }], text: "Deal <b>6</b> damage, ignoring shield." },
  { id: "pyre",       name: "Falling Pyre",   suit: "ember", cost: 4, glyph: "✹",
    effects: [{ kind: "damage", n: 9 }], text: "Deal <b>9</b> damage." },
  { id: "heartfire",  name: "Heartfire",      suit: "ember", cost: 3, glyph: "♥",
    effects: [{ kind: "drain", n: 5 }], text: "Deal <b>5</b> damage. Heal that much." },

  // ---- Tide: shield and card draw -------------------------------------
  { id: "mist",       name: "Harbour Mist",   suit: "tide", cost: 1, glyph: "≈",
    effects: [{ kind: "shield", n: 5 }], text: "Gain <b>5</b> shield." },
  { id: "undertow",   name: "Undertow",       suit: "tide", cost: 2, glyph: "↺",
    effects: [{ kind: "shield", n: 4 }, { kind: "draw", n: 1 }],
    text: "Gain <b>4</b> shield. Draw <b>1</b>." },
  { id: "current",    name: "Quick Current",  suit: "tide", cost: 1, glyph: "≋",
    effects: [{ kind: "draw", n: 2 }], text: "Draw <b>2</b> cards." },
  { id: "bastion",    name: "Tide Bastion",   suit: "tide", cost: 3, glyph: "♖",
    effects: [{ kind: "shield", n: 11 }], text: "Gain <b>11</b> shield." },
  { id: "riptide",    name: "Riptide",        suit: "tide", cost: 3, glyph: "♆",
    effects: [{ kind: "damage", n: 4 }, { kind: "sap", n: 1 }],
    text: "Deal <b>4</b> damage. <b>Sap 1</b> energy." },

  // ---- Grove: healing and growth --------------------------------------
  { id: "sprout",     name: "First Sprout",   suit: "grove", cost: 1, glyph: "❧",
    effects: [{ kind: "heal", n: 4 }], text: "Heal <b>4</b> life." },
  { id: "bark",       name: "Barkskin",       suit: "grove", cost: 2, glyph: "♣",
    effects: [{ kind: "shield", n: 6 }, { kind: "heal", n: 2 }],
    text: "Gain <b>6</b> shield. Heal <b>2</b>." },
  { id: "bloom",      name: "Second Bloom",   suit: "grove", cost: 2, glyph: "✿",
    effects: [{ kind: "heal", n: 3 }, { kind: "draw", n: 1 }],
    text: "Heal <b>3</b> life. Draw <b>1</b>." },
  { id: "elder",      name: "Elder's Gift",   suit: "grove", cost: 4, glyph: "♧",
    effects: [{ kind: "heal", n: 9 }, { kind: "shield", n: 4 }],
    text: "Heal <b>9</b> life. Gain <b>4</b> shield." },
  { id: "thorns",     name: "Thornlash",      suit: "grove", cost: 2, glyph: "✚",
    effects: [{ kind: "damage", n: 3 }, { kind: "shield", n: 3 }],
    text: "Deal <b>3</b> damage. Gain <b>3</b> shield." },

  // ---- Storm: tricks, focus, tempo ------------------------------------
  { id: "gust",       name: "Tailwind Gust",  suit: "storm", cost: 0, glyph: "ϟ",
    effects: [{ kind: "energy", n: 1 }], text: "Gain <b>1</b> energy this turn." },
  { id: "static",     name: "Static Charge",  suit: "storm", cost: 1, glyph: "⚡",
    effects: [{ kind: "focus", n: 3 }], text: "<b>Focus +3</b>: next damage hits harder." },
  { id: "arc",        name: "Forked Arc",     suit: "storm", cost: 2, glyph: "⌁",
    effects: [{ kind: "damage", n: 5 }], text: "Deal <b>5</b> damage." },
  { id: "tempest",    name: "Tempest Rite",   suit: "storm", cost: 4, glyph: "☈",
    effects: [{ kind: "damage", n: 7 }, { kind: "draw", n: 1 }],
    text: "Deal <b>7</b> damage. Draw <b>1</b>." },
  { id: "eye",        name: "Eye of Calm",    suit: "storm", cost: 2, glyph: "◉",
    effects: [{ kind: "focus", n: 2 }, { kind: "draw", n: 1 }],
    text: "<b>Focus +2</b>. Draw <b>1</b>." },
];

const BY_ID = new Map(CARD_POOL.map((c) => [c.id, c]));
export function cardById(id) { return BY_ID.get(id); }

// Deck recipe: two copies of the commons, one of the heavy finishers,
// for a 31-card deck with a real curve from 0 to 4 energy.
const RECIPE = [
  ["spark", 2], ["cinder", 2], ["brand", 2], ["lance", 1], ["pyre", 1], ["heartfire", 1],
  ["mist", 2], ["undertow", 2], ["current", 1], ["bastion", 1], ["riptide", 1],
  ["sprout", 2], ["bark", 2], ["bloom", 1], ["elder", 1], ["thorns", 2],
  ["gust", 2], ["static", 1], ["arc", 2], ["tempest", 1], ["eye", 1],
];

let uid = 1;
export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of RECIPE) {
    for (let i = 0; i < copies; i++) deck.push({ uid: uid++, def: BY_ID.get(id) });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
