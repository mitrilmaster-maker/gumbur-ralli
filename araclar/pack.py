import numpy as np,json,subprocess,os
from PIL import Image
W='/home/user/work/heroes/';A='/home/user/game/assets/';os.makedirs(A,exist_ok=True)
t=np.load(W+'topo.npz');idx=t['idx'].astype(np.uint16);S=.105
gs=[np.load(W+f'g{i}.npz') for i in range(8)]
# sadeleştirme bir gövdede yapılır, aynı tepe noktaları bütün kahramanlarda kullanılır
gs[3]['v'].astype(np.float32).tofile('/tmp/lv.bin');idx.astype(np.uint32).tofile('/tmp/li.bin')
subprocess.run(['node','-e','''const fs=require("fs");const {MeshoptSimplifier:M}=require("/home/user/test/node_modules/meshoptimizer");(async()=>{await M.ready;const v=new Float32Array(fs.readFileSync("/tmp/lv.bin").buffer.slice(0)),i=new Uint32Array(new Uint8Array(fs.readFileSync("/tmp/li.bin")).buffer);const [o,e]=M.simplify(i,v,3,5200*3,.05);console.log(o.length/3,e);fs.writeFileSync("/tmp/lo.bin",Buffer.from(new Uint32Array(o).buffer))})()'''],check=True)
lod=np.fromfile('/tmp/lo.bin',np.uint32).astype(np.uint16)
buf=b'';hdr={'heroes':[]}
def put(a):
    global buf
    while len(buf)%4: buf+=b'\0'
    o=len(buf);buf+=a.tobytes();return [o,a.size]
hdr['idx']=put(idx.ravel());hdr['lod']=put(lod);hdr['uv']=put(np.round(np.clip(t['uv'],0,1)*65535).astype(np.uint16));hdr['j']=put(t['j'].astype(np.uint8))
w=np.round(t['w']*255).astype(int);w[:,0]+=255-w.sum(1);hdr['w']=put(w.astype(np.uint8))
for g in gs:
    y0=g['v'][:,1].min();f=lambda p:(p-[0,y0,0])*S
    v=f(g['v']);e=f(g['eye']);el=e[e[:,0]>0] if 0 else e
    k=float(np.abs(v).max());hdr['heroes'].append(dict(k=k,pos=put(np.round(v/k*32767).astype(np.int16)),joints=np.round(f(g['joints']),4).tolist(),eye=np.round(np.r_[(e.max(0)+e.min(0))/2,(e.max(0)-e.min(0)).max()/2],4).tolist(),tip=np.round(f(g['tip']),4).tolist(),h=float(v[:,1].max())))
j=json.dumps(hdr).encode();j+=b' '*((4-(len(j)+4)%4)%4)
open(A+'heroes.bin','wb').write(np.uint32(len(j)).tobytes()+j+buf);print(len(j)+len(buf))
for i in range(7):  # 7 (su) dokusuz
    for n,r in (('c',1024),('n',1024),('o',512)):
        Image.open(W+f'h{i}_{n}.jpg').resize((r,r),Image.LANCZOS).save(A+f'h{i}_{n}.webp',quality=86,method=6)
os.system(f'du -sh {A}')
