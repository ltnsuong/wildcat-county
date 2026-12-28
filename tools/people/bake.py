"""Makes the people of the game from CC0 MakeHuman data: two body shapes with the same surface, a small skeleton, and small textures."""
import json,numpy as np
from PIL import Image,ImageFilter
from human import *
cat=json.load(open(A+'catalog.json')); TEX=A+'textures/'
def base(sex,**x):
    s={f'macrodetails/caucasian-{sex}-young':.45,f'macrodetails/asian-{sex}-young':.3,f'macrodetails/african-{sex}-young':.25}
    if sex=='male': s|={f'macrodetails/universal-male-young-maxmuscle-averageweight':.55,'macrodetails/universal-male-young-averagemuscle-averageweight':.45}
    else: s|={'macrodetails/universal-female-young-averagemuscle-averageweight':1}
    E='expression/units/caucasian/'; f=1 if sex=='female' else 0
    s|={E+'mouth-corner-puller':.35,E+'mouth-compression':.25,E+'eyebrows-left-up':.5,E+'eyebrows-right-up':.5,E+'eyebrows-left-inner-up':.45,E+'eyebrows-right-inner-up':.45,E+'eye-left-opened-up':.35,E+'eye-right-opened-up':.35}
    if f: s|={'mouth/mouth-upperlip-volume-incr':.4,'mouth/mouth-lowerlip-volume-incr':.4,'head/head-oval':.4,'breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness':.45,'chin/chin-width-decr':.3}
    p=shape(s); b=p[B['regions']!=255]; print(sex,'height',np.ptp(b[:,1])); p*=(16.6 if f else 17.9)/np.ptp(b[:,1]); p[:,1]-=p[B['regions']!=255][:,1].min()+8.22
    return p
S=[base('male'),base('female')]
# ---- skeleton
KEEP=['root','spine04','spine02','neck01','head']+[f'{b}.{s}' for s in 'LR' for b in ('clavicle','upperarm01','lowerarm01','wrist','finger3-1','finger3-2','upperleg01','lowerleg01','foot','toe2-1')]
bones={b['name']:b for b in BM['bones']}; names=[b['name'] for b in BM['bones']]
def keep(n):
    s=n[-2:] if n[-2:] in ('.L','.R') else ''
    if n.startswith('finger') and not n.startswith('finger1'): return ('finger3-1' if '-1' in n else 'finger3-2')+s
    if n.startswith('toe'): return 'toe2-1'+s
    while n not in KEEP: n=bones[n]['parent'] or 'root'
    return n
K=[KEEP.index(keep(n)) for n in names]
def par(n):
    if n=='root': return -1
    if n.startswith('finger3-2'): return KEEP.index('finger3-1'+n[-2:])
    if n.startswith('finger3-1'): return KEEP.index('wrist'+n[-2:])
    if n.startswith('toe'): return KEEP.index('foot'+n[-2:])
    return KEEP.index(keep(bones[n]['parent']))
parent=[par(n) for n in KEEP]; joint=lambda p,k:p[BM['joints'][k]].mean(0)
heads=[np.array([joint(p,bones[n]['head']) for n in KEEP]) for p in S]
W=np.zeros((len(P0),len(KEEP)))
off=B['wOff']
for v in range(len(P0)):
    for j in range(off[v],off[v+1]): W[v,K[B['wBone'][j]]]+=B['wVal'][j]
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
# ---- parts: list of corners (position per shape, weights, uv, material)
hide=np.zeros(len(P0),bool)
def part(f):
    vs=[]; 
    for p in S: m,a,v,r,w=proxy(f,p); vs.append(v)
    hide[a['deleteVerts']]=True; ww=(W[r]*w[:,:,None]).sum(1); ww=np.maximum(ww,0); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9); uv=a['uvs'].reshape(-1,2); t=[]; o=0
    for s in map(int,a['faceSizes']):
        q=[(int(a['faceVerts'][o+k]),int(a['faceUVs'][o+k])) for k in range(s)]; o+=s
        for k in range(1,s-1): t.append((q[0],q[k],q[k+1]))
    t=np.array(t)
    if f.startswith('hair'):
        q=vs[0][t[...,0]]; t=t[(np.linalg.norm(q-np.roll(q,1,1),axis=2).max(1)<1.6)]
    return vs,ww,uv,t
hats={}
parts={'cloth':part('outfit_male_casualsuit01'),'shoe':part('shoes_shoes02'),'eye':part('eyes_low-poly'),'hair0':part('hair_short04'),'hair1':part('hair_ponytail01'),'brow':part('eyebrows_eyebrow008')}
fv=B['faceVerts'].reshape(-1,4).astype(int); fu=B['faceUVs'].reshape(-1,4).astype(int); buv=B['uvs'].reshape(-1,2)
ok=(B['regions'][fv]!=255).all(1)&~hide[fv].all(1)
# nothing of the body that lies under cloth or inside the mouth
hand=W[:,[KEEP.index(n) for n in KEEP if n[:5] in('wrist','finge')]].sum(1); top=W[:,[KEEP.index('head'),KEEP.index('neck01')]].sum(1); cu=buv[fu].mean(1)
low=S[0][:,1]<joint(S[0],bones['neck01']['head'])[1]-1.0
hd=(cu[:,0]>.62)&(cu[:,1]>.15)&(cu[:,1]<.84); hn=(hand[fv].mean(1)>.15)&(cu[:,1]<.2)&(cu[:,0]>.35); ch=(cu[:,1]>.86)&(cu[:,0]<.62)&(S[0][fv][:,:,1].mean(1)>4.6)&(abs(S[0][fv][:,:,0]).max(1)<1.6)
neck=(B['regions'][fv]!=255).all(1)&(S[0][fv][:,:,1].min(1)>3.2)&(S[0][fv][:,:,1].max(1)<6.6)&(abs(S[0][fv][:,:,0]).max(1)<1.5)&(cu[:,1]>.86)&(cu[:,0]<.62)
sel=(ok&(hd|hn|ch))|neck; kind=np.where(hd,0,np.where(hn,1,2))
t=[]
for f in np.nonzero(sel)[0]:
    q=list(zip(fv[f],fu[f])); t.append((q[0],q[1],q[2])); 
    if fv[f][0]!=fv[f][3]: t.append((q[0],q[2],q[3]))
parts['skin']=(S,W,buv,np.array(t))
for k,(vs,w,uv,t) in parts.items(): print(k,len(t),'tris uv',uv[t[...,1]].reshape(-1,2).min(0).round(3),uv[t[...,1]].reshape(-1,2).max(0).round(3))
np.savez('parts.npz',heads=np.array(heads),parent=parent,names=KEEP,**{f'{k}_{n}':np.array(x) for k,q in parts.items() for n,x in zip(('v','w','u','t'),q)})

def box(img,u0,v0,u1,v1,w,h):
    W0,H0=img.size; return img.crop((int(u0*W0),int((1-v1)*H0),int(u1*W0),int((1-v0)*H0))).resize((w,h),Image.LANCZOS)
SK=[(.622,.15,.998,.84,0,0,556,1024),(.355,.005,.77,.18,560,0,464,196),(.03,.86,.6,.985,560,200,464,102)]
EY=(0,0,1,1,560,310,256,256)
def put(uv,b,size):
    u0,v0,u1,v1,x,y,w,h=b; return np.stack([(x+(uv[...,0]-u0)/(u1-u0)*w)/size[0],1-(y+(1-(uv[...,1]-v0)/(v1-v0))*h)/size[1]],-1)
eye=Image.open(TEX+'eyes_brown.png').convert('RGB')
for n,f in (('light','skin_middleage_caucasian_male.jpg'),('mid','skin_young_asian_male.jpg'),('dark','skin_young_african_male.jpg')):
    im=Image.open(TEX+f).convert('RGB'); a=Image.new('RGB',(1024,1024),im.resize((1,1)).getpixel((0,0)))
    for b in SK: a.paste(box(im,*b[:4],*b[6:]),b[4:6])
    a.paste(eye.resize((256,256),Image.LANCZOS),(560,310)); a.save(f'skin_{n}.webp',quality=80); a.save(f'skin_{n}.png')
# corner uvs after packing
vs,w,uv,t=parts['skin']; kk=np.repeat(kind[np.nonzero(sel)[0]],[1 if fv[f][0]==fv[f][3] else 2 for f in np.nonzero(sel)[0]]); U={}
q=uv[t[...,1]]; o=np.zeros_like(q)
for i,b in enumerate(SK): o[kk==i]=put(q[kk==i],b,(1024,1024))
U['skin']=o; U['eye']=put(parts['eye'][2][parts['eye'][3][...,1]],EY,(1024,1024))
# hair: brightness and shape only, the colour comes from the game
H=[('hair0','hair_short04.png',(0,0,1,1,0,0,512,512)),('hair1','hair_ponytail01.png',(0,0,1,1,512,0,512,512)),('brow','eyebrows_eyebrow008.png',(0,0,1,1,0,512,512,512))]; a=Image.new('RGBA',(1024,1024))
for n,f,b in H:
    im=Image.open(TEX+f).convert('RGBA').resize(b[6:],Image.LANCZOS); x=np.asarray(im).astype(float); l=x[...,:3]@[.3,.59,.11]; al=x[...,3]; m=(l*al).sum()/al.sum(); l=np.clip(l/m*128,20,255) if n!='brow' else l*0+90; a.paste(Image.fromarray(np.dstack([l,l,l,al]).astype(np.uint8),'RGBA'),b[4:6]); U[n]=put(parts[n][2][parts[n][3][...,1]],b,(1024,1024))
a.save('hair.webp',quality=75,alpha_quality=80,exact=False)
# cloth: where every point of the picture is on the body, to paint the reflective bands exactly
C=(0,0,1,1,0,0,1024,1024); F=(0,0,1,1,1024,0,512,512); SZ=(1536,1024)
U['cloth']=put(parts['cloth'][2][parts['cloth'][3][...,1]],C,SZ); U['shoe']=put(parts['shoe'][2][parts['shoe'][3][...,1]],F,SZ)
def comps(t):
    pa=list(range(int(t.max())+1))
    def f(a):
        while pa[a]!=a: pa[a]=pa[pa[a]]; a=pa[a]
        return a
    for a,b,c in t: pa[f(a)]=f(b); pa[f(b)]=f(c)
    return np.array([f(a) for a,_,_ in t])
_v,_w,_u,_t=parts['cloth']; cc=comps(_t[...,1]); LOW=np.zeros(len(_t),bool)
for k in np.unique(cc):
    m=cc==k; LOW[m]=_v[0][_t[m][...,0]][...,1].mean()<-.3
armw=_w[:,[KEEP.index(n) for n in KEEP if n[:5] in('upper','lower','wrist','finge') and 'leg' not in n]].sum(1)
n=1024; pos=np.zeros((n,n,3)); bone=np.zeros((n,n),int)-1; vs,w,uv,t=parts['cloth']; dom=w.argmax(1)
G={k:(0 if k in('root','spine04','spine02','neck01','head') or k.startswith('clav') else 1 if k[:5] in('upper','lower','wrist','finge') and 'leg' not in k else 2) for k in KEEP}; G=np.array([G[k] for k in KEEP])
for ti_,tr in enumerate(t):
    a0,b0,c0=[np.array([uv[c[1]][0]*n,(1-uv[c[1]][1])*n]) for c in tr]; lo=np.floor(np.minimum(np.minimum(a0,b0),c0)).astype(int)-1; hi=np.ceil(np.maximum(np.maximum(a0,b0),c0)).astype(int)+1; lo=np.maximum(lo,0); hi=np.minimum(hi,n-1)
    X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5); d=(b0[0]-a0[0])*(c0[1]-a0[1])-(c0[0]-a0[0])*(b0[1]-a0[1])
    if abs(d)<1e-9: continue
    s1=((X-a0[0])*(c0[1]-a0[1])-(c0[0]-a0[0])*(Y-a0[1]))/d; s2=((b0[0]-a0[0])*(Y-a0[1])-(X-a0[0])*(b0[1]-a0[1]))/d; e=.12; m=(s1>-e)&(s2>-e)&(s1+s2<1+e); P=[vs[0][c[0]] for c in tr]; pp=(P[0]+s1[...,None]*(P[1]-P[0])+s2[...,None]*(P[2]-P[0])); xi=X[m].astype(int); yi=Y[m].astype(int); pos[yi,xi]=pp[m]; aw=[armw[c[0]] for c in tr]; bone[yi,xi]=2 if LOW[ti_] else np.where((aw[0]+s1*(aw[1]-aw[0])+s2*(aw[2]-aw[0]))[m]>.5,1,0)
bone0=bone.copy()
for _ in range(14):
    e=bone<0
    for ax,d in ((0,1),(0,-1),(1,1),(1,-1)):
        b2=np.roll(bone,d,ax); g=(bone<0)&(b2>=0); bone[g]=b2[g]; pos[g]=np.roll(pos,d,ax)[g]
x,y,z=pos[...,0],pos[...,1],pos[...,2]; band=np.zeros((n,n))
def stripe(d,on,half=.27,edge=.11):
    global band
    a=abs(d); band=np.where(on&(a<half),1,np.where(on&(a<half+edge)&(band<.9),.5,band))
J=dict(zip(KEEP,heads[0])); T=bone==0
stripe(y-2.35,T); stripe(y-1.6,T); stripe(abs(x)-.98,T&(y>2.6)&(abs(x)<1.6))
for arm in (J['upperarm01.L'],):
    a0,b0=J['upperarm01.L'],J['lowerarm01.L']; c0=J['wrist.L']; P=np.dstack([abs(x),y,z]); d1=(b0-a0)/np.linalg.norm(b0-a0); d2=(c0-b0)/np.linalg.norm(c0-b0); s1=((P-a0)@d1); s2=((P-b0)@d2); stripe(s1-1.25,(bone==1)); stripe(s2-1.35,(bone==1)&(s1>2.0))
stripe(y+4.55,bone==2); stripe(y+5.6,bone==2)
im=Image.open(TEX+'outfit_male_casualsuit01.jpg').convert('L').resize((n,n),Image.LANCZOS); g=np.asarray(im).astype(float); M=(bone0>=0).astype(float); bl=lambda a,r:np.asarray(Image.fromarray(a.astype(np.float32),'F').filter(ImageFilter.GaussianBlur(r))) if False else None
def blur(a,r):
    for ax in (0,1):
        for _ in range(3):
            c=np.cumsum(np.concatenate([np.zeros_like(a.take([0],ax)),a],ax),ax); i=np.arange(n); hi=np.minimum(i+r,n-1)+1; lo=np.maximum(i-r,0); a=(c.take(hi,ax)-c.take(lo,ax))/(2*r+1)
    return a
mean=blur(g*M,34)/np.maximum(blur(M,34),1e-3); fab=np.clip(150*(g/np.maximum(mean,12))**.85,40,240); fab=np.where(M>0,fab,150)
rgb=np.dstack([fab,band*255,np.where(bone==2,170,np.where(bone==0,85,0))]).astype(np.uint8)
at=Image.new('RGB',SZ,(150,0,0)); at.paste(Image.fromarray(rgb),(0,0)); sh=np.asarray(Image.open(TEX+'outfit_shoes02.jpg').convert('L').resize((512,512),Image.LANCZOS)); at.paste(Image.fromarray(np.dstack([sh,sh*0,sh*0+255])),(1024,0)); at.save('cloth.webp',quality=82); at.save('cloth.png')
nm=Image.new('RGB',SZ,(128,128,255)); nm.paste(Image.open(TEX+'outfit_male_casualsuit01_normal.jpg').convert('RGB').resize((n,n),Image.LANCZOS),(0,0)); nm.save('cloth_n.webp',quality=78)
# one list of corners per material, two shapes, with smooth normals
def normals(p,t):
    N=np.zeros_like(p); f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    for k in range(3): np.add.at(N,t[:,k],f)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def cap(p):
    f=fv[sel&(kind==0)]; q=p[np.unique(f)]; top=float(q[:,1].max()); r=q[abs(q[:,1]-(top-.95))<.12]; return [round(x,4) for x in (top,float((r[:,2].max()+r[:,2].min())/2),float(abs(r[:,0]).max()),float(np.ptp(r[:,2])/2))]
out={'names':KEEP,'parent':parent,'heads':[h.round(4).ravel().tolist() for h in heads],'sets':{},'cap':[cap(p) for p in S],'knuckle':[(joint(p,'finger5-1.L____head')-joint(p,'finger2-1.L____head')).round(4).tolist() for p in S]}
NB=normals(S[0],np.concatenate([fv[ok0][:,[0,1,2]] for ok0 in [(B['regions'][fv]!=255).all(1)]]+[fv[ok0][:,[0,2,3]] for ok0 in [(B['regions'][fv]!=255).all(1)]])); NB2=normals(S[1],np.concatenate([fv[(B['regions'][fv]!=255).all(1)][:,[0,1,2]],fv[(B['regions'][fv]!=255).all(1)][:,[0,2,3]]]))
for k,(vs,w,uv,t) in parts.items():
    vi=t[...,0].ravel(); uvc=U[k].reshape(-1,2); key={}; idx=[]; src=[]; us=[]
    for a,b in zip(vi,uvc.round(5)):
        q=(int(a),float(b[0]),float(b[1])); 
        if q not in key: key[q]=len(src); src.append(int(a)); us.append(q[1:])
        idx.append(key[q])
    if k=='skin': vs=[v-N*(hide[:,None]*.07) for v,N in zip(vs,[NB,NB2])]
    Ns=[NB,NB2] if k=='skin' else [normals(v,t[...,0].astype(int)) for v in vs]; src=np.array(src); ww=w[src].copy()
    if k[:4] in ('hair','brow','eye'): ww[:]=0; ww[:,KEEP.index('head')]=1
    ti=np.argsort(-ww,1)[:,:4]; tw=np.take_along_axis(ww,ti,1); tw/=tw.sum(1,keepdims=True)
    out['sets'][k]={'p':[v[src].round(4).ravel().tolist() for v in vs],'n':[N[src].round(4).ravel().tolist() for N in Ns],'u':np.array(us).round(5).ravel().tolist(),'bi':ti.ravel().tolist(),'bw':tw.round(4).ravel().tolist(),'i':idx}; print(k,len(src),len(idx)//3)
json.dump(out,open('raw.json','w'))
