import * as T from 'three'
import { washes } from '../../../atelier/press.mjs'

// The loom, leaves and bells each deform about their own root. The orbit and
// crown matrices are borrowed from the two animated Forma groups.
export function weaving(u, crown, orbit) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...u, crownFrame: { value: crown.matrix }, orbitFrame: { value: orbit.matrix } },
    vertexShader: `
 attribute vec3 source,dye,anchor;
 attribute vec4 info;
 varying vec3 world,colour,uvm;
 varying vec4 type;
 uniform mat4 crownFrame,orbitFrame;
 uniform float clock,season,wind,drawing;
 void main(){
   float k=info.x,seed=info.z,t=clock,h=source.y;
   float breeze=wind*(sin(1.39*t+seed*.31)+.26*sin(2.32*t+seed+4.*h));
   float delay=.04+.035*length(anchor.xz)+.11*sin(seed);
   float wake=smoothstep(delay,delay+.19,season);
   vec3 v=position;
   if(k<1.5){
     if(k>.5){
        float f=.54+.46*max(wake,.83*step(.55,fract(seed*.713)));
        f+=.114*sin(seed+t*.94)*(1.-wake)+.081*drawing;
        v.xz*=f; v.y+=(1.-f)*length(position.xz)*.69;
     }
     v.y+=.004*sin(t*1.81+dot(anchor.xz,vec2(3.2,5.1)))+.012*position.x*breeze;
   }else if(k<3.5){
     float a=min(1.,abs(h)*.73);
     if(info.w==1.)v*=.26+.74*smoothstep(.19,.78,season);
     v.xz+=vec2(.092,.047)*breeze*a*a;
   }else if(k<4.5){
     float l=clamp(-h/2.4,0.,1.);
     vec2 dir=normalize(vec2(sin(seed),1.));
     v.xz+=l*dir*(.19*breeze+.068*sin(6.*source.x+3.*t+4.*h));
     v.y+=l*l*(.041+.038*breeze);
   }else{
     v.x+=v.y*(.11*breeze+.18*sin(4.*t+seed)*sin(season*3.14159));
     v.z+=v.y*.08*cos(1.74*t+seed);
   }
   world=anchor+v;
   if(info.w==1.)world=(crownFrame*vec4(world,1.)).xyz;
   if(info.w==2.)world=(orbitFrame*vec4(world,1.)).xyz;
   vec3 rgb=dye;
   if(k<.5)rgb=mix(dye,vec3(.45,.69,.43),fract(seed*.131)*.84);
   if(k>.5 && k<3.5 && dye.r>dye.g*1.06){
     float family=mod(info.y,3.);
     if(family==1.)rgb=mix(rgb,vec3(1.,.49,.115)+dye.g*vec3(.0,.45,.55),.79);
     if(family==2.)rgb=mix(rgb,vec3(.56,.22,.69)+dye.g*vec3(.58,.73,.39),.71);
     rgb=mix(rgb,vec3(1.,.79,.52),.18*wake);
   }
   colour=rgb;type=vec4(k,info.y,wake,seed);uvm=source;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
    fragmentShader: `
 ${washes}
 varying vec3 world,colour,uvm;
 varying vec4 type;
 uniform float clock,season;
 float nib(float x,float w){
   float aa=clamp(fwidth(x),.0003,.048);
   return 1.-smoothstep(w,w+aa,abs(x));
 }
 void main(){
   vec3 n=normalize(cross(dFdx(world),dFdy(world)));
   float lit=dot(n,normalize(vec3(13.,23.,11.)));
   float k=type.x,dist=distance(world,cameraPosition);
   float sun=.31+.69*smoothstep(-.26,.18,lit);
   vec3 base=colour;
   vec3 gold=vec3(1.,.765,.32);
   if(k<.5){
     float a=atan(uvm.z,uvm.x),r=length(uvm.xz);
     float rays=nib(sin(9.*a+1.3*r)*r,.0025);
     float rim=nib(r-.286-.012*sin(-13.*a),.004);
     base=mix(base,vec3(.9,.91,.55),.47*rays+.56*rim);
     base*=.67+.33*smoothstep(.04,.22,r);
   }else if(k<1.5){
     float r=length(uvm.xz);
     base=mix(base,vec3(1.,.943,.81),.63*smoothstep(.066,.185,r));
     base+=vec3(.18,.083,.01)*type.z;
     sun=.66+.34*sun;
   }else if(k<3.5){
     if(colour.r<=colour.g)base*=.85+.23*smoothstep(.02,.19,length(uvm.xz));
     else {base+=vec3(.07,.042,.018)*type.z;sun=max(sun,.62);}
   }else if(k<4.5 && uvm.y<-.01){
     // Loom pattern: hand-inked border, a solar disk and four hanging wheat leaves.
     vec2 p=vec2(abs(uvm.x),-uvm.y);
     base=type.y>.5?vec3(.80,.275,.192):vec3(.107,.329,.551);
     float f=p.y+.098*sin(2.8*p.x);
     float band=max(nib(p.x-.34,.012),nib(p.x-.3,.004));
     band=max(band,nib(abs(floor(p.y*5.)*.2-p.y+.1)+abs(p.x-.327)-.062,.009)*step(.28,p.x));
     float disk=length(vec2(p.x,p.y-.57));
     float flower=max(nib(disk-.194,.006),1.-smoothstep(.099,.113,disk));
     flower=max(flower,nib(disk-.24,.018)*step(.6,cos(12.*atan(p.x,p.y-.57))));
     float spike=abs(fract((p.y+p.x*1.47)*3.36)-.5);
     float leaf= (1.-smoothstep(.06,.16,spike))*smoothstep(.0,.048,p.x)*(1.-smoothstep(.13,.25,p.x));
     float stalk=max(leaf,nib(p.x,.009))*step(.92,p.y)*step(p.y,1.93);
     float hem=nib(p.y-2.007-.28*p.x,.025);
     float motif=max(max(band,flower),max(stalk,hem));
     base=mix(base,gold,motif);
     base*=.87+.13*cos(uvm.z*34.);
     sun=.65+.35*sun;
   }else if(k>4.5){
      float glimmer=.5+.5*sin(type.w+clock*2.6);
      base+=vec3(.25,.22,.10)*glimmer*(.6+.68*season);
      sun=max(sun,.52);
   }
   vec3 c=base*(vec3(.56,.59,.73)+sun*vec3(.51,.44,.30));
   if(bp_active>.5)c=finishInk(atmosphere(wash(c,base,sun,.46),dist,0.),n,world,0.);
   gl_FragColor=vec4(c,1.);
 }`,
  })
}
