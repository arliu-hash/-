import * as T from 'three';
import {noise,paperTexture,state} from './ink';

export function skyCaption(page){
  const u={hashTex:{value:noise},paperTexture:{value:paperTexture},titleWidth:{value:540},
    ink:{value:new T.Color()},paper:{value:new T.Color()}};
  const frame=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    uniform sampler2D hashTex,paperTexture;
    uniform vec3 paper,ink;
    uniform float captionTime,captionWear,titleWidth;
    float vapor(vec2 x){
      vec2 t=fract(x);t=t*t*(3.-2.*t);
      return texture2D(hashTex,(floor(x)+t+.5)/256.).r;
    }
    void main(){
      float dust=vapor(p*.77);
      float v=vapor(p*.026)*.47+vapor(p*.115)*.34+dust*.19;
      vec2 d=abs(p)-vec2(.5,.155)*titleWidth;
      float line=max(d.x,d.y)+(vapor(p*.045)-.5)*2.8+(dust-.5)*2.05;
      float stroke=max(.75*fwidth(line),.92+.47*v);
      float x=p.x/titleWidth+.5;
      if(line>stroke||captionTime<=0.||1.5*captionTime<.98*x+.55*v-.12)discard;
      if(.57*v+.27*vapor(p*.012)+.16*(1.-x)<captionWear)discard;
      vec3 base=paper*(1.+.09*(texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.74));
      gl_FragColor=vec4(mix(base,ink,.94*smoothstep(-stroke-1.,-stroke,line)),1.);
      #include <colorspace_fragment>
    }`});
  const box=new T.Mesh(new T.PlaneGeometry(820,260),frame);
  box.renderOrder=4;page.add(box);
  const tick=window.parent.bindSkyVoice?.(box,T);
  box.visible=!!tick;
  let span=600,progress=0,stop=false;
  // Reset only once the box has fully left the viewport.
  window.skyCue=(travel,paused)=>{
    progress=T.MathUtils.clamp(.49+(travel-1.27)*2.9,0,1);
    stop=paused;
    if(travel<1.27)tick?.(0,stop,span);
  };
  return (w,h,peek)=>{
    const scale=h/900, width=w/scale;
    const bw=Math.min(760,width*(width<1000?.65:.34));
    span=1.30*Math.min(width*(width<1000?.68:.37),640);
    u.titleWidth.value=bw;
    u.paper.value.set(state.paper);u.ink.value.set(state.ink);
    box.scale.setScalar(scale*.8);
    const clearance=Math.max(0,37-h*.07);
    // Follow only the translation of the spread. Text never inherits its pitch.
    box.position.set(w*((w<650?.474:.453)+.002*peek.x)-bw*scale*.4,
      h*(.854*1.18-.135+1.09*(1-window.travel)+.003*peek.y)-.155*bw*scale-clearance,1);
    box.rotation.set(.035*peek.y,-.032*peek.x,0,"YXZ");
    tick?.(progress,stop,span);
  };
}
