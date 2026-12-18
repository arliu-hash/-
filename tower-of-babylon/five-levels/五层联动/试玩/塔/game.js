'use strict'
const $=id=>document.getElementById(id)
const names=['','运砖长阶','悬空聚落','雕刻与锻造','空中花园','借日之室']
const nums=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ']
const verses=['','一块砖，在两只手之间。','牵动一根线，云上的人会回应。','让石头记住你的手。','这里的花，沿着你的手势生长。','太阳落进掌心，塔里便有了夜晚。']
const controls=['','W / S 沿阶行走，拖动环视，V 切换第一人称。','走到池边，拖动陶罐向下汲水，再向左上方倾倒。也可长按 E。','G 前往工位，E 开始。工序可选，随时可沿绿藤前往花园。F 近看工坊。','左键按住向上拖，松手开花。右键环视，空格回池边。','移动鼠标照亮灯芯，按住左键握暗。四灯亮起后按 E 归还太阳。']
const key='babel.sun.journey.1'
const fresh=()=>({floor:1,high:1,water:false,forge:0,blooms:0,lamps:[0,0,0,0],returned:false,ended:false})
let slot=null,storage=true
try{slot=JSON.parse(localStorage.getItem(key));if(slot&&!names[slot.floor])slot=null}catch{storage=false}
let s=fresh(),free=false,home=true,loading=false,muted=false,frame,n=0,from=0,api,menu=false,ctx,timer,hold=false,hidden=false
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
function save(data){
 Object.assign(s,data)
 if(free||home||loading)return
 slot=structuredClone(s)
 try{localStorage.setItem(key,JSON.stringify(slot))}catch{storage=false}
}
function tone(freq,len=1.45,v=.055,delay=0,ratio=1){
 if(!ctx||muted)return
 const t=ctx.currentTime+delay,g=ctx.createGain(),o=ctx.createOscillator()
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*ratio,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.034);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len+.01)
}
function chord(i){[1,1.5,2,2.25].forEach((r,k)=>tone([0,146.83,196,164.81,220,293.66][i]*r,2.6,.037,k*.145))}
function echo(i){
 const caption=['长阶　·　巨人递砖','庭院　·　牵线与新芽',s.forge===4?'石桥　·　你的翼牛铜印':'石桥　·　落锤的余响',s.stamp?'花园　·　翼纹生花':'花园　·　水面生花'][i]
 if(n===5){$('echo').textContent=caption;$('echo').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('echo').hidden=true,2450)}
 if(i===0)tone(230,.49,.12,0,.27)
 else if(i===1){tone(392);tone(455,.4,.06,.23,2)}
 else if(i===2)[0,.26,.52].forEach((d,k)=>tone(295,.44,.07-k*.018,d,.6))
 else chord(4)
}
function wake(){try{ctx??=new AudioContext();ctx.resume()}catch{}}
function focus(){frame?.contentWindow.focus()}
function syncSound(){
 if(!api?.ready)return
 const audio=frame.contentDocument.getElementById(n===4?'sound':'audio')
 if(audio&&api.sound===muted){audio.click();api.sound=!muted}
 $('audio').textContent=muted?'声音 · 关':'声音 · 开'
}
function mode(){
 $('hud').hidden=!!(home||loading||menu||hidden||!$('ending').hidden)
 $('intro').hidden=!home||menu
 $('menu').hidden=!menu
 if(frame)frame.style.pointerEvents=(home||menu||loading||!$('ending').hidden)?'none':'auto'
 if(!menu&&!home&&!loading)focus();else if(menu)$('close').focus()
}
function fail(msg){
 $('reason').textContent=String(msg).slice(0,170)
 $('failure').hidden=false
}
async function travel(i,origin=n){
 if(loading||!names[i])return
 loading=true;hidden=false;menu=false;hold=false
 const start=performance.now()
 from=origin;n=i
 $('echo').hidden=true
 $('num').textContent='B A B E L　 /　'+nums[n]
 $('next').textContent=names[n];$('poem').textContent=verses[n]
 $('lift').classList.toggle('down',from>i)
 if(!home){
  $('lift').style.pointerEvents='auto';$('lift').hidden=false
  tone(118,.82,.1,0,.42)
  for(const d of [.22,.52,.83,1.12])tone(158,.23,.04,d,.51)
 }
 mode()
 if(frame){await wait(520);const oldAudio=api.audio;frame.remove();frame=null;if(oldAudio&&oldAudio.state!=='closed')oldAudio.close()}
 api={s,from,free,save,echo,go:travel,end:ending,sound:n===4,ready:false,
  get frozen(){return menu||(!$('ending').hidden)||loading&&this.ready},
  bind(read,guide,act,extra){Object.assign(this,{read,guide,act,extra});requestAnimationFrame(()=>requestAnimationFrame(()=>arrived(this,start)))}
 }
 const script=document.createElement('script')
 script.src='塔/'+i+'.js';script.onerror=()=>fail('找不到楼层资源，请完整解压试玩目录。')
 script.onload=()=>script.remove();document.head.append(script)
 setTimeout(()=>{if(loading&&n===i&&api&&!api.ready)fail('场景未能启动，请检查浏览器的 WebGL 2 支持。')},60000)
}
function unpack(html){
 frame=document.createElement('iframe')
 frame.setAttribute('allow','autoplay; fullscreen; xr-spatial-tracking')
 const css=[
 '',
 '#hud',
 'header,.corner,footer,#action,#restore,.watering #trainer',
 'header,.corner,body:not(.closeup) footer,#action,#restore,#quest,#way',
 'header,footer,#hint,#help,.ink-dock',
 '#hud:not(.unused)'
 ][n]
 const boot='<script>window.B=parent.apiForLevel();parent.attach(window);<\/script>'
 const style='<style>'+css+'{display:none!important}#notice{bottom:180px!important}body:not(.immersive) canvas{outline:none}body.craft #work{display:grid}'+(n===3?'body.closeup footer{bottom:100px}':'')+'</style>'
 frame.srcdoc=html.replace(/<!doctype html>/i,'<!doctype html>'+boot).replace(/<\/style>(?![\s\S]*<\/style>)/i,'</style>'+style)
 $('stage').append(frame)
}
window.apiForLevel=()=>api
function attach(w){
 const local=api
 w.AudioContext=class extends AudioContext{constructor(){super();local.audio=this}}
 const raf=w.requestAnimationFrame.bind(w)
 w.requestAnimationFrame=cb=>raf(function step(t){if(local.frozen)raf(step);else cb(t)})
 w.addEventListener('error',e=>{if(loading&&e.message)fail(e.message)})
 w.addEventListener('contextmenu',e=>e.preventDefault())
 w.addEventListener('keydown',keyboard,true)
 w.addEventListener('keyup',up,true)
 w.addEventListener('blur',release)
 w.addEventListener('pointerdown',()=>{wake();syncSound()},{once:true})
}
async function arrived(a,start){
 if(a!==api)return
 if(!home)await wait(Math.max(60,1750-(performance.now()-start)))
 loading=false;a.ready=true
 $('roman').textContent=(free?'漫 游':'B A B E L')+'　 /　'+nums[n]
 $('place').textContent=names[n]
 if(!home){save({floor:n,from,high:Math.max(n,s.high)});syncSound();chord(n)}
 $('start').textContent=slot?'继续登塔':'开始登塔';$('start').disabled=false
 $('restart').hidden=!slot
 if(home)$('lift').hidden=true
 else{
  const veil=$('lift')
  veil.style.pointerEvents='none'
  const fade=veil.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-out'})
  fade.onfinish=()=>{if(!loading)veil.hidden=true}
 }
 render();mode()
}
function render(){
 if(!api?.ready||home||menu||loading||!$('ending').hidden)return
 const data=api.read();api.ui=data
 $('hud').classList.toggle('busy',!!data.busy)
 for(const k of ['guide','act','extra','task']){
  const el=$(k),str=data[k]||''
  if(el.dataset.str!==str){el.dataset.str=str;el.textContent=str?(k==='guide'?'G　':k==='act'?'E　':'')+str:'';el.hidden=!str}
  if(k==='act')el.classList.toggle('gold',!/(下行|降往|返回花园)/.test(str))
  if(k==='guide')el.classList.toggle('gold',!data.act||/(下行|降往|返回花园)/.test(data.act))
 }
}
setInterval(render,90)
function launch(restart){
 if(loading)return
 wake();home=false;free=false;menu=false
 s=slot&&!restart?structuredClone(slot):fresh()
 if(n===1&&s.floor===1&&!from&&!s.from){api.s=s;save({});syncSound();chord(1);render();mode()}
 else travel(s.floor,s.floor===5?0:s.from||0)
}
function tower(browse=false){
 if(loading)return
 if(browse){free=true;s=fresh()}
 menu=true;mode();release()
 frame?.contentWindow.dispatchEvent(new frame.contentWindow.Event('blur'))
 $('mode').textContent=free?'自由漫游':s.ended?'借日 · 归途':'登塔手记'
 const levels=$('levels');levels.replaceChildren()
 const lines=['','沿长阶登上木台',s.water?'树根已开花':'给树根浇水',s.forge===4?'已收藏翼牛铜印':'翼牛铜印　'+s.forge+' / 4','花开　'+s.blooms+' / 3',s.returned?'已归还太阳':'油灯　'+s.lamps.filter(Boolean).length+' / 4']
 for(let j=5;j>0;j--){
  const b=document.createElement('button')
  b.innerHTML='<i>'+nums[j]+'</i><b>'+names[j]+'</b><span>'+(!free&&j>s.high?'尚未到达':lines[j])+'</span>'
  b.classList.toggle('here',n===j&&!home);b.disabled=!free&&j>s.high
  b.onclick=()=>{wake();if(!home&&n===j)return closeMenu();home=false;travel(j,0)}
  levels.append(b)
 }
 $('help').textContent=home?'任选一层开始。本次漫游不会覆盖登塔进度。':controls[n]+'　H 隐藏界面，Esc 打开塔图。'+(free?' 漫游进度仅本次有效。':storage?' 进度已自动保存。':' 浏览器限制存档，仅本次有效。')
 $('resume').hidden=home;$('home').hidden=home
}
function closeMenu(){menu=false;if(home){free=false;s=api.s}mode()}
function ending(){
 if(loading||home)return
 save({ended:true});chord(5)
 $('epilogue').textContent='你松开手，四盏灯还亮着。'+(s.forge===4?' 铜印上的羽翼也留住了一点光。':'')
 $('ending').hidden=false;mode()
}
function fire(k){
 if(loading||!api?.ready||menu||home)return
 render();if(!api.ui[k])return
 focus();api[k]();render()
}
function release(){if(api)api.pour=false;hold=false}
function up(e){if(e.code==='KeyE')release()}
function keyboard(e){
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const block=()=>{e.preventDefault();e.stopImmediatePropagation()}
 if(menu){if(e.code==='Escape'){block();closeMenu()}else if(e.view!==window)block();return}
 if(home||loading||!$('ending').hidden){if(e.view!==window)block();return}
 const k=e.code,doc=frame.contentDocument
 if(api.ui?.busy||doc.body.matches('.craft,.immersive:not(.watering),.closeup'))return
 if(k==='Escape'&&doc.body.matches('.watering')){block();fire('extra');return}
 if(k==='Escape'){block();if(hidden){hidden=false;mode()}else tower();return}
 if(k==='KeyH'){block();hidden=!hidden;mode();return}
 if(k==='KeyE'||k==='KeyG'){block();if(!e.repeat)fire(k==='KeyE'?'act':'guide');return}
 if(!free&&(k==='KeyR'||k==='Space'&&n!==4||k.startsWith('Digit')))block()
}
addEventListener('keydown',keyboard);addEventListener('keyup',up)
$('guide').onclick=()=>fire('guide');$('extra').onclick=()=>fire('extra')
$('act').onpointerdown=e=>{if(api.ui.hold){e.currentTarget.setPointerCapture(e.pointerId);fire('act');hold=true}}
$('act').onpointerup=()=>{if(hold){release();$('act').skip=true}}
$('act').onpointercancel=release
$('act').onclick=()=>{if(!$('act').skip)fire('act');$('act').skip=false}
$('map').onclick=()=>tower();$('free').onclick=()=>tower(true)
$('close').onclick=$('resume').onclick=closeMenu
$('home').onclick=()=>location.reload()
$('start').onclick=()=>launch(false)
$('restart').onclick=()=>{if(confirm('从第一层重新开始？当前登塔进度会被替换。'))launch(true)}
$('look').onclick=()=>{$('ending').hidden=true;travel(5,0)}
$('revisit').onclick=()=>{$('ending').hidden=true;tower()}
$('audio').onclick=()=>{wake();muted=!muted;syncSound();focus()}
travel(1,0)
