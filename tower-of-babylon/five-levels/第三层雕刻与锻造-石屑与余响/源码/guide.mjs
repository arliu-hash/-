import {can,along,ringStart} from './route.mjs'
const {sin,cos,hypot,PI}=Math
const polar=(a,r=37)=>[r*sin(a),-r*cos(a)]
export const stops=[
 {name:'吊取石料',place:'石阶上的第一座吊机',at:polar(.918),range:3.5,look:[35.15,-25.85,5.4]},
 {name:'雕刻印模',place:'青篷下的石匠台',at:polar(.596),range:3.5,look:[19.3,-28.1,3.73]},
 {name:'锻打铜坯',place:'锻造厂中央石桥',at:[0,-14.7],range:4,look:[0,0,7.25]},
 {name:'淬冷铜印',place:'升降台旁的铁匠炉',at:[6.1,24.09],range:3.1,look:[6.28,27.2,3.76]},
 {name:'前往升降台',place:'通往空中花园',at:[0,27.48],range:1.15,look:[0,0,7.25]}
]
export const distance=([x,y],[u,v])=>hypot(x-u,y-v)
export const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t]
function clear(a,b){
 const n=Math.ceil(distance(a,b)/.04)
 for(let i=1;i<n;i++){
  const [x,y]=mix(a,b,i/n)
  if(!can(x,y))return false
  if(i>3&&i<n-3&&(!can(x+.03,y)||!can(x-.03,y)||!can(x,y+.03)||!can(x,y-.03)))return false
 }
 return true
}
// Walk the same surface as the player. Edges across open shafts are never allowed.
const vertices=[], edges=[]
function lane(points,loop=false){
 const start=vertices.length
 for(const pt of points){
  const i=vertices.length
  vertices.push(pt);edges.push([])
  for(let j=0;j<i;j++){
   if((j<i-1||i===start)&&distance(vertices[j],pt)>1.12)continue
   if(clear(vertices[j],pt)){edges[i].push(j);edges[j].push(i)}
  }
 }
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
lane(seq(Math.ceil(ringStart)+1,i=>along(Math.min(i,ringStart))))
for(const r of [8.55,24.94]){
 const n=r<10?64:160
 lane(seq(n,i=>polar(2*PI*i/n,r)))
}
for(let j=0;j<4;j++)lane(seq(18,i=>polar(j*PI/2,8.55+i*.96)))
lane([[0,25],[0,26],[0,27],[0,27.5]])
export function pathTo(from,end){
 const start=from.slice(0,2)
 if(distance(start,end)<5&&clear(start,end))return [start,end]
 const dist=vertices.map(p=>distance(start,p)<5&&clear(start,p)?distance(start,p):Infinity)
 const prev=vertices.map(()=>-1),seen=new Set()
 let best=Infinity,last=-1
 for(;;){
  let i=-1,d=best
  for(let k=0;k<dist.length;k++)if(dist[k]<d&&!seen.has(k)){d=dist[k];i=k}
  if(i<0)break
  seen.add(i)
  const p=vertices[i],finish=distance(p,end)
  if(d+finish<best&&finish<3&&clear(p,end)){last=i;best=d+finish}
  for(const j of edges[i]){
   let cost=d+distance(p,vertices[j])
   if(cost<dist[j]){prev[j]=i;dist[j]=cost}
  }
 }
 if(last===-1)return null
 const pts=[end]
 for(let i=last;i>=0;i=prev[i])pts.unshift(vertices[i])
 pts.unshift(start)
 return pts.filter((p,i)=>i===0||distance(p,pts[i-1])>.0001)
}
