// engine.js — the rules of Emberfall Duel, with no DOM in sight.
// main.js drives it for the screen; the same functions run headless in
// Node for balance tests (AI versus AI, thousands of duels).

import { buildDeck } from "./cards.js";

export const DIFFICULTIES = {
  apprentice: { label: "Apprentice", keeperLife: 26, keeperBonus: 0, blunder: 0.30 },
  adept:      { label: "Adept",      keeperLife: 30, keeperBonus: 0, blunder: 0.12 },
  archon:     { label: "Archon",     keeperLife: 36, keeperBonus: 1, blunder: 0.0 },
};

const MAX_ENERGY = 8;
const HAND_LIMIT = 7;

// Small deterministic RNG so a duel can be replayed from its seed.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeDuelist(name, life, deck) {
  return {
    name, life, maxLife: life, shield: 0,
    energy: 0, maxEnergy: 1, sapNext: 0,
    burn: 0, focus: 0, fatigue: 0,
    deck, hand: [], discard: [],
    cardsPlayed: 0, biggestHit: 0,
  };
}

export function newDuel({ difficulty = "adept", seed = 1 } = {}) {
  const diff = DIFFICULTIES[difficulty] ?? DIFFICULTIES.adept;
  const rng = makeRng(seed);
  const state = {
    difficulty, diff, rng, seed,
    round: 0, turn: "you", over: false, winner: null,
    playedThisTurn: 0, lastSuit: null,
    you: makeDuelist("You", 30, buildDeck(rng)),
    foe: makeDuelist("The Keeper", diff.keeperLife, buildDeck(rng)),
    log: [],
  };
  drawCards(state, state.you, 5);
  drawCards(state, state.foe, 5);
  startTurn(state, "you");
  return state;
}

export function opponentOf(state, who) {
  return who === state.you ? state.foe : state.you;
}

function note(state, side, text) {
  state.log.push({ side, text });
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

export function drawCards(state, who, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (who.deck.length === 0) {
      who.fatigue += 1;
      applyDamage(state, who, who.fatigue, { pierce: true, source: "fatigue" });
      note(state, "sys", `${who.name} draws on an empty deck — fatigue ${who.fatigue}!`);
      continue;
    }
    const card = who.deck.pop();
    if (who.hand.length >= HAND_LIMIT) {
      who.discard.push(card);
      note(state, "sys", `${who.name}'s hand is full — a card burns away.`);
    } else {
      who.hand.push(card);
      drawn.push(card);
    }
    if (state.over) break;
  }
  return drawn;
}

// Damage goes through shield unless it pierces. Returns life lost.
export function applyDamage(state, target, amount, { pierce = false, source = "" } = {}) {
  if (amount <= 0 || state.over) return 0;
  let left = amount;
  if (!pierce && target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
  }
  target.life -= left;
  if (target.life <= 0) {
    target.life = 0;
    state.over = true;
    state.winner = target === state.you ? "foe" : "you";
  }
  return left;
}

export function startTurn(state, side) {
  state.turn = side;
  state.playedThisTurn = 0;
  state.lastSuit = null;
  const who = side === "you" ? state.you : state.foe;
  if (side === "you") state.round += 1;
  who.maxEnergy = Math.min(MAX_ENERGY, who.maxEnergy + 1);
  const bonus = side === "foe" ? state.diff.keeperBonus : 0;
  who.energy = Math.max(0, who.maxEnergy + bonus - who.sapNext);
  who.sapNext = 0;
  if (who.burn > 0 && !state.over) {
    const tick = who.burn;
    who.burn = Math.max(0, who.burn - 1);
    applyDamage(state, who, tick, { source: "burn" });
    note(state, "sys", `Burn sears ${who.name} for ${tick}.`);
  }
  // Shield is a held breath, not a wall: what is left of it fades as
  // your own turn begins, so turtling cannot stall the duel forever.
  who.shield = 0;
  if (state.round > 1 || side === "foe") drawCards(state, who, 1);
}

// Resonance: same suit as the previous card this turn boosts every
// number on the card by 2 (draw and energy stay honest at +0/+1).
function boosted(effect, resonance) {
  if (!resonance) return effect.n;
  if (effect.kind === "draw") return effect.n;
  if (effect.kind === "energy" || effect.kind === "sap") return effect.n + 1;
  return effect.n + 2;
}

export function canPlay(state, side, card) {
  if (state.over || state.turn !== side) return false;
  const who = side === "you" ? state.you : state.foe;
  return card.def.cost <= who.energy;
}

// Plays one card from a hand. Returns an event list the UI animates:
// { type: "damage"|"heal"|"shield"|"draw"|..., side, n, resonance }
export function playCard(state, side, uid) {
  const who = side === "you" ? state.you : state.foe;
  const foe = opponentOf(state, who);
  const idx = who.hand.findIndex((c) => c.uid === uid);
  if (idx < 0 || !canPlay(state, side, who.hand[idx])) return null;
  const [card] = who.hand.splice(idx, 1);
  const def = card.def;
  who.energy -= def.cost;
  who.discard.push(card);
  who.cardsPlayed += 1;
  state.playedThisTurn += 1;
  const resonance = state.lastSuit === def.suit;
  state.lastSuit = def.suit;
  const events = [{ type: "played", side, card, resonance }];
  note(state, side, `${who.name} ${side === "you" ? "play" : "plays"} ${def.name}${resonance ? " — Resonance!" : ""}`);

  for (const effect of def.effects) {
    if (state.over) break;
    const n = boosted(effect, resonance);
    switch (effect.kind) {
      case "damage":
      case "pierce":
      case "drain": {
        const total = n + who.focus;
        if (who.focus > 0) events.push({ type: "focus-spent", side, n: who.focus });
        who.focus = 0;
        const lost = applyDamage(state, foe, total, { pierce: effect.kind === "pierce" });
        who.biggestHit = Math.max(who.biggestHit, total);
        events.push({ type: "damage", side: side === "you" ? "foe" : "you", n: total, lifeLost: lost });
        if (effect.kind === "drain" && lost > 0 && !state.over) {
          who.life = Math.min(who.maxLife, who.life + lost);
          events.push({ type: "heal", side, n: lost });
        }
        break;
      }
      case "shield":
        who.shield += n;
        events.push({ type: "shield", side, n });
        break;
      case "heal": {
        const healed = Math.min(n, who.maxLife - who.life);
        who.life += healed;
        events.push({ type: "heal", side, n: healed });
        break;
      }
      case "draw": {
        const drawn = drawCards(state, who, n);
        events.push({ type: "draw", side, n: drawn.length });
        break;
      }
      case "burn":
        foe.burn += n;
        events.push({ type: "burn", side: side === "you" ? "foe" : "you", n });
        break;
      case "focus":
        who.focus += n;
        events.push({ type: "focus", side, n });
        break;
      case "sap":
        foe.sapNext += n;
        events.push({ type: "sap", side: side === "you" ? "foe" : "you", n });
        break;
      case "energy":
        who.energy += n;
        events.push({ type: "energy", side, n });
        break;
    }
  }

  // Flow: every third card in a turn refunds an energy.
  if (!state.over && state.playedThisTurn % 3 === 0) {
    who.energy += 1;
    events.push({ type: "flow", side, n: 1 });
    note(state, "sys", `Flow! ${who.name} gains 1 energy.`);
  }
  return events;
}

export function endTurn(state) {
  if (state.over) return;
  startTurn(state, state.turn === "you" ? "foe" : "you");
}

// ---- The Keeper's brain -------------------------------------------------
// Scores every playable card by what it does to the board right now:
// lethal first, then damage per energy, survival when hurt, and a
// taste for Resonance chains. Lower difficulties sometimes blunder.

function scoreCard(state, side, card) {
  const who = side === "you" ? state.you : state.foe;
  const foe = opponentOf(state, who);
  const resonance = state.lastSuit === card.def.suit;
  let score = resonance ? 2.2 : 0;
  const hurt = 1 - who.life / who.maxLife;
  for (const effect of card.def.effects) {
    const n = boosted(effect, resonance);
    switch (effect.kind) {
      case "damage": case "pierce": case "drain": {
        const total = n + who.focus;
        const through = effect.kind === "pierce" ? total : Math.max(0, total - foe.shield);
        score += total * 1.05;
        if (through >= foe.life) score += 100;              // lethal
        if (effect.kind === "pierce" && foe.shield >= 4) score += 2;
        if (effect.kind === "drain") score += Math.min(n, who.maxLife - who.life) * hurt;
        break;
      }
      case "shield": score += n * (0.22 + hurt * 0.55); break;
      case "heal":   score += Math.min(n, who.maxLife - who.life) * (0.25 + hurt * 1.1); break;
      case "draw":   score += n * 2.4; break;
      case "burn":   score += n * 1.5; break;
      case "focus":  score += n * 0.8; break;
      case "sap":    score += n * 2.0; break;
      case "energy": score += 1.6; break;
    }
  }
  // Prefer spending energy efficiently, but keep cheap chain-starters.
  score -= card.def.cost * 0.55;
  if (card.def.cost === 0) score += 0.8;
  return score;
}

export function chooseAiCard(state, side = "foe") {
  const who = side === "you" ? state.you : state.foe;
  const playable = who.hand.filter((c) => canPlay(state, side, c));
  if (playable.length === 0) return null;
  const scored = playable
    .map((card) => ({ card, score: scoreCard(state, side, card) }))
    .sort((a, b) => b.score - a.score);
  // Holding a heal at full life is waste; pass instead of playing junk.
  if (scored[0].score < 0.4 && state.playedThisTurn > 0) return null;
  if (state.rng() < state.diff.blunder && scored.length > 1) {
    return scored[1 + Math.floor(state.rng() * (scored.length - 1))].card;
  }
  return scored[0].card;
}
