uniform sampler2D hashTex, paperTexture;
uniform float portraitScale;
uniform float u_fieldMotion,u_cloudMotion;
uniform vec3 u_ink,u_paper;
uniform float portraitView,landscapeInk,u_coverage,u_spacing,u_width,u_angle,u_cross,u_outline,u_fade,u_grain,u_low,u_high,u_threshold,u_e,printScale,depthFade,mode,cloudTime;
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

float nibStroke(vec2 p, float width, float pressure) {
  float drag=vapor(p*vec2(.36,2.25));
  float phase=p.y+.16*(drag-.5)+.07*sin(p.x*1.12+p.y*.45);
  float aa=clamp(.5*fwidth(phase)+u_e,.012,.49);
  float weight=width*(.52+.74*drag+.36*pressure);
  float mark=1.-smoothstep(weight-aa,weight+aa,abs(fract(phase+.5)-.5));
  return mark*smoothstep(.14,.56,drag+.20*pressure);
}
