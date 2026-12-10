# When the Mountain Calls: The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/jxjxjsj857-alt/makefun-when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/jxjxjsj857-alt/makefun-when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike for the [make.fun "When the Mountain Calls" bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890): one `@` adventurer crosses a seeded mountain pass of nine connected regions on keyboard turns. Each seed sets exactly one quest — recover the Sun Relic, break the curse, or drive out the Summit Beast — with a true clue from the elder. Gear found in the pass gates the danger (Rope for the chasm, Crampons for glacier ice, Lantern for the Dark Cave, Warm Cloak for the blizzard), and once the quest is settled the pass changes behind you: an avalanche seals the main path, the river rises, and wolves return for the walk home. Death ends the run; reaching the cairn completes it, with a scored outcome report either way.

## Play

```sh
node serve.ts
# open http://localhost:8080  (add ?seed=NAME for a named pass)
```

- **Move / strike**: arrows or WASD. Bump a beast to strike it (double damage while it is stunned).
- **Read the intent**: every beast telegraphs its next move one turn early — red `!` tiles show where a wolf's lunge, a ram's charge, a sentinel's slam or a raven's snatch will land, and the panel names your choices.
- **Answer it**: sidestep so it whiffs (a charging ram that hits stone is stunned), **Space** to brace (half damage, no knockback, +2 breath), **F**+direction to shove (2 breath; scree, thorns, river and ice add damage and interrupt), **G** to throw a stone (interrupts), **E** to eat a ration (+5 HP, but the intent resolves while you chew), **.** to wait, **R** for a new seed.

## The choice

Ordinary encounters are the game: the same telegraphed charge is a different problem depending on your breath, stones, rations, the ground behind the beast, and whether you can afford the hit. Gear is not a stat bonus — each piece is the only way past one named danger, and the panel's checklist always says where it lies and what it opens.

## Files

- `game/` — the whole game as static files: `index.html` plus ES modules under `src/` (`config`, `random`, `world`, `rules`, `render`, `input`, `shots`, `main`), no build step, no network requests, no libraries. ASCII art is original, drawn in code; no external assets.
- `screenshots/` — 4 real renders of the game's own code (`?shot=start|encounter|return|end&seed=9`), taken headlessly in Chromium.
- `main.ts` — the Node 22 program that hands the entry in (copies `game/` + `screenshots/` and writes `dossier.json`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
