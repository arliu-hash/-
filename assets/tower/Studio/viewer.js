import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=s=>document.querySelector(s)
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
document.body.prepend(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.6,850)
const controls=new OrbitControls(camera,renderer.domElement)
controls.enableDamping=true
controls.dampingFactor=.1
controls.minDistance=6
controls.maxDistance=520
controls.maxPolarAngle=Math.PI*.96
controls.autoRotateSpeed=.78
const mobile=matchMedia('(pointer: coarse)').matches
const target=(w,h)=>{let t=new T.WebGLRenderTarget(w,h);t.depthTexture=new T.DepthTexture(w,h);return t}
const size=mobile?1536:3072
const shadow=target(size,size), stage=target(1,1)
const sun=new T.OrthographicCamera(-80,80,80,-80,5,350)
let center=new T.Vector3(0,55,0),light=new T.Vector3(.75,.57,.51).normalize()
sun.position.copy(center).addScaledVector(light,180)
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
  vec3 sun=(sp*vec4(P+.095*n+.048*light,1.)).xyz*.5+.5;
  float lit=step(sun.z,texture2D(mapSun,sun.xy).r);
  float outside=length(P.xz)+P.y*.329-49.;
  float ambient=smoothstep(-10.,1.,outside);
  if(P.y>94.)ambient=max(ambient,smoothstep(94.,108.,P.y));
  float facing=dot(normalize(vec3(P.x,.001,P.z)),n);
  vec3 base=pigment;
  vec3 dusk=mix(vec3(.30,.25,.40),vec3(.61,.53,.71),ambient*.81+.19*max(0.,facing));
  vec3 shade=mix(base*vec3(.59,.50,.66),dusk,.57);
  shade+=vec3(.125,.045,.005)*max(l,0.);
  shade+=vec3(.09,.066,.076)*ambient*dot(n,vec3(.63,.74,-.22));
  shade+=vec3(.069,.063,.033)*ambient*step(.7,n.y);
  shade-=vec3(.096,.087,.095)*(1.-ambient);
  shade+=vec3(.083,.013,.003)*max(0.,dot(n,-light));
  vec3 litColor=base*vec3(1.045,1.01,.99)+vec3(.018,.004,.012);
  vec3 c=mix(shade,litColor,lit*smoothstep(.03,.075,l));
  c=mix(c,vec3(1.,.89,.76),.056*smoothstep(0.,115.,P.y));
  // Dry pigment and interrupted ashlar courses in cylindrical coordinates.
  float r=length(P.xz);
  float row=floor(P.y/1.74);
  vec2 st=vec2(atan(P.x,P.z)*floor(6.283185*r/4.+.5)/6.283185+hash(vec2(row,1.)),P.y/1.74);
  vec2 uv=fract(st);
  float patina=hash(floor(st));
  vec2 seam=min(uv,1.-uv)/max(fwidth(st),vec2(.001));
  float mortar=1.-smoothstep(.0,.68,min(seam.x,seam.y));
  float wear=hash(floor(st*vec2(64.,21.)));
  if(abs(n.y)<.45 && base.r>.74 && r>10.){
   c+=.027*(patina-.5);
   c-=vec3(.06,.16,.185)*mortar*step(.53,patina)*(.35+wear*.65);
   c-=vec3(.11,.24,.25)*smoothstep(.982,1.,wear)*step(.6,patina);
  }
  c+=vec3(.02,.012,.012)*(hash(gl_FragCoord.xy)-.5);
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
 float z(vec2 p){return .6*850./(850.-texture2D(zMap,p).r*849.4);}
 float rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
  vec3 c=texture2D(colorMap,u).rgb;
  float d=z(u),line=0.,details=0.;
  vec3 paper=mix(vec3(1.,.981,.942),vec3(.979,.936,.892),smoothstep(.10,.76,length(u-.5)));
  if(d>830.)c=paper;
  for(int i=0;i<4;i++){
   vec2 dir=vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.);
   vec2 q=u+px*dir;
   float diff=z(q)-d;
   line=max(line,smoothstep(d*.0025,d*.012,abs(diff))*(diff<0.?.54:.79));
   details=max(details,smoothstep(.15,.56,length(texture2D(colorMap,q).rgb-c)));
  }
  if(d>830.)details=0.;
  c=mix(c,vec3(.153,.115,.235),weight*max(line,.53*details)*(.78+.22*rnd(gl_FragCoord.xy)));
  c+=.015*(rnd(gl_FragCoord.xy)-.5);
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
const poses=[[.079,-.153,56,272],[.84,.44,47,310],[3.38,.085,53,298],[-.33,1.27,40,294],[.018,.01,17,151],[.38,.08,101,108]]
function pose(i){
 view=i
 controls.autoRotate=false;$('#spin').classList.remove('on')
 const [a,h,t,d]=poses[i],y=t-(proof?0:3.3),dist=d*(i<4?Math.max(1,.94/camera.aspect):Math.max(1,.54/camera.aspect))*(proof?1:1.155)
 controls.target.set(0,y,0)
 camera.position.set(Math.sin(a)*Math.cos(h)*dist,y+Math.sin(h)*dist,Math.cos(a)*Math.cos(h)*dist)
 controls.enableDamping=false;controls.update();controls.enableDamping=true
 document.querySelectorAll('[data-pose]').forEach(b=>b.classList.toggle('on',Number(b.dataset.pose)===i))
 dirty=true
}
function sizeView(){
 const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio*1.58,mobile?1.55:2.36,3000/Math.max(w,h))
 renderer.setSize(w,h);renderer.setPixelRatio(ratio)
 stage.setSize(Math.floor(w*ratio),Math.floor(h*ratio));ink.uniforms.px.value.set(.81/stage.width,.81/stage.height)
 camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true
}
sizeView();addEventListener('resize',()=>{sizeView();pose(view)})
controls.addEventListener('change',()=>dirty=true)
function frame(){requestAnimationFrame(frame);controls.update();if(dirty)draw()}
async function start(){
 let lightMode=mobile
 const cache={}
 async function choose(){
   const key=lightMode?'lite':'full'
   if(!cache[key]){
     const src=Uint8Array.from(atob(window.inlineModel[key]),c=>c.charCodeAt(0)).buffer
     const layer=(await new GLTFLoader().parseAsync(src,'')).scene
     layer.traverse(m=>{if(m.isMesh)m.material=paint})
     layer.children.sort((a,b)=>a.name.localeCompare(b.name))
     cache[key]=layer
   }
   if(root)scene.remove(root)
   root=cache[key]
   document.querySelectorAll('#layers input').forEach((e,j)=>root.children[j].visible=e.checked)
   scene.add(root);bake()
   $('#mode').textContent=lightMode?'轻量版':'精细版'
 }
 await choose()
 $('#mode').onclick=async()=>{lightMode=!lightMode;await choose()}
 const names=['岩基与台阶','螺旋坡道','外环拱廊','内庭柱廊','沿街聚落','日轮门','塔顶遗迹']
 for(const m of root.children.sort((a,b)=>a.name.localeCompare(b.name))){
   const l=document.createElement('label');l.innerHTML='<input type="checkbox" checked>'+names[parseInt(m.name)]
   l.firstChild.onchange=e=>{root.getObjectByName(m.name).visible=e.target.checked;bake()}
   $('#layers').append(l)
 }
 document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>pose(+b.dataset.pose))
 $('#spin').onclick=e=>{controls.autoRotate=!controls.autoRotate;e.currentTarget.classList.toggle('on',controls.autoRotate)}
 $('#menu').onclick=()=>{$('#layers').hidden=!$('#layers').hidden}
 $('#save').onclick=()=>{draw();let a=document.createElement('a');a.href=renderer.domElement.toDataURL();a.download='Meridian.png';a.click()}
 pose(0);frame();$('#load').remove()
 window.preview=i=>{proof=true;pose(i);draw()}
}
start().catch(e=>{$('#load').textContent='载入失败 · '+e.message;console.error(e)})
