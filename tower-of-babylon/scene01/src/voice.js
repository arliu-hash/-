import * as THREE from 'three';

const Context=window.AudioContext||window.webkitAudioContext;
export const soundContext=Context?new Context():null;
const skyBuffer=soundContext && fetch('./02A.mp3').then(r=>r.arrayBuffer())
 .then(data=>soundContext.decodeAudioData(data)).catch(()=>null);
const font=new FontFace('Fell','url(./assets/fell.ttf)').load().then(f=>document.fonts.add(f));
export function narration(box,second=false,sky=false,T=THREE,portrait=false){
 const panel=sky||portrait;
 const audio=new Audio(portrait?'./01C.mp3':sky?'./02A.mp3':second?'./01B.mp3':'./01A.mp3');
 audio.preload='auto';
 const first=!second;
 if(first)audio.load();
 document.body.append(audio);
 if(sky){audio.onplaying=()=>spoken=true;audio.onended=audio.onpause=()=>spoken=false;}
 // Decode ahead of the cue. Resume the audio context inside the first trusted gesture.
 const context=soundContext;
 let voiceGain,fadeTimer;
 let buffer,source,origin=0,offset=0,active=false,paused=false,blocked=false,pending=false;
 if(sky&&skyBuffer)skyBuffer.then(decoded=>buffer=decoded);
 else if(context)fetch(audio.src).then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data))
   .then(decoded=>buffer=decoded).catch(()=>{}); // Media element remains available.
 function markBlocked(value){
   blocked=value;
   document.body.classList.toggle('voice-blocked',value);
 }
 function play(){
   if(!active||paused||pending||source||!audio.paused||audio.ended)return;
   markBlocked(false);
   if(!first&&buffer&&context.state==='running'&&audio.currentTime===0){
     if(offset>=buffer.duration)return;
     source=context.createBufferSource();
     source.buffer=buffer;
     voiceGain=context.createGain();
     source.connect(voiceGain);
     voiceGain.connect(context.destination);
     origin=context.currentTime-offset;
     source.start(0,offset);
     if(sky){spoken=true;const cue=source;cue.onended=()=>{if(source===cue)spoken=false;};}
     return;
   }
   pending=true;
   audio.play().catch(e=>{
     if(active&&!paused&&e.name!=='AbortError')markBlocked(true);
   }).finally(()=>pending=false);
 }
 function unlock(){
   if(context&&context.state!=='running')context.resume().then(()=>{if(blocked)play()}).catch(()=>{});
   if(blocked)play();
 }
 if(first){
   // Media playback can be permitted even when Web Audio is suspended.
   // Re-check the cue after tab activation or an audio policy change.
   document.addEventListener('visibilitychange',()=>{
     if(!document.hidden&&active&&blocked)play();
   });
   audio.addEventListener('canplay',()=>{if(active&&blocked)play()});
   window.addEventListener("wheel",unlock,{once:true,passive:true});
   context?.addEventListener("statechange",()=>{if(context.state==="running"&&blocked)play()});
 }
 for(const event of ['pointerdown','touchend','keydown','click'])window.addEventListener(event,unlock,{passive:true});
 // Retire each buffer independently so a fast return cannot stop the next cue.
 const fadeSeconds=.38;
 function stopVoice(reset){
   if(sky)spoken=false;
   if(source){
     const old=source, gain=voiceGain, now=context.currentTime;
     offset=Math.min(buffer.duration,now-origin);
     source=null;
     old.onended=()=>{old.disconnect();gain.disconnect()};
     const duration=reset&&!paused?fadeSeconds:0;
     if(duration){
       gain.gain.setValueAtTime(gain.gain.value,now);
       gain.gain.linearRampToValueAtTime(0,now+duration);
     }
     old.stop(now+duration);
   }
   if(reset){
     audio.autoplay=false;active=false;offset=0;markBlocked(false);
   }
   clearInterval(fadeTimer);
   if(!reset||paused||audio.paused||!audio.currentTime){
     audio.pause();
     if(reset&&audio.currentTime)audio.currentTime=0;
     return;
   }
   const start=performance.now(), level=audio.volume;
   fadeTimer=setInterval(()=>{
     const t=Math.min(1,(performance.now()-start)/(fadeSeconds*1000));
     audio.volume=level*(1-t);
     if(t>=1){
       clearInterval(fadeTimer);fadeTimer=null;
       audio.pause();audio.currentTime=0;audio.volume=1;
     }
   },16);
 }

 const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=second?480:240;
 const ctx=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);
 function print(){
   ctx.clearRect(0,0,1536,sheet.height);
   ctx.font='148px Fell, Georgia, serif';ctx.textAlign='center';
   if(second){
     ctx.font='134px Fell, Georgia, serif';
     ctx.fillText(portrait?'This was how he had always':sky?'Now he had been summoned':'With every inch he cut,',768,178,1490);
     ctx.fillText(portrait?'come to know the world.':sky?'to cut through the sky.':'the darkness receded.',768,384,1490);
   }else ctx.fillText('Hillalum knew stone.',768,164);
   map.needsUpdate=true;
 }
 print();
 font.then(print).catch(()=>{});
 const clock={value:0},wear={value:0};
 box.material.uniforms.captionWear=wear;
 box.material.uniforms.captionTime=clock;
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{letters:{value:map},clock,wear,seconds:{value:0}},
   vertexShader:`varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform sampler2D letters;uniform float clock,wear,seconds;
     float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
     float noise2(vec2 p){
       vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
     }
     void main(){
       vec2 p=st*vec2(1536.,240.);
       float tooth=.5*noise2(p*.025)+.32*noise2(p*.076)+.18*noise2(p*.29);
       float threshold=.98*st.x+.55*tooth-.12;
       float lineClock=${panel?'(st.y>.5 ? seconds*.88 : (seconds-1.65)*.99)':second?'(st.y>.5 ? seconds*.86 : (seconds-2.05)*.95)':'clock'};
       float coverage=smoothstep(threshold-.065,threshold+.065,lineClock);
       // Break away islands of ink in glyph space, so tilting never shifts the pattern.
       float resistance=.57*tooth+.27*noise2(p*.009)+.16*(1.-st.x);
       coverage*=smoothstep(wear-.035,wear+.035,resistance);
       gl_FragColor=vec4(.024,.016,.009,texture2D(letters,st).a*coverage);
       #include <colorspace_fragment>
     }`
 });
 const caption=new T.Mesh(new T.PlaneGeometry(1,1),material);
 if(panel){caption.renderOrder=5;material.depthTest=false;caption.visible=false;}caption.position.z=1;box.add(caption);
 let silentStart=0,furthest=0,printTime=0;
 return (progress,stop,width)=>{
   paused=stop;
   const span=width*.44*(second?148/134:1)*(panel?.7:1);
   caption.scale.set(span,span*sheet.height/sheet.width,1);
   if(progress<.49){
     if(active)stopVoice(true);
     printTime=0;furthest=0;wear.value=0;clock.value=0;caption.visible=false;return;
   }
   if(!active&&(!second||progress>.94)){
     if(fadeTimer){
       clearInterval(fadeTimer);fadeTimer=null;
       audio.pause();audio.currentTime=0;audio.volume=1;
     }
     if(first)audio.autoplay=!stop;
     active=true;silentStart=performance.now();
   }
   if(!active)return;
   // Start wearing away from the furthest point reached on this visit.
   // Keeping the same anchor also restores exactly the same marks on reversal.
   furthest=Math.max(furthest,progress);
   const retreat=T.MathUtils.clamp((furthest-progress)/Math.max(.06,furthest-.55),0,1);
   wear.value=retreat===0?0:.1+.9*retreat;
   if(stop){audio.autoplay=false;silentStart=performance.now();if(source||!audio.paused)stopVoice(false);return}
   if(!blocked)play();
   const time=source?context.currentTime-origin:audio.currentTime;
   if(second){
     // The print has a visual timeline, independent of audio permission and strikes.
     const now=performance.now();
     if(!stop) printTime+=(now-silentStart)/1000;
     silentStart=now;
     clock.value=printTime;
   }else {
     // Keep the lettering moving even if autoplay is pending or denied.
     const now=performance.now();
     printTime=Math.max(time,printTime+(now-silentStart)/1000);
     silentStart=now;clock.value=printTime;
   }
   material.uniforms.seconds.value=clock.value;
   if(second)clock.value*=panel?.49:.43;
   caption.visible=clock.value>0;
 };
}

// The final two seconds are silent. Blend the last moving beats into the opening.
let hoofLoop,hoofGain,hoofSource,stopTimer,level=-1,spoken=false;
if(soundContext){
  hoofGain=soundContext.createGain();
  hoofGain.gain.value=0;
  hoofGain.connect(soundContext.destination);
  fetch('./hooves.mp3').then(r=>r.arrayBuffer()).then(bytes=>soundContext.decodeAudioData(bytes)).then(raw=>{
    const rate=raw.sampleRate, blend=Math.round(rate*.85), end=Math.round(rate*23.72);
    const loop=soundContext.createBuffer(raw.numberOfChannels,end-blend,rate);
    for(let c=0;c<raw.numberOfChannels;c++){
      const input=raw.getChannelData(c),out=loop.getChannelData(c);
      out.set(input.subarray(blend,end));
      for(let i=0;i<blend;i++){
        const a=i/blend*Math.PI*.5,j=out.length-blend+i;
        out[j]=out[j]*Math.cos(a)+input[i]*Math.sin(a);
      }
    }
    hoofLoop=loop;
  }).catch(console.warn);
}
export function caravanSound(travel,paused){
  if(!hoofLoop||soundContext.state!=='running')return;
  const volume=paused||document.hidden?0:THREE.MathUtils.smoothstep(travel,.32,.88)*.75*(spoken?.58:1.4);
  if(level===volume)return;
  level=volume;
  clearTimeout(stopTimer);
  if(volume>0&&!hoofSource){
    hoofSource=soundContext.createBufferSource();
    hoofSource.buffer=hoofLoop;
    hoofSource.loop=true;
    hoofSource.connect(hoofGain);
    hoofSource.start();
  }
  const gain=hoofGain.gain,now=soundContext.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(volume,now,paused?.045:volume>gain.value?.38:.19);
  if(!volume&&hoofSource)stopTimer=setTimeout(()=>{
    hoofSource.stop();hoofSource.disconnect();hoofSource=null;
    gain.setValueAtTime(0,soundContext.currentTime);
  },paused?280:1250);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)caravanSound(0,true)});
