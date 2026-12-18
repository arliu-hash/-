// World-space, so looking around does not drag the haze with the screen.
let airTime=0
const air={value:0},eyeRay={value:new T.Matrix4()}
const airGLSL=`
uniform float clockAir;
float seedAir(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float airNoise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(seedAir(i),seedAir(i+vec2(1.,0.)),f.x),mix(seedAir(i+vec2(0.,1.)),seedAir(i+vec2(1.)),f.x),f.y);
}
vec4 atmosphere(vec3 dir){
 float h=dir.y;
 float east=clamp(.5+dir.x*.58,.0,1.);
 vec2 p=vec2(4.3*dir.x+dir.z*1.7-clockAir*.014,24.*h+dir.x*1.3);
 float curl=airNoise(p*vec2(.42,.22));
 p.y+=curl*1.4;
 float w=.53*airNoise(p)+.27*airNoise(2.6*p+7.)+.14*airNoise(5.9*p)+.06*airNoise(13.*p);
 float cloud=smoothstep(.47,.78,w);
 float height=h+.04*(w-.5);
 vec3 zenith=mix(vec3(.137,.414,.554),vec3(.04,.197,.346),smoothstep(.15,.78,height));
 vec3 sand=mix(vec3(1.,.81,.575),vec3(1.,.925,.74),east);
 vec3 sky=mix(sand,zenith,smoothstep(-.16,.30,height));
 float silk=cloud*(.18+.13*east)*(1.-smoothstep(.25,.86,h));
 sky=mix(sky,vec3(1.,.937,.795),silk);
 return vec4(sky,cloud);
}`
const skyMat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{clockAir:air,eyeRay},vertexShader:`
 uniform mat4 eyeRay; varying vec3 look;
 void main(){look=(eyeRay*vec4(position.xy,1.,1.)).xyz;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:airGLSL+`
 varying vec3 look;
 void main(){gl_FragColor=vec4(atmosphere(normalize(look)).rgb,1.);}`})
const skyPanel=new T.Mesh(new T.PlaneGeometry(2,2),skyMat)
skyPanel.frustumCulled=false;skyPanel.renderOrder=-100
scene.add(skyPanel)
// Two rings of distant architecture.
const skyline=new T.Group(), city=new T.TextureLoader().load("data:image/png;base64,CITYPNG")
city.wrapS=T.MirroredRepeatWrapping;city.anisotropy=4
for(const [radius,base,h,tiles,offset,gold] of [[515,-109,150,10,.12,.31],[310,-66,86,8,.31,.09]]){
 const geo=new T.CylinderGeometry(radius,radius,h,320,1,true)
 const material=new T.ShaderMaterial({uniforms:{plate:{value:city},cnt:{value:tiles},shift:{value:offset},gold:{value:gold}},side:T.BackSide,vertexShader:`
 varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec2 st;uniform sampler2D plate;uniform float cnt,shift,gold;
 void main(){vec2 u=vec2(1.-cnt*st.x+shift,st.y);vec4 c=texture2D(plate,u);if(c.a<.49)discard;
 gl_FragColor=vec4(mix(c.rgb,vec3(1.,.767,.485),gold),1.);}`})
 const cityLayer=new T.Mesh(geo,material)
 cityLayer.position.y=base+.5*h;skyline.add(cityLayer)
}
scene.add(skyline)
function setAir(){
 air.value=airTime
 eyeRay.value.extractRotation(cam.matrixWorld).multiply(cam.projectionMatrixInverse)
}

// Small silhouettes on a separate depth plane. Each point draws two changing wings.
const gulls=new T.BufferGeometry()
const flock=[
 [0,0,2.9],[-4,3,2.66],[-8,1.2,2.32],[-9,5.4,2.48],[-13,4.8,2.1],[-15,-.7,2.4],[-19,2.8,2],
 [52,21,1.67],[48,20,1.42],[46,23,1.54],[44,21.5,1.29]
]
gulls.setAttribute('position',new T.Float32BufferAttribute(flock.flat(),3))
const flockMat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,uniforms:{clockAir:air,vh:{value:800}},
vertexShader:`
 uniform float clockAir,vh;varying float lift,bank,glide;
 void main(){
 float j=position.x,t=clockAir;
 float shift=mod(215.+t*6.,540.)-270.;
 vec3 pos=vec3(53.-shift-j,40.+position.y+.105*shift+1.08*sin(.69*t+j*.41),153.+.33*j+4.*sin(t*.32+j));
 vec4 mv=viewMatrix*vec4(pos,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(position.z*vh*.5*projectionMatrix[1][1]/max(-mv.z,.01),1.,70.);
 bank=.18*sin(j+t*2.)+.06;
 lift=.38+.42*sin(12.2*t+j*5.)*smoothstep(-.3,.5,sin(j+t*1.81));
 glide=smoothstep(-269.,-204.,shift)*(1.-smoothstep(220.,268.,shift));
 }`,
 fragmentShader:`
 varying float lift,bank,glide;
 void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float x=abs(p.x);
 float y=p.y-bank*p.x+lift*x+.19*sin(x*3.14159)-.12;
 float aa=max(.05,fwidth(p.y)*.63);
 float w=(.155+.105*sin(x*3.14))*(1.-x);
 float a=(1.-smoothstep(w-aa,w+aa,abs(y)))*glide;
 gl_FragColor=vec4(.176,.171,.198,a*.84);
 }`})
const swifts=new T.Points(gulls,flockMat)
swifts.renderOrder=4;swifts.frustumCulled=false;scene.add(swifts)
