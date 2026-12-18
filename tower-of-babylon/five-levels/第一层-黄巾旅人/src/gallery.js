const T=THREE,$=s=>document.getElementById(s)
let walking=true,stride=0,run=true,diagonal=false,mirror=false,frameIndex=0,figure,spriteState
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
$('figs').append(renderer.domElement)
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.92,1.92,1,-1,.1,10)
cam.position.z=4
const loader=new T.TextureLoader(),heroArt={}
const people=[-1.28,0,1.28].map(x=>{
 const uniforms={atlas:{value:null},mask:{value:0},cut:{value:new T.Vector4()},size:{value:new T.Vector2()}}
 const actor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms,transparent:true,vertexShader:`
 varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 st;
 /*MASK*/
 void main(){vec4 c=frame(st);if(c.a<.4)discard;gl_FragColor=vec4(c.rgb,smoothstep(.4,.7,c.a));}`}))
 actor.position.x=x;scene.add(actor);return actor
})
/*POSE*/
function render(){
 const views=diagonal?[3,2,1]:[4,2,0]
 people.forEach((a,i)=>{
  figure=a;spriteState=a.material.uniforms
  pose(views[i]*(mirror?-1:1)*Math.PI/4)
 })
 renderer.render(scene,cam)
 $('frameNo').value=walking?'0'+(frameIndex+1)+' / 08':'站立'
 $('scrub').value=frameIndex
 $('idle').classList.toggle('active',!walking);$('play').classList.toggle('active',run)
 $('play').textContent=run?'暂停':'播放'
 $('mirror').classList.toggle('active',mirror)
 $('diag').classList.toggle('active',diagonal)
 $('straight').classList.toggle('active',!diagonal)
 const captions=diagonal?['斜前','侧面','斜后']:['正面','侧面','背面']
 document.querySelectorAll('#labels span').forEach((e,i)=>e.textContent=captions[i])
}
function setFrame(f){frameIndex=(f+8)%8;walking=true;stride=frameIndex/8;render()}
function step(n){run=false;setFrame(frameIndex+n)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('scrub').oninput=e=>{run=false;setFrame(+e.target.value)}
$('idle').onclick=()=>{run=walking=false;frameIndex=stride=0;render()}
$('play').onclick=()=>{run=!run;walking=true;render()}
$('diag').onclick=()=>{diagonal=true;render()};$('straight').onclick=()=>{diagonal=false;render()}
$('mirror').onclick=()=>{mirror=!mirror;render()}
onkeydown=e=>{if(e.target.tagName==='INPUT')return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.code==='ArrowLeft')step(-1);if(e.code==='ArrowRight')step(1)}
function size(){renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize($('figs').clientWidth,$('figs').clientHeight,false);render()}
Promise.all(Object.entries(/*SHEETS*/).map(async ([k,u])=>heroArt[k]=await loader.loadAsync(u))).then(()=>{
 onresize=size;size();setInterval(()=>{if(run)setFrame(frameIndex+1)},110)
})
