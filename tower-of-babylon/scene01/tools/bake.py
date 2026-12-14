import numpy as np,json
from PIL import Image,ImageDraw
b=open('input/walk-hero.glb','rb').read();k=20+int.from_bytes(b[12:16],'little');j=json.loads(b[20:k])
def data(i):
 a=j['accessors'][i];return np.frombuffer(b,{5126:'f',5123:'H',5125:'I'}[a['componentType']],a['count']*(3 if i==0 else 1),k+8+j['bufferViews'][i]['byteOffset']).reshape(-1,3)
v=data(0);f=data(3)
from scipy.ndimage import distance_transform_edt as dist,gaussian_filter
for sign in [-1,1]:
 im=Image.new('L',(300,520));d=ImageDraw.Draw(im)
 for tri in sorted(v[f],key=lambda t:-t[:,1].mean()):
  x,y,z=tri.T
  if z.mean()*sign<0 or y.min()>.023: continue
  X=x-.005;Z=z-.0145-.091*sign
  d.polygon(list(zip(150+2300*(Z*.95-X*.31*sign),260-2300*(X*.95+Z*.31*sign))),max(1,int(255-y.mean()*8500)))
 a=np.asarray(im);m=a>70
 Image.fromarray(np.stack([np.clip(128+6*(dist(m)-dist(~m)),0,255),gaussian_filter(a,2),a],2).astype('uint8')).save('public/sole%d.png'%sign)
im=Image.open('input/title.png').getchannel('A')
a=np.array(im)>110
Image.fromarray(np.clip(128+10*(dist(a)-dist(~a)),0,255).astype('uint8')).save('public/title.png')
