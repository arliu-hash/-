"""Batch the original Forma meshes by semantic group; preserve colors as linear RGB."""
import json,struct,os,math
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
def read(b):
    k=struct.unpack_from('<I',b,12)[0]
    return json.loads(b[20:20+k]),b[28+k:]
def bake(array,nd,normal=False):
    if not any(k in nd for k in ('rotation','scale','translation')):return array
    x,y,z,w=nd.get('rotation',(0,0,0,1))
    M=((1-2*y*y-2*z*z,2*x*y-2*w*z,2*x*z+2*w*y),(2*x*y+2*w*z,1-2*x*x-2*z*z,2*y*z-2*w*x),(2*x*z-2*w*y,2*y*z+2*w*x,1-2*x*x-2*y*y))
    s=nd.get('scale',(1,1,1))
    t=nd.get('translation',(0,0,0)) if not normal else (0,0,0)
    out=[]
    for i in range(0,len(array),3):
        v=[a/b if normal else a*b for a,b in zip(array[i:i+3],s)]
        q=[sum(a*b for a,b in zip(v,row))+b for row,b in zip(M,t)]
        if normal:
            length=math.hypot(*q)
            q=[a/length for a in q]
        out.extend(q)
    return out
def build(sources,out):
    buf=bytearray()
    d={'asset':{'version':'2.0','generator':'Forma 0.4.6 / Garden workshop'},'scenes':[{'nodes':[]}],'scene':0,'nodes':[],'materials':[{'name':'Garden_Pigment','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.78}}],'meshes':[],'bufferViews':[],'accessors':[]}
    def push(key,v):
        d[key].append(v);return len(d[key])-1
    def acc(kind,values,w,mode=None):
        a={'count':len(values)//w,'type':['','SCALAR','VEC2','VEC3','VEC4'][w],'componentType':{'f':5126,'H':5123,'I':5125,'B':5121}[kind]}
        if mode=='p':
            a.update(min=[min(values[j::3]) for j in range(3)],max=[max(values[j::3]) for j in range(3)])
        if kind=='B':a.update(normalized=True)
        while len(buf)%4:buf.append(0)
        b=struct.pack('<'+str(len(values))+kind,*values)
        a['bufferView']=push('bufferViews',dict(buffer=0,byteOffset=len(buf),byteLength=len(b),target=34963 if w==1 else 34962))
        buf.extend(b)
        return push('accessors',a)
    for name,x in sources:
        js,b=read(Path('build/'+name+'.glb').read_bytes())
        def unpack(i):
            a=js['accessors'][i];v=js['bufferViews'][a['bufferView']]
            fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']]
            return list(struct.unpack_from('<'+str(v['byteLength']//struct.calcsize(fmt))+fmt,b,v.get('byteOffset',0)))
        root={'name':name,'translation':[x,0,0],'children':[]}
        d['scenes'][0]['nodes'].append(push('nodes',root))
        groups={}
        for nd in js['nodes']:
            for child in nd.get('children',[]):groups[child]=nd['name']
        by={}
        for i,nd in enumerate(js['nodes']):
            if 'mesh' in nd:by.setdefault(groups[i],[]).append((nd,js['meshes'][nd['mesh']]))
        for group,parts in by.items():
            P,N,C,I=[],[],[],[]
            for nd,part in parts:
                prim=part['primitives'][0];a=prim['attributes'];p=unpack(a['POSITION'])
                idx=unpack(prim['indices']);base=len(P)//3
                rgb=js['materials'][prim['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]
                C.extend([round(255*v) for v in rgb]+[255]);C.extend(C[-4:]*(len(p)//3-1))
                P.extend(bake(p,nd));N.extend(bake(unpack(a['NORMAL']),nd,True))
                if math.prod(nd.get('scale',(1,1,1)))<0:idx.reverse()
                I.extend(i+base for i in idx)
            att=dict(POSITION=acc('f',P,3,'p'),NORMAL=acc('f',N,3),COLOR_0=acc('B',C,4))
            mesh=push('meshes',dict(name=group,primitives=[dict(attributes=att,indices=acc('H' if max(I)<65536 else 'I',I,1),material=0)]))
            root['children'].append(push('nodes',dict(name=name[:2]+'_'+group,mesh=mesh)))
    while len(buf)%4:buf.append(0)
    d['buffers']=[dict(byteLength=len(buf))]
    b=json.dumps(d,separators=(',',':')).encode()
    b+=b' '*(-len(b)%4)
    out.write_bytes(struct.pack('<4s4I',b'glTF',2,len(buf)+len(b)+28,len(b),0x4E4F534A)+b+struct.pack('<II',len(buf),0x004E4942)+buf)
    print(out.name,len(d['meshes']),sum(a['count'] for a in d['accessors'] if a['type']=='SCALAR')//3)
