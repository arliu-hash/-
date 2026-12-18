// Each stride uses discrete illustrated poses. Track phase in path metres.
let follow=true, facing=1, walking=false, stride=0
const poses=/*SHEETS*/, heroArt={}
const heroLoader=new T.TextureLoader()
for (const [name,url] of Object.entries(poses)){
 const img=heroLoader.load(url);img.minFilter=T.LinearMipmapLinearFilter
 heroArt[name]=img
}
const spriteState={atlas:{value:heroArt.traveler},cut:{value:new T.Vector4()},mask:{value:0},feet:{value:new T.Vector3()},size:{value:new T.Vector2()},on:{value:1}}
Object.assign(mat.uniforms,spriteState)
const figure=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
 uniforms:{...spriteState,sp:{value:sp},mapSun:{value:shadow.depthTexture}},
 vertexShader:`varying vec2 st; varying vec3 P;
 void main(){st=uv; vec4 w=modelMatrix*vec4(position,1.); P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`
 varying vec2 st; varying vec3 P;uniform mat4 sp;uniform sampler2D mapSun;
 /*MASK*/
 void main(){
  vec4 c=frame(st);
  if(c.a<.5)discard;
  vec3 q=(sp*vec4(P,1.)).xyz*.5+.5;
  float shade=smoothstep(.0002,.002,q.z-texture2D(mapSun,q.xy).r);
  vec3 ink=mix(c.rgb,c.rgb*vec3(.79,.677,.67)+vec3(.045,.029,.046),shade*.74);
  gl_FragColor=vec4(ink,1.);
 }`
}))
figure.frustumCulled=false;scene.add(figure)
/*POSE_START*/
function pose(angleToView){
 const sector=Math.round(angleToView*4/Math.PI)
 const dir=(sector%8+8)%8,index=Math.min(dir,8-dir)
 const flip=dir>4
 let j=Math.floor(stride*8)%8
 let sheet,rect
 if(!walking&&(index===0||index===2||index===4)){
  sheet='traveler'
  const [cx,w]=index===0?[1402,483]:index===2?[879,401]:[371,502]
  rect=[cx-w/2,14,w,857,1774,887]
 }else{
  let tile=j, sw=1774,sh=887,center=0.5,top=8,bottom=434
  if(index===0){sheet='back';bottom=435}
  else if(index===4){
   sheet='front';sw=1536;sh=1024;top=12;bottom=[494,499,499,500,495,497,499,499][j]
  }else if(index===2){
   sheet='side';bottom=436;tile=(j+2)%8
  }else{
   sheet='angle';sw=1536;sh=1024;top=index===1?8:5
   tile=(index===1?0:4)+(walking?[2,3,3,2,0,1,1,0][j]:0)
   center=[.555,.50,.495,.497,.516,.488,.465,.49][tile]
   bottom=[484,480,479,481,497,499,496,498][tile]
  }
  let w=sw/4,h=sh/2, dx=sheet==='angle'?.79:.88
  rect=[(tile%4+center-.5*dx)*w,Math.floor(tile/4)*h+top,w*dx,bottom-top,sw,sh]
 }
 const [x,y,w,h,W,H]=rect, height=1.86
 spriteState.atlas.value=heroArt[sheet]
 spriteState.mask.value=sheet==='traveler'?1:sheet==='back'?2:0
 spriteState.cut.value.set((x+(flip?w:0))/W,1-(y+h)/H,(flip?-w:w)/W,h/H)
 spriteState.size.value.set(height*w/h,height)
 figure.scale.set(height*w/h,height,1)
}
/*POSE_END*/
function tangent(t){
 const diff=point(t+1.75).sub(point(t-1.75))
 return angle(diff)
}
const blockers=['A02','I01','A01','E01','E02','E03','I02'].map(k=>batches[k]?.mesh).filter(Boolean)
const ray=new T.Raycaster()
function orbit(){
 const foot=point(at), forward=tangent(at)
 const blend=clip((at-4)/8,0,1)
 let yaw=lerp(-.025,forward,blend)+turn
 // Look a little farther uphill on a flight, and lower the camera behind the walker.
 const ahead=point(at+2.2),behind=point(at-2.2)
 const incline=clip((ahead.y-behind.y)/1.57,0,1)
 const radius=(cam.aspect<.9?3.65:4.18)/clip(zoom,.8,1.6)
 const lift=lerp(1.04,.32,incline*Math.cos(turn))-3.6*clip(pitch,-.72,.45)
 // Smooth the camera over the risers while the feet stay on the tread.
 const target=new T.Vector3()
 for(let i=-4;i<=4;i++)target.add(point(at+i*.11))
 target.multiplyScalar(1/9);target.y+=1.24
 const sight=new T.Vector3(-Math.sin(yaw)*radius,lift,-Math.cos(yaw)*radius)
 const length=sight.length()
 ray.set(target,sight.normalize());ray.far=length+.18
 const hits=ray.intersectObjects(blockers,false)
 let actual=hits.length?Math.max(.38,hits[0].distance-.18):length
 cam.position.copy(target).addScaledVector(sight,actual)
 cam.position.y=Math.max(cam.position.y,foot.y+.47)
 cam.lookAt(target)
 cam.fov=clip(52+Math.max(0,1-cam.aspect)*32+(length-actual)*9,46,86)
 const turnTo=yaw-forward-(facing<0?Math.PI:0)
 pose(turnTo)
 spriteState.feet.value.copy(foot)
 figure.rotation.y=yaw+Math.PI
 figure.position.copy(foot);figure.position.y+=.93+.008
 spriteState.on.value=actual>1.14?1:0
}
