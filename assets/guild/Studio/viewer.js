import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=s=>document.querySelector(s)
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
document.body.prepend(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(18,1,.08,36)
const controls=new OrbitControls(camera,renderer.domElement)
controls.enableDamping=true
controls.dampingFactor=.1
controls.minDistance=.42
controls.maxDistance=50
controls.maxPolarAngle=Math.PI*.96
controls.autoRotateSpeed=.78
const mobile=matchMedia('(pointer: coarse)').matches
const target=(w,h)=>{let t=new T.WebGLRenderTarget(w,h);t.depthTexture=new T.DepthTexture(w,h);return t}
const size=mobile?1536:3072
const shadow=target(size,size), stage=target(1,1)
const sun=new T.OrthographicCamera(-2.22,2.22,2.22,-2.22,.3,10)
let center=new T.Vector3(0,.92,0),light=new T.Vector3(-.38,.82,.72).normalize()
sun.position.copy(center).addScaledVector(light,5)
sun.lookAt(center);sun.updateMatrixWorld()
const shadowMatrix=new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
const paint=new T.ShaderMaterial({
 vertexColors:true,
 uniforms:{mapSun:{value:shadow.depthTexture},light:{value:light},sp:{value:shadowMatrix}},
 vertexShader:`
 varying vec3 P,N,pigment;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=normalize(mat3(modelMatrix)*normal);
  pigment=pow(color.rgb,vec3(.4545));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 fragmentShader:`
 uniform mat4 sp;
 uniform sampler2D mapSun;
 uniform vec3 light;
 varying vec3 P,N,pigment;
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 void main(){
  vec3 n=normalize(N);
  float l=dot(n,light);
  vec3 sun=(sp*vec4(P+.0019*n+.001*light,1.)).xyz*.5+.5;
  float direct=step(sun.z,texture2D(mapSun,sun.xy).r);
  float exposure=direct*smoothstep(.065,.114,l);
  vec3 base=pigment;
  vec3 shade=base*vec3(.713,.677,.76)+vec3(.062,.053,.086);
  vec3 deep=base*vec3(.51,.49,.64)+vec3(.042,.033,.065);
  shade=mix(deep,shade,.4+.6*smoothstep(-.52,-.44,l));
  vec3 c=mix(shade,base*vec3(1.016,1.004,.97)+vec3(.021,.016,.01),exposure);
  float fres=1.-max(0.,dot(normalize(cameraPosition-P),n));
  c+=.074*pow(fres,3.)*vec3(1.,.87,.73);
  float grain=hash(gl_FragCoord.xy);
  float hatch=sin(1.08*gl_FragCoord.x+.86*gl_FragCoord.y+grain*.46);
  c-=.04*step(.79,hatch)*(1.-exposure)*smoothstep(.42,.68,grain);
  c+=(grain-.5)*.036;
  gl_FragColor=vec4(c,1.);
 }`})
const final=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
let ink=new T.ShaderMaterial({
 uniforms:{colorMap:{value:stage.texture},zMap:{value:stage.depthTexture},px:{value:new T.Vector2()},weight:{value:1}},
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 u;
 uniform vec2 px;
 uniform sampler2D colorMap,zMap;
 uniform float weight;
 float z(vec2 p){return .08*36./(36.-texture2D(zMap,p).r*35.92);}
 float rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
  vec3 c=texture2D(colorMap,u).rgb;
  float d=z(u),line=0.,details=0.;
  vec3 paper=mix(vec3(.991,.981,.956),vec3(.934,.912,.861),smoothstep(.10,.76,length(u-.5)));
  if(d>35.)c=paper;
  for(int i=0;i<4;i++){
   vec2 dir=vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.);
   vec2 q=u+px*dir;
   float diff=z(q)-d;
   line=max(line,smoothstep(d*.0014,d*.0068,abs(diff))*(diff<0.?.72:.9));
   details=max(details,smoothstep(.15,.56,length(texture2D(colorMap,q).rgb-c)));
  }
  if(d>35.)details=0.;
  c=mix(c,vec3(.094,.078,.092),weight*max(line,.53*details)*(.91+.09*rnd(gl_FragCoord.xy)));
  c+=.035*(rnd(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(c,1.);
 }`})
final.add(new T.Mesh(new T.PlaneGeometry(2,2),ink))
let root,dirty=true,view=0,proof=false
function bake(){
 scene.overrideMaterial=new T.MeshBasicMaterial()
 renderer.setRenderTarget(shadow);renderer.render(scene,sun)
 scene.overrideMaterial.dispose();scene.overrideMaterial=null
 renderer.setRenderTarget(null);dirty=true
}
function draw(){
 renderer.setRenderTarget(stage);renderer.render(scene,camera)
 renderer.setRenderTarget(null);renderer.render(final,ortho);dirty=false
}
let selected=0,lightMode=mobile,turns=[0,0,0]
const poseY=[.92,.92,.92,.95,1.63,1.16]
const az=[0,Math.PI/2,Math.PI,-.65,.07,.28]
function pose(i){
 view=i;controls.autoRotate=false;$('#spin').classList.remove('on')
 let a=az[i],h=i===3?.18:i===5?.08:.026,y=poseY[i]
 if(selected&&i===4)a=[0,1.06,-1.61,-1.14][selected]
 turns=selected?[0,0,0]:i===4?[1.06,-1.61,-1.14]:[a,a,a]
 if(!selected)a=0
 root.children.forEach((m,j)=>m.rotation.y=-turns[j]);bake()
 if(selected&&i===5)a=[0,-.91,-.24,-.43][selected]
 const height=i===4?.76:i===5?1.19:2.08
 const width=selected?(i===4?.68:i===5?1.28:1.36):3.42
 const dist=Math.max(height,width/camera.aspect)*3.23*(proof?1:1.19)
 let x=selected&&i===4?[0,.03,-.04,-.12][selected]:0
 if(selected===2&&i===5)x=-.17
 if(selected===3&&i===5)x=-.11
 if(!selected&&i===4)y=.96
 controls.target.set(x,y,0)
 camera.position.set(x+Math.sin(a)*Math.cos(h)*dist,y+Math.sin(h)*dist,Math.cos(a)*Math.cos(h)*dist)
 controls.enableDamping=false;controls.update();controls.enableDamping=true
 document.querySelectorAll('[data-pose]').forEach(b=>b.classList.toggle('on',+b.dataset.pose===i))
 dirty=true
}
function sizeView(){
 const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio*1.58,mobile?1.55:2.36,3600/Math.max(w,h))
 renderer.setSize(w,h);renderer.setPixelRatio(ratio)
 stage.setSize(Math.floor(w*ratio),Math.floor(h*ratio));ink.uniforms.px.value.set(.81/stage.width,.81/stage.height)
 camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true
}
sizeView();addEventListener('resize',()=>{sizeView();pose(view)})
controls.addEventListener('change',()=>dirty=true)
function frame(){requestAnimationFrame(frame);controls.update();if(dirty)draw()}
const cache={}, keys=['Artisan','Mason','Surveyor'],cols=[-1.075,.125,1.2]
async function show(which){
 selected=which
 const key=lightMode?'lite':'full'
 if(!cache[key]){
   const g=new T.Group()
   for(const encoded of window.assets[key]){
     let buf=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer
     const layer=(await new GLTFLoader().parseAsync(buf,'')).scene
     layer.traverse(m=>{if(m.isMesh)m.material=paint})
     g.add(layer)
   }
   cache[key]=g
 }
 if(root)scene.remove(root)
 root=cache[key];scene.add(root)
 root.children.forEach((m,j)=>{
   m.visible=!which||j===which-1
   m.position.x=which?0:cols[j];m.rotation.y=-turns[j]
   m.children.forEach(o=>o.visible=$('#c'+parseInt(o.name)).checked)
 })
 document.querySelectorAll('[data-role]').forEach(b=>b.classList.toggle('on',+b.dataset.role===which))
 $('#mode').textContent=lightMode?'轻量版':'精细版'
 bake()
}
async function start(){
 const names=['身体与鞋履','衣袍与围裙','面部与胡须','头发与头饰','背架与挂具','工具与机械']
 names.forEach((s,i)=>{
   const l=document.createElement('label');l.innerHTML='<input id="c'+i+'" type="checkbox" checked>'+s
   l.firstChild.onchange=()=>show(selected); $('#layers').append(l)
 })
 await show(0)
 $('#mode').onclick=async()=>{lightMode=!lightMode;await show(selected)}
 document.querySelectorAll('[data-role]').forEach(b=>b.onclick=async()=>{await show(+b.dataset.role);pose(0)})
 document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>pose(+b.dataset.pose))
 $('#spin').onclick=e=>{controls.autoRotate=!controls.autoRotate;e.currentTarget.classList.toggle('on',controls.autoRotate)}
 $('#menu').onclick=()=>{$('#layers').hidden=!$('#layers').hidden}
 $('#save').onclick=()=>{draw();let a=document.createElement('a');a.href=renderer.domElement.toDataURL();a.download=(keys[selected-1]||'Guild')+'.png';a.click()}
 pose(0);frame();$('#load').remove()
 window.preview=async (id,i,lite=false)=>{proof=true;lightMode=lite;await show(id);pose(i);draw()}
}
start().catch(e=>{$('#load').textContent='载入失败 · '+e.message;console.error(e)})
