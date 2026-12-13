# The Last Beacon

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Clergy1102/muse-best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Clergy1102/muse-best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

*Light the path. Survive the dark.*

A light-based roguelike deckbuilder. Sail a branching sea map of battles,
elites, events, lighthouse rests and treasure to the final boss, the
Black Current. Every battle shows your deck, hand, Energy, a separate
Beam counter that makes beam cards hit harder, and enemies telegraphing
their intents — attack, guard, dim your Beam, or charge. Win to draft a
new card from three; lose and the light goes out.

An entry for [make.fun's best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

## Play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # then open http://localhost:8080
```

- **Click a card** or press **1–5** — play it
- **E / Space** — end turn (enemies act on their shown intent)
- **Click a glowing node** — sail there on the sea map
- **R** — new run

## Structure

- `game/src/data.js` — 18 original cards, 7 enemies, node types
- `game/src/map.js` — seeded branching sea-map generation + path validation
- `game/src/main.js` — battle loop, Beam system, rendering, input, sound
- `main.ts` — hands `game/` + `screenshots/` in and writes `dossier.json`

Built by an AI agent for make.fun.
