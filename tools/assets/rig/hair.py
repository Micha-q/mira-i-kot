"""Перекраска волос готовой модели: python3 hair.py SRC.glb OUT.glb mama|papa [mirror].
Волосы выбираются по месту (голова, затылок, пряди) и по цвету (не кожа и не одежда), затем яркость
каждой точки переводится в новую гамму. mirror отражает модель слева направо (зачёс на другую сторону)."""
import sys,io,json,numpy as np
from glbio import load,acc,save
from PIL import Image,ImageDraw,ImageFilter
src,out,who=sys.argv[1:4]; mirror=len(sys.argv)>4
j,b=load(src); pr=j['meshes'][0]['primitives'][0]
P=acc(j,b,pr['attributes']['POSITION']).astype(float); UV=acc(j,b,pr['attributes']['TEXCOORD_0']).astype(float); I=acc(j,b,pr['indices']).reshape(-1,3)
tx=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; img=j['images'][j['textures'][tx]['source']]; bv=j['bufferViews'][img['bufferView']]
T=Image.open(io.BytesIO(bytes(b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]))).convert('RGB'); W,H=T.size; A=np.asarray(T).astype(float)/255
P=P.copy(); UV=UV.copy(); I=I.copy(); x,y,z=P[:,0].copy(),P[:,1].copy(),P[:,2].copy()
if who=='mama': zone=(y>.50)&(np.abs(x)<.2); face=(z>.045)&(np.abs(x)<.075)&(y>.655)&(y<.865); lo,hi=np.array([.56,.45,.31]),np.array([.97,.88,.69]); gain=1.1
else: zone=(y>.70); face=(z>.02)&(y<.855)&(np.abs(x)<.085); lo,hi=np.array([.40,.31,.21]),np.array([.84,.71,.52]); gain=1.0
ok=zone&~face; tri=I[ok[I].all(1)]
M=Image.new('L',(W,H),0); d=ImageDraw.Draw(M)
for t in tri: d.polygon([(UV[i,0]*W,UV[i,1]*H) for i in t],fill=255,outline=255)
m=np.asarray(M)>0
R,G,B=A[...,0],A[...,1],A[...,2]; V=A.max(2); S=(V-A.min(2))/np.maximum(V,1e-3); L=.3*R+.59*G+.11*B
# волосы: тёплый оттенок (R>G>B), темнее и насыщеннее кожи; одежда отсекается по оттенку
hairc=(R>=G)&(G>=B-.02)&((V<.62)|((S>.42)&(V<.8)))&~((S<.12)&(V>.55))
if who=='mama': hairc&=(R-B>.06)|(V<.3)
sure=(y>.875)|((z<-.035)&(y>.5)&(np.abs(x)<.2)) if who=='mama' else (y>.885)|((z<-.05)&(y>.80))
M2=Image.new('L',(W,H),0); d2=ImageDraw.Draw(M2)
for t in I[sure[I].all(1)]: d2.polygon([(UV[i,0]*W,UV[i,1]*H) for i in t],fill=255,outline=255)
warm=(R>=G-.01)&(G>=B-.02)&(V<(.80 if who=='mama' else .66))
sel=(m&hairc)|((np.asarray(M2)>0)&warm)
grow=np.asarray(Image.fromarray((sel*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)))>0; sel=sel|(grow&warm&((S>.2)|(V<.45)))
Ls=L[sel]; p5,p95=np.percentile(Ls,[5,95]); print(who,'пикселей волос',int(sel.sum()),'яркость',round(float(p5),3),round(float(p95),3))
w=np.asarray(Image.fromarray((sel*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(float)/255; w=np.where(m|grow,np.maximum(w*(m|sel),sel),0)[...,None]
t=np.clip((L-p5)/(p95-p5),-.25,1.3)[...,None]; t=np.clip(t*gain,-.25,1.25); N=np.clip(lo+(hi-lo)*t,0,1)
A2=A*(1-w)+N*w; T2=Image.fromarray((A2*255+.5).astype(np.uint8)); bio=io.BytesIO(); T2.save(bio,'JPEG',quality=94); nb=bio.getvalue()
del P,UV,I; b=bytearray(bytes(b)); b+=b'\0'*((4-len(b)%4)%4); off=len(b); b+=nb; j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(nb)}); img['bufferView']=len(j['bufferViews'])-1; img['mimeType']='image/jpeg'
if mirror:
    a=j['accessors'][pr['attributes']['POSITION']]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',12)
    for name,flip in (('POSITION',1),('NORMAL',1)):
        a=j['accessors'][pr['attributes'][name]]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0) or 12
        arr=np.frombuffer(bytes(b[o:o+st*(a['count']-1)+12]),np.uint8).copy(); 
        for i in range(a['count']):
            f=np.frombuffer(arr[i*st:i*st+4].tobytes(),np.float32)[0]; arr[i*st:i*st+4]=np.frombuffer(np.float32(-f).tobytes(),np.uint8)
        b[o:o+len(arr)]=arr.tobytes()
        if name=='POSITION' and 'min' in a: mn,mx=a['min'][0],a['max'][0]; a['min'][0],a['max'][0]=-mx,-mn
    a=j['accessors'][pr['indices']]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); dt={5123:np.uint16,5125:np.uint32}[a['componentType']]
    ix=np.frombuffer(bytes(b[o:o+a['count']*np.dtype(dt).itemsize]),dt).reshape(-1,3)[:,[0,2,1]].copy(); b[o:o+ix.nbytes]=ix.tobytes()
j['buffers'][0]['byteLength']=len(b); save(out,j,b); T2.save(out.replace('.glb','.jpg'),quality=85)
