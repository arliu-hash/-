const T=THREE,info=/*INFO*/,$=s=>document.getElementById(s),v=([x,y,z])=>new T.Vector3(x,z,-y)
const rend=new T.WebGLRenderer({preserveDrawingBuffer:true}),cam=new T.PerspectiveCamera(61,1,.12,3800),scene=new T.Scene()
document.body.prepend(rend.domElement)
const screen=new T.Scene(),quad=new T.OrthographicCamera(-1,1,1,-1,0,1),light=new T.Vector3(.47,1,.67).normalize(),sun=new T.OrthographicCamera(-84,84,84,-84,1,530),sp=new T.Matrix4()
const target=n=>{let t=new T.WebGLRenderTarget(n,n);t.depthTexture=new T.DepthTexture(n,n,T.UnsignedIntType);return t}
let stage=target(2),shadow=target(innerWidth<700?1024:1536)
let solo=''
const mat=new T.ShaderMaterial({vertexColors:true,uniforms:{light:{value:light},sp:{value:sp},mapSun:{value:shadow.depthTexture},single:{value:0}},vertexShader:`
varying vec3 P,N,C; varying float archStone;
attribute float facade;
#include <common>
void main(){
mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M*=instanceMatrix;
#endif
vec3 transformed=position, objectNormal=normal;
archStone=facade;P=(M*vec4(transformed,1.)).xyz; N=normalize(mat3(M)*objectNormal);C=color;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
fragmentShader:`
varying vec3 P,N,C; varying float archStone;
uniform mat4 sp;
uniform vec3 light;
uniform sampler2D mapSun;
uniform float single;
uniform vec3 feet; uniform vec2 size; uniform float on;
/*MASK*/
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
vec3 n=normalize(N),q=(sp*vec4(P+.063*n+.04*light,1.)).xyz*.5+.5;
float nd=dot(n,light),sd=step(q.z,texture2D(mapSun,q.xy).r);if(max(abs(q.x-.5),abs(q.y-.5))>.497)sd=1.;
float r=length(P.xz),inner=(1.-smoothstep(38.,51.,r))*(1.-single);
float well=(1.-smoothstep(23.,39.,r))*(1.-single);
float glow=smoothstep(-25.,84.,P.y);
float wash=smoothstep(0.,.08,nd)*sd;
vec3 base=C;
vec3 shade=base*vec3(.78,.606,.48)+vec3(.025,.012,.046);
shade*=.9+.18*max(0.,nd)+.13*n.y;
shade=mix(shade,base*vec3(.63,.40,.37)+vec3(.035,.01,.064),inner*.86);
float beam=smoothstep(.38,.85,sin(.123*P.x+.047*P.z-.095*P.y+1.8));
vec3 c=mix(shade,base*vec3(1.08,1.045,1.02),max(wash,(.34+.53*beam)*inner*glow*smoothstep(-.25,.52,nd)));
float diagonal=smoothstep(0.,.8,sin(.21*P.x-.11*P.z-.16*P.y));
c*=mix(vec3(1.),vec3(.69,.61,.67)+.42*diagonal,inner);
c+=well*(.034+.16*diagonal)*glow*vec3(1.,.69,.28);
float shaft=(1.-smoothstep(3.1,4.2,abs(P.x)))*(1.-smoothstep(3.7,4.7,abs(P.z-41.)))*smoothstep(22.,29.,P.y)*(1.-smoothstep(37.,42.,P.y));
c=mix(c,c*vec3(.51,.45,.52)+vec3(.02,.023,.052),shaft);
if(n.y>.95 && base.b>.48 && single<.5 && P.y>-.5 && r>22.9){
 vec2 t=P.xz/vec2(2.64,1.42);t.x+=.5*mod(floor(t.y),2.);vec2 l=min(fract(t),1.-fract(t))/max(fwidth(t),vec2(.001));
 c-=vec3(.09,.118,.145)*(1.-smoothstep(0.,.78,min(l.x,l.y)));c+=.036*(hash(floor(t))-.5);
}
if(base.b>.48 && abs(n.y)<.28 && single<.5){
 vec2 st=vec2(atan(P.x,P.z)*floor(6.283185*r/3.6+.5)/6.283185+hash(vec2(floor(P.y/1.52),2.)),P.y/1.52);
 vec2 uv=fract(st);vec2 seam=min(uv,1.-uv)/max(fwidth(st),vec2(.001));
 c-=vec3(.07,.115,.13)*(1.-smoothstep(.0,.68,min(seam.x,seam.y)))*step(.32,hash(floor(st)));
 c+=.025*(hash(floor(st))-.5);}
float dist=length(P-cameraPosition);
if(r>490.)discard;
if(r<61. && base.r>.68){
 // Warm sandstone and carved horizontal masonry joints.
 vec2 axis=abs(n.x)>abs(n.z)?vec2(P.z,P.y):vec2(P.x,P.y);
 if(abs(n.y)>.62)axis=P.xz;
 float grain=hash(floor(axis*58.))-.5;
 float layers=hash(floor(axis*vec2(2.,15.)+grain))-.5;
 float detail=(.065*grain+.032*layers)*(1.-smoothstep(16.,74.,dist));
 c=c*vec3(1.,.924,.798)+detail;
 c+=vec3(-.047,-.052,.032)*(1.-wash);
 if(abs(n.y)<.22&&r>45.5&&base.b>.46){
   vec2 tile=axis/vec2(1.78,.82);
   tile.x+=hash(vec2(29.,floor(tile.y)));
   vec2 edge=min(fract(tile),1.-fract(tile))/max(fwidth(tile),vec2(.001));
   c*=.875+.17*hash(floor(tile));
   c*=.81+.19*smoothstep(.03,1.,min(edge.x,edge.y));
   float h=mod(P.y-1.7,40.);
   if(h<1.26 && archStone>.5){
    vec2 coord=vec2(fract(axis.x/1.08)-.5,(h-.63)/1.08);
    float a=atan(coord.y,coord.x),d=length(coord);
    float reed=smoothstep(.29,.315,.4*cos(12.*a))*(1.-smoothstep(.29,.37,d));
    float gold=max(max(reed,1.-smoothstep(.078,.112,d)),max(1.-step(.10,min(h,1.26-h)),step(.432,abs(coord.x))));
    gold=max(gold,1.-step(.016,abs(d-.391)));
    c=mix(vec3(.083,.186,.308),vec3(.988,.689,.261),gold)*(.67+.38*wash)+detail;
   }
 }
}
c=mix(c,vec3(.17,.13,.20),inner*(1.-smoothstep(-40.,40.,P.y))*.94);
c=mix(c,vec3(.99,.835,.6),well*.26*smoothstep(18.,60.,dist)*glow);
c=mix(c,vec3(.98,.87,.65),smoothstep(95.,900.,dist)*.83*(1.-single));
/*CONTACT*/
gl_FragColor=vec4(c,1.);}`})
const ink=new T.ShaderMaterial({uniforms:{image:{value:stage.texture},depth:{value:stage.depthTexture},px:{value:new T.Vector2()},power:{value:1}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
varying vec2 u;uniform sampler2D image,depth;uniform vec2 px;uniform float power;
float Z(vec2 p){return .12/(1.00003158-texture2D(depth,p).r);}
void main(){vec3 c=texture2D(image,u).rgb;float z=Z(u),e=0.,l=0.;
for(int i=0;i<4;i++){vec2 q=u+px*(i==0?vec2(0,1):i==1?vec2(0,-1):i==2?vec2(1,0):vec2(-1,0));
e=max(e,(Z(q)-z)/z);l=max(l,length(texture2D(image,q).rgb-c));}
float k=max(smoothstep(.006,.039,e),.59*smoothstep(.12,.39,l));
c=mix(c,vec3(.143,.093,.092),k*power*mix(.85,.21,smoothstep(23.,166.,z))*(1.-.96*smoothstep(490.,720.,z)));
gl_FragColor=vec4(c,1.);}`})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),ink))
const raw=Uint8Array.from(atob('DATA64'),x=>x.charCodeAt(0)),len=new DataView(raw.buffer).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(raw.subarray(20,20+len)))
function attr(i){let a=doc.accessors[i],b=doc.bufferViews[a.bufferView],A=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];return new A(raw.buffer,28+len+b.byteOffset,b.byteLength/A.BYTES_PER_ELEMENT)}
const anim=doc.animations[0]
let channels=anim.channels.map(({target:{node,path},sampler})=>{
 let buf=attr(anim.samplers[sampler].output),o=doc.nodes[node],isQ=path==='rotation',size=isQ?4:3
 o.dynamic=true
 let a=isQ?new T.Quaternion():new T.Vector3(),b=a.clone()
 return (i,u)=>{
  a.fromArray(buf,i*size);b.fromArray(buf,(i+1)*size)
  if(isQ)a.slerp(b,u);else a.lerp(b,u)
  o[path]=a.toArray()
 }
})
let sec=18,playing=true,previous=0
const mx=new T.Matrix4(),v1=new T.Vector3(),v2=new T.Vector3(),qq=new T.Quaternion()
function applyFrame(all=false){
 let x=sec*12,i=Math.min(419,Math.floor(x))
 for(let f of channels)f(i,x-i)
 for(let {mesh,nodes} of Object.values(batches)){
 if(solo){mesh.setMatrixAt(0,new T.Matrix4());mesh.instanceMatrix.needsUpdate=true;continue}
 let changed=false
 nodes.forEach((o,n)=>{if(all||o.dynamic){mesh.setMatrixAt(n,mx.compose(v1.fromArray(o.translation),qq.fromArray(o.rotation),v2.fromArray(o.scale)));changed=true}})
 if(changed)mesh.instanceMatrix.needsUpdate=true
 }
}
const batches={}
for(let [j,m] of doc.meshes.entries()){
 let pp=[],nn=[],cc=[],ii=[],id=m.name,geo=new T.BufferGeometry()
 for(let q of m.primitives){let pos=attr(q.attributes.POSITION),off=pp.length/3,c=new T.Color('#'+doc.materials[q.material].name.slice(1)).convertLinearToSRGB()
 for(let n of attr(q.indices))ii.push(n+off)
 for(let n of pos)pp.push(n)
 for(let n of attr(q.attributes.NORMAL))nn.push(n)
 for(let i=0;i<pos.length;i+=3)cc.push(c.r,c.g,c.b)}
 for(let [k,a] of Object.entries({position:pp,normal:nn,color:cc}))geo.setAttribute(k,new T.Float32BufferAttribute(a,3))
 geo.setAttribute("facade",new T.Float32BufferAttribute(new Float32Array(pp.length/3).fill(id==="A02"?1:0),1));geo.setIndex(ii);geo.computeBoundingSphere()
 let nodes=doc.nodes.filter(o=>o.mesh===j&&!o.name.startsWith('City_V02')),mesh=new T.InstancedMesh(geo,mat,nodes.length)
 if(!nodes.length)continue;mesh.frustumCulled=false;scene.add(mesh);batches[id]={mesh,nodes}

}
const depthMat=new T.MeshBasicMaterial()
