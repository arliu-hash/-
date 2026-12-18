import * as T from '../../第一层-巨人与运输层-免费版/node_modules/three/build/three.module.js'
import fs from 'node:fs'
export function glb(file,objects,instances){
let g={asset:{version:'2.0',generator:'Babel Living Quarter'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]},data=[],bytes=0
function put(a,type,mm={}){
let b=Buffer.from(a.buffer),vi=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:b.length,target:type==='SCALAR'?34963:34962});data.push(b);bytes+=b.length
return g.accessors.push({bufferView:vi,componentType:type==='VEC3'?5126:type==='VEC4'?5121:5125,count:a.length/(type==='VEC3'?3:type==='VEC4'?4:1),type,...mm})-1}
for(let [name,m] of Object.entries(objects)){
let primitives=[]
for(let {pos,norm,idx,mat,color} of Object.values(m)){
let ma=g.materials.findIndex(t=>t.name===mat.name);if(ma<0)ma=g.materials.push(mat)-1
let bounds=new T.Box3().setFromArray(pos)
primitives.push({attributes:{POSITION:put(new Float32Array(pos),'VEC3',{min:bounds.min.toArray(),max:bounds.max.toArray()}),NORMAL:put(new Float32Array(norm),'VEC3'),...(color?{COLOR_0:put(color,'VEC4',{normalized:true})}:{})},indices:put(new Uint32Array(idx),'SCALAR'),material:ma})
}
g.scenes[0].nodes.push(g.nodes.length);g.nodes.push({name,mesh:g.meshes.length});g.meshes.push({name,primitives})}
if(instances){
 let index = new Map(g.meshes.map((m,i)=>[m.name,i]))
 g.nodes=instances.map(([zone,id,x,y,z,a,sx,sy,sz],i)=>({
 name:zone+'_'+id+'_'+i,mesh:index.get(id),translation:[x,z,-y],rotation:[0,Math.sin(a/2),0,Math.cos(a/2)],scale:[sx,sz,sy]}))
 g.scenes[0].nodes=g.nodes.map((_,i)=>i)
}
g.buffers.push({byteLength:bytes})
let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)])
let hdr=new Uint32Array([0x46546c67,2,28+bytes+json.length,json.length,0x4e4f534a]),bh=new Uint32Array([bytes,0x004e4942])
fs.writeFileSync(file,Buffer.concat([Buffer.from(hdr.buffer),json,Buffer.from(bh.buffer),...data]))
}
