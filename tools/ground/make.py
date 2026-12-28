"""Four seamless grey pictures in one strip for the ground: cracked sand and soil (photos, Poly Haven, CC0), grass and asphalt (drawn here).
python3 make.py <folder with the unpacked npm package aframe-enviropacks> <out.webp>"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
src,out=sys.argv[1:3]; N=512; rg=np.random.default_rng(4)
def blur(a,s):
    f=np.fft.fftfreq(a.shape[0])[:,None]; g=np.fft.fftfreq(a.shape[1])[None]; return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s)**2*(f*f+g*g))))
def level(a,sd=30,flat=70):
    a=a-blur(a,flat); a=a/a.std()*sd; return np.clip(128+a,0,255)
def photo(f): return level(np.asarray(Image.open(src+f).convert('L').resize((N,N),Image.LANCZOS)).astype(float))
def grass():
    K=N*2; im=Image.new('L',(K,K),70); d=ImageDraw.Draw(im)
    for i in range(26000):
        x,y=rg.random(2)*K; a=rg.normal(-1.57,.75); l=rg.uniform(14,38); v=int(np.clip(60+150*i/26000+rg.normal(0,28),20,255)); w=int(rg.integers(2,5)); x2=x+np.cos(a)*l; y2=y+np.sin(a)*l
        for ox in (-K,0,K):
            for oy in (-K,0,K):
                if -60<x+ox<K+60 and -60<y+oy<K+60: d.line((x+ox,y+oy,x2+ox,y2+oy),fill=v,width=w)
    return level(np.asarray(im.resize((N,N),Image.LANCZOS)).astype(float),34)
def asphalt():
    a=rg.normal(0,1,(N,N)); s=blur(a,1.1); s/=s.std(); b=blur(rg.normal(0,1,(N,N)),5); b/=b.std(); st=(blur(rg.random((N,N)),1.3)); st=(st-st.mean())/st.std(); return np.clip(128+s*16+b*6+np.where(st>1.6,45,0),0,255)
strip=np.concatenate([photo('/asset/sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg'),photo('/asset/forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg'),grass(),asphalt()],0).astype(np.uint8)
Image.fromarray(strip,'L').save(out,quality=62)
