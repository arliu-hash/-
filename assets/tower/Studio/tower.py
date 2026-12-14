"""The Meridian | regenerate the complete Forma-Pipe scene, standard Python 3."""
from math import pi,sin,cos,tan,atan2,hypot
from pathlib import Path
import sys
LOD="--mobile" in sys.argv
from random import Random
RNG=Random(913)
U=RNG.uniform
pick=RNG.choice
# Monument dimensions, in metres. Intervals share the same parameter t in revolutions.
# 基础半径、每圈退距、每圈升高、圈数、每圈采样数。长度单位为米。
BASE,SETBACK,PITCH,TURNS,STEPS=52,6.25,19,5.5,88
# 每圈开间数。修改后同时检查门楼和西侧引桥的净空。
BAYS=[25,22,19,16,14,12]
WELL=6.5
if LOD:STEPS=64
palette=dict(lime='ffdeb4',chalk='ffeacb',ochre='eeb482',apricot='f7c697',almond='ffdab1',
    dune='f6cea6',deep='cb8169',clay='e79b70',rose='d98a71',linen='fff0cf',iris='475581',
    lapis='547ca1',copper='d95c40',indigo='363658',gold='ffb94e',sun='ffcf69',
    granite='a67678',sand='c98877',plum='86657a',coral='da9076',earth='b27973')
S=['# THE MERIDIAN    /    Forma-Pipe 0.4.6    /    Z up, metres',
   '# Change dimensions in tower.py to propagate them to all facade bays.',
   'units("m")',f'baseR = {BASE}',f'rise = {PITCH}',f'stepR = {SETBACK}',f'samples = {STEPS}',
]
def f(x):
    return ('%.5f'%x).rstrip('0').rstrip('.') or '0'
def seq(*a):return ','.join(map(f,a))
def pts(L):return '['+','.join('('+seq(*p)+')' for p in L)+']'
def arc(x,z,r,n=10,h=None):
    return [(x-r*cos(pi*i/n),z+(h or r)*sin(pi*i/n)) for i in range(n+1)]
def profile(L,d,holes=''):
    return f'extrude2d({pts(L)},{f(-d/2)},{f(d/2)}{holes}) | rot(90,0,0)'
def archdef(n):
    # Local XZ facade. k = half the change in course height across one bay.
    a=','.join(f'({f(-cos(pi*i/n))}*a,b+{f(sin(pi*i/n))}*a)' for i in range(n+1))
    S.append(f'def arcade{n}(w,a,b,h,k,d) = extrude2d([(-w,0),(-a,0),{a},(a,0),(w,0),(w,h+k),(-w,h-k)],-d/2,d/2) | rot(90,0,0)')
for n in [6,8,10,14,20]:archdef(n)
N=0
# 统一输出具名构件。组名决定移动端合批边界，勿随意改序。
def put(tag,expr,mat='lime',x=0,r=0,z=0,a=0):
    global N
    if LOD and tag in ('String','Abacus','Key','Sill','Orphrey','Lintel','Finial','Spine','Boss','Rib'):return
    N+=1
    if group.startswith('05_') and tag!='Procession': r+=5.66
    s=f'{tag}_{N:04} = {expr}'
    if x or r or z:s+=f' | move({seq(x,-r,z)})'
    if a:s+=f' | rot(0,0,{f(a*360%360)})'
    hx=palette[mat]
    rgb=seq(*(int(hx[i:i+2],16)/255 for i in (0,2,4)))
    S.append(s+f' | mat("{mat}",color=({rgb}),roughness=0.88) | group("{group}")')
def box(tag,x,r,z,w,d,h,c='lime',a=0):
    put(tag,f'box({seq(w,d,h)},z0=0)',c,x,r,z,a)
def arch(tag,a,r,z,w,ap,b,h,k,d,c,n=10,x=0):
    if LOD:n={10:6,14:8,20:14}[n]
    put(tag,f'arcade{n}({seq(w,ap,b,h,k,d)})',c,x,r,z,a)
def rim(a,r,z,ap,b,w,d,c,n=10,x=0,legs=False):
    if LOD and group.startswith('02_') and not legs and int(group[-2:])%2==1:return
    if LOD:n={10:6,14:8,20:14}.get(n,n)
    L=arc(0,b,ap,n)+arc(0,b,ap+w,n)[::-1]
    if legs:L=[(-ap-w,0),(-ap,0)]+L[:n+1]+[(ap,0),(ap+w,0)]+L[n+1:]
    put('Archivolt',profile(L,d),c,x,r,z,a)
def radius(t):return BASE-SETBACK*t
def note(s):S.append('\n# '+s)
note('Continuous, thickened helicoid. The inner edge leaves an open central well.')
group='01_Via/Helix'
# Expand station math here to stay within Forma's total macro call budget.
def station(r,h,outer=True):
    rad=f"(baseR-stepR*i/samples+({f(r)}))" if outer else f(r)
    return f"({rad}*sin(2*pi*i/samples),-{rad}*cos(2*pi*i/samples),rise*i/samples+({f(h)}))"
end=int(TURNS*STEPS)+1
put('Via',f'sheet([[{station(WELL,0,False)},{station(0,0)}] for i in range({end})],t=0.68)','apricot')
for tag,u,v,off,thick,col in [('Fascia',-.22,-.22,(-.54,.94),.42,'lime'),('Lip',-.57,.1,(.99,.99),.18,'chalk'),('String',-.46,.065,(-.49,-.49),.16,'ochre'),('InnerRail',WELL,WELL,(.2,1.18),.28,'ochre')]:
    outer=tag!='InnerRail'
    for start,stop in ([(0,end)] if tag=='InnerRail' else [(round(.05*STEPS),round(.72*STEPS)+1),(round(.81*STEPS),end)]):
        put(tag,f'sheet([[{station(u,off[0],outer)},{station(v,off[1],outer)}] for i in range({start},{stop})],t={thick})',col)
# Western approach. It rises in reverse to an opening in the outer parapet.
group='01_Via/West'
spans=8
def west(u,dr=0,h=0):
    a=.975-.245*u
    r=59.35-14.13*u**1.44+dr
    # The last few metres cross the lip at grade and follow the main deck.
    level=min(.05+PITCH*.934*u,PITCH*a+.068+.06*(1-u))
    return (r*sin(2*pi*a),-r*cos(2*pi*a),level+h)
for tag,p,q,d,c in [('WestWalk',(-2.12,0),(2.12,0),.55,'apricot'),('WestRail',(1.96,-.38),(1.96,.93),.32,'lime'),('WestLip',(1.74,.97),(2.21,.97),.17,'chalk'),('WestCurb',(-1.98,-.34),(-1.98,.67),.28,'dune')]:
    stop=41 if tag=='WestWalk' else (37 if tag=='WestRail' or tag=='WestLip' else 30)
    L=','.join(pts([west(i/40,*p),west(i/40,*q)]) for i in range(stop))
    put(tag,f'sheet([{L}],t={d})',c)
for i in range(spans):
    x1,y1,z1=west((i+1)/spans)
    x2,y2,z2=west(i/spans)
    t=atan2(y2-y1,x2-x1)/(2*pi)
    x=(x1+x2)/2
    y=(y1+y2)/2
    off=x*cos(2*pi*t)+y*sin(2*pi*t)
    r=x*sin(2*pi*t)-y*cos(2*pi*t)
    w=hypot(x2-x1,y2-y1)/2+.12
    h=(z1+z2)/2+2.38
    k=(z2-z1)/2
    if i<2:
        put('WestBase',profile([(-w,0),(w,0),(w,h+k),(-w,h-k)],2.42),'dune',off,r,-2.4,t)
    else:
        ap=min(2.95,w*.68)
        arch('WestPier',t,r,-2.4,w,ap,h-1.79-ap,h,k,2.44,'almond',10,off)
        rim(t,r+1.23,-2.4,ap,h-1.79-ap,.34,.19,'chalk',10,off,True)
    box('WestPost',off+w,r,-2.4,.95,3.18,h+k,'lime',t)
group='00_Terrain/Foundation'
put('Pavement','cyl(52.3,1.3,segs=88,z0=-0.95)','dune')
put('Footing','cone(54.5,52,1.6,segs=72,z0=-2.4)','earth')
# Secondary buildings are set into the inside of galleries, off the outer carriageway.
def town(a,r,z,w,h,d):
    c=pick(['almond','apricot','lime','dune','chalk'])
    box('House',0,r,z,w,d,h,c,a)
    box('Eave',0,r,z+h-.14,w+.26,d+.23,.25,pick(['chalk','clay','ochre','lapis']),a)
    for j in range(max(2,int(w/1.13))):
        count=max(2,int(w/1.13))
        x=(j-(count-1)*.5)*w/count
        # Small recessed-look shutters, independent reliefs.
        put('Shutter',profile([(-.17,0),(.17,0),(.17,.53),(0,.72),(-.17,.53)],.11),pick(['iris','indigo','deep']),x,r+d/2,z+h-1.38,a)
    if h>3.4:
        box('Lintel',0,r+d/2,z+.92,w*.86,.16,.12,'ochre',a)
        box('Door',.1,r+d/2,z,.64,.14,1.62,'iris',a)
    if U(0,1)<.48:
        u=w*.18
        box('Lantern',-u,r,z+h,w*.4,d*.68,.8,'ochre',a)
        put('Cupola',('revolve([(1,0),(.76,.65),(.14,1)],segs=7)' if LOD else 'revolve([(1,0),(.95,.31),(.79,.59),(.5,.86),(.13,1)],segs=12)')+' | scale('+seq(w*.204,d*.344,.73)+')',pick(['gold','lapis','clay']),-u,r,z+h+.77,a)
    else:
        for x in [-w*.39,w*.39]:box('Finial',x,r,z+h,.34,.4,U(.44,1.0),'chalk',a)
def flag(a,r,z,w,h,c):
    put('Pennant',profile([(-w/2,0),(0,h*.12),(w/2,0),(w/2,h),(-w/2,h)],.09),c,0,r,z,a)
    box('Rod',0,r,z+h,w+.28,.23,.17,'gold',a)
    box('Orphrey',0,r+.053,z+h*.3,.086,.04,h*.68,'sun',a)
note('Arcade bays, intrados galleries and towns')
for j,n in enumerate(BAYS):
    for i in range(n):
        t=j+i/n
        if t>=TURNS+1e-5:break
        l=max(0,t-.5/n)
        u=min(TURNS,t+(.5/n if i!=n-1 or j==len(BAYS)-1 else 1/n-.5/BAYS[j+1]))
        if t==0 or u<=l:continue
        k=PITCH*(u-l)/2
        a=(u+l)/2
        roof=a*PITCH
        bot=max(0,(l-1)*PITCH)-.08
        H=roof-bot
        R=radius(a)
        # Chord through neighbouring helical stations. Radial offset accounts for the chord sag.
        r=R*cos(pi*(u-l))-1.42
        w=(r+1.35)*tan(pi*(u-l))+.09
        group=f'02_Arcades/Course_{j+1:02}/Bay_{i:02}'
        if H<4.3:
            put('Plinth',profile([(-w,0),(w,0),(w,H+k),(-w,H-k)],2.15),'dune',0,r,bot,a)
            continue
        major=(i+2*j)%5!=3 or i==0
        ap=min(w*(U(.63,.8) if major else U(.33,.48)),H*.32)
        if j==1 and i==0:ap=4.5
        b=H-ap-U(1.85,3.45)-k*.52
        b=max(.55,b)
        c=pick(['dune','lime','almond','almond','apricot'])
        arch('Arcade',a,r,bot,w,ap,b,H,k,2.14,c,14 if major else 10)
        rim(a,r+1.09,bot,ap,b,min(.59,w-ap-.05),.28,pick(['chalk','lime','ochre']),14 if major else 10,legs=major and i%3==0)
        box('Key',0,r+1.24,bot+b+ap+.31,.55,.25,.8,'lime',a)
        # End pier covers the joint shared by neighbouring facets.
        rr=radius(l)-1.35
        pw=min(1.13,w*.24)
        box('Pilaster',0,rr,bot,pw,2.55,H-k-.03,'lime',l)
        box('Foot',0,rr+.03,bot,pw+.46,2.84,1.13,'ochre',l)
        box('Abacus',0,rr,roof-k-1.34,pw+.36,2.76,.4,'chalk',l)
        if (i+2*j)%5==2 and H>10 and i!=0:
            flag(l,rr+1.32,roof-k-U(7.4,10),pw*1.32,6.9,pick(['copper','lapis','copper']))
        if not major and H>10:
            for x in [-w*.7,w*.7]:
                box('Blind',x,r+1.077,roof-6,.42,.14,1.57,'deep',a)
                box('Sill',x,r+1.12,roof-6.14,.75,.27,.17,'chalk',a)
        if H>6:
            group=f'03_Galleries/Course_{j+1:02}'
            back=r-min(6,R*.23)
            q=(back+.95)*tan(pi*(u-l))+.03
            e=min(ap*.88,q*.77)
            arch('Vault',a,back,bot,q,e,max(.65,b-.46),H-.09,k,1.58,pick(['rose','deep','clay']),10)
            if j<5 and H>10 and i%3!=0:
                box('Rib',0,back+2.9,bot,.85,5.25,H-k-.4,'clay',l)
        if H>10 and i%4!=1 and abs(t-1)>.05 and abs(t-2)>.05:
            group=f'04_City/Course_{j+1:02}'
            sign=pick([-1,1])
            t2=a+sign*.24/n
            town(t2,R-.5,bot+.38,U(3.1,4.95),U(2.95,6.3),U(2.25,3.4))
            if i%3==0:town(a-sign*.09/n,R-.98,bot+.22,2.9,U(2,3.7),2.75)
group='03_Galleries/Lightwell'
for i in range(36):
    a=1+i/8
    bot=(a-1.0625)*PITCH
    arch('Court',a,9.1,bot,4.15,2.62,13.7,PITCH+1.11,1.18,1.25,'deep',10)
note('Gate of noon. Repeated open portals on the entry axis.')
group='05_Meridian/SolarGate'
arch('Gate',0,47,0,6.35,4.05,11.5,34,0,3.5,'lapis',20)
for y,d,w,c in [(48.84, .33,.32,'gold'),(49,.31,.18,'sun'),(48.84,.28,.52,'ochre')]:
    base={'gold':4.53,'sun':4.87,'ochre':4.05}[c]
    rim(0,y,0,base,11.5,w,d,c,20,legs=True)
for rad in [5.56,6.2,9.45,13.6,18.45]:
    ang=min(1.48,5.8/rad)
    L=[(q*sin(i*ang/12),11.5+q*cos(i*ang/12)) for q,sg in [(rad,1),(rad+.17,-1)] for i in range(-12*sg,13*sg,sg)]
    put('Orbit',profile(L,.13),'sun',0,48.78)
box('Axis',0,48.87,16.54,.17,.12,17.3,'gold')
put('Helios','cyl(2.73,0.44,segs=48,axis=y)','sun',0,48.98,24.65)
put('Boss','cyl(0.24,0.56,segs=12,axis=y)','gold',0,49.05,24.65)
for s in [-1,1]:
    x=s*7.96
    box('Pylon',x,46.68,0,4.68,5.38,35.1,'lime')
    box('Quoin',x+s*1.78,49.35,0,.62,.48,35.44,'chalk')
    for y in [1.5,18.95,33.62,35.05]:
        box('Course',x,46.68,y,5.09,5.93,.45,'ochre' if y<19 else 'chalk')
    for z in [21.3,29.3]:
        box('Slot',x,49.39,z,.87,.21,2.3,'iris')
        rim(0,49.51,z,.47,2.34,.29,.23,'ochre',8,x,True)
    for n in range(4):box('Merlon',x-1.86+n*1.25,49.09,35.42,.58,.7,.8,'lime')
    box('Pillar',s*5.84,49.14,0,.65,.91,33.73,'chalk')
    box('Standard',s*7.82,49.52,4.96,1.88,.14,12,'lapis')
    box('Gold',s*7.82,49.61,5.12,.14,.08,11.84,'gold')
    town(s*.023,44.03,34.86,3.75,2.61,3.48)
box('Crest',0,47,33.56,12.2,4.2,.73,'gold')
for i in range(1,4):arch('Procession',0,38-7*i,0,5.64,3.79,11.18,18.57,0,1.45,'deep',14)
# Ruined upper sanctuary occupies the last revolution on the inner side of the route.
note('Open sanctuary with two pierced oculi and broken arcades')
group='06_Zenith/Sanctuary'
count=10
for i in range(count):
    t=5+i/count
    if t>5.5:t-=1
    z=(t-.051)*PITCH
    r=12.72
    w=(r+1.14)*tan(pi/count)+.08
    top=[117,110,108,111,106,111,110,111,114,113][i]
    h=top-z
    if i in (0,6):
        for sign in [-1,1]:
            box('SolarFin',sign*3.53,r+1.11,z,.83,.95,h+.32,'apricot',t)
            box('SolarTrim',sign*3.42,r+1.59,z+.9,.16,.15,h-1.35,'chalk',t)
        L=[(-w,0),(w,0),(w,h-.63),(.74*w,h),(.47*w,h-.21),(-.17*w,h+.14),(-w,h-.58)]
        hole=pts([(2.47*cos(j*pi/14),h-6+3.68*sin(j*pi/14)) for j in range(28)])
        put('Oculus',profile(L,2.24,',holes=['+hole+']'),'lime',0,r,z,t)
        put('Lens',profile(arc(0,h-6,2.47,14,3.68)+arc(0,h-6,2.77,14,3.98)[::-1],.28),'ochre',0,r+1.11,z,t)
    elif i in (2,7):
        box('Shard',-2,r,z,2.5,1.98,h+.54,'apricot',t)
        box('Stub',1.99,r,z,2.22,2.06,h*.5,'lime',t)
    elif h>7:
        arch('Sky',t,r,z,w,2.56,h-4.1,h,.28,2.04,'almond',14)
        rim(t,r+1.04,z,2.56,h-4.1,.28,.24,'chalk',14,legs=True)
    else:box('Ruin',0,r,z,2*w,2,h,'dune',t)
    box('Spire',0,r+.32,z,1.48,2.67,h+U(.3,2.3),'apricot',t-.05)
    box('Spine',0,r+1.51,z,.72,.59,h+U(0,.55),'lime',t-.05)
    if i in [1,3,8,9]:town(t,14.48,z+.75,3.55,3.2,2.84)
note('Faceted wind-eroded talus and processional stair')
group='00_Terrain/Scree'
for j in range(74):
    a=(j+U(-.31,.31))/74
    if min(a,1-a)<.028:continue
    r=U(50.1,53)
    x,y,h=U(2.1,5.4),U(2.8,5.6),U(2.45,6.88)
    if .03<a<.22:h*=.54
    if a>.955 or a<.045:r+=2
    if a>.77:h=min(h,2.52+(1-a)*8)
    def crag(name,x,y,h,a,r):
        sides=pick([5,6,7])
        L=[(cos(2*pi*i/sides)*x*U(.87,1.09),sin(2*pi*i/sides)*y*U(.85,1.13)) for i in range(sides)]
        M=[(x1*.86,y1*.83-.35) for x1,y1 in L]
        q=U(.32,.64)
        H=[(x1*q+.68,y1*q-.69) for x1,y1 in L]
        put(name,f'loft([(0,{pts(L)}),({f(h*.51)},{pts(M)}),({f(h)},{pts(H)})],segs=8)',pick(['earth','granite','sand','coral','plum']),0,r,-2.42,a)
    crag('Talus',x*1.18,y,h,a,r)
    if j%2 and a<.905:crag('Stone',3.7,3.15,U(1.3,3.9),a,r+3.35)
group='00_Terrain/Stair'
box('Podium',0,51,-2.42,21.4,9.32,2.76,'dune')
box('Landing',-7.55,58.46,-2.4,4.5,5.74,2.71,'lime')
for j in range(11):box('Step',0,55.66+j*.54,-2.41,11+j*.52,1.18,2.78-.222*j,'apricot' if j%2 else 'dune')
Path(__file__).resolve().parent.parent.joinpath('Babel.forma' if not LOD else 'Babel-VR.forma').write_text('\n'.join(S)+'\n')
print(N,'parts')
