import type { Rng } from '../sim/rng';
import { cracks, sound, voice, wet } from './bossSounds';
import { scene } from './bossStudio';
import { SAMPLE_RATE } from './mix';
import { drive, shape } from './studio/studio';
import { breath, footfall, growl } from './studio/wild';
import { rise, TURN } from './waves';

/** A harsh double voice. The high register breaks into a rattling croak as the beak closes. */
function cry(seconds: number, pitch: string, rng: Rng) {
  const upper = growl(
    seconds,
    {
      pitch,
      throat: '0:505 0.12:1079 0.42:835 1.4:461',
      mouth: '0:1479 0.18:2523 0.68:1827 1.4:853',
      rough: 0.45,
      under: 0.58,
      breath: 0.2,
      flutter: 34,
    },
    rng,
  );
  const lower = growl(
    seconds,
    {
      pitch: '0:70 0.15:120 0.4:91 1.4:44',
      throat: '0:213 0.2:452 1.4:157',
      mouth: '0:618 0.35:1027 1.4:444',
      rough: 0.94,
      under: 0.73,
      breath: 0.33,
      flutter: 19,
    },
    rng,
  );
  const rasp = drive(lower, 7);
  return shape(drive(upper, 6), (v, t) => {
    const open = rise(t, 0.035) * rise(seconds - t, seconds * 0.41);
    const rattle = 1 - 0.43 * (t / seconds) * (1 + Math.sin(TURN * (19 * t - 4 * t * t)));
    return open * rattle * (0.96 * v + 1.08 * (rasp[Math.round(t * SAMPLE_RATE)] ?? 0));
  });
}

export const arrives = scene(3.1, (desk, rng) => {
  for (const at of [0, 0.46]) {
    desk.lay(footfall(1, rng), { at, gain: 0.21, hall: 0.6 });
    desk.lay(cry(0.28, '0:260 0.065:365 0.21:91', rng), {
      at: at + 0.035,
      gain: 0.16,
      pan: at - 0.23,
      hall: 0.45,
    });
  }
  desk.lay(breath(0.45, 1650, rng), { at: 0.69, gain: 0.31 });
  desk.lay(cry(1.64, '0:152 0.13:353 0.31:483 0.46:328 0.64:404 1:228 1.64:71', rng), {
    at: 1.04,
    gain: 0.25,
    hall: 0.57,
  });
});

export const screams = scene(2.3, (desk, rng) => {
  desk.lay(cry(0.37, '0:185 0.09:479 0.37:244', rng), { at: 0, gain: 0.155, pan: -0.17 });
  desk.lay(cry(1.38, '0:227 0.1:512 0.27:437 0.44:492 0.75:332 1.38:113', rng), {
    at: 0.42,
    gain: 0.155,
    hall: 0.62,
  });
  desk.lay(breath(0.68, 1850, rng), { at: 1.22, gain: 0.29, pan: 0.24 });
});

function fall(pitch: string, land: number) {
  return scene(2.9, (desk, rng) => {
    desk.lay(cry(land, pitch, rng), { at: 0, gain: 0.37, hall: 0.48 });
    desk.lay(footfall(1, rng), { at: land - 0.12, gain: 0.37, hall: 0.52 });
    desk.lay(footfall(0.65, rng), { at: land + 0.08, gain: 0.21, pan: 0.37 });
    desk.lay(cry(0.49, '0:138 0.14:104 0.49:58', rng), { at: land + 0.14, gain: 0.17 });
    desk.lay(breath(0.86, 820, rng), { at: land, gain: 0.42, pan: 0.21 });
  });
}

export const defeats = [
  fall('0:441 0.25:319 0.55:357 1.2:72', 1.22),
  fall('0:177 0.18:412 0.34:517 0.7:214 1.6:77', 1.65),
  fall('0:319 0.21:227 0.29:388 0.42:268 0.53:328 1.3:54', 1.43),
];
const torn = {
  chest: '0:210 3:180',
  throat: '0:900 0.3:1250 2:800',
  mouth: '0:2300 0.3:2900 2:1900',
};

/** She croaks as she presses, and something wet slaps down. */
export const lays = sound(
  2.1,
  0.13,
  voice({
    ...torn,
    throat: '0:600 1.3:480',
    mouth: '0:1700 1.3:1400',
    pitch: '0:88 0.7:104 1.3:66',
    loud: '0:0 0.15:0.6 0.9:0.6 1.35:0',
    rough: 0.95,
    breath: 0.9,
    drive: 4,
    under: 0.8,
    flutter: ['0:9 1.3:14', 0.95],
  }),
  wet(0.8, 0.6),
);

/** Shells break all over a pile. */
export const hatch = sound(0.7, 0.17, cracks([0, 0.07, 0.19, 0.26, 0.31, 0.42], 0.9));
