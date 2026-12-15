import * as T from 'three'
const field = `
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise2(vec2 p){
vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
}
float cloud(vec2 p){return .49*noise2(p)+.26*noise2(p*2.2+47.)+.15*noise2(p*4.24)+.066*noise2(p*8.6)+.034*noise2(p*19.);}
`
export const u = {
  ink: { value: new T.Vector3(0.27, 0.17, 0.24) },
  outline: { value: 1.0 },
  night: { value: 0 },
  solo: { value: 0 },
  sunDepth: { value: null },
  sunView: { value: new T.Matrix4() },
  baked: { value: 0 },
}
export function paperSky() {
  const m = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { ...u, inv: { value: new T.Matrix4() }, eye: { value: new T.Matrix4() } },
    vertexShader: `
uniform mat4 inv,eye;varying vec3 ray;
void main(){
vec4 clip=vec4(position.xy,1.,1.);
ray=mat3(eye)*(inv*clip).xyz;gl_Position=clip;}`,
    fragmentShader:
      field +
      `
varying vec3 ray;uniform float night,solo;
void main(){
vec3 d=normalize(ray);float f=smoothstep(-.26,.47,d.y);
vec3 sky=mix(mix(vec3(1.,.898,.822),vec3(.393,.778,.929),f),mix(vec3(.46,.39,.6),vec3(.028,.079,.235),smoothstep(-.16,.17,d.y)),night);
vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
vec2 p=d.xz/max(.055,-d.y+.145);
float cl=cloud(p*2.8+vec2(1.,3.));
float k=1.-smoothstep(-.205,-.058,d.y);
vec3 c=mix(vec3(.545,.69,.883),vec3(.821,.803,.933),smoothstep(.35,.49,cl));
c=mix(c,vec3(1.,.943,.894),smoothstep(.53,.565,cl));
vec3 tint=mix(vec3(1.),vec3(.39,.37,.66),night);
sky=mix(sky,c*tint,k);
// Three banks of ink-edged scalloped clouds at the horizon.
for(int j=0;j<3;j++){
 float a=float(j);
 float x=uv.x*(6.+a*2.4)+13.*a;
 float h=.105*noise2(vec2(x*.46,5.2))+.052*noise2(vec2(x*1.45,22.))+.018*noise2(vec2(x*4.,12.))-.086*a-.014;
 float dens=0.;
 for(int n=0;n<3;n++){
 float sc=pow(2.,float(n));
 float r0=fract(x*sc)-.5;
 dens+=.055*sqrt(max(0.,.25-r0*r0))/sc;
 }
 float y=h+dens-d.y;
 vec3 bank=mix(vec3(.99,.92,.896),vec3(.679,.712,.882),smoothstep(.005,.087,y+.018*noise2(vec2(x*7.,d.y*69.))));
 if(y>0.)sky=mix(sky,bank*tint-.081*(1.-smoothstep(.0001,.0018,y)),(1.-smoothstep(.075,.168,y))*.89);
}
vec2 q=uv*74.;float t=hash(floor(q));float dots=(1.-smoothstep(.018,.105,length(fract(q)-.5)))*step(.78,t);
float a=length(d-vec3(-.468,.492,-.735));
float path=pow(.5+.5*cos(430.*a),15.)*smoothstep(.68,.89,noise2(vec2(a*90.,uv.x*3.)))*.46;
sky+=night*(dots+path)*vec3(1.,.84,.55)*smoothstep(-.04,.23,d.y);
sky=mix(sky,mix(vec3(.87,.79,.69),vec3(1.,.963,.875),.55+.44*d.y),solo);
gl_FragColor=vec4(sky+(hash(gl_FragCoord.xy)-.5)*.024,1.);
}`,
  })
  let bg = new T.Mesh(new T.PlaneGeometry(2, 2), m)
  bg.onBeforeRender = (r, s, c) => {
    m.uniforms.inv.value.copy(c.projectionMatrixInverse)
    m.uniforms.eye.value.copy(c.matrixWorld)
  }
  bg.frustumCulled = false
  bg.renderOrder = -100
  return bg
}
export function paint() {
  return new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `varying vec3 w,pig,nrm;void main(){
vec4 a=modelMatrix*vec4(position,1.);
w=a.xyz; nrm=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
pig=pow(color,vec3(.454545));gl_Position=projectionMatrix*viewMatrix*a;
}`,
    fragmentShader:
      field +
      `
uniform float night,solo,baked;uniform mat4 sunView;uniform sampler2D sunDepth;varying vec3 w,pig,nrm;
float shade(){
vec3 v=(sunView*vec4(w,1.)).xyz*.5+.5;
if(solo>.5||baked<.5||max(abs(v.x-.5),abs(v.y-.5))>.498||v.z>=1.||v.z<0.)return 1.;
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
vec3 dusk=mix(pig*vec3(.37,.36,.605)+vec3(.08,.066,.16),pig*vec3(.79,.72,.91),lit);
dusk=mix(dusk,day*vec3(1.09,.98,.90),metal);
vec3 outp=mix(day,dusk,night);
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
float fog=(1.-solo)*smoothstep(17.,68.,dist);
outp=mix(outp,mix(vec3(.839,.864,.968),vec3(.265,.238,.53),night),.66*fog);
gl_FragColor=vec4(outp,1.);
}`,
  })
}
