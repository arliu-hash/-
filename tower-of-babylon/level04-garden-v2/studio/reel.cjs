// Capture the actual game render and actual pointer handling with a fixed time step.
const {chromium}=require(process.env.PW_LIB||'playwright')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PW_EXE,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>console.log(err.message))
  await page.goto(process.env.GARDEN||'http://127.0.0.1:4185/')
  await page.waitForFunction(()=>window.garden)
  await page.evaluate(()=>{
   const {level:l,renderer,camera,ink}=garden
   renderer.setAnimationLoop(null)
   let origin
   const canvas=renderer.domElement
   const pointer=(type,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,clientX:x,clientY:y,bubbles:true,buttons:type==='pointerup'?0:1}))
   const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
   const strokes=[
    [1.05,3.07,t=>[-139*t+35*Math.sin(t*5.55),-245*t]],
    [4.02,6.95,t=>{const s=smooth(t*1.85);return [325*s+64*Math.sin(s*10.1),-173*s+45*(Math.cos(s*10.1)-1)]}],
    [8.11,10.82,t=>[92*Math.sin(t*6.283),92*(Math.cos(t*6.283)-1)]]
   ]
   window.shootFrame=(i)=>{
    const t=i/24,dt=1/24
    for(const [start,end,path] of strokes){
     if(t<start||t>=end+dt)continue
     if(t<start+dt){
       const v=l.scene.getObjectByName('Seed').position.clone().project(camera)
       origin=[640*(1+v.x),360*(1-v.y)]
       pointer('pointerdown',...origin)
     }
     const [dx,dy]=path(smooth((t-start)/(end-start)))
     pointer(t>=end?'pointerup':'pointermove',origin[0]+dx,origin[1]+dy)
    }
    if(t>11){
      const f=smooth((t-11)/12.3)
      l.rig.position.set(3.35-3.83*f,0,5.31+.6*f)
      l.rig.rotation.y=.61-.49*f
      camera.position.y=1.39+.39*Math.sin(f*Math.PI)
      camera.rotation.x=.075+.063*Math.sin(f*Math.PI)
    }
    l.update(dt)
    ink.draw(l.scene,camera)
    return {data:canvas.toDataURL('image/jpeg',.951).split(',')[1],state:l.state}
   }
  })
  fs.mkdirSync('output/frames',{recursive:true})
  for(let i=0;i<576;i++){
   const {state,data}=await page.evaluate(i=>window.shootFrame(i),i)
   fs.writeFileSync('output/frames/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
   if(i%48===0||i===575)console.log(i,state)
   if(i===575&&(state.season!==1||state.count!==3))throw Error('Incomplete scene')
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
