# Dino TD

A tower defense game with dinosaurs, played in the browser.

**[Play it](https://ilnazv.github.io/dino-td/)** ·
[Try what is being built](https://ilnazv.github.io/dino-td/beta/) ·
[Look at the dinos and towers one at a time](https://ilnazv.github.io/dino-td/playground.html)

It is at an early stage: ten waves of placeholder dinos cross one map and cost you lives. Spear
throwers and catapults defeat them for money, and tar sprayers slow them down.

## Run it

You need [Node.js](https://nodejs.org) 26 or later.

```sh
npm install
npm run dev
```

Then open the address it prints and press Start. Add `/playground.html` to it to look at the dinos and towers one at a time,
or `/?renderer=2d` to play with the rules drawn flat, seen from straight above.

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

## Learn more

[Game design](docs/game-design.md) · [Architecture](docs/architecture.md) ·
[Roadmap](docs/roadmap.md) · [Decisions](docs/decisions/)
