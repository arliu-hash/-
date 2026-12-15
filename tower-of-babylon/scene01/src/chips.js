import * as T from 'three';

// Integrate in slab coordinates so landed chips follow the slab during parallax.
export function chips(slab,parts,face,rim){
 // Rasterize the top of each half once. Collision then uses one lookup per particle.
 const res=256;
 function bake(){
   for(const part of parts){
     const heights=new Float32Array(res*res);
     const {index,attributes:{position:v}}=part.geometry;
     for(let i=0;i<index.count;i+=3){
       const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
       if(Math.max(v.getY(a),v.getY(b),v.getY(c))<.04)continue;
       const x=(v.getX(a)+.5)*res,z=(v.getZ(a)+.5)*res;
       const bx=(v.getX(b)+.5)*res,bz=(v.getZ(b)+.5)*res;
       const cx=(v.getX(c)+.5)*res,cz=(v.getZ(c)+.5)*res;
       const area=(bx-x)*(cz-z)-(bz-z)*(cx-x);
       if(Math.abs(area)<1e-6)continue;
       for(let r=Math.max(0,Math.ceil(Math.min(z,bz,cz)));r<=Math.min(res-1,Math.max(z,bz,cz));r++)
       for(let k=Math.max(0,Math.ceil(Math.min(x,bx,cx)));k<=Math.min(res-1,Math.max(x,bx,cx));k++){
         const u=((k-x)*(cz-z)-(r-z)*(cx-x))/area;
         const w=((r-z)*(bx-x)-(k-x)*(bz-z))/area;
         if(u>=0&&w>=0&&u+w<=1)heights[r*res+k]=Math.max(heights[r*res+k],(1-u-w)*v.getY(a)+u*v.getY(b)+w*v.getY(c));
       }
     }
     part.userData.top=heights;
   }
 }
 const local=new T.Vector3(),inverse=new T.Quaternion();
 const geometry=new T.IcosahedronGeometry(1);
 // Break the regular silhouette while keeping coincident vertices welded.
 const pos=geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
   const v=new T.Vector3().fromBufferAttribute(pos,i);
   v.multiplyScalar(.93+.18*Math.sin(19*v.x+5*v.y+13*v.z));
   pos.setXYZ(i,v.x,v.y,v.z);
 }
 geometry.computeVertexNormals();
 const fragments=Array.from({length:51},(_,i)=>{
   const mesh=new T.Mesh(geometry,face);
   const edge=new T.Mesh(geometry,rim);edge.scale.setScalar(1.14);mesh.add(edge);
   mesh.visible=false;slab.add(mesh);
   return {mesh,v:new T.Vector3(),spin:new T.Vector3(),moving:false};
 });
 let count=0;
 function emit(stage,tip){
   const n=[0,8,14,29][stage];
   for(let k=0;k<n;k++){
     const c=fragments[count++],a=2.4*k+stage;
     const s=.0025+Math.random()**2*(.0035*stage);
     const speed=.14+Math.random()*.44;
     c.mesh.position.copy(tip);c.mesh.position.y+=.006;
     c.mesh.scale.set(s*.8,s*.62,s*1.28);
     c.mesh.visible=c.moving=true;
     c.spin.set(Math.cos(a)*11,16,Math.sin(a)*24);
     c.v.set(Math.cos(a)*speed*slab.scale.y/slab.scale.x,.2+Math.random()*(.32+.12*stage),Math.sin(a)*speed*1.45);
   }
 }
 function update(dt){
   for(const c of fragments){
     if(!c.moving)continue;
     const {mesh,v,spin}=c,p=mesh.position;
     for(let left=dt;left>0;left-=1/120){
       const h=Math.min(left,1/120);
       v.y-=3.65*h;p.addScaledVector(v,h);
       mesh.rotation.x+=spin.x*h;mesh.rotation.y+=spin.y*h;mesh.rotation.z+=spin.z*h;
       if(p.y<-.95){mesh.visible=c.moving=false;break}
       if(v.y>=0||p.y>.16||p.y<.04||Math.abs(p.z)>.46)continue;
       let level=0,side;
       for(const part of parts){
         inverse.copy(part.quaternion).invert();
         local.copy(p).sub(part.position).applyQuaternion(inverse);
         const x=Math.round((local.x+.5)*res),z=Math.round((local.z+.5)*res);
         if(x<0||x>=res||z<0||z>=res)continue;
         const y=part.userData.top[z*res+x];
         if(!y)continue;
         local.y=y;
         const surface=local.applyQuaternion(part.quaternion).y+part.position.y+mesh.scale.y;
         if(surface>level){level=surface;side=part}
       }
       if(!side)continue;
       if(p.y>level||p.y<level-.035)continue;
       p.y=level;v.y*=-.29;v.x*=.54;v.z*=.54;spin.multiplyScalar(.45);
       if(v.y<.075){
         c.moving=false;
         side.add(mesh);mesh.position.sub(side.position).applyQuaternion(side.quaternion.clone().invert());
         break;
       }
     }
   }
 }
 return {emit,update,bake};
}
