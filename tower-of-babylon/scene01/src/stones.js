import {narration} from './voice';
import {separate} from './separate';
import * as T from 'three';

// Coordinates are fractions of the page. Size is in units of page height.
const layout=[
 [.005,.95,412,0,.75],[.338,.966,217,3,-.72],[.155,.59,165,4,1.24],
 [.102,.327,68,1,1.14],[.284,.215,155,5,1.05],[.421,.105,116,0,.56],
 [.395,.335,79,6,1.13],[.678,.395,131,4,1.15],[.832,.27,212,0,-.82],
 [.968,.845,452,4,.76],[.7,.91,84,2,-.39],[.22,.371,24,3,.62],
 [.337,.844,31,2,.76],[.757,.153,36,5,1.42],[.748,.71,50,1,.82]
];
export function stones(canvas,uniforms,hatch,redraw){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(450/4200)*180/Math.PI,1,5,9000);
 camera.position.z=4200;
 const pointer=new T.Vector2(1e5,0),groups=[];
 let speed=0,last=0;
 function track(e){
   const now=performance.now(),b=canvas.getBoundingClientRect();
   const x=(e.clientX-b.left-b.width/2)*900/b.height,y=(b.top+b.height/2-e.clientY)*900/b.height;
   speed=Math.min(1,Math.hypot(pointer.x-x,pointer.y-y)/Math.max(now-last,8)/2);
   last=now;pointer.set(x,y);
 }
 canvas.addEventListener('pointermove',track);
 canvas.addEventListener('pointerdown',track);
 const leave=()=>pointer.set(1e5,0);
 canvas.addEventListener('pointerleave',leave);
 canvas.addEventListener('pointercancel',leave);
 canvas.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
 window.addEventListener('blur',leave);

 const [face,rim,frame]=[0,1,3].map(pass=>inkMaterial(pass,uniforms,hatch));
 const box=new T.Mesh(new T.PlaneGeometry(1200,400),frame);
 scene.add(box);
 frame.uniforms.titleWidth={value:500};
 const voice=narration(box);
 Promise.all(['rocks','cuts'].map(name=>fetch('./'+name+'.json').then(r=>r.json()))).then(([data,cuts])=>{
   const models=data.map(parts=>parts.map(([vertices,index])=>{
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(index);
     g.computeBoundingBox();
     const center=g.boundingBox.getCenter(new T.Vector3());
     g.center();g.computeVertexNormals();
     return {g,center};
   }));
   for(const [x,y,size,id,angle] of layout){
     const group=new T.Group();scene.add(group);group.rotation.z=angle;
     const bits=models[id].map(({g,center},i)=>{
       const bit=new T.Group();group.add(bit);
       for(const mat of [face,rim])bit.add(new T.Mesh(g,mat));
       return {bit,center,i,f:0,velocity:0};
     });
     groups.push({group,bits,x,y,size,angle,cuts:cuts[id]});
   }
   redraw();
 });
 let clock=0;
 const gaze=new T.Vector2(),aim=new T.Vector2();
 const home=new T.Vector3();
 return (renderer,progress,dt,paused,advance)=>{
   const travel=(.61+.19*Math.min(1,canvas.clientWidth/canvas.clientHeight/1.4))*(1-progress)-advance*1.35;
   const width=900*canvas.clientWidth/canvas.clientHeight;
   camera.aspect=width/900;camera.updateProjectionMatrix();
   frame.uniforms.titleWidth.value=Math.min(width*.37,640);
   speed*=Math.exp(-dt*6);
   if(!progress||advance>=1)return voice(0,paused,frame.uniforms.titleWidth.value);
   clock+=dt;
   if(pointer.x>1e4)aim.set(0,0);
   else aim.set(pointer.x*2/width,pointer.y/450);
   gaze.lerp(aim,1-Math.exp(-dt*4.8));
   const room=Math.min(1,width/1050);
   box.position.set(room*(4*Math.sin(.51*clock)-17*gaze.x),
     -50+travel*1160+6*Math.cos(.63*clock)-16*gaze.y,-115+12*Math.sin(.48*clock));
   voice(progress-advance,paused,frame.uniforms.titleWidth.value);
   box.rotation.set(.12*gaze.y+.025*Math.sin(.44*clock)+travel*.12,
     -.18*gaze.x+.032*Math.cos(.51*clock),.009*Math.sin(.65*clock));
   for(const {group,bits,x,y,size,angle,cuts} of groups){
     const span=size*1.28*Math.min(1.25,width/1120);
     const depth=.16+size/440,phase=clock*(.52+.31*x)+x*31+y*17;
     const drift=Math.min(1,width/1050);
     // Separate nearby rocks in depth while preserving projected framing.
     const layer=size>300?1530:size>200?850:size>=130?260:size>=75?-550:size>=40?-910:-1150;
     const z=layer+18*Math.cos(phase);
     const projection=1-z/4200,scale=span*projection;
     group.position.set((x-.5)*width+drift*(6*Math.cos(phase)-34*depth*gaze.x),
       (.5-y)*900+travel*(940+460*depth)+drift*(10*Math.sin(phase)-24*depth*gaze.y),z);
     group.position.x*=projection;group.position.y*=projection;
     group.rotation.set(.068*Math.sin(phase*.83)+.13*gaze.y,
       .085*Math.cos(phase)-.16*gaze.x,angle+.035*Math.sin(phase));
     for(const b of bits){
       const {center:c,bit,i}=b;
       home.copy(c).multiplyScalar(scale).applyQuaternion(group.quaternion).add(group.position);
       home.multiplyScalar(4200/(4200-home.z));
       const distance=Math.hypot(home.x-pointer.x,home.y-pointer.y);
       const target=(1-T.MathUtils.smoothstep(distance,15,78+span*.48))*(1+.55*speed);
       for(let t=dt;t>0;t-=.01){
         const h=Math.min(.01,t),k=target>b.f?15+i%4*2:9;
         b.velocity+=((target-b.f)*k*k-1.62*k*b.velocity)*h;
         b.f+=b.velocity*h;
       }
       const f=T.MathUtils.clamp(b.f,0,1.15)*(size>300 ? .52 : .36);
       bit.scale.setScalar(scale*.987);
       bit.position.copy(c).multiplyScalar(scale*(1+.85*f));
       bit.position.z+=scale*f*(.27+.15*Math.sin(i));
       bit.rotation.set(.42*f*Math.sin(i*3.7),.5*f*Math.cos(i*1.37),.46*f*Math.sin(i+2));
     }
     separate(bits,cuts,scale);
   }
   renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true;
 };
}
export function inkMaterial(pass,uniforms,hatch){
 return new T.ShaderMaterial({
   uniforms:{...uniforms},side:pass===1?T.BackSide:T.FrontSide,
   vertexShader:`varying vec3 P,N,S;
   void main(){
     vec4 w=modelMatrix*vec4(position,1.);
     N=normalMatrix*normal; S=position*length(modelMatrix[0].xyz);
     ${pass===1?'w.xyz+=normalize(N)*2.05;':''}
     P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
   }`,
   fragmentShader:hatch+`
   varying vec3 P,N,S;uniform float titleWidth,captionTime,captionWear;
   void main(){
    vec2 p=${pass===3?'S':'P'}.xy;
    float dust=vapor(p*.77);
    float v=vapor(p*.026)*.47+vapor(p*.115)*.34+dust*.19;

    vec3 n=normalize(N);
    float d=dot(n,normalize(vec3(-.65,.79,.66)));
    // Lock the engraved strokes to each shard as it turns.
    vec2 sheet=S.xy+S.z*vec2(.34,-.56);
    vec2 pen=rotateInk(.89)*sheet;
    float tooth=vapor(sheet*.68);
    float wave=.54*vapor(sheet*.059)+.18*tooth;
    float t=clamp(.68-.91*d+.21*(tooth-.5),0.,1.);
    float lane=pen.y/(.88*u_spacing)+wave;
    float drag=vapor(vec2(pen.x*.056,floor(lane)*5.8));
    float weight=t*.84+.36*(drag-.5);
    float aa=clamp(fwidth(lane)*.64,.065,.25);
    float ink=1.-smoothstep(weight-aa,weight+aa,abs(fract(lane)-.5)*2.);
    float crossLine=abs(fract((sheet.x-.38*sheet.y)/4.6+wave)-.5)*2.;
    ink=max(ink,1.-smoothstep(t-.83,t-.58,crossLine));
    ink=max(ink,smoothstep(.76,.88,t));
    ink=max(ink,1.-smoothstep(.15,.36,n.z+.2*(tooth-.5)));
    ink=max(ink,step(.9,tooth)*.75);
    ${pass===1?'ink=.98;':''}
    ${pass===3?`
      vec2 b=vec2(titleWidth*.5,titleWidth*.155);
      float line=max(abs(p.x)-b.x,abs(p.y)-b.y);
      float wobble=(vapor(p*.045)-.5)*2.8+(dust-.5)*2.05;
      float strokeWidth=max(.75*fwidth(line),.92+.47*v);
      if(abs(line+wobble)>strokeWidth)discard;
      float threshold=.98*(p.x/titleWidth+.5)+.55*v-.12;
      if(captionTime<=0. || captionTime<threshold)discard;
      float resistance=.57*v+.27*vapor(p*.012)+.16*(.5-p.x/titleWidth);
      if(resistance<captionWear)discard;
      ink=.94;
    `:''}
    vec3 paper=u_paper*(1.+u_grain*(texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.739)*3.6);
    gl_FragColor=vec4(mix(paper,u_ink,ink),1.);
    #include <colorspace_fragment>
   }`
 });
 }
