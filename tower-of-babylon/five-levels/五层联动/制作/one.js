const pullHandle=stationHandle(scene,T,point(end).add(new T.Vector3(1,0,1.04)),0)
if(B.from===2){at=end;turn=Math.PI;facing=-1}
B.bind(()=>{
 const here=at>end-1.5
 return {task:here?'升降台已停靠':auto?'沿阶上行　'+Math.round(at)+' / '+Math.round(end)+' m':'沿着运砖长阶，找到升降台',
 guide:here?'':auto?'停下':'沿阶漫步',act:here?'拉下手柄 · 上行':'',extra:follow?'第一人称':'跟随旅人'}
},()=>{if(at<end-.01)$('walk').click()},()=>{if(at>end-1.5)pullHandle(2)},()=>$('mode').click())
