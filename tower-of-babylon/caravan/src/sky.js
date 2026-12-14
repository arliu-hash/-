// The skyline, large lobes and small wisps share the coordinates of 13_sky.
// Each small wisp is born inside a rising fold, rolls out and evaporates.
// The shader draws the union, including during separation and rejoining.
const shoulders = [
  [-238, 28, 50], [-204, 61, 58], [-141, 76, 64], [-77, 98, 68],
  [ -6,113, 70], [  51, 92, 70], [ 107, 76, 58], [170, 59, 53], [214, 31, 50]
];
const count = shoulders.length * 6;
const {sin,cos,PI} = Math;

export function skyPrint(time, amplitude) {
  const lobes = new Float32Array(4*count);
  let stamp, lastRise, lastGain;
  function update(renderer,scene,camera) {
    const gain = amplitude.value;
    const t = time.value*.96;
    // Move the crests apart in depth without stretching individual wisps.
    const z = Math.min(1, Math.max(0, camera.position.z / .064));
    const rise = z*z*(3-2*z);
    if (stamp === t && lastRise === rise && lastGain === gain) return;
    lastGain = gain;
    lastRise = rise;
    stamp = t;
    let i = 0;
    function puff(x,h,r) {
      lobes[i++]=x;
      lobes[i++]=h;
      lobes[i++]=r*r;
      lobes[i++]=.5/Math.max(.2,r);
    }
    for (const [j,[base,height,r]] of shoulders.entries()) {
      // Keep the silhouette of the bank. Rolling lobes travel only a
      // short arc around their rest poses, independent of camera rise.
      const a = 2.61*j + .2*(1.36+.32*cos(j))
        + gain*1.18*sin(t*(1.36+.32*cos(j))-.58*j);
      const b = 5.15*j + .17 + gain*1.13*sin(t*.85-.4*j);
      const x = base + 18*sin(b) + 10*sin(a);
      const h = height*(1+.97*rise) + 16*cos(a) + 11*sin(b+1.);
      puff(x,h-r,r);
      puff(x+18*cos(b),h-r-39, r+9);
      puff(x-28,h-17+11*sin(a+1.),22+8*cos(a-.6));
      // The head of the plume rolls forward before it starts to dissolve.
      const dx = 32*sin(a-.8);
      puff(x+dx,h-7+14*cos(a-.8),25+10*sin(b));
      const age = (j*.758+.23+.2*(.31+.055*cos(j*4.))
        + gain*t*(.22+.055*cos(j*4.)))%1;
      const life = Math.pow(sin(PI*age),.85);
      const u = x-33 + (89+base*.35)*age;
      const v = h-12 + (84+22*sin(b))*age;
      const size = life*(6+15*(.5+.5*cos(2.51*j+1.)));
      puff(u,v,size);
      puff(u+size*(.72+.81*sin(a)),v+size*(.8+.5*cos(b)),size*.58);
    }
  }
  return {
    key: 'caravan-cumulus',
    uniforms: {billows: {value:lobes}},
    update,
    functions: `
      uniform vec4 billows[${count}];
      float cumulus(vec2 p, float t) {
        // A low bank at the ends, with uneven scalloped edges.
        vec2 drift = p - vec2(23.,12.)*t;
        float grit = vapor(drift*.42) - .5;
        p += vec2(vapor(drift*.073),vapor(drift*.061+31.)) * 4.1 - 2.05;
        p += vec2(vapor(drift*.025+5.),vapor(drift*.028)) * 9. - 4.5;
        p.y += grit*1.65;
        float x = p.x-18.*t;
        float coast = 16.*vapor(vec2(.013*x,t*.52)) + 5.*sin(.025*x+t*.71);
        float k = x*.021+.61*vapor(vec2(.027*x,t*.33));
        float scallop = sqrt(max(0.,1.-pow(2.*abs(fract(k)-.5),2.)));
        float tuft = vapor(vec2(floor(k),t*.77));
        coast += (1.+19.*tuft*tuft)*scallop;
        coast += smoothstep(225.,430.,p.x-700.)*9.;
        float distanceToBank = coast-p.y;
        // The near column rises faster than the far rim when looking up.
        float rise = smoothstep(.0,.065,cameraPosition.z);
        vec2 q = p - vec2(673.+46.*sin(.65*t)+19.*sin(1.21*t),0.);
        q.x /= 1.+.11*rise;
        if(abs(q.x)<410. && q.y<365. && q.y> -55.) {
          q += (vec2(vapor(drift*.008),vapor(drift*.009+53.))-.5)*18.;
          for (int i=0; i<${count}; i++) {
            vec4 puff = billows[i];
            vec2 delta = q - puff.xy;
            if(i%6==1) delta.y=max(0.,delta.y);
            distanceToBank = max(distanceToBank,(puff.z-dot(delta,delta))*puff.w);
          }
        }
        return distanceToBank;
      }

      // Darker, dry brush flecks follow long arcs high in the dark sky.
      float highWind(vec2 p,float t) {
        float x=p.x-63.*t;
        float y=p.y-.124*(p.x-728.)+38.*sin(.0053*x+.28*t)+13.*cos(.010*x-.28*t);
        float band=y*.0075;
        band+=.73*(vapor(vec2(.0025*x,band*.74))-.5);
        float index=floor(band+.5);
        float local=band-index;
        float grain=vapor(vec2(.004*x,band*41.));
        float tip=vapor(vec2(.0055*x,band*17.+.06*grain));
        float speed=.0042*x-.11*index;
        float body=vapor(vec2(speed,index*1.6));
        float width=(body-.39)*.67;
        float rake=.34*tip+.20*grain-.265;
        float cut = width + rake - abs(local);
        float arc=smoothstep(-.009,.008,cut) * smoothstep(.26,.47,body);
        return arc*smoothstep(.05,.23,grain);
      }
      float skyInk(vec2 frame, float seconds, float value) {
        vec2 p=vec2(frame.x,173.-frame.y);
        // Drift progressively across the bank, without translating the
        // entire skyline or letting wind accumulate into a large offset.
        float u = .32*seconds - p.x*.007;
        float t = .2 + .52*u_cloudMotion*seconds;
        p += u_cloudMotion*vec2(8.1*sin(u+.38),6.5*cos(u));
        float s=cumulus(p,t);
        float aa=clamp(fwidth(s)*.53,.55,2.5);
        float sky=1.-smoothstep(-aa,aa,s);
        float brush=highWind(p+vec2(14.*u_cloudMotion*sin(.27*seconds-.029*p.y),0.),t);
        // Keep paper and ink in broad clean shapes. The pen only catches
        // the ragged edge and the darker streaks passing behind the cloud.
        float edge=1.-smoothstep(0.,4.+u_outline,abs(s));
        float layer=strength(.67+.14*brush);
        float hatch=inkMask(texh(vec2(frame.x-26.*t,frame.y),layer));
        float streak = .109*brush+.026*hatch*brush;
        float background = (.999+.047*layer*.1+streak)*(1.+.16*u_fade);
        float cloud = .13*(1.-value)+edge*hatch*.24;
        // Thin broken gust lines pass in front of the illuminated cloud.
        float x = p.x-122.*t;
        float sweep = p.y+.043*(p.x-704.)-52.+18.*sin(x*.009+.31*t)+9.*sin(x*.016);
        float gap = vapor(vec2(.008*x,2.3+.11*t));
        float pen = 1.-smoothstep(.19,1.17,abs(sweep));
        cloud=max(cloud,pen*.57*smoothstep(.59,.74,gap)*u_outline*.67);
        return mix(cloud,background,sky);
      }
    `,
    shade: `
      vec2 frame=vec2(-550.,-680.)+vec2(plateUV.x,1.-plateUV.y)*vec2(2556.,2210.);
      dark = skyInk(frame,cloudTime,L);
    `
  };
}
