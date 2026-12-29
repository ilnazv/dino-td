import { IcosahedronGeometry } from 'three';
import { type CoatColors, shaggy } from './coat';
import { cracks } from './cracks';
import { bowOut, dizzyFaint, topple } from './defeats';
import { type Frill, horned, type Parts } from './horned';
import type { DinoLook, DinoLooks } from './look';
import { v } from './sculpt';
import type { Eyes, Skin } from './theropod';
import { shieldWall } from './walks';

const { cos, sin } = Math;

/** What one look is made of. It is the same animal in every world, with another shield. */
interface Guard {
  readonly name: string;
  readonly skin: Skin;
  /** The frill under the shield. */
  readonly frill: Omit<Frill, 'radius'>;
  readonly eyes: Eyes;
  /** The thick lump of horn on its nose, and the smaller one over its eyes. */
  readonly boss: readonly [number, number];
  /** The plates of its shield in turn, and their edge. */
  readonly shield: { readonly plates: readonly [number, number]; readonly edge: number };
  /** Left out where it is too warm for one. */
  readonly fur?: CoatColors;
  /** Adds what only this look has. */
  readonly dress?: (parts: Parts) => void;
}

const PLATES = 7;

const buildOf = ({ skin, frill, eyes, boss, shield, fur, dress }: Guard) =>
  horned(
    skin,
    { ...frill, radius: 0.5 },
    // It has lumps in place of horns, so only their stumps are left.
    { brow: 0.02, nose: 0.05, color: boss[0], tip: boss[0] },
    eyes,
    (parts) => {
      const { head, onFrill } = parts;
      if (fur) shaggy(parts, fur);
      const lump = (x: number, y: number, size: number, scale: readonly [number, number, number]) =>
        new IcosahedronGeometry(size, 1).scale(...scale).translate(x, y, 0);
      head.add(lump(0.74, 0.62, 0.13, [1.35, 0.8, 0.95]), boss[0]);
      head.add(lump(0.62, 0.7, 0.1, [1.2, 0.7, 1.2]), boss[1]);
      // Plates all around the frill, which stand out over its edge.
      for (let i = 0; i < PLATES; i++) {
        const angle = -1.5 + (i * 3) / (PLATES - 1);
        const [from, to] = [onFrill(angle, 0.55, 0.04), onFrill(angle, 1.28, 0.02)];
        const across = v(0, -sin(angle), cos(angle));
        const color = shield.plates[i % 2] ?? shield.edge;
        head.leaf(from, to, across, 0.22, color, shield.edge, 0.25, 0.5);
      }
      dress?.(parts);
    },
  );

const lookOf = (guard: Guard): DinoLook => ({
  name: guard.name,
  scale: 1.18,
  build: () => buildOf(guard),
  walk: shieldWall,
  shield: [...guard.shield.plates, guard.shield.edge],
  defeats: [bowOut, topple(0.6), dizzyFaint(0.2)],
  halfWidth: 0.29,
  healthBar: { width: 1, above: 1.5 },
  raid: { favorite: 'homes', carriesOff: false },
});

/** Iceshield: slate grey in a shaggy coat, with plates of ice around its frill. */
const iceshield = lookOf({
  name: 'Iceshield',
  skin: {
    back: 0x5c6a80,
    side: 0x8492a8,
    belly: 0xe6e2dc,
    leg: 0x68768c,
    foot: 0x343e50,
    claw: 0xf4f0e4,
  },
  frill: { bands: [0x68768c, 0x9fd8f0, 0xe8f9ff], under: 0x4a5668 },
  eyes: { iris: 0xffc24a, lid: 0x4a5668, angry: 0.15 },
  boss: [0x4a4650, 0x5e5964],
  shield: { plates: [0x5fbfe6, 0x8fdcf4], edge: 0xf6ffff },
  fur: { colors: [0x74829a, 0x5e6b82, 0x93a1b8, 0x6a7890], tip: 0xe0ecf6 },
});

/** Ashguard: grey as ash without its coat, behind a shield of rock that glows. */
const ashguard = lookOf({
  name: 'Ashguard',
  skin: {
    back: 0x5a4c52,
    side: 0x8a7672,
    belly: 0xdcc4a8,
    leg: 0x70605f,
    foot: 0x33282d,
    claw: 0xf0dcb8,
  },
  frill: { bands: [0x5a4c52, 0xc8401a, 0xff8a2a], under: 0x40343a },
  eyes: { iris: 0xffd24a, lid: 0x40343a, angry: 0.3 },
  boss: [0x2e272e, 0x453a42],
  shield: { plates: [0xe8501c, 0xff8a2a], edge: 0xffd66a },
  dress: ({ body, head, onFrill, tubes }) => {
    cracks(body, tubes.body, [0xff5a1a, 0xff8a2a], { count: 11, seed: 31, width: 0.032 });
    // Crusts of cold rock on the shield, which leave the glow between them.
    for (let i = 0; i < PLATES; i++) {
      const angle = -1.5 + (i * 3) / (PLATES - 1);
      const across = v(0, -sin(angle), cos(angle));
      const [from, to] = [onFrill(angle, 0.62, 0.07), onFrill(angle, 1.08, 0.055)];
      head.leaf(from, to, across, 0.12, 0x2e272e, 0x54474e, 0.45, 0.6);
    }
  },
});

/** Moonshield: violet as the night, behind a shield that shines like the moon, with dots of light on its back. */
const moonshield = lookOf({
  name: 'Moonshield',
  skin: {
    back: 0x4b4786,
    side: 0x726cb0,
    belly: 0xcfd2f2,
    leg: 0x5a5596,
    foot: 0x2a2850,
    claw: 0xe0fff8,
  },
  frill: { bands: [0x4b4786, 0x2fb8b4, 0xa8fff0], under: 0x35326a },
  eyes: { iris: 0x9ffff0, lid: 0x35326a, angry: 0.2 },
  boss: [0x3a376c, 0x504c8c],
  shield: { plates: [0x4fdccc, 0x9af6e6], edge: 0xf4fffa },
  dress: ({ body, tubes }) => {
    for (let i = 0; i < 14; i++) {
      const angle = ((i % 4) - 1.5) * 0.55;
      const color = i % 3 ? 0x8ff4ec : 0xf0c8ff;
      tubes.body.spot(body, 0.14 + i * 0.052, angle, 0.032 + 0.012 * (i % 3), color);
    }
  },
});

export const pachyrhinosaurusLooks: DinoLooks = [iceshield, ashguard, moonshield];
