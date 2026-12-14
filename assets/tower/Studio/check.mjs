import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Box3,DoubleSide,Vector3,Raycaster} from 'three'
import fs from 'node:fs'
const bytes=fs.readFileSync(process.argv[2]||'Babel.glb')
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
scene.updateMatrixWorld()
const tested={},caster=new Raycaster()
let via
function hit(m,start,dir,dist){
 caster.set(start,dir);caster.far=dist
 return caster.intersectObject(m,false).length>0
}
scene.traverse(m=>{
 if(!m.isMesh)return
 m.material.side=DoubleSide
 if(m.name.startsWith('Via_'))via=m
 let tag=m.name.split('_')[0]
 if(!['Arcade','Vault','Court','Procession','Gate','WestPier','Sky','Oculus'].includes(tag))return
 const box=new Box3().setFromObject(m,true)
 let p=box.getCenter(new Vector3())
 const radial=p.clone().setY(0).normalize()
 p.y=tag==='Oculus'?box.max.y-6.14:box.min.y+.32
 const a=p.clone().addScaledVector(radial,9)
 const dir=radial.negate()
 if(hit(m,a,dir,18))throw Error('closed bay '+m.name)
 a.y=box.max.y-(tag==='Oculus'?2:1.35)
 // A second ray confirms real masonry over the opening.
 let b=false
 for(let i=0;i<30;i++,a.y+=.05)if(hit(m,a,dir,18)){b=true;break}
 if(!b)throw Error('no lintel '+m.name)
 tested[tag]=(tested[tag]||0)+1
})
console.log('open & solid ray pairs',tested)
const pathCount=1101
for(let i=0;i<pathCount;i++){
 const t=5.5*(i+.002)/(pathCount-1+.004),r=52-6.25*t-2.25
 const p=new Vector3(r*Math.sin(2*Math.PI*t),19*t+1,r*Math.cos(2*Math.PI*t))
 if(!hit(via,p,new Vector3(0,-1,0),1))throw Error('missing deck at turn '+t)
}
console.log('Deck samples',pathCount,'| full dimensions',new Box3().setFromObject(scene,true).getSize(new Vector3()).toArray())
// Additional vertical samples over the indicated route. These are not a navigation mesh.
const pieces=[]
scene.traverse(m=>{if(m.isMesh)pieces.push(m)})
for(let d of [2.25,2.75,3.25]){
 for(let i=0;i<pathCount;i++){
  let t=i/200,r=52-6.25*t-d
  caster.set(new Vector3(r*Math.sin(2*Math.PI*t),19*t+2.3,r*Math.cos(2*Math.PI*t)),new Vector3(0,-1,0))
  caster.far=1.87
  let hits=caster.intersectObjects(pieces,false)
  if(hits.length)throw Error('Check headroom at '+t+' '+hits[0].object.name)
 }
}
console.log('Three sampled lanes clear')
