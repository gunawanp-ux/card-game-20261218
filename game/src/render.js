// render.js — turns duel state into the table you see: card faces with
// big readable costs, life bars, energy orbs, badges and the battle log.

import { SUITS } from "./cards.js";

const $ = (id) => document.getElementById(id);

export function cardElement(card, { mini = false, keyHint = null } = {}) {
  const def = card.def ?? card;
  const el = document.createElement("div");
  el.className = `card ${def.suit}${mini ? " mini" : ""}`;
  el.dataset.uid = card.uid ?? "";
  el.innerHTML = `
    <div class="cost">${def.cost}</div>
    ${keyHint ? `<div class="key">${keyHint}</div>` : ""}
    <div class="cname">${def.name}</div>
    <div class="art"><span class="glyph">${def.glyph}</span></div>
    <div class="suitline"><span class="suitdot"></span>${SUITS[def.suit].label}</div>
    <div class="ctext">${def.text}</div>`;
  return el;
}

function badges(who) {
  const parts = [];
  if (who.shield > 0) parts.push(`<span class="badge shield">⛨ Shield ${who.shield}</span>`);
  if (who.burn > 0) parts.push(`<span class="badge burn">♨ Burn ${who.burn}</span>`);
  if (who.focus > 0) parts.push(`<span class="badge focus">◎ Focus +${who.focus}</span>`);
  if (who.sapNext > 0) parts.push(`<span class="badge burn">ϟ Sapped −${who.sapNext}</span>`);
  return parts.join("") || `<span class="badge" style="opacity:.55">no effects</span>`;
}

function energyOrbs(who) {
  const total = Math.max(who.maxEnergy, who.energy, 1);
  let html = `<span class="elabel">⚡ ${who.energy}/${who.maxEnergy}</span>`;
  for (let i = 0; i < total; i++) html += `<span class="orb${i < who.energy ? " full" : ""}"></span>`;
  return html;
}

function lifeBar(who, fillId, textId) {
  const pct = Math.max(0, (who.life / who.maxLife) * 100);
  const fill = $(fillId);
  fill.style.width = pct + "%";
  fill.classList.toggle("low", pct <= 30);
  $(textId).textContent = `♥ ${who.life} / ${who.maxLife}`;
}

export function renderAll(state, ui) {
  const { you, foe } = state;
  lifeBar(foe, "opp-life-fill", "opp-life-text");
  lifeBar(you, "you-life-fill", "you-life-text");
  $("opp-badges").innerHTML = badges(foe);
  $("you-badges").innerHTML = badges(you);
  $("opp-energy").innerHTML = energyOrbs(foe);
  $("you-energy").innerHTML = energyOrbs(you);
  $("opp-deck").textContent = `deck ${foe.deck.length}`;
  $("you-deck").textContent = `Your deck ${you.deck.length} · discard ${you.discard.length}`;
  $("opp-diff").textContent = `· ${state.diff.label}`;
  $("round-num").textContent = Math.max(1, state.round);

  // Opponent hand: face-down backs, count always honest.
  const oppHand = $("opp-hand");
  oppHand.innerHTML = "";
  for (let i = 0; i < foe.hand.length; i++) {
    const back = document.createElement("div");
    back.className = "cardback";
    oppHand.appendChild(back);
  }

  // Player hand: playable cards glow, the rest dim.
  const hand = $("hand");
  hand.innerHTML = "";
  you.hand.forEach((card, i) => {
    const el = cardElement(card, { keyHint: i + 1 });
    const playable = ui.interactive && state.turn === "you" && !state.over && card.def.cost <= you.energy;
    el.classList.add(playable ? "playable" : "unplayable");
    if (ui.selected === i) el.classList.add("selected");
    if (ui.justDealt) { el.classList.add("dealt"); el.style.animationDelay = `${i * 70}ms`; }
    el.title = `${card.def.name} — ${SUITS[card.def.suit].label}, cost ${card.def.cost}`;
    el.addEventListener("click", () => ui.onCard(card.uid));
    hand.appendChild(el);
  });

  // Arena slots hold the last card each side played.
  for (const [slotId, played, label] of [
    ["slot-foe", ui.lastFoeCard, "Keeper's last card"],
    ["slot-you", ui.lastYouCard, "Your last card"],
  ]) {
    const slot = $(slotId);
    slot.innerHTML = "";
    if (played) {
      const el = cardElement(played, { mini: true });
      if (ui.slamSlot === slotId) el.classList.add("slam");
      slot.appendChild(el);
    } else {
      slot.innerHTML = `<div class="empty">${label}</div>`;
    }
  }

  // Turn panel, flow pips and the resonance hint.
  const banner = $("turnbanner");
  const hint = $("turnhint");
  if (state.over) {
    banner.textContent = state.winner === "you" ? "The Keeper falls!" : "Your spark fades…";
    hint.textContent = "The duel is decided.";
  } else if (state.turn === "you") {
    banner.textContent = "⚔ Your move";
    hint.textContent = "Click a glowing card — or press its number key — to play it. Space ends your turn.";
  } else {
    banner.textContent = "☾ The Keeper broods…";
    hint.textContent = "Watch the cards it plays: shield up, or strike before it gathers Focus.";
  }
  const flowCount = state.turn === "you" ? state.playedThisTurn % 3 : 0;
  $("flow-pips").textContent = "●".repeat(flowCount) + "○".repeat(3 - flowCount);
  $("resonance").innerHTML = state.lastSuit && state.turn === "you"
    ? `Resonance ready: play another <b style="color:var(--${state.lastSuit})">${SUITS[state.lastSuit].label}</b> card for +2`
    : "Resonance: chain one suit twice for +2";

  $("endturn").disabled = !(ui.interactive && state.turn === "you" && !state.over);

  const log = $("log");
  log.innerHTML = state.log.slice(-7)
    .map((l) => `<div class="l-${l.side === "you" ? "you" : l.side === "foe" ? "foe" : "sys"}">${l.text}</div>`)
    .join("");
}

export function floater(text, side, color) {
  const layer = $("floaters");
  const el = document.createElement("div");
  el.className = "floater";
  el.textContent = text;
  el.style.color = color;
  el.style.left = side === "foe" ? "17%" : "17%";
  el.style.top = side === "foe" ? "9%" : "63%";
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function hurtPortrait(side) {
  const el = $(side === "foe" ? "opp-portrait" : "you-portrait");
  el.classList.remove("hurt");
  void el.offsetWidth;
  el.classList.add("hurt");
}
