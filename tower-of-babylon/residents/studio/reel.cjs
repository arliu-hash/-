// Offline turntables and direct gameplay at 24 Hz simulation time. No pre-rendered elements.
const {open}=require('./view.cjs')
const fs=require('node:fs')
;(async()=>{
 const {browser,page,errors,load}=await open()
 fs.mkdirSync('build/frames',{recursive:true})
 try{
  await page.setViewportSize({width:1280,height:720})
  for(const level of [4,6]){
    await load(level)
    await page.evaluate(level=>{
      const {level:l,game:g,camera,renderer,ink}=window.garden||window.reviewVI
      renderer.setAnimationLoop(null)
      const canvas=renderer.domElement
      const scene=(l||g).scene,rig=camera.parent,dt=1/24
      const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
      const point=(type,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:y,pointerId:3,button:0,bubbles:true}))
      const shots=level===4?[['AnimalKeeper',.97,3.31,.19],['Cultivator',.92,3.59,.10],['WaterTender',.1,3.34,.20],['WaderKeeper',.1,3.51,.28]]:[['Surveyor',.95,3.27,.24],['Artisan',-.31,3.45,-.23],['Mason',1.06,3.4,.22]]
      function portrait(i,t){
        const [id,a,r,offset]=shots[i]
        const theta=a+.27*(smooth(t)-.5),dist=r-.35*smooth(t)
        const site=scene.getObjectByName('Site_'+id)
        rig.position.copy(site.position)
        rig.position.x+=Math.sin(theta)*dist+Math.cos(theta)*offset
        rig.position.z+=Math.cos(theta)*dist-Math.sin(theta)*offset
        rig.rotation.y=theta
        camera.position.set(0,1.29,0)
        camera.rotation.set(-.104,0,0,'YXZ');camera.fov=38;camera.updateProjectionMatrix()
        rig.updateMatrixWorld(true)
      }
      let origin
      function seed(){
        const v=scene.getObjectByName('Seed').position.clone().project(camera)
        return [640*(1+v.x),360*(1-v.y)]
      }
      const strokes=[
       [26,65,t=>[-144*t+50*Math.sin(6*t),-208*t]],
       [87,142,t=>{let s=smooth(t*2.45);return [254*s+48*Math.sin(8*s),-172*s+32*(Math.cos(8*s)-1)]}],
       [157,192,t=>[85*Math.sin(t*6.283),85*(Math.cos(t*6.283)-1)]]]
      window.capture=i=>{
        if(l){
          if(i<26)point('pointermove',...seed())
          for(const [a,b,path] of strokes){
            if(i<a||i>b)continue
            if(i===a){origin=seed();point('pointerdown',...origin)}
            const [x,y]=path(smooth((i-a)/(b-a)))
            point(i===b?'pointerup':'pointermove',origin[0]+x,origin[1]+y)
          }
          if(i===193)canvas.dispatchEvent(new Event('pointerleave'))
          if(i>=224&&i<392)portrait(Math.floor((i-224)/42),((i-224)%42)/42)
          if(i>=392){
            const f=smooth((i-392)/87)
            rig.position.set(2.47-f*1.48,0,6.1+.57*f)
            rig.rotation.y=.55-.21*f;camera.position.y=1.62
            camera.rotation.x=.137;camera.fov=62;camera.updateProjectionMatrix()
          }
          l.update(dt);ink.draw(l.scene,camera)
        }else{
          const m=g.m
          if(i>=40&&i<160)portrait(Math.floor((i-40)/40),((i-40)%40)/40)
          if(i===160)g.nav.jump('bridge')
          if(i>=162&&i<=270){
            const j=Math.min(2,Math.floor((i-162)/36)),h=m.items[j],f=(i-162-j*36)/35
            if(f===0)m.grab(j,'film')
            m.move(j,'film',h.target*smooth(f)-h.angle,dt)
            if(f>=1)m.release(j,'film',true)
          }
          if(i===362)g.travel('lens')
          g.update(dt);g.draw()
        }
        return {data:canvas.toDataURL('image/jpeg',.955).split(',')[1],state:l?l.state:{win:g.m.win,age:g.m.age}}
      }
    },level)
    const n=level===4?480:408
    for(let i=0;i<n;i++){
      const {data,state}=await page.evaluate(i=>window.capture(i),i)
      if(i%60===0||i===n-1)console.log(level,i,state)
      fs.writeFileSync('build/frames/'+String((level===4?0:480)+i).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
      if(i===n-1&&(level===4?state.count!==3||state.season<.96:!state.win))throw Error('Incomplete film')
    }
  }
  if(errors.length)throw Error('Rendering errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
