import * as T from "three";
// Cross-hatch I, Copyright (c) 2020 thespite, MIT. Full notice in public/assets/LICENSE-sketch.txt.
// https://github.com/spite/sketch/blob/master/cross-hatch-i/crossHatchMaterial.js
export const defaults = {
  coverage: 0.31,
  spacing: 6.3,
  width: 0.39,
  angle: 2,
  cross: 0.52,
  ink: "#21190f",
  paper: "#d8c7ac",
  outline: 1.5,
  fade: 0,
  grain: 1,
  clothMotion: 0.9,
  fieldMotion: 0.92,
  cloudMotion: 1,
  low: 0.4,
  high: 1.0,
  threshold: 0.94,
  e: 0.0,
};
export const state = { ...defaults };
export const un = Object.fromEntries(
  Object.entries(defaults).map(([k, v]) => [
    "u_" + k,
    { value: typeof v === "string" ? new T.Color(v) : v },
  ]),
);
export function set(k, v) {
  state[k] = v;
  if (typeof v === "string") un["u_" + k].value.set(v);
  else un["u_" + k].value = v;
}
export const portraitView = { value: 0 };
export const portraitScale = { value: 1 };
export const clock = { value: 0 },
  sunClock = { value: 0 };
export const noise = new T.TextureLoader().load("./assets/noise.png");
noise.wrapS = noise.wrapT = T.RepeatWrapping;
noise.minFilter = T.LinearFilter;
noise.generateMipmaps = false;
export const paperTexture = new T.TextureLoader().load(
  "./assets/craft-light.webp",
);
paperTexture.wrapS = paperTexture.wrapT = T.MirroredRepeatWrapping;
export const extra = {
  size: 1,
  stride: 1,
  gap: 1,
  depth: 1,
  life: 8,
  speed: 1,
  direction: 20,
  chip: 1,
  scale: 1,
  cut: 1,
  wear: 1,
  reveal: 1,
  density: 1,
  start: 0.19,
  end: 0.44,
  layers: 1.14,
  relief: 1.08,
  flow: 1,
  cloudSpeed: 1,
  wind: 0,
  horizontal: 1,
  vertical: 1,
  scroll: 1,
  damping: 7,
  track: 1,
};
Object.assign(defaults, extra);
for (const [k, v] of Object.entries(extra)) {
  un["u_" + k] = { value: v };
  set(k, v);
}
