// The same lapis and bronze station handle on both landings.
function stationHandle(scene,THREE,position,yaw){
 const base=new THREE.Group(),arm=new THREE.Group()
 function part(parent,geo,tint,x,y,z){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:new THREE.Color(tint).convertLinearToSRGB()}))
  m.position.set(x,y,z);parent.add(m);return m
 }
 function box(w,h,d,y,c){return part(base,new THREE.BoxGeometry(w,h,d),c,0,y,0)}
 const ink='#453032',brass='#d89245',gold='#ffdb73'
 box(.46,.14,.47,.07,ink);box(.42,.06,.43,.17,brass)
 box(.29,1,.31,.65,'#174259')
 for(let y of [.29,.92,1.13])box(.34,.048,.37,y,brass)
 for(let y of [.25,.96,1.16])box(.34,.014,.37,y,gold)
 const sign=part(base,new THREE.TorusGeometry(.092,.012,6,32),gold,0,.63,.16)
 for(let k of [-1,1])part(base,new THREE.BoxGeometry(.03,.56,.032),brass,.125*k,.60,.15)
 const axle=part(base,new THREE.CylinderGeometry(.13,.13,.39,16),ink,0,1.17,0)
 axle.rotation.z=Math.PI/2
 arm.position.y=1.17;base.add(arm)
 part(arm,new THREE.CylinderGeometry(.035,.042,.57,12),brass,0,.27,0)
 part(arm,new THREE.CylinderGeometry(.07,.07,.43,12),gold,0,.54,0).rotation.z=Math.PI/2
 for(let i of [-1,1])part(arm,new THREE.SphereGeometry(.076,14,12),brass,i*.21,.54,0)
 base.position.copy(position);base.rotation.y=yaw;arm.rotation.x=-.47;scene.add(base)
 let going=false
 return function pull(to){
  if(going)return
  going=true;B.echo(0)
  let start=performance.now()
  function lower(t){
   let a=Math.min(1,(t-start)/650)
   arm.rotation.x=-.47+1.74*a*a*(3-2*a)
   sign.scale.setScalar(1+.29*Math.sin(a*Math.PI))
   if(a<1)requestAnimationFrame(lower)
   else B.go(to)
  }
  requestAnimationFrame(lower)
 }
}
