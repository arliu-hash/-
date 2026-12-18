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
 return {
  toggle(){ctx??=new AudioContext();enabled=!enabled;enabled?ctx.resume():ctx.suspend();if(enabled)note(450,680,.3);return enabled},
  wood(){note(173,67,.22,.085,'triangle');note(516,258,.089,.027)},
  rope(){note(125,85,.44,.046,'triangle');note(362,282,.25,.014)},
  string(){note(326,330,.72,.052);note(491,494,.9,.035)},
  water(){note(355,850,.22,.052);note(474,1100,.31,.032)}
 }
}
