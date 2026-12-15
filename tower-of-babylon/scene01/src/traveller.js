import {frameInk} from './frameInk';
import {portraitCaption} from './portraitCaption';
import {quarryCamera,trackGaze} from './quarryCamera';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const common=`
 varying vec2 page;
 uniform float beat;
 ${frameInk}
 float border(vec2 p){
   vec2 d=abs(p+vec2(0.,73.))-vec2(225.,291.);
   return roughEdge(p,d);
 }
 vec3 printTone(float k){
   float fiber=texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.74;
   return mix(u_paper*(1.+.26*fiber),u_ink,clamp(k,0.,1.));
 }
`;
export function traveller(u,hatch){
 const caption=portraitCaption(u);
 const paper=new T.Scene(),figure=new T.Scene();
 const camera=new T.PerspectiveCamera(),lens=new T.PerspectiveCamera(15,1,10,8000);
 const rig=new T.Group(),actor=new T.Group();
 paper.add(rig);figure.add(actor);
 const gaze=new T.Vector2(),peek=new T.Vector2(),projection=new T.Matrix4();
 const beat={value:0},look={value:new T.Vector2()};
 const inverseFrame={value:new T.Matrix3()},resolution={value:new T.Vector2()};
 const uniforms={...u,beat,look,inverseFrame,resolution};
 const frame=new T.Mesh(new T.PlaneGeometry(510,800),new T.ShaderMaterial({
   uniforms,vertexShader:`varying vec2 page;
    void main(){page=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:hatch+common+`
    uniform vec2 look;
    void main(){
     float d=border(page);
     float outline=edgeInk(d);
     vec2 p=page+look*19.;
     // Thin moving bands of sky and a bank of pale clouds.
     vec2 a=vec2(p.x-8.*beat,p.y-.17*p.x);
     float h=a.y+33.-58.*vapor(a*.009)-20.*vapor(a*.033)-5.*vapor(a*.15);
     float wind=vapor(a*vec2(.005,.065));
     float k=.028+.11*smoothstep(-2.,2.,h)+.042*smoothstep(.51,.6,wind);
     k=max(k,outline);
     gl_FragColor=vec4(printTone(k),1.);
     #include <colorspace_fragment>
    }`
 }));
 frame.material.depthWrite=false;frame.renderOrder=-2;rig.add(frame);
 let body;
 const trim=`
   uniform mat3 inverseFrame;
   uniform vec2 resolution;
   vec2 framePoint(){
     vec3 point=inverseFrame*vec3(2.*gl_FragCoord.xy/resolution-1.,1.);
     return point.xy/point.z;
   }
   varying float drape;
   float trimEdge(vec2 q){
     // Keep shoulder and shawl continuous across the right rail. Keep the horizontal hem clipped.
     if(q.x>195.)return -364.-q.y+2.*(vapor(q*.59)-.5);
     return border(q);
   }`;
 const ready=new GLTFLoader().loadAsync('./traveller.glb').then(({scene:model})=>{
  const geometry=model.children[0].geometry;
  body=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,
   vertexShader:`
    attribute vec4 _fabric;
    varying float drape;
    uniform float beat;
    uniform vec2 look;
    varying vec3 N,P;
    varying vec2 page;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
     vec3 p=position,n=normal;P=p;
     float t=beat,stepPhase=t*3.89+.055*sin(t*1.94);
     float gust=.70+.21*sin(1.67*t)+.09*sin(2.83*t+.9);
     // Baked GLB channels isolate the connected scarf tail and rear drape.
     float tail=_fabric.x,clothWind=_fabric.y;
     drape=clothWind;
     float wave=sin(5.1*t+33.*(p.y-.902))+.26*sin(8.2*t+65.*p.y);
     vec2 knot=vec2(-.061,.902);
     p.xy=knot+rot(-tail*(.29+.245*wave)*gust)*(p.xy-knot);
     p.z+=tail*.009*sin(4.3*t+34.*p.y);
     float ripple=sin(33.*p.y+13.*p.x+4.5*t)+.29*sin(61.*p.y+7.*t);
     // A travelling fold lifts the trailing edge while the pinned shoulder stays still.
     float freeHem=1.-smoothstep(.515,.713,p.y);
     float lift=clothWind*(.009+freeHem*(.047+gust*(.056+.021*ripple)));
     p.x-=lift;
     p.y+=lift*.27+clothWind*.006*sin(4.5*t+33.*p.y-.8);
     float arm=smoothstep(.062,.107,abs(p.z))*(1.-smoothstep(.51,.77,p.y));
     float swing=sin(stepPhase-.48)+.075*sin(3.*stepPhase-.85);
     p.x+=.022*arm*sign(p.z)*swing;
     float head=smoothstep(.787,.851,p.y);
     mat2 tilt=rot(head*(.185+.011*sin(2.*stepPhase-.82)));
     vec2 neck=vec2(.002,.801);
     p.xy=neck+tilt*(p.xy-neck);n.xy=tilt*n.xy;
     mat2 yaw=rot(3.38+.049*sin(stepPhase+.18)*(1.-.77*head));
     p.xz=yaw*p.xz;n.xz=yaw*n.xz;
     p.x+=.0032*sin(stepPhase-.21);
     p.y+=.0042*sin(2.*stepPhase)+.00074*sin(4.*stepPhase-.5)+.0006*sin(stepPhase);
     p=(p-vec3(0.,.751,0.))*1580.;
     page=p.xy;N=normalMatrix*n;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:hatch+common+trim+`
    varying vec3 N,P;
    void main(){
     float d=trimEdge(framePoint());
     if(P.y<.81 && d>0.)discard;
     vec3 n=normalize(N);
     vec2 p=(P.xy+P.z*vec2(.41,-.54))*1620.;
     float dust=vapor(p*.62),wash=vapor(p*.069);
     float light=dot(n,normalize(vec3(-.59,.83,.27)))+.14*(dust-.5)+.15*(wash-.5);
     float cloth=1.-smoothstep(.772,.821,P.y);
     float beard=smoothstep(.009,.022,P.x)*(1.-smoothstep(.866,.878,P.y+.21*P.x))*
       smoothstep(.800,.819,P.y);
     float face=smoothstep(.806,.83,P.y)*(1.-smoothstep(.905,.917,P.y));
     light-=.31*beard+.135*face;
     // Raking light along the folds radiating from the pinned fabric.
     float folds=sin(122.*P.z+34.*P.y+.75*sin(beat*4.+26.*P.y));
     light+=drape*(.16+.41*smoothstep(.1,.95,folds));
     float row=dot(p,normalize(vec2(.86,.49)))/(.74*u_spacing)+.38*wash+.16*dust;
     row+=beard*(.47*dust+.28*wash);
     float w=clamp(.53+.27*beard+.18*cloth-.87*light+.31*(wash-.5),0.,1.);
     float a=clamp(fwidth(row)*.45,.08,.42);
     float lines=1.-smoothstep(w-a,w+a,abs(fract(row)-.5)*2.);
     float shade=1.-smoothstep(-.055,.05,light);
     float k=max(shade,lines*smoothstep(.03,.23,w));
     k=max(k,1.-smoothstep(.08,.26,n.z+.12*(dust-.5)));
     if(P.y<.81)k=max(k,smoothstep(-2.6,-.8,d));
     gl_FragColor=vec4(printTone(k),1.);
     #include <colorspace_fragment>
    }`
  }));
  body.frustumCulled=false;actor.add(body);
  const contour=new T.Mesh(geometry,new T.ShaderMaterial({
   uniforms,side:T.BackSide,
   vertexShader:body.material.vertexShader.replace('page=p.xy;', 'p+=1.65*n;page=p.xy;'),
   fragmentShader:hatch+common+trim+`
    varying vec3 P;
    void main(){
     if(P.y<.81 && trimEdge(framePoint())>0.)discard;
     gl_FragColor=vec4(u_ink,1.);
     #include <colorspace_fragment>
    }`
  }));
  contour.frustumCulled=false;contour.renderOrder=-1;actor.add(contour);
 });
 return {ready,playback:caption.playback,draw(renderer,offset,ptr,time,raw,dt,paused){
   trackGaze(gaze,raw.x,raw.y,dt);
   peek.lerp(ptr,1-Math.exp(-7*dt));

   const aspect=renderer.domElement.clientWidth/renderer.domElement.clientHeight;
   const h=900,w=h*aspect,scale=Math.min(1,aspect*1.59);
   caption.update(body?offset:2,w,peek,paused);
   if(!body||Math.abs(offset)>1.08)return;
   // Keep the spread lens and pivot, with a stronger response for this narrow frame.
   const distance=Math.max(w*1.07,h*1.28);
   camera.aspect=aspect;camera.position.z=distance;
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*distance)));
   camera.far=2*distance;camera.updateProjectionMatrix();camera.updateMatrixWorld();
   const travel=1.10-offset/1.09;
   const tilt=.19*(.39*T.MathUtils.smoothstep(travel,1.10,1.65)
     -.42*(1-T.MathUtils.smoothstep(travel,.24,1.10)));
   const rise=Math.max(0,tilt),pivot=h*1.008;
   rig.scale.setScalar(scale);
   // Match the wider 02A panel's perceived corner travel on this narrow frame.
   rig.rotation.set(.10*peek.y+tilt,-.105*peek.x,0,'YXZ');
   rig.position.set(Math.min(.009*w,15)*peek.x,999*offset+.012*h*peek.y+pivot*(1-Math.cos(rise)),-pivot*Math.sin(rise));
   rig.updateMatrixWorld();
   // Map projected pixels back to the tilted paper for precise hem clipping.
   const e=projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(rig.matrixWorld).elements;
   inverseFrame.value.set(e[0],e[4],e[12],e[1],e[5],e[13],e[3],e[7],e[15]).invert();
   renderer.getDrawingBufferSize(resolution.value);
   // Reach the orbit sooner while keeping the same end angles and scroll spacing.
   const orbit=offset*1.38;
   const entry=T.MathUtils.clamp(1-orbit,0,1),exit=Math.max(0,-orbit);
   quarryCamera(lens,w,entry,exit,-2*999*offset/h);
   actor.scale.setScalar(scale);
   actor.position.set(-30*gaze.x,-15*gaze.y,0);
   actor.rotation.set(.075*gaze.y,-.078*gaze.x,0,'YXZ');
   look.value.set(2.15*gaze.x,2.15*gaze.y+tilt*43.);
   beat.value=time;
   renderer.autoClear=false;renderer.clearDepth();
   renderer.render(paper,camera);renderer.render(figure,lens);renderer.render(caption.page,camera);
   renderer.autoClear=true;
 }};
}
