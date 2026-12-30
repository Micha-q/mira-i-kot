import sys,numpy as np
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
j,b=load(sys.argv[1]); foot=sys.argv[2]
nodes=j['nodes']; par={}
for i,n in enumerate(nodes):
    for c in n.get('children',[]): par[c]=i
name={n.get('name'):i for i,n in enumerate(nodes)}
def qrot(q,v):
    x,y,z,w=q; u=np.array([x,y,z]); return v+2*np.cross(u,np.cross(u,v)+w*v)
def qmul(a,b):
    ax,ay,az,aw=a; bx,by,bz,bw=b
    return np.array([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz])
for a in j['animations']:
    ch={}
    for c in a['channels']:
        s=a['samplers'][c['sampler']]; ch[(c['target']['node'],c['target']['path'])]=(acc(j,b,s['input']).ravel(),acc(j,b,s['output']))
    T=ch[next(iter(ch))][0]; out=[]
    for fi,t in enumerate(T):
        def loc(i):
            r=ch.get((i,'rotation')); tr=ch.get((i,'translation'))
            q=np.array(r[1][min(fi,len(r[1])-1)],float) if r else np.array(nodes[i].get('rotation',[0,0,0,1]),float)
            p=np.array(tr[1][min(fi,len(tr[1])-1)],float) if tr else np.array(nodes[i].get('translation',[0,0,0]),float)
            return q,p
        def world(i):
            q,p=loc(i)
            if i in par: Q,P=world(par[i]); return qmul(Q,q),P+qrot(Q,p)
            return q,p
        out.append(world(name[foot])[1])
    out=np.array(out); y=out[:,1]; low=y<y.min()+0.25*(y.max()-y.min()); vz=np.gradient(out[:,2],T)
    print(a['name'],'dur',round(float(T[-1]),2),'stance speed',round(float(-vz[low].mean()),2),'yrange',round(float(y.min()),3),round(float(y.max()),3))
