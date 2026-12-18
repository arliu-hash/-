import { MathUtils } from 'three'
import { pond } from '../../config/garden.js'

// Only the main basin has fish. Share the same path phase in both eyes and
// advance in seconds, so touching the water never resets a swimmer's position.
export function shoal(u) {
  const school = [
    { a: -0.41, r: 0.72, rate: 0.41 },
    { a: 2.39, r: 0.91, rate: 0.32 },
    { a: 1.47, r: 1.57, rate: -0.246 },
  ]
  return (dt, t, s) => {
    const wake = Math.sin(s * Math.PI)
    for (const [i, f] of school.entries()) {
      const state = u.fish.value[i]
      let scatter = 0
      for (let j = 0; j < u.waterN.value; j++) {
        const p = u.waterMark.value[j],
          phase = u.waterPulse.value[j]
        if (phase.x > 0.91 || Math.abs(p.y - 0.193) > 0.025) continue
        const d = Math.hypot(p.x - state.x, p.z - state.y)
        scatter = Math.max(
          scatter,
          (1 - MathUtils.smoothstep(d, 0.17, 0.87)) * (1 - MathUtils.smoothstep(phase.x, 0.02, 0.9)),
        )
      }
      f.flee = MathUtils.damp(f.flee || 0, scatter, 6, dt)
      f.a =
        (f.a + f.rate * (1 + 0.28 * Math.cos(t * 0.86 + i) + f.flee * 1.91 + 0.43 * wake) * dt) %
        (Math.PI * 2)
      const r = f.r + 0.083 * Math.sin(3 * f.a + i)
      const heading = f.a + Math.sign(f.rate) * Math.PI * 0.5 - 0.13 * Math.cos(f.a * 3 + i)
      state.set(pond.x + r * Math.cos(f.a), pond.z + r * Math.sin(f.a), heading, f.flee)
    }
  }
}

// Refraction, the fish silhouettes and the trailing fin rays live on the same
// water surface as the ripples. No transparent second pool or depth sorting.
export const koiInk = `
uniform vec4 fish[3];
float mark(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
vec3 koi(vec3 c,vec3 p,float glitter,float refraction){
 float aa=clamp(length(fwidth(p.xz))*.66,.001,.014);
 for(int i=0;i<3;i++){
    vec2 offset=p.xz-fish[i].xy;
    if(dot(offset,offset)>.205)continue;
    vec2 f=vec2(cos(fish[i].z),sin(fish[i].z));
    vec2 q=vec2(dot(f,offset),dot(vec2(-f.y,f.x),offset));
    float k=float(i);
    q*=i==1?1.17:.97;
    q.y+=.008*(refraction-.5);
    float flex=sin(5.61*clock+k*2.08+q.x*13.+fish[i].w);
    q.y-=(.41+fish[i].w*.27)*pow(max(.0,.075-q.x),1.77)*flex;
    float y=abs(q.y),x=q.x;
    float body=length(vec2((x-.013)*.41,q.y*(1.-1.53*x)))-.066;
    float back=length(vec2((x+.123)*.25,1.25*q.y))-.025;
    float w=clamp((-x-.17)/.172,0.,1.);
    float fins=y-.018-.078*w;
    float fork=max(max(fins,x+.168),-x-.336+.063*(1.-smoothstep(0.,.062,y))+.08*smoothstep(.075,.10,y));
    float fan=length(vec2((x-.031+abs(y)*.69)*.65,(y-.061)*.78))-.035;
    float b=min(body,back), edge=min(b,min(fork,fan));
    vec3 red=i==1?vec3(.99,.66,.14):vec3(1.,.365,.135);
    float mottle=sin(48.*x+sin(q.y*82.))*.65+cos(y*44.+k)*.42;
    vec3 skin=mix(red,vec3(1.,.971,.78),smoothstep(.01,.09,mottle));
    float ray=smoothstep(.4,.9,cos(27.*atan(y,.14-x)));
    skin=mix(skin,vec3(.22,.25,.29),mark(length(vec2(x-.126,y-.036))-.008,aa));
    vec3 dye=mix(vec3(1.,.85,.55)+ray*.125,skin,mark(b,aa));
    c=mix(c,vec3(.065,.35,.42),mark(edge-.015,aa*2.)*.50);
    c=mix(c,dye,mark(edge,aa)*(.89-.21*glitter));
    float glimmer=mark(abs(edge+.006)-.002,aa)*smoothstep(.1,.83,glitter);
    c=mix(c,vec3(1.,.951,.7),glimmer*.54);
 }
 return c;
}`

// The inlaid lapis border is evaluated in metres, only across the top coping.
// The sun travels from the seed along the border, then down the canals.
export const inlay = `
vec3 lotusBand(vec3 c,vec3 pos,float phase) {
 vec2 v=pos.xz-vec2(0.,1.15);
 float r=length(v);
 if(abs(pos.y-.28)>.005 || r<2.064 || r>2.399)return c;
 float a=atan(v.x,v.y),arc=a*5.729578;
 float x=fract(arc+.5)-.5;
 float y=(r-2.23)*6.56;
 float aa=clamp(fwidth(r)*6.,.018,.23);
 float edge=abs(y);
 float gilt=1.-smoothstep(.033,.045+aa,abs(edge-.69));
 float bead=(1.-smoothstep(.055,.069+aa,abs(edge-.875)))*step(.12,cos(arc*12.56637));
 float dist=abs(x)*3.+abs(y)*.58;
 float bud=abs(abs(x)-.108-.09*y);
 float blade=1.-smoothstep(.027,.037+aa*.3,bud+.085*y*y);
 float leaf=1.-smoothstep(.087,.1+aa,abs(dist-.95));
 float tile=1.-smoothstep(.49,.52+aa,edge);
 float gold=max(max(gilt,bead),max(leaf,blade)*tile);
 float lit=smoothstep(.0,.18,phase)*(1.-smoothstep(.08,.31,abs(abs(a)-phase*9.)));
 vec3 enamel=mix(vec3(.127,.286,.456),vec3(.23,.55,.61),smoothstep(-.5,.5,y));
 vec3 base=mix(c,enamel,tile*.94);
 vec3 honey=mix(vec3(.93,.59,.18),vec3(1.,.87,.49),tile);
 return mix(base,honey+lit*.24,gold)+lit*vec3(.19,.10,.015);
}`
