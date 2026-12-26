import sys,math,numpy as np
from PIL import Image,ImageFilter,ImageDraw
N=1024
def bg(kind):
    y,x=np.mgrid[0:N,0:N].astype(np.float32);cx,cy=512,560;dx,dy=(x-cx)/N,(y-cy)/N;r=np.hypot(dx,dy);a=np.arctan2(dy,dx)
    a_,b_,c_=dict(fire=((255,226,96),(255,112,24),(120,14,20)),night=((120,240,255),(20,110,160),(8,16,48)))[kind]
    t=np.clip(r/.78,0,1)[...,None];A,B,C=[np.array(q,np.float32) for q in(a_,b_,c_)]
    im=np.where(t<.42,A+(B-A)*(t/.42),B+(C-B)*((t-.42)/.58))
    ray=(np.sin(a*13+.6)*.5+.5)**3*np.clip((r-.12)*2.2,0,.55);im=im*(1+ray[...,None]*.55)
    return Image.fromarray(np.clip(im,0,255).astype(np.uint8))
def make(src,kind,scale=1.0,dx=0,dy=0):
    im=bg(kind).convert('RGBA');rg=np.random.default_rng(3)
    # toz ve kıvılcım
    d=Image.new('RGBA',(N,N));g=ImageDraw.Draw(d)
    for i in range(46):
        X=rg.uniform(-40,N+40);Y=rg.normal(930,55);R=rg.uniform(60,140);c=(255,214,150,60) if kind=='fire' else(150,220,240,55);g.ellipse([X-R,Y-R,X+R,Y+R],fill=c)
    im.alpha_composite(d.filter(ImageFilter.GaussianBlur(26)))
    m=Image.open(src);b=m.getbbox();m=m.crop(b);k=scale*N/max(m.size);m=m.resize((int(m.width*k),int(m.height*k)),Image.LANCZOS);A_=m.getchannel('A');q=np.asarray(m.convert('RGB'),np.float32)/255;q=np.clip(q**.8*1.12,0,1);lu=q.mean(2,keepdims=True);q=np.clip(lu+(q-lu)*1.25,0,1);m=Image.fromarray((q*255).astype(np.uint8)).convert('RGBA');m.putalpha(A_)
    X=(N-m.width)//2+dx;Y=(N-m.height)//2+dy
    al=Image.new('L',(N,N));al.paste(m.getchannel('A'),(X,Y))
    sh=al.filter(ImageFilter.GaussianBlur(30)).point(lambda v:int(v*.7));im.paste((40,6,10) if kind=='fire' else (2,8,24),(0,18),sh.crop((0,0,N,N)))
    gl=al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4));im.paste((255,240,190),(0,0),gl)
    im.alpha_composite(m,(max(X,0),max(Y,0)),(max(-X,0),max(-Y,0)))
    # yanan farlar: beyaza yakın geniş parlak alanlar
    a=np.asarray(m.convert('RGB')).min(2);A=np.asarray(m.getchannel('A'));hh=m.height;L=np.where((a>232)&(A>200),255,0).astype(np.uint8);L[:int(hh*.34)]=0;L[int(hh*.68):]=0
    lm=Image.new('L',(N,N));lm.paste(Image.fromarray(L).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9)),(X,Y));glow=np.asarray(lm.filter(ImageFilter.GaussianBlur(34)),np.float32)*.9+np.asarray(lm.filter(ImageFilter.GaussianBlur(9)),np.float32)*.5
    f=np.asarray(im.convert('RGB'),np.float32);f=f+glow[...,None]*np.array([1,.86,.5],np.float32)*.8;im=Image.fromarray(np.clip(f,0,255).astype(np.uint8)).convert('RGBA')
    return im.convert('RGB')
if __name__=='__main__':
    O=sys.argv[1]
    full=make('/tmp/ic_b.png','night',.95,0,-10);mk=make('/tmp/ic_b.png','night',.74,0,0)
    for z,n in((180,'icon-180'),(192,'icon-192'),(512,'icon-512'),(48,'favicon-48')): full.resize((z,z),Image.LANCZOS).save(f'{O}/{n}.png')
    mk.resize((512,512),Image.LANCZOS).save(f'{O}/icon-maskable-512.png')
    S=Image.new('RGB',(1500,760),(200,205,212))
    def put(m,z,X,Y,r):
        k=Image.new('L',(512,512));ImageDraw.Draw(k).rounded_rectangle([0,0,511,511],int(512*r),fill=255);S.paste(m.resize((z,z),Image.LANCZOS),(X,Y),k.resize((z,z)))
    put(full,600,20,20,.225);put(mk,420,660,20,.5)
    for z,X in((180,660),(120,860),(80,1000),(48,1100)): put(full,z,X,470,.225)
    S.save('/tmp/m.jpg',quality=92)
