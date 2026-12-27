z=lambda D:np.zeros(D['ty'].shape)
def limb(D):
    w=D['w'];arm={'L':w[...,6:9].sum(-1),'R':w[...,13:16].sum(-1)};leg={'L':w[...,9:12].sum(-1),'R':w[...,16:19].sum(-1)}
    A=arm['L']+arm['R'];L=leg['L']+leg['R'];at=np.where(D['P'][...,0]>0,D['atL'],D['atR']);lt=np.where(D['P'][...,0]>0,D['ltL'],D['ltR'])
    ar=np.where((D['P'][...,0]>0)[...,None],D['arL'],D['arR']);lr=np.where((D['P'][...,0]>0)[...,None],D['lrL'],D['lrR']);head=w[...,4]+w[...,3]*.0
    return A,L,at,lt,ar,lr,head
def base(D,main,second,glow,r,m,h,sh=1): return dict(m=main,s=second,g=glow,r=r,mt=m,h=h,sh=sh)
# kesişen panel çizgileri: maskeyi al, sınırına oyuk koy
def edge(mask,w=1.6): gy,gx=np.gradient(gaussian_filter(mask.astype(float),w));return np.clip(np.hypot(gx,gy)*w*3.2,0,1)
def p0(D):
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D)
    d1,e,_=worley(P+.25*(np.stack([noise3(P,1.3,k) for k in (1,2,3)],-1)-.5),.95);d2,e2,_=worley(P,3.2,7)
    rock=triplanar('rock_05_2k_jpg/rock_05_diff_2k.jpg',P,Nn,.16).mean(-1);moss=triplanar('mossy_rock_2k_jpg/mossy_rock_diff_2k.jpg',P,Nn,.12).mean(-1);k=(rock*.75+moss*.45);k=(k-k.mean())/k.std()
    crack=1-ss(0,.13,e);fine=1-ss(0,.09,e2);snow=ss(.45,.75,Nn[...,1]+.35*(fbm(P,2.2)-.5)*2)*ss(4.4,5.6,P[...,1])
    glow=(1-ss(0,.06,e))*ss(.47,.6,fbm(P,.8,3,5))*(1-snow)*(1-.0*head)
    sh=np.clip(.62+k*.2,.18,1.15)*(1-.55*crack)*(1-.25*fine);h=k*.012-crack*.09-fine*.025+snow*.05
    return base(D,(1-snow)*.92,snow,glow,np.where(snow>.5,.75,.88-.1*k*.3),z(D),h,np.clip(sh+snow*.5,0,1))
def p1(D):
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D);ty,tx=D['ty'],D['tx']
    joint=np.clip(line(at-1,.13)*A+line(at-2,.09)*A+line(at-.0,.1)*A*.0+line(lt-1,.13)*L+line(lt-2,.1)*L+line(ty-.38,.055)*(1-A)*(1-L)+(head>.5)*0,0,1);J=ss(.35,.5,joint)
    pan=np.zeros_like(ty)
    for q in (.45,1.45,2.35): pan=np.maximum(pan,line(at-q,.02)*A)
    for q in (.3,.62,1.4,1.72): pan=np.maximum(pan,line(lt-q,.014)*L)
    T_=(1-A)*(1-L)*(1-head)
    for q in (.52,.93,.18): pan=np.maximum(pan,line(ty-q,.009)*T_)
    pan=np.maximum(pan,line(P[...,0],.022)*T_*(ty>.52)*(ty<.93)*0+line(np.abs(tx)-.62,.012)*T_*(ty>.52))
    trim=np.clip(line(at-1.2,.045)*A+line(at-1.84,.05)*A+line(at-.78,.045)*A+line(lt-.84,.04)*L+line(lt-1.18,.04)*L+line(lt-1.86,.05)*L+line(ty-.44,.02)*T_+line(ty-.31,.025)*T_,0,1);TR=ss(.4,.6,trim)*(1-J)
    ribs=.5+.5*np.sin((at*A+lt*L+ty*T_*2.2)*150)
    br=noise3(P*[1,14,1],2.2,3);sc=fbm(P,3.5,4,9);wear=ss(.62,.72,sc)
    h=-pan*.05+TR*.045+J*(ribs*.03-.05);riv=np.zeros_like(ty)
    for q,arr,m in ((at,A,A>.5),):
        ang=np.arctan2(ar[...,2],ar[...,1]+1e-6)
        for c in (1.27,1.77,.7): riv=np.maximum(riv,((np.hypot((at-c)*2.6,(((ang/(np.pi/5))+.5)%1-.5)*.33))<.035)*A)
    ang=np.arctan2(lr[...,0],lr[...,2]);
    for c in (.92*0+.76,1.27,1.78): riv=np.maximum(riv,((np.hypot((lt-c)*3.8,(((ang/(np.pi/5))+.5)%1-.5)*.45))<.045)*L)
    riv=gaussian_filter(riv.astype(float),.8)*(1-J);h=h+riv*.03
    hand=ss(2.0,2.1,at)*A;foot=ss(1.95,2.05,lt)*L;dk=np.clip(J+hand*.9+foot*.8,0,1)
    main=(1-dk)*(1-TR)*(1-riv);sec=np.clip(TR+riv,0,1)*(1-J)
    r=np.where(dk>.5,.62,.30+.16*br+.18*wear);m=np.where(dk>.5,.05,.92);sh=(1-.55*pan)*(.86+.14*br)*(1-.18*wear)*np.where(J>.5,.6+.4*ribs,1)
    return base(D,main,sec,z(D),r,m,h,sh)
def p2(D):
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D);ty,tx=D['ty'],D['tx'];T_=(1-A)*(1-L)*(1-head)
    ang=np.arctan2(lr[...,0]*np.sign(P[...,0]),lr[...,2]);
    swirl=.5+.5*np.sin(at*26+np.arctan2(ar[...,2],ar[...,1])*1.0);swl=.5+.5*np.sin(lt*24+np.arctan2(lr[...,2],lr[...,0]))
    fore=ss(1.12,1.16,at)*(1-ss(1.86,1.9,at))*A;shin=ss(1.14,1.17,lt)*(1-ss(1.82,1.85,lt))*L
    st=ss(.42,.5,np.abs(tx)+.12*np.sin(ty*7))*(1-ss(.60,.68,np.abs(tx)+.12*np.sin(ty*7)))*T_*(ty>.12)
    sidel=ss(.75,.85,np.cos(ang-1.57))*L*(lt<1.12)
    c=np.clip(ss(.45,.55,swirl)*fore+ss(.45,.55,swl)*shin+st+sidel+ss(2.0,2.04,at)*A+ss(1.95,2.0,lt)*L,0,1)
    chest=np.hypot(tx*1.0,(ty-.7)*1.65);em=(chest<.2)*(Nn[...,2]>0);ring=(np.abs(chest-.235)<.03)*(Nn[...,2]>0);hx,he,_=worley(P,3.4,3)
    c=np.where(em,0,np.where(ring,1,c));g=em*.0+0*c;mm=(1-c)
    dots=ss(.0,.1,he);h=fore*(swirl**.5)*.05+shin*(swl**.5)*.05-edge(st+sidel)*.02+ (1-dots)*-.006*T_+em*.04*np.sqrt(np.clip(1-(chest/.2)**2,0,1))
    dk=np.clip(line(ty-.33,.018)*T_,0,1)
    return base(D,mm*(1-dk),c*(1-dk),np.where(em,.0,0)+0*c,.17+.1*fbm(P,3)-.05*em,z(D),h,1-.3*edge(np.clip(c,0,1)))
def p3(D):
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D);ty,tx=D['ty'],D['tx'];T_=(1-A)*(1-L)*(1-head);fr=Nn[...,2]>-.1
    lea=triplanar('Metal035_2K-JPG/Metal035_2K_Roughness.jpg',P,Nn,.35).mean(-1);lea=(lea-lea.mean())/(lea.std()+1e-6)
    glove=ss(1.62,1.66,at)*A;boot=ss(1.28,1.31,lt)*L;belt=(np.abs(ty-.30)<.035)*T_
    strap=((np.abs(np.abs(tx)-.55+(ty-.6)*.22)<.075)*(ty>.33)*T_+ (np.abs(ty-.62)<.02)*T_*(np.abs(tx)<.6)*fr)
    chev=np.abs(tx)*.55+ (ty-.93);yoke=(chev>-.13)*T_*fr;pants=(L>.5)*(1-boot)+(ty<.30)*T_
    cuff=(np.abs(at-1.58)<.05)*A;shl=(at<.55)*A;quilt=np.sin((P[...,1]*1+P[...,0]*np.sign(P[...,0]))*13)*np.sin((P[...,1]-P[...,0]*np.sign(P[...,0]))*13)
    dk=np.clip(glove+boot+belt+strap,0,1);sec=np.clip(yoke+pants*1.0+cuff+(np.abs(at-.62)<.05)*A,0,1)*(1-dk);mn=(1-dk)*(1-sec)
    zipp=line(P[...,0],.035)*T_*fr*(ty>.33)*(ty<.92);wr=fbm(P*[1,1.6,1],2.6,4,2);fold=line(at-1,.18)*A+line(lt-1,.16)*L+line(ty-.38,.08)*T_
    h=(wr-.5)*.06+(wr-.5)*fold*.16+dk*.055+shl*np.abs(quilt)**.5*.03-edge(sec)*.02-zipp*.03
    st=(edge(dk,2.5)>.25)*(edge(dk,2.5)<.6)*((np.sin((P@np.array([1,1.3,.7]))*60))>0)
    r=np.where(dk>.5,.46+.06*lea,.82);sh=(.82+.25*(wr-.5))*(1-.35*edge(np.clip(sec+dk,0,1)))*(1+.03*lea*dk)
    return base(D,mn,np.clip(sec+st*.7*dk,0,1),z(D),r,zipp*.9,h,np.clip(sh,0,1))
def hexg(P2,s):
    q=P2*s;a=np.stack([q[...,0]*2/np.sqrt(3),q[...,1]-q[...,0]/np.sqrt(3)],-1);x,y=a[...,0],a[...,1];zc=-x-y;rx,ry,rz=np.round(x),np.round(y),np.round(zc);dx,dy,dz=abs(rx-x),abs(ry-y),abs(rz-zc);m=(dx>dy)&(dx>dz);rx=np.where(m,-ry-rz,rx);ry=np.where(~m&(dy>dz),-rx-rz,ry);cx=rx*np.sqrt(3)/2;cy=ry+rx/2;d=np.stack([q[...,0]-cx,q[...,1]-cy],-1);return np.maximum(np.abs(d[...,0])*np.sqrt(3)/2*1+np.abs(d[...,1])/2,np.abs(d[...,1]))
def p4(D):
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D);ty,tx=D['ty'],D['tx'];T_=(1-A)*(1-L)*(1-head);fr=Nn[...,2]
    hx=hexg(np.stack([P[...,0]+P[...,2]*np.sign(P[...,0])*.7,P[...,1]],-1),4.6);hl=ss(.40,.48,hx)
    ang=np.arctan2(lr[...,0]*np.sign(P[...,0]),lr[...,2]);aa=np.arctan2(ar[...,2],ar[...,1])
    pl=np.zeros_like(ty)
    pec=(ty>.62)*(ty<.88)*(np.abs(tx)<.78)*(np.abs(tx)>.06)*(fr>0)*T_
    for k in range(4): pl+=((np.abs(ty-(.56-k*.055))<.022)*(np.abs(tx)<.42-k*.03)*(np.abs(tx)>.05)*(fr>.1))*T_
    armp=((at>.12)*(at<.62)+(at>1.2)*(at<1.8))*A*(np.cos(aa-.6)>-.2);legp=((lt>.2)*(lt<.78)*(np.abs(ang)<1.1)+(lt>1.18)*(lt<1.82)*(np.abs(ang)<1.3)+(np.abs(lt-1)<.11)*(np.abs(ang)<.9))*L
    plate=np.clip(pec+pl+armp+legp,0,1).astype(float);pe=edge(plate,1.5);
    gl=np.clip(line(at-.68,.016)*A+line(at-1.86,.018)*A+line(ang-1.45,.045)*L*(lt>.1)*(lt<1.9)+line(lt-1.88,.012)*L+line(np.abs(tx)-.05-.7*np.clip(ty-.62,0,1)*1.6,.022)*T_*(ty>.45)*(ty<.86)*(fr>0),0,1);gl=ss(.35,.7,gl)
    belt=(np.abs(ty-.29)<.045)*T_;h=plate*.075-hl*(1-plate)*.022-gl*.03-pe*.02;hand=ss(1.98,2.02,at)*A;ft=ss(1.93,1.97,lt)*L
    mn=np.clip(plate+.35*(1-plate)*(1-hand)*(1-ft),0,1)*(1-belt)*(1-gl);return base(D,mn,belt*.95,gl,np.where(plate>.5,.34+.12*fbm(P,4),.68),plate*.35,h,(1-.4*pe)*(1-.35*hl*(1-plate)))
def p5(D):
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D);ty,tx=D['ty'],D['tx'];T_=(1-A)*(1-L)*(1-head)
    q=P*[1,.16,1];st=sum(noise3(q+0*P,f,k) for k,f in enumerate((9,15,23)))/3;st=(st-st.mean())/st.std();cl=fbm(P*[1,.5,1],1.9,3,8)-.5
    dark=np.clip(ss(1.05,1.45,at+cl*.5)*A+ss(.95,1.35,lt+cl*.5)*L,0,1);be=np.hypot(tx*1.35,(ty-.60)*.95);cream=ss(.62,.42,be+cl*.35)*(Nn[...,2]>-.2)*T_*ss(-.2,.2,Nn[...,2])
    strap=(np.abs(tx*.8-(ty-.62)*.95)<.07)*T_+(np.abs(ty-.27)<.045)*T_+((np.abs(at-1.72)<.13))*A;strap=np.clip(strap,0,1).astype(float)
    # yüz: krem yanak, kaş; koyu göz çizgisi
    hy=P[...,1]-HY[0];hxx=np.abs(P[...,0]);hd=head>.5
    face=hd*((ss(.55,.2,np.hypot((hxx-.48)*1.2,(hy-.10)*1.0))+ss(.30,.1,np.hypot((hxx-.30)*1.1,(hy-.98)*1.9)) )*ss(.0,.4,Nn[...,2]+.25)+ss(.5,.25,np.hypot(hxx*.9,(hy+.28)*1.0))*ss(0,.4,Nn[...,2]));dkf=hd*ss(.16,.05,np.abs(hxx-.35-(.45-hy)*.33))*(hy<.52)*(hy>-.5)*ss(0,.3,Nn[...,2]);cream=np.clip(np.where(hd,face,cream),0,1);dark=np.clip(np.where(hd,dkf*.9,dark),0,1)
    mn=(1-dark)*(1-cream)*(1-strap);return base(D,mn,cream*(1-strap)*(1-dark),z(D),np.where(strap>.5,.5,.93),z(D),st*.03*(1-strap)+strap*.09,np.clip(.74+st*.15,.25,1)*(1-.3*edge(strap)))
HY=[0]
def bulk(arm=1,hand=1,leg=1,chest=1,headk=1,inflate=0,smoothhead=0):
    def f(v,ty):
        n=normals(v);w=W19;v=v+n*inflate
        j=[mh.joint(v,b+'____head') for b in mh.SET]
        def thick(ids,k,a,b):
            nonlocal v
            ax=(j[b]-j[a])/np.linalg.norm(j[b]-j[a]);r=v-j[a];p=(r@ax)[:,None]*ax;m=w[:,ids].sum(1,keepdims=True);v=v+m*(k-1)*(r-p)
        for o in (0,7): thick([6+o],arm,6+o,7+o);thick([7+o],arm*1.04,7+o,8+o)
        for o in (0,7): thick([9+o],leg,9+o,10+o);thick([10+o],leg*1.03,10+o,11+o)
        for i in (8,15): v=v+w[:,[i]]*(hand-1)*(v-j[i])
        for i in (11,18): v=v+w[:,[i]]*(leg**.6-1)*(v-j[i])*[1,.6,1]
        t=w[:,[1,2]].sum(1,keepdims=True);v=v+t*(chest-1)*(v-[0,0,v[F].mean((0,1))[2]])*[1,0,1]
        v=v+w[:,[4]]*(headk-1)*(v-j[4])
        if smoothhead: v=smooth(v,ss(.4,.9,w[:,4]),smoothhead)
        return v
    return f
def rocky(v,ty):
    v=bulk(1.32,1.4,1.22,1.16,.98,.05,3)(v,ty);n=normals(v)
    # köşeli kaya: hücre merkezine doğru yassılaştır
    P=v[:N];d,e,i=worley(P+.2*(np.stack([noise3(P,1.3,k) for k in (1,2,3)],-1)-.5),.95);v=v+n*((ss(0,.5,e)-.5)*.17+(fbm(P,2.4,3,3)-.5)*.16)[:,None];r=v[:,1]
    top=ss(7.3,8.4,v[:,1]);return v
def panda(v,ty):
    v=bulk(1.14,1.28,1.05,1.08,1.16,.06,2)(v,ty);h=mh.joint(v,'head____head');hw=ss(.3,.9,W19[:,4]);E=v[np.unique([x for f in G['helper-l-eye'] for x in f[0]])].mean(0);HY[0]=E[1]
    # burun ve ağız öne, yanaklar geniş
    fz=v[F].reshape(-1,3)[:,2].max();c=np.array([0,E[1]-.62,E[2]]);d=(v-c);g=np.exp(-((d[:,0]/.42)**2+(d[:,1]/.42)**2))*ss(-.35,.25,d[:,2]);v=smooth(v,hw*np.exp(-((d[:,0]/.75)**2+(d[:,1]/.7)**2)),26);v=v+hw[:,None]*g[:,None]*np.array([0,.06,.62])
    d=v-(E+[.42,-.42,-.45]);dr=v-(E*[-1,1,1]+[-.42,-.42,-.45]);
    for q,s in ((d,1),(dr,-1)): v=v+(hw*np.exp(-(q**2).sum(1)/.33))[:,None]*np.array([s*.34,-.05,.02])
    return v
def p6(D): # Hamza: katman katman tortul kaya, altın damarlar, yosun
    P,Nn=D['P'],D['N'];A,L,at,lt,ar,lr,head=limb(D);W=P+.35*(np.stack([noise3(P,.9,k) for k in (1,2,3)],-1)-.5);Q=W*[.62,1.05,.62]
    d,e,i=worley(Q,.95,5);d2,e2,_=worley(P,2.6,8);u=(i*7919%97)/97.
    k=triplanar('sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg',P,Nn,.14).mean(-1);k=(k-k.mean())/k.std();y=W[...,1]+.5*u*3
    band=.5+.5*np.sin(y*7.5+1.4*np.sin(y*2.3));lay=ss(.35,.65,band);fine=.5+.5*np.sin(y*38+3*fbm(P,2,3));sand=lay*ss(.45,.6,u)*(1-.8*head)
    crack=1-ss(0,.15,e);hair=(1-ss(0,.06,e2))*.5;moss=ss(.5,.66,fbm(P,1.3,4,6)+.22*Nn[...,1]-.03)*ss(-.35,.3,Nn[...,1])*(1-head)
    vein=(1-ss(0,.05,e))*ss(.52,.6,fbm(P,.7,3,15))*(1-moss)*(1-head)*(1-ss(.2,.7,D['w'][...,8]+D['w'][...,15]))
    m=(1-sand*.85)*(1-moss)*(1-vein);s=sand*.85*(1-moss)*(1-vein);h=k*.012-crack*.12-hair*.02+lay*.03+fine*.008+moss*.05*fbm(P,9)
    return base(D,m,s,vein,np.where(moss>.5,.97,.86-.03*k),z(D),h,np.clip((.7+.17*k+.12*fine)*(1-.6*crack),0,1))
def p7(D): return base(D,z(D)+1,z(D),z(D),z(D)+.1,z(D),z(D))
def boulder(v,ty):
    v=bulk(1.42,1.75,1.32,1.24,.97,.06,3)(v,ty);n=normals(v);P=v[:N];W=P+.35*(np.stack([noise3(P,.9,k) for k in (1,2,3)],-1)-.5)
    d,e,i=worley(W*[.62,1.05,.62],.95,5);H=W19[:,4];return v+n*(((ss(0,.42,e)-.5)*.3+(fbm(P,2.2,3,3)-.5)*.16)*(1-.45*H))[:,None]
def liquid(v,ty):
    v=bulk(1.24,1.3,1.16,1.18,1.0,.07,16)(v,ty);bm=np.zeros(N);bm[tri.ravel()]=1;v=smooth(v,bm*np.clip(1-W19[:,8]-W19[:,15]-.7*W19[:,4],0,1)*.8,14);v=smooth(v,bm*np.clip(W19[:,:4].sum(1)+W19[:,5]+W19[:,12]-.2,0,1)*.9,20);n=normals(v);return v+n*.06
m,f_='male','female'
SPEC={
0:dict(mix=dict(sex={m:1},bw={('max','average'):.45,('max','max'):.55}),paint=p0,shape=rocky,grip=.5),
1:dict(mix=dict(sex={m:1},bw={('average','average'):.4,('max','average'):.6}),paint=p1,shape=bulk(1.2,1.14,1.16,1.09,1,.07),grip=.4),
2:dict(mix=dict(sex={m:.45,f_:.55},bw={('average','min'):.55,('average','average'):.45}),paint=p2,shape=bulk(1.0,1.08,1.02,1,1.05,.03,10),grip=.35),
3:dict(mix=dict(sex={m:1},bw={('max','average'):.55,('average','min'):.45}),paint=p3,shape=bulk(1.07,1.06,1.05,1.04,1,.045),grip=.4),
4:dict(mix=dict(sex={m:.75,f_:.25},bw={('max','min'):.6,('average','average'):.4}),paint=p4,shape=bulk(1.03,1.04,1.02,1.02,1.03,.04,8),grip=.4),
5:dict(mix=dict(sex={m:1},bw={('max','average'):.8,('average','average'):.2}),paint=p5,shape=panda,grip=.55),
6:dict(mix=dict(sex={m:1},bw={('max','average'):.3,('max','max'):.7}),paint=p6,shape=boulder,grip=.75),
7:dict(mix=dict(sex={m:1},bw={('max','average'):.6,('average','average'):.4}),paint=p7,shape=liquid,grip=.25),
}
