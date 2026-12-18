// main.js — input, turn flow and the Keeper's staged performance.
// The rules live in engine.js; this file only asks it questions and
// animates the answers. Screenshot staging: ?screen=title|battle|win|lose
// poses a fixed mid-duel tableau (normal play never uses it).

import { newDuel, playCard, endTurn, chooseAiCard } from "./engine.js";
import { cardById } from "./cards.js";
import { renderAll, floater, hurtPortrait } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const staged = params.get("screen");

let difficulty = "adept";
let state = newDuel({ difficulty, seed: 7 });
let gameId = 0;
const ui = {
  interactive: false,
  selected: 0,
  justDealt: false,
  lastYouCard: null,
  lastFoeCard: null,
  slamSlot: null,
  onCard: (uid) => humanPlay(uid),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function draw() { renderAll(state, ui); }

function fxFromEvents(events) {
  for (const ev of events) {
    if (ev.type === "damage") {
      floater(`−${ev.n}`, ev.side, "#ff8a5c");
      hurtPortrait(ev.side);
      sfx.damage(ev.n >= 7);
    } else if (ev.type === "heal" && ev.n > 0) {
      floater(`+${ev.n} ♥`, ev.side, "#8dff9a");
      sfx.heal();
    } else if (ev.type === "shield") {
      floater(`⛨ +${ev.n}`, ev.side, "#9fd8ff");
      sfx.shield();
    } else if (ev.type === "burn") {
      floater(`♨ Burn ${ev.n}`, ev.side, "#ffb08a");
    } else if (ev.type === "flow") {
      floater("FLOW +1 ⚡", ev.side, "#c9a6ff");
      sfx.flow();
    } else if (ev.type === "draw") {
      sfx.draw();
    }
  }
}

function showEnd() {
  const won = state.winner === "you";
  const title = $("end-title");
  title.textContent = won ? "★ VICTORY ★" : "DEFEAT";
  title.className = `endtitle ${won ? "win" : "lose"}`;
  $("end-sub").textContent = won
    ? "The Keeper's lantern gutters out. The embers are yours."
    : "The Keeper gathers your sparks into its lantern. Duel again?";
  $("st-rounds").textContent = state.round;
  $("st-cards").textContent = state.you.cardsPlayed;
  $("st-life").textContent = state.you.life;
  $("st-best").textContent = state.you.biggestHit;
  $("end-screen").classList.remove("hidden");
  if (won) sfx.win(); else sfx.lose();
}

async function maybeFinish() {
  if (!state.over) return false;
  ui.interactive = false;
  draw();
  await sleep(950);
  showEnd();
  return true;
}

async function humanPlay(uid) {
  if (!ui.interactive || state.turn !== "you" || state.over) return;
  const events = playCard(state, "you", uid);
  if (!events) { sfx.denied(); return; }
  const played = events[0];
  ui.lastYouCard = played.card;
  ui.slamSlot = "slot-you";
  ui.selected = Math.min(ui.selected, Math.max(0, state.you.hand.length - 1));
  sfx.play(played.card.def.suit, played.resonance);
  draw();
  fxFromEvents(events);
  ui.slamSlot = null;
  await maybeFinish();
}

async function keeperTurn(myGame) {
  ui.interactive = false;
  draw();
  await sleep(900);
  while (myGame === gameId && !state.over && state.turn === "foe") {
    const card = chooseAiCard(state, "foe");
    if (!card) break;
    const events = playCard(state, "foe", card.uid);
    if (!events) break;
    ui.lastFoeCard = events[0].card;
    ui.slamSlot = "slot-foe";
    sfx.play(card.def.suit, events[0].resonance);
    draw();
    fxFromEvents(events);
    ui.slamSlot = null;
    await sleep(980);
  }
  if (myGame !== gameId) return;
  if (await maybeFinish()) return;
  endTurn(state);
  ui.justDealt = true;
  sfx.turn();
  ui.interactive = true;
  draw();
  ui.justDealt = false;
}

async function humanEndTurn() {
  if (!ui.interactive || state.turn !== "you" || state.over) return;
  ui.interactive = false;
  endTurn(state);
  draw();
  if (await maybeFinish()) return; // burn may have ended it
  keeperTurn(gameId);
}

function startDuel() {
  gameId += 1;
  state = newDuel({ difficulty, seed: (Math.random() * 1e9) | 0 });
  ui.lastYouCard = null;
  ui.lastFoeCard = null;
  ui.selected = 0;
  ui.interactive = true;
  ui.justDealt = true;
  $("title-screen").classList.add("hidden");
  $("end-screen").classList.add("hidden");
  $("help-screen").classList.add("hidden");
  sfx.deal();
  draw();
  ui.justDealt = false;
}

// ---- wiring -------------------------------------------------------------
$("diffrow").addEventListener("click", (e) => {
  const btn = e.target.closest(".diff");
  if (!btn) return;
  difficulty = btn.dataset.diff;
  document.querySelectorAll(".diff").forEach((b) => b.classList.toggle("sel", b === btn));
});
$("btn-start").addEventListener("click", startDuel);
$("btn-again").addEventListener("click", startDuel);
$("btn-restart").addEventListener("click", startDuel);
$("endturn").addEventListener("click", humanEndTurn);
$("btn-help").addEventListener("click", () => $("help-screen").classList.remove("hidden"));
$("btn-close-help").addEventListener("click", () => $("help-screen").classList.add("hidden"));
$("btn-sound").addEventListener("click", () => {
  setMuted(!isMuted());
  $("btn-sound").textContent = isMuted() ? "♪ Sound off" : "♪ Sound on";
});

document.addEventListener("keydown", (e) => {
  const titleOpen = !$("title-screen").classList.contains("hidden");
  const helpOpen = !$("help-screen").classList.contains("hidden");
  const endOpen = !$("end-screen").classList.contains("hidden");
  if (e.key === "h" || e.key === "H") { $("help-screen").classList.toggle("hidden"); return; }
  if (helpOpen) { if (e.key === "Escape") $("help-screen").classList.add("hidden"); return; }
  if (e.key === "m" || e.key === "M") { $("btn-sound").click(); return; }
  if (titleOpen) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); startDuel(); } return; }
  if (endOpen) { if (e.key === "r" || e.key === "R" || e.key === "Enter") startDuel(); return; }
  if (e.key === "r" || e.key === "R") { startDuel(); return; }
  if (!ui.interactive || state.turn !== "you" || state.over) return;
  if (e.key >= "1" && e.key <= "7") {
    const card = state.you.hand[Number(e.key) - 1];
    if (card) humanPlay(card.uid);
  } else if (e.key === "ArrowRight") {
    ui.selected = Math.min(state.you.hand.length - 1, ui.selected + 1); draw();
  } else if (e.key === "ArrowLeft") {
    ui.selected = Math.max(0, ui.selected - 1); draw();
  } else if (e.key === "Enter") {
    const card = state.you.hand[ui.selected];
    if (card) humanPlay(card.uid);
  } else if (e.key === " " || e.key === "e" || e.key === "E") {
    e.preventDefault();
    humanEndTurn();
  }
});

// ---- screenshot staging ---------------------------------------------------
// Poses the exact tableau the screenshots show: a duel in round 4 with
// both hands, life totals, shield, burn, Flow and Resonance all visible.
function stageTableau() {
  state = newDuel({ difficulty: "adept", seed: 20261218 });
  state.round = 4;
  state.turn = "you";
  state.playedThisTurn = 2;
  state.lastSuit = "ember";
  Object.assign(state.you, { life: 22, shield: 5, energy: 3, maxEnergy: 5, focus: 0, cardsPlayed: 11, biggestHit: 9 });
  Object.assign(state.foe, { life: 19, shield: 4, energy: 0, maxEnergy: 4, burn: 2, cardsPlayed: 10 });
  const mk = (id, uid) => ({ uid, def: cardById(id) });
  state.you.hand = [mk("lance", 901), mk("pyre", 902), mk("undertow", 903), mk("bloom", 904), mk("static", 905)];
  state.foe.hand = [mk("mist", 911), mk("arc", 912), mk("sprout", 913), mk("brand", 914), mk("gust", 915)];
  ui.lastYouCard = mk("brand", 920);
  ui.lastFoeCard = mk("bastion", 921);
  state.log = [
    { side: "foe", text: "The Keeper plays Tide Bastion." },
    { side: "sys", text: "Burn sears The Keeper for 2." },
    { side: "you", text: "You play Cinder Jab." },
    { side: "you", text: "You play Kindled Brand — Resonance!" },
    { side: "sys", text: "Flow is one card away…" },
  ];
  ui.interactive = true;
  ui.selected = 0;
}

if (staged === "battle" || staged === "win" || staged === "lose") {
  stageTableau();
  $("title-screen").classList.add("hidden");
  if (staged === "win") {
    state.over = true; state.winner = "you"; state.foe.life = 0; state.foe.shield = 0;
    state.you.life = 14; state.round = 7; state.you.cardsPlayed = 19;
    ui.interactive = false;
    draw();
    showEnd();
  } else if (staged === "lose") {
    state.over = true; state.winner = "foe"; state.you.life = 0; state.you.shield = 0;
    state.foe.life = 9; state.round = 8; state.you.cardsPlayed = 21;
    ui.interactive = false;
    draw();
    showEnd();
  } else {
    draw();
  }
} else {
  stageTableau();           // a lively table behind the title screen
  ui.interactive = false;
  draw();
}
