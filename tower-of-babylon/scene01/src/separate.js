// Each pair retains the side of its original fracture plane. Compute support
// distances after rotation so the corners cannot swing into adjacent pieces.
export function separate(bits,cuts,scale){
 for(const b of bits){
   b.bit.updateMatrix();
   const m=b.bit.matrix.elements,v=b.bit.children[0].geometry.attributes.position.array;
   const out=b.points??=new Float32Array(v.length);
   for(let i=0;i<v.length;i+=3){
     const x=v[i],y=v[i+1],z=v[i+2];
     out[i]=m[0]*x+m[4]*y+m[8]*z;
     out[i+1]=m[1]*x+m[5]*y+m[9]*z;
     out[i+2]=m[2]*x+m[6]*y+m[10]*z;
   }
 }
 function support(a,x,y,z){
   let max=-Infinity;
   for(let k=0;k<a.length;k+=3)max=Math.max(max,x*a[k]+y*a[k+1]+z*a[k+2]);
   return max;
 }
 for(const c of cuts){
   const [i,j,x,y,z]=c;
   c[5]=support(bits[i].points,x,y,z)+support(bits[j].points,-x,-y,-z)+.003*scale;
 }
 for(let pass=0;pass<18;pass++){
   let worst=0;
   for(const [i,j,x,y,z,min] of cuts){
     const a=bits[i].bit.position,b=bits[j].bit.position;
     const overlap=min-((b.x-a.x)*x+(b.y-a.y)*y+(b.z-a.z)*z);
     if(overlap<=0)continue;
     worst=Math.max(worst,overlap);
     const d=overlap*.5;
     a.x-=d*x;a.y-=d*y;a.z-=d*z;
     b.x+=d*x;b.y+=d*y;b.z+=d*z;
   }
   if(worst<.01)break;
 }
}
