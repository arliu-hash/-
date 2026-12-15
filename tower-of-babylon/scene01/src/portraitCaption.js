import {frameInk} from './frameInk';
import * as T from 'three';
import {narration} from './voice';

export function portraitCaption(shared){
  const page=new T.Scene();
  const u={hashTex:shared.hashTex,paperTexture:shared.paperTexture,
    paper:shared.u_paper,ink:shared.u_ink,titleWidth:{value:460}};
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
    ${frameInk}
    void main(){
      float dust=vapor(p*.77);
      float v=vapor(p*.026)*.47+vapor(p*.115)*.34+dust*.19;
      vec2 d=abs(p)-vec2(.5,.143)*titleWidth;
      float outline=edgeInk(roughEdge(p,d));
      float x=p.x/titleWidth+.5;
      if(captionTime<=0.||1.5*captionTime<.98*x+.55*v-.12)discard;
      if(.57*v+.27*vapor(p*.012)+.16*(1.-x)<captionWear)discard;
      vec3 base=paper*(1.+.09*(texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.74));
      gl_FragColor=vec4(mix(base,ink,outline),1.);
      #include <colorspace_fragment>
    }`});
  const box=new T.Mesh(new T.PlaneGeometry(820,260),frame);
  box.renderOrder=4;page.add(box);
  const tick=narration(box,true,false,T,true);
  let lastProgress=0,lastSpan=0;
  return {page,playback(paused){
    if(lastProgress>=.49)tick(lastProgress,paused,lastSpan);
  },update(offset,w,peek,paused){
    const compact=w<1060;
    const width=compact?Math.min(460,w*.84):Math.min(460,w*.46-175);
    const x=compact?0:-175-width/2;
    const y=compact?-235:62;
    u.titleWidth.value=width;
    box.position.set(x+.002*w*peek.x,y+999*offset+2.7*peek.y,0);
    box.rotation.set(.035*peek.y,-.032*peek.x,0,'YXZ');
    // Hold the full print around centre and let the ink wear on either exit.
    const progress=1-T.MathUtils.smoothstep(Math.abs(offset),.19,.58);
    // Match 02A's text plane after its 0.8 box scale, in 900-unit page space.
    const referenceSpan=.8*1.30*Math.min(w*(w<1000?.68:.37),640);
    lastProgress=progress;
    lastSpan=Math.min(referenceSpan,width*2.45);
    tick(progress,paused,lastSpan);
  }};
}
