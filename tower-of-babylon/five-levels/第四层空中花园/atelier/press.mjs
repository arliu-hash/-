// Colours here, like both game targets, are display RGB. Shared by the two Vite roots.
// A style file contains data only. Never apply arbitrary shader or uniform names from disk.
export const initialPalette = (level) => (level === 4 ? 'meadow' : 'garden')
export const presets = {
  garden: {
    title: '晴岚',
    sky: '#78bee9',
    horizon: '#ffe2d0',
    shadow: '#9c456d',
    light: '#ffca84',
    paper: '#fff3d9',
    ink: '#271b32',
    saturation: 112,
    warmth: 56,
    shadowMix: 62,
    cloud: 48,
  },
  dune: {
    title: '赤沙',
    sky: '#98bcea',
    horizon: '#f6d1db',
    shadow: '#930839',
    light: '#ff9932',
    paper: '#ffeecf',
    ink: '#281320',
    saturation: 130,
    warmth: 84,
    shadowMix: 92,
    cloud: 58,
    hatch: 72,
    angle: 3,
  },
  honey: {
    title: '日落',
    sky: '#ec9064',
    horizon: '#ffe79b',
    shadow: '#94214f',
    light: '#ffb229',
    paper: '#fff1b8',
    ink: '#361529',
    saturation: 109,
    warmth: 74,
    shadowMix: 75,
    cloud: 38,
    hatch: 51,
    angle: -8,
  },
  iris: {
    title: '暮蓝',
    sky: '#56589c',
    horizon: '#ffa7a1',
    shadow: '#413875',
    light: '#ffa795',
    paper: '#ffe7ca',
    ink: '#1f1633',
    saturation: 104,
    warmth: 64,
    shadowMix: 76,
    cloud: 47,
    hatch: 53,
    angle: 12,
    exposure: 94,
  },
  meadow: {
    title: '花野',
    sky: '#8dbbcb',
    horizon: '#f5dbd6',
    shadow: '#547583',
    light: '#f3e7c6',
    paper: '#fff9ea',
    ink: '#253044',
    saturation: 88,
    warmth: 39,
    exposure: 103,
    shadowMix: 72,
    strength: 84,
    weight: 75,
    contour: 32,
    cloud: 58,
    grain: 22,
    hatch: 41,
    cross: 28,
    density: 58,
    angle: -18,
    veil: 64,
  },
}
export const ranges = {
  weight: ['线宽', 0, 240, 5],
  strength: ['墨色浓度', 0, 100, 1],
  contour: ['转折线', 0, 100, 1],
  hatch: ['排线深浅', 0, 100, 1],
  density: ['排线密度', 15, 100, 1],
  angle: ['倾角', -90, 90, 1],
  cross: ['交叉排线', 0, 100, 1],
  grain: ['纸张颗粒', 0, 100, 1],
  saturation: ['饱和度', 0, 160, 1],
  exposure: ['明度', 65, 130, 1],
  warmth: ['受光着色', 0, 100, 1],
  shadowMix: ['阴影着色', 0, 100, 1],
  cutoff: ['明暗分界', 0, 100, 1],
  cloud: ['云量', 0, 100, 1],
  veil: ['远景雾色', 0, 100, 1],
  height: ['渐变高度', 0, 100, 1],
}
export const colors = {
  ink: '墨线',
  paper: '纸色',
  light: '受光',
  shadow: '暗面',
  sky: '天顶',
  horizon: '天际',
}
export function preset(id, level) {
  const { title, ...style } = presets[id] || presets.garden
  return {
    weight: 85,
    strength: 84,
    contour: 44,
    hatch: 68,
    density: 66,
    angle: 4,
    cross: 53,
    grain: 13,
    exposure: 100,
    cutoff: 50,
    veil: 42,
    height: 50,
    ...style,
    ...(level === 6 && id === 'garden'
      ? {
          sky: '#889fdf',
          horizon: '#fed0ca',
          shadow: '#ab365e',
          light: '#ffc46b',
          warmth: 60,
          shadowMix: 69,
        }
      : {}),
  }
}
export function validate(data) {
  if (!data || typeof data !== 'object') throw Error('无效的配色数据')
  const style = {}
  for (const [key, [, min, max]] of Object.entries(ranges)) {
    const value = data[key]
    if (!Number.isFinite(value) || value < min || value > max) throw Error('参数越界 ' + key)
    style[key] = value
  }
  for (const key of Object.keys(colors)) {
    if (typeof data[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(data[key]))
      throw Error('颜色无效 ' + key)
    style[key] = data[key]
  }
  return style
}
export function unpack(json) {
  const data = JSON.parse(json)
  if (data.format !== 'babylon-ink/1') throw Error('请选择巴别塔配色文件')
  return validate(data.style)
}
export const pack = (style) =>
  JSON.stringify({ format: 'babylon-ink/1', style: validate(style) }, null, 2)
export function applyStyle(u, style) {
  const s = validate(style)
  for (const k of Object.keys(colors)) {
    const v = parseInt(s[k].slice(1), 16)
    u['bp_' + k].value.set((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255)
  }
  for (const k of Object.keys(ranges)) u['bp_' + k].value = s[k] / 100
  const a = (s.angle * Math.PI) / 180
  u.bp_axis.value.set(-Math.sin(a), Math.cos(a))
}
export function printUniforms(T, level) {
  const u = {
    bp_active: { value: 1 },
    bp_xr: { value: 0 },
    bp_axis: { value: new T.Vector2() },
    bp_proof: { value: 0 },
  }
  for (const k of Object.keys(colors)) u['bp_' + k] = { value: new T.Vector3() }
  for (const k of Object.keys(ranges)) u['bp_' + k] = { value: 0 }
  applyStyle(u, preset(initialPalette(level), level))
  return u
}

export const paletteGLSL = `
uniform vec3 bp_ink,bp_paper,bp_shadow,bp_light,bp_sky,bp_horizon;
uniform float bp_active,bp_strength,bp_contour,bp_weight,bp_grain,bp_hatch,bp_density,bp_cross;
uniform float bp_exposure,bp_saturation,bp_warmth,bp_shadowMix,bp_cutoff,bp_cloud,bp_veil,bp_height,bp_xr,bp_proof;
uniform vec2 bp_axis;
float tone(vec3 c){return dot(c,vec3(.24,.66,.10));}
float seed2(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1099,.1173)); v+=dot(v,v.yzx+19.19);
  return fract((v.x+v.z)*v.y);
}
float pulp(vec2 p){
  vec2 v=fract(p),a=floor(p);v=v*v*(3.-2.*v);
  return mix(mix(seed2(a),seed2(a+vec2(1,0)),v.x),mix(seed2(a+vec2(0,1)),seed2(a+1.),v.x),v.y);
}
vec3 proofs(vec3 c) {
  c=mix(vec3(tone(c)),c,bp_saturation);
  return clamp(c*bp_exposure*mix(vec3(1.),bp_paper,.24)+.012*bp_paper,0.,1.);
}
`

// Flat pigments, coloured cast shadows, a warm half-tone. Cast shadows and glints
// still come from the game. Tint palest stone most, preserving the NPCs' clothing.
export const washes =
  paletteGLSL +
  `
vec3 wash(vec3 c,vec3 albedo,float light,float coverage) {
  float pivot=.11+.62*bp_cutoff;
  float lit=smoothstep(pivot-.035,pivot+.035,light);
  float halfTone=smoothstep(pivot-.29,pivot-.22,light);
  float y=tone(albedo);
  float stone=smoothstep(.52,.85,y)*(1.-smoothstep(.10,.49,abs(albedo.r-albedo.b)));
  vec3 base=mix(c,albedo,.27);
  vec3 warm=mix(base,base*bp_light*vec3(1.14,1.04,.99),bp_warmth*(.55+.45*stone));
  vec3 cool=mix(c,albedo*(.255+.63*bp_shadow)+bp_shadow*(.27+.19*y),bp_shadowMix);
  vec3 shade=mix(cool,mix(warm,cool,.56),halfTone*.86);
  return mix(c,mix(shade,warm,lit),coverage);
}
vec3 finishInk(vec3 c,vec3 n,vec3 world,float night){
  c=proofs(c);
  // Stereo: avoid eye-dependent screen stripes and a second eye-buffer pass.
  if(bp_xr>.5){
    float rim=abs(dot(n,normalize(cameraPosition-world)));
    float edge=1.-smoothstep(.008,.018+.15*bp_weight,rim);
    vec2 q=vec2(world.x+.73*world.z,world.y-.38*world.z);
    float t=dot(q,bp_axis)*(14.+48.*bp_density);
    float aa=fwidth(t);
    float line=(1.-smoothstep(.045,.12+aa,abs(fract(t)-.5)))*(1.-smoothstep(.13,.52,aa));
    float hatch=line*bp_hatch*(1.-smoothstep(.27,.68,tone(c)))*.68;
    c=mix(c,bp_ink,max(hatch,edge*bp_strength*step(.01,bp_weight))*(1.-.34*night));
  }
  return c;
}
vec3 atmosphere(vec3 c,float dist,float night){
  float m=1.-exp(-max(0.,dist-8.)*.042*bp_veil);
  return mix(c,mix(bp_horizon,vec3(.27,.23,.50),night),m*.72);
}
`

// A continuous sky on the unit sphere. The ink around the flat wisps is drawn
// here as they have no depth. The star field and horizon banks stay in the level.
export const heavens =
  paletteGLSL +
  `
vec3 blueHour(vec3 d,float tick,float dusk,float night){
  float h=smoothstep(-.15,.28+.52*bp_height,d.y);
  vec3 zenith=mix(bp_sky,vec3(.64,.32,.61),dusk*.72);
  vec3 horizon=mix(bp_horizon,vec3(1.,.56,.29),dusk*.89);
  vec3 day=mix(horizon,zenith,pow(h,.65));
  vec3 result=mix(day,mix(vec3(.48,.34,.58),vec3(.036,.062,.21),smoothstep(-.15,.28,d.y)),night);
  vec2 p=d.xz/max(.06,d.y+.132)*vec2(1.91,6.5)+vec2(.019*tick,17.);
  float k=pulp(p)*.69+.23*pulp(p*2.35)+.08*pulp(p*6.1);
  float limit=.94-.36*bp_cloud;
  float fw=clamp(fwidth(k),.004,.055);
  float shape=smoothstep(limit-fw*.52,limit+fw*.52,k);
  vec3 cloud=mix(bp_paper,vec3(1.),.43)*(1.-night*.57);
  cloud=mix(cloud,vec3(.53,.46,.72),night*.58);
  float edge=1.-smoothstep(.0,fw*(.52+.70*bp_weight),abs(k-limit));
  cloud=mix(cloud,bp_ink,edge*.77*bp_strength*min(1.,bp_weight*2.));
  float opacity=smoothstep(.005,.10,d.y)*smoothstep(.0,.10,bp_cloud);
  return proofs(mix(result,cloud,opacity*max(shape,edge*.42*bp_strength*min(1.,bp_weight*2.))));
}
`
