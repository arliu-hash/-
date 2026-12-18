// Short, locally synthesised cues. No audio context until the listener opts in.
export function sound(){
 let ctx,enabled=false
 function note(from,to,length,gain=.06,kind='sine'){
  if(!enabled||document.hidden)return
  const t=ctx.currentTime,osc=ctx.createOscillator(),amp=ctx.createGain()
  osc.type=kind;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+length)
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+.012);amp.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(amp).connect(ctx.destination);osc.start(t);osc.stop(t+length)
 }
 function rustle(frequency,length,level){
  if(!enabled||document.hidden)return
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
  src.buffer=ctx.createBuffer(1,Math.ceil(length*ctx.sampleRate),ctx.sampleRate)
  const data=src.buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=(2*Math.random()-1)*Math.sin(Math.PI*i/data.length)
  filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.74
  amp.gain.value=level;src.connect(filter).connect(amp).connect(ctx.destination);src.start()
 }
 return {
  toggle(){ctx??=new AudioContext();enabled=!enabled;enabled?ctx.resume():ctx.suspend();if(enabled)note(450,680,.3);return enabled},
  impact(v){note(118,34,1.43,.17*v,"triangle");note(831,636,.53,.024*v);note(176,81,.35,.094*v)},
  chisel(v){note(656,301,.24,.053*v,"triangle");note(241,112,.32,.064*v)},
  clink(v){note(1167,1128,.31,.047*v);note(2382,2274,.18,.018*v);note(435,352,.093,.031*v)},
  fibre(){rustle(1200,.28,.06);note(220,108,.31,.022,"triangle");note(176,77,.27,.058)},
  drip(){note(666,1455,.093,.04);note(989,711,.48,.023)},
  breeze(){rustle(385,1.15,.088);rustle(625,.75,.035)},
  wood(){note(173,67,.22,.085,'triangle');note(516,258,.089,.027)},
  rope(){note(125,85,.44,.046,'triangle');note(362,282,.25,.014)},
  string(){note(326,330,.72,.052);note(491,494,.9,.035)},
  water(){note(355,850,.22,.052);note(474,1100,.31,.032)}
 }
}
