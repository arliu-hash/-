vec3 gap=P-feet;
if(on>.5&&abs(gap.y)<.92&&dot(gap.xz,gap.xz)<5.){
 vec2 east=normalize(light.xz);
 float elevation=gap.y-dot(gap.xz,east)*light.y/length(light.xz);
 vec2 uv=vec2(.5+dot(gap.xz,vec2(-east.y,east.x))/size.x,elevation/size.y);
 float shade=0.;
 if(min(uv.x,uv.y)>0.&&max(uv.x,uv.y)<1.)shade=frame(uv).a;
 float contact=exp(-dot(gap.xz,gap.xz)*8.-abs(gap.y)*9.);
 c=mix(c,c*vec3(.59,.46,.51)+vec3(.055,.042,.08),max(contact,shade*wash*.81));
}
