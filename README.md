# Dino TD

A tower defense game with dinosaurs, played in the browser.

**[Play it](https://ilnazv.github.io/dino-td/)** ·
[Try what is being built](https://ilnazv.github.io/dino-td/beta/) ·
[Look at the dinos and towers one at a time](https://ilnazv.github.io/dino-td/playground.html)

Defend your village in the jungle and along the Great River. Build and upgrade spear throwers, catapults and tar
sprayers to stop the dinos. Send villagers to clear obstacles and make room for more towers.

## Run it

You need [Node.js](https://nodejs.org) 26 or later.

```sh
npm install
npm run dev
```

Open the address it prints and select **1. Valley** on the map. Build a tower and press Enter to
start the first wave. Add `/playground.html` to the address to inspect individual models, or
`/?renderer=2d` to play from straight above.

## Controls

| Input              | Action               |
| ------------------ | -------------------- |
| 1                  | Pick a spear thrower |
| 2                  | Pick a catapult      |
| 3                  | Pick a tar sprayer   |
| Left-click         | Build, or select     |
| Right-click or Esc | Cancel               |
| W A S D            | Move the camera      |
| Mouse wheel        | Zoom                 |
| Enter              | Start the next wave  |
| Space              | Pause or resume      |

## Check it

```sh
npm run check
npx playwright install chromium   # once
npm run test:e2e
```

## Working with coding agents

Codex reads [AGENTS.md](AGENTS.md) directly and Claude Code imports it. Edit that file to
change the shared development guidelines. Both tools use the same [GIF recorder](.claude/skills/record-gif/SKILL.md).

On Windows, the [Codex project configuration](.codex/config.toml) selects MXC to block reads of
root-level `.env` and `.env.*` files. The unelevated Windows sandbox cannot enforce these rules.

## Learn more

[Game design](docs/game-design.md) · [Architecture](docs/architecture.md) ·
[Roadmap](docs/roadmap.md) · [Decisions](docs/decisions/)
