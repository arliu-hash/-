import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const tmp=mkdtempSync(join(tmpdir(),'meridian-'))
const mobile=join(tmp,'mobile.glb'), detailed=join(tmp,'detailed.glb')
const node=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
function compile(file,out){
 const result=execFileSync(process.execPath,[
  fileURLToPath(new URL('../../../node_modules/forma-3d/bin/forma.mjs',import.meta.url)),'eval','--strict','--scene','--out',out
 ],{input:readFileSync(file),encoding:'utf8',maxBuffer:32*1024*1024})
 console.log(file,result.split('\n')[0])
}
compile('Babel.forma','Babel.glb')
compile('Babel-VR.forma',mobile)
node('Studio/check.mjs','Babel.glb')
node('Studio/check.mjs',mobile)
node('Studio/pack.mjs',mobile,'Babel-VR.glb')
node('Studio/pack.mjs','Babel.glb',detailed)
node('Studio/bundle.mjs',detailed)
console.log('Built Babel.html. Intermediate meshes in',tmp)
import {fileURLToPath} from 'node:url'
