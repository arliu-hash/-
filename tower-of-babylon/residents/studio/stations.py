"""Six elevations in design/IV-parts.svg and VI-parts.svg. Keep moving parts separate."""
from forma import *
from pack import build
C.update(lapis='294775',mint='2a9e9e',peach='ffb284',leaf='4f976a',aqua='a0fbed',earth='683e45',limestone='f6dca8')
def finish(name):
    save(name)
    out='../level04-garden-v2' if name.startswith('IV') else '../level06-observatory'
    build([(name,0)],Path(out+'/src/life/'+name+'.glb'))

setgrp('Body')
lathe('Foot','mint',(0,0,0),[(28,0),(28,4),(19,8),(8,15),(6,32),(16,38),(22,41)],18)
for z,r in [(4,28),(9,18),(15,9),(32,8),(37,17)]:disc('Fillet','gold',(0,0,z),r,2)
lathe('Offering','brass',(0,0,0),[(18,37),(30,41),(34,47),(31,48),(29,44),(18,41)],24)
disc('Seed','flax',(0,0,43),28,1.8,'z',24)
hoop('Rim','rivet',(0,0,47),33,33,1.1,n=24)
for i in range(17):
    a=i*2.4;r=24*sqrt(i/17)
    ball('Corn','sun' if i%3 else 'ochre',(r*cos(a),r*sin(a),44.5),2.7,1.27,1.55,6,(0,0,i*33),4)
finish('IV-Grain')

setgrp('Body')
loft('Cachepot','clay',[(0,0,0,48,16),(8,0,0,50,17),(33,0,0,53,22)],16,power=.29)
for h,r,c in [(6,51,'brass'),(10,51,'mint'),(28,54,'bronze'),(32,55,'flax')]:
    loft('Lip',c,[(h-1.6,0,0,r,r-31),(h+1.6,0,0,r,r-31)],16,power=.26)
loft('Humus','earth',[(33,0,0,52,20),(35,0,0,49,17)],16,power=.26)
for i in range(7):
    block('Tile','lemon',((i-3)*12,20.3,19),6,1.8,6,(0,45,0))
for i,x in enumerate([-37,-15,11,33]):
    h=[32,46,29,37][i]
    f=4*(-1)**i
    arc('Shoot','leaf',[(x,f,34),(x+10,f+3,h*.5+32),(x-4,f,34+h)],1.16,.49,6,7)
    for k in range(4):
        a=k*2.48+i
        def leaf(u,v):
            r=19*u
            b=(.14+sin(pi*u))*5*(v-.5)*2
            return x+3+r*sin(a)-b*cos(a),f+r*cos(a)+b*sin(a),39+k*h*.179+10*sin(2.38*u)+abs(b)*.33
        panel('Leaf','leaf' if k%2 else 'grass',leaf,5,3,.48)
    ball('Bud','beak',(x-4,f,35+h),4,3.8,6.4,8,k=5)
    disc('Pistil','sun',(x-4,f,41+h),1.7,2.3,n=8)
finish('IV-Nursery')

def wheel(x,f,h,r,n,tooth=True):
    for offset,col in ((0,'bronze'),(1,'gold')):
        hoop('Wheel',col,(x,f+offset,h),r,r,r*.094,axis='y',n=24,k=5)
    disc('Axis','brass',(x,f,h),r*.233,10,'y')
    disc('Hub','lapis',(x,f+5,h),r*.158,2.3,'y',10)
    for k in range(n):
        a=360*k/n;t=radians(a)
        if not tooth or k%2==0:rod('Spoke','brass',(x,f,h),(x+r*sin(t),f,h+r*cos(t)),r*.055,6)
        block('Tooth','gold' if tooth else 'mint',(x+r*1.11*sin(t),f,h+r*1.11*cos(t)),r*.23,5 if tooth else 12,r*.22,(0,a,0))
setgrp('Body')
block('Tank','mint',(0,0,9),98,53,18,e=3)
block('Basin','pool',(0,0,18),94,49,1.5,e=.48)
for y in (-26,26):
    block('Lip','gold',(0,y,19),102,3,4,e=.8)
    block('Fillet','lapis',(0,y,6),99,2,3)
for sgn in sides:
    block('End','gold',(49*sgn,0,19),4,55,4,e=1)
    rod('Brace','gold',(9+sgn*28,-10,16),(9,-11,45),3)
block('Glaze','lapis',(-21,-20,47),43,12,66,e=5)
disc('Head','mint',(-21,-19,73),21,13,'y',24)
for r,f,c in [(18,-11,'brass'),(14,-9,'lapis'),(11,-6,'gold'),(8,-3,'mint')]:disc('Spill',c,(-21,f,73),r,4,'y')
arc('Flow','aqua',[(-21,-3,73),(-21,14,73),(-15,14,58),(-13,13,18)],4.6,.71,8)
disc('Bearing','bronze',(9,0,46),4.3,44,'y')
setgrp('Runner')
wheel(9,12,46,24,10,False)
finish('IV-Sluice')

setgrp('Body')
for sgn in sides:
    block('Plinth','lapis',(sgn*32,0,5),21,47,10,e=2.5)
    rod('Leg','gold',(sgn*32,0,8),(sgn*16,0,78),5,8,.76)
    rod('Brace','bronze',(sgn*32,-20,7),(sgn*20,0,57),2.2)
for rad,c in [(47,'brass'),(44,'gold')]:
    line('Crescent',c,seq(23,lambda u:(rad*sin(3.74*(u-.5)),0,90-rad*cos(3.74*(u-.5)))),2.6)
# A raised brass horizon, sights and star-shaped bearings above the etched blue dial.
arc('Horizon','lapis',[(-36,-4,129),(17,-4,128),(39,-4,153),(27,-4,181)],4.1,.53,6,12)
arc('Flange','gold',[(-36,-1,132),(15,-1,131),(32,-1,158),(27,-1,181)],1,.65,5,11)
rod('Sight','brass',(-29,-4,132),(26,-4,179),1.4,7)
rod('Strut','brass',(3,-4,136),(-10,-4,161),1.35,7)
for x,z in [(-29,132),(26,179),(3,136),(-10,161)]:
    disc('Gem','gold',(x,-2,z),3.2,6,'y',9)
for x in (-31,31):
    disc('Lock','brass',(x,2,62),7,8,'y',12)
    disc('Inset','rivet',(x,7,62),3,4,'y',8)
disc('Map','lapis',(0,0,94),36,9,'y',36)
for r in (15,24,36):hoop('Azimuth','gold',(0,4.6,94),r,r,.55 if r<30 else 1.9,axis='y',n=32)
for k in range(32):
    a=k*pi/16
    block('Mark','flax',(31*sin(a),5,94+31*cos(a)),.9,1.4,3 if k%4 else 8,(0,degrees(a),0))
    if k%2:
        l=9+13*abs(sin(7*a))
        disc('Star','linen',(l*sin(a),5,94+l*cos(a)),.85,1,'y',6)
disc('Pivot','bronze',(0,0,94),4.9,21,'y')
setgrp('Pointer')
rod('Rule','rivet',(0,8,69),(0,8,128),2.4,6,.2)
disc('Sun','gold',(0,11,94),4.2,3,'y',12)
disc('Moon','mint',(0,10,72),3,3,'y',12)
finish('VI-Chart')

setgrp('Body')
block('Rack','lapis',(0,0,48),86,22,94,e=3)
for z in (5,93):block('Lintel','brass',(0,0,z),98,37,8,e=2)
for x in (-39,39):
    block('Stripe','gold',(x,11,50),2,1,80)
    rod('Foot','bronze',(x,-20,3),(x,0,61),3)
for x,z,r in [(-10,63,24),(20,31,15)]:
    disc('Boss','bronze',(x,12,z),r*.54,12,'y')
disc('Dial','linen',(-26,12,24),9,5,'y',16)
rod('Needle','copper',(-26,15,24),(-31,15,29),1)
# Independent functional pivots stay clear of the ornamental arch and winding lever.
for sign in sides:
    x=sign*43
    block('Jamb','gold',(x,12,49),5,8,87,e=.72)
    for z in (12,84):
        block('Cap','limestone',(x,11,z),9,11,5,e=.56)
    for z in (19,76):block('Gem','brass',(x,17,z),4,2,4,(0,45,0))
block('Stone','limestone',(0,0,4),101,39,8,e=1)
arc('Arcade','gold',[(-40,13,68),(-36,13,99),(34,13,99),(41,13,68)],1.39,1,6,14)
rod('Shaft','brass',(39,0,63),(55,0,63),4.4,9)
rod('Crank','gold',(54,0,63),(54,-9,48),1.82,7)
rod('Grip','wood',(54,-9,48),(66,-9,48),2.31,8)
for x in [-35,-23,-11,1,13,25,37]:block('Diamond','lapis',(x,19,93),3,1.5,3,(0,45,0))
setgrp('GearA')
wheel(-10,18,63,24,16)
setgrp('GearB')
wheel(20,18,31,15,10)
finish('VI-Drive')

setgrp('Body')
block('Bench','limestone',(0,0,33),118,52,46,e=2.3)
block('Veneer','brass',(0,0,14),120,54,4,e=1)
for i,x in enumerate((-36,0,36)):
    block('Stone',['dove','limestone','clay'][i],(x,0,68),32,39,9,(28,0,0),e=2)
    for j in range(3):
        block('Mark','bronze',(x+j*3-4,18,63),1,1,4,(0,17,0))
    block('Support','bronze',(x,-13,61),23,7,17,e=.7)
block('Top','peach',(0,0,55),125,55,5,e=.92)
for x in (-48,48):
    block('Pier','lapis',(x,0,28),18,58,51)
    for z in (4,50):block('Plinth','gold',(x,0,z),23,61,8,e=1)
    block('Star','brass',(x,30,28),10,1,10,(0,45,0))
for x in (-24,0,24):
    disc('Gauge','brass',(x,27,36),9.61,5,'y',12)
    disc('Dial','linen',(x,30,36),8.1,2,'y',12)
    rod('Hand','ink',(x,32,36),(x+5,32,41),.87,5,.43)
    rod('Pipe','gold',(x,29,19),(x,29,28),1.5,6)
rod('Feed','gold',(-26,29,19),(26,29,19),1.5,6)
finish('VI-Ashlars')

# Additional workshop elevations based on design/IV-parts.png.
def post(x,f,z,h,r=2.25):
    rod('Post','gold',(x,f,z),(x,f,h),r,8,.8)
    disc('Foot','brass',(x,f,z+1.6),3*r,3.2,n=10)
    disc('Bead','rivet',(x,f,z+4),1.8*r,3,n=8)
    ball('Finial','gold',(x,f,h+2),r*1.84,n=8,k=4)

setgrp('Body')
def sail(u,v):
    return (u-.5)*244,(v-.5)*140,247-28*u-24*sin(pi*u)-6*sin(pi*v)+3.3*cos(6*pi*v)*sin(pi*u)
for u in (0,1):
    for v in (0,1):
        x,f,z=sail(u,v);post(x,f,0,z+3,2.72)
    rod('Stretcher','gold',sail(u,0),sail(u,1),2,7)
panel('Canvas','linen',sail,12,9,1.15)
for v in (.01,.96,1):
    line('Hem','ochre' if v!=1 else 'gold',seq(12,lambda u:sail(u,v)),.91,1,5)
for i in range(7):
    x,f=-96+i*32,-51
    lathe('Pot','clay',(x,f,0),[(9,0),(12,17),(13,17),(13,21),(10,21)],10)
    disc('Earth','earth',(x,f,21),10,2,n=8)
    disc('Edge','flax',(x,f,17),12.7,2,n=10)
    h=48+sin(i*2)*14
    rod('Sprig','leaf',(x,f,20),(x,f,h+8),.95,5,.54)
    for j in range(4):
        a=1 if j%2 else -1
        ball('Leaf','leaf' if j%3 else 'grass',(x+6*a,f,26+j*(h-20)*.31),8,3,2.5,6,(0,-a*33,0),3)
finish('IV-Canopy')

setgrp('Body')
for sign in sides:
    post(sign*76,22,0,86)
    post(sign*76,-22,0,182)
rod('Rail','gold',(-80,-22,180),(80,-22,180),1.8,8)
rod('Rail','gold',(-76,-22,17),(76,-22,17),1.5,8)
block('Table','limestone',(0,0,85),168,56,7,e=1.6)
block('Band','lapis',(0,21,79),158,11,10)
for j in range(15):
    block('Lozenge','gold',(-70+j*10,27,79),4,1,4,(0,45,0))
for i,c in enumerate(['mint','aqua']):
    x=-52+i*25;s=1-i*.29
    lathe('Flask',c,(x,6,88),[(s*r,s*h) for r,h in [(7,0),(13,9),(12,17),(5,22),(3,26),(4,32)]],10)
    ball('Lid','gold',(x,6,88+34*s),4.4*s,n=7,k=4)
lathe('Mortar','grey',(54,0,88),[(6,0),(12,4),(15,17),(12,17),(9,8)],12)
rod('Pestle','bone',(54,0,98),(68,0,118),3,7)
disc('FruitDish','gold',(13,0,90),20,4,n=12)
for x in (2,13,24):ball('Apricot','warm',(x,3,97),6.4,n=7,k=4)
for j,col in enumerate(['grass','brass','iris','leaf','beak']):
    x=-55+j*27
    rod('Cord','bronze',(x,-22,182),(x,-22,164),1,6)
    disc('Tie','oat',(x,-22,165),3.3,4,n=7)
    for i in range(5):
        a=i*2.4
        v=(x+9*cos(a),-22+9*sin(a),144+cos(j+i)*6)
        rod('Stalk','leaf',(x,-22,164),v,.84,5)
        ball('Herbs',col,v,3.4,2.5,12,6,(0,-cos(a)*19,0),3)
finish('IV-Herbs')

setgrp('Body')
for sign in sides:
    x=sign*43
    post(x,0,0,137)
    arc('Crook','brass',[(x,0,137),(x,0,177),(x*.45,0,177),(0,0,177)],2.1,1,6,6)
    cx=sign*23
    rod('Chain','brass',(cx,0,173),(cx,0,158),1,6)
    for z in (101,107,140):hoop('Rail','gold',(cx,0,z),17,17,1,0,0,n=14,k=4)
    for j in range(10):
        a=tau*j/10
        line('Reed','brass',[(cx+sin(a)*r,cos(a)*r,h) for r,h in [(17,101),(17,140),(14,150),(6,156),(0,158)]],.71,1,4)
    ball('Finial','gold',(cx,0,158),3.4,n=6,k=4)
    disc('Tray','bronze',(cx,0,100),17,2,n=12)
finish('IV-Perch')

# Observatory. A portable sky station, woven standard and two nested luminous orbits.
setgrp('Body')
lathe('Base','lapis',(0,0,0),[(21,0),(21,6),(16,10),(10,19),(5,24)],12)
disc('Edge','gold',(0,0,8),19,2,n=12)
rod('Spindle','brass',(0,0,14),(0,0,143),4,8,.55)
for z,r in [(17,10),(26,7),(123,6),(130,9),(137,7),(204,4)]:
    disc('Mount','gold',(0,0,z),r,4,n=10)
for t in (0,1.15,-.88):
    def form(a):
        return 31*cos(t)*cos(a),31*sin(t)*cos(a),171+31*sin(a)
    hoop('Gimbal','gold',(0,0,171),31,31,1.8,axis='y',n=20,k=4) if not t else line('Meridian','brass',seq(19,lambda u:form(-pi*.5+u*pi*1.99)),1.3,1,4)
rod('Core','brass',(0,0,139),(0,0,201),1.45,6)
lathe('Opal','sun',(0,0,171),[(1,-19),(11,-4),(11,5),(1,19)],8)
for i in (-1,1):disc('Crown','gold',(0,0,171+5*i),12,2,n=8)
ball('Crown','gold',(0,0,209),5,n=7,k=4)
finish('VI-Lantern')

setgrp('Body')
post(0,0,0,263,3.17)
rod('Yard','brass',(-9,0,253),(92,0,253),2.5,8)
for x in [-10,91]:ball('Socket','gold',(x,0,253),5.2,n=7,k=4)
def banner(u,v):
    return 9+72*u+v**3*5,3.6*sin(8*u+3*v)*v+sin(7*u)*2.7,252-v*(151+23*abs(2*u-1))
panel('Cloth','lapis',banner,11,7,1.1)
for i in (0,1):
    line('Selvedge','gold',seq(7,lambda v:banner(i,v)),1.06,1,4)
line('Trim','gold',seq(11,lambda u:banner(u,1)),1,1,5)
for i in range(8):
    a=pi*i/4
    p=(46,7.6,180)
    rod('Ray','gold',p,(46+31*sin(a),7.6,180+31*cos(a)),6.3,4,.025)
disc('Button','rivet',(46,9,180),8,4,'y',8)
for z in (126,228):block('Diamond','gold',(45,6,z),9,2,9,(0,45,0))
finish('VI-Standard')

setgrp('Body')
for i in range(3):
    t=tau*i/3
    x=39*sin(t);f=39*cos(t)
    rod('Leg','wood',(x,f,3),(x*.12,f*.12,110),2.21,7,1.8)
    rod('Brace','brass',(x*.73,f*.73,35),(0,0,41),1.21,6)
    disc('Shoe','gold',(x,f,3),4,6,n=8)
disc('Bearing','brass',(0,0,107),12,11,n=10)
for f in (-13,13):
    rod('Cheek','gold',(0,f,103),(0,f,137),3.4,7)
    disc('Pin','brass',(0,f,130),6,6,'y',10)
def along(t):return t*.915,0,130+t*.40
for a,b,r,c in [(-66,-45,5,'bronze'),(-45,28,9.5,'lapis'),(16,53,12,'brass'),(53,60,15,'gold'),(60,61,12,'aqua'),(-48,-43,11,'gold'),(-22,-20,10,'gold')]:
    rod('Barrel',c,along(a),along(b),r,12)
rod('Finderscope','brass',(-42,0,134),(17,0,160),3.4,8)
for x in (-31,5):rod('Shoe','gold',along(x),add(along(x),(0,0,20)),1.5,6)
disc('Eyepiece','lapis',(0,18,130),8,4,'y',12)
hoop('Collar','gold',(0,21,130),7,7,1.1,axis='y',n=12,k=4)
finish('VI-Scope')
