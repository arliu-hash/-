"""Garden guild. Design in centimetres (x to screen right, f forward, z up).
All surfaces are evaluated in Forma. Authoring coordinates are converted to metres.
"""
from math import *
from pathlib import Path
import os,sys,subprocess,re,json
from shutil import which
os.chdir(Path(__file__).resolve().parent.parent)
for d in ('build','models','forma','previews'): Path(d).mkdir(exist_ok=True)
C={
 'ink':'392532','kohl':'402831','lip':'903f34','clay':'dd724a','tan':'ed9352','honey':'f2a856','copper':'ae5033','ochre':'c77a3e','teal':'b9f8ae',
 'sun':'ffe672','lemon':'f4dc5e','warm':'f4d465','shade':'cfaa4b','oat':'ded270','field':'d5d273','grass':'c0b963','citron':'e1e679','sage':'a4aa67',
 'linen':'fff1ce','bone':'ffedb2','milk':'fff8db','dove':'c2bfd4','mist':'dcdef1','grey':'a1a0bc','night':'5d5467','lilac':'d4b5e1',
 'petal':'e3cff2','purple':'9f87be','blue':'727f92','basalt':'596370','white':'fffdf0','wing':'d2cbbd','slate':'8d99a1',
 'brass':'d99c38','rivet':'ffe69b','gold':'eaba4d','bronze':'8b5a2c','sepia':'66452f','hide':'ad582f','tanbag':'bd7138',
 'rush':'dfa842','flax':'f6cc66','cane':'c88639','wood':'aa642e','iron':'a9b1b6','heel':'7e602e','olive':'918235',
 'shell':'e499c0','blush':'f6c2da','iris':'b26a96','beak':'e89ab0','reed':'939035','pool':'78dacc'}
tau=2*pi
def fmt(v):return str(round(v,7))
def xy(*v):return '('+','.join(fmt(a) for a in v)+')'
def m(v):return fmt(v*.01)
def pt(x,f,z):return xy(x*.01,-f*.01,z*.01)
def array(v):return '['+','.join(v)+']'
def seq(n,fn):return [fn(i/(n-1)) for i in range(n)]
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def curve(P,n=9):
    def cast(t):
        p=P
        while len(p)>1:p=[mix(a,b,t) for a,b in zip(p,p[1:])]
        return p[0]
    return seq(n,cast)
def setgrp(s):
    global g
    g=s
L=[]
def emit(tag,c,body,o=None,r=None,scale=None,sm=52):
    if scale:body+=' | scale'+xy(*scale)
    if r:body+=' | rot'+xy(*r)
    if o:body+=' | move'+pt(*o)
    rgb=xy(*(int(C[c][i:i+2],16)/255 for i in (0,2,4)))
    metal=0.32 if c in ('brass','rivet','gold','iron','bronze') else 0.0
    if sm:body+=' | smooth(angle='+str(sm)+')'
    body+=' | mat("'+c+'",color='+rgb+',roughness=0.72,metallic='+str(metal)+') | group("'+g+'")'
    L.append(f'{tag}_{len(L)+1:03d} = '+body)
def ball(tag,c,o,a,b=None,h=None,n=12,r=None,k=8):
    b=b or a;h=h or a
    p=[(max(.01,cos(pi*(i/k-.5))),sin(pi*(i/k-.5))) for i in range(k+1)]
    lathe(tag,c,o,[(a*rr,h*zz) for rr,zz in p],n,r,(1,b/a,1))
def lathe(tag,c,o,pro,n=16,r=None,scale=None):
    emit(tag,c,'revolve('+array(xy(.01*x,.01*y) for x,y in pro)+f',segs={n})',o,r,scale)
def loft(tag,c,rings,n=20,wave=0,freq=9,shift=0,power=1,custom=None,o=None,r=None,sm=52):
    # rings: height, x centre, forward centre, half width, half depth
    rows=[]
    for i,(h,x,y,a,b) in enumerate(rings):
        loop=[]
        for j in range(n):
            t=tau*j/n
            S,T=sin(t),cos(t)
            u=i/(len(rings)-1)
            d=wave*(sin(freq*t+u*shift)+.44*sin((freq+3)*t-u*shift))*(.85+.15*cos(u*pi*3))
            dx=copysign(abs(S)**power,S)*(a+d)
            dy=copysign(abs(T)**power,T)*(b+d)
            if custom:dx,dy=custom(h,t,dx,dy)
            loop.append(xy(.01*(x+dx),-.01*(y+dy)))
        rows.append('('+m(h)+','+array(loop)+')')
    emit(tag,c,'loft('+array(rows)+f',segs={n})',o,r,sm=sm)
def line(tag,c,points,w,end=1,n=6):
    profile=array(xy(.01*w*cos(tau*i/n),.01*w*sin(tau*i/n)) for i in range(n))
    emit(tag,c,'sweep('+profile+','+array(pt(*p) for p in points)+',scale_end='+fmt(end)+')')
def arc(tag,c,P,w,end=1,n=6,N=9):line(tag,c,curve(P,N),w,end,n)
def hoop(tag,c,o,rx,ry,w,tilt=0,bend=0,axis='z',n=28,k=5,phase=0):
    def at(t):
        a=tau*t;u=rx*sin(a);v=ry*cos(a);s=tilt*sin(a)+bend*cos(2*a+phase)
        return add(o,{'z':(u,v,s),'x':(s,u,v),'y':(u,s,v)}[axis])
    profile=array(xy(.01*w*cos(tau*i/k),.01*w*sin(tau*i/k)) for i in range(k))
    emit(tag,c,'sweep('+profile+','+array(pt(*at(j/n)) for j in range(n))+',closed=true)')
def panel(tag,c,fun,nx=9,ny=7,d=.25):
    rows=[array(pt(*fun(i/(nx-1),j/(ny-1))) for j in range(ny)) for i in range(nx)]
    emit(tag,c,'sheet('+array(rows)+',t='+m(d)+')')
def rod(tag,c,a,b,w,n=10,end=1):line(tag,c,[a,b],w,end,n)
def disc(tag,c,o,rad,h,axis='z',n=16):
    r={'x':(0,90,0),'y':(90,0,0),'z':None}[axis]
    emit(tag,c,'cyl('+m(rad)+','+m(h)+f',segs={n})',o,r)
def block(tag,c,o,a,b,h,r=None,e=0):
    emit(tag,c,'box'+xy(a*.01,b*.01,h*.01)+(f' | bevel(all,{m(e)},segs=1)' if e else ''),o,r)
def save(name):
    path=Path('forma')/(name+'.forma')
    path.write_text('# Babylon | '+name+' | metres, Z up, front -Y\nunits("m")\n'+'\n'.join(L)+'\n')
    compile_source(path)
    L.clear()

def compile_source(path):
    name=path.stem
    cli=next((str(d/'node_modules/forma-3d/bin/forma.mjs') for d in (Path('.'),Path('../level04-garden-v2')) if (d/'node_modules/forma-3d/bin/forma.mjs').exists()),None)
    if not cli:raise RuntimeError('npm install forma-3d@0.4.6')
    a=subprocess.run(['node',cli,'eval','--scene','--strict','--out','build/'+name+'.glb'],input=path.read_bytes(),capture_output=True)
    log=(a.stdout+a.stderr).decode()
    Path('build/'+name+'.log').write_text(log)
    count=log.count('WT=ok NM=0')
    print(name,count,'closed parts',flush=True)
    if a.returncode or not count or (L and count!=len(L)):
        print(log[-560:]); raise RuntimeError(name)

sides=(-1,1)
