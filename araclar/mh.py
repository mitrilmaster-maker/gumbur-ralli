import numpy as np, json, re
W='/tmp/as/mh/'
def load():
    v=[];vt=[];f=[];ft=[];g=None;grp={}
    for l in open(W+'base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': vt.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            q=[x.split('/') for x in p[1:]]
            grp.setdefault(g,[]).append(([int(a[0])-1 for a in q],[int(a[1])-1 for a in q]))
    return np.array(v),np.array(vt),grp
def target(n,N):
    d=np.zeros((N,3))
    for l in open('/home/user/work/tg/'+n+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
SK=json.load(open(W+'skel.json')); WT=json.load(open(W+'w.json'))['weights']
B=SK['bones']; J=SK['joints']
def joint(v,n): return v[J[n]].mean(0)
SET=['root','spine03','spine01','neck01','head','clavicle.L','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','clavicle.R','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.R','lowerleg01.R','foot.R']
PAR=[-1,0,1,2,3, 2,5,6,7, 0,9,10, 2,12,13,14, 0,16,17]
def red(b):
    if b=='spine02': return SET.index('spine01')
    while b is not None and b not in SET: b=B[b]['parent']
    return SET.index(b) if b else 0
def order():
    out=[];
    def rec(b):
        out.append(b)
        for c in B:
            if B[c]['parent']==b: rec(c)
    rec([b for b in B if B[b]['parent'] is None][0]); return out
def rot(ax,a):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
