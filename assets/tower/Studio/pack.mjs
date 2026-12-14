// Flatten only the delivery copy, preserving one draw per major subsystem.
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Matrix3, Vector3} from 'three'
import validator from 'gltf-validator'
const data=fs.readFileSync(process.argv[2]||'Babel.glb')
const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
scene.updateMatrixWorld(true)
const gl={asset:{version:'2.0',generator:'Forma 0.4.6 / Meridian batcher'},scenes:[{nodes:[]}],scene:0,nodes:[],meshes:[],accessors:[],bufferViews:[],materials:[{name:'Mineral pigments',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.94}}]}
let bin=[],offset=0,parts=0,tris=0
function block(array,n,type,componentType,opts={}){
 const bytes=Buffer.from(array.buffer)
 const bufferView=gl.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:n==1?34963:34962})-1
 const pad=(4-bytes.length%4)%4
 bin.push(bytes,Buffer.alloc(pad));offset+=bytes.length+pad
 return gl.accessors.push({bufferView,componentType,count:array.length/n,type,...opts})-1
}
for(const group of scene.children){
 let pos=[],nor=[],col=[],idx=[],min=[Infinity,Infinity,Infinity],max=min.map(v=>-v)
 group.traverse(m=>{
  if(!m.isMesh)return
  parts++
  let g=m.geometry,a=g.attributes, v=new Vector3(), nm=new Matrix3().getNormalMatrix(m.matrixWorld), base=pos.length/3
  let c=m.material.color.toArray().map(v=>Math.round(v*255))
  for(let i=0;i<a.position.count;i++){
   let p=v.fromBufferAttribute(a.position,i).applyMatrix4(m.matrixWorld).toArray().map(Math.fround)
   p.forEach((u,j)=>{min[j]=Math.min(min[j],u);max[j]=Math.max(max[j],u)})
   pos.push(...p);col.push(...c,255)
   nor.push(...v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize().toArray())
  }
  for(const i of g.index.array) idx.push(i+base)
 })
 tris+=idx.length/3
 let attributes={POSITION:block(new Float32Array(pos),3,'VEC3',5126,{min,max}),NORMAL:block(new Float32Array(nor),3,'VEC3',5126),COLOR_0:block(new Uint8Array(col),4,'VEC4',5121,{normalized:true})}
 let small=pos.length/3<65536
 let indices=block(small?new Uint16Array(idx):new Uint32Array(idx),1,'SCALAR',small?5123:5125)
 let mesh=gl.meshes.push({name:group.name,primitives:[{attributes,indices,material:0}]})-1
 gl.scenes[0].nodes.push(gl.nodes.push({name:group.name,mesh})-1)
}
gl.buffers=[{byteLength:offset}]
let json=JSON.stringify(gl);json+=' '.repeat((4-json.length%4)%4)
let buf=Buffer.from(json)
let ints=(...a)=>Buffer.from(new Uint32Array(a).buffer)
let out=Buffer.concat([ints(0x46546c67,2,28+buf.length+offset,buf.length,0x4e4f534a),buf,ints(offset,0x004e4942),...bin])
fs.writeFileSync(process.argv[3]||'Babel-VR.glb',out)
console.log({parts,tris,groups:gl.nodes.length})
for(const model of [fs.readFileSync('Babel.glb'),data,out]){
 const {issues,info}=await validator.validateBytes(new Uint8Array(model))
 console.log(model.length,issues.numErrors,issues.numWarnings,issues.messages.slice(0,2), info.totalVertexCount)
 if(issues.numErrors)throw Error('invalid GLB')
}
