import { paletteGLSL } from './press.mjs'

// One colour + depth resolve for both levels. Reconstruct adjacent surface slopes
// from perspective depth, so instancing, skinning and the opening petals need no
// extra normal pass. Colour is sampled BEFORE any ink or hatching is applied.
const fragment =
  paletteGLSL +
  `
varying vec2 uvPaper;
uniform sampler2D imageRGB,eyeDepth;
uniform vec2 pixel,projectionScale;
uniform float outline,dpi,night,depthBias;
uniform vec3 ink;
float depthAt(vec2 p){return 1.-texture2D(eyeDepth,p).x;}
vec3 colour(vec2 p){return texture2D(imageRGB,p).rgb;}
float crease(float a,float b,float scale) {
  // Two adjacent planar tangents disagree at a crease. Limit grazing slopes.
  vec2 s=clamp(vec2(a,b)*scale,-12.,12.);
  return 1.-clamp((1.-s.x*s.y)*inversesqrt((1.+s.x*s.x)*(1.+s.y*s.y)), -1.,1.);
}
float nib(float t,float variation,float w){
  float v=abs(fract(t+variation)-.5);
  float aa=clamp(fwidth(t)*.53,.016,.27);
  return 1.-smoothstep(w-aa,w+aa,v);
}
void main() {
  vec2 p=uvPaper;
  vec3 c=colour(p);
  float d=depthAt(p);
  float nibSize=bp_active<.5 ? 1. : clamp(bp_weight*dpi*.82,.46,3.5);
  vec2 x=vec2(pixel.x*nibSize,0.),y=vec2(0.,pixel.y*nibSize);
  vec4 z=vec4(depthAt(p-x),depthAt(p+x),depthAt(p-y),depthAt(p+y));
  vec3 left=colour(p-x),right=colour(p+x),down=colour(p-y),up=colour(p+y);
  if(bp_active<.5){
    z=max(z,vec4(.00038));d=max(d,.00038);
    float ratio=max(abs(2.*d-z.x-z.y),abs(2.*d-z.z-z.w))/d;
    vec3 contrast=abs(2.*c-left-right)+abs(2.*c-down-up);
    float old=.44*smoothstep(.014,.16,ratio)+.145*smoothstep(.32,.96,length(contrast));
    gl_FragColor=vec4(mix(c,ink*vec3(.93,.79,.87),min(.80,old*outline)),1.);
    return;
  }
  vec4 slope=(z-vec4(d))/(d+depthBias);
  float jump=max(abs(slope.x+slope.y),abs(slope.z+slope.w));
  float edge=smoothstep(.024,.18,jump);
  // Bias the nib toward the far side of each contour to leave hair-thin rails readable.
  float inner=step(max(max(z.x,z.y),max(z.z,z.w)),d+.000001);
  edge*=mix(1.,.65,inner);
  vec2 lens=projectionScale/(2.*nibSize*pixel);
  float fold=max(crease(slope.x,slope.y,lens.x),crease(slope.z,slope.w,lens.y));
  float corners=smoothstep(.25,1.08,fold)*.57*step(.00008,d);
  float light=tone(c);
  float split=max(abs(2.*light-tone(left+right)),abs(2.*light-tone(up+down)));
  float contrast=length(vec2(tone(left-right),tone(up-down)));
  float tint=smoothstep(.13,.49,contrast)*smoothstep(.084,.34,split);
  float internalEdge=max(corners,tint*.77)*min(1.,bp_contour*1.48);
  float mask=max(edge,internalEdge)*bp_strength*smoothstep(.0,.52,bp_weight);
  // Vary strokes at several scales. No per-frame jitter; even dark areas
  // retain small breaks in the ruling. Very bright sky stays unhatched.
  vec2 at=gl_FragCoord.xy/dpi;
  vec2 axis=vec2(bp_axis.y,-bp_axis.x);
  vec2 ruled=vec2(dot(axis,at),dot(at,bp_axis));
  float pitch=mix(11.,3.05,bp_density);
  vec2 q=ruled/pitch;
  float grain=seed2(floor(gl_FragCoord.xy));
  float drift=pulp(ruled*vec2(.033,.128));
  float feeder=pulp(ruled*vec2(.046,.55));
  float amount=(1.-smoothstep(.38,.85,light))*(1.-.43*night)*step(.00001,d);
  float a=nib(q.y,.225*drift+.068*feeder,.038+.08*amount);
  float b=nib(q.y*.74+q.x*.73,.21*feeder,.078);
  float fine=nib(q.y*2.+.5,.31*drift,.079);
  float hatch=mix(.42,1.,smoothstep(.19,.56,feeder))*max(a,fine*amount*.94);
  hatch=max(hatch,b*bp_cross*smoothstep(.45,.86,amount));
  vec3 line=mix(bp_ink,vec3(.19,.10,.25),.13*night);
  vec3 base=mix(c,bp_paper,bp_proof);
  base=mix(base,line,clamp(mask*(.96+.08*grain),0.,1.));
  base=mix(base,line,clamp(amount*bp_hatch*1.45*hatch,0.,1.));
  base+=bp_grain*(.19*(grain-.5)+.078*(drift-.5));
  gl_FragColor=vec4(base,1.);
}`

export function createInkPass(T, renderer, u) {
  const rt = new T.WebGLRenderTarget(1, 1, { samples: Math.min(4, renderer.capabilities.maxSamples) })
  rt.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const viewport = new T.Vector2(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const sheet = new T.Scene()
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      ...u,
      night: u.night ?? { value: 0 },
      imageRGB: { value: rt.texture },
      eyeDepth: { value: rt.depthTexture },
      pixel: { value: new T.Vector2() },
      projectionScale: { value: new T.Vector2() },
      depthBias: { value: 0.001 },
      dpi: { value: 1 },
    },
    vertexShader: 'varying vec2 uvPaper; void main(){uvPaper=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: fragment,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  sheet.add(quad)
  return {
    draw(scene, eye) {
      u.bp_xr.value = Number(renderer.xr.isPresenting)
      if (renderer.xr.isPresenting) {
        renderer.render(scene, eye)
        return
      }
      const saved = renderer.getRenderTarget(),
        auto = renderer.info.autoReset
      renderer.getDrawingBufferSize(viewport)
      rt.setSize(viewport.x, viewport.y)
      const a = eye.projectionMatrix.elements
      mat.uniforms.pixel.value.set(1 / viewport.x, 1 / viewport.y)
      mat.uniforms.projectionScale.value.set(a[0], a[5])
      mat.uniforms.depthBias.value = eye.near / (eye.far - eye.near)
      mat.uniforms.dpi.value = renderer.getPixelRatio()
      try {
        renderer.setRenderTarget(rt)
        renderer.render(scene, eye)
        renderer.setRenderTarget(saved)
        renderer.info.autoReset = false
        renderer.render(sheet, camera)
      } finally {
        renderer.setRenderTarget(saved)
        renderer.info.autoReset = auto
      }
    },
    dispose() {
      rt.dispose()
      quad.geometry.dispose()
      mat.dispose()
    },
  }
}
