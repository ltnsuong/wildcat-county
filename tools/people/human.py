import gzip,json,struct,numpy as np
import sys
A=sys.argv[1].rstrip('/')+'/' # the folder package/assets of the npm package ara3d-data
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); s=(8+n+3)//4*4
    T={'Uint32Array':np.uint32,'Uint8Array':np.uint8,'Float32Array':np.float32,'Uint16Array':np.uint16}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],s+a['offset']) for a in h['arrays']}
BM,B=pack('base.pack'); TM,TA=pack('targets.pack'); P0=B['positions'].reshape(-1,3).astype(np.float64)
def target(n):
    o,c,s=TM['targets'][n]; i=np.cumsum(TA['idx'][o:o+c].astype(np.int64))
    ax=lambda k:((TA[k+'lo'][o:o+c].astype(np.int32)|(TA[k+'hi'][o:o+c].astype(np.int32)<<8)).cumsum(dtype=np.uint16).view(np.int16).astype(np.float64))*s
    return i,np.stack([ax('x'),ax('y'),ax('z')],1)
def shape(mix):
    p=P0.copy()
    for n,w in mix.items():
        i,d=target(n); p[i]+=d*w
    return p
def proxy(f,p):
    m,a=pack('proxies/'+f+'.pack'); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3); s=np.array([1. if q is None else abs(p[q[0]][k]-p[q[1]][k])/q[2] for k,q in enumerate(m.get('scale') or [None]*3)])
    v=(p[r]*w[:,:,None]).sum(1)+o*s
    return m,a,v,r,w
if __name__=='__main__':
    print([k for k in TM['targets'] if 'universal' in k][:40]); print(P0.min(0),P0.max(0)); print(np.bincount(B['regions'])); print([b['name'] for b in BM['bones']])
    print({k:v for k,v in BM['bones'][30].items()})
