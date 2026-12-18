import ranges from './motion.json'
export function rig(name,g){
 const base=name==='Cloud'?14:name.startsWith('Citizen')?15:/Silk|Teal/.test(name)?16:name==='Sail'?17:name==='Pillar'?18:0
 const n=g.attributes.position.count,v=new Float32Array(n)
 v.fill(base)
 for(const [a,b,k] of ranges[name]||[])v.fill(k,a,b)
 // Vertices are grouped by rigid parts in Babel03.glb.
 if(name==='Carver'){v.fill(19,842,2454);v.fill(20,2454,2798);v.fill(21,2798,2850);v.fill(22,2850)}
 if(/^Citizen[036]$/.test(name))v.fill(23,240,292).fill(24,292,584)
 if(name==='A10'){
  const idx=g.index.array,kept=[]
  for(let i=0;i<idx.length;i+=3)if(idx[i]<2028||idx[i]>=2386)kept.push(idx[i],idx[i+1],idx[i+2])
  g.setIndex(kept)
  for(let j=2744;j<2887;j++)g.attributes.color.setXYZ(j,1,.62,.125)
 }
 g.setAttribute('act',new g.attributes.position.constructor(v,1))
}
export const uniforms=Object.fromEntries(['leftSmith','rightSmith','carving','time','strike','blow','carry','flash','hoist','liftY'].map(k=>[k,{value:0}]))
export const waterShader=`
if(col.r>.94 && col.b<.09 && col.g>.082){
 float shimmer=.04*sin(point.x*4.+point.z*2.+time*3.);
 c*=vec3(1.12,1.16+shimmer,.94);
}
float lightDist=length(point-vec3(0.,5.1,0.));
c+=vec3(.26,.09,.014)*exp(-lightDist*.47)*flash;
`
export const vertexShader=`
uniform float leftSmith,rightSmith,carving,time,strike,blow,carry,hoist,liftY;
attribute float act;
varying vec3 col,norm,point;
varying float depth,water;
mat2 turn(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
void main(){
 float k=act;
 vec3 p=position;
 if(k==1.||k==2.)p.y-=10.53*blow*(k==1.?1.:smoothstep(213.,261.,p.y));
 if(k==3.)p.y-=.71*pow(blow,8.);
 if(k==4.)p.y-=2.10*strike;
 if(k==5.)p.y+=2.10*strike;
 if(k==6.)p.y+=2.1*strike*clamp((10.04-p.y)/3.35,0.,1.);
 if(k==7.||k==8.){
 float s=k==7.?-1.:1.;
 vec2 a=vec2(3.64*s,10.63);
 p.xy=a+turn(s*3.14159*strike)*(p.xy-a);
 }
 if(k==9.)p.yz=vec2(10.65,0.)+turn(3.60*strike)*(p.yz-vec2(10.65,0.));
 if(k==10.||k==11.)p.y+=carry*(k==10.?1.:clamp((5.58-p.y)/2.837,0.,1.))*1.52;
 if(k==13.){
 float id=instanceMatrix[3].x;

 float local=1.-step(7.,length(instanceMatrix[3].xz));
 float phase=mix(time,id<0.?leftSmith:rightSmith,local);
 float angle=.91*pow(.5+.5*cos(phase*3.2+id),3.);

 p.yz=vec2(1.34,.15)+turn(angle)*(p.yz-vec2(1.34,.15));
 }
 if(k>=19.&&k<=22.){
  float phase=mod(time+abs(instanceMatrix[3].x)*.17,9.);
  float rest=smoothstep(5.5,6.2,phase)*(1.-smoothstep(8.48,9.,phase))*(1.-carving);
  float sweep=rest*smoothstep(6.,6.56,phase)*(1.-smoothstep(7.02,7.52,phase));
  float inspect=rest*smoothstep(7.,7.84,phase);
  if(k==19.){
   float nod=inspect*.32+.028*sin(time*3.);
   p.yz=vec2(1.34,.26)+turn(nod)*(p.yz-vec2(1.34,.26));
  }
  if(k==20.){
   float w=smoothstep(.29,.58,p.z);
   p.x-=w*.244*sweep;p.y-=w*.176*sweep;p.z+=w*.075*sweep;
  }
  if(k==21.){
   p.yz=vec2(1.13,.61)+turn(-1.52*sweep)*(p.yz-vec2(1.13,.61));
   p+=vec3(-.244,-.176,.075)*sweep;
  }
  if(k==22.){
   float angle=.87*pow(.5+.5*cos(phase*4.19),3.)*(1.-rest)+.28*rest;
   p.yz=vec2(1.34,.15)+turn(angle)*(p.yz-vec2(1.34,.15));
  }
 }
 if(k==23.||k==24.){
  float beat=mod(time+abs(instanceMatrix[3].x)*2.3,21.);
  float reach=smoothstep(14.,15.1,beat)*(1.-smoothstep(15.95,16.96,beat));
  if(k==24.)p.yz=vec2(.99,.062)+turn(-1.58*reach)*(p.yz-vec2(.99,.062));
  p.yz=vec2(1.24,0.)+turn(-1.44*reach)*(p.yz-vec2(1.24,0.));
  p.x+=reach*(.18+.067*sin(beat*6.))*smoothstep(1.24,1.48,p.y);
 }
 if(k==15.||k==23.||k==24.){
  float cycle=time*.98+instanceMatrix[3].x;
  p.x+=sin(cycle)*.031*smoothstep(.18,1.38,p.y);
  if(p.y>1.30)p.xz=turn(.33*pow(.5+.5*cos(cycle*.64),4.))*p.xz;
 }
 if(k==16.)p.z+=.097*sin(time*1.9+3.*p.y)*smoothstep(.1,1.7,-p.y);
 if(k==17.&&p.y>2.45)p.y+=.065*cos(time*1.65+p.x)*smoothstep(.71,1.5,p.z)*(1.-smoothstep(2.4,2.92,abs(p.x)));
 vec4 w=instanceMatrix*vec4(p,1.);
 if(k==14.)w.x+=2.31*sin(time*.094+w.z);
 #ifdef LIFT
 if(abs(w.z-liftY)<2.)w.y+=hoist;
 #endif
 water=0.;point=w.xyz;norm=normalize(mat3(instanceMatrix)*normal);col=color.rgb;
 vec4 q=viewMatrix*w;depth=-q.z;gl_Position=projectionMatrix*q;
}`
