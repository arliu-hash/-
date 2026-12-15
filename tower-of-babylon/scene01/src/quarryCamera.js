import * as T from 'three';

// Shared by the quarry and the walking portrait. Screen travel is separate
// from elevation so each panel can retain its own scroll spacing.
export function quarryCamera(cam,width,t,exit,shift=2.2*exit){
   cam.fov=2*Math.atan(450/3400)*180/Math.PI;
   const pitch=.56*T.MathUtils.smoothstep(exit,0,1.04)
     -.46*(1-T.MathUtils.smoothstep(t,.03,1));
   cam.position.set(0,3400*Math.sin(pitch),3400*Math.cos(pitch));
   cam.rotation.x=-pitch;
   cam.aspect=width/900;cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=shift;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();
}
export function trackGaze(gaze,x,y,dt){
 const k=1-Math.exp(-5*dt);
 gaze.x+=(x-gaze.x)*k;
 gaze.y+=(y-gaze.y)*k;
}
