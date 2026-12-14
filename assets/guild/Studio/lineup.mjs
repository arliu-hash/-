// Join the three self-contained, untextured Forma scenes while keeping node ownership.
import fs from 'node:fs'
import validator from 'gltf-validator'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Box3,Vector3} from 'three'
const keys=['Artisan','Mason','Surveyor'], x=[-1.075,.125,1.2]
for(const suffix of ['', '-VR']){
 const doc={asset:{version:'2.0',generator:'Forma / Fourth Level'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],accessors:[],bufferViews:[]}
 const bin=[]
 let length=0
 for(let i=0;i<3;i++){
  const raw=fs.readFileSync(keys[i]+suffix+'.glb'),end=20+raw.readUInt32LE(12)
  const a=JSON.parse(raw.toString('utf8',20,end))
  const base=doc.nodes.length,ma=doc.materials.length,me=doc.meshes.length,ac=doc.accessors.length,vi=doc.bufferViews.length
  for(let n of a.nodes){
    if(n.children)n.children=n.children.map(k=>k+base)
    if(n.mesh!==undefined)n.mesh+=me
    doc.nodes.push(n)
  }
  doc.scenes[0].nodes.push(doc.nodes.length)
  doc.nodes.push({name:keys[i],translation:[x[i],0,0],children:a.scenes[0].nodes.map(k=>k+base)})
  for(let m of a.meshes){
    for(let p of m.primitives){
      p.material+=ma;p.indices+=ac
      for(let attr in p.attributes)p.attributes[attr]+=ac
    }
    doc.meshes.push(m)
  }
  doc.materials.push(...a.materials)
  doc.accessors.push(...a.accessors.map(v=>({...v,bufferView:v.bufferView+vi})))
  doc.bufferViews.push(...a.bufferViews.map(v=>({...v,byteOffset:(v.byteOffset||0)+length})))
  bin.push(raw.subarray(end+8));length+=bin.at(-1).length
 }
 doc.buffers.push({byteLength:length})
 let s=JSON.stringify(doc)
 const json=Buffer.from(s+' '.repeat((4-Buffer.byteLength(s)%4)%4))
 const u=(...n)=>Buffer.from(new Uint32Array(n).buffer)
 const output=Buffer.concat([u(0x46546c67,2,length+json.length+28,json.length,0x4e4f534a),json,u(length,0x004e4942),...bin])
 const {issues}=await validator.validateBytes(new Uint8Array(output))
 if(issues.numErrors||issues.numWarnings)throw Error(JSON.stringify(issues.messages.slice(0,2)))
 const {scene}=await new GLTFLoader().parseAsync(output.buffer.slice(output.byteOffset,output.byteOffset+output.length),'')
 if(scene.children.length!==3)throw Error('wrong group count')
 for(const figure of scene.children){
  let tris=0,parts=0
  figure.traverse(m=>{if(m.isMesh){tris+=m.geometry.index.count/3;parts++}})
  const bounds=new Box3().setFromObject(figure,true)
  console.log(figure.name+suffix,parts,'objects',tris,'triangles',bounds.getSize(new Vector3()).toArray().map(v=>v.toFixed(3)),'m')
 }
 fs.writeFileSync('Guild'+suffix+'.glb',output)
}
