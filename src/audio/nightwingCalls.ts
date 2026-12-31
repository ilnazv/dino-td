import { sound, voice, weight } from './bossSounds';

/** A long, wavering cry with a whistle at the top. */
function cry(pitch: string) {
  return voice({
    pitch,
    loud: '0:0 0.12:0.6 0.3:1 0.9:0.8 1.45:0',
    chest: '0:240 0.4:310 1.4:180',
    throat: '0:650 0.45:1200 1.4:540',
    mouth: '0:1800 0.45:2800 1.4:1500',
    rough: 0.27,
    breath: 0.55,
    drive: 5,
    flutter: ['0:6 0.7:10 1.4:6', 0.45],
  });
}

export const arrives = sound(2.4, 0.13, cry('0:110 0.3:220 0.7:310 1.4:185'));
export const defeats = [
  '0:240 0.4:310 1.2:84',
  '0:185 0.3:290 0.75:150 1.4:65',
  '0:310 0.5:210 0.7:245 1.4:72',
].map((pitch) => sound(2.4, 0.13, cry(pitch), weight(0.7, 0.8)));
