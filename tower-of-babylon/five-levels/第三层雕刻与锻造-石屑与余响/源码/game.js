import {stops,distance,pathTo,mix} from './guide.mjs'
import {floor} from './route.mjs'
import {createSeal} from './seal.js'
import {uniforms as U} from './motion.js'
import {Vector3} from 'three'
const $=id=>document.getElementById(id)
const write=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const {min,max,sin,cos,PI,atan2,hypot}=Math
const sat=x=>min(1,max(0,x))
export function workshop({renderer,cam,S,read,place,stand,restore,impact,redraw}){
 const seal=createSeal(renderer),key='babel03.bronze.v1'
 let step=0,g=null,route=null,stored=true,notice=0,confirm=0,epress=false
 try{const n=Number(localStorage.getItem(key));if(Number.isInteger(n)&&n>=0&&n<=4)step=n}catch{stored=false}
 function save(n){
  step=n
  try{localStorage.setItem(key,String(step))}catch{stored=false}
 }
 function say(s,t=3){
  write('notice',s);notice=t;$('notice').hidden=false
 }
 function stopRoute(){
  if(route){route=null;redraw()}
 }
 function close(){
  if(!g)return
  const old=g.before
  if(g.id===2)impact(null)
  g=null;epress=false
  $('work').hidden=$('cut').hidden=true
  document.body.classList.remove('craft')
  restore(old);hud()
 }
 function near(){
  const {pos,free,auto,action}=read()
  if(free||auto||action||route||g||step===4)return false
  if(step===2)return hypot(pos[0],pos[1])<22&&hypot(pos[0],pos[1])>8
  return distance(pos,stops[step].at)<=stops[step].range
 }
 function begin(id){
  stand();notice=0;$('notice').hidden=true
  g={id,before:read(),low:id===0?.61:.35,high:id===0?.86:.65,hits:0,held:false,work:0,time:0,fx:1,turn:0,miss:0,blow:-1,ready:0,spin:false}
  if(id===0)place([33.8,-19.7,7.48],stops[id].look,innerWidth<innerHeight?81:60)
  if(id===1)place(g.before.pos,stops[id].look,64)
  if(id===2){place(g.before.pos,stops[id].look,innerWidth<innerHeight?82:67);impact(-1)}
  if(id===3)place(g.before.pos,stops[id].look,67)
  $('work').hidden=false
  document.body.classList.remove('hide')
  document.body.classList.add('craft')
  showTask();redraw()
 }
 function advance(){
  const n=g.id+1
  save(n);S.string()
  if(n===4){g.id=4;g.ready=0;g.turn=0;g.held=false;g.time=0;showTask();return}
  close()
  say(['','石料已就位　·　去找石匠凿模','翼牛印模已成　·　穿过拱门去锻造厂','铜坯已压印　·　去炉边淬冷'][n]+(stored?'':'（本次有效）'),4)
 }
 function showTask(){
  const {id,hits,work,miss,blow,ready,held}=g
  const winch=id===0,carve=id===1,forge=id===2,cool=id===3
  write('sequence',id===4?'巴别塔　/　第三层纪念印':'翼牛铜印　/　0'+(id+1)+'　共四道工序')
  write('task',id===4?'翼牛铜印':stops[id].name)
  const hints=[
   miss?'错过了高度，等石料回落再试':'按住提升，白线进入金色区时松开',
   '依次凿出牛首、双翼和身躯　'+hits+' / 3',
   miss?'力度不对，等白线回到金色区':blow>=0?(blow<.73?'锤头下落':blow<.99?'击中铜坯':'锤头回升')+'　'+hits+' / 3':'白线进入金色区时落锤　'+hits+' / 3',
   work>.36?'保持浸水，等铜印冷却':'按住将热铜印浸入水中',
   (stored?'已收藏':'本次已制成')+'　·　左右拖动查看铜印'
  ]
  write('tip',ready?'工序完成':hints[id])
  write('operate',ready?'完成':winch?held?'松开停靠':'按住提升':carve?['凿牛首','凿双翼','凿身躯'][hits]||'完成':forge?blow>=0?'锻打中':'落锤':cool?'按住淬冷':'收起铜印')
  $('gauge').hidden=!(forge||winch||cool)
  $('cut').hidden=!carve||hits>=3
  $('range').hidden=cool
  $('fill').hidden=forge
  $('range').style.left=g.low*100+'%';$('range').style.width=(g.high-g.low)*100+'%'
  $('needle').style.left=work*100+'%';$('fill').style.width=work*100+'%'
 }
 function press(){
  if(!g||g.ready||g.held)return
  if(g.id===4){close();return}
  if(g.id===1){
   if(g.fx<.25)return
   S.chisel(1);g.fx=0;g.hits++
   if(g.hits===3)g.ready=1.05
  }else if(g.id===2){
   if(g.blow>=0)return
   if(g.work>=g.low&&g.work<=g.high){g.blow=0;g.miss=0;impact(0)}
   else{g.miss=.8;S.wood()}
  }else{
   g.held=true;g.miss=0;S.rope()
  }
  showTask();redraw()
 }
 function release(){
  if(!g?.held)return
  g.held=false
  if(g.id===0){
   if(g.work>=g.low&&g.work<=g.high){g.ready=.83;S.wood()}
   else{g.miss=1.5;S.rope()}
  }
 }
 function update(dt){
  if(!g)return
  const h=g
  h.time+=dt;h.fx+=dt;h.miss=max(0,h.miss-dt)
  if(h.ready>0){
   h.ready=max(0,h.ready-dt)
   if(h.ready===0){advance();return}
  }else if(h.id===0){
   const old=h.work
   h.work=sat(old+dt*(h.held?.39:-.62))
   if(h.held&&Math.floor(h.work*12)>Math.floor(old*12))S.wood()
  }else if(h.id===2){
   if(h.blow<0){
    h.low=[.35,.54,.24][h.hits];h.high=h.low+.30
    const v=(h.time*(.52+.055*h.hits))%2
    h.work=v>1?2-v:v
   }else{
    const t=h.blow
    h.blow+=dt
    if(t<.73&&h.blow>=.73)h.hits++
    impact(h.blow)
    if(h.blow>1.87){
     h.blow=-1;h.time=0;h.work=0;impact(-1)
     if(h.hits>=3)h.ready=.51
    }
   }
  }else if(h.id===3){
   const old=h.work;h.work=sat(old+dt*(h.held?.37:-.21))
   if(old<.36&&h.work>=.36)S.water()
   if(old<.72&&h.work>=.72)S.water()
   if(h.work>=1)h.ready=.5
  }else if(h.id===4&&!h.spin)h.turn=.31*sin(h.time*1.42)
  if(h.id===0)U.carry.value=h.work
  showTask();redraw()
 }
 function guide(){
  if(route){stopRoute();return}
  if(g||read().action)return
  if(near()){begin(step);return}
  stand()
  const dest=stops[step],path=pathTo(read().pos,dest.at)
  if(!path){say('请回到主路再带路');return}
  route={path,i:1,remaining:0}
  for(let i=1;i<path.length;i++)route.remaining+=distance(path[i-1],path[i])
  notice=0;$('notice').hidden=true
  document.body.classList.remove('hide')
  redraw()
 }
 function navigate(dt){
  if(!route)return
  const {path}=route,goal=stops[step]
  let here=read().pos,d=dt*5.25
  while(route.i<path.length){
   const to=path[route.i],len=distance(here,to)
   route.remaining-=min(d,len)
   if(len>d){here=mix(here,to,d/len);break}
   here=to;route.i++;d-=len
  }
  const [x,y]=here,p=[x,y,floor(x,y)+1.66]
  const next=path[min(path.length-1,route.i+3)]
  const look=route.remaining<2.2?goal.look:[...next,floor(...next)+1.79]
  place(p,look,74,1-Math.exp(-dt*6))
  if(route.i>=path.length){
   stopRoute();place(p,goal.look,74)
   say(step===4?'升降台已到达':'已到达　·　按 E 或点击下方开始',2.2)
  }
 }
 function hud(){
  const {auto,action,pos}=read()
  document.body.classList.toggle('touring',auto||!!action)
  const dest=stops[step],local=near()
  write('count',step===4?'翼牛铜印　已完成':'翼牛铜印　'+step+' / 4')
  write('job',step===4?'查看铜印':dest.name)
  write('hint',route?'停止带路':local?'开始'+dest.name:step===4?'带路去升降台':'带路去'+dest.place)
  write('meters',step===4||local?'':Math.ceil(route?.remaining??distance(pos,dest.at))+' m')
  $('again').hidden=step!==4;write('again',confirm>0?'确认重做':'重做')
  const way=$('way')
  way.hidden=true
  if(auto||action||g||route||local)return
  let [x,y]=dest.at
  if(distance(pos,dest.at)>29)return
  let v=new Vector3(x,floor(x,y)+2.38,-y).project(cam)
  if(Math.abs(v.x)<.9&&Math.abs(v.y)<.62&&Math.abs(v.z)<1){
   way.hidden=false;way.style.left=(1+v.x)*50+'%';way.style.top=(1-v.y)*50+'%'
  }
 }
 $('order').onclick=()=>{if(step===4){stopRoute();begin(4)}else guide()}
 $('way').onclick=$('guide').onclick=guide
 $('again').onclick=()=>{
  if(confirm<=0){confirm=4;redraw();return}
  stopRoute();save(0);confirm=0;redraw();say('已重新开始　·　前往吊机')
 }
 $('leave').onclick=close
 for(const id of ['perform','cut']){
  const b=$(id)
  b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);press()}
  b.onpointerup=release;b.onpointercancel=b.onlostpointercapture=()=>{if(g)g.held=false}
  b.onclick=e=>{if(!e.detail)press()}
 }
 addEventListener('blur',()=>{if(g)g.held=false;epress=false})
 return {
  get job(){return g?.id??-1},
  get sealed(){return step===4},
  get parked(){return g?.id===0&&g.ready>0},
  get active(){return !!g},get walking(){return !!route},
  get verb(){return near()?stops[step].name:''},
  take(){if(g){press();return true}if(near()){begin(step);return true}return false},
  key(e){
   if(e.code==='KeyG'&&!g){guide();return true}
   if(e.code==='Escape'&&route){stopRoute();return true}
   if(!g)return false
   if(e.code==='Escape'){close();return true}
   if(e.code==='KeyE'&&!epress){epress=true;press()}
   if(e.code==='Space')e.preventDefault()
   if(g?.id===4&&['ArrowLeft','ArrowRight'].includes(e.code)){
    g.spin=true;g.turn+=(e.code==='ArrowRight'?1:-1)*.3
   }
   return true
  },
  turn(dx){if(g?.id===4){g.spin=true;g.turn+=dx*.011}},
  keyup(e){if(e.code==='KeyE'){epress=false;release()}},
  stopRoute,close,
  tick(dt){
   if(notice>0&&(notice-=dt)<=0)$('notice').hidden=true
   if(confirm>0&&(confirm-=dt)<=0)redraw()
   navigate(dt);update(dt)
  },
  draw(){hud();if(g&&[1,3,4].includes(g.id))seal(g)}
 }
}
