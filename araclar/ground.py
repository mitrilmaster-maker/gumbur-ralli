# Zemin, kaya ve kabuk dokularını küçültür; çam dalı ve ot dokularını çizer.
import numpy as np,math,random
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
X='/tmp/as/env/package/asset/';A='/home/user/game/assets/'
def lum(a): return a@np.array([.3,.59,.11],np.float32)
def pack(src,out,rc,rn,grade,q=80):
    d=X+f'{src}_2k_jpg/{src}_'
    c=np.asarray(Image.open(d+'diff_2k.jpg').convert('RGB').resize((rc,rc),Image.LANCZOS)).astype(np.float32)/255
    c=grade(c);Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(A+out+'_c.webp',quality=q,method=6)
    n=np.asarray(Image.open(d+'nor_2k.jpg').convert('RGB').resize((rn,rn),Image.LANCZOS)).copy()
    r=np.asarray(Image.open(d+'rough_2k.jpg').convert('L').resize((rn,rn),Image.LANCZOS)); n[...,2]=r
    Image.fromarray(n).save(A+out+'_n.webp',quality=82,method=6)
def sat(c,s,g=(1,1,1)): l=lum(c)[...,None]; return (l+(c-l)*s)*np.array(g,np.float32)
def grass(c):
    g=np.clip((c[...,1]-c[...,2])*4,0,1)[...,None]; l=lum(c)[...,None]
    green=l*np.array([.86,1.12,.42],np.float32); return sat(c,.55,(.95,.92,.86))*(1-g)+green*g
pack('forrest_ground_03','dirt',1024,1024,lambda c:sat(c,.8,(.92,.88,.84)))
pack('aerial_grass_rock','grass',1024,1024,grass)
pack('mossy_rock','rock',1024,512,lambda c:sat(c,.8))
pack('sandstone_cracks','sand',1024,512,lambda c:sat(c,.9))
pack('rock_05','lava',1024,512,lambda c:sat(c,.4,(.62,.58,.62)))
pack('bark_brown_02','bark',512,512,lambda c:sat(c,.7))
def branch():
    S=2048;im=Image.new('RGBA',(S,S),(48,66,34,0));d=ImageDraw.Draw(im);R=random.Random(4)
    def needles(x0,y0,x1,y1,L,dens,shade):
        n=int(math.hypot(x1-x0,y1-y0)/dens);a=math.atan2(y1-y0,x1-x0)
        for i in range(n):
            t=i/n;x=x0+(x1-x0)*t;y=y0+(y1-y0)*t
            for s in(-1,1):
                b=a+s*R.uniform(.45,1.05);l=L*R.uniform(.7,1.1)*(1-.45*t);k=shade*R.uniform(.62,1.25)
                tip=t>.75; col=(int((74 if tip else 48)*k),int((104 if tip else 76)*k),int((44 if tip else 40)*k),255)
                d.line((x,y,x+math.cos(b)*l,y+math.sin(b)*l),fill=col,width=R.choice((7,8,10)))
    # dal: altta sap, yukarı doğru uç
    cx=S/2
    twigs=[]
    for i in range(15):
        t=.05+i/15*.88;y=S*(1-t)-20;W=S*.47*(1-t)**.75*(.75+.25*math.sin(i*2.4)) if t>.1 else S*.36
        for s in(-1,1):
            an=R.uniform(.45,.7);w=max(60,W*R.uniform(.82,1.05));twigs.append((cx,y+R.uniform(-30,30),cx+s*w,y-w*an+R.uniform(-20,20)))
    for q,(x0,y0,x1,y1) in enumerate(twigs):
        sh=.72+.4*(q/len(twigs))
        for k in range(1,5):
            t=k/5;px=x0+(x1-x0)*t;py=y0+(y1-y0)*t;l=(1-t)*S*.13+40
            for s in(-1,1):
                a=math.atan2(y1-y0,x1-x0)+s*.7;needles(px,py,px+math.cos(a)*l,py+math.sin(a)*l,58,9,sh*.9)
        d.line((x0,y0,x1,y1),fill=(70,52,36,255),width=11);needles(x0,y0,x1,y1,66,8,sh)
    d.line((cx,S,cx,60),fill=(74,54,38,255),width=20);needles(cx,S*.7,cx,30,70,8,1.1)
    im=im.resize((512,512),Image.LANCZOS);a=np.asarray(im).copy()
    # kenar rengi taşırma: saydam yerler yeşil kalsın
    m=a[...,3:]/255.;rgb=a[...,:3].astype(float);b=np.asarray(Image.fromarray((rgb*m).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))).astype(float);w=np.asarray(Image.fromarray((m[...,0]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))).astype(float)[...,None]/255
    a[...,:3]=np.where(m>.4,rgb,b/np.maximum(w,.02)).clip(0,255);Image.fromarray(a).save(A+'needle.webp',quality=88,method=6,exact=True)
def tuft():
    W,H=1024,1024;im=Image.new('RGBA',(W,H),(70,86,38,0));d=ImageDraw.Draw(im);R=random.Random(7)
    for i in range(210):
        x=W/2+R.gauss(0,W*.2);h=H*R.uniform(.35,.96)*(1-abs(x-W/2)/W*.9);bend=(x-W/2)*R.uniform(.1,.75)+R.uniform(-90,90);w=R.uniform(7,14);k=R.uniform(.6,1.25);dry=R.random()<.28
        base=np.array((150,132,78) if dry else (78,104,40))*k;P=[]
        for j in range(9):
            t=j/8;P.append((x+bend*t*t,H-h*t*(1-.12*t*abs(bend)/200),w*(1-t)+1.5))
        for j in range(8):
            c=tuple(int(v*(.45+.65*j/8)) for v in base)+(255,);a,b=P[j],P[j+1];d.polygon([(a[0]-a[2],a[1]),(a[0]+a[2],a[1]),(b[0]+b[2],b[1]),(b[0]-b[2],b[1])],fill=c)
    im=im.resize((256,256),Image.LANCZOS);a=np.asarray(im).copy();m=a[...,3]<90;a[m,:3]=(74,92,40);Image.fromarray(a).save(A+'tuft.webp',quality=88,method=6,exact=True)
branch();tuft()
