---

name: record-gif
description: Record the game or the Playground as a GIF and put it in a pull request description. Use when a pull request changes how something moves or looks, or when someone asks for a GIF of the game.
---

# Record a GIF

`record.js` opens a page in Chromium, steps its clock frame by frame and saves the canvas as a GIF. The
result is smooth however slow the computer is, and the same every time. Only the 3D picture is recorded,
not the interface on top of it.

Run everything from the root of the worktree that has the change.

## 1. Record

A model in the Playground:

```sh
node .claude/skills/record-gif/record.js --page "/playground.html?show=raptor" \
  --scene test-results/walk.js --out test-results/raptor.gif --crop 190,100,560,480
```

Work that is not released, such as the dinos of a new world, is only at `/beta/`: `--page "/beta/playground.html?show=thunderfoot"`.

A scene prepares the page before recording starts. Save it in `test-results/`, which Git ignores. This one
presses a button:

```js
export default async (page) => {
  await page.getByRole('button', { name: 'Walk' }).click();
};
```

The page's clock only moves when the scene calls `advance(seconds)`, so call it after input that the game
handles in its next frame. Advance at most half a second per call: longer steps in a row can crash the page. The
game opens on the map of levels, which can be recorded too, so start a level first to record a game. This scene for `--page / --size 1280x720 --crop 320,60,640,460` zooms in, builds
three spear throwers by the path and starts the first wave:

```js
export default async (page, advance) => {
  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await page.mouse.move(640, 360);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
  await advance(0.1);
  for (const [x, y] of [
    [670, 375],
    [555, 320],
    [785, 320],
  ]) {
    await page.keyboard.press('1');
    await page.mouse.click(x, y);
    await page.keyboard.press('Escape');
    await advance(0.1);
  }
  await page.mouse.move(1200, 650);
  await page.keyboard.press('Enter');
  await advance(1.2);
};
```

| Option      | Meaning                                          | Default                      |
| ----------- | ------------------------------------------------ | ---------------------------- |
| `--page`    | Page to open                                     | `/`                          |
| `--scene`   | Script that prepares the page                    | None                         |
| `--out`     | GIF to write                                     | `test-results/recording.gif` |
| `--seconds` | Length                                           | 4                            |
| `--size`    | Window size                                      | `900x600`                    |
| `--crop`    | Part to keep: left, top, width, height           | The whole window             |
| `--server`  | Address of a running dev server of this worktree | Starts its own               |

It starts its own server, so nothing else needs to run. To reuse one that is already running, pass its address
with `--server`, but make sure it serves this worktree and not another one.

## 2. Check

Look at the `-sheet.png` it writes next to the GIF, which shows eight frames read back from the file. Make
sure that the change is visible and nothing is cut off. Aim for a few megabytes at most: record less time
or a smaller area if it is bigger.

## 3. Add it to the pull request

Refer to the file in the description, such as `![Raptor walking](./raptor.gif)`, and attach it. `gh` uploads
it and rewrites the link. Do not commit the GIF.

```sh
cd test-results
gh pr view <number> --json body --jq .body > body.md
# Add the image to the Screenshots section of body.md, then:
gh pr edit <number> --body-file body.md --attach ./raptor.gif
```

For a new pull request, `gh pr create` takes the same options.
