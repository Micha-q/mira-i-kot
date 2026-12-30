# Готовый анимированный кот -> чёрный Мрак: перекраска шерсти, уменьшение текстур
import sys,json,io,numpy as np
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
from PIL import Image, ImageFilter
src,out=sys.argv[1:3]; mode=sys.argv[3] if len(sys.argv)>3 else 'black'
j,b=load(src); b=bytearray(b)
if not j.get('skins') or not any(a['name']=='Jump' for a in j.get('animations',[])):
    raise ValueError('Нужна анимированная версия Russian Blue Cat со скелетом')
def get(i):
    bv=j['bufferViews'][j['images'][i]['bufferView']]; return Image.open(io.BytesIO(bytes(b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]))).convert('RGB')
def fur(I,mode):
    a=np.asarray(I).astype(np.float32)/255; r,g,bl=a[...,0],a[...,1],a[...,2]; L=0.3*r+0.59*g+0.11*bl
    eye=(g>r*1.35)&(g>bl*1.15)&(g>0.35); pink=(r>bl*1.12)&(r>g*1.06)&(L>0.3)
    m=np.median(L[~eye]); d=np.clip(L/m,0,1.6)
    if mode=='black': base=np.array([0.125,0.118,0.13]); f=(d**1.65)[...,None]*base
    if mode=='black':
        # Узор исходной шерсти и детерминированный подшёрсток. Сохраняем полутон между прядями.
        from scipy.ndimage import gaussian_filter
        fiber=gaussian_filter(np.random.default_rng(26).normal(size=L.shape),(.95,.38))
        f*=np.clip(1+(L-gaussian_filter(L,2.3))*3+.21*fiber,.48,1.65)[...,None]
    elif mode=='ginger': base=np.array([0.80,0.45,0.17]); f=(d**1.2)[...,None]*base
    elif mode=='white': base=np.array([0.86,0.84,0.80]); f=(d**0.8)[...,None]*base
    else: f=a.copy()
    o=np.clip(f,0,1)
    pk=np.stack([r*0.75,g*0.5,bl*0.5],-1) if mode=='black' else a
    o[pink]=pk[pink]
    ec={'black':(0.88,0.86,0.47),'ginger':(0.45,0.85,0.4),'white':(0.35,0.75,1.0),'grey':(1.0,0.85,0.25)}[mode]
    gg=np.clip(g*1.1,0,1); e=np.stack([gg*ec[0],gg*ec[1],gg*ec[2]],-1); o[eye]=e[eye]
    em=np.zeros_like(o)
    from scipy import ndimage as ndi
    lab,n=ndi.label(ndi.binary_dilation(eye,iterations=3)); sizes=ndi.sum(eye,lab,range(1,n+1))
    yy,xx=np.mgrid[0:o.shape[0],0:o.shape[1]]
    for k in np.argsort(sizes)[::-1][:2]:
        m=(lab==k+1)&eye; cy,cx=ndi.center_of_mass(m); rad=np.sqrt(m.sum()/np.pi)
        o[m]=e[m]*np.clip(0.55+0.6*np.hypot(yy[m]-cy,xx[m]-cx)/rad,0,1.15)[:,None]   # радужка темнее к центру
        if mode=='black':
            rx=(xx-cx)/rad; ry=(yy-cy)/rad
            ring=np.hypot(ry,rx)
            o[m]*=np.clip(1.10-.32*np.maximum(0,-ry)-.6*np.clip((ring-.72)*3,0,1)+.055*np.cos(54*np.arctan2(ry,rx)),.24,1.08)[m,None]
        pup=m&(np.hypot((yy-cy)*.56,xx-cx)<rad*.39); o[pup]=(0.02,0.02,0.02)
        hl=m&(np.hypot(yy-cy+rad*0.36,xx-cx-rad*0.3)<rad*0.145); o[hl]=(1,1,1)
        em[m&~pup]=o[m&~pup]*0.5
        em[hl]=1
        print('eye',int(cx),int(cy),round(rad,1))
    o=np.clip(o,0,1)
    return Image.fromarray((o*255).astype(np.uint8)),Image.fromarray((em*255).astype(np.uint8))
def enc(I,size,q):
    I=I.resize((size,size),Image.LANCZOS); o=io.BytesIO(); I.save(o,'JPEG',quality=q,optimize=True); return o.getvalue()
m=j['materials'][0]; ai=j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; ni=j['textures'][m['normalTexture']['index']]['source']
A,E=fur(get(ai),mode)
if len(sys.argv)>4:   # только текстура другой масти
    open(out,'wb').write(enc(A,int(sys.argv[4]),86)); print(out); sys.exit()
new={ai:enc(A,1024,95),ni:enc(get(ni),1024,94)}
oi=j['textures'][m['pbrMetallicRoughness']['metallicRoughnessTexture']['index']]['source']; new[oi]=enc(E,512,80)
m['emissiveTexture']={'index':m['pbrMetallicRoughness']['metallicRoughnessTexture']['index']}; m['emissiveFactor']=[1,1,1]
# пересборка буфера: все виды, кроме картинок, копируются; картинки заменяются/убираются
imgviews={im['bufferView']:i for i,im in enumerate(j['images'])}; nb=bytearray(); 
for vi,bv in enumerate(j['bufferViews']):
    if vi in imgviews:
        data=new.get(imgviews[vi],b'')
    else: data=bytes(b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])
    while len(nb)%4: nb.append(0)
    bv['byteOffset']=len(nb); bv['byteLength']=len(data); nb+=data
m['pbrMetallicRoughness'].pop('metallicRoughnessTexture',None); m['pbrMetallicRoughness']['metallicFactor']=0; m['pbrMetallicRoughness']['roughnessFactor']=0.55
for im in j['images']: im['mimeType']='image/jpeg'
j['buffers']=[{'byteLength':len(nb)}]
save(out,j,nb); print(out,len(nb))
