// node gallery/doc.mjs: writes docs/plans/new-worlds.md from data.js
import { writeFileSync } from 'node:fs';
import { ideas, jungle, rule, settled, worlds } from './data.js';
const o = [`# Plan: new worlds

**Status:** the five worlds and their bosses were chosen on 2026-12-26. The regular dinos, the new rules and the ideas are still to choose.
Nothing is built or balanced. The work is then split into pull requests in [roadmap.md](../roadmap.md).

The pictures and models are throwaway code on the local branch \`prototype/new-worlds\`, in the worktree \`new-worlds\`. Do not delete
either. \`npm run dev\` there shows them: \`/shot.html?show=level&world=river\`, with \`map\` for the map of levels, \`share=0.45\` for a level at
the border, \`boss=1\` or \`act=flood\` for a skill, and \`/lineup.html?world=river\` for the dinos.

## One journey

Each world is close to the one before, so the change is gradual: jungle, river, highlands, pass, ashlands, hollow. A map of levels
starts in the world before and ends in the next one, and so do its first and last levels. One stream runs through all of them: a wide river, a creek,
ice, lava, glowing water. The Hollow's plants are the jungle's again.

The story behind the journey, and what players may know in each world, is in [story.md](story.md).

## The hardest move on

${rule}

| Dino | ${['Jungle', ...worlds.map((w) => w.name.replace('The ', ''))].join(' | ')} |
| --- | --- | --- | --- | --- | --- | --- |
${[...new Map([jungle, ...worlds.map((w) => w.dinos)].flat().map((d) => [d.id, d.kind]))].map(([id, kind]) => `| ${kind} | ${[jungle, ...worlds.map((w) => w.dinos)].map((l) => l.find((d) => d.id === id)?.look ?? '').join(' | ')} |`).join('\n')}`];
for (const w of worlds) {
  o.push(`## ${w.name}\n\n${w.line}\n\n- **From the world before:** ${w.from}\n- **Towards the next:** ${w.next}\n- **Ground:** ${w.ground}\n- **New rule, ${w.mechanic[0].toLowerCase()}:** ${w.mechanic[1]}\n- **Levels:** ${w.levels.join(', ')}.`);
  o.push(`| Dino | Look | Skill |\n| --- | --- | --- |\n${w.dinos.map((d) => `| ${d.kind}${d.from ? '' : ' (new)'} | ${d.look} | ${d.skill ? `**${d.skill}.** ` : ''}${d.text} |`).join('\n')}\n\n${w.stay}`);
  const b = w.boss;
  o.push(`### ${b.name}, ${b.kind}\n\n${b.look}${b.second ? ` ${b.second[1]}` : ''}\n\n${b.skills.map(([, t, x], i) => `${i + 1}. **${t}.** ${x}`).join('\n')}\n\n- **How to win:** ${b.beat}\n- **Sound:** ${b.sound}\n- **Pace:** ${b.pace}.`);
}
o.push(`## Ideas that fit every world\n\n${ideas.map(([t, x]) => `- **${t}.** ${x}`).join('\n')}`, `## What this changes in earlier plans\n\n${settled.map((s) => `- ${s}`).join('\n')}`);
writeFileSync('docs/plans/new-worlds.md', `${o.join('\n\n')}\n`);
