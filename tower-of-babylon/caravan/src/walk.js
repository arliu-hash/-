import * as T from "three";
import {clock, material, silhouette} from "./ink.js";
import {sandalPrint, roadPrint} from "./walkInk.js";
import {insetCamera} from "./portrait.js";

// Coordinates in the full-height 主角模型.glb. +X is forward. One cycle
// contains both footfalls in the reference, 0.85 seconds apart.
export const period = 1.70;
const stride = .492, ankleY = .056, heel = -.042, ball = .105, tip = .149;
const shin = .220, thigh = .227;
const {sin, cos, atan2, acos, hypot, PI} = Math;
const ease = (a,b,x) => T.MathUtils.smoothstep(x,a,b);

// Make a neutral bind pose for the two legs. Undo the static splay around
// the ankles before calculating weights so the sandal hinges across its width.
function bindLegs(geo) {
  const {position:p, normal:n} = geo.attributes;
  const joints = new T.Uint16BufferAttribute(new Uint16Array(4*p.count), 4);
  const weights = new T.Float32BufferAttribute(new Float32Array(4*p.count), 4);
  for (let i=0; i<p.count; i++) {
    const side = p.getZ(i) > .0145 ? 1 : -1;
    const base = side > 0 ? 0 : 4;
    const dx = p.getX(i) + .046, dz = p.getZ(i) - (side > 0 ? .090 : -.061);
    const c = cos(.30), s = side*sin(.30);
    const x = dx*c + dz*s, y = p.getY(i) - (side > 0 ? .001 : 0);
    const z = dz*c - dx*s;
    // Extend only the unseen end of each trouser leg through the top crop.
    const drape = ease(.070,.190,y)*(1-ease(.20,.32,y));
    p.setXYZ(i,x,y - .048*drape + 2.4*Math.max(0,y-.299),z);
    n.setXYZ(i,n.getX(i)*c+n.getZ(i)*s,n.getY(i),n.getZ(i)*c-n.getX(i)*s);
    const toe = ease(.084,.124,x)*(1-ease(.037,.066,y));
    const calf = ease(.046,.092,y), upper = ease(.225,.315,y);
    joints.setXYZW(i,base,base+1,base+2,base+3);
    weights.setXYZW(i,toe*(1-calf),(1-toe)*(1-calf),calf*(1-upper),upper);
  }
  p.needsUpdate = n.needsUpdate = true;
  geo.setAttribute("skinIndex",joints);
  geo.setAttribute("skinWeight",weights);
  geo.setAttribute("fabric", new T.Float32BufferAttribute(new Float32Array(p.count),1));
  geo.computeBoundingSphere();
  const bones = Array.from({length:8},()=>new T.Bone());
  return new T.Skeleton(bones);
}

// Each bone is solved in tracking-camera space, with an identity bind matrix.
// Put the specified point on the rest bone (px,py) at (x,y,z) after rotation.
function place(bone, x,y,z, px,py, pitch, yaw) {
  const ahead = px*cos(pitch)-py*sin(pitch);
  bone.rotation.set(0,-yaw,pitch,"YZX");
  bone.position.set(x-ahead*cos(yaw), y-px*sin(pitch)-py*cos(pitch), z-ahead*sin(yaw));
}

function step(bones, base, side, cycle, contact) {
  const phase = cycle - Math.floor(cycle);
  // A planted sandal and the sand travel at EXACTLY the same velocity.
  // During swing, add one full stride and ease into the next heel strike.
  const advance = ease(.602,1,phase);
  const track = .122 + stride*(advance-phase);
  const lift = sin(PI*ease(.603,1,phase));
  const roll = .19*(1-ease(0,.092,phase)+ease(.841,.954,phase));
  const push = ease(.392,.648,phase)*(1-ease(.648,.841,phase));
  const pitch = roll - .69*push;
  const toePitch = roll - .69*push*ease(.586,.739,phase);
  const yaw = side*(.085+.04*lift);
  const lateral = side*(.055+.008*lift);
  const bend = (tip-ball)*(1-cos(toePitch));
  const shift = roll>0 ? heel*(1-cos(pitch)) : ball*(1-cos(pitch))+bend;
  const rise = roll>0 ? -heel*sin(pitch) : -ball*sin(pitch)-(tip-ball)*sin(toePitch);
  const y = rise + lift*(.026+.012*(1-advance));
  const x = track + shift*cos(yaw), z = lateral + shift*sin(yaw);
  const bx = ball*cos(pitch), by = ball*sin(pitch);
  place(bones[base], x+bx*cos(yaw),y+by,z+bx*sin(yaw),ball,0,toePitch,yaw);
  place(bones[base+1], x,y,z,0,0,pitch,yaw);
  contact.set(x+.048*cos(pitch),z+.048*sin(yaw),y+.048*sin(pitch));

  // Analytic two-link IK. The loaded knee softens, then folds forward
  // during toe-off. The ankle stays attached to the moving sandal.
  const ax = x-ankleY*sin(pitch)*cos(yaw), ay = y+ankleY*cos(pitch);
  const az = z-ankleY*sin(pitch)*sin(yaw);
  const hx = -.010, hy = .484-.009*cos(4*PI*(phase-.065));
  const reach = hypot(hx-ax,hy-ay);
  const kneeAngle = atan2(hx-ax,hy-ay) +
    acos(T.MathUtils.clamp((reach*reach+shin*shin-thigh*thigh)/(2*reach*shin),-1,1));
  const kx = ax+shin*sin(kneeAngle), ky = ay+shin*cos(kneeAngle);
  const upperAngle = atan2(hx-kx,hy-ky);
  // The original shin leans slightly forward in its bind pose.
  const lean = .151;
  place(bones[base+2],ax,ay,az,0,ankleY,lean-kneeAngle,0);
  place(bones[base+3],kx,ky,az,shin*sin(lean),ankleY+shin*cos(lean),lean-upperAngle,0);
}

export function createWalk(renderer, geometry, atlas) {
  const scene = new T.Scene();
  const camera = insetCamera(24,.02,6);
  const skeleton = bindLegs(geometry);
  scene.add(...skeleton.bones);
  const legs = new T.SkinnedMesh(geometry, material(atlas,0,1,0,0,0,sandalPrint));
  const line = new T.SkinnedMesh(geometry, silhouette(0,930,true));
  for (const mesh of [legs,line]) {
    mesh.bind(skeleton,new T.Matrix4());
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  legs.castShadow = legs.receiveShadow = true;
  const travel = {value:0}, contacts = {value:[new T.Vector3(),new T.Vector3()]};
  const sand = new T.PlaneGeometry(12,12);
  sand.rotateX(-PI/2);
  sand.setAttribute("fabric",new T.Float32BufferAttribute([0,0,0,0],1));
  const ground = new T.Mesh(sand,material(null,0,1,.08,0,0,roadPrint({travel,contacts})));
  ground.receiveShadow = true;
  scene.add(ground);
  const sun = new T.DirectionalLight(0xffffff,2);
  sun.position.set(1.0,2.2,-1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512,512);
  sun.shadow.radius = 1.35;
  Object.assign(sun.shadow.camera,{left:-.52,right:.52,bottom:-.52,top:.52,near:.1,far:6});
  sun.shadow.normalBias=.0011;
  sun.shadow.bias=-.00012;
  scene.add(sun,sun.target);
  const aim = new T.Vector3();
  return (target,peek,tilt=0) => {
    const cycle = clock.value/period+.28;
    step(skeleton.bones,0,1,cycle,contacts.value[0]);
    step(skeleton.bones,4,-1,cycle+.5,contacts.value[1]);
    travel.value = cycle*stride;
    const yaw = .53 - peek.x*.158;
    const pitch = .56 + peek.y*.058 + tilt;
    const radius = .677;
    aim.set(.125,.025+.004*sin(4*PI*cycle),-.010+.007*sin(2*PI*cycle));
    camera.position.set(cos(yaw)*cos(pitch),sin(pitch),sin(yaw)*cos(pitch))
      .multiplyScalar(radius).add(aim);
    camera.lookAt(aim);
    camera.translateX(peek.x*radius*.025);
    camera.translateY(radius*(peek.y*.012-tilt*.05));
    renderer.setRenderTarget(target);
    renderer.shadowMap.autoUpdate = true;
    renderer.render(scene,camera);
  };
}
