import * as T from 'three'
import ranges from './motion.json'

// Values above 30 identify whole objects. Lower values originate from the source part hierarchy.
const parts={A05:7,Hand1:31,Hand0:32,Silk:33,Linen:33,Teal:33,Cloud:34,Water:35}
export function rig(name,g){
 let id=parts[name]||(/^Canopy/.test(name)?36:/^Citizen/.test(name)?37:name==='A06'?6:0)
 if(!id&&!ranges[name])return
 let p=g.attributes.position,act=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)act[i*2]=id
 for(const [start,end,tag] of ranges[name]||[]){
  for(let i=start;i<end;i++){
   act[i*2]=tag
   if(tag>=9){
    // Each cylindrical link has 40 vertices. Its cap and side must move together.
    let k=(i-start)%40,top=k<7||(k>=14&&k<27)
    act[2*i+1]=(Math.floor((i-start)/40)+Number(top))/(tag<25?24:29)
   }
  }
 }
 g.setAttribute('act',new T.BufferAttribute(act,2))
}
export const uniforms=Object.fromEntries(['time','lift','bridge','curtain','loom','pull','drip','bend','bloom','stereo'].map(n=>[n,{value:0}]))
uniforms.pool={value:new T.Vector2()}
export const vertexShader=`
uniform float time,lift,bridge,curtain,loom,pull,bend,bloom;
attribute vec2 act;
varying vec3 col,norm,point;
varying float depth,water;
vec3 reach(bool upper){
 float t=.785398*time;
 if(upper)return vec3(-.46*sin(t)+.31*pull,.44*sin(t+.5)+.71*pull,.19*cos(t));
 return vec3(.29*cos(t)-.4*pull,-.34*sin(t-.4)-.34*pull,.25*sin(t+.7));
}
void main(){
 float k=act.x;
 vec3 p=position;
 if(k==1.||k==2.){
  float a=k==1.?lift*3.4:-.64*bend;
  p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-vec2(-1.055,.776))+vec2(-1.055,.776);
 }
 if(k==3.){
  float f=1.-smoothstep(2.2,4.55,p.y);
  p.x+=sign(p.x)*f*(.39*curtain-.22+.043*sin(1.6*time+p.y));
  p.z+=f*(.09*sin(1.9*time+p.y*1.55+p.x)+.18*curtain);
 }
 if(k==4.){p.z+=.17*loom;p.y-=.085*loom;}
 if(k==33.)p.z+=smoothstep(.05,2.75,-p.y)*(.17*sin(time*1.62+p.x*1.4+instanceMatrix[3].x)+.06*sin(p.y*3.-time));
 if(k==37.){
  float t=time*1.6+instanceMatrix[3].x*3.+instanceMatrix[3].z;
  p.x+=.024*sin(t)*smoothstep(.5,1.5,p.y);
  p.z+=.026*sin(.7*t)*smoothstep(.8,1.62,p.y);
  p.y+=.012*sin(t*1.6)*smoothstep(.8,1.3,p.y);
 }
 vec4 w=instanceMatrix*vec4(p,1.);
 if(k==5.){
  float wind=sin(.94*time+.25*w.x+.47*w.z)+2.6*bloom*sin(time*2.2+w.y*.31);
  w.x+=.12*wind;w.y+=.19*bloom*sin(time*2.6+.56*w.x);w.y+=.055*sin(1.37*time+.56*w.z+w.x*.3);
 }
 if(k==6.||k==1.||k==2.||(k==8.&&p.y<2.))w.y+=lift;
 if(k==7.){
  float f=sin(3.14159265*clamp((w.x-5.)*.1,0.,1.));
  w.y+=bridge*f;
 }
 if(k==31.||k==32.){
  bool upper=k==31.;
  // Wrist rotation about the thread contact keeps the pad of each finger on its strand.
  vec3 contact=upper?vec3(-5.49,-3.243,.989):vec3(6.281,-13.067,1.952);
  vec3 rel=position-contact;
  float turn=(upper?-.074:.092)*(sin(time*.785398+.3)+pull)*smoothstep(-58.,-12.,position.x);
  vec2 q=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*rel.xy-rel.xy;
  w.xyz+=mat3(instanceMatrix)*vec3(q,0.)+reach(upper)*smoothstep(-90.,-15.,position.x);
 }
 if(k>=9.&&k<=30.){
  float u=act.y;
  w.xyz+=reach(k>=25.||mod(k,2.)==1.)*(1.-u);
  w.y+=sin(3.14159265*u)*(.052*sin(time*2.5+k*.28-u*5.)+.58*pull);
 }
 if(k==34.)w.x+=2.5*sin(time*.084+instanceMatrix[3].z);
 if(k==36.){
  float f=sin(3.14159265*clamp((34.95-w.z)/10.6,0.,1.));
  w.y+=f*(.15*sin(time*1.6+w.x*.58-w.z*.56)+.37*pull*cos(w.x*.65-time*2.4));
 }
 water=float(k==35.);
 if(k==35.&&p.y>2.027){
  w.x+=.074*sin(1.14*time+p.z*.49);
  w.z+=.069*cos(1.23*time+p.x*.4);
 }
 w=modelMatrix*w;point=w.xyz;norm=normalize(mat3(modelMatrix*instanceMatrix)*normal);
 #ifdef USE_INSTANCING_COLOR
 col=instanceColor;
 #else
 col=color.rgb;
 #endif
 vec4 q=viewMatrix*w;depth=-q.z;gl_Position=projectionMatrix*q;
}`
export const waterShader=`
if(water>.5){
 vec2 p=point.xz;
 float r=length(p-pool);
 float waves=sin(6.*p.x+2.*time+sin(3.*p.y))+sin(15.*p.y-2.8*time+2.*sin(p.x*3.));
 c+=vec3(.23,.16,.12)*smoothstep(1.88,2.,waves);
 float a=drip*1.34-r;
 float rings=(1.-smoothstep(.018,.054,abs(mod(a+.225,.45)-.225)))*step(-.04,a)*(1.-smoothstep(.81,1.44,a));
 c=mix(c,vec3(.99,.99,.83),rings*(1.-smoothstep(1.,3.,drip))*.95);
}`
