uniform float clearField;
uniform sampler2D marks,titleTex;
uniform float progress,titleWidth;
uniform vec2 view;
varying vec2 q;
varying vec3 norm;
float n(vec2 x){return vapor(x);}
float erosion(vec2 a,float t,float chip){
 float field=.49*n(a*.048)+.32*n(a*.15)+.19*n(a*.51);
 return smoothstep(-.09,.09,(field-.5)*chip+.67-t*1.34);
}
// A stationary field pen for the section. Vary the load along each
// individual stroke, with the broader bend shared by adjacent strokes.
float dryPen(vec2 p,float tone,float weight){
 float arc=p.y+.39*(n(p*vec2(.09,.41))-.5)+.13*(n(p*vec2(.91,1.32))-.5);
 float row=floor(arc+.5);
 float pool=n(vec2(.078*p.x,3.47*row));
 float drag=n(vec2(.37*p.x,7.13*row));
 float tooth=n(vec2(1.54*p.x,9.07*row));
 float feed=.63*pool+.26*drag+.11*tooth+.52*tone+(u_threshold-.94)*.22;
 float tip=smoothstep(.565,.87,feed);
 float width=weight*(.055+.30*u_width)*sqrt(tip)*(.55+.76*tip+.33*tooth);
 float aa=clamp(.64*fwidth(arc)+u_e,.025,.49);
 return stroke(abs(arc-row),min(.37,width),aa);
}
void main(){
 if(clearField>=1.){
   float fiber=texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.739;
   float grain=texture2D(hashTex,gl_FragCoord.xy/256.).r-.5;
   gl_FragColor=vec4(u_paper*(1.+u_grain*(fiber*3.6+grain*.058)),1.);
   #include <colorspace_fragment>
   return;
 }
 vec2 a=q;
 float dust=n(a*.47), grit=n(a*.163);
 float wave=(n(a*vec2(.003,.006))-.5)*94.+(n(a*vec2(.009,.016))-.5)*24.+(grit-.5)*2.;
 float h=(a.y+wave*u_relief)*u_layers;
 vec2 w=vec2(a.x,h);
 float bed=n(w*vec2(.004,.037)), seam=n(w*vec2(.009,.19));
 float pocket=n(w*vec2(.008,.011));
 float tone=.14+.4*bed+.22*seam+.22*pocket+.12*grit-.12*norm.y;
 float level=strength(tone);
 // Broad folds carry long marks. Reserve the original Cross-hatch I
 // for compacted seams so the open paper between beds stays clean.
 vec2 line=rotateInk(radians(u_angle))*vec2(a.x,h)/u_spacing;
 float deposit=smoothstep(.38,.86,.48*bed+.32*pocket+.20*seam);
 float load=clamp(.55*deposit+.046*level-.12,0.,1.);
 float fine=dryPen(line*vec2(.67,1.),load,1.);
 float rake=dryPen(rotateInk(.93)*a/u_spacing,load*.87,.82);
 float broken=inkMask(texh(vec2(a.x,h),level));
 float dark=max(fine,rake*u_cross*smoothstep(.46,.88,load));
 dark=max(dark,broken*smoothstep(.76,1.,deposit)*.74);
 dark=max(dark,smoothstep(.83,.96,dust)*smoothstep(.53,.78,pocket));
 float ground=smoothstep(1627.,1660.,q.y);
 if(ground>0.){
 vec2 pen=rotateInk(radians(u_wind))*vec2(-q.y,q.x)/u_spacing;
 // A traveling gust bends adjacent blades together, leaving the stones fixed.
 float windTime=cloudTime*1.45;
 float gust=sin(q.y*.022+q.x*.009-windTime+2.8*n(q*.003));
 float flutter=sin(q.y*.058-q.x*.017-1.65*windTime);
 pen.y+=u_fieldMotion*(.64*gust+.18*flutter+.16*(n(q*.084)-.5));
 float pixel=max(fwidth(pen.y),.01);
 float tier=clamp(log2(max(1.,pixel/.32)),0.,5.);
 float rate=exp2(floor(tier));
 pen.y/=rate;
 float inkLoad=3.65+level*.34;
 float nearPen=bentStrokes(pen,pen.x/rate,pixel/rate,inkLoad,10.);
 float farPen=bentStrokes(pen*vec2(1.,.5),.5*pen.x/rate,.5*pixel/rate,inkLoad,10.);
 float furrows=mix(nearPen,farPen,smoothstep(0.,1.,fract(tier)));
 float brokenGrass=smoothstep(.62,.91,dark)*smoothstep(.49,.74,grit);
 dark=mix(dark,smoothstep(.22,.63,max(furrows,brokenGrass)),ground);
 dark*=1.-u_fade*smoothstep(1800.,3300.,q.y);
 }
 // Scattered angular chips with a short cast shadow and a fractured face.
 vec2 grid=a/vec2(108.,83.),cell=floor(grid);
 vec2 local=(fract(grid)-.5)*vec2(108.,83.)+vec2(n(cell),n(cell+17.)) * 32.-16.;
 float rad=2.+15.*pow(n(cell+44.),4.);
 vec2 b=rotateInk(n(cell+22.)-.5)*local/vec2(rad,.61*rad);
 // Vary the facets, rim pressure and length of each cast shadow.
 float seed=n(cell+44.);
 float rock=max(length(b)*.9,max(abs(b.x+(.52*seed-.27)*b.y),abs(b.y-.24*b.x)));
 rock+=.25*(grit-.5)+.13*(dust-.5)+.18*(n(b*1.8+cell)-.5);
 float aa=clamp(.52*fwidth(rock),.015,.38);
 float contour=clamp(u_outline*(.29+.47*grit-.16*b.y)/rad,0.,.42);
 float facet=b.y-.37*b.x+.38*(grit-.5);
 float stonePen=dryPen(rotateInk(-.53)*a/(u_spacing*.64),.84,.91);
 if(n(cell+73.)>.49){
  float shadow=length((b-vec2(.53,-.68))*vec2(.84,1.37));
  if(shadow<1.06)dark=max(dark,max(stonePen,1.-smoothstep(.43,.82,shadow)));
  float face=max(stonePen*(1.-smoothstep(-.44,.02,facet)),1.-smoothstep(-.78,-.51,facet));
  float nick=(1.-smoothstep(.02,.14,abs(facet+.31)))*smoothstep(.3,.65,grit);
  float rim=1.-smoothstep(1.-contour-aa,1.-contour+aa,rock);
  dark=mix(dark,max(max(face,nick),1.-rim),1.-smoothstep(1.,1.+aa,rock));
 }
 float crack=abs(n(a*vec2(.023,.005)+wave*.003)+.07*grit-.55);
 dark=max(dark,(1.-smoothstep(.002,.021,crack))*smoothstep(.66,.84,pocket));
 vec4 foot=texture2D(marks,q/vec2(3200.,1200.)+.5);
 vec2 uv=(a-vec2(0.,900.)+view*2.*u_cut)/vec2(1.,.666667)/(titleWidth*u_scale)+.5;
 float letter=texture2D(titleTex,uv).r;
 
 float wear=erosion(a,foot.b,u_chip);
 float reveal=erosion(a,1.-progress,1.);
 // The contact atlas stores signed distance, load, weathering and heel-to-toe pressure.
 float roll=foot.a;
 float sd=foot.r+.08*(dust-.5)+.14*(grit-.5);
 float force=roll*wear*u_depth;
 float inside=smoothstep(.34,.64,sd);
 float sole=inside*(.22+.78*foot.g)*force;
 float lip=smoothstep(.035,.31,sd)*(1.-smoothstep(.31,.51,sd));
 float rim=lip*force*(.42+.85*grit)*(1.+.65*(1.-roll));
 float glyph=smoothstep(.4,.59,letter+(grit-.5)*.22*u_wear)*reveal*u_cut;
 float z=sole-rim*.53+glyph;
 vec2 slope=vec2(dFdx(z),dFdy(z))/max(fwidth(a),vec2(.35));
 float edge=dot(slope,vec2(-.68,.84)+view*.16)*3.2;
 // Short, tapering strokes bend into the compression basin.
 vec2 pen=rotateInk(radians(u_angle+17.))*a;
 pen.y+=3.6*n(a*.047)+1.2*grit+4.6*sole-1.4*rim;
 pen/=u_spacing*.62;
 float pressure=clamp(sole+.17*grit,0.,1.);
 float strokes=dryPen(pen*vec2(1.45,.88),.17+.74*pressure,1.04);
 float crossPen=dryPen(rotateInk(1.09)*pen,.14+.8*pressure,.88);
 float cutLine=1.-smoothstep(.02,.14,abs(sd-.54));
 float shadow=1.-smoothstep(.59,.86,sd);
 float etched=max(strokes,crossPen*u_cross*smoothstep(.65,.98,pressure)*1.26);
 etched=max(etched,inkMask(texh(a,5.*pressure))*.48);
 dark=mix(dark,etched*(.74+.26*pressure)+.12*pressure,clamp(inside*force,0.,1.));
 dark+=force*(.35*inside*shadow+.31*cutLine*u_outline);
 dark+=rim*(smoothstep(.61,.9,dust)*.85-.38);
 dark=mix(dark,.72+.28*dryPen(rotateInk(.49)*line*u_density*1.32,.92,1.),clamp(glyph,0.,1.));
 dark=clamp(dark+edge*u_outline,0.,1.);
 // The last strokes are fixed to the terrain, including their broken tips.
 if(q.y>3670.){
   vec2 uv=vec2(q.x,q.y-3670.);
   float t=uv.y/560.;
   // Broad uneven clumps and detached tufts, with dry breaks along each blade.
   float clump=n(uv*vec2(.0055,.0037));
   float tuft=n(uv*vec2(.018,.012));
   float strand=n(uv*vec2(.20,.008));
   float chip=n(uv*vec2(.47,.072));
   float field=.38*clump+.27*tuft+.21*strand+.14*chip;
   float limit=mix(.22,.78,t);
   float endMark=smoothstep(-.022,.022,field-limit);
   float islands=smoothstep(.72,.79,tuft*.59+strand*.27+chip*.14);
   float coverage=max(endMark,islands*smoothstep(.25,.68,t));
   dark*=mix(1.,coverage,smoothstep(0.,.19,t))*(1.-smoothstep(.955,1.,t));
 }
 float fiber=texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.739;
 float grain=texture2D(hashTex,gl_FragCoord.xy/256.).r-.5;
 vec3 paper=u_paper*(1.+u_grain*(fiber*3.6+grain*.058));
 gl_FragColor=vec4(pow(mix(sqrt(paper),sqrt(u_ink),dark*mix(.86,1.,ground)),vec3(2.)),1.);
 #include <colorspace_fragment>
}
