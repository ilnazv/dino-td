import { Group } from 'three';
import { DinoModel } from '../../dino';
import { Person } from '../../person';
import { colors, Kit, once } from '../../towers/kit';
import { createOldMask, createPole, HOOK } from './oldMask';

/** A rolled up hut: the roof over their head, its poles, and a bundle under it. */
export const createHome = once(() => {
  // From the bottom up, or only its inside would show.
  const kit = new Kit().lathe(
    [
      [0.1, 0.72],
      [0.39, 0.66],
      [0.36, 0.72],
      [0.02, 1.04],
    ],
    (ring, side) => ((ring + side) % 2 ? colors.straw : 0xc79a45),
    9,
  );
  for (const z of [-0.12, 0, 0.13])
    kit.log([-0.24, 0.12, z], [-0.2, 0.98, z * 1.5], 0.026, colors.wood, { cap: colors.cut });
  return kit
    .box([0.16, 0.34, 0.34], [-0.26, 0.38, 0], colors.hide)
    .box([0.17, 0.05, 0.36], [-0.26, 0.44, 0], colors.red)
    .ball([-0.3, 0.22, 0.2], 0.08, 0xb5653a);
});

/** Everybody in the river's intro. */
export class Travellers {
  /** Those who carry the village, and a child behind them. */
  readonly people = [1.12, 1.05, 1.17, 1.08, 1.14].map((size) => new Person(size));
  readonly child = new Person(0.8);
  readonly hunter = new DinoModel('baryonyx', 'Tidefin');
  readonly drinkers = [
    new DinoModel('parasaurolophus', 'Sailback'),
    new DinoModel('triceratops', 'Mossback'),
    new DinoModel('stegosaurus', 'Lilyplate'),
    new DinoModel('pachycephalosaurus', 'Bullseye'),
  ] as const;
  readonly mask = createOldMask();
  readonly pole = new Group().add(createPole(), this.mask);
  private readonly models = [
    ...[...this.people, this.child, this.hunter, ...this.drinkers].map(({ model }) => model),
    this.pole,
  ];

  constructor(road: Group) {
    for (const { model } of this.people) model.add(createHome());
    this.mask.position.set(...HOOK);
    this.mask.scale.setScalar(0.42);
    road.add(...this.models);
    this.hide();
  }

  hide(): void {
    for (const model of this.models) model.visible = false;
  }
}
