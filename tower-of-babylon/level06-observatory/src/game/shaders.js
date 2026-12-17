import * as T from 'three'
const field = `
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise2(vec2 p){
vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
}
float cloud(vec2 p){return .49*noise2(p)+.26*noise2(p*2.2+47.)+.15*noise2(p*4.24)+.066*noise2(p*8.6)+.034*noise2(p*19.);}
`
export function palette() {
  return {
    hour: { value: 0 },
    turn: { value: 0 },
    trail: { value: 0 },
    dusk: { value: 0 },
    burst: { value: 0 },
    ink: { value: new T.Vector3(0.27, 0.17, 0.24) },
    outline: { value: 1.0 },
    night: { value: 0 },
    stereo: { value: 0 },
    sunDepth: { value: null },
    sunView: { value: new T.Matrix4() },
    baked: { value: 0 },
  }
}
export function paperSky(u) {
  const m = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: u,
    vertexShader: `
varying vec3 ray;
void main(){
vec4 clip=vec4(position.xy,1.,1.);
ray=transpose(mat3(viewMatrix))*(inverse(projectionMatrix)*clip).xyz;gl_Position=clip;}`,
    fragmentShader:
      field +
      `
varying vec3 ray;uniform float night,hour,turn,trail,dusk,burst;
void main(){
vec3 d=normalize(ray);float f=smoothstep(-.26,.47,d.y);
vec3 sky=mix(mix(vec3(1.,.83,.728),vec3(.368,.483,.807),f),mix(vec3(.46,.39,.6),vec3(.028,.079,.235),smoothstep(-.16,.17,d.y)),night);
float sunset=1.-smoothstep(-.11,.67,d.y);
vec3 orange=mix(vec3(.545,.478,.744),vec3(1.,.65,.41),sunset);
sky=mix(sky,orange,dusk*.87);
vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
sky+=vec3(.22,.11,.063)*pow(max(0.,dot(d,normalize(vec3(-.49,.18,-1.)))),8.)*(1.-night);

vec2 p=d.xz/max(.055,-d.y+.145);
float cl=cloud(p*2.8+vec2(1.+hour*.009,3.));
float k=1.-smoothstep(-.205,-.058,d.y);
vec3 c=mix(vec3(.545,.69,.883),vec3(.821,.803,.933),smoothstep(.35,.49,cl));
c=mix(c,vec3(1.,.943,.894),smoothstep(.53,.565,cl));
vec3 tint=mix(vec3(1.),vec3(.39,.37,.66),night)*mix(vec3(1.),vec3(1.08,.78,.68),dusk);
sky=mix(sky,c*tint,k);
// Three banks of ink-edged scalloped clouds at the horizon.
for(int j=0;j<3;j++){
 float a=float(j);
 float x=uv.x*(6.+a*2.4)+13.*a+hour*(.014+a*.006);
 float h=.105*noise2(vec2(x*.46,5.2))+.052*noise2(vec2(x*1.45,22.))+.018*noise2(vec2(x*4.,12.))-.086*a-.014;
 float dens=0.;
 for(int n=0;n<3;n++){
 float sc=pow(2.,float(n));
 float r0=fract(x*sc)-.5;
 dens+=.055*sqrt(max(0.,.25-r0*r0))/sc;
 }
 // Higher cumulus towers flank the central instrument, leaving clear space inside the rings.
 float tower=smoothstep(.14,.68,abs(d.x))*smoothstep(.12,.75,noise2(vec2(x*.39,2.7+a)));
 float crest=(.21*tower+.025)*(1.-a*.28);
 float y=h+dens+crest-d.y;
 float body=y+.023*noise2(vec2(x*7.,d.y*69.));
 vec3 bank=mix(vec3(1.,.916,.761),vec3(.946,.751,.758),smoothstep(.012,.059,body));
 bank=mix(bank,vec3(.689,.644,.877),smoothstep(.048,.127,body));
 bank+=.036*(noise2(vec2(x*9.,d.y*110.))-.5);
 if(y>0.)sky=mix(sky,bank*tint-.062*(1.-smoothstep(.0001,.0018,y)),(1.-smoothstep(.105,.25,y))*.95);
}
// Spherical longitudes carry the stars. A streak stays tangent to its parallel.
vec2 q=vec2((uv.x+turn)/6.2831853,uv.y/6.2831853)*288.;
float t=hash(floor(q));
vec2 r=fract(q)-vec2(.5,.23+.54*fract(t*37.));
float w=max(fwidth(q.y)*.64,.026);
float dots=(1.-smoothstep(.018,.075+w,length(vec2(max(0.,abs(r.x)-trail*.38),r.y))))*step(.7,t);
float a=length(d-vec3(-.468,.492,-.735));
float path=pow(.5+.5*cos(430.*a),15.)*smoothstep(.68,.89,noise2(vec2(a*90.,(uv.x+turn)*3.)))*.46;
sky+=(.08+night+trail*.3)*(dots*(.82+.18*sin(t*183.+hour*2.))+path)*vec3(1.,.89,.67)*smoothstep(-.04,.23,d.y);
sky+=burst*vec3(.41,.26,.13);
gl_FragColor=vec4(sky+(hash(gl_FragCoord.xy)-.5)*.024,1.);
}`,
  })
  let bg = new T.Mesh(new T.PlaneGeometry(2, 2), m)
  bg.frustumCulled = false
  bg.renderOrder = -100
  return bg
}
export function paint(u, tint = [1, 0.68, 0.21]) {
  return new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { ...u, glow: { value: 0 }, tint: { value: new T.Vector3(...tint) } },
    vertexShader: `varying vec3 w,pig,nrm;void main(){
vec4 a=modelMatrix*vec4(position,1.);
w=a.xyz; nrm=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
pig=pow(color,vec3(.454545));gl_Position=projectionMatrix*viewMatrix*a;
}`,
    fragmentShader:
      field +
      `
uniform float night,stereo,baked,dusk,glow,burst;uniform vec3 tint;uniform mat4 sunView;uniform sampler2D sunDepth;varying vec3 w,pig,nrm;
float shade(){
vec3 v=(sunView*vec4(w,1.)).xyz*.5+.5;
if(baked<.5||max(abs(v.x-.5),abs(v.y-.5))>.498||v.z>=1.||v.z<0.)return 1.;
if(stereo>.5)return step(v.z-.00072,texture2D(sunDepth,v.xy).x);
float s=0.;
for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)
s+=step(v.z-.00053,texture2D(sunDepth,v.xy+vec2(float(i),float(j))*.00041).x);
return s/9.;
}
void main(){
vec3 V=normalize(cameraPosition-w);float dist=length(w-cameraPosition);
vec3 N=normalize(cross(dFdx(w),dFdy(w)));if(dot(N,V)<0.)N=-N;
vec3 L=normalize(vec3(16.,21.,12.));float nd=dot(N,L);
float lit=smoothstep(-.1,.18,nd)*(.43+.57*max(nd,0.))*shade()+.24*max(dot(N,normalize(vec3(-.8,.54,-.66))),0.);
float metal=smoothstep(.29,.53,pig.r-pig.b);
vec3 sh=pig*vec3(.64,.565,.73)+vec3(.076,.059,.113);
vec3 day=mix(sh,pig*vec3(1.075,1.016,.982)+vec3(.025,.008,.013),lit);
vec3 dark=mix(pig*vec3(.37,.36,.605)+vec3(.08,.066,.16),pig*vec3(.79,.72,.91),lit);
dark=mix(dark,day*vec3(1.09,.98,.90),metal);
day*=vec3(1.055,.977,.948);
vec3 outp=mix(day,dark,night)*mix(vec3(1.),vec3(1.08,.81,.75),dusk);
float spec=pow(max(0.,dot(N,normalize(L+V))),25.);
float rim=pow(1.-max(dot(N,V),0.),3.);
outp+=vec3(1.,.84,.5)*(spec*.33+rim*.136)*metal;
float hatch=smoothstep(.84,.993,sin((gl_FragCoord.x*.61+gl_FragCoord.y)*1.53+.3*sin(gl_FragCoord.y*.31)));
float dust=hash(gl_FragCoord.xy);
outp-=hatch*(1.-lit)*.055+max(0.,.04-dust)*1.7;
outp+=.036*(dust-.5)+.055*(noise2(w.xz*12.+w.y*8.)-.5);
float masonry=(1.-smoothstep(15.,19.,length(w)))*(1.-metal)*smoothstep(.82,.94,pig.r)*smoothstep(.4,.58,pig.b);
float level=w.y*2.64;
float coursing=max(1.-smoothstep(.002,.002+fwidth(level),abs(fract(level+.5)-.5)),0.);
float tx=(abs(N.z)>.65?w.x:w.z)*1.26+floor(level)*.5;
float crack=1.-smoothstep(.001,.001+fwidth(tx),abs(fract(tx+.5)-.5));
outp-=masonry*(1.-abs(N.y))*.12*(coursing+crack)*smoothstep(.21,.61,noise2(w.xy*2.+w.z));
float fog=smoothstep(17.,68.,dist);
outp=mix(outp,mix(vec3(.839,.864,.968),vec3(.265,.238,.53),night),.66*fog);
outp=mix(outp,tint,glow*.24)+tint*(glow*(.34+.24*rim)+.16*burst);
gl_FragColor=vec4(outp,1.);
}`,
  })
}
