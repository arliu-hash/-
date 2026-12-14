import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const tmp=mkdtempSync(join(tmpdir(),'level-iv-'))
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
for(const role of ['Artisan','Mason','Surveyor']){
 for(const suffix of ['','-VR']){
  const name=role+suffix
  const input=name+'.forma',deliver=name+'.glb',stage=join(tmp,deliver)
  const result=execFileSync(process.execPath,[
   fileURLToPath(new URL('../../../node_modules/forma-3d/bin/forma.mjs',import.meta.url)),'eval','--strict','--scene','--out',suffix?stage:deliver
  ],{input:readFileSync(input),encoding:'utf8',maxBuffer:16*1024*1024})
  console.log(input,result.split('\n')[0])
  run('Studio/pack.mjs',suffix?stage:deliver,suffix?deliver:stage)
 }
}
run('Studio/lineup.mjs')
run('Studio/bundle.mjs',tmp)
console.log('Built Guild.html and GLBs. Intermediates in',tmp)
import {fileURLToPath} from 'node:url'
