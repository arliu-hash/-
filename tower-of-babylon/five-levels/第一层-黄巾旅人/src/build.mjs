import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8'),data=p=>fs.readFileSync(p).toString('base64')
const js='const THREE=(()=>{const exports={};'+read('node_modules/three/build/three.cjs')+';return exports})();'
const sheets=Object.fromEntries(['traveler','front','back','angle','side'].map(n=>[n,'data:image/png;base64,'+data('art/'+n+'.png')]))
const game=read('src/tower.js').replace('/*MASK*/',read('src/ink.glsl')).replace('/*INFO*/',read('src/walk.json')).replace('DATA64',data('media/transport.glb')).replace('/*CONTACT*/',read('src/contact.glsl'))+'\n'+read('src/game.js').replace('/*AIR*/',()=>read('src/atmosphere.js')).replace('/*HERO*/',()=>read('src/traveler.js')).replaceAll('/*MASK*/',read('src/ink.glsl')).replace('/*SHEETS*/',()=>JSON.stringify(sheets)).replace('CITYPNG',data('media/city.png'))
fs.writeFileSync('黄巾旅人.html',read('src/page.html').replace('/*CODE*/',()=>js+game))
const pose=read('src/traveler.js').split('/*POSE_START*/')[1].split('/*POSE_END*/')[0]
const gallery=read('src/gallery.js').replace('/*POSE*/',pose).replace('/*MASK*/',read('src/ink.glsl')).replace('/*SHEETS*/',()=>JSON.stringify(sheets))
fs.writeFileSync('角色预览.html',read('src/gallery.html').replace('/*CODE*/',()=>js+gallery))
