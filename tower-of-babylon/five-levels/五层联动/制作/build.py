"""Build offline scenes from the original, untouched projects."""
from pathlib import Path
import base64, json, re, shutil, tempfile, subprocess, os, sys
here=Path(__file__).resolve().parent
out=here.parent/'试玩'/'塔'
root=here.parents[1]
a,b,c,d,e=[root/n for n in ('第一层-黄巾旅人','第二层居住层-场景','第三层雕刻与锻造-石屑与余响','第四层空中花园/level04-garden-v2','第五层曝晒广场与借日之室-场景')]
lib=a/'node_modules'
def enc(f):return base64.b64encode(f.read_bytes()).decode()
def src(name):return (here/name).read_text()
def patch(s,pairs):
 for old,new in pairs:
  if old not in s:raise ValueError('Missing anchor: '+old)
  s=s.replace(old,new)
 return s
def edit(f,*pairs):f.write_text(patch(f.read_text(),pairs))
def write(i,s):
 (out/f'{i}.js').write_text('unpack('+json.dumps(s,ensure_ascii=False)+')')
 print('built',i,len(s),flush=True)
def want(i):return len(sys.argv)==1 or str(i) in sys.argv
out.mkdir(exist_ok=True,parents=True)
if want(1):
 subprocess.run(['node','src/build.mjs'],cwd=a,check=True)
 s=(a/'黄巾旅人.html').read_text()
 old=root/'第一层-巨人城外'
 giant=(old/'src/atmosphere.js').read_text().split('const planeMat=')[1].split('scene.add(panel)')[0]
 giant='const planeMat='+giant.replace('FIRSTPNG',enc(old/'media/first.png')).replace('value:tex}', 'value:null}')+'scene.add(panel)\n'
 s=patch(s,[('let auto=false,held=',giant+'let auto=false,held='),('figure.visible=false;skyline','panel.visible=false;figure.visible=false;skyline'),('setAir();skyline','setAir();panel.visible=true;skyline'),('1.74:0','2.98:0'),('2.06*(k','3.35*(k'),('lerp(1.04,.32,incline','lerp(-.48,.32,incline'),('clip(52+Math.max','clip(65+Math.max'),('onresize=resize;resize();applyFrame',src('lever.js')+src('one.js')+'\nonresize=resize;resize();applyFrame')])
 write(1,s)
with tempfile.TemporaryDirectory() as tmp:
 work=Path(tmp)
 for n,folder in ((2,b),(3,c),(5,e)):
  if not want(n):continue
  f=work/str(n)
  shutil.copytree(folder/'源码',f)
  h=(f/'template.html').read_text()
  w=f/'walk.js'
  if n==2:
   edit(f/'xr-actions.js',('  s.pouring=false', '''  s.pouring=false
  if(stage===2&&B.pour&&!s.done){
   const input={pulse(){},rot:new T.Quaternion()}
   scoop({rotation:new T.Quaternion()},s.full?V(-.55,.1,0):V(0,-.32,0),input,dt)
  }'''),('if(!grabs.size){\n    s.jar','if(!grabs.size&&!B.pour){\n    s.jar'))
   edit(f/'xr.js',("location.assign('第三层/翼牛铜印.html')","B.s.water?B.go(3):jump(2)"),('if(done&&!completedIDs.has(stage)){',"""if(done&&stage===2&&!B.s.water)B.save({water:true})
  if(done&&!completedIDs.has(stage)){"""),("localStorage.getItem('babel02Stations')","JSON.stringify(B.s.stations||[])"),("localStorage.setItem('babel02Stations',JSON.stringify([...completedIDs]))","B.save({stations:[...completedIDs]})"),("return {preview:()=>enter('preview')","return {exit,station(i){selection=i;enter('preview')},preview:()=>enter('preview')"),("stage===9&&done?'前往第三层'","stage===9&&done?(B.s.water?'前往第三层':'回池边浇水')"))
   edit(w,("if(e.button!==0)return","if(e.button!==0&&e.button!==2)return"),("if(auto&&!action){","if(piloting){pilot(dt)}else if(auto&&!action){"),("if(auto||paused)return\n if(action)","if(piloting){piloting=null;return}\n if(auto||paused)return\n if(action)"),("begin(available())","const k=available();if(k==='rise')pullHandle(3);else if(k==='lift')B.go(1);else if(k==='dip')water();else begin(k)"),("if(r>=2.5&&r<=7.5)begin('dip')","if(r>=2.5&&r<=7.5)water()"),("if(hit?.object.name==='A06'&&kind==='lift')begin('lift')","if(hit?.object.name==='A06'&&kind==='lift')B.go(1)"),("if(free)return viewIndex","if(z>7.8&&x>16.5&&B.s.water)return 'rise'\n if(free)return viewIndex"),("go(location.hash==='#return'?5:0);",src('lever.js')+src('two.js')+'\n'))
  if n==3:
   h=h.replace('__HUD__',(f/'game.html').read_text()).replace('__CSS__',(f/'game.css').read_text())
   edit(f/'game.js',("localStorage.getItem(key)","B.s.forge"),("localStorage.setItem(key,String(step))","B.save({forge:step})"),('function guide(){','function guide(toLift=false){\n  toLift=toLift===true'),('if(near()){begin(step);return}', 'if(!toLift&&near()){begin(step);return}'),('const dest=stops[step],path','const dest=stops[toLift?4:step],path'),('route={path,i:1','route={path,dest,i:1'),('goal=stops[step]','goal=route.dest'),('get sealed()', 'guide,get sealed()'),("say(step===4?","say(goal===stops[4]?"))
   edit(w,("location.href='相邻楼层/'+f+'.html'","B.go(up?4:2)"),("if(location.hash==='#exit')","if(B.from===4)"),("if(action.t>2.15)","if(action.t>1.15)"),("if(e.button!==0)return","if(e.button!==0&&e.button!==2)return") if "if(e.button!==0)return" in w.read_text() else ("function trigger()", "function trigger()"))
   with w.open('a') as file:file.write('\n'+src('three.js'))
  if n==5:
   h=h.replace('__HAND__',enc(next(root.glob('第五层*三维模型/D03*/*.glb'))))
   edit(w,("state.held=on;state.closed=false","const wasHolding=state.held;state.held=on;state.closed=false"),("if(playing)animateRoute(dt)","if(B.path?.(dt)){}else if(playing)animateRoute(dt)"),("location.href='相邻楼层/index.html'","B.go(4)"),("transition=.01;arriving=false;return","B.go(4);return"),("if(y>17.98&&state.door>.95){jump(0);return}","if(y>17.98&&state.door>.95){B.end();return}"),("state.lights[i]=1;bell","state.lights[i]=1;B.save({lamps:state.lights.slice()});B.echo(i);bell"),("else{if(all())bell(783);handT=0}","else{if(all()&&wasHolding){bell(783);B.save({returned:true})}handT=0}"),("all()&&!state.held?.57","all()&&B.s.returned&&!state.held?.57"),("if(location.hash==='#rise'){history.replaceState(null,'',location.href.split('#')[0]);","if(B.from===4){"),(" reset()\n $('loading')"," reset()\n install()\n $('loading')"),("a='回到广场　E';hint='第五层行程完成'","a='走进日光　E';hint='旋阶尽头'"))
   with w.open('a') as file:file.write('\n'+src('five.js'))
  js=subprocess.check_output([lib/'.bin/esbuild',w,'--bundle','--minify'],env={**os.environ,'NODE_PATH':str(lib)}).decode()
  write(n,h.replace('__APP__',js).replace('__SCENE__',enc(folder/f'Babel0{n}.glb')))
 if want(4):
  g=work/'garden';g.mkdir()
  for name in ('src','config','public'):shutil.copytree(d/name,g/name)
  for name in ('index.html','package.json','vite.config.js'):shutil.copy(d/name,g/name)
  for name in ('node_modules',):(g/name).symlink_to(d/name)
  shutil.copytree(d.parent/'atelier',work/'atelier',ignore=shutil.ignore_patterns('node_modules'))
  edit(g/'src/level.js',('count = 0,','count = B.s.blooms,'),('count++','count++;B.save({blooms:Math.min(count,3)})'),('function portal(to = \'garden\') {',"""function portal(to = 'garden') {
    if(to==='next'){B.go(5);return}"""),('if (active || disposed) return','if(count>=3)showStart=-20; if (active || disposed) return'),('穿过对岸拱门可返回外梯','穿过藤门前往曝晒广场'))
  edit(g/'src/main.js',("new URLSearchParams(location.search).has('stairs')","B.from===3"),("const ink = inkPass",src('four.js')+"\n const ink = inkPass"),('level.update(Math.max','if(B.frozen){last=t;return} gardenWalk(t-last);level.update(Math.max'))
  subprocess.run([d/'node_modules/.bin/vite','build','--base','./','--logLevel','error'],cwd=g,check=True)
  html=(g/'dist/index.html').read_text()
  def data(m):return (g/'dist'/m[1]).read_text()
  html=re.sub(r'<script type="module"[^>]+src="([^"]+)"[^>]*></script>',lambda m:'<script type="module">'+data(m).replace('</script','<\\/script')+'</script>',html)
  html=re.sub(r'<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>',lambda m:'<style>'+re.sub(r'url\([^)]*fell.ttf[^)]*\)','url(data:font/ttf;base64,'+enc(d/'public/assets/fell.ttf')+')',data(m))+'</style>',html)
  write(4,html)
  for p in (d/'portable').glob('*.txt'):shutil.copy(p,out/p.name)
  shutil.copy(lib/'three/LICENSE',out/'Three-180-LICENSE.txt')
