import * as T from "three";

// Upper edge of the opaque sand, in the 1456 × 816 reference frame.
// Each entry is the first fully covered row for an 8 px span of 12_ground.png
// (source alpha >= 210). The extended WebP includes colour bleed above it.
const sand = [
  225,225,226,226,226,226,226,226,226,225,224,224,223,223,224,224,225,225,
  226,225,226,226,226,226,226,226,226,226,226,226,226,226,226,226,226,226,
  226,226,226,226,226,226,226,226,227,227,227,227,227,227,227,227,227,228,
  230,231,231,232,232,232,233,233,233,234,234,235,236,237,238,238,238,237,
  236,236,235,236,236,238,239,239,240,241,241,242,241,241,240,241,241,242,
  242,242,242,241,240,240,241,241,243,244,244,244,244,244,244,244,245,245,
  245,246,246,246,246,247,247,247,247,246,246,246,246,246,246,246,246,246,
  246,247,247,247,247,247,247,248,249,249,250,250,251,251,252,252,252,253,
  253,253,253,253,253,253,253,252,252,252,251,251,251,250,250,250,250,250,
  250,250,250,250,250,250,250,250,249,249,249,249,249,249,249,248,248,248,
  248,248,
];

// Three's alphaMap uses the green channel. Store just the transition rows.
// The two clamped borders extend the empty sky and solid road indefinitely.
export function groundEdge(map) {
  const {width,height} = map.image;
  const top = 218, rows = 40, padding = (width - 1456) / 2;
  const pixels = new Uint8Array(width * rows * 2);
  for (let x = 0; x < width; x++) {
    const s = T.MathUtils.clamp((x + .5 - padding) / 8 - .5, 0, sand.length - 1);
    const i = Math.floor(s);
    const edge = T.MathUtils.lerp(sand[i], sand[Math.ceil(s)], s - i);
    for (let y = 0; y < rows; y++) {
      // Keep one texel clear of the contaminated filter footprint.
      pixels[2 * (y * width + x) + 1] = 255 * T.MathUtils.clamp(top + y - edge, 0, 1);
    }
  }
  const mask = new T.DataTexture(pixels, width, rows, T.RGFormat);
  mask.minFilter = mask.magFilter = T.LinearFilter;
  mask.wrapS = map.wrapS;
  mask.repeat.y = -height / rows;
  mask.offset.y = (height - top) / rows;
  mask.needsUpdate = true;
  return mask;
}
