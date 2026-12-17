import * as T from 'three'
import { limits } from '../../config/garden.js'

// World-space ink on the receiving meshes. A wave cannot paint the rim,
// and a crack cannot float over a channel or show through a boot.
export function contactUniforms() {
  const marks = () => ({ value: Array.from({ length: limits.plants }, () => new T.Vector4()) })
  return {
    groundN: { value: 0 },
    groundMark: marks(),
    waterN: { value: 0 },
    waterActivity: { value: 0 },
    waterMark: marks(),
    waterPulse: marks(),
    clothN: { value: 0 },
    clothMark: marks(),
  }
}

export const groundInk = `
uniform int groundN;
uniform vec4 groundMark[${limits.plants}];
vec3 fissures(vec3 c,vec3 pos){
 for(int i=0; i<groundN; i++){
   vec4 m=groundMark[i];
   vec3 d=pos-m.xyz;
   if(abs(d.y)>.026 || dot(d.xz,d.xz)>.136 || m.w<.01) continue;
   vec2 q=d.xz/max(.01,m.w);
   float r=length(q);
   float seed=hash(floor(m.xz*31.));
   float a=atan(q.x,q.y)+seed*6.283;
   // Unequal clefts, with an angled fault and a short side branch.
   float wedge=a*1.114085+.134*sin(a*3.+seed);
   float k=floor(wedge+.5);
   float id=hash(vec2(mod(k,7.),seed));
   float len=.16+.173*id;
   float u=r/len;
   float kink=.19*abs(fract(u*2.66+id)-.5)-.086*abs(fract(u*5.43+id)-.5);
   float x=(wedge-k+kink-.06)*r;
   float split=abs(x-.117*(u-.44)*sign(id-.5))+.017*(1.-smoothstep(.36,.49,u)+smoothstep(.55,.75,u));
   float g=min(abs(x),split+.0017);
   float width=.001+.008*(1.-clamp(u,0.,1.));
   float edge=1.-smoothstep(.74,1.,u);
   float aa=clamp(fwidth(r)*.65,.001,.012);
   float core=r-.053-.014*sin(5.*a+.6)-.007*cos(9.*a);
   float rim=min(core,g-width+.05*(1.-edge));
   c=mix(c,vec3(1.,.862,.495),.96*(1.-smoothstep(.005,.009+aa,rim)));
   c=mix(c,vec3(.255,.146,.158),.94*(1.-smoothstep(.0,aa,rim)));
   float amber=1.-smoothstep(.0013,.0026+aa,abs(x));
   c=mix(c,vec3(1.,.637,.11),amber*(1.-smoothstep(.14,.69,u)));
   c+=vec3(.38,.18,.015)*(1.-smoothstep(.0,.098,r));
 }
 return c;
}`

export const waterInk = `
uniform int waterN;
uniform float waterActivity;
uniform vec4 waterMark[${limits.plants}],waterPulse[${limits.plants}];
// The crest has a dark trough, a line of reflected sky, and broken gold flecks.
vec3 poolRings(vec3 c, vec3 pos,float glitter) {
 for(int i=0;i<waterN;i++){
   vec4 m=waterMark[i],pulse=waterPulse[i];
   vec3 d=pos-m.xyz;
   if(abs(d.y)>.028 || dot(d.xz,d.xz)>1.5) continue;
   float r=length(d.xz);
   float a=atan(d.z,d.x);
   float aa=clamp(fwidth(r),.0015,.028);
   float curve=r*(1.+.012*sin(a*5.+clock*2.)+.007*sin(9.*a-clock*1.7));
   for(int j=0;j<3;j++){
     float t=pulse[j];
     if(t<0. || t>1.64) continue;
     float front=.018+t*(.985-.179*t);
     float delta=curve-front;
     float s=abs(delta);
     float fade=(1.-smoothstep(.43,1.62,t))*pulse.w;
     float trough=1.-smoothstep(.011,.028+aa,abs(delta+.018));
     float lip=1.-smoothstep(.006,.01+aa,s);
     float gilt=smoothstep(.28,.92,sin(a*4.+clock*1.75)+.39*glitter);
     c=mix(c,vec3(.045,.38,.47),trough*fade*.88);
     c=mix(c,mix(vec3(.88,1.,1.),vec3(1.,.856,.446),gilt),lip*fade);
     float echo=1.-smoothstep(.002,.005+aa,abs(delta+.064));
     c=mix(c,vec3(.96,1.,1.),echo*fade*gilt*.86);
   }
   float meniscus=r-.058-.007*sin(clock*5.+a*3.);
   c=mix(c,vec3(1.,.99,.76),pulse.w*(1.-smoothstep(.009,.014+aa,abs(meniscus))));
 }
 return c;
}`

export const clothInk = `
uniform int clothN;
uniform vec4 clothMark[${limits.plants}];
vec3 embroidery(vec3 c, vec3 pos) {
 for(int i=0;i<clothN;i++){
   vec4 m=clothMark[i];
   vec3 d=pos-m.xyz;
   if(dot(d,d)>.031 || m.w<.01) continue;
   float r=length(d)/max(.01,m.w);
   float thread=1.-smoothstep(.001,.0045,abs(r-.069));
   float halo=1.-smoothstep(.01,.14,r);
   c=mix(c,vec3(1.,.64,.145),.68*halo);
   c=mix(c,vec3(1.,.977,.69),max(.95*thread,1.-smoothstep(.0,.045,r)));
 }
 return c;
}`
