// Close-up variants use ink.js's paper, Cross-hatch I, global controls,
// and the same broken pen marks as the portrait. Coordinates on the
// sandal come from the undeformed GLB, so each mark stays on its strap.
export const sandalPrint = {
  key: "caravan-sandal",
  maskOnly: true,
  shade: `
    float key = dot(normal,directionalLights[0].direction);
    float shade = (1.-smoothstep(-.42,.82,key))*.70+.30*(1.-shadow);
    float cloth = smoothstep(.122,.158,rest.y);
    float sole = 1.-smoothstep(.009,.016,rest.y);
    float leather = (1.-smoothstep(.38,.59,L))*(1.-smoothstep(.043,.072,rest.y));
    float pigment = 1.-smoothstep(.13,.75,L);
    float edge = 1.-smoothstep(.015,.135*u_outline+.016,abs(dot(normal,normalize(vViewPosition))));
    // Retain the illustrated seams from the texture. Keep the paper open
    // between lines rather than filling the entire foot with a smooth wash.
    float local = lum(sRGBTransferOETF(texture2D(map,vMapUv,1.65)).rgb);
    float seam = smoothstep(.026,.136,local-L);
    float fold = smoothstep(.035,.205,fwidth(L));
    float turn = 1.-smoothstep(.22,.86,key);
    float tone = clamp(.42*pigment+.38*shade+.19*turn+.09*cloth+.22*sole+.17*leather,0.,1.);
    float layer = strength(.365+.80*tone)*.10;

    // Strokes curve around the instep, then change direction at the wraps.
    float wrap = smoothstep(.044,.093,rest.y);
    vec2 q = vec2(.50*rest.x-.86*rest.z, rest.y+.32*rest.x+.12*rest.z);
    q.y = mix(q.y,rest.y+.05*rest.x+.27*rest.z,wrap);
    q.y += .0038*sin(54.*rest.z+26.*rest.x) + .0016*cos(55.*rest.y-35.*rest.z);
    vec2 point = rotateInk(radians(u_angle-12.))*q*1290./u_spacing;
    float nib = inkMask(texh(q*1430.,layer*7.5));
    float drag = vapor(point*vec2(.61,1.8));
    // Let a few tapered marks continue into a lit strap at the turn.
    float stroke = nibStroke(point,.074+.180*u_width,nib);
    float taper = smoothstep(.06,.55,layer+.22*turn+.085*(drag-.5));
    float crossInk = nibStroke(vec2(-point.y,point.x+point.y*.32),.064+.14*u_width,nib);
    float marks = max(stroke*taper,
                 crossInk*u_cross*smoothstep(.48,.95,layer));
    float pool = smoothstep(.77,.90,tone+.105*(drag-.5));
    float accents = max(.83*pool,1.-smoothstep(.105,.225,L));
    dark = max(accents,max(marks,.66*nib*layer));
    dark = max(dark,.86*seam);
    dark = max(dark,min(.97,u_outline*max(.49*edge,.45*fold)));
    // Keep form shading separate from the shadow of one leg on the other.
    float fall = 1.-shadow;
    float overlap = max(smoothstep(.26,.76,fall),stroke*smoothstep(.13,.53,fall))
                  * smoothstep(.04,.24,key);
    dark = max(dark,.94*overlap);
  `
};

export function roadPrint(uniforms) {
  return {
    key:"caravan-footfalls",
    maskOnly:true,
    uniforms,
    functions:`
      uniform float travel;
      uniform vec3 contacts[2];
      float contactPatch(vec3 foot){
        vec2 delta = (rest.xz-foot.xy)/vec2(.105,.047);
        return (1.-smoothstep(.12,1.35,dot(delta,delta)))*(1.-smoothstep(.004,.067,foot.z));
      }
    `,
    shade:`
      // Wind-cut ridges in road coordinates travel under the planted sole.
      vec2 path = rest.xz+vec2(travel,0.);
      vec2 p = vec2(-path.y+.20*path.x,path.x+.20*path.y);
      float drift = vapor(p*vec2(14.,21.));
      float whorl = vapor(p*vec2(77.,43.));
      float sand = vapor(p*vec2(152.,216.));
      p.y += .009*(drift-.5) + .003*(whorl-.5)+.0024*(sand-.5);
      float field = .55*drift+.45*vapor(p*vec2(8.,78.));
      float trail = 1.-smoothstep(.032,.26,abs(path.y+.022*sin(11.*path.x)));
      float tone = .115+.65*field+.28*trail;
      float layer = strength(tone)*.1;
      vec2 q = rotateInk(radians(.28*(u_angle-12.)))*p*vec2(1140.,670.);
      float tooth = inkMask(hatchField(q,layer*6.2,.23*u_cross));
      // Dry-brush gaps stay attached to the moving ground.
      float grit = vapor(p*vec2(338.,416.));
      float stroke = nibStroke(q/u_spacing,.110+.171*u_width,tooth);
      float marks = max(.65*tooth*layer, stroke*smoothstep(.05,.75,layer));
      float dry = smoothstep(.24,.58,.53*sand+.47*grit);
      dark = max(.48*smoothstep(.86,.99,grit),smoothstep(.14,.87,marks)*dry);
      // Shadow coverage controls stroke length and width, never ink hue.
      float contact = max(contactPatch(contacts[0]),contactPatch(contacts[1]));
      // Widen the road penumbra without blurring the small sandal details.
      // Keep the shadow tight where the sole actually meets the ground.
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow sun = directionalLightShadows[0];
        shadow = getShadow(directionalShadowMap[0],sun.shadowMapSize,
          sun.shadowIntensity,sun.shadowBias,mix(5.6,1.5,contact),vDirectionalShadowCoord[0]);
      #endif
      float density = max(1.-shadow, smoothstep(.26,.80,contact));
      // Use the same wandering lines as the road. Tips break into the sun,
      // while their roots merge into an unbroken ink silhouette.
      float edgeStroke = nibStroke(q/u_spacing,.086+.16*u_width+.22*density,tooth);
      float fringe = edgeStroke*step(.08+.22*(1.-dry),density);
      float core = step(.63,density+.07*(grit-.5));
      dark = max(dark,max(core,fringe));
    `
  };
}
