import * as T from "three";
import { fieldPrint } from "./field.js";
import { skyPrint } from "./sky.js";
// Cross-hatch I, Copyright (c) 2020 thespite, MIT. Full notice in public/assets/LICENSE-sketch.txt.
// https://github.com/spite/sketch/blob/master/cross-hatch-i/crossHatchMaterial.js
export const defaults = {
  coverage: 0.42,
  spacing: 7.3,
  width: 0.39,
  angle: 12,
  cross: 0.52,
  ink: "#21190f",
  paper: "#d8c7ac",
  outline: 1.5,
  fade: 0.35,
  grain: 1,
  clothMotion: 0.90,
  fieldMotion: 0.65,
  cloudMotion: 0.86,
  low: 0.40,
  high: 1.0,
  threshold: 0.94,
  e: 0.0,
};
export const state = { ...defaults };
const un = Object.fromEntries(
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
export const portraitView = {value:0};
export const portraitScale = {value:1};
export const clock = { value: 0 },
  sunClock = { value: 0 };
const noise = new T.TextureLoader().load("./assets/noise.png");
noise.wrapS = noise.wrapT = T.RepeatWrapping;
noise.minFilter = T.LinearFilter;
noise.generateMipmaps = false;
const paperTexture = new T.TextureLoader().load("./assets/craft-light.webp");
paperTexture.wrapS = paperTexture.wrapT = T.MirroredRepeatWrapping;
const wind = `
uniform float windTime,windKind,u_clothMotion,u_fieldMotion;
attribute float fabric;
vec3 bend(vec3 p,float w){
 float phase=windTime*2.65-p.z*11.-p.x*8.;
 float gust=.46+.54*pow(.5+.5*sin(windTime*1.47+.9),2.);
 vec3 flap=vec3(.048*sin(phase),.035*(.55+.45*cos(phase)),.043*sin(phase+.85));
 if(windKind>.95){
   // The free edge lifts after the fold has crossed the shoulder.
   float echo=phase*1.72-5.8*p.y+.66*sin(windTime*1.1);
   flap+=w*vec3(.004*sin(echo),.009*cos(echo),.007*sin(echo+.4));
   flap*=1.28*u_clothMotion;
 } else if(windKind>0. && windKind<.25){
   flap*=u_fieldMotion/.65;
 }
 return w*gust*flap*windKind;
}`;
function motion(s, kind) {
  // Depth-only and ink passes must read identical motion amplitudes.
  Object.assign(s.uniforms, {
    windTime: clock, windKind: { value: kind },
    u_clothMotion: un.u_clothMotion, u_fieldMotion: un.u_fieldMotion
  });
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\n" + wind)
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed+=bend(position,fabric);",
    );
}
export function depthMaterial(kind) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  m.onBeforeCompile = (s) => motion(s, kind);
  return m;
}
// A subpixel back-face shell traces silhouettes and existing openings.
export function silhouette(kind, pixelsPerUnit, maskOnly = false) {
  return new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      ...un,
      windTime: clock,
      windKind: { value: kind },
      pixelsPerUnit: { value: pixelsPerUnit },
      portraitView,
    },
    vertexShader:
      wind +
      `
      #include <skinning_pars_vertex>
      uniform float u_outline, pixelsPerUnit, portraitView;
      void main(){
        float pressure=1.;
        if(portraitView>.5){
          float arc=dot(position,vec3(143.,211.,-168.));
          pressure=1.24+.19*sin(arc)+.09*sin(2.7*arc);
        }
        #ifdef USE_SKINNING
          // Vary nib pressure along the moving sandal, in its bind pose.
          float stroke = dot(position,vec3(118.,187.,-209.));
          pressure = 1.43+.29*sin(stroke)+.17*sin(2.67*stroke+.7);
        #endif
        vec3 transformed=position+bend(position,fabric)+normal*(u_outline*.95*pressure/pixelsPerUnit);
        #include <skinbase_vertex>
        #include <skinning_vertex>
        gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
      }`,
    fragmentShader: `
      uniform vec3 u_ink,u_paper;
      uniform float u_outline;
      void main(){
        if(u_outline<=0.)discard;
        gl_FragColor=vec4(${maskOnly ? 'vec3(0.)' : 'mix(u_ink,u_paper,.045)'},1.);
        #include <colorspace_fragment>
      }`,
  });
}
const hatch = `
uniform sampler2D hashTex, paperTexture;
uniform float portraitScale;
uniform float u_fieldMotion,u_cloudMotion;
uniform vec3 u_ink,u_paper;
uniform float portraitView,landscapeInk,u_coverage,u_spacing,u_width,u_angle,u_cross,u_outline,u_fade,u_grain,u_low,u_high,u_threshold,u_e,printScale,depthFade,mode,cloudTime;
varying vec3 rest,restN,afterBend,beforeView;varying vec2 plateUV;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
mat2 rotateInk(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// Cross-hatch I (spite/sketch): the minimum of alternating anisotropic
// noise samples creates the broken ink marks. Coordinates stay on the surface.
float hatchField(vec2 p, float strength, float crossWeight) {
  p *= .023 / u_spacing;
  float rz = 1.;
  for (int i = 0; i < 10; i++) {
    float g = texture2D(hashTex, vec2(.025,.5) * p).r;
    g = smoothstep(-strength*.1, 2.3-strength*.1, g);
    float weight = (i % 2 == 0) ? 1. : crossWeight;
    rz = min(rz, 1.-weight*g);
    p = (p.yx+.07)*1.2;
    if (float(i)>strength) break;
  }
  return rz*1.05;
}
float texh(vec2 p,float level) {
  return hatchField(rotateInk(radians(u_angle))*p,level,u_cross);
}
float texcube(vec3 p, vec3 n, float strength) {
  return dot(vec3(texh(p.yz,strength), texh(p.zx,strength), texh(p.xy,strength)),n*n);
}
float inkMask(float line) {
  // Finite antialiasing at e=0; larger e softens the threshold as in the demo.
  float feather = max(u_e,clamp(fwidth(line)*.24,.008,.065));
  float cutoff = .50 + (u_width-.39)*.32 + (u_threshold-.94)*.16;
  float primary = 1.-smoothstep(cutoff-feather,cutoff+feather,line);
  float highlight = smoothstep(cutoff-feather,cutoff+feather,clamp(line-u_threshold,0.,1.));
  return primary*(1.-highlight);
}
float vapor(vec2 p) {
  vec2 grid=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return texture2D(hashTex,(grid+t+.5)/256.).r;
}
float strength(float darkness) {
  return 10.*smoothstep(u_low,u_high,darkness + (u_coverage*(1.+landscapeInk*(1./.42-1.))-.5)*.93);
}
// The stroke follows the undeformed surface. Soft breaks and changes of pressure
// stay in the same place on the paper as the head turns and the scarf moves.
float nibStroke(vec2 p, float width, float pressure) {
  float drag=vapor(p*vec2(.36,2.25));
  float phase=p.y+.16*(drag-.5)+.07*sin(p.x*1.12+p.y*.45);
  float aa=clamp(.5*fwidth(phase)+u_e,.012,.49);
  float weight=width*(.52+.74*drag+.36*pressure);
  float mark=1.-smoothstep(weight-aa,weight+aa,abs(fract(phase+.5)-.5));
  return mark*smoothstep(.14,.56,drag+.20*pressure);
}

float portraitInk(vec3 color, float localMean, vec3 worldN, float edge) {
  float value=lum(color);
  float key=dot(worldN,normalize(vec3(.73,.68,-.57)));
  float shadow=1.-smoothstep(-.35,.68,key);
  float contrast=localMean-value;
  float pigment=1.-smoothstep(.045,.74,value);
  // Work in the original head's coordinates, not a screen-space oval.
  // The GLB bakes much of the brow shadow into the colour texture.
  float side=rest.z-.014;
  float sockets=smoothstep(.892,.898,rest.y)*(1.-smoothstep(.908,.912,rest.y))
               *smoothstep(.052,.067,rest.x)*(1.-smoothstep(.028,.037,abs(side)));
  float beard=(1.-smoothstep(.043,.156,color.r-color.b))*(1.-smoothstep(.43,.60,value))
              *(1.-smoothstep(.869,.882,rest.y))*smoothstep(.022,.047,rest.x);

  vec2 surface=vec2(.20*rest.x-.98*rest.z,rest.y+.28*rest.x+.05*rest.z);
  vec2 point=surface*1420.*portraitScale;
  float tone=.57*pigment+.43*shadow;
  float scarf=smoothstep(.900,.923,rest.y)*smoothstep(.40,.68,value);
  float shade=strength(tone+.223+.137*beard-.24*sockets+.19*scarf)*.10;
  float pressure=inkMask(texh(point,shade*6.));
  vec2 p=rotateInk(radians(u_angle+21.))*point/u_spacing;
  float width=.069+.18*u_width;
  float stroke=nibStroke(p,width,pressure);
  float crossStroke=nibStroke(vec2(-p.y,p.x+.24*p.y),width*.76,pressure);
  float lines=stroke*smoothstep(.018,.51,shade)*(.88+.12*pressure);
  lines=max(lines,crossStroke*u_cross*smoothstep(.61,.97,shade));
  // Curve the individual strokes with the jaw. Break a few of them on
  // the sunlit cheek so each tuft still reads at the smaller frame size.
  float across=side*(1.+4.8*(rest.y-.838));
  vec2 whisker=rotateInk(radians(u_angle-12.))*vec2(surface.y,across+.003*sin(78.*rest.y+side*57.));
  vec2 strand=whisker*1500.*portraitScale/u_spacing;
  float hair=nibStroke(strand,width+.045*shade,pressure);
  hair*=smoothstep(.06,.44,shade+.12-contrast*2.2);
  lines=mix(lines,max(hair,lines*.48*smoothstep(.46,.97,shade)),beard);

  // Reserve broad ink for deep occlusion. Native creases and dark hairs
  // survive the two-colour resolve independently of the lit area.
  float deep=1.-smoothstep(.087,.167,value+key*.042);
  float accent=smoothstep(.017,.085,contrast);
  float tufts=smoothstep(.008,.053,contrast+.070*(.39-value));
  float mark=max(max(deep,accent),max(lines,tufts*beard));
  // Lift the painted-in darkness under the brow while retaining the
  // actual GLB pupils, lash line, eyebrows and bright slivers of sclera.
  float lid=1.-smoothstep(.051,.123,value-contrast*.45);
  float reflected=smoothstep(.026,.11,key)*smoothstep(.048,.16,value);
  lid*=1.-.55*reflected;
  // Cut a narrow paper plane where the brow turns back toward the lid.
  float fold=smoothstep(.072,.075,rest.x)*(1.-smoothstep(.081,.084,rest.x));
  float lash=1.-smoothstep(-.014,.040,value);
  lid=mix(lid,max(lash,.63*stroke),fold);
  float brow=smoothstep(.081,.085,rest.x)*(1.-smoothstep(.152,.267,value));
  float eyeInk=max(max(lid,brow),max(.80*accent,lines*.52*shadow));
  mark=mix(mark,eyeInk,sockets);
  return max(edge*.39*u_outline,mark);
}
`;
export function material(map, mode, printScale, depthFade, windKind = 0, landscapeInk = 1, print = null) {
  if (mode === 2) print = fieldPrint;
  if (mode === 3) print = skyPrint(sunClock, un.u_cloudMotion);
  const m = new T.MeshStandardMaterial({
    map,
    roughness: 1,
    metalness: 0,
    side: T.DoubleSide,
    alphaTest: mode === 0 ? 0 : 0.29,
  });
  m.onBeforeCompile = (s) => {
    motion(s, windKind);
    Object.assign(s.uniforms, un, print?.uniforms, {
      landscapeInk: {value: landscapeInk},
      hashTex: { value: noise },
      paperTexture: {value: paperTexture},
      mode: { value: mode },
      printScale: { value: printScale },
      portraitView,
      portraitScale,
      depthFade: { value: depthFade },
      cloudTime: sunClock,
    });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 rest,restN,afterBend,beforeView;varying vec2 plateUV;",
      )
      .replace(
        "#include <project_vertex>",
        "rest=position;restN=normal;afterBend=(modelViewMatrix*vec4(transformed,1.)).xyz;beforeView=(modelViewMatrix*vec4(position,1.)).xyz;plateUV=uv;\n#include <project_vertex>",
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\n" + hatch + (print?.functions ?? ""))
      .replace("#include <map_fragment>", T.ShaderChunk.map_fragment.replace("texture2D( map, vMapUv )", `texture2D(map, mode==5. ? vMapUv + vec2(.0028*sin(vMapUv.y*43.+cloudTime*.48),.0045*sin(vMapUv.x*47.-cloudTime*.52)+.002*sin(vMapUv.x*96.+cloudTime*.31)) : vMapUv)`))
      .replace(
        "#include <shadowmap_pars_fragment>",
        "#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>",
      )
      .replace(
        "#include <normal_fragment_maps>",
        // Skinned normals already include the ankle and knee transforms.
        // Apply the extra derivative correction only to wind-blown cloth.
        print ? "#include <normal_fragment_maps>" : `#include <normal_fragment_maps>
    vec3 delta=cross(dFdx(afterBend),dFdy(afterBend))-cross(dFdx(beforeView),dFdy(beforeView));
    normal=normalize(normal+delta/max(length(cross(dFdx(beforeView),dFdy(beforeView))),.0000001));`,
      )
      .replace(
        "#include <opaque_fragment>",
        `
  // Ink thresholds use the original sRGB artwork even on a linear render target.
  vec3 source=sRGBTransferOETF(vec4(diffuseColor.rgb,1.)).rgb;
  float L=lum(source),shadow=getShadowMask(),d=1.-L;
  vec3 n=normalize(restN);
  float dark;
  ${print ? print.shade : `if(mode<.5){
   float light=clamp(dot(normal,directionalLights[0].direction),0.,1.);
   d=clamp(.70*(1.-L)+.51*(1.-light)+.24*(1.-shadow),0.,1.);
   float contour=1.-smoothstep(0.,.12*u_outline+.001,abs(dot(normal,normalize(vViewPosition))));
   if(portraitView>.5){
     // Keep fine native texture details when the portrait shrinks into its panel.
     float localMean=L;
     #ifdef USE_MAP
       vec3 localColor=texture2D(map,vMapUv,1.55).rgb;
       localMean=lum(sRGBTransferOETF(vec4(localColor,1.)).rgb);
     #endif
     dark=portraitInk(source,localMean,inverseTransformDirection(normal,viewMatrix),contour);
   } else {
     dark=max(inkMask(texcube(rest*printScale,n,strength(d))),contour*.40*u_outline);
     dark*=1.-.13*L*light;
   }
  } else {
   vec2 p=plateUV*vec2(1456.,816.);
   float edge=clamp(length(vec2(dFdx(L),dFdy(L)))*2.,0.,.44);
   float level=strength(d*1.43);
   float line=texh(p,level);
   dark=max(inkMask(line),min(.64,d*.24+edge*u_outline));
   if(mode==6.) {
     float facet=1.-smoothstep(.42,.83,L);
     dark=clamp(.46*facet+.42*inkMask(texh(p,strength(facet)))+.58*edge*u_outline+.18*(1.-shadow),0.,.94);
   }
  }
  if(mode==4.) {
    // The city shares the portrait's line art. The inset resolves its mask
    // after the perspective lookup. The wide view resolves just the wall.
    dark=max(.70*dark,1.-smoothstep(.54,.73,L));
    if(portraitView<.5) dark=step(.43,dark);
  }`}
  // Both close-ups use a coverage mask. Keep paper grain on the wide shot.
  if (${print?.maskOnly ? 'true' : 'portraitView>.5'}) {
    outgoingLight=vec3(1.-clamp(dark,0.,1.));
  } else {
    dark=clamp(dark*(1.-depthFade*u_fade*.54),0.,1.);
    float fiber=texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.739;
    float grain=texture2D(hashTex,gl_FragCoord.xy/256.).r-.5;
    vec3 paper=u_paper*(1.+u_grain*(fiber*3.6+grain*.058));

    outgoingLight=pow(mix(sqrt(paper),sqrt(u_ink),dark*.86),vec3(2.));
  }
  #include <opaque_fragment>`,
      );
  };
  if (print?.update) m.onBeforeRender = print.update;
  m.customProgramCacheKey = () => print?.key ?? "babylon-etch";
  return m;
}

export {noise,paperTexture};
