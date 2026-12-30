import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); return j,b[20+n+8:]
def acc(j,bin_,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; dt=CT[a['componentType']]; nc=NC[a['type']]
    off=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0); isz=np.dtype(dt).itemsize*nc
    if st and st!=isz:
        raw=np.frombuffer(bin_,np.uint8,count=st*(a['count']-1)+isz,offset=off)
        idx=(np.arange(a['count'])[:,None]*st+np.arange(isz)[None,:]).ravel()
        arr=np.frombuffer(raw[idx].tobytes(),dt).reshape(a['count'],nc)
    else: arr=np.frombuffer(bin_,dt,count=a['count']*nc,offset=off).reshape(a['count'],nc)
    if a.get('normalized'):
        arr=arr.astype(np.float32)/{np.uint8:255,np.uint16:65535,np.int8:127,np.int16:32767}[dt]
    return arr
def save(p,j,bin_):
    js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4); bin_=bytes(bin_)+b'\0'*((4-len(bin_)%4)%4)
    open(p,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(bin_))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(bin_))+b'BIN\0'+bin_)
