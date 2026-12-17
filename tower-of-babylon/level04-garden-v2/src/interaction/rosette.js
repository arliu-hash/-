import * as T from 'three'
import { limits } from '../../config/garden.js'

// A world-space flower compass. One draw per active hand, no DOM in the headset.
// Each eye builds its own billboard. The centre remains at the same depth.
export function rosette(scene) {
  const uniforms = {
    clock: { value: 0 },
    progress: { value: 0 },
    arrival: { value: 0 },
    kind: { value: 0 },
    size: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    // Write depth only inside the glyph so the ink pass cannot trace
    // buildings through the white parchment.
    depthWrite: true,
    depthTest: true,
    depthFunc: T.AlwaysDepth,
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
      uniform float clock,progress,kind,arrival;
      float stroke(float x,float w){float aa=max(.002,fwidth(x));return 1.-smoothstep(w,w+aa,abs(x));}
      float segment(vec2 p,vec2 a,vec2 b){
        vec2 d=b-a;
        return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
      }
      void main(){
        vec3 dark=vec3(.176,.123,.174),brass=vec3(.96,.62,.14),paper=vec3(1.,.968,.851);
        float r=length(v),a=atan(v.x,v.y),beat=sin(clock*4.);
        float arc=fract(a/6.2831853+1.);
        if(kind>1.5){
          // A small, transparent hold timer clears the centre of the corolla.
          float sweep=1.-smoothstep(progress-.012,progress+.012,arc);
          float d=r-.667;
          float edge=stroke(d,.086);
          float marks=stroke(d,.028+.028*sweep);
          float petals=stroke(r-.84,.045)*smoothstep(.51,.97,cos(8.*a));
          vec3 face=mix(dark,mix(paper,brass,sweep),marks);
          gl_FragColor=vec4(mix(face,paper,petals),max(edge*.84,petals)*(.61+.39*progress));
          if(gl_FragColor.a<.08) discard;
          return;
        }
        float hot=step(.5,kind);
        float pulse=.013*beat;
        vec2 q=v-vec2(0.,hot*(.676+pulse));
        float size=mix(.616,.246,hot)*(.69+.31*arrival);
        // Off-white medallion with a fine ink nib. The seed stays visible below it.
        q/=size;
        float angle=atan(q.y,q.x);
        float d=length(q)-.938+.016*sin(5.*angle+.6)+.008*sin(13.*angle);
        float face=1.-smoothstep(-.01,fwidth(d),d);
        float rim=stroke(d,.025);
        float tick=stroke(length(q)-.805,.006)*step(.62,cos(4.*angle+.6));
        vec2 pen=q-vec2(0.,.079*beat);
        float dir=segment(pen,vec2(0.,-.27),vec2(0.,.50));
        dir=min(dir,segment(vec2(abs(pen.x),pen.y),vec2(0.,.50),vec2(.238,.205)));
        float arrow=stroke(dir,.038);
        float foot=stroke(length(pen-vec2(0.,-.435)),.086);
        vec3 c=mix(paper,brass,clamp(.77*tick+foot,0.,1.));
        c=mix(c,dark,max(arrow,rim));
        float k=.386+pulse,base=stroke(r-k,.021)*hot;
        float gleam=stroke(r-k,.006)*hot;
        float beads=stroke(r-k-.068,.015)*smoothstep(.67,.96,cos(10.*a-clock))*hot;
        float chain=max(base,beads)*smoothstep(.26,.55,abs(a));
        c=mix(c,mix(dark,mix(brass,paper,.6),max(gleam,beads)),chain);
        gl_FragColor=vec4(c,max(max(face,rim),chain)*(.55+.45*arrival));
        if(gl_FragColor.a<.08) discard;
      }`,
  })
  const obj = new T.Mesh(new T.PlaneGeometry(), material)
  obj.name = 'SeedCompass'
  obj.renderOrder = 18
  obj.frustumCulled = false
  obj.visible = false
  scene.add(obj)
  let entered = 0
  return {
    show(point, hot, stroke, t) {
      const kind = stroke ? 2 : hot ? 1 : 0
      if (!obj.visible || uniforms.kind.value !== kind) entered = t
      obj.visible = !!point
      if (!point) return
      obj.position.copy(point)
      uniforms.kind.value = kind
      uniforms.arrival.value = T.MathUtils.smoothstep(t - entered, 0, 0.16)
      uniforms.size.value = stroke ? 0.132 : hot ? 0.535 : 0.212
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
