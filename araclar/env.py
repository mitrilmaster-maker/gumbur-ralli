import numpy as np
from PIL import Image
X='/tmp/as/env/package/asset/';A='/home/user/game/assets/'
def rd(p):
    b=open(p,'rb').read();i=b.index(b'\n\n')+2;e=b.index(b'\n',i);r=b[i:e].split();h,w=int(r[1]),int(r[3]);p=e+1;o=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        assert b[p]==2 and b[p+1]==2;p+=4
        for c in range(4):
            x=0
            while x<w:
                n=b[p];p+=1
                if n>128: o[y,x:x+n-128,c]=b[p];p+=1;x+=n-128
                else: o[y,x:x+n,c]=np.frombuffer(b,np.uint8,n,p);p+=n;x+=n
    return o[...,:3].astype(np.float32)*np.ldexp(1.,o[...,3:].astype(int)-136)
def wr(p,a):
    h,w,_=a.shape;m=a.max(-1);e=np.where(m>1e-9,np.floor(np.log2(np.maximum(m,1e-9)))+1,0);s=np.ldexp(256.,-e.astype(int));o=np.concatenate([np.clip(a*s[...,None],0,255),(e+128)[...,None]],-1).astype(np.uint8)
    out=b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%(h,w)
    for y in range(h):
        out+=bytes([2,2,w>>8,w&255])
        for c in range(4):
            r=o[y,:,c];x=0
            while x<w:
                n=1
                while x+n<w and n<127 and r[x+n]==r[x]: n+=1
                if n>3: out+=bytes([128+n,r[x]]);x+=n
                else:
                    q=x
                    while q<w and q-x<128 and not(q+3<w and r[q]==r[q+1]==r[q+2]==r[q+3]): q+=1
                    out+=bytes([q-x])+r[x:q].tobytes();x=q
    open(p,'wb').write(out);print(p,len(out))
def down(a,w):
    f=a.shape[1]//w;return a[:a.shape[0]//f*f].reshape(w//2,f,w,f,3).mean((1,3))
if __name__=='__main__':
    for n,f in (('day','abandoned_tank_farm_02_2k'),('dusk','the_sky_is_on_fire_2k'),('night','dikhololo_night_edit_1k'),('studio','large_corridor_1k')):
        a=rd(X+'hdris/'+f+'.hdr');print(n,a.shape,a.mean((0,1)),a.max(),np.unravel_index(a.sum(-1).argmax(),a.shape[:2]));a=np.minimum(a,16);wr(A+n+'.hdr',down(a,256))
    if 0:
     for n,f in (('day','abandoned_tank_farm_02'),('dusk','the_sky_is_on_fire'),('night','dikhololo_night_edit')):
        Image.open(X+'backstops/'+f+'.jpg').convert('RGB').resize((2048,1024),Image.LANCZOS).crop((0,0,2048,560)).save(A+n+'.webp',quality=82,method=6)
