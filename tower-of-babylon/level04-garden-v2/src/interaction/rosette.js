import * as T from 'three'
import { limits } from '../../config/garden.js'

// A world-space flower compass. One draw per active hand, no DOM in the headset.
// Each eye builds its own billboard. The centre remains at the same depth.
export function rosette(scene) {
  const uniforms = {
    clock: { value: 0 },
    progress: { value: 0 },
    kind: { value: 0 },
    size: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 v;
      uniform float size;
      void main(){
        v=uv*2.-1.;
        vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
        eye.xy+=v*size*clamp(-eye.z*.23,.36,1.55);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec2 v;
      uniform float clock,progress,kind;
      float stroke(float x,float w){float aa=max(.013,fwidth(x));return 1.-smoothstep(w,w+aa,abs(x));}
      void main(){
        float r=length(v),a=atan(v.x,v.y);
        float angle=fract(a/6.2831853+1.);
        float p=cos(8.*a+clock*1.28);
        float k=.575+.032*sin(clock*4.);
        float arc=stroke(r-k,.013);
        float dots=stroke(r-.85,.036)*smoothstep(.6,.93,p);
        float petals=stroke(r-.694-.064*p,.017)*smoothstep(-.7,.28,p);
        float ring=stroke(r-k,.052);
        float ink,fill;
        if(kind<.5){
          fill=arc+.5*petals+dots;
          ink=ring*.8;
        }else if(kind<1.5){
          fill=arc+dots+petals+stroke(r-k+.061,.009)*step(.1,cos(4.*a));
          ink=ring+stroke(r-.694-.064*p,.022)*smoothstep(-.7,.28,p);
        }else{
          float sweep=1.-smoothstep(progress-.012,progress+.012,angle);
          fill=arc*.57+stroke(r-k,.041)*sweep+dots*.72;
          ink=ring*.86;
        }
        vec3 gold=mix(vec3(1.,.72,.15),vec3(1.,1.,.82),.68+.32*cos(4.*a-clock*3.));
        vec3 c=mix(vec3(.81,.39,.086),gold,clamp(fill,0.,1.));
        float halo=.22*exp(-70.*pow(abs(r-k),2.));
        if(kind>.5 && kind<1.5){
          halo+=.21*(1.-smoothstep(.12,.99,r));
          c=mix(c,vec3(1.,.90,.46),.67*step(ink,.4));
        }
        gl_FragColor=vec4(c,clamp(ink+fill+halo,0.,1.)*(kind<.5?.68:1.));
      }`,
  })
  const obj = new T.Mesh(new T.PlaneGeometry(), material)
  obj.name = 'SeedCompass'
  obj.renderOrder = 18
  obj.frustumCulled = false
  obj.visible = false
  scene.add(obj)
  return {
    show(point, hot, stroke, t) {
      obj.visible = !!point
      if (!point) return
      obj.position.copy(point)
      uniforms.kind.value = stroke ? 2 : hot ? 1 : 0
      uniforms.size.value = stroke ? 0.146 : hot ? 0.359 : 0.088
      uniforms.clock.value = t
      uniforms.progress.value = stroke?.valid
        ? T.MathUtils.clamp((t - stroke.still) / limits.hold, 0, 1)
        : 0
    },
    hide() {
      obj.visible = false
    },
    dispose() {
      obj.removeFromParent()
      obj.geometry.dispose()
      material.dispose()
    },
  }
}
