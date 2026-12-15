import {skyCaption} from './skyCaption';
import {fieldPrint} from "./field.js";
import * as T from "three";
import {state, portraitView, portraitScale} from "./ink.js";

// Expand the camera frustum and the paper together, keeping the town at its original scale.
export const groundWidth=1.85;
// Render extra space around the original resting crop. A larger aperture
// uncovers more of that space without changing the scale of the subject.
const insetOverscan = 1.18;
const hoverGrowth = .1458;
export function insetCamera(fov, near, far) {
  const camera = new T.PerspectiveCamera(fov, 415 / 240, near, far);
  camera.zoom = 1.06 / insetOverscan;
  camera.updateProjectionMatrix();
  return camera;
}

const frameEdge = `    float hash(float x){return fract(sin(x*127.1)*43758.5453);}
    float jitter(float x){float i=floor(x);return mix(hash(i),hash(i+1.),smoothstep(0.,1.,fract(x)));}
    float frameRim(vec2 coord, vec2 size, out float along){
      vec2 p=coord*size;
      vec2 edges=min(p,size-p);
      // Anchor the irregularities at the centre as the edges expand.
      vec2 local=p-size*.5;
      along=edges.x<edges.y?local.y:local.x;
      return min(edges.x,edges.y)-.35-.65*jitter(along*.8)-.85*jitter(along*.12);
}`;


function createFrame(group, order) {
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    samples: 0,
  });
  const shader = new T.ShaderMaterial({
    defines:order > 0 ? { TWO_INKS: 1 } : {},
    uniforms:{walkCenter:{value:new T.Vector2()},banksMap:fieldPrint.uniforms.roadProfile, eye:{value:new T.Vector3()},inv:{value:new T.Matrix4()},image:{value:target.texture}, reveal:{value:1}, size:{value:new T.Vector2()},
      ink:{value:new T.Color()}, paper:{value:new T.Color()}, fade:{value:0}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D image;uniform vec2 size;uniform float reveal;uniform vec3 ink;varying vec2 coord;
    uniform vec3 paper;
    uniform vec2 walkCenter; uniform float fade; uniform mat4 inv; uniform vec3 eye; uniform sampler2D banksMap;
    ${frameEdge}
    void main(){
      float along;
      float rim=frameRim(coord,size,along);
      #ifndef TWO_INKS
      // Continue the projection below the open frame. Only the top and sides carry a rim.
      vec2 q=vec2(coord.x,1.-coord.y);
      // Intersect this pixel's camera ray with the same y=0 plane as terrain().
      vec3 ray=(inv*vec4(coord*2.-1.,0.,1.)).xyz;
      vec2 ground=eye.xz+ray.xz*(eye.y/max(.0001,-ray.y));
      float depth=max(.1,-ground.y);
      vec2 plate=vec2(728.,202.)+vec2(ground.x,1.83)*1050./depth;
      float row=max(0.,(plate.y-250.)*.1);
      int i=min(int(row),textureSize(banksMap,0).x-2);
      float bank=mix(texelFetch(banksMap,ivec2(i,0),0).g,texelFetch(banksMap,ivec2(i+1,0),0).g,row-float(i));
      // Both rails open at the bank. Keep the broken edge anchored in terrain space.
      q.x=(q.x-.5)*${groundWidth}+.5;
      float span=size.x/${groundWidth};
      float across=plate.x;
      float rag=38.*(jitter(across*.016)-.5)+14.*(jitter(across*.064)-.5);
      // The right rail tucks behind the walking panel. Only dry strokes emerge below.
      float gap=across-bank+7.+rag;
      float lip=gap/max(.01,length(vec2(dFdx(gap),dFdy(gap))));
      if(ray.y>=0. || plate.y<300.) lip=-10000.;
      bool underWalk=(coord.y-.5)*size.y<walkCenter.x;
      if((underWalk || q.x>1.01) && (coord.x-.5)*size.x>walkCenter.y)discard;
      float side=min(max(q.x*span,lip),underWalk?span:(1.-q.x)*span);
      float top=q.y*size.y;
      along=side<top?top:q.x*size.x;
      rim=min(side,top)-.35-.65*jitter(along*.8)-.85*jitter(along*.12);
      #endif
      float aa=max(.55,.5*fwidth(rim));
      float alpha=smoothstep(-aa,aa,rim);
      if(alpha<.01) discard;
      vec3 rgb=texture2D(image,(coord-.5)*reveal+.5).rgb;
      #ifdef TWO_INKS
      // Both inset targets store coverage only. Resolve it AFTER the
      // perspective lookup so zoom and tilt cannot introduce wash colours.
      vec3 fullInk=ink;
      float line=step(.43,1.-rgb.r);
      float border=1.-step(1.65,(rim+.65*jitter(along))/1.3);
      gl_FragColor=vec4(mix(paper,fullInk,max(line,border)),alpha);
      #else
      float edge=1.-smoothstep(1.,2.3,(rim+.65*jitter(along))/1.3);

      if(depth<2.85){
        // Same transverse axis as fieldInk. Clusters and pen tips stay on the soil.
        float lane=dot(ground,normalize(vec2(1050.,455.)))*65.;
        // Long pen bundles, measured across the same ground-space lanes as fieldInk.
        float left=1.-smoothstep(-105.,-68.,lane);
        float middle=1.-smoothstep(0.,10.,abs(lane+65.));
        float split=1.-smoothstep(0.,7.,abs(lane+25.));
        float toe=1.-smoothstep(1.,14.,abs(lane-3.));
        float fringe=1.-smoothstep(0.,6.,abs(lane-18.));
        float tuft=jitter(lane*.29+16.);
        float hair=jitter(lane*1.78);
        float end=2.15-.73*left-.15*left*jitter(lane*.064)-.72*middle-.64*split-.92*toe-.45*fringe
                 +.39*(tuft-.5)+.15*(hair-.5)+.11*(jitter(lane*.084)-.5);
        // Sparse split nibs along the outward sweep, with short gaps before the tips.
        float sweep=1.-smoothstep(-86.,-71.,lane);
        float bristle=jitter(lane*.87+1.6);
        end+=sweep*(.33-.68*bristle);
        end-=.52*(1.-smoothstep(0.,4.5,abs(lane+83.)));
        end+=.35*smoothstep(19.,36.,lane);
        end+=sweep*.26*smoothstep(.63,.9,jitter(depth*12.+lane*.57))*(1.-smoothstep(1.6,2.3,depth));
        // Pull short groups forward in ground coordinates without moving the long nibs.
        end-=smoothstep(1.59,2.25,end)*(.105+.055*jitter(lane*.135+6.));
        float dry=.058*(jitter(lane*2.+floor(depth*93.)*.37)-.5)
                 +.03*(jitter(lane*5.+floor(depth*240.)*3.)-.5);
        float density=clamp((paper.r-rgb.r)/max(.01,paper.r-ink.r),0.,1.);
        float keep=smoothstep(-.014,.014,depth-end+dry-.21*(1.-density));
        float mark=smoothstep(.12,.42,density)*keep;
        alpha*=mix(max(edge*keep,mark),1.,smoothstep(2.55,2.85,depth));
      }
      gl_FragColor=vec4(mix(rgb,ink,edge),alpha);
      #endif
      #include <colorspace_fragment>
    }`,transparent:true,depthTest:false,depthWrite:false
  });
  const frame = new T.Mesh(new T.PlaneGeometry(1, 1), shader);
  frame.renderOrder = order;
  group.add(frame);

  // Exact critically damped response. Keep velocity on reversals, including
  // when the pointer passes from one inset straight to the other.
  let opening = 0, velocity = 0;
  function advance(targetOpening, dt) {
    const rate = 15;
    const delta = opening - targetOpening;
    const slope = velocity + rate * delta;
    const decay = Math.exp(-rate * dt);
    opening = targetOpening + (delta + slope * dt) * decay;
    velocity = (velocity - rate * slope * dt) * decay;
    return Math.abs(opening - targetOpening) > .0005 || Math.abs(velocity) > .005;
  }

  // Use a fixed resolution through the hover animation. Only the crop changes.
  function place(x, y, width, height, ratio, overscan = 1) {
    const aperture = Math.min(overscan, 1 + hoverGrowth * opening);
    target.setSize(Math.ceil(width * ratio * overscan), Math.ceil(height * ratio * overscan));
    frame.position.set(x, y, 0);
    frame.scale.set(width * aperture, height * aperture, 1);
    shader.uniforms.reveal.value = aperture / overscan;
    shader.uniforms.size.value.set(frame.scale.x, frame.scale.y);
    shader.uniforms.ink.value.set(state.ink);
    shader.uniforms.paper.value.set(state.paper);
    shader.uniforms.fade.value = state.fade;
  }
  return { target, place, advance, frame };
}

// The walking shot moves down by 150 CSS pixels from its previous anchor.
// On very narrow phones the controls need their own row below the artwork.
export function walkLayout(w, h) {
  const width = Math.min(w * (w < 650 ? .35 : .245), h * .52);
  const height = width * 240 / 415;
  const bottom = w <= 650 ? 49 : 56;
  const roomBeside = w >= 400;
  const margin = roomBeside ? 5 : bottom + 9;
  const top = Math.min(.545 * h + 150, h - height - margin);
  const beside = roomBeside && top + height + .052 * h + 8 > h - bottom;
  const footerRight = beside ? Math.round(width + (w < 650 ? .10 : .068) * w + 10) + "px" : "";
  return {width, height, top, margin, footerRight};
}

export function createSpread(renderer, scene, hero, wideCamera, drawWalk, sceneRatioCap) {
  hero.traverse(object => object.layers.set(1));
  scene.traverse(object => {
    if (object.isLight) {
      object.layers.enable(1);
      object.layers.enable(2);
    }
  });
  const page = new T.Scene();
  page.background = null;
  const rig = new T.Group();
  page.add(rig);
  const screen = new T.PerspectiveCamera(45, 1, 1, 10000);
  const layoutCaption=skyCaption(page);
  const wide = createFrame(rig, 0);
  const inserts = [createFrame(rig, 1), createFrame(rig, 2)];
  const camera = insetCamera(32, .02, 100);
  const landscape = insetCamera(32, .1, 240);
  camera.layers.set(1);
  landscape.layers.set(2);
  const look = hero.position.clone().add(new T.Vector3(.016, .419, .006));
  const eye = new T.Vector3(.61, 0, .02);
  const ray = new T.Raycaster();
  const plane = new T.Plane();
  const localPointer = new T.Vector3();
  const corners = [-1,1].flatMap(x=>[-1,1].map(y=>new T.Vector2(x,y)));
  const hit=new T.Vector3();
  function drawPortrait(target, peek, tilt) {
    // Scale the orbit to the lens distance so both shots pivot by the same angle.
    const radius = eye.length();
    camera.position.copy(look).add(eye);
    camera.lookAt(look);
    camera.translateX(peek.x * radius * .158);
    camera.translateY(radius * (peek.y * .075+Math.tan(tilt)));
    camera.lookAt(look);
    camera.translateX(peek.x * radius * .032);
    camera.translateY(radius * (peek.y * .016-tilt*.16));
    landscape.position.set(peek.x * .30, 1.8 + peek.y * .12, 0);
    landscape.lookAt(6 + peek.x * .50, 6.7 + peek.y * .18 - tilt*23, -39);
    renderer.setRenderTarget(target);
    portraitView.value = 1;
    portraitScale.value = 1 / radius;
    renderer.render(scene, landscape);
    renderer.clearDepth();
    const background = scene.background;
    scene.background = null;
    renderer.autoClear = false;
    renderer.render(scene, camera);
    portraitView.value = 0;
    renderer.autoClear = true;
    scene.background = background;
  }

  return function draw(scroll, peek, pointer, dt = 0) {
    const w = innerWidth, h = innerHeight;
    const ratio = Math.min(sceneRatioCap, renderer.getPixelRatio(), Math.sqrt(6500000/(w*h*groundWidth*2.31)), renderer.capabilities.maxTextureSize/Math.max(w*groundWidth,h*2.31));
    const distance = Math.max(w * 1.07, h * 1.28);
    screen.aspect = w / h;
    screen.position.z = distance;
    screen.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * distance)));
    screen.far = distance * 2;
    screen.updateProjectionMatrix();

    // One vanishing point for the whole spread, including the ink borders.
    

    const pitch=.10*(.39*T.MathUtils.smoothstep(window.travel,1.10,1.65)
      -.42*(1-T.MathUtils.smoothstep(window.travel,.24,1.10)));
    rig.rotation.set(.035*peek.y+pitch,-.032*peek.x,0,"YXZ");
    // Pivot at the upper rail on exit so the title stays inside the page.
    const pivot=h*1.008, rise=Math.max(0,pitch);
    // Keep the longest ink tips above the viewport at the quarry boundary.
    const lead=.26*T.MathUtils.smoothstep(-window.travel,0,.55);
    rig.position.set(.002*w*peek.x,
      h*(1.09*(1-window.travel)+lead+.003*peek.y)+pivot*(1-Math.cos(rise)),
      -pivot*Math.sin(rise));
    // Measure proximity on the tilted page, using each unexpanded rectangle.
    screen.updateMatrixWorld();
    rig.updateMatrixWorld();
    ray.setFromCamera(pointer, screen);
    plane.setComponents(0, 0, 1, 0).applyMatrix4(rig.matrixWorld);
    ray.ray.intersectPlane(plane, localPointer);
    rig.worldToLocal(localPointer);
    const margin = w < 650 ? .04 : .074;
    wide.frame.material.uniforms.inv.value.makeRotationFromQuaternion(wideCamera.quaternion).multiply(wideCamera.projectionMatrixInverse);
    wide.frame.material.uniforms.eye.value.copy(wideCamera.position);
    layoutCaption(w,h,peek);
    wide.place(0, -.17*h*.854, w * (1 - 2 * margin)*groundWidth, h * .854*2.70, ratio);

    // Clip fragment work to the visible slice of the extended terrain.
    const rt=wide.target;
    const ph=wide.frame.scale.y;
    // Project viewport corners back onto the tilted page to include the near edge.
    let low=Infinity,high=-Infinity;
    for(const corner of corners){
      ray.setFromCamera(corner,screen);
      ray.ray.intersectPlane(plane,hit);
      const y=rig.worldToLocal(hit).y;
      low=Math.min(low,y);
      high=Math.max(high,y);
    }
    const base=wide.frame.position.y-ph/2;
    const lo=Math.max(0,Math.floor((low-base)*rt.height/ph)-4);
    const hi=Math.min(rt.height,Math.ceil((high-base)*rt.height/ph)+4);
    rt.scissorTest=true;
    rt.scissor.set(0,lo,rt.width,Math.max(0,hi-lo));
    renderer.setRenderTarget(wide.target);
    renderer.render(scene, wideCamera);
    renderer.shadowMap.autoUpdate = false;


    const walk = walkLayout(w, h);
    let moving = false;
    for (const [index, insert] of inserts.entries()) {
      const right = index === 1;
      const width = right ? walk.width : Math.min(w * (w < 650 ? .35 : .214), h * .52);
      const height = width * 240 / 415;
      const top = right ? walk.top : Math.max(74, h * .215)-h*.854*1.4*.12;
      const x = (right ? 1 : -1) * (.463 * w - width / 2);
      const restY = h / 2 - top - height / 2;
      const y = restY;
      // Begin opening partway across the page. Continue just inside the rim
      // so the border itself is never a trigger for an abrupt scale change.
      const dx = Math.abs(localPointer.x - x) - width / 2;
      const dy = Math.abs(localPointer.y - y) - height / 2;
      const gap = Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy));
      const reach = Math.min(.463 * w - width, .52 * width);
      const hover = 1 - T.MathUtils.smoothstep(gap, 0, reach);
      if (insert.advance(hover, dt)) moving = true;
      insert.place(x, y, width, height, Math.max(1.25, ratio), insetOverscan);

      // Keep the magnified outer rim inside the viewport without changing its scroll height.
      const f=insert.frame;
      const sign=right?1:-1;
      const limit=(w/2-5)/distance;
      const m=rig.matrix.elements;
      const zSpan=f.scale.y*.5*Math.abs(sign*m[4]+limit*m[6]);
      const outer=(limit*(distance-m[14]-m[6]*y)-sign*(m[12]+m[4]*y)-zSpan)/(m[0]+sign*limit*m[2]);
      f.position.x=sign*Math.min(sign*x,outer-f.scale.x*.5);

      if(right)wide.frame.material.uniforms.walkCenter.value.set(f.position.y-wide.frame.position.y,f.position.x+.48*f.scale.x);
      if (y+height*.6>low && y-height*.6<high) {
        const drawInset = right ? drawWalk : drawPortrait;
        drawInset(insert.target, peek, wideCamera.userData.tilt || 0);
      }
    }
    renderer.setRenderTarget(null);
    renderer.render(page, screen);
    renderer.shadowMap.autoUpdate = true;
    return moving;
  };
}
