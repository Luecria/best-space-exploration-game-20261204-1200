[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Luecria/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Luecria/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Surveyor v2

A small ship. An unwritten atlas. Explore six worlds in Helios Reach, follow the Quiet Array's transmission, and recover the missing probe Lark-7. Every survey adds resources and a time-stamped story to your discovery log.

The outer asteroid belt now threatens your hull. Collisions bounce the ship and scatter sparks; Wayfarer Dock repairs your hull and refuels your tank. Overdrive boost trades extra fuel for acceleration. Three drifting anomalies offer bonus discoveries: The Wandering Choir, Ghost Cargo Pod, and Comet Asha. Engine particles and expanding discovery pulses trace your journey.

**Controls:** W thrust, Shift boost, A/D rotate, S brake, hold E scan, click to navigate, P pause, M mute. Arrow keys also fly; Enter or Space starts/restarts, Escape pauses. Clicking a contact sets a navigation beacon. Return within 105 km of Wayfarer at under 65 km/s to dock. Fuel exhaustion away from home or a breached hull ends the expedition.

## Run

Run `node serve.ts`, then open http://localhost:8080. Node 22 with native TypeScript support is required. The game is static ES modules with no build, dependencies, assets fetched over the network, or installation step.

Run `node --test tests/` for the deterministic logic suite. `shots.json` defines the four scenes; use `?shot=start|play|anomaly|end&seed=1`. Staging flies the real mission using thrust, braking, scanning, fuel, collisions, and docking. Seeds accept integers or strings.

**Hand-in:** `MAKEFUN_OUTPUT_DIR=/output node main.ts` copies `game/` and `screenshots/` and writes the capped `dossier.json` using `vendor/makefun-game.ts`.

<sub>Entered on [make.fun](https://make.fun/?ref=t2m0zqpw&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
