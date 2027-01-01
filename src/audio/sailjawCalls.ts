import type { Rng } from '../sim/rng';
import { scene } from './bossStudio';
import { SAMPLE_RATE } from './mix';
import { drive, filter, shape, slowly } from './studio/studio';
import { creak, splash } from './studio/water';
import { breath, footfall, growl } from './studio/wild';
import { rise, TURN } from './waves';

/** Air forced through the sail. A low bellow pulses underneath the torn edges of the voice.
 * Crossing the waterline uncovers the higher frequencies, or muffles them as he sinks. */
function bellow(seconds: number, pitch: string, waterline: string, rng: Rng) {
  const hz = slowly(pitch);
  let turn = 0;
  const throat = growl(
    seconds,
    {
      pitch,
      throat: '0:122 0.42:240 1.14:170 2:112',
      mouth: '0:330 0.53:720 1.5:460 2.4:290',
      rough: 0.79,
      under: 0.36,
      breath: 0.33,
      flutter: 24,
    },
    rng,
  );
  const chest = shape(drive(throat, 10), (v, t) => {
    turn += (TURN * hz(t) * (1 + 0.05 * Math.sin(TURN * 5.2 * t))) / SAMPLE_RATE;
    const pulse = 0.78 + 0.22 * Math.sin(TURN * (3.3 * t + 1.7 * t * t));
    const rumble = Math.tanh(1.7 * Math.sin(turn) + 0.68 * Math.sin(2 * turn + 0.6));
    return rise(t, 0.07) * rise(seconds - t, 0.46) * pulse * (v + 0.54 * rumble);
  });
  return filter(chest, 'low', slowly(waterline));
}

export const arrives = scene(3.2, (desk, rng) => {
  desk.lay(splash(1.35, 1, rng), { at: 0, gain: 0.35, pan: -0.41 });
  desk.lay(
    bellow(
      2.49,
      '0:37 0.57:49 0.76:81 1:64 1.37:71 1.98:38 2.49:29',
      '0:145 0.58:270 0.77:2700 1.8:1300 2.4:440',
      rng,
    ),
    { at: 0.09, gain: 0.16, hall: 0.6 },
  );
  desk.lay(creak(0.75, rng), { at: 0.65, gain: 0.23, pan: 0.18 });
  desk.lay(breath(1.04, 590, rng), { at: 1.75, gain: 0.35, pan: 0.32 });
});

export const roars = scene(3.6, (desk, rng) => {
  desk.lay(
    bellow(
      2.52,
      '0:47 0.27:96 0.46:73 0.85:86 1.51:59 2.45:32',
      '0:530 0.23:3500 1.6:1800 2.3:330',
      rng,
    ),
    { at: 0, gain: 0.25, hall: 0.62 },
  );
  desk.lay(footfall(1, rng), { at: 0.92, gain: 0.29, hall: 0.52 });
  desk.lay(splash(2.25, 1, rng), { at: 0.81, gain: 0.46, pan: -0.62 });
  desk.lay(splash(1.88, 0.47, rng), { at: 1.48, gain: 0.35, pan: 0.62 });
});

function sink(pitch: string, land: number) {
  return scene(3.2, (desk, rng) => {
    desk.lay(bellow(land + 0.7, pitch, `0:3100 ${land - 0.18}:1200 ${land}:210 2.8:110`, rng), {
      at: 0,
      gain: 0.245,
      hall: 0.52,
    });
    desk.lay(creak(0.85, rng), { at: land - 0.84, gain: 0.34, pan: -0.29 });
    desk.lay(footfall(1, rng), { at: land, gain: 0.31, hall: 0.46 });
    desk.lay(splash(1.49, 1, rng), { at: land - 0.16, gain: 0.44, pan: 0.26 });
    desk.lay(splash(0.8, 0.36, rng), { at: land + 0.48, gain: 0.22, pan: -0.39 });
  });
}

export const defeats = [
  sink('0:92 0.48:65 0.74:71 1.47:29 2.6:24', 1.47),
  sink('0:49 0.4:103 0.68:54 1.23:39 1.9:27', 1.22),
  sink('0:72 0.26:49 0.79:82 1.46:41 2.3:28', 1.81),
];
