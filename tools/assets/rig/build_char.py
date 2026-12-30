# Собирает игровую модель персонажа: сетка с весами (из Blender) + скелет, совместимый с общим набором движений
import sys,json,numpy as np
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
skin_glb,orig_glb,joints_json,ref_glb,out,H=sys.argv[1:7]; H=float(H); opts=json.loads(sys.argv[7]) if len(sys.argv)>7 else {}
J={k:np.array(v,float) for k,v in json.load(open(joints_json)).items() if not k.startswith('_')}
rj,rb=load(ref_glb)
names=[n['name'] for n in rj['nodes'] if 'mesh' not in n]; rn={n['name']:n for n in rj['nodes']}
par={}; 
for n in rj['nodes']:
    for c in n.get('children',[]): par[rj['nodes'][c]['name']]=n['name']
# исходные направления костей (в покое все повороты единичные)
def qfrom(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); d=float(a@b)
    q=np.array([c[0],c[1],c[2],1+d]); return q/np.linalg.norm(q)
def qmul(a,b):
    ax,ay,az,aw=a; bx,by,bz,bw=b
    return np.array([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz])
def qinv(q): return np.array([-q[0],-q[1],-q[2],q[3]])
def qrot(q,v): return (qmul(qmul(q,np.array([v[0],v[1],v[2],0.0])),qinv(q)))[:3]
def qmat(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
CH=opts.get('dir',{'LeftUpperArm':'LeftLowerArm','LeftLowerArm':'LeftHand','RightUpperArm':'RightLowerArm','RightLowerArm':'RightHand','LeftUpperLeg':'LeftLowerLeg','LeftLowerLeg':'LeftFoot','RightUpperLeg':'RightLowerLeg','RightLowerLeg':'RightFoot'})
INH=opts.get('inherit',{'LeftHand':'LeftLowerArm','RightHand':'RightLowerArm'})
sj,sb=load(skin_glb); p=sj['meshes'][0]['primitives'][0]; A=p['attributes']
P=acc(sj,sb,A['POSITION']).astype(np.float64); N=acc(sj,sb,A['NORMAL']).astype(np.float32); UV=acc(sj,sb,A['TEXCOORD_0']).astype(np.float32)
JI=acc(sj,sb,A['JOINTS_0']).astype(np.int32); W=acc(sj,sb,A['WEIGHTS_0']).astype(np.float32); IDX=acc(sj,sb,p['indices']).astype(np.uint32).ravel()
sjn=[sj['nodes'][i]['name'] for i in sj['skins'][0]['joints']]
ymin=P[:,1].min(); k=H/(P[:,1].max()-ymin); cx=opts.get('cx',0.0); cz=opts.get('cz',0.0)
tr=lambda v:(np.asarray(v,float)-np.array([cx,ymin,cz]))*k
P=tr(P); pos={n:tr(J[n]) for n in names}
Q={n:np.array([0,0,0,1.0]) for n in names}
for n,c in CH.items(): Q[n]=qfrom(np.array(rn[c].get('translation')),pos[c]-pos[n])
for n,c in INH.items(): Q[n]=Q[c]
remap=np.array([names.index(n) for n in sjn]); JI=remap[JI]; W=W/W.sum(1,keepdims=True)
nodes=[]; ibm=[]
for n in names:
    pq=Q[par[n]] if n in par else np.array([0,0,0,1.0]); pp=pos[par[n]] if n in par else np.zeros(3)
    t=qrot(qinv(pq),pos[n]-pp); r=qmul(qinv(pq),Q[n])
    nd={'name':n,'translation':[round(float(x),5) for x in t],'rotation':[round(float(x),6) for x in r]}
    ch=[names.index(c) for c in names if par.get(c)==n]
    if ch: nd['children']=ch
    nodes.append(nd)
    M=np.eye(4); M[:3,:3]=qmat(Q[n]); M[:3,3]=pos[n]; ibm.append(np.linalg.inv(M).T.astype(np.float32).ravel())
nodes.append({'name':'Body','mesh':0,'skin':0})
bufs=[]; views=[]; accs=[]
def add(arr,ctype,typ,target=None,mm=False):
    b=arr.tobytes(); off=sum(len(x) for x in bufs); pad=(4-len(b)%4)%4; bufs.append(b+b'\0'*pad)
    v={'buffer':0,'byteOffset':off,'byteLength':len(b)}
    if target: v['target']=target
    views.append(v); a={'bufferView':len(views)-1,'componentType':ctype,'count':len(arr) if arr.ndim>1 else arr.size,'type':typ}
    if mm: a['min']=[float(x) for x in arr.min(0)]; a['max']=[float(x) for x in arr.max(0)]
    accs.append(a); return len(accs)-1
aP=add(P.astype(np.float32),5126,'VEC3',34962,True); aN=add(N,5126,'VEC3',34962); aU=add(UV,5126,'VEC2',34962)
aJ=add(JI.astype(np.uint8),5121,'VEC4',34962); aW=add(W,5126,'VEC4',34962); aI=add(IDX if len(P)>65535 else IDX.astype(np.uint16),5125 if len(P)>65535 else 5123,'SCALAR',34963)
aB=add(np.array(ibm,np.float32),5126,'MAT4')
oj,ob=load(orig_glb); om=oj['materials'][0]; imgs=[]; texs=[]
def img(ti,size=None,q=88):
    im=oj['images'][oj['textures'][ti]['source']]; bv=oj['bufferViews'][im['bufferView']]; data=ob[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
    from PIL import Image; import io
    I=Image.open(io.BytesIO(data)).convert('RGB')
    if opts.get('recolor'): I=__import__('recolor').apply(I,opts['recolor'])
    if size and I.size[0]>size: I=I.resize((size,size),Image.LANCZOS)
    o=io.BytesIO(); I.save(o,'JPEG',quality=q,optimize=True); data=o.getvalue()
    off=sum(len(x) for x in bufs); pad=(4-len(data)%4)%4; bufs.append(data+b'\0'*pad); views.append({'buffer':0,'byteOffset':off,'byteLength':len(data)})
    imgs.append({'bufferView':len(views)-1,'mimeType':'image/jpeg'}); texs.append({'source':len(imgs)-1,'sampler':0}); return len(texs)-1
mat={'name':'skin','pbrMetallicRoughness':{'baseColorTexture':{'index':img(om['pbrMetallicRoughness']['baseColorTexture']['index'],opts.get('tex',1024))},'metallicFactor':0,'roughnessFactor':opts.get('rough',0.85)}}
if opts.get('normal',True) and 'normalTexture' in om: 
    opts.pop('recolor',None); mat['normalTexture']={'index':img(om['normalTexture']['index'],opts.get('ntex',1024),82)}
g={'asset':{'version':'2.0','generator':'mira-i-kot tools','copyright':'CC0 1.0'},'scene':0,'scenes':[{'nodes':[names.index('Hips'),len(nodes)-1]}],'nodes':nodes,
 'meshes':[{'primitives':[{'attributes':{'POSITION':aP,'NORMAL':aN,'TEXCOORD_0':aU,'JOINTS_0':aJ,'WEIGHTS_0':aW},'indices':aI,'material':0}]}],
 'skins':[{'joints':list(range(len(names))),'inverseBindMatrices':aB,'skeleton':names.index('Hips')}],'materials':[mat],'textures':texs,'images':imgs,
 'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':sum(len(x) for x in bufs)}]}
save(out,g,b''.join(bufs)); print(out,'verts',len(P),'tris',len(IDX)//3,'bytes',sum(len(x) for x in bufs),'hipY',round(float(pos['Hips'][1]),3))
