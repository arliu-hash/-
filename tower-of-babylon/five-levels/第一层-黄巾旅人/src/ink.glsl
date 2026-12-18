uniform sampler2D atlas;
uniform vec4 cut;
uniform float mask;
vec4 frame(vec2 f){
 vec4 v=texture2D(atlas,cut.xy+f*cut.zw);
 if(mask==1.)v.a=1.-smoothstep(.88,.97,min(v.r,min(v.g,v.b)));
 else if(mask==2.)v.a=smoothstep(.56,.80,v.a);
 return v;
}
