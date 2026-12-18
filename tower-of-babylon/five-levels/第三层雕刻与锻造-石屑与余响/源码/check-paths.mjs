import {stops,pathTo,mix,distance} from './guide.mjs'
import {can,along,total} from './route.mjs'
import assert from 'node:assert/strict'
const points=[[37,-2],[0,27.45],[8.1,23.05],[1,-39.35],[34.15,-14.25]]
for(let d=0;d<total;d+=1.25)points.push(along(d))
for(let x=-40;x<=40;x+=.83)for(let y=-41;y<=30;y+=.83)if(can(x,y))points.push([x,y])
let paths=0,samples=0
for(let p of points)for(let {at} of stops){
 const path=pathTo(p,at)
 assert(path&&distance(path.at(-1),at)<.001,'unreachable '+[p,at])
 paths++
 for(let j=1;j<path.length;j++){
  let a=path[j-1],b=path[j],n=Math.ceil(distance(a,b)/.045)
  for(let i=1;i<=n;i++){
   const q=mix(a,b,i/n)
   assert(can(...q),'off path '+[a,b,q]);samples++
  }
 }
}
console.log({paths,samples,locations:points.length})
