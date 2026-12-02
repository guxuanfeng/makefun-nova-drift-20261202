[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/guxuanfeng/makefun-nova-drift-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/guxuanfeng/makefun-nova-drift-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NOVA DRIFT

An original neon twin-stick arena shooter. You are the last spark-ship
holding the line against the void shards: fly, aim, fire, dash, chain
kills into combos, and survive escalating waves. All art is drawn in
code and all sound is synthesised with WebAudio — the game loads
nothing from the network.

## How to play

- **WASD / arrows** — fly
- **Mouse** — aim
- **Hold left click (or Space)** — fire
- **Shift / right-click** — dash (brief invulnerability, 1.1 s cooldown)
- **P / Esc** — pause · **R** — restart · **M** — mute

Chain kills within 2.5 s to raise the combo multiplier up to x8. Getting
hit resets it. Bulwarks (the big cyan squares, every 5th wave) always
drop a power-up: spread shot, rapid fire, shield, or +1 life. Splitters
burst into three darters when they die; weavers shoot back.

## Enemies

| Enemy | Behaviour | Score |
| --- | --- | --- |
| Darter | fast chaser | 10 |
| Weaver | wobbles, shoots back | 20 |
| Splitter | slow, bursts into 3 darters | 30 |
| Bulwark | boss every 5th wave, 3-way shots, drops a power-up | 100 |

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## Screenshots

Deterministic scenes, rendered by the game itself:

```sh
# serve the game, then open each query in a browser and screenshot it:
#   ?shot=play&seed=7   (action)   -> screenshots/1-action.jpg
#   ?shot=start&seed=7  (title)    -> screenshots/2-title.jpg
#   ?shot=wave&seed=7   (boss wave)-> screenshots/3-wave.jpg
#   ?shot=end&seed=7    (game over)-> screenshots/4-gameover.jpg
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies game/ and screenshots/ to `out/` and writes `out/dossier.json`.
