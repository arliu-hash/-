import * as T from "three";

// Outline of the scanned road in plate pixels, sampled every ten rows
// from y = 250. The last rows extend the road below the original frame.
// Classify each bank by its position, independently of light and grain.
const left = [
  1176, 1155, 1136, 1109, 1080, 1049, 1016, 986, 950, 915, 885, 843,
  812, 782, 749, 710, 669, 633, 593, 565, 534, 497, 454, 417,
  379, 331, 280, 242, 195, 154, 105, 63, 24, -14,
];
const right = [
  1186, 1181, 1169, 1157, 1144, 1129, 1113, 1098, 1081, 1067, 1052, 1040,
  1023, 1008, 997, 982, 964, 949, 937, 924, 909, 896, 887, 873,
  862, 848, 834, 819, 805, 793, 778, 769, 758, 742, 726, 712,
  699, 688, 674, 661, 649, 637, 627, 618, 610, 601, 594, 581,
  565, 554, 543, 533, 523, 515, 507, 495, 486, 474, 458, 445,
  428, 410, 395, 379, 365, 350, 342, 330, 309, 291, 270, 251,
  233, 219, 205, 190, 179, 162, 151, 138, 131, 123, 108, 85,
  74, 61, 56, 54, 53, 52, 51, 50, 30, 10, -7, -24,
  -39, -55, -62, -74, -97, -118, -141, -163, -184, -199, -212, -228,
  -239, -257, -269, -280, -285, -290, -308, -332, -343, -357, -369, -371,
  -387, -402, -417, -432, -447, -462, -477, -492, -507, -522, -537, -552, -567, -582
];
function roadProfile() {
  // WebGL2 supports nearest sampling of float data on all devices.
  const edges = new Float32Array(right.length * 2);
  right.forEach((x, i) => {
    edges[2 * i] = left[i] ?? (left.at(-1) - 41.7 * (i - left.length + 1));
    edges[2 * i + 1] = x;
  });
  const map = new T.DataTexture(edges, right.length, 1, T.RGFormat, T.FloatType);
  map.needsUpdate = true;
  return map;
}

const platePixel = { value: 1 };
export const fieldPrint = {
  key: "caravan-banks",
  uniforms: { roadProfile: {value:roadProfile()}, platePixel },
  update(renderer, scene, camera) {
    const height = renderer.getRenderTarget()?.height ?? renderer.domElement.height;
    platePixel.value = 2 * 1050 / (height * camera.projectionMatrix.elements[5]);
  },
  functions: `
    uniform highp sampler2D roadProfile;
    uniform float platePixel;
    vec2 banks(float y) {
      float t = max(0., (y - 250.) * .10);
      int i = min(int(t),textureSize(roadProfile,0).x-2);
      return mix(texelFetch(roadProfile,ivec2(i,0),0).rg,
                 texelFetch(roadProfile,ivec2(i+1,0),0).rg, fract(t));
    }

    // Smooth reconstruction of both pen edges. A hairline narrower
    // than a pixel loses area continuously, including at the end of a pen.
    float stroke(float distanceToPen, float halfWidth, float pixel) {
      float support = clamp(pixel*.85,.008,.499-halfWidth);
      float a = smoothstep(-support,support,distanceToPen+halfWidth);
      float b = smoothstep(-support,support,distanceToPen-halfWidth);
      return a-b;
    }
    // Phase is distance along a ray in local line spacings, increasing
    // towards the viewer. A travelling deformation passes up a group of
    // strokes. Nothing scrolls under the stones or across their shadows.
    float furrowWave(float along, float lane) {
      // The reference advances about 1.63 pitches per drawing at 8 Hz.
      // Ease the transition to keep fine line edges stable on LCDs.
      float tick = cloudTime*8.;
      float advance = (floor(tick)+mix(fract(tick),smoothstep(.13,.87,fract(tick)),.57))*1.625;
      float s = along+advance;
      // Different correlation lengths along and across the pen strokes.
      // The fine wave rides on the same gust as its neighbours.
      float body = vapor(vec2(.150*s, .093*lane)+vec2(14.3,51.1))-.5;
      float bow = vapor(vec2(.347*s, .157*lane)+vec2(63.1,17.3))-.5;
      float ripple = vapor(vec2(.621*s, .309*lane)+vec2(2.2,7.7))-.5;
      float fold = vapor(vec2(.81*s,.072*lane)+vec2(172.,20.))-.5;
      float fringe = vapor(vec2(.79*s,.77*lane)+vec2(23.,62.))-.5;
      return .405*body+.394*bow+.267*ripple+.205*fold+.175*fringe;
    }
    float bentStrokes(vec2 p, float along, float pixel, float level, float distanceToRoad) {
      float motion = (1.-smoothstep(.17,.53,pixel))*u_fieldMotion/.65;
      float wave = furrowWave(along,p.y)*motion;
      // A small static irregularity belongs to each hand-drawn furrow.
      float curve = p.y + wave + .22*(vapor(vec2(.067*p.x,p.y))-.5);
      curve += .085*(vapor(vec2(.84*p.x,1.43*p.y))-.5);
      float row = floor(curve+.5);
      // Dry breaks stay rooted. Widen the dark lengths gradually from
      // tapered tips, leaving a paper channel even at full pressure.
      float a = vapor(vec2(.116*p.x,row*3.47));
      float b = vapor(vec2(.43*p.x,row*9.07));
      float dry = vapor(vec2(1.57*p.x,row*7.13));
      float drag = vapor(vec2(.21*p.x+2.16,row*1.38));
      float pressure = .66*a + .21*b + .08*dry + .05*drag;
      float taper = smoothstep(.278,.64,pressure+(level-4.)*.079+(u_threshold-.94)*.22);
      float hairline = .21*smoothstep(.41,.68,drag);
      float load = (.62+1.04*taper+.225*dry)*pow(taper,.57);
      float halfWidth = (.05+.26*u_width)*max(load,hairline)*(1.+.14*wave);
      halfWidth *= smoothstep(0.,6.,distanceToRoad);
      halfWidth *= 1.-smoothstep(.48,.70,pixel);
      float aa = min(.50,pixel+u_e*.41);
      return stroke(abs(curve-row),min(.367,halfWidth),aa);
    }

    float fieldInk(vec2 xy,vec2 pen,float gap,bool leftBank) {
      // Parallel furrows project to the gate at (1183, 202). Filter the
      // width from the camera projection, independently of the paper scan.
      vec2 ray=xy-vec2(1183.,202.);
      float pitch=.00315*u_spacing;
      vec2 grad=vec2(1.,-ray.x/ray.y)*(1.83*.91756/(pitch*ray.y));
      float depthRatio=1.+cameraPosition.z*ray.y/(1.83*1050.);
      float shear=cameraPosition.x+cameraPosition.z*(xy.x-728.)/1050.;
      grad.y=(grad.y*1.83*depthRatio+grad.x*shear)/cameraPosition.y;
      float pixel=platePixel*depthRatio*length(grad);
      float level=strength(.193+.013*smoothstep(450.,630.,xy.y));
      // Thin out lines in the distance. Never fall back to stipple or
      // changing the number of noise octaves as a gust goes by.
      float tier=clamp(log2(max(1.,pixel/.32)),0.,5.);
      float rate=exp2(floor(tier));
      vec2 p=pen/(pitch*rate);
      float mixRate=smoothstep(.0,1.,fract(tier));
      // Limit foreshortening of the broken tips near the skyline.
      // The left bank is almost perpendicular to the view direction.
      float z=min(1.,ray.y/263.);
      p.x = (pen.x/pitch)*z*(2.-z);
      float radius = length(ray);
      if(leftBank) p.x = -.39*radius*7.3/u_spacing;
      // Perspective increases the gap in direct proportion to radius.
      // Integrating dr / gap yields log(r), unlike the mesh's linear
      // longitudinal UV. It keeps a bend readable in the middle distance.
      float along = (.91756*1.83/pitch)*.886*log(radius/620.)/rate;
      // On the shallow bank the filtered stroke spacing is close to
      // three plate pixels at all distances. Do not divide its phase
      // by the level of detail a second time as rows merge.
      float nearPhase = leftBank ? .315*radius : along;
      float farPhase = leftBank ? nearPhase : .5*along;
      vec2 broad=vec2(p.x,p.y*.5);
      float nearPen=bentStrokes(p,nearPhase,pixel/rate,level,gap);
      float farPen=bentStrokes(broad,farPhase,pixel/(rate*2.),level,gap);
      return mix(nearPen,farPen,mixRate)*smoothstep(254.,290.,xy.y);
    }
  `,
  shade: `
    vec2 xy=vec2(plateUV.x*2056.-300.,(1.-plateUV.y)*1576.);
    vec2 sides=banks(xy.y);
    float gap=max((sides.x-xy.x)*.26,(xy.x-sides.y)*.64);
    float fall=1.-shadow;
    float edge=clamp(length(vec2(dFdx(L),dFdy(L)))*2.,0.,.44);

    // Reserve the old hatch for the road and its contact shadows.
    // Grass has no hatchField, luminance modulation or scattered dots.
    vec2 axis=normalize(vec2(455./1050.,-1.));
    vec2 pen=vec2(dot(rest.xz,axis),dot(rest.xz,vec2(-axis.y,axis.x)));
    float field=fieldInk(xy,pen,gap,xy.x<.5*(sides.x+sides.y));
    float density = d+.73*fall+.015;
    float fine=inkMask(hatchField(pen*vec2(135.,240.),strength(density*1.43),.23*u_cross));
    float road=max(fine,min(.64,density*.24+edge*u_outline));
    float margin=smoothstep(238.,255.,xy.y);
    float rock=1.-smoothstep(17.,21.,length((xy-vec2(252.,456.))*vec2(.97,1.12)));
    float desert=margin*smoothstep(-3.,1.5,gap)*(1.-rock);
    // Keep the illustrated boundary and distant dunes. The rest of the
    // banks are paper, pen lines and real cast shadows only.
    float rim=1.-smoothstep(.18,.93,abs(gap+.24*sin(xy.y*.35)+.24*sin(xy.x*.17)));
    float crest=1.-smoothstep(251.,273.,xy.y);
    float outline=max(rim*margin*.52,crest*edge)*u_outline;
    dark=max(outline,mix(road,max(field,smoothstep(.07,.85,fall)),desert));
  `
};
