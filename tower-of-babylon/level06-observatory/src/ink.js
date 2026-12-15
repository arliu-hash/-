import * as T from 'three'

// 桌面版将景深断点收成细线。头显直接使用物体着色器，避开全屏纹理读回和多重采样。
export function inkPass(renderer, uniforms) {
  const rt = new T.WebGLRenderTarget(1, 1, { samples: Math.min(4, renderer.capabilities.maxSamples) })
  rt.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const viewport = new T.Vector2()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const sheet = new T.Scene()
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      outline: uniforms.outline,
      ink: uniforms.ink,
      tex: { value: rt.texture },
      zbuf: { value: rt.depthTexture },
      px: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 paperUV; void main(){paperUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
  varying vec2 paperUV;uniform vec2 px;uniform vec3 ink;uniform float outline;
  uniform sampler2D tex,zbuf;
  float dep(vec2 xy){return max(.00038,1.-texture2D(zbuf,xy).x);}
  void main(){
    vec2 p=paperUV;
    vec3 c=texture2D(tex,p).rgb;
    float d=max(.00038,dep(p));
    vec2 x=vec2(px.x,0),y=vec2(0,px.y);
    float dh=max(abs(2.*d-dep(p+x)-dep(p-x)),abs(2.*d-dep(p+y)-dep(p-y)))/d;
    vec3 line=abs(2.*c-texture2D(tex,p+x).rgb-texture2D(tex,p-x).rgb)+abs(2.*c-texture2D(tex,p+y).rgb-texture2D(tex,p-y).rgb);
    float edges=.44*smoothstep(.014,.16,dh)+.145*smoothstep(.32,.96,length(line));
    c=mix(c,ink*vec3(.93,.79,.87),min(.80,edges*outline));
    gl_FragColor=vec4(c,1.);
  }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  sheet.add(quad)
  return {
    draw(scene, eye) {
      if (renderer.xr.isPresenting || uniforms.outline.value === 0) {
        renderer.render(scene, eye)
        return
      }
      renderer.getDrawingBufferSize(viewport)
      rt.setSize(viewport.x, viewport.y)
      mat.uniforms.px.value.set(1 / viewport.x, 1 / viewport.y)
      renderer.setRenderTarget(rt)
      renderer.render(scene, eye)
      renderer.setRenderTarget(null)
      renderer.info.autoReset = false
      try {
        renderer.render(sheet, camera)
      } finally {
        renderer.info.autoReset = true
      }
    },
    dispose() {
      rt.dispose()
      quad.geometry.dispose()
      mat.dispose()
    },
  }
}
export function sunlight(renderer, scene, u) {
  const res = 2048
  const rt = new T.WebGLRenderTarget(res, res)
  rt.depthTexture = new T.DepthTexture(res, res, T.UnsignedIntType)
  const light = new T.OrthographicCamera(-18, 18, 18, -18, 1, 55)
  light.position.set(16, 21, 12)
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
