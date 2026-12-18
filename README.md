# Emberfall Duel

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/gunawanp-ux/card-game-20261218/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/gunawanp-ux/card-game-20261218/reward.svg)

A complete, original card-duelling game for desktop Chrome: you, the
Sparkbinder, face **the Keeper** across a lantern-lit table. Four living
suits — ♨ Ember (damage), ≈ Tide (shield & draw), ❧ Grove (heal & grow),
ϟ Storm (tricks) — 21 distinct cards, an AI opponent that shields, heals,
chains Resonance and hunts for lethal, and synthesized WebAudio sound.
No build step, no network, no libraries: open `game/index.html` and play.

Entered in the [make.fun bounty](https://make.fun/bounty/best-card-game-20261218-0000).

## How to play

- **Goal:** bring the Keeper's life (♥) to 0 before yours runs out.
  Shield (⛨) absorbs damage first; pierce ignores it.
- **Energy:** you refill each turn and gain +1 maximum every round (up to
  8). The gold gem on a card is its cost.
- **Resonance:** play a card whose suit matches your previous card this
  turn and its numbers grow by **+2**.
- **Flow:** every 3rd card in one turn grants **+1 energy** immediately.
- **Burn** ticks at the start of the victim's turn, **Focus** makes your
  next damaging card hit harder, **Sap** steals next turn's energy, and
  drawing from an empty deck causes escalating **fatigue**.
- **Difficulty:** Apprentice (Keeper 26 life), Adept (30), Archon
  (36 life, +1 energy, never blunders).
- **Controls:** mouse click, or keys **1–7** to play, **←/→ + Enter** to
  choose, **Space/E** to end turn, **H** help, **M** mute, **R** restart.

## Layout

- `game/index.html` — the table, cards and screens (all CSS inline).
- `game/src/cards.js` — the four suits and the 21-card pool + deck recipe.
- `game/src/engine.js` — pure rules and the Keeper's AI (no DOM; runs
  headless in Node for balance tests).
- `game/src/render.js` — state → table: card faces, life bars, log.
- `game/src/audio.js` — every sound synthesized with WebAudio oscillators.
- `game/src/main.js` — input, turn flow, AI staging.
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — battle (cover), title, victory and defeat, rendered
  from the game itself in headless Chrome.
