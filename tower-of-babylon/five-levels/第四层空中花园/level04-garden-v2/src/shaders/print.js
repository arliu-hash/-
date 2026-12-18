import * as T from 'three'
import { washes, heavens, printUniforms } from '../../../atelier/press.mjs'
import { koiInk, inlay } from '../scenery/pool.js'
import { contactUniforms, groundInk, waterInk } from './contacts.js'
import { palette } from '../../config/garden.js'
export function printStyle(settings = {}) {
  const u = printUniforms(T, 4)
  for (const [key, value] of Object.entries({ ...palette, ...settings }))
    u[key] = { value: typeof value === 'string' ? new T.Color(value).convertLinearToSRGB() : value }
  for (const key of ['clock', 'wave', 'season', 'attention', 'drawing', 'baked']) u[key] = { value: 0 }
  Object.assign(u, contactUniforms())
  u.fish = { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }
  u.wave.value = 100
  u.reflection = { value: null }
  u.sunDepth = { value: null }
  u.sunView = { value: new T.Matrix4() }
  return u
}
// 静态日照只烘焙一次。进入已有 XR 会话时暂时切回普通相机，恢复调用方状态。
export function sunlight(renderer, scene, u) {
  const res = 1536
  const rt = new T.WebGLRenderTarget(res, res)
  rt.depthTexture = new T.DepthTexture(res, res, T.UnsignedIntType)
  const light = new T.OrthographicCamera(-14, 14, 14, -14, 1, 55)
  light.position.set(13, 23, 11)
  light.lookAt(0, 1, 0)
  light.updateMatrixWorld()
  const old = renderer.getRenderTarget(),
    xr = renderer.xr.enabled
  const white = new T.MeshBasicMaterial({ side: T.DoubleSide }),
    previous = scene.overrideMaterial
  try {
    renderer.xr.enabled = false
    scene.overrideMaterial = white
    renderer.setRenderTarget(rt)
    renderer.clear()
    renderer.render(scene, light)
    u.sunDepth.value = rt.depthTexture
    u.sunView.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    u.baked.value = 1
  } finally {
    scene.overrideMaterial = previous
    renderer.setRenderTarget(old)
    renderer.xr.enabled = xr
    white.dispose()
  }
  return rt
}
const noise = `
float hash(vec2 x){vec3 p=fract(x.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float valueNoise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float stroke(float d,float size){float a=max(.00002,fwidth(d));return 1.-smoothstep(size,size+a,abs(d));}
`
export function pigment(shared, mode = 0) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      ...shared,
      mode: { value: mode },
      flex: { value: 0 },
      attachment: { value: new T.Vector3() },
      layers: { value: new T.Vector4(1, 1, 1, 1) },
    },
    vertexShader: `
  uniform float clock,wind,season,mode,attention,flex;
  uniform vec4 layers;
  uniform vec3 attachment;
  attribute vec3 pigment,rest,detail;
  attribute vec2 motion;
  varying vec3 col,w,pen;
  void main(){
   float b=1.;
   vec3 origin=modelMatrix[3].xyz;
   #ifdef USE_INSTANCING
    origin=instanceMatrix[3].xyz;
   #endif
   if(mode==2.){
     float delay=.02+.38*(length(origin.xz)-6.)/8.+.13*(sin(origin.x*13.+origin.z)+1.);
     b=.20+.80*smoothstep(delay,delay+.19,season);
   }
   if(mode==4.){
     float d=motion.y*.062;
     b=.78+.22*smoothstep(.09+d,.7+d,season);
   }
   if(mode==5.){
     b=layers[int(motion.y)];
     // Unroll from each petal's base to its tip, with slightly asymmetric lips.
     if(detail.x==4.) {
       float lag=.255*detail.y+.042*sin(8.*detail.z+motion.y);
       b=smoothstep(lag*.82-.08,1.+min(lag,0.),b);
     }
   }
   vec3 p=mix(rest,position,b);
   if(mode==2.)p*=.28+.72*b;
   if(mode==5. && detail.x==4.){
     float lip=detail.y*detail.y;
     float roll=4.*b*(1.-b);
     // Petal tips open in an arc. Axial inertia grows quadratically away from the hub.
     p.y+=lip*(.102*roll-.081*flex*(.25+.75*b));
     float twist=(.19*roll-.067*flex)*detail.y;
     p.xz=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xz;
   }
   if(mode==6.&&detail.x<5.9){
     float sprout=smoothstep(motion.x,motion.x+.165,layers.x);
     vec3 blade=position-rest;
     float reach=dot(blade,blade);
     if(detail.x==5.) {
       // A delayed length wave along the stem. No motion at the leaf insertion.
       float late=smoothstep(.0,.53,layers.y-.25*min(motion.x,1.8));
       float local=clamp(sprout-.65*sprout*(1.-sprout)*detail.y,0.,1.);
       p=rest+blade*local*(.74+.26*late);
       p.y+=reach*local*(1.55*(1.-local)+.38*(1.-late)-.74*flex+.11*wind*sin(2.1*clock+motion.x*6.));
     }else p=rest+blade*sprout;
   }
   if(mode==6.){
     // Only the basal length bends with the garment. Both foliage and stem
     // carry their insertion distance, including on the combined LOD.
     float joint=detail.x>5.9?detail.z:motion.x+.02;
     p+=attachment*(1.-smoothstep(0.,max(.001,layers.z),joint));
   }
   #ifdef USE_INSTANCING
    p=(instanceMatrix*vec4(p,1.)).xyz;
   #endif
   vec4 world=modelMatrix*vec4(p,1.);
   world.x+=wind*(mode==6.?0.:motion.x)*(sin(1.35*clock+world.z+world.y*.8)+.38*sin(2.5*clock+world.x));
   w=world.xyz;pen=detail;col=pigment;
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,
    fragmentShader: `
  ${washes}
  uniform vec3 ink,shadow,paper;
  uniform float clock,hatch,outline,season,wave,mode,attention,baked,flex,drawing;
  uniform vec4 layers;
  uniform sampler2D sunDepth;uniform samplerCube reflection;
  uniform mat4 sunView;
  varying vec3 col,w,pen;
  ${noise}
  ${mode === 0 ? groundInk + inlay : mode === 1 ? waterInk + koiInk : ''}
  float shade(vec3 n){
   vec3 q=(sunView*vec4(w+n*.022,1.)).xyz*.5+.5;
   if(baked<.5||max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
   float depth=texture2D(sunDepth,q.xy).r;
   return smoothstep(-.001,.0001,depth-q.z+.0007);
  }
  void main(){
   vec3 n=normalize(cross(dFdx(w),dFdy(w))),view=normalize(cameraPosition-w);
   vec3 light=normalize(vec3(13.,23.,11.));
   float lambert=dot(n,light),rim=abs(dot(n,view)),dist=length(w-cameraPosition);
   vec2 pix=gl_FragCoord.xy;
   float grain=hash(floor(pix)),occ=shade(n);
   float lit=.43*smoothstep(-.42,.27,lambert)+.57*smoothstep(.064,.15,lambert);
   lit*=.135+.865*occ;
   vec3 shadeColor=col*vec3(.56,.54,.68)+shadow*vec3(.35,.32,.32);
   vec3 c=mix(shadeColor,col*vec3(1.045,1.013,.985)+vec3(.009,.01,.024),lit);
   vec2 uv=abs(n.y)>.7?w.xz:vec2(abs(n.z)>.67?w.x:w.z,w.y);
   vec2 paperPos=w.xz+vec2(.43,.655)*w.y;
   float fibre=hash(floor(paperPos*207.));
   float ao=1.;
   if(pen.x>.5&&pen.x<1.5){
     vec2 joint=uv*vec2(1.11,2.19);
     joint.x+=.5*floor(joint.y);
     joint+=.009*vec2(valueNoise(uv*25.),valueNoise(uv*16.));
     vec2 d=abs(fract(joint+.5)-.5),fw=max(fwidth(joint),vec2(.0002));
     vec2 seams=(1.-smoothstep(vec2(0.),fw*.81+.004,d))*(1.-smoothstep(.05,.32,fw));
     float seam=max(seams.x,seams.y);
     c*=.948+.088*hash(floor(joint))+.022*valueNoise(uv*34.);
     c=mix(c,ink,mix(.42,.19,bp_active)*seam*outline);
     float sand=valueNoise(uv*9.);
     c-=vec3(.18,.15,.14)*step(.958,fibre)*smoothstep(.48,.85,sand);
     if(w.y<.055)ao=.82+.18*smoothstep(2.39,2.66,length(w.xz-vec2(0.,1.15)));
   }else if(pen.x>1.5&&pen.x<2.5){
     float spec=pow(max(0.,dot(n,normalize(view+light))),24.);
     c=mix(col*vec3(.55,.45,.41)+vec3(.16,.07,.07),col*1.08,.12+.88*lit)+vec3(.41,.35,.26)*spec;
     c+=vec3(.25,.18,.06)*pow(1.-rim,3.);
   }else if(pen.x>2.5&&pen.x<3.5){
     c+=vec3(.05,.04,.07)*step(.66,fibre);
     float h=w.y-.285;
     float tier=mod(h,1.32);
     if(tier<.149 && length(w.xz)>6.42 && length(w.xz)<12.1){
       float u=fract(atan(w.x,w.z)*length(w.xz)*3.93)-.5;
       float v=tier/.149;
       float lily=abs(abs(u)-.27*v);
       float fleur=max(1.-smoothstep(.065,.095,lily),1.-smoothstep(.067,.09,abs(u)));
       c=mix(c,vec3(1.,.795,.455),.93*fleur*smoothstep(.01,.19,v)*(1.-smoothstep(.73,.92,v)));
     }
   }else if(pen.x>3.5){
     bool blossom=pen.x<4.5;
     c=mix(c,col,blossom?.56:.16);
     if(blossom){
       float q=pen.z*34.+sin(7.*pen.y-pen.z*4.)*.49;
       float vein=stroke(fract(q+.5)-.5,.032)*(1.-smoothstep(.18,1.,fwidth(q)));
       c=mix(c,vec3(.76,.23,.24),.25*vein);
       c+=vec3(.067,.053,.029)*smoothstep(.42,.97,pen.y);
       c-=vec3(.009,.054,.036)*(1.-smoothstep(.06,.6,pen.y));
       if(mode==5.){
         // Curves stay attached to the Forma blade even through a deep fold.
         float shaft=pen.z+.018*sin(8.*pen.y);
         float fade=smoothstep(.06,.28,pen.y)*(1.-smoothstep(.78,.975,pen.y));
         float etching=stroke(shaft,.005)*fade;
         float washTip=smoothstep(.56,1.,pen.y);
         float fold=smoothstep(.05,.26,abs(pen.z))*smoothstep(.16,.63,pen.y);
         c=mix(c,shadow,.17*fold+.17*(1.-lit));
         c=mix(c,ink,.50*etching*outline);
         c=mix(c,vec3(1.,.966,.802),.39*washTip+.22*vein*fade);
         c+=vec3(.22,.11,.018)*max(0.,flex)*fade;
         c+=vec3(.23,.20,.13)*stroke(pen.y-layers.x*1.45+.18,.057)*fade;
       }
     }else if(pen.x<5.5){
       c=mix(c,col,.39)*vec3(.997,1.09,1.033);
       if(mode==6.) {
         vec3 jade=mix(vec3(.12,.38,.37), vec3(.48,.81,.66), .19+.57*lit+.2*pen.y);
         c=mix(c,jade,.84);
       }
       if(pen.y<.999){
         float v=abs(pen.z);
         float q=pen.y*11.8-v*7.1;
         float ribs=stroke(fract(q+.5)-.5,.014)*(1.-smoothstep(.24,.72,fwidth(q)));
         c+=vec3(.17,.126,.036)*(stroke(v,.0035)+.51*ribs);
         c+=vec3(.106,.091,.02)*pen.y;
       }
     }else{
       float piping=1.-smoothstep(.018,.07,abs(pen.y-.50));
       if(mode==6.)c=mix(c,vec3(.26,.67,.57),.47*(1.-smoothstep(.48,.95,col.r)));
       c=mix(c,vec3(.97,.73,.24),piping*.64);
       if(mode==6.){
         float wavefront=1.-smoothstep(0.,.2,abs(layers.x-pen.z-.12));
         c=mix(c,vec3(1.,.84,.34),wavefront*clamp(flex*1.7,0.,1.));
       }
     }
     if(mode==4.&&pen.x<4.5) c+=vec3(.066,.047,.045);

   }
   float lines=smoothstep(.81,1.,sin((pix.y+pix.x*.38)*1.64+fibre*.5));
   if(bp_active>.5) {
     float keep=pen.x>3.5?.58:1.;
     c=wash(c,col,lit,keep);
   } else c=mix(c,ink,.122*hatch*lines*(1.-lit));
   c=mix(c,ink,outline*mix(.62,.06,bp_active)*(1.-smoothstep(.02,.154,rim))*(1.-smoothstep(11.,40.,dist)));
   if(mode==4.&&pen.x>1.5&&pen.x<2.5)c=mix(c,col*1.09,.61);
   if(mode==2.) c=mix(c,col*1.18,.58);
   if(mode==3.)c=mix(c,vec3(1.,.85,.32),.17+attention*.21)+vec3(.22,.14,.031);
   if(mode==1.){
     float path=length(w.xz-vec2(0.,1.15));
     vec2 dp=w.xz-vec2(0.,2.38);
     float r=length(dp);
     if(abs(n.y)>.45){
       vec2 flow=vec2(w.x*13.,w.z*69.);
       float glint=valueNoise(flow*.74+vec2(clock*.4,clock*1.2));
       float distor=valueNoise(flow*.34-vec2(.25,.4)*clock);
       float halo=r*28.-clock*1.4+distor*.46;
       float band=stroke(fract(halo/6.283+.5)-.5,.015);
       float mir=valueNoise(vec2(w.x*5.+distor*.66,w.z*1.7));
       c=mix(vec3(.057,.409,.467),vec3(.58,.891,.831),.14+mir*.51+.19*glint);
       c=mix(c,vec3(.99,.821,.57),.43*smoothstep(.72,.84,mir+distor*.15));
       vec3 reflectionRay=reflect(-view,vec3(0,1,0));
       reflectionRay.xz+=vec2((glint-.5)*.07,(distor-.5)*.16);
       vec3 reflected=textureCube(reflection,reflectionRay).rgb;
       float sheen=pow(1.-max(0.,view.y),1.6);
       c=mix(c,reflected*vec3(.87,1.01,1.04),.17+.53*sheen);
       float rayDist=max(0.,dot(-dp,normalize(reflectionRay.xz)));
       float bowlDistance=length(dp+rayDist*normalize(reflectionRay.xz));
       float reflectionHeight=rayDist*reflectionRay.y/max(.01,length(reflectionRay.xz));
       float bowl=1.-smoothstep(.11,.16,bowlDistance-.21*smoothstep(.04,.3,reflectionHeight));
       c=mix(c,vec3(.81,.49,.24),.64*bowl*(1.-smoothstep(.26,.39,reflectionHeight)));
       c*=.82+.18*occ;
       if(bp_active>.5){
         vec3 pool=mix(vec3(.16,.62,.68),vec3(.49,.86,.81),smoothstep(.48,.56,mir));
         pool=mix(pool,bp_horizon,.67*smoothstep(.68,.72,glint+.13*distor));
         c=mix(c,pool,.43);
         c+=bp_paper*.24*smoothstep(.84,.91,glint);
       }
       if(path<2.1 && abs(w.y-.193)<.025){
         c*=.74+.26*(1.-smoothstep(1.76,2.11,path));
         ${mode === 1 ? 'c=koi(c,w,glint,distor);' : ''}
       }
       c=mix(c,vec3(.97,1.,.97),.79*smoothstep(.806,.954,glint));
       c+=vec3(.21,.13,.018)*attention*(1.-smoothstep(.02,.51,abs(r-.27-.13*sin(clock*3.))));
       ${mode === 1 ? 'c=mix(c,vec3(1.,.84,.42),(.73-.57*waterActivity)*band*(1.-smoothstep(.38,1.08,r)));' : ''}
       c+=vec3(.34,.18,-.04)*(1.-smoothstep(.013,.083,abs(r-wave*2.7)));
       c=mix(c,vec3(1.,.81,.37),.88*(1.-smoothstep(.09,.54,abs(path-season*28.)))*step(.001,season));
       ${mode === 1 ? 'c=poolRings(c,w,glint);' : ''}
     }else{
       float fall=valueNoise(vec2((w.x+w.z)*33.,w.y*1.25+clock*4.));
       c=mix(vec3(.36,.752,.83),vec3(.953,.98,.96),fall);
     }
   }
   ${mode === 0 ? 'if(abs(n.y)>.74)c=fissures(lotusBand(c,w,season),w);' : ''}
   // Wind gusts pass through the hanging canopy in broad, two-tone shadows.
   if(mode==0. && w.y<.52 && abs(n.y)>.76 && dist<16.){
     vec2 d=w.xz-vec2(.0,1.15);
     float pool=length(d);
     vec2 p=d+vec2(.36,-.17)*clock*.31;
     float mottle=valueNoise(p*.82)+.21*valueNoise(p*3.);
     float shade=smoothstep(.65,.765,mottle)*smoothstep(2.3,3.5,pool);
     c=mix(c,c*vec3(.76,.81,.93)+vec3(.018,.0,.03),shade*.80);
     float sun=sin(3.14159*season);
     float stepRing=1.-smoothstep(.06,.33,abs(pool-2.62-10.*season));
     c+=vec3(.23,.103,.009)*sun*stepRing;
   }
   if(mode==4. && pen.x>3.5 && pen.x<4.5){
     // Inlaid veins follow the radial coordinates of each authored petal.
     float age=smoothstep(.12,.78,season);
     float span=pen.y;
     float center=abs(pen.z);
     float side=span+center*.96+.008*sin(17.*span);
     float minor=stroke(fract(side*8.)-.5,.018)*(1.-smoothstep(.12,.32,center));
     float keel=stroke(center,.0026);
     float gilt=stroke(abs(center-.056*sin(span*3.14))-.005,.0018);
     float filigree=max(keel,max(.74*minor,gilt));
     float breakLight=1.-smoothstep(.025,.20,abs(span-age*1.27+.12));
     c=mix(c,vec3(.78,.273,.32),.34*(1.-smoothstep(.13,.94,span)));
     c=mix(c,vec3(1.,.85,.52),filigree*(.41+.35*age)*smoothstep(.1,.32,span));
     c+=vec3(.27,.166,.068)*breakLight+vec3(.135,.087,.004)*age;
     c=mix(c,vec3(1.,.924,.74),smoothstep(.83,1.,span)*(.44+.28*age));
   }
   c*=ao;
   if(bp_active>.5) c=finishInk(atmosphere(c,dist,0.),n,w,0.);
   else {
   c=mix(c,vec3(.81,.89,.956),1.-exp(-.024*max(0.,dist-8.)));
   c=mix(c,paper,.033)+.031*(grain-.5);
   }
   // Lift the paper behind the active line without a second XR render pass.
   if(mode<3. || mode==4.) {
     float quiet=drawing*smoothstep(2.6,8.,dist);
     c=mix(c,vec3(.78,.878,.853),.38*quiet);
   }
   gl_FragColor=vec4(c,1.);
  }`,
  })
}
export function sky(u) {
  const sky = new T.Mesh(
    new T.SphereGeometry(96, 40, 22),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: `
 varying vec3 dir;uniform float clock,season;${noise}
 ${heavens}
 void main(){
   vec3 d=normalize(dir);
   if(bp_active>.5){
     float peak=sin(3.14159*season);
     vec3 sky=blueHour(d,clock,.37*peak,0.);
     vec3 sun=normalize(vec3(-.907,.365+.018*peak,-.40));
     float arc=distance(d,sun);
     float disk=1.-smoothstep(.079,.081,arc);
     float track=stroke(arc-.107,.00081)+.41*stroke(arc-.119,.00046);
     sky+=vec3(.238,.136,.056)*exp(-arc*4.2)*(1.+peak);
     sky=mix(sky,vec3(1.,.948,.746),max(disk,track*.88));
     float f=pulp(vec2(d.x+d.z*1.55,d.z-d.x*.49)*8.+clock*.012);
     float bank=1.-smoothstep(-.045,.005,d.y-.065*f);
     gl_FragColor=vec4(mix(sky,bp_paper,.72*bank*bp_cloud),1.);return;
   }
   float h=max(d.y,0.);
   vec3 c=mix(vec3(.928,.915,.889),vec3(.437,.793,.937),1.-exp(-4.5*h-.27));
   vec2 p=d.xz*9./max(.16,.75-d.y)+vec2(.016*clock,0.);
   float f=.55*valueNoise(p)+.27*valueNoise(p*2.1)+.13*valueNoise(p*4.2)+.05*valueNoise(p*8.);
   float g=f-.34-3.25*d.y;
   c=mix(c,vec3(.82,.803,.84),smoothstep(-.024,.012,g));
   c=mix(c,vec3(.995,.969,.919),smoothstep(.004,.052,g));
   c=mix(c,vec3(.79,.83,.91),smoothstep(.14,.56,g)*(.48+.46*f));
   c+=.026*(hash(floor(gl_FragCoord.xy))-.5);
   gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 20
  return sky
}

// 池心的环境探针只取一次六个方向的真实场景，随视线采样，水波只扰动反射向量。
export function poolProbe(renderer, scene, u) {
  const target = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const camera = new T.CubeCamera(0.08, 128, target)
  camera.position.set(0, 0.32, 1.15)
  const hidden = []
  scene.traverseVisible((m) => {
    if (m.isMesh && (/^(P0[124]|W01|Court)/.test(m.name) || m.material.uniforms?.mode?.value === 1)) {
      hidden.push(m)
      m.visible = false
    }
  })
  try {
    camera.update(renderer, scene)
  } finally {
    for (const m of hidden) m.visible = true
  }
  u.reflection.value = target.texture
  return target
}
