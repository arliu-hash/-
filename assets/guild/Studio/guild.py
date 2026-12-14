"""Fourth Level • standing portraits. Generate self-contained Forma-Pipe sources.
All dimensions in cm. Z up, camera at Y negative. Rotations in degrees."""
from math import *
from pathlib import Path
from contextlib import contextmanager
import sys
OUT=Path(__file__).resolve().parents[1]
mobile='--mobile' in sys.argv
ink='24232a';hair='211f22';glint='474039';gold='eab84f';gilt='ffe492';brass='b87d31';bronze='80532c';steel='b8cccc';iron='546568';char='3a3f43'
ochre='edac3d';yellow='ffc752';sun='ffdc7b';amber='c87927';sand='ddbb88';cream='f9e5bb';linen='dcd7c7';slate='878b99';lilac='bdbccc';bark='61372d';leather='985332';russet='ba6734';black='342635';boot='68404a'
skinA='edaa72';skinM='bd633f';skinS='ae6c4f';silver='a4a699';white='fff5dd';jade='358b82'
def f(v):return str(round(v,4)) if abs(v)>.00005 else '0'
def xyz(*a):return ','.join(map(f,a))
def tup(a):return '('+xyz(*a)+')'
def pts(a):return '['+','.join(tup(p) for p in a)+']'
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def mul(a,b):return tuple(x*b for x in a)
def lerp(a,b,u):return add(a,mul(sub(b,a),u))
def unit(a):return mul(a,1/hypot(*a))
def ext(a,b,t):return add(b,mul(unit(sub(b,a)),t))
def ang(t):return radians(t)
def circle(r,t):return (r*sin(ang(t)),-r*cos(ang(t)))
def tr(p,a):return p[0]*cos(ang(a))-p[1]*sin(ang(a)),p[0]*sin(ang(a))+p[1]*cos(ang(a)),p[2]
def rot(a):return ' | rot'+tup(a) if any(a) else ''
def move(p):return ' | move'+tup(p) if any(p) else ''
zero=(0,0,0)
@contextmanager
# 局部坐标变换。先旋转再平移，所有位置以厘米为单位。
def frame(p=zero,yaw=0,tilt=0,roll=0):
    stack.append(rot((tilt,roll,0))+rot((0,0,yaw))+move(p))
    try:yield
    finally:stack.pop()
def group(g):
    global G
    if g!=G:S.append('\n# '+g)
    G=g
def begin():
    global S,G,stack,N
    S=['# Fourth Level  |  Forma 0.4.6  |  edit named parts or regenerate with guild.py','units("cm")']
    N=0;G='';stack=[]
def end(name):
    print(name,N)
    (OUT/(name+('-VR' if mobile else '')+'.forma')).write_text('\n'.join(S)+'\n')
def part(tag,c,m,p=zero,r=zero,smooth=0):
    global N
    N+=1
    rgb=tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
    if smooth:m+=f' | smooth(angle={smooth})'
    mat=f'mat("p{c}",color={tup(rgb)},roughness=0.8)'
    S.append(f'{tag}_{N:03} = '+m+rot(r)+move(p)+''.join(stack[::-1])+f' | {mat} | group("{G}")')
def seg(n):return max(6,round(n*.65)) if mobile else n
def loft(tag,c,rows,n=24,fold=0,k=9,phase=0,power=1,sm=58):
    # Cross sections (height,half-width,half-depth, centre x, centre y, optional fold phase).
    n=max(8,seg(n));L=[]
    # Embroidered seams and interrupted crease strokes use the same cross-sections as the cloth.
    paths=[]
    for row in rows:
        z,w,d,x,y,ph=(list(row)+[0]*3)[:6]
        def section(t):
            q=1+fold*(.68*sin(k*t+phase+ph)+.32*cos((k-2)*t+ph-1)+.19*sin((k+4)*t))
            return (x+w*q*copysign(abs(sin(t))**power,sin(t)),y-d*q*copysign(abs(cos(t))**power,cos(t)))
        if tag in ['SplitCoat','Gown','Trousers','Shirt','Tunic'] and not mobile:
            paths.append([(section(tau*j/24)[0],section(tau*j/24)[1],z) for j in range(24)])
        L.append('('+f(z)+','+pts(section(tau*i/n) for i in range(n))+')')
    part(tag,c,'loft(['+','.join(L)+f'],segs={n})',smooth=sm)
    if paths:
        color={'Gown':'bb7c27','Trousers':'848696','SplitCoat':'af6425','Tunic':'c27522','Shirt':'a09183'}[tag]
        for j in [1,3,6,8,11,14,17,20,22]:
            if tag=='Gown': lo,hi=[(0,5),(2,8),(5,11),(3,6)][j%4]
            elif tag=='SplitCoat':lo,hi=[(0,4),(2,5),(3,6)][j%3]
            elif tag=='Trousers':lo,hi=3+j%3,8
            else:lo,hi=1,4+j%2
            line=[a[j] for a in paths[lo:hi+1]]
            # Bury both ends of the thread.
            for ii in (0,-1):
                row=rows[lo if ii==0 else hi]
                center=(tuple(row)+(0,0,0))[3:5]
                line[ii]=lerp(line[ii],(*center,line[ii][2]),.08)
            wire('CreaseLine',color,line,.176 if tag!='Trousers' else .135,5)
def oval(tag,c,p,v,r=zero,n=12):
    w,d,h=v
    if mobile and n<15:
        with frame(p,r[2],r[0],r[1]):
            loft(tag,c,[(h*z,w*sqrt(1-z*z),d*sqrt(1-z*z)) for z in [-.96,-.57,0,.57,.96]],10,sm=87)
    else:part(tag,c,f'sphere(1,segs={seg(n)}) | scale'+tup(v),p,r,85)
def box(tag,c,p,v,r=zero,b=0):
    part(tag,c,'box'+tup(v)+(f' | bevel(all,{f(b)})' if b and not mobile else ''),p,r)
def slab(tag,c,P,d,y=0):
    part(tag,c,'extrude2d('+pts(P)+','+xyz(-d/2,d/2)+') | rot(90,0,0)',(0,y,0))
def axis(a,b):
    x,y,z=sub(b,a);return degrees(atan2(y,x)),degrees(atan2(hypot(x,y),z))
def rod(tag,c,a,b,r,n=12):
    yaw,tilt=axis(a,b)
    part(tag,c,f'cyl({xyz(r,dist(a,b))},segs={seg(n)},z0=0)'+rot((0,tilt,0))+rot((0,0,yaw)),a,smooth=48 if n>9 else 0)
def disk(tag,c,p,r,d,n=24):
    rod(tag,c,add(p,(0,d/2,0)),add(p,(0,-d/2,0)),r,n)
def wire(tag,c,P,r,n=6):
    part(tag,c,'tube('+pts(P)+f',r={f(r)},segs={max(4,seg(n) if not mobile else 4)})',smooth=80)
def ring(tag,c,p,r,b,n=24):
    start=[add(p,(r*cos(tau*i/n),0,r*sin(tau*i/n))) for i in range(n+1)]
    wire(tag,c,start,b)
def limb(tag,c,a,b,rows,n=14,fold=0,dep=1):
    yaw,tilt=axis(a,b)
    with frame(a,yaw,0,tilt):
        loft(tag,c,[(t*dist(a,b),r,r*dep) for t,r in rows],n,fold,6)
def band(c,a,b,u,v,r,tag='Wrap',n=16):
    rod(tag,c,lerp(a,b,u),lerp(a,b,v),r,n)
def taper(tag,c,P,R,n=10):
    for i,(a,b) in enumerate(zip(P,P[1:])):
        limb(tag,c,a,b,[(-.055,R[i]*.9),(.23,R[i]),(1.06,R[i+1])],n)
def eye(side,age):
    with frame((side*3.12,-8.61,11.96),side*21):
        oval('Eye',white,(0,-.04,0),(1.58,.48,.68),n=14)
        oval('Iris','553a29',(.02,-.461,.015),(.59,.155,.615))
        oval('Pupil',ink,(.04,-.566,.03),(.32,.077,.44))
        if not mobile:oval('Catchlight',white,(-.105,-.64,.24),(.114,.058,.114),n=8)
        wire('Lash',hair,[(-side*1.59,-.29,-.04),(-side*.76,-.52,.52),(side*.4,-.57,.67),(side*1.36,-.42,.46),(side*1.9,-.21,.54)],.137)
        wire('LowerLid','8f4939',[(-side*1.3,-.19,-.28),(0,-.46,-.61),(side*1.1,-.32,-.46),(side*1.57,-.28,.19)],.071)
        wire('Brow',hair,[(-side*1.88,-.13,1.1),(-side*.82,-.51,1.53),(side*.63,-.41,1.77),(side*1.72,-.25,1.62),(side*2.27,.44,1.19)],.36 if age else .22,8)
        if age:
            wire('Crease','763d31',[(-side*1,.17,-.89),(side*.38,-.34,-1.15),(side*1.9,.36,-.69)],.082)
def head(p,yaw,c,style,tilt=0):
    group('02_Portrait')
    with frame(p,yaw,tilt):
        old=style!='A'
        if style=='S':
            for z in [15.13,16.55]:
                wire('Furrow','8d513d',[(-3.83,-8.1,z+.27),(-2.64,-9.05,z),(0,-9.37,z-.17),(2.64,-9.05,z),(3.83,-8.1,z+.27)],.098)

        loft('Face',c,[(0,1.84,2.74,0,-5.3),(.58,3.59,4.94,0,-3.93),(2.42,5.24,6.98,0,-2.07),(4.96,6.85,8.65,0,-.51),(7.65,7.56,9.38,0,.46),(9.79,7.97,9.96,0,.77),(11.82,7.98,9.92,0,.99),(13.76,8.19,10.4,0,.88),(16.84,8.24,10.07,0,1.05),(19.9,7.54,9.39,0,1.06),(21.77,5.74,7.24,0,1.23),(23,2.6,3.6,0,.64)],36,power=.88)
        loft('Nose',c,[(6.95,.72,.87,0,-9.22),(7.54,1.52,1.93,0,-9.91),(8.48,1.22,2.33 if old else 1.97,0,-10.03),(9.35,.99,1.58,0,-9.97),(12.13,.79,1.03,0,-9.06),(13.89,1.23,.8,0,-8.88)],16)
        for s in [-1,1]:
            eye(s,old)
            oval('Nostril','82442f',(s*1.03,-10.77,7.53),(.38,.26,.16))
            oval('Ear',c,(s*7.99,.05,10.15),(1.37,1.86,2.65),(9,s*7,0))
            wire('Auricle','a35e45',[(s*9.03,-.28,8.8),(s*9.29,.74,10.46),(s*9.02,.41,11.61),(s*8.97,-.67,11.4),(s*9.15,-.85,10.43)],.26)
        oval('Lip','c2664b' if not old else '87462f',(0,-9.08,4.61),(1.79,.54,.48))
        wire('Mouth','67312a',[(-2.22,-8.85,5.03),(-1.01,-9.48,5.19),(0,-9.55,5.1),(1.05,-9.48,5.19),(2.22,-8.85,5.02)],.147)
        if old:
            beard='646961' if style=='S' else '514333'
            loft('Beard',beard,[(-3.2,1.16,1.64,0,-8.15),(-1.84,3.46,3.64,0,-6.99),(.35,5.3,5.3,0,-5.53),(2.31,6.36,6.62,0,-3.65),(3.84,6.99,7.58,0,-1.88)],28,.066)
            for s in [-1,1]:
                if style=='S':
                    taper('Moustache','433a34',[(s*2.82,-9.14,5.48),(s*4.22,-9.83,5.16),(s*4.64,-10.11,4.28),(s*4.51,-10.21,3.78)],[.63,.59,.33,.08])
                taper('Whisker','3b3930',[(s*.1,-9.7,6.16),(s*1.76,-9.46,6),(s*3.27,-9.05,5.06),(s*3.84,-9.3,4.23)],[.49,.83,.64,.12])
                taper('Sideburn',beard,[(s*7.45,-2.1,12.45),(s*7.33,-2.8,7.14),(s*6.01,-4.25,3.56),(s*4.44,-6.43,.13)],[.71,1.41,1.83,1.04])
            for j in range(-3,4):
                x=j*1.21
                wire('Fleck','878678',[(x,-8.98+x*x*.105,3.15),(x*.91,-10.83+x*x*.099,.01),(x*.58,-10.23+x*x*.079,-1.98+.083*x*x)],.107)
        group('03_Headdress')
        if style=='A':
            oval('Chignon',hair,(0,8.11,14.1),(8.15,6.6,9.24),n=20)
            loft('Hair',hair,[(14.03,8.6,10.46,0,1.44),(16.82,9.05,11.45,0,1.39),(20.45,8.73,10.92,0,1.24),(22.43,7.07,9.21,0,1.32),(23.97,4.73,6.68,0,1.52),(24.64,1.97,3.11,0,1.82)],32,.013)
            for s in [-1,1]:
                taper('Temple',hair,[(s*5.82,-6.31,15.48),(s*7.47,-3.09,14.14),(s*7.8,-2.5,10.14)],[1.57,1.18,.14])
                for j in range(4):
                    wire('Sweep',glint,[(s*(1.2+j),-8.33,21.76-j*.42),(s*(6.11+j*.52),-3.37,22.43-j*.95),(s*(5.5+j*.48),6.69,21.91-j*.83),(s*3.1,13.47,14.1-j*.42)],.113)
                disk('Stud',gold,(s*8.74,-1.12,8.64),.63,.53,10)
            with frame((0,0,16.96),0,-6):
                loft('Band',sun,[(-1.82,9.24,12.27,0,1.64),(-1.19,9.58,12.45,0,1.64),(1.55,9.45,12.33,0,1.64),(1.9,9.21,12.15,0,1.64)],32)
                loft('Braid',cream,[(-.69,9.64,12.56,0,1.64),(-.21,9.65,12.55,0,1.64)],32)
            for s in [-1,1]:
                wire('Ribbon',sun,[(s*8.92,1.83,16.55),(s*7.73,8.55,15.51),(s*5.72,12.77,14.68),(0,14.61,12.99)],1.24,8)
            oval('Tie',gold,(0,14,11.18),(2.67,2.2,2.9))
            taper('Tail',hair,[(0,14.96,11.12),(0,18.75,7.98),(-1,21.95,2.13),(-3,22.7,-1.82)],[1.87,3.06,1.95,.17])
            for j in [-2,0,2]:wire('Tress',glint,[(j,15,11),(j,20.9,8.12),(j-1,23.85,3.45),(j-2,24,-.54+j*.61)],.29)
        elif style=='M':
            oval('Turban',linen,(0,3.2,18.53),(10.23,13.28,8.25),n=24)
            for i in range(4):
                with frame((0,1.33,15.86+i*1.68),0,-17,(-1)**i*8):
                    loft('Fold',cream if i==1 else linen,[(-1.69,9.51-i*.28,12.28-i*.38),(-.71,10.45-i*.27,13.08-i*.38),(.83,10.39-i*.28,12.98-i*.38),(1.84,9.7-i*.24,12.23-i*.3)],28)
            taper('Veil',linen,[(0,11.2,14.4),(0,11.78,7.65),(1,12.7,-3.63),(2,15.47,-6.77)],[3.7,4.85,4.2,2.46])
        else:
            oval('Hair',hair,(0,6.95,16.03),(8.52,6.54,7.75),n=20)
            for s in [-1,1]:
                oval('Temple',glint,(s*7.42,1.56,15.94),(1.75,5.56,4.2),(-12,0,0))
                for j in range(4):
                    wire('Grey','777566',[(s*8.43,-2,15+j*.59),(s*9.18,1.47,14.38+j*.62),(s*8.15,5.31,13.89+j*.58)],.115)
            with frame((0,4.23,21.51),0,-15):
                loft('Cap',lilac,[(-2.32,8.63,9.04),(-1.54,8.92,9.56),(.89,8.26,9.14),(2.67,6.4,7.31),(3.62,3.81,4.5)],24)
                loft('Hem',slate,[(-2.34,8.82,9.26),(-1.71,9.13,9.69)],24)
def shoes(x,y,a,kind):
    c={'A':sand,'M':'8b7954','S':boot}[kind]
    with frame((x,y,0),a):
        loft('Sole',bark if kind!='S' else char,[(0,5.67,13.6,0,-6.31),(1.39,5.87,13.87,0,-6.31)],20,power=.78)
        loft('Shoe',c,[(1.2,5.85,13.81,0,-6.25),(2.9,5.62,13.52,0,-6.06),(4.49,5.3,11.56,0,-4.33),(6.26,5.07,8.38,0,-1.4),(9.29,4.92,5.37),(11.44,4.32,4.71)],20,power=.83)
        for j in range(3):
            yy=-6.3-j*2.43
            wire('Lace',cream if kind=='A' else bark,[(-4.24,yy,4.51-j*.32),(-3.34,yy,6.68-j*.74),(0,yy-.65,8.91-j*1.13),(3.34,yy,6.68-j*.74),(4.24,yy,4.51-j*.32)],.39)
        if kind!='S':
            for i in range(4 if kind=='M' else 2):
                with frame((0,0,9.14+i*2.55),0,(-1)**i*8,5):
                    loft('Gaiter',c if i%2==0 else ('ceb287' if kind=='A' else 'a78f60'),[(-2,5.2,5.8),(.2,5.86,6.13),(1.67,5.58,5.5)],16,.042,5)
def collar(z,r,c,dx=0,dy=0):
    with frame((dx,dy,z),0,8):
        loft('Cowl',c,[(-3,r+1,r+1.5),(0,r+2,r+2),(2.91,r,r+.32)],26,.03)
def belt(r,d,z,c=bark,h=5):
    loft('Belt',c,[(z-h*.5,r,d),(z+h*.5,r,d)],32)
    box('Buckle',gold,(0,-d-.42,z),(6,1.22,h+.28),b=.36)
    box('BuckleWell',bark,(0,-d-1.1,z),(4.17,.36,h-.97))
    box('BuckleTongue',gilt,(.85,-d-1.33,z),(3.74,.37,.55))
def fist(p,c,rz=0,rx=0,ry=0):
    with frame(p,rz,rx,ry):
        oval('Palm',c,(0,.57,.68),(4.23,2.09,4.33),n=14)
        for j in range(4):
            x=(j-1.5)*1.91;z=1.73-abs(j-1.28)*.47
            wire('Finger',c,[(x,.46,z),(x,.67,-1.98),(x,-.56,-3.47),(x,-2.57,-2.96),(x,-3.23,-1.47)],.985,8)
        wire('Thumb',c,[(-3.29,.42,2.81),(-4.15,-1.96,1.39),(-2.18,-3.1,.2),(-.89,-3.23,-.74)],1.28,9)
def arm(a,b,w,c,thick,wrap=False):
    limb('Biceps',c,a,b,[(-.09,thick*.6),(.03,thick),(.34,thick*1.04),(.68,thick*.89),(1.06,thick*.73)],18)
    oval('Elbow',c,b,(thick*.79,)*3)
    limb('Forearm',c,b,w,[(-.04,thick*.63),(.16,thick*.84),(.37,thick*.79),(.77,thick*.54),(1.11,thick*.44)],18)
    if wrap:
        for j in range(7):
            u=.19+j*.116; r=thick*(.93-.064*j)
            band('c5c899' if j%2 else 'efe3b6',b,w,u,u+.13,r)
            band('779384',b,w,u,u+.021,r+.035)
def stud(p,r=1):
    disk('Rivet',bronze,p,r,.6,12)
    disk('Pin',gilt,add(p,(0,-.37,0)),r*.61,.44,10)
# 机械工匠。支臂端点须与背架、量尺相接。
def artisan():
    begin();group('00_Figure')
    for s in [-1,1]:
        x=s*17;y=s*6
        shoes(x,y,6 if s<0 else 72,'A')
        limb('Shin',skinA,(x,y,8),(s*16.1,y,42),[(0,3.15),(.63,3.99),(1,3.95)])
        loft('Trousers','b9b9b9',[(27,4.56,5.11,x,y),(31,5.69,5.42,x,y),(33,5.29,5,x,y),(36,6.69,6.31,x,y),(39,5.66,6.23,x,y),(43,6.28,6.29,x*.93,y),(46,7.51,7.1,x*.91,y),(50,6.32,6.75,x*.86,y),(56,7.73,7.54,x*.84,y),(74,8.15,8.93,x*.61,y*.88),(92,9.23,10.24,x*.41,y*.78),(102,8.25,9.21,x*.38,y*.78)],24,.063,7)
        for j in range(2):
            with frame((x,y,29.31+j*6.86),0,4,(-1)**j*8):
                loft('Cuff',linen if j==0 else slate,[(-2.24,5.09+j*1.17,5.72+j*.85),(1.21,5.74+j,6.19+j*.48)],16,.043)
    limb('Neck',skinA,(-3,0,140),(3,0,161),[(0,7.42),(.49,5.61),(1,5.44)])
    head((3,-.36,153),70,skinA,'A',4)
    group('01_Garments')
    with frame(yaw=44):
        loft('Shirt',linen,[(97,12,9),(106,13.51,10),(110,15.55,10.88),(114,14.79,10.73),(122,15.53,11.71),(133,17.1,12.13),(140,18.22,10.42),(145,14.53,8.7),(148,6.88,6.24)],32,.069,11)
        for s in [-1,1]:
            oval('Sleeve',linen,(s*16.54,0,137.88),(6.91,7.47,8.07),(0,s*26,0))
        collar(145,7.01,cream)
        # Curved apron sections follow the waist and chest.
        for z0,z1 in [(32,106),(102,144)]:
            L=[]
            for j in range(9):
                t=j/8; z=z0+(z1-z0)*t;w=17.8-4*t if z0==32 else 12.83-4.3*t
                line=[]
                for k in range(25):
                    v=k/12-1
                    yy=-14.29+5.9*v*v+(1.15-.55*t)*sin(v*13+t*2)
                    if z0==32:yy-=2.4*(1-t)
                    else:yy+=3.44*t**6
                    line.append((w*v,yy,z+.63*cos(v*10)*(1-t)))
                L.append(pts(line))
            part('Apron',yellow,'sheet(['+','.join(L)+'],t=0.79)',smooth=47)
        for k in [2,6,10,16,20,23]:
            v=k/12-1
            line=[]
            for j in range(8):
                t=j/8
                line.append(((17.8-4*t)*v,-14.29+5.9*v*v+(1.15-.55*t)*sin(v*13+t*2)-2.4*(1-t)-(.31 if j not in (0,7) else .08),32+74*t+.63*cos(v*10)*(1-t)))
            wire('ApronPleat','bf812d',line,.161,5)
        for x in [-1,1]:
            wire('Binding',amber,[(x*17.8,-10.9,32),(x*15.9,-10.11,67),(x*13.91,-8.64,102)],.42)
            wire('Strap',bark,[(x*7.1,-12.4,141),(x*9.3,-7.53,146.69),(x*9.54,1.4,147.8),(x*9.3,9,141)],1.28)
        for s in [-1,1]:
            stud((s*7.25,-12.98,141),1.33)
        group('04_Equipment')
        belt(16.1,15.02,104,leather)
        for i,a in enumerate([-76,-50,-22,21,46,71]):
            with frame(yaw=a):
                box('Pouch',leather,(0,-15.73,99),(5.89,4.21,9.78),b=.77)
                box('Flap',russet,(0,-18.06,100.91),(5.91,.94,4.23),b=.34)
                stud((0,-18.69,99.87),.93)
                box('Loop',bark,(0,-16.61,104.72),(2.14,1.31,4.48))
                if i in [0,2,4]:
                    rod('Handle',iron,(0,-16.1,96),(1,-16.52,86),.58)
                    disk('Key',brass,(1,-16.55,86),1.25,1.05,10)
    group('00_Figure')
    arm((-13.1,-12,137),(-28.33,-16,117),(-9,-20,106),skinA,4.93,True)
    oval('Palm',skinA,(-5.16,-20.31,105.83),(5.18,2.06,3.61))
    for j in range(4):
        wire('Digit',skinA,[(-4,-21,103.61+j*1.47),(1,-21.42,103.64+j*1.49),(4.57-abs(j-1.5),-20.53,102.62+j*1.49)],.801)
    wire('Thumb',skinA,[(-7,-20,107),(-4,-21,110),(1,-20,110)],1)
    arm((12,11.5,137),(20.21,10.32,116.83),(29.57,6.7,140.69),skinA,4.91,True)
    fist((30,6.15,144.96),skinA,12,5,172)
    group('05_Tools')
    rod('Caliper',brass,(27.33,4.45,145),(24.31,3.48,151),.53)
    ring('Lens',iron,(23.7,3.36,151.78),1.38,.38,16)
    group('04_Equipment')
    oval('Pack',bark,(-12.8,10.5,131.41),(9.81,7.6,16.88),(0,9,34))
    wire('Sling',bark,[(-7,10,118),(-16,-7,123),(-18,-15,139),(-13,-10,146),(-11,3,145),(-11,10,139)],1.77)
    with frame((-12.8,10.5,131.41),yaw=-136):
        disk('Ratchet',bronze,(0,-6.98,0),7.14,3.82)
        disk('Housing',brass,(0,-9.03,0),6.61,1.04)
        disk('Ratchet',bark,(0,-9.63,0),4.66,1.04)
        stud((0,-10.34,0),2.19)
        for j in range(8):
            x,y=circle(5.49,j*45)
            stud((x,-9.59,y),.63)
        for s in [-1,1]:
            wire('BackRib',brass,[(s*4,-4,12),(s*5,-6,7),(s*4.6,-6,-6),(s*3,-3.4,-13)],.63)
    wire('Hanger',leather,[(-10,12,127),(-11,14,118),(-9,13,105)],1.51)
    disk('Shoulder',bark,(-16.13,-13,141),5.29,3.1)
    stud((-16.13,-14.67,141),2.15)
    for j,(p,q,v) in enumerate([((-18,7,141),(-34,6,152),(-46,4,161)),((-19,5,133),(-37,1,126),(-53,0,118)),((-17,10,120),(-31,9,102),(-40,6,85)),((-7,14,140),(10,19,149),(23,9,152)),((-10.31,11.45,120.23),(12,18,103),(23,17,82))]):
        for u in [p,q,v]:
            oval('Bearing',bronze,u,(2.03,1.87,2.03),n=10)
            stud(add(u,(0,-1.76,0)),1.14)
        for u,w in [(p,q),(q,v)]:
            rod('Spar',bark,u,w,1.05)
            rod('BrightEdge',brass,add(u,(0,-.91,0)),add(w,(0,-.91,0)),.23,6)
            for t in [.09,.84]:band(gold,u,w,t,t+.058,1.26)
        for s in [-1,1]:
            e=ext(q,v,3.21)
            wire('Pincer',iron,[v,add(e,(0,0,s*1.37)),add(ext(q,v,4.25),(0,0,s*.64))],.44)
    group('05_Tools')
    with frame((23,17,82),0,0,-17):
        box('Rule',sand,(10.1,0,0),(33,1.51,2.91),b=.23)
        for i in range(16):box('Graduation',bronze,(-5+i*2,-.81,.87),(.18,.16,1 if i%4 else 1.91))
    end('Artisan')
artisan()
# 石匠背对参考相机，机械臂朝向画面左侧。
def mason():
    begin();group('00_Figure')
    for s in [-1,1]:
        shoes(s*22,0,180-s*44,'M')
        loft('Leg','947753',[(13,5.11,5.56,s*22,0),(32,7.43,8.1,s*21.3,0),(61,8.63,9.38,s*16.79,0),(88,9.74,10.53,s*10.23,0)],18)
        a=(s*20,1,134);b=(s*30,-13 if s<0 else -2,108);w=(s*37,-25 if s<0 else -5,86)
        arm(a,b,w,skinM,6.76)
        fist((s*37.96,-26 if s<0 else -5,81.69),skinM,7,3,s*10)
    limb('Neck',skinM,(0,1,146),(-4,0,171),[(0,10.34),(.76,7.12),(1,6.34)],18)
    head((-4,.2,158),-103,skinM,'M',8)
    group('01_Garments')
    for s in [-1,1]:
        loft('SplitCoat',ochre,[(19,12.63,13.64,s*15.54,0,1.1),(21,12.7,13.53,s*15.51,0,1.21),(42,12.22,13.6,s*14.41,0,.61),(64,12.61,14.42,s*12.53,0,0),(82,12.17,14.36,s*10.49,0,.92),(102,9.81,12.94,s*8.01,0,1.68),(118,8.28,10.57,s*7.85,0,.17)],36,.098,8,phase=s*.9)
        loft('Band',amber,[(19.04,12.75,13.76,s*15.54,0,1.1),(20.18,12.77,13.7,s*15.52,0,1.18)],36,.097,8,phase=s*.9)
        wire('Border',amber,[(s*3.06,-4,19.33),(s*3.01,-6.7,41.74),(s*2.29,-9.55,61.11),(s*.43,-11.88,86.11)],.43)
    loft('Tunic',ochre,[(97,13.1,8.49),(110,16.61,12.93),(116,18.66,14.51),(121,20.75,15.32),(135,23.44,15.21),(146,23.82,13.62),(151,17.82,12.84),(155,8.1,8.55)],32,.064,9)
    for s in [-1,1]:
        a=(s*17,0,145);b=(s*27.33,-1,122.63)
        limb('Sleeve',ochre,a,b,[(-.14,6.22),(.17,10.79),(.39,10.87),(.88,9.92),(1,10.33)],26,.082)
        band(amber,a,b,.96,1.01,10.53,'Hem',24)
        band(sun,a,b,.9,.927,10.49,'Piping',24)
    collar(153,10.46,amber)
    collar(155,8.43,ochre)
    group('04_Equipment')
    belt(18.36,14.43,114,bark,5.68)
    # Twin leather baldrics run over the shoulders and meet on both sides.
    for s in [-1,1]:
        path=[(s*14,12,116),(s*8.6,14.74,134),(s*11.68,11.57,146),(s*12,4.72,152.5),(s*12,-6,151.7),(s*11,-13,145),(s*7.12,-15.46,130),(s*2.5,-14.77,115)]
        wire('Harness',bark,path,2.46,10)
        wire('Strap',leather,[(x,y-.52,z+.28) for x,y,z in path],2.19,10)
        box('Latch',brass,(s*9,-16.04,134),(5.4,2.63,3.56),(0,s*18,0),.42)
    slab('Yoke',leather,[(-16,112),(-11,119),(-6,131),(-4,142),(4,142),(6,131),(12,119),(16,112),(0,115)],3.21,-15.81)
    for x in [-9,0,9]:stud((x,-17.53,116),.95)
    slab('Crossbeam',gold,[(-36,145),(-33,159),(-18,154),(-1,151),(21,151),(32,155),(34,144),(15,141),(-1,142),(-24,144)],6.33,-16.64)
    for s in [-1,1]:
        wire('Rail',brass,[(s*1,-19.87,143),(s*16,-19.87,142.49),(s*30,-19.87,145.5)],.41)
    box('Anchor',leather,(0,-19.81,144),(4.75,2.25,11.89),b=.64)
    stud((0,-21.14,147),1.29)
    def wheel(x,y,z,R,col):
        disk('Drum',char,(x,y+1.28,z),R+.4,6.84,32)
        disk('Flange',bronze,(x,y-2,z),R+.44,1.71,32)
        disk('Reel',col,(x,y-3.38,z),R,2.08,36)
        ring('Lip',iron if col==steel else brass,(x,y-4.47,z),R-.72,.39,32)
        disk('Spindle',cream,(x,y-4.61,z),R*.29,.91)
        disk('Axle',iron,(x,y-5.28,z),R*.21,.74,12)
        stud((x,y-5.88,z),1.26)
        for j in range(6):
            v=tau*j/6
            disk('Bolt',brass,(x+(R-1.89)*cos(v),y-4.49,z+(R-1.89)*sin(v)),.38,.39,8)
    wheel(30.79,-17.17,147.5,11.96,gold)
    group('05_Tools')
    # Offset exoskeleton with a shoulder clutch and three articulated fingers.
    wheels=[(-37.16,166,12.24),(-42.4,138.69,11.32),(-46.68,112.8,10.52),(-48.57,87.61,9.41)]
    for (x,z,r),(u,v,t) in zip(wheels,wheels[1:]):
        slab('Carriage',gold,[(x-r-2.75,z+3.8),(x+r+2.52,z-2.45),(u+t+2.15,v-7.36),(u-t-2.36,v-6.56)],7.69,-9.13)
        for s in [-1,1]:
            a=(x+(r+2.1)*s,-13.25,z);b=(u+(t+1.71)*s,-13.25,v)
            rod('Brace',brass,a,b,.86)
            for h in [.23,.84]:stud(lerp(a,b,h),.84)
    for x,z,r in wheels:
        wheel(x,-15,z,r,steel)
        with frame((x,-5.54,z),180):
            disk('RearDrum',brass,(0,.24,0),r*.8,2.47)
            disk('RearInset',bark,(0,-1.07,0),r*.66,1.04)
            disk('RearHub',iron,(0,-1.8,0),r*.53,1.1,12)
            ring('RearRim',sand,(0,-2.44,0),r*.44,.41)
            stud((0,-2.49,0),r*.24)
    for s in [-1,1]:
        line=[(x+s*(r+.82),-4.91,z-1.6) for x,z,r in wheels]
        wire('Reinforcement',bronze,line,.84)
        for x,y,z in line:disk('Bolt',gilt,(x,y,z),1.08,1.82,8)
    for j in [0,1]:
        x,z,r=wheels[j][:3]
        rod('Feed',brass,(x,-4.61,z-6),(wheels[j+1][0],-4.61,wheels[j+1][1]+6),.64)
    with frame((0,0,0),180):
        box('Bib',bark,(0,-14.35,133.2),(17.69,2.8,5.03),b=.61)
        disk('Medal',brass,(0,-16.31,133.2),4.17,1.62)
        stud((0,-17.24,133.2),2.66)
        for s in [-1,1]:
            wire('BeltTie',bark,[(s*11.7,-13.4,118),(s*10.01,-13.7,114.46),(s*7,-13.02,106.3)],1.61)
    disk('Clutch',brass,(30.79,-11.42,147.5),6.55,5.16)
    disk('ClutchPin',iron,(30.79,-8.91,147.5),3.34,1.36,12)
    for p,q in [((-37.16,166),(-28.6,147.48)),((-28.6,147.48),(-42.4,138.69)),((-42.4,138.69),(-46.68,112.8)),((-46.68,112.8),(-48.57,87.61))]:
        rod('Link',sand,(p[0],-21.9,p[1]),(q[0],-21.9,q[1]),.67)
    stud((-28.6,-22,147.48),1.67)
    box('Wrist',gold,(-48.45,-10,74.13),(19.9,9.81,13.66),b=1.39)
    box('Bridle',brass,(-48.45,-10,68.26),(20.39,10.33,2.27),b=.52)
    for j in [-1,0,1]:
        box('Carpal',brass,(-48.45+j*6.41,-15.01,73.45),(3.64,.78,6.21),b=.29)
        stud((-48.45+j*6.41,-15.5,74.5),.88)
        x=-48.45+j*6.41
        ps=[(x,-10,68.16),(x,-10.41,57.64),(x+j*.69,-11.43,42.71),(x+j*.52,-9.3,30.22)]
        for k,(a,b) in enumerate(zip(ps,ps[1:])):
            limb('Phalanx',gold,a,b,[(0,2.2),(.24,2.34),(.8,1.98),(1,1.83 if k<2 else .86)],8)
            rod('Piston',iron,add(a,(0,-2.17,0)),add(b,(0,-1.61,0)),.4)
            disk('Knuckle',bronze,a,2.63,5.47,12)
            stud(add(a,(0,-2.93,0)),1.41)
            band(brass,a,b,.19,.26,2.46)
    taper('Opposer',brass,[(-56,-8,68),(-61,-6,56),(-61,-4,43),(-57,-3,35)],[2.65,2.54,2.1,.81])
    for s in [-1,1]:
        with frame((s*37.96,-27.52 if s<0 else -6.52,80.64),0,0,16 if s<0 else 12):
            rod('Haft','886b41',(-14,0,0),(14,0,0),1.42)
            rod('Grip',sand,(-4,0,0),(4,0,0),1.51)
            if s<0:
                box('Mallet',iron,(-12.31,0,0),(6.72,6.74,15.41),b=.73)
                for h in [-1,1]:box('Face',silver,(-12.31,0,h*7.57),(7.16,7.04,1.76),b=.43)
                stud((-12.31,-3.57,0),1.94)
            else:
                slab('Chisel',steel,[(-15.11,-3.3),(-8.1,-1.69),(-6,1.6),(-15.11,3.3)],3.11)
                rod('Socket',iron,(-10,0,0),(-6,0,0),2.12)
    end('Mason')
mason()
# 记录测量员。调整双手时同步调整记录板、笔和袖口。
def scribe():
    begin();group('00_Figure')
    for s in [-1,1]:
        y=-s*8
        shoes(9*s,y,-46+s*28,'S')
        limb('Hose','5c3940',(9*s,y,6),(7*s,y*.6,43),[(0,3.12),(.29,3.41),(.7,4.82),(1,5.09)])
    limb('Neck',skinS,(0,0,148),(-12,-2,166),[(0,7.41),(.56,5.72),(1,6.03)])
    head((-12,-2,160),-71,skinS,'S',16)
    group('01_Garments')
    with frame(yaw=-44):
        loft('Gown','efb846',[(27,24.44,18.91,0,0,.42),(29,24.39,18.71,0,0,.44),(48,22.47,18.23,0,0,.28),(75,19.34,16.29,0,0,.05),(98,16.55,13.61,0,0,.34),(109,14.71,12.71,0,0,.54),(114,16.89,13.62,0,0,1.43),(120,16.32,13.93,0,0,2.41),(140,18.61,12.05,0,-.88,1.42),(149,18.44,11.61,0,-1.44,.99),(154,13.27,9.55,0,-2,.3),(156,8.76,7.44,0,-3,.19)],48,.069,12,phase=.43)
        loft('Hem',gold,[(27,24.53,19.02,0,0,.42),(28.13,24.56,18.99,0,0,.43)],48,.069,12,phase=.43)
        for j in [-1,1]:
            wire('Piping',amber,[(j*5.82,-18.19,27),(j*4.23,-17.4,56),(j*3.43,-16.89,76),(j*2.38,-11.96,108)],.29)
        belt(16.42,13.89,110,bark,2.89)
        with frame((0,-3.41,153),0,11):
            collar(0,9.03,lilac)
            collar(2.49,7.83,linen)
            slab('Collar',lilac,[(-10,1),(0,-11),(10,1),(0,-2)],2.18,-11.73)
    # Loose bell sleeves follow the elbow before gathering into linen cuffs.
    for s in [-1,1]:
        a=(13*s,-12*s,146); b=(14*s,-15*s,115.3); w=(-14 if s==1 else -28, -21 if s==1 else 6, 128 if s==1 else 132)
        limb('GreatSleeve',gold,a,b,[(-.2,3.82),(-.04,8.68),(.23,9.99),(.69,10.81),(.94,10.01),(1.04,7.26)],28,.081)
        limb('Drape',gold,b,w,[(-.17,6.12),(-.079,9.75),(.15,11.67),(.54,12.06),(.81,11.47)],32,.1)
        band(amber,b,w,.793,.824,11.92,'Edge',32)
        band('855438',b,w,.824,.831,11.33,'Lining',32)
        limb('Undersleeve',lilac,b,w,[(.48,6.33),(.82,5.89),(.94,4.95),(1.08,4.08)],18,.061)
        band(slate,b,w,.925,.96,5.09)
        band(linen,b,w,1.01,1.07,4.68)
    group('00_Figure')
    # Near hand writes, far hand supports the board.
    taper('Palm',skinS,[(-13,-21,127.83),(-18,-21.75,129.15),(-22.46,-21.44,131.3)],[2.92,3.49,2.81])
    for j in range(4):
        z=127.93+j*1.51
        wire('Digit',skinS,[(-19.5,-22.61,z-1),(-23.6,-23,z+.77),(-25.83-j*.41,-22,z+.42),(-26.36-j*.41,-20.44,z-.46)],.91,8)
    wire('Thumb',skinS,[(-18.41,-20.44,130),(-23.76,-19.14,134.39),(-26.56,-20.11,134.22)],1.18,8)
    oval('Palm',skinS,(-31,5.01,134),(5.86,2.94,3.54),(0,19,0))
    for j in range(4):
        y=2+j*1.64
        wire('Digit',skinS,[(-32,y,133),(-37.5,y,136),(-40.4,y,139.45),(-39.1,y,141.67)],1.01,8)
    wire('Thumb',skinS,[(-30,3,134),(-30.33,1.14,138),(-34.61,.24,140)],1.18,9)
    group('05_Tools')
    with frame((-34.09,-5.3,138.21),16,6,22):
        box('Tablet',bark,(0,0,0),(17.44,24.13,1.13),b=.41)
        box('Ledger',cream,(0,0,.61),(15.91,22.61,.36),b=.13)
        for j in range(9):
            y=-8+j*1.79
            if j%3==0:box('Grid',brass,(0,y,.83),(14,.087,.1))
            for i in range(3):
                box('Record',iron,(-5.25+i*4.78,y+.53,.84),(1.21+.54*((j+i)%4),.23,.12))
        box('Clasp',brass,(0,11.68,1.01),(6,1.41,1.16),b=.22)
    pen1=(-21,-19.55,128);pen2=(-35.74,-15.03,146.51)
    rod('Stylus',gilt,pen1,pen2,.48,10)
    band(iron,pen1,pen2,.41,.56,.59)
    limb('Nib',gold,pen2,ext(pen1,pen2,3.81),[(0,.43),(.34,.92),(1,.09)],8)
    group('04_Equipment')
    with frame((0,-18.72,96.48),-11,6):
        wire('Hanger',bark,[(9,11,14),(9.64,.29,9.76),(6.71,-2,2.61)],1.38)
        slab('SurveyFrame','c49339',[(-3,5.53),(8.68,5.53),(10.31,2.36),(7.52,-2.71),(3.62,-4.77),(5.81,-14.81),(-.72,-19.21),(-2.67,-16.26)],3.29)
        disk('Dial',brass,(-5,-1.63,7.29),5.22,2.55)
        disk('Enamel',white,(-5,-3.02,7.29),4.23,.64)
        ring('Ring',gilt,(-5,-3.36,7.29),4.21,.34)
        for j in range(12):
            a=j*pi/6
            box('Mark',iron,(-5+3.36*sin(a),-3.36,7.29+3.36*cos(a)),(.18,.14,.66),(0,j*30,0))
        wire('Needle',bark,[(-6.41,-3.46,5.98),(-5,-3.53,7.29),(-3.31,-3.58,9.46)],.18)
        stud((-5,-3.58,7.29),.54)
        for u in [(-.17,-1.82,3.71),(6.11,-1.82,2.64),(.39,-1.82,-5.2),(1.19,-1.82,-14.27)]:stud(u,.97)
        with frame((1,-3,-.51),0,0,-8):
            rod('Telescope',bronze,(-6,0,0),(27,0,0),1.39)
            rod('Tube',gold,(10,0,0),(25.39,0,0),1.13)
            for x in [-5.22,-3.76,2.41,9.89,20.48,24.83,27.13]:
                rod('Ferrule',gilt,(x-.49,0,0),(x+.49,0,0),1.74,16)
            rod('Glass',jade,(27.54,0,0),(27.71,0,0),1.26,16)
            box('Rail',gold,(8,-1.48,-1.91),(17,.8,1.49),b=.31)
            disk('Pivot',brass,(1,-1.61,-.38),2.47,2.46)
            stud((1,-3,-.38),1.03)
    end('Surveyor')
scribe()
