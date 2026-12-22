# Dino TD

A tower defense game with dinosaurs, played in the browser.

It is at an early stage: one map with a placeholder dino walking along it. There are no towers yet.

## Run it

You need [Node.js](https://nodejs.org) 26 or later.

```sh
npm install
npm run dev
```

Then open the address it prints.

## Controls

| Input              | Action               |
| ------------------ | -------------------- |
| Left-click         | Select a tile        |
| Right-click or Esc | Cancel the selection |
| W A S D            | Move the camera      |
| Mouse wheel        | Zoom                 |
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
