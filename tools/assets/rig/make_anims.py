# Вынимает из готовой модели только скелет и выбранные движения
import sys,json,numpy as np
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
src,out=sys.argv[1:3]; keep=sys.argv[3].split(','); ren=dict(x.split('=') for x in sys.argv[4].split(',')) if len(sys.argv)>4 else {}
j,b=load(src); skel=[i for i,n in enumerate(j['nodes']) if 'mesh' not in n]; mp={o:i for i,o in enumerate(skel)}
nodes=[]
for o in skel:
    n=dict(j['nodes'][o]); 
    if 'children' in n: n['children']=[mp[c] for c in n['children']]
    nodes.append(n)
bufs=[];views=[];accs=[];cache={}
def add(i,quant=False):
    if i in cache: return cache[i]
    a=j['accessors'][i]; arr=acc(j,b,i).astype(np.float32)
    data=arr.tobytes(); off=sum(len(x) for x in bufs); bufs.append(data); views.append({'buffer':0,'byteOffset':off,'byteLength':len(data)})
    na={'bufferView':len(views)-1,'componentType':5126,'count':a['count'],'type':a['type']}
    if a['type']=='SCALAR': na['min']=[float(arr.min())]; na['max']=[float(arr.max())]
    accs.append(na); cache[i]=len(accs)-1; return cache[i]
anims=[]
for a in j['animations']:
    if a['name'] not in keep: continue
    ss=[]; cc=[]
    for c in a['channels']:
        s=a['samplers'][c['sampler']]; ss.append({'input':add(s['input']),'output':add(s['output']),'interpolation':s.get('interpolation','LINEAR')})
        cc.append({'sampler':len(ss)-1,'target':{'node':mp[c['target']['node']],'path':c['target']['path']}})
    anims.append({'name':ren.get(a['name'],a['name']),'samplers':ss,'channels':cc})
roots=[mp[o] for o in skel if not any(o in n.get('children',[]) for n in j['nodes'])]
g={'asset':{'version':'2.0','copyright':'CC0 1.0'},'scene':0,'scenes':[{'nodes':roots}],'nodes':nodes,'animations':anims,'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':sum(len(x) for x in bufs)}]}
save(out,g,b''.join(bufs)); print(out,[a['name'] for a in anims],sum(len(x) for x in bufs))
