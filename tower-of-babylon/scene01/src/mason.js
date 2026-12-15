import {quarryCamera,trackGaze} from './quarryCamera';
import {narration,soundContext} from './voice';
import {inkMaterial} from './stones';
import {chips} from './chips';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const section=[[-.14,.064],[-.113,.041],[-.087,.052],[-.056,.015],[-.033,.024],[.002,-.013],[.032,-.004],[.06,-.025],[.083,-.012],[.108,-.019],[.133,0]];
const cutProfile=section.slice(1).map(([y,x],i)=>{
 const [prevY,prevX]=section[i];
 return `seam+=${(x-prevX).toFixed(6)}*clamp((P.y-(${prevY}))/${(y-prevY).toFixed(6)},0.,1.);`;
}).join('\n');
export function mason(canvas,u,hatch){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(15,1,10,8000);
 cam.position.z=3400;cam.fov=2*Math.atan(450/3400)*180/Math.PI;
 const root=new T.Group(),arm=new T.Group(),slab=new T.Group();
 scene.add(root); root.add(arm,slab);
 const ray=new T.Raycaster(),mouse=new T.Vector2(4,4),gaze=new T.Vector2();
 const damage={value:0},parts=[];
 let tip,hand,ready=false,stage=0,elapsed=0,phase=0,age=10,clock=0,enabled=false,hover=false,down;
 let lift=0,windup=0;
 const clamp=x=>Math.max(0,Math.min(1,x));
 function ink(kind,rim=false){
   return new T.ShaderMaterial({uniforms:{...u,damage},side:rim?T.BackSide:T.FrontSide,
    vertexShader:`varying vec3 P,N;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      N=normalize(normalMatrix*normal);P=position;
      ${rim&&kind!=='chip'?'v.xyz+=N*1.85;':''}
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:hatch+`
    varying vec3 P,N;uniform float damage;
    void main(){
      vec3 n=normalize(N);
      vec2 p=(P.xy+P.z*vec2(.23,-.71))*${kind==='chip'?'12.':'930.'};
      float grit=vapor(p*.51),drag=vapor(p*.068);
      float d=dot(n,normalize(vec3(-.46,.84,.49)));
      float tone=clamp(.69-.94*d+.24*(drag-.5)+.24*(grit-.5),0.,1.);
      ${kind==='hand'?`tone+=.19*(1.-smoothstep(.115,.155,P.x));`:''}
      vec2 pen=rotateInk(${kind==='hand'?'.88':'.16'})*p;
      float row=pen.y/(.82*u_spacing)+.56*drag+.19*grit;
      float f=abs(fract(row)-.5)*2.;
      float w=.81*tone+.41*(vapor(vec2(pen.x*.046,floor(row)*2.3))-.5);
      float ink=1.-smoothstep(w-.14,w+.14,f);
      ink=max(ink,smoothstep(.76,.89,tone));
      ink=max(ink,step(.9,grit)*.8);
      ink=max(ink,1.-smoothstep(.09,.3,n.z+.17*(grit-.5)));
      ${kind==='hand'?`
        // Reserve broad paper highlights and solid shadow masses on skin.
        float skin=smoothstep(.24,.36,P.x);
        float light=d+.12*(grit-.5)+.12*(drag-.5);
        float shade=1.-smoothstep(.105,.18,light);
        float dry=ink*(1.-smoothstep(.17,.36,light))*smoothstep(.36,.72,drag);
        float contour=1.-smoothstep(.14,.3,n.z+.14*(grit-.5));
        ink=mix(ink,max(max(shade,dry),contour),skin);
      `:kind==='chip'?`
        float stripe=abs(fract(row)-.5)*2.;
        float aa=clamp(fwidth(row)*.65,.09,.45);
        float stroke=1.-smoothstep(w-aa,w+aa,stripe);
        ink=max(stroke*smoothstep(.13,.35,tone),smoothstep(.72,.97,tone));
        ink=max(ink,1.-smoothstep(.05,.28,n.z+.2*(grit-.5)));
      `:`
        // Follow the same cross section as the two actual halves.
        float seam=.064;
        ${cutProfile}
        float along=P.z-.12+max(0.,.114-P.y);
        float crack=P.x-seam+.0017*(grit-.5);
        float reach=damage*.233;
        float tipWidth=smoothstep(0.,.085,reach-abs(along));
        float width=(.0016+.001*damage)*tipWidth;
        float branch=abs(crack-.32*(along-.065)-.004*sin(along*86.));
        float forks=(1.-smoothstep(.0004,.002,branch))*smoothstep(.065,.084,along)*(1.-smoothstep(.16,.26,along));
        if(damage>0. && abs(along)<reach)
           ink=max(ink,max(1.-smoothstep(width*.45,width+.001,abs(crack)),forks*tipWidth));
        if(abs(P.x)<.08 && abs(n.x)>.66)ink=max(ink,.88);
      `}
      ${rim?'ink=1.;':''}
      float fiber=texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.739;
      vec3 paper=u_paper*(1.+fiber*3.6*u_grain);
      gl_FragColor=vec4(mix(paper,u_ink,ink*.985),1.);
      #include <colorspace_fragment>
    }`});
 }
 const loader=new GLTFLoader();
 function add(g,parent,kind){
   if(!g.attributes.normal)g.computeVertexNormals();
   const mesh=new T.Mesh(g,ink(kind));
   mesh.add(new T.Mesh(g,ink(kind,true)));parent.add(mesh);return mesh;
 }
 let started=false,error=false;
 async function load(renderer){
   started=true;
   try{
     const [a,b]=await Promise.all(['pick','slab_split'].map(x=>loader.loadAsync('./'+x+'.glb')));
     a.scene.traverse(o=>{if(o.isMesh)hand=add(o.geometry,arm,'hand')});
     b.scene.traverse(o=>{if(o.isMesh){
       const vertices=o.geometry.attributes.position;
       // Extend just the outer ends. Leave the fracture and material scale intact.
       for(let i=0;i<vertices.count;i++){
         const x=vertices.getX(i);
         vertices.setX(i,x+Math.sign(x)*Math.max(0,Math.abs(x)-.42)*.86);
       }
       const m=add(o.geometry,slab,'slab');
       o.geometry.computeBoundingBox();m.userData.side=o.geometry.boundingBox.min.x<-.5?-1:1;parts.push(m);
     }});
     // Probe the actual top at the central join.
     ray.set(new T.Vector3(-.012,1,.12),new T.Vector3(0,-1,0));
     tip=ray.intersectObjects(parts,false)[0]?.point||new T.Vector3(0,.119,.12);
     debris.bake();
     renderer.compile(scene,cam);
     ready=true;
   }catch(e){error=true;console.error(e)}
 }
 const debris=chips(slab,parts,ink('chip'),ink('chip',true));
 const frame=inkMaterial(3,u,hatch);
 frame.uniforms.titleWidth={value:500};
 const box=new T.Mesh(new T.PlaneGeometry(1200,400),frame);
 // Constant camera depth keeps the type upright through the quarry orbit.
 scene.add(cam);cam.add(box);
 const voice=narration(box,true);
 let strike;
 const fallback=new Audio('./strike.mp3');
 fallback.preload='auto';
 if(soundContext)fetch(fallback.src).then(r=>r.arrayBuffer())
   .then(bytes=>soundContext.decodeAudioData(bytes)).then(buffer=>strike=buffer).catch(()=>{});
 function prepareSound(){
   soundContext?.resume().catch(()=>{});
 }
 function impact(){
   stage++;age=0;debris.emit(stage,tip);
   if(strike&&soundContext.state==='running'){
     const hit=soundContext.createBufferSource();
     hit.buffer=strike;hit.connect(soundContext.destination);hit.start(0,.165);
   }else{
     fallback.currentTime=.165;fallback.play().catch(()=>{});
   }
 }
 function point(e){
   const b=canvas.getBoundingClientRect();
   mouse.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
 }
 const sample=new T.Vector3(),clip=new T.Matrix4();
 function over(){
   if(!enabled||!ready||stage===3||phase)return false;
   if(Math.abs(mouse.x)>1||Math.abs(mouse.y)>1)return false;
   // A narrow screen-space margin around the moving silhouette, shared by hint and click.
   clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(hand.matrixWorld);
   const vertices=hand.geometry.attributes.position;
   const w=canvas.clientWidth,h=canvas.clientHeight,radius=Math.min(22,Math.max(12,h*.022));
   for(let i=0;i<vertices.count;i+=5){
     sample.fromBufferAttribute(vertices,i).applyMatrix4(clip);
     const dx=(sample.x-mouse.x)*w*.5,dy=(sample.y-mouse.y)*h*.5;
     if(dx*dx+dy*dy<radius*radius)return true;
   }
   ray.setFromCamera(mouse,cam);return ray.intersectObject(hand,false).length>0;
 }
 canvas.addEventListener('pointermove',point);
 canvas.addEventListener('pointerleave',()=>mouse.set(4,4));
 canvas.addEventListener('pointerdown',e=>{point(e);down=over()?mouse.clone():null;if(down)prepareSound()});
 canvas.addEventListener('pointercancel',()=>down=null);
 canvas.addEventListener('pointerup',e=>{
   point(e);
   if(!down||!enabled||mouse.distanceTo(down)>.05||phase)return;
   down=null;elapsed=0;phase=1;
   windup=-.118+.009*Math.sin(clock*1.9)-lift;
 });
 return (renderer,t,dt,paused,exit=0)=>{
   if(t>-.72&&!started)load(renderer);
   enabled=t>.91&&!paused;
   if(t<=0||!ready){
     voice(0,paused,frame.uniforms.titleWidth.value);
     canvas.canStrike=false;
     hover=false;phase=0;lift=0;down=null;
     return error?'模型加载失败':'加载石板中';
   }
   const width=900*canvas.clientWidth/canvas.clientHeight;
   // Orbit the slab as it recedes. Keep the original off-axis framing.
   quarryCamera(cam,width,t,exit);
   clock+=dt;elapsed+=dt;age+=dt;
   lift+=((hover&&!phase?.021:0)-lift)*(1-Math.exp(-dt*14));
   const scale=Math.min(1,width/1180);
   const size=Math.max(408,Math.min(1100,width*.76));
   const length=Math.max(550,width*.62);
   const mx=mouse.x>1?0:mouse.x,my=mouse.x>1?0:mouse.y;
   trackGaze(gaze,mx,my,dt);
   const narrow=width<1000;
   const bw=Math.min(625,width*(narrow?.72:.316));
   frame.uniforms.titleWidth.value=bw;
   const topMargin=Math.max(85,900*62/canvas.clientHeight);
   box.position.set((narrow?-.065:-.294)*width-6*gaze.x,
     450-topMargin-.155*bw+(1-t)*1040-5*gaze.y,-3490);
   box.rotation.set(.035*gaze.y,-.032*gaze.x,0);
   voice(t,paused,Math.min(width*.37,640)*(4200/4314)/(3400/3489));
   root.position.set(-width*(.055+.135*(1-scale))-19*gaze.x,(1-t)*1070-9*gaze.y,0);
   root.rotation.y=-.047*gaze.x;
   slab.scale.set(length,740*scale,560*scale);slab.position.y=-197*scale;
   slab.rotation.x=.21+.032*gaze.y;
   const contact=tip.clone().multiply(slab.scale).applyQuaternion(slab.quaternion).add(slab.position);
   const rest=-.118+.009*Math.sin(clock*1.9)-lift;
   let angle=rest;
   if(phase===1){
     const peak=-.209-.011*stage;
     if(elapsed<.24)angle=T.MathUtils.lerp(windup,peak,T.MathUtils.smoothstep(elapsed,0,.24));
     else if(elapsed<.43){
       const v=(elapsed-.24)/.19;
       angle=peak*(1-v*v);
     }else{
       angle=0;phase=2;elapsed=0;impact();
     }
   }else if(phase===2){
     // Damped recoil followed by a smooth return to the current idle pose.
     const v=clamp(elapsed/.48);
     const bounce=1-Math.exp(-5.8*v)*Math.cos(7*v);
     angle=rest*T.MathUtils.lerp(bounce,1,T.MathUtils.smoothstep(v,.65,1));
     if(v>=1)phase=0;
   }
   damage.value=stage?stage-1+clamp(age*7):0;
   for(const m of parts){
     const side=m.userData.side;
     const flight=stage===3?Math.max(0,age-.064-(side>0?.018:0)):0;
     const slide=1-(1-clamp(flight/.26))**3;
     // The heavier half stays nearly planted. The other drops and settles.
     const fall=clamp((flight/.155)**2);
     const after=Math.max(0,flight-.155);
     const settle=fall-.12*Math.abs(Math.sin(after*34))*Math.exp(-after*13);
     m.position.x=side*(side>0?.031:.009)*slide;
     m.position.y=-(side>0?.042:.008)*settle;
     m.rotation.z=side*(side>0?.032:.008)*settle;
     m.rotation.y=side*.026*slide;
   }
   root.position.y+=Math.sin(age*111)*Math.exp(-age*20)*9;
   const pivot=new T.Vector3(size*.82,size*.35,0);
   const free=clamp(-angle/.118);
   arm.rotation.set(gaze.y*.045*free,gaze.x*.049*free,angle);
   arm.scale.setScalar(size);
   arm.position.copy(contact).add(pivot).sub(pivot.clone().applyQuaternion(arm.quaternion));
   arm.position.y+=(1-t)*105;
   root.updateMatrixWorld(true);
   debris.update(dt);
   hover=canvas.canStrike=over();
   renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true;
   return stage===3?'石板已凿开':'点击石镐敲击 · '+stage+'/3';
 };
}
