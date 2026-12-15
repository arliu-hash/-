import {state} from './ink';

export function paperCursor(canvas){
  const dot=document.createElement('div');
  dot.id='paper-cursor';
  dot.setAttribute('aria-hidden','true');
  // Keep one fixed, ragged silhouette throughout the expansion.
  const points=Array.from({length:480},(_,i)=>{
    const a=i*Math.PI/240;
    const r=48+.4*Math.sin(11*a)+.32*Math.sin(29*a)+.46*Math.sin(137*a)+.32*Math.cos(89*a);
    return [50+r*Math.cos(a),50+r*Math.sin(a)].join(',');
  });
  // Fixed nib pressure and a broken second pass avoid flicker during movement.
  const ring=Array.from({length:160},(_,i)=>{
    const a=i*Math.PI/80;
    const r=46.5+.86*Math.sin(7*a)+.63*Math.cos(17*a)+.88*Math.sin(39*a)+.51*Math.cos(67*a);
    const half=3.5+.58*Math.sin(9*a)+.46*Math.cos(25*a)+.43*Math.sin(51*a);
    const at=d=>[(50+d*Math.cos(a)).toFixed(2),(50+d*Math.sin(a)).toFixed(2)].join(',');
    return [at(r+half),at(r-half),at(r)];
  });
  const loop=k=>ring.map(point=>point[k]).join(' ');
  const wash=`M${loop(0)}Z M${loop(1)}Z`;
  dot.innerHTML=`<svg viewBox="0 0 100 100"><polygon points="${points.join(' ')}"/><g class="nib" fill="currentColor" stroke="none">
    <path d="${wash}" fill-rule="evenodd" opacity=".69"/>
    <path d="M${loop(2)}Z" fill="none" stroke="currentColor" stroke-width="4.3" stroke-dasharray="12 3 6 4 18 2 4 5" opacity=".52"/>
  </g></svg><span>HOVER</span><span>CLICK</span>`;
  const style=document.createElement('style');
  style.textContent=`
    html.paper-mouse,html.paper-mouse *{cursor:none!important}
    #paper-cursor{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483647;display:none}
    .paper-mouse #paper-cursor{display:block}
    #paper-cursor>*{position:absolute;inset:-40px;width:80px;height:80px;pointer-events:none}
    #paper-cursor svg{fill:var(--paper);stroke:currentColor;overflow:visible;stroke-linejoin:round;stroke-width:5;transform:scale(.325);transition:transform .29s cubic-bezier(.2,.82,.23,1),stroke-width .24s}
    #paper-cursor:not([data-mode=""]) svg{transform:scale(1);stroke-width:2.25}
    #paper-cursor polygon{transform-origin:50% 50%;transform:scale(.98);stroke-opacity:0;transition:transform .24s,stroke-opacity .18s}
    #paper-cursor:not([data-mode=""]) polygon{transform:scale(.99);stroke-opacity:1}
    #paper-cursor .nib{transition:opacity .18s}
    #paper-cursor:not([data-mode=""]) .nib{opacity:0}
    #paper-cursor span{display:grid;place-items:center;font:17px Fell,Georgia,serif;opacity:0;transform:scale(.55);transition:opacity .095s,transform .18s}
    #paper-cursor[data-mode=hover] span:first-of-type,#paper-cursor[data-mode=click] span:last-of-type{opacity:1;transform:scale(1);transition:opacity .15s .075s,transform .23s .035s}
    @media(prefers-reduced-motion:reduce){#paper-cursor *{transition:none!important}}
  `;
  document.head.append(style);
  document.body.append(dot);
  const root=document.documentElement;
  let inside=false;
  function mode(value){
    if(dot.dataset.mode!==value)dot.dataset.mode=value;
    if(dot.style.getPropertyValue('--paper')!==state.paper)dot.style.setProperty('--paper',state.paper);
    if(dot.style.getPropertyValue('--ink')!==state.ink){
      dot.style.setProperty('--ink',state.ink);dot.style.color='var(--ink)';
    }
  }
  mode('');
  function hide(){root.classList.remove('paper-mouse');inside=false;mode('')}
  function move(e){
    if(e.pointerType!=='mouse')return hide();
    inside=e.target===canvas;
    if(!inside)mode('');
    dot.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';
    root.classList.add('paper-mouse');
  }
  for(const event of ['pointermove','pointerover','pointerdown'])window.addEventListener(event,move,true);
  root.addEventListener('pointerleave',hide);
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',hide);
  return ()=>mode(inside?(canvas.canStrike?'click':canvas.nearStone?'hover':''):'');
}
