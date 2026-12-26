import sys;sys.path.insert(0,'/home/user/tools')
import numpy as np, json, mh, scipy.sparse as sp
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
OUT='/home/user/work/heroes/';import os;os.makedirs(OUT,exist_ok=True)
TX='/tmp/as/env/package/asset/'
V0,VT,G=mh.load();N=len(V0);BF=G['body']
F=np.array([f[0] for f in BF]);FT=np.array([f[1] for f in BF])
tri=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);trit=np.concatenate([FT[:,[0,1,2]],FT[:,[0,2,3]]])
tgt={n[:-7]:None for n in os.listdir('/home/user/work/tg')}
T=lambda n:(tgt.__setitem__(n,mh.target(n,N)) or tgt[n]) if tgt[n] is None else tgt[n]
# seyrek komşuluk (yumuşatma)
E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1),axis=0)
A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,N)).tocsr();dg=np.maximum(np.asarray(A.sum(1)).ravel(),1);Lp=sp.diags(1/dg)@A
def smooth(x,m,it,k=.6):
    x=x.copy()
    for _ in range(it): x=x+(m[:,None] if x.ndim>1 else m)*k*(Lp@x-x)
    return x
def normals(v):
    n=np.zeros_like(v);c=np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]])
    for i in range(3): np.add.at(n,tri[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
order=mh.order();WB={b:mh.WT.get(b,[]) for b in order}
W19=np.zeros((N,19))
for b in order:
    r=mh.red(b)
    for i,w in WB[b]: W19[int(i),r]+=w
W19/=np.maximum(W19.sum(1,keepdims=True),1e-9)
W19=np.stack([smooth(W19[:,j],np.ones(N),2) for j in range(19)],1);W19/=np.maximum(W19.sum(1,keepdims=True),1e-9)
def curl(v,ang):
    v=v.copy()
    for S in 'LR':
        w=mh.joint(v,f'wrist.{S}____head');k=[mh.joint(v,f'finger{i}-1.{S}____head') for i in (2,3,4,5)]
        side=k[3]-k[0];d=np.mean(k,0)-w;pal=np.cross(d,side);pal/=np.linalg.norm(pal)
        # avuç: gövdeye bakan taraf
        body=np.array([0,w[1],w[2]])-w
        if pal@body<0: pal=-pal
        for fi in (2,3,4,5,1):
            M=np.eye(4);acc=np.zeros((N,3));tot=np.zeros(N)
            R=np.eye(3);T0=np.zeros(3)
            for ph in (1,2,3):
                b=f'finger{fi}-{ph}.{S}';h=mh.joint(V0 if 0 else v0c[0],b+'____head');t=mh.joint(v0c[0],b+'____tail')
                ax=np.cross(t-h,pal);a=ang*(0.45 if fi==1 else 1)*(0.75 if ph==1 else 1)
                Rl=mh.rot(ax,a); # yerel dönüş, zincir
                R2=R@Rl;T0=R@(h-Rl@h)+T0;R=R2
                ids=np.array([int(i) for i,_ in WB[b]]);ws=np.array([x for _,x in WB[b]])
                acc[ids]+=ws[:,None]*((v0c[0][ids]@R.T+T0)-v0c[0][ids])
            v+=acc
    return v
v0c=[None]
def body(mix,ideal=0.0):
    d=np.zeros((N,3))
    for s,w in mix['sex'].items():
        for r in ('caucasian','asian','african'): d+=w/3*T(f'{r}-{s}-young')
        for (m,wt),x in mix['bw'].items(): d+=w*x*T(f'universal-{s}-young-{m}muscle-{wt}weight')
    return V0+d
# --- uv raster ---
RES=1024
def raster():
    px=VT*[RES,RES];px[:,1]=RES-px[:,1];buf=-np.ones((RES,RES),int);bc=np.zeros((RES,RES,3),np.float32)
    for k,t in enumerate(trit):
        a,b,c=px[t];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-.6).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+.6).astype(int)
        x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,RES-1),min(y1,RES-1)
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(D)<1e-9: continue
        l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/D;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/D;l2=1-l0-l1
        m=(l0>=-.001)&(l1>=-.001)&(l2>=-.001);s=buf[y0:y1+1,x0:x1+1];s[m]=k;bc[y0:y1+1,x0:x1+1][m]=np.stack([l0,l1,l2],-1)[m]
    return buf,bc
buf,bc=raster();mask=buf>=0
idx=distance_transform_edt(~mask,return_indices=True,return_distances=False)
def tex(attr): # tepe noktası niteliği -> doku
    a=attr[tri[np.maximum(buf,0)]];r=(a*bc[...,None]).sum(2) if attr.ndim>1 else (a*bc).sum(2);return r[idx[0],idx[1]]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
line=lambda d,w:np.exp(-(d/w)**2)
rs=np.random.RandomState(4)
def noise3(P,f,seed=0):
    r=np.random.RandomState(seed);g=r.rand(48,48,48);q=(P*f)%48;return map_coordinates(g,[q[...,i] for i in range(3)],order=1,mode='grid-wrap')
def fbm(P,f,o=4,seed=0): return sum(noise3(P,f*2**i,seed+i)*.5**(i+1) for i in range(o))/(1-.5**o)
def worley(P,f,seed=1):
    from scipy.spatial import cKDTree
    lo,hi=P.reshape(-1,3).min(0),P.reshape(-1,3).max(0);n=int(np.prod((hi-lo)*f)+20);pts=np.random.RandomState(seed).rand(min(n,60000),3)*(hi-lo)+lo;t=cKDTree(pts);d,i=t.query(P.reshape(-1,3),k=2);return d[:,0].reshape(P.shape[:-1])*f,(d[:,1]-d[:,0]).reshape(P.shape[:-1])*f,i[:,0].reshape(P.shape[:-1])
photo={}
def triplanar(name,P,Nn,s,ch=None):
    if name not in photo: photo[name]=np.asarray(Image.open(TX+name).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255
    im=photo[name];w=np.abs(Nn)**4;w/=w.sum(-1,keepdims=True);o=0
    for ax,(i,j) in enumerate([(2,1),(0,2),(0,1)]):
        u=(P[...,i]*s*1024)%1024;q=(P[...,j]*s*1024)%1024;o=o+w[...,ax:ax+1]*np.stack([map_coordinates(im[...,c],[q,u],order=1,mode='grid-wrap') for c in range(3)],-1)
    return o
HERO={}
def params(v):
    j=lambda n:mh.joint(v,n+'____head');P=v;o={}
    crot=j('upperleg01.L')[1];neck=j('neck01')[1];o['ty']=(P[:,1]-crot)/(neck-crot);sh=abs(j('upperarm01.L')[0]);o['tx']=P[:,0]/sh
    for S,s in (('L',1),('R',-1)):
        for nm,chain in (('a',['upperarm01','lowerarm01','wrist','finger3-1']),('l',['upperleg01','lowerleg01','foot','toe2-1'])):
            q=[j(f'{c}.{S}') for c in chain];best=np.full(N,1e9);t=np.zeros(N);rel=np.zeros((N,3))
            for i in range(3):
                a,b=q[i],q[i+1];d=b-a;L=np.linalg.norm(d);u=((P-a)@d)/L**2;uc=np.clip(u,0 if i else -1,1 if i<2 else 2);c=a+uc[:,None]*d;ds=np.linalg.norm(P-c,axis=1)+(1e6*(P[:,1]>q[2][1]+1.2) if nm=='l' and i==2 else 0);m=ds<best;best[m]=ds[m];t[m]=i+uc[m];rel[m]=(P-c)[m]
            o[nm+'t'+S]=t;o[nm+'r'+S]=rel;o[nm+'d'+S]=best
    return o
def make(i,mix,paint,shape=None,grip=.55,ideal=None):
    v=body(mix);
    if ideal:
        pass
    v0c[0]=v;v=curl(v,grip)
    # göğüs ve ayak parmaklarını yumuşat: her yer kostüm
    ty=params(v);w=W19;foot=w[:,11]+w[:,18];tors=w[:,1]+w[:,2]+w[:,0]
    v=smooth(v,np.clip(tors,0,1)*.9*(np.abs(ty['ty']-.70)<.24),45)
    # göğüs ucu ve kasık kabarıklığını derinlik yönünde düzle
    q=normals(v);H_=(v[:,1]-v[:,1].min())/np.ptp(v[:,1]);fr=np.clip(q[:,2]*3,0,1)
    m1=fr*(np.abs(ty['ty']-.70)<.27)*(np.abs(v[:,0])<1.9)*(i==2);m2=fr*(H_>.40)*(H_<.54)*(np.abs(v[:,0])<1.0)
    m3=np.clip(-q[:,2]*3,0,1)*(H_>.42)*(H_<.62)*(np.abs(v[:,0])<1.9)*(tors+w[:,8]+w[:,15]>.2)
    v=v.copy();v[:,2]=smooth(v[:,2],np.maximum(np.maximum(m1,m2),m3).astype(float),260)
    n=normals(v);v=v+n*(foot[:,None])*.07;fm=ss(.3,.8,foot);v=smooth(v,fm,30)
    if shape is not None: v=shape(v,ty)
    n=normals(v);cav=-((Lp@v-v)*n).sum(1);cav=smooth(cav,np.ones(N),2);ao=np.clip(.86+cav*9,.35,1);big=smooth(-((Lp@v-v)*n).sum(1),np.ones(N),14);ao=np.clip(ao+big*14,.25,1)
    pr=params(v);D={k:tex(x) for k,x in pr.items()};D['P']=tex(v);D['N']=tex(n);D['N']/=np.linalg.norm(D['N'],axis=-1,keepdims=True)
    D['w']=tex(W19);D['ao']=tex(ao);R=paint(D)
    # yükseklikten normal
    h=gaussian_filter(R['h'],.6);S=tex_scale(v);gy,gx=np.gradient(h);nx=-gx*S;nyy=gy*S;nz=np.ones_like(h);l=np.sqrt(nx**2+nyy**2+1);nm=np.stack([nx/l,nyy/l,nz/l],-1)*.5+.5
    save=lambda a,n,q=88:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(OUT+n,quality=q,subsampling=0 if 'n' in n[-6:] else 1)
    save(np.stack([R['m'],R['s'],R['g']],-1),f'h{i}_c.jpg',90);save(np.stack([D['ao']*R.get('sh',1),R['r'],R['mt']],-1),f'h{i}_o.jpg',88);save(nm,f'h{i}_n.jpg',90)
    HERO[i]=dict(v=v,joints=np.array([mh.joint(v,b+'____head') for b in mh.SET]),eyeL=v[np.unique([x for f in G['helper-l-eye'] for x in f[0]])],tips=[mh.joint(v,'head____tail')])
    print(i,'ok',v[np.unique(F)].min(0),v[np.unique(F)].max(0));return v,D,R
def tex_scale(v): # yüksekliği (birim) doku eğimine çevir
    a=np.linalg.norm(v[tri[:,1]]-v[tri[:,0]],axis=1);b=np.linalg.norm((VT[trit[:,1]]-VT[trit[:,0]])*RES,axis=1);k=b/np.maximum(a,1e-6);return tex(smooth(np.bincount(tri[:,0],k,N)/np.maximum(np.bincount(tri[:,0],minlength=N),1),np.ones(N),4))
exec(open('/home/user/tools/paint.py').read())
if __name__=='__main__':
    # ortak topoloji: uv dikişlerinde ayrılmış tepe noktaları
    key=np.stack([tri.ravel(),trit.ravel()],1);u,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();nv=len(u);print('vert',nv,'tri',len(tri))
    sel=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(6)
    top4=np.argsort(-W19,1)[:,:4];w4=np.take_along_axis(W19,top4,1);w4/=w4.sum(1,keepdims=True)
    np.savez(OUT+'topo.npz',idx=inv.reshape(-1,3),src=u[:,0],uv=VT[u[:,1]],j=top4[u[:,0]],w=w4[u[:,0]])
    for i in sel:
        v,D,R=make(i,**SPEC[i]);np.savez(OUT+f'g{i}.npz',v=v[u[:,0]],joints=HERO[i]['joints'],eye=HERO[i]['eyeL'],tip=HERO[i]['tips'][0])
