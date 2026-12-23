const TRANSPARENT = 255;
const CLEAR = 256;
const END = 257;

/**
 * Writes an endlessly looping GIF. It keeps the 255 most common colours, which is plenty for flat shading.
 *
 * @param {Uint8Array[]} frames RGBA pixels of each frame
 * @param {number} width
 * @param {number} height
 * @param {number} delay hundredths of a second per frame
 */
export function encodeGif(frames, width, height, delay) {
  const { palette, nearest } = choosePalette(frames);
  const out = [];
  const short = (n) => out.push(n & 255, n >> 8);
  out.push(...Buffer.from('GIF89a'));
  short(width);
  short(height);
  out.push(0xf7, 0, 0, ...palette.flat());
  out.push(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);

  let previous = null;
  for (const frame of frames) {
    const pixels = Uint8Array.from({ length: width * height }, (_, i) =>
      nearest(frame[i * 4], frame[i * 4 + 1], frame[i * 4 + 2]),
    );
    // Pixels that did not change are left see-through, which makes the file much smaller.
    const changed = pixels.map((color, i) => (color === previous?.[i] ? TRANSPARENT : color));
    previous = pixels;
    out.push(0x21, 0xf9, 4, 0b101);
    short(delay);
    out.push(TRANSPARENT, 0, 0x2c, 0, 0, 0, 0);
    short(width);
    short(height);
    out.push(0, 8);
    const bytes = compress(changed);
    for (let i = 0; i < bytes.length; i += 255) {
      const block = bytes.slice(i, i + 255);
      out.push(block.length, ...block);
    }
    out.push(0);
  }
  out.push(0x3b);
  return Buffer.from(out);
}

function choosePalette(frames) {
  const keyOf = (r, g, b) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  const groups = new Map();
  for (const frame of frames) {
    for (let i = 0; i < frame.length; i += 4) {
      const key = keyOf(frame[i], frame[i + 1], frame[i + 2]);
      let group = groups.get(key);
      if (!group) {
        group = { count: 0, sum: [0, 0, 0] };
        groups.set(key, group);
      }
      group.count++;
      for (let c = 0; c < 3; c++) group.sum[c] += frame[i + c];
    }
  }
  const colors = [...groups.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, TRANSPARENT)
    .map(({ count, sum }) => sum.map((total) => Math.round(total / count)));
  const palette = Array.from({ length: 256 }, (_, i) => colors[i] ?? [0, 0, 0]);

  const known = new Map();
  const nearest = (r, g, b) => {
    const key = keyOf(r, g, b);
    let best = known.get(key);
    if (best === undefined) {
      const distances = colors.map((c) => (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2);
      best = distances.indexOf(Math.min(...distances));
      known.set(key, best);
    }
    return best;
  };
  return { palette, nearest };
}

/** The LZW compression that GIF uses, for 8-bit pixels. */
function compress(pixels) {
  const bytes = [];
  let bits = 0;
  let bitCount = 0;
  let table = new Map();
  let next = END + 1;
  let size = 9;
  const write = (code) => {
    bits |= code << bitCount;
    bitCount += size;
    for (; bitCount >= 8; bitCount -= 8) {
      bytes.push(bits & 255);
      bits >>>= 8;
    }
  };

  write(CLEAR);
  let run = pixels[0];
  for (const pixel of pixels.subarray(1)) {
    const key = (run << 8) | pixel;
    const longer = table.get(key);
    if (longer !== undefined) {
      run = longer;
      continue;
    }
    write(run);
    if (next < 4096) {
      table.set(key, next);
      if (next === 1 << size) size++;
      next++;
    } else {
      write(CLEAR);
      table = new Map();
      next = END + 1;
      size = 9;
    }
    run = pixel;
  }
  write(run);
  write(END);
  if (bitCount > 0) bytes.push(bits & 255);
  return bytes;
}
