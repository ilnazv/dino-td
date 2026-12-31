import { Group, Mesh, PlaneGeometry, PointLight, ShaderMaterial } from 'three';
import { DinoModel } from '../../dino';
import { smooth } from '../../noise';
import { Person } from '../../person';
import { hut } from '../../themes/hollow/boneHut';
import { flames, flicker, hearth } from '../../themes/pass/warmth';
import { place } from '../cast';
import { Film } from '../film';
import type { FilmSet } from '../filmSet';
import { Friend, halo, mask, shell } from './bones';

const GOLD = 0xffd26c;
const NIGHT = 0x160b26;

/** A villager discovers their old friend. His memory begins in gold and ends in violet. */
export function createHollowFilm(set: FilmSet): Film {
  const shade = nightfall();
  set.camera.add(shade);
  const deep = set.flashback('hollow');
  const past = set.flashback();
  const village = new Group();
  const body = shell();
  for (const z of [-1, 1]) {
    const home = hut();
    home.position.set(-4.6, 0, z * 2.08);
    home.rotation.y = z * 0.72;
    village.add(home);
  }
  const fire = flames();
  fire.position.y = 0.06;
  const camp = new Group().add(hearth(), fire);
  const light = new PointLight(GOLD, 0, 6, 1.4);
  const glow = new PointLight(0xb347ff, 0, 5, 1.4);
  const people = [1.11, 1.17, 0.82].map((size) => new Person(size));
  const man = new Friend(false);
  const dino = new DinoModel('triceratops', 'Classic');
  const small = new DinoModel('compy', 'Sunny');
  const skull = mask();
  const spark = halo(GOLD, 0.61);
  man.arm.add(spark);
  spark.position.x = 0.36;
  const props = new Group().add(village, body, camp, skull, light, glow);
  const actors = [...people, man, dino, small];
  set.road.add(props, ...actors.map((actor) => actor.model));
  const cast = {
    hide() {
      shade.visible = true;
      deep(false);
      past(false);
      for (const actor of actors) actor.model.visible = false;
      village.visible = body.visible = camp.visible = skull.visible = false;
      light.intensity = glow.intensity = 0;
      glow.color.setHex(0xb347ff);
    },
  };

  function burn(t: number, x: number, z: number) {
    camp.visible = true;
    camp.position.set(x, 0, z);
    flicker(fire, t);
    light.position.set(x, 0.58, z);
    light.intensity = 5 + 0.5 * Math.sin(t * 12);
  }

  return new Film(set, {
    cast,
    shots: [
      {
        seconds: 9.6,
        show(t) {
          deep(true);
          village.visible = body.visible = true;
          const turn = smooth(4.3, 6.1, t);
          const near = smooth(0, 6, t);
          const close = smooth(6, 9.3, t);
          body.position.set(-3.55, 0.04 * Math.sin(t * 2), 0);
          body.rotation.y = -Math.PI * (1 - turn) + 0.05;
          burn(t, -2.58, 0.67);
          glow.position.set(-2.87, 2.1, -0.36);
          glow.intensity = 0.48 + turn * 0.54;
          light.position.set(-2.6, 0.58 + turn * 0.7, 0.67 - turn * 0.61);
          light.intensity *= 1 - turn * 0.47;
          for (const [i, p] of people.entries()) {
            const walk = smooth(-1, 4.2, t);
            place(
              p,
              [
                -1.42 - walk * 0.75 + i * 0.34,
                0.05 * Math.abs(Math.sin(walk * 21 + i)) * (1 - walk),
                i === 0 ? -0.69 : 0.6 + i * 0.15,
              ],
              Math.PI + (i === 0 ? -0.4 : 0.45),
            );
            p.wave(-1.3, -1.3 + 0.46 * turn);
          }
          set.look(
            [
              0.86 - 0.75 * near - 2.34 * close,
              0.73 + near * 0.32 + close * 0.31,
              0.29 - 0.53 * near + 0.25 * close,
            ],
            [-3.55, 1.38 - turn * 0.08, 0],
            49 - 6 * close,
          );
          set.gloom(1);
          set.veil(GOLD, smooth(9, 9.6, t));
        },
      },
      {
        seconds: 7.4,
        show(t) {
          past(true);
          const gift = smooth(0.65, 2.15, t);
          const bow = smooth(1.7, 3.35, t);
          const fear = smooth(3.9, 5.55, t);
          const leave = smooth(5.5, 7.4, t);
          burn(t, -1, 0.36);
          place(
            man,
            [-1.88 - leave * 0.62, 0.05 * Math.abs(Math.sin(leave * Math.PI * 3)), leave * 0.78],
            Math.PI - 0.39 - fear * 2.61 + leave * 2.47,
          );
          man.arm.rotation.z = -1.24 + 1.6 * gift * (1 - fear);
          spark.material.opacity = gift * (1 - fear);
          man.head.rotation.z = 0.12 * gift - 0.46 * fear;
          place(dino, [-3.63, 0, -0.52], 0.2);
          dino.pose({ neck: -0.14 - 0.43 * bow, head: -0.12 * bow });
          dino.stand();
          place(small, [-2.95, 0, 0.45], -0.44);
          small.pose({ neck: -0.45 * bow });
          small.stand();
          for (const [i, p] of people.entries()) {
            place(
              p,
              [
                0.04 - i * 0.34 + fear * (0.44 + i * 0.1),
                0.06 * Math.abs(Math.sin(fear * Math.PI * 3)),
                0.28 - i * 0.62,
              ],
              Math.PI + i * 0.13,
            );
            p.wave(-1.2 + fear * 1.75, -1.2 + fear * 1.5);
          }
          set.look(
            [-1.27 + 0.48 * fear, 1.13, 2.83 + 0.84 * fear],
            [-2.1 + 1.04 * fear, 0.52, 0],
            45,
          );
          set.gloom(1);
          glow.color.setHex(GOLD);
          glow.position.set(-2.39, 0.7, 0.23);
          glow.intensity = gift * (1 - fear) * 1.6;
          if (t < 1) set.veil(GOLD, 1 - smooth(0, 1, t));
          else set.veil(NIGHT, smooth(6.7, 7.4, t));
        },
      },
      {
        seconds: 7.5,
        show(t) {
          past(true);
          const walk = smooth(-1, 3.6, t);
          const rise = smooth(2.3, 4.2, t);
          const rush = smooth(5.4, 7.34, t);
          skull.visible = true;
          skull.position.set(
            -5.84 + 0.76 * rise + 2.32 * rush,
            -1 + 1.73 * rise + 0.05 * Math.sin(t * 2),
            0,
          );
          skull.rotation.set(
            0.07 * Math.sin(t),
            0.93 - 0.52 * rise - 0.41 * rush,
            0.32 * (rise - 1) - 0.22 * rise,
          );
          glow.position.copy(skull.position);
          glow.position.x += 0.47;
          glow.position.y += 0.42;
          glow.intensity = rise * 0.45;
          set.look(
            [-0.37 - 2.33 * walk, 0.66 + 0.047 * Math.sin(23 * walk), 0.1 * (1 - walk)],
            [-5, 0.22 + rise * 0.84, 0],
            53,
            0.08 * rush,
          );
          set.gloom(1);
          set.veil(NIGHT, 1 - smooth(0, 0.85, t) + smooth(6.48, 7.07, t));
        },
      },
      {
        seconds: 4.5,
        show(t) {
          shade.visible = false;
          set.fly([-3.5, 1, 0.2], [3, 0.7, 0], 50, smooth(0.1, 4, t));
          set.veil(NIGHT, 1 - smooth(0, 1.2, t));
        },
      },
    ],
    lines: [
      { from: 1.2, to: 4.4, text: 'Somebody had built our home again.' },
      { from: 5.4, to: 8.6, text: 'We knew his name.' },
      { from: 10.8, to: 13.6, text: 'He could speak with them.' },
      { from: 14.1, to: 16.7, text: 'We were afraid of him.' },
      { from: 20, to: 23.3, text: 'Something else was not.' },
      { from: 25.8, to: 29, text: 'The Hollow', title: true },
    ],
  });
}

/** Cool shadows at the edge of the frame keep the fire and the eyes in focus. */
function nightfall() {
  const shade = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 at;
      void main(){at=position.xy;gl_Position=vec4(at,0.,1.);}
    `,
      fragmentShader: `
      varying vec2 at;
      void main(){
        float shadow=smoothstep(.22,1.45,length(at));
        gl_FragColor=vec4(.008,.003,.045,.1+.78*shadow);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  shade.frustumCulled = false;
  shade.renderOrder = 0.5;
  return shade;
}
