// Simge adaylarını oyunun modelleriyle çizer
const T=require('./shot'),fs=require('fs');(async()=>{const s=await T.serve(8160);const{b,c}=await T.open({viewport:{width:400,height:300}});const p=await T.page(c);await p.goto('http://localhost:8160/');await p.waitForSelector('#title',{timeout:60000});await p.evaluate(()=>{G.manual=true});
const L=JSON.parse(process.argv[2]);for(const o of L){const u=await p.evaluate(o=>{const gl=G.debug.gl,M=G.M,R=G.R,sc=new THREE.Scene();sc.environment=R.env.studio;sc.environmentIntensity=.9;M.Q=1;
const add=(l)=>sc.add(l);const k=new THREE.DirectionalLight(0xfff0dd,4.2);k.position.set(5,7,7);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-6,right:6,top:7,bottom:-4});k.shadow.normalBias=.03;add(k);
const r1=new THREE.DirectionalLight(o.rim||0xff8a3c,9);r1.position.set(-6,4,-6);add(r1);const r2=new THREE.DirectionalLight(0xffd070,7);r2.position.set(7,3,-6);add(r2);
if(o.car!=null){const g=M.car(o.car,o.ch??o.hero,G.colors(o.ch??o.hero,0),{hi:true,dirt:0});g.rotation.set(o.cp||0,o.cy,o.cr||0);g.position.set(...(o.cpos||[0,0,0]));sc.add(g)}
if(o.big){const h=M.hero(o.hero,G.colors(o.hero,0),{still:true});h.rotation.y=o.hy||0;h.scale.setScalar(o.hs||2);h.position.set(...(o.hpos||[0,0,-2]));sc.add(h)}
const cam=new THREE.PerspectiveCamera(o.fov,1,.1,200);cam.position.set(...o.pos);cam.lookAt(...o.look);gl.setPixelRatio(1);gl.setSize(1024,1024,false);gl.toneMappingExposure=1.1;gl.setClearColor(0,0);sc.background=null;
const rt=gl.domElement;gl.setRenderTarget(null);
// parlak zemin: saydamlık iki zeminle çözülür
const grab=(col)=>{sc.background=new THREE.Color(col);gl.render(sc,cam);const cv=document.createElement('canvas');cv.width=cv.height=1024;const x=cv.getContext('2d');x.drawImage(rt,0,0);return x.getImageData(0,0,1024,1024)};
const A=grab(0x000000),B=grab(0xffffff);const w=grab(0xffffff).data[0];const D=A.data,E=B.data;for(let i=0;i<D.length;i+=4){const al=Math.max(0,Math.min(1,1-((E[i]-D[i])+(E[i+1]-D[i+1])+(E[i+2]-D[i+2]))/(3*w)));for(let q=0;q<3;q++)D[i+q]=al>0?Math.min(255,D[i+q]/al):0;D[i+3]=al*255}
const cv=document.createElement('canvas');cv.width=cv.height=1024;cv.getContext('2d').putImageData(A,0,0);return cv.toDataURL()},o);fs.writeFileSync(`/tmp/ic_${o.n}.png`,Buffer.from(u.split(',')[1],'base64'))}
await b.close();s.close()})().catch(e=>{console.log(e);process.exit(1)})
