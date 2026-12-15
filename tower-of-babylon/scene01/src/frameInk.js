// Both 01C frames use the same paper-space irregularity and antialiasing.
export const frameInk=`
 float roughEdge(vec2 p,vec2 d){
   return max(d.x,d.y)+2.5*(vapor(p*.065)-.5)+2.2*(vapor(p*.59)-.5);
 }
 float edgeInk(float d){
   float aa=max(.75,fwidth(d)*.6);
   if(d>1.3+aa)discard;
   return 1.-smoothstep(1.05-aa,1.05+aa,abs(d));
 }
`;
