// Throwaway prototype: the biomes of the journey. Each one keeps something of the one before it.
import type { Rgb } from '../render/themes/jungle/painting';
import type { Dress, Kind } from './flora';

export type BiomeId = 'jungle' | 'river' | 'highlands' | 'frost' | 'ash' | 'hollow';
type Three = readonly [Rgb, Rgb, Rgb];
/** Kind, lowest and greatest height, and what lies on it. */
export type Grows = readonly [Kind, number, number, Dress?];

export interface Biome {
  readonly id: BiomeId;
  /** Ground in the open and between the trees, from dark to light, and the blades of grass on them. */
  readonly open: Three;
  readonly wild: Three;
  readonly blades: Three;
  readonly wildBlades: Three;
  readonly dirt: readonly [Rgb, Rgb];
  readonly edge: Rgb;
  /** Patches of another ground, and how much of them there is. */
  readonly patch: readonly [Rgb, Rgb, number];
  readonly trees: readonly Grows[];
  readonly low: readonly Grows[];
  /** Share of the spots with a tree: in groves, and everywhere far out. */
  readonly groves: number;
  readonly lows: number;
  /** The stream: deep, shallow, ripples, foam at its edge, and its bank. */
  readonly stream: readonly [Rgb, Rgb, Rgb, Rgb, Rgb];
  readonly streamGlows: number;
  /** Glowing cracks or moss in the ground. */
  readonly glow: Rgb | null;
  /** Colours everything, as the light of its time of day. */
  readonly tint: Rgb;
  readonly dress: Dress;
  /** Layers and tops of its cliffs. */
  readonly rock: readonly number[];
  readonly top: readonly [number, number];
}

export const biomes: Readonly<Record<BiomeId, Biome>> = {
  jungle: {
    id: 'jungle',
    open: [[95, 143, 67], [127, 174, 90], [169, 194, 106]],
    wild: [[53, 94, 51], [71, 118, 61], [95, 138, 69]],
    blades: [[70, 115, 48], [140, 186, 92], [196, 212, 122]],
    wildBlades: [[38, 72, 34], [84, 130, 64], [118, 152, 74]],
    dirt: [[220, 185, 131], [185, 141, 88]],
    edge: [141, 122, 69],
    patch: [[95, 138, 69], [95, 138, 69], 0],
    trees: [['kapok', 3, 4.6], ['kapok', 2.8, 4], ['tall', 4, 5.4], ['palm', 3, 4], ['treefern', 2, 2.8], ['blossom', 2.6, 3.2], ['kapok', 3, 4.2]],
    low: [['bigleaf', 0.8, 1.2], ['shrub', 0.6, 0.95], ['fern', 0.45, 0.7], ['flowers', 0.5, 0.75], ['mossrock', 0.4, 0.65], ['shrooms', 0.4, 0.55]],
    groves: 1, lows: 0.75,
    stream: [[47, 134, 156], [84, 179, 191], [142, 214, 214], [226, 246, 240], [217, 194, 140]],
    streamGlows: 0, glow: null, tint: [255, 255, 255], dress: 'none',
    rock: [0x8f8a80, 0xa39c8f, 0x868177, 0xada698], top: [0x739c45, 0x86ad50],
  },
  river: {
    id: 'river',
    open: [[112, 158, 66], [150, 189, 84], [196, 209, 104]],
    wild: [[78, 126, 58], [104, 152, 68], [140, 176, 80]],
    blades: [[84, 132, 50], [164, 202, 92], [222, 224, 126]],
    wildBlades: [[56, 100, 42], [112, 160, 68], [166, 192, 86]],
    dirt: [[232, 204, 150], [203, 165, 108]],
    edge: [176, 156, 90],
    patch: [[222, 203, 148], [196, 184, 104], 0.35],
    trees: [['palm', 2.8, 4], ['treefern', 2, 3], ['goldtree', 2.4, 3.2], ['palm', 2.8, 3.6], ['kapok', 2.6, 3.4], ['horsetail', 1.4, 2.1]],
    low: [['horsetail', 0.9, 1.4], ['fern', 0.45, 0.7], ['flowers', 0.5, 0.8], ['flowers', 0.45, 0.7], ['cycad', 0.7, 1], ['shrub', 0.5, 0.8], ['mossrock', 0.35, 0.6], ['bigleaf', 0.6, 0.9]],
    groves: 0.75, lows: 0.6,
    stream: [[34, 132, 160], [72, 186, 200], [150, 226, 224], [236, 250, 244], [228, 207, 152]],
    streamGlows: 0, glow: null, tint: [255, 252, 238], dress: 'none',
    rock: [0x9a8a72, 0xb39f80, 0x8d7d68, 0xc2ae8c], top: [0x7fa94a, 0x92b855],
  },
  highlands: {
    id: 'highlands',
    open: [[176, 142, 72], [205, 172, 92], [228, 199, 122]],
    wild: [[178, 112, 66], [203, 137, 84], [222, 164, 106]],
    blades: [[156, 128, 50], [214, 186, 92], [240, 218, 140]],
    wildBlades: [[146, 96, 50], [206, 158, 84], [234, 192, 116]],
    dirt: [[232, 176, 128], [199, 128, 84]],
    edge: [168, 104, 66],
    patch: [[214, 142, 92], [190, 110, 70], 0.7],
    trees: [['araucaria', 3.4, 4.6], ['conifer', 2.8, 4], ['araucaria', 3, 4], ['cycad', 1, 1.5], ['redrock', 1, 1.7]],
    low: [['drygrass', 0.45, 0.8], ['drygrass', 0.4, 0.7], ['cycad', 0.65, 1], ['redrock', 0.4, 0.9], ['redrock', 0.3, 0.6], ['flowers', 0.4, 0.6], ['shrub', 0.4, 0.65, 'dry']],
    groves: 0.4, lows: 0.5,
    stream: [[38, 128, 142], [86, 184, 180], [166, 224, 206], [244, 246, 226], [236, 196, 146]],
    streamGlows: 0, glow: null, tint: [255, 246, 226], dress: 'dry',
    rock: [0xb5663e, 0xd08a58, 0xa4583a, 0xe0a870, 0xc0744a], top: [0xc9a04e, 0xdcb862],
  },
  frost: {
    id: 'frost',
    open: [[176, 200, 224], [202, 220, 236], [226, 236, 244]],
    wild: [[146, 178, 212], [176, 202, 228], [206, 222, 238]],
    blades: [[164, 192, 218], [235, 244, 252], [255, 255, 255]],
    wildBlades: [[150, 180, 210], [214, 230, 244], [248, 252, 255]],
    dirt: [[186, 168, 160], [150, 128, 124]],
    edge: [176, 184, 200],
    patch: [[186, 120, 92], [170, 156, 134], 0.16],
    trees: [['conifer', 3, 4.8, 'snow'], ['conifer', 2.6, 3.8, 'snow'], ['araucaria', 3.2, 4.2, 'snow'], ['conifer', 2, 3, 'snow'], ['ice', 1, 1.8]],
    low: [['snowrock', 0.4, 0.8, 'snow'], ['redrock', 0.4, 0.7, 'snow'], ['ice', 0.5, 1], ['shrub', 0.4, 0.65, 'snow'], ['conifer', 0.9, 1.5, 'snow'], ['drygrass', 0.35, 0.55, 'snow']],
    groves: 0.55, lows: 0.42,
    stream: [[126, 186, 218], [168, 214, 236], [226, 244, 252], [250, 254, 255], [214, 230, 243]],
    streamGlows: 0, glow: null, tint: [226, 238, 255], dress: 'snow',
    rock: [0x9a6a58, 0xb98a76, 0x7f6a72, 0xc7a79a, 0x8c727a], top: [0xeaf3fb, 0xffffff],
  },
  ash: {
    id: 'ash',
    open: [[92, 82, 88], [116, 104, 106], [146, 132, 128]],
    wild: [[62, 54, 62], [82, 72, 78], [106, 94, 96]],
    blades: [[74, 64, 70], [132, 116, 112], [176, 158, 146]],
    wildBlades: [[46, 40, 48], [92, 80, 84], [130, 114, 110]],
    dirt: [[176, 140, 120], [128, 96, 88]],
    edge: [84, 64, 64],
    patch: [[54, 47, 56], [72, 60, 66], 0.55],
    trees: [['burnt', 2.4, 3.6], ['burnt', 2, 3], ['basalt', 1, 2], ['burnt', 2.6, 3.8], ['conifer', 2, 3, 'ash']],
    low: [['obsidian', 0.4, 0.9], ['basalt', 0.5, 1], ['vent', 0.5, 0.8], ['obsidian', 0.3, 0.6], ['shrub', 0.35, 0.5, 'ash'], ['burnt', 0.9, 1.3], ['drygrass', 0.35, 0.5, 'ash']],
    groves: 0.5, lows: 0.42,
    stream: [[226, 66, 14], [255, 128, 26], [255, 214, 84], [52, 34, 38], [58, 44, 50]],
    streamGlows: 1, glow: [255, 104, 26], tint: [246, 206, 190], dress: 'ash',
    rock: [0x3f3841, 0x54494f, 0x352f39, 0x655659], top: [0x6c6066, 0x7d7074],
  },
  hollow: {
    id: 'hollow',
    open: [[44, 78, 92], [58, 100, 106], [80, 128, 120]],
    wild: [[36, 46, 78], [48, 62, 94], [58, 86, 108]],
    blades: [[34, 64, 82], [82, 146, 138], [120, 200, 170]],
    wildBlades: [[28, 36, 66], [66, 98, 130], [96, 150, 160]],
    dirt: [[132, 124, 158], [98, 90, 128]],
    edge: [60, 66, 98],
    patch: [[52, 48, 88], [42, 88, 100], 0.4],
    trees: [['glowcap', 2, 3.6], ['kapok', 3, 4.2], ['glowcap', 1.6, 2.8], ['treefern', 2, 2.8], ['glowcap', 2.4, 3.4], ['basalt', 1, 1.8], ['burnt', 2, 2.8]],
    low: [['glowfern', 0.5, 0.8], ['glowcap', 0.5, 0.9], ['crystal', 0.5, 1.1], ['fern', 0.45, 0.7], ['bigleaf', 0.6, 1], ['glowfern', 0.4, 0.7], ['obsidian', 0.4, 0.7], ['shrooms', 0.4, 0.6]],
    groves: 0.85, lows: 0.62,
    stream: [[20, 96, 150], [36, 190, 206], [150, 255, 236], [196, 255, 240], [52, 72, 104]],
    streamGlows: 0.75, glow: [64, 232, 208], tint: [120, 140, 214], dress: 'none',
    rock: [0x3b3a56, 0x4a4968, 0x33314c, 0x5a5878], top: [0x3f7a78, 0x4f9488],
  },
};

/** These give light of their own, so that the time of day does not darken them. */
export const lights: Partial<Record<Kind, number>> = { glowcap: 0x8a6bff, glowfern: 0x3fe0d0, crystal: 0x8fd8ff, vent: 0xff7a2a };
export const journey: readonly BiomeId[] = ['jungle', 'river', 'highlands', 'frost', 'ash', 'hollow'];
