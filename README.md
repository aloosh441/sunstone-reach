# sunstone-reach

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/aloosh441/sunstone-reach/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/aloosh441/sunstone-reach/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Sunstone Reach is an original top-down open world in the browser. You arrive at Lantern Quay, follow the old roads across meadow, forest, marsh, dunes and mesa, ride a sand skiff, and bring three lost Sunstones back to the Harbor Beacon.

The game is static files under `game/`. It uses no network requests, no libraries and no build step. Art and sound are drawn and synthesized by the game itself.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

Controls: WASD or arrows to move, Shift to sprint, E to talk or take a shard, F to ride or leave the sand skiff, M for the map, I for the satchel, K to save, L to load, N to mute.

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
