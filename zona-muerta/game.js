'use strict';
const T=THREE;const A=window.A||{};const $=id=>document.getElementById(id);
const asset=n=>A[n]||('assets/'+n);
const QS=new URLSearchParams(location.search);const DEMO=QS.has('demo');
const isMobile=/Android|iPhone|iPad/i.test(navigator.userAgent);
const LS=(k,d)=>{try{const v=localStorage.getItem('zb_'+k);return v?JSON.parse(v):d}catch(e){return d}};
const SS=(k,v)=>{try{localStorage.setItem('zb_'+k,JSON.stringify(v))}catch(e){}};
let OPT=LS('opt2',{pix:0,zoom:1,shadows:true,day:60});if(OPT.day===undefined)OPT.day=60;// pix 0 = suave
const SS_OPT=()=>SS('opt2',OPT);
// ---- quality (v1.8) ----
function gpuName(){try{const g=document.createElement('canvas').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');return String(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER))}catch(e){return ''}}
const GPU=gpuName();let Q=QS.get('q')||OPT.q||'auto';const QAUTO=Q==='auto';
if(Q==='auto')Q=(/Mali-(G5\d|G3\d|T\d)|Adreno \(TM\) ([3-5]\d\d|6[0-1]\d)|PowerVR|IMG |Vivante|SGX/i.test(GPU)||(isMobile&&navigator.deviceMemory&&navigator.deviceMemory<=4))?'baja':(isMobile?'media':'alta');
const LOW=Q==='baja',MED=Q==='media';const FRAME_MS=(LOW||MED)?1000/30:0;
const lowMats=new Map();function toLow(m){if(!m||!m.isMeshStandardMaterial)return m;if(lowMats.has(m))return lowMats.get(m);const l=new T.MeshLambertMaterial({map:m.map,color:m.color,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,transparent:m.transparent,opacity:m.opacity,side:m.side,alphaTest:m.alphaTest,vertexColors:m.vertexColors,depthWrite:m.depthWrite});l.name=m.name;lowMats.set(m,l);return l}
if(LOW){const _MS=T.MeshStandardMaterial;T.MeshStandardMaterial=function(p){const m=new _MS(p);const l=toLow(m);l.roughness=1;l.metalness=0;return l}}
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const pick=a=>a[(Math.random()*a.length)|0];
// renderer
const cv=$('c');const R=new T.WebGLRenderer({canvas:cv,antialias:Q==='alta',powerPreference:'high-performance',preserveDrawingBuffer:DEMO});
R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.2;
const SHAD=OPT.shadows&&!LOW;R.shadowMap.enabled=SHAD;R.shadowMap.type=MED?T.PCFShadowMap:T.PCFSoftShadowMap;
const S=new T.Scene();S.background=new T.Color(0x0c0e0c);S.fog=new T.Fog(0x0c0e0c,60,90);
const PITCH=0.6155,CAMD=60;let VH=11;
const cam=new T.OrthographicCamera(-1,1,1,-1,-50,200);
function resize(){const dpr=Math.min(window.devicePixelRatio||1,LOW?1:MED?1.5:2);R.setPixelRatio(OPT.pix?1/OPT.pix:dpr);cv.style.imageRendering=OPT.pix?'pixelated':'auto';R.setSize(innerWidth,innerHeight,false);const asp=innerWidth/innerHeight;const vh=VH/OPT.zoom;cam.left=-vh*asp/2;cam.right=vh*asp/2;cam.top=vh/2;cam.bottom=-vh/2;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
const camOff=new T.Vector3(Math.cos(PITCH)*Math.SQRT1_2,Math.sin(PITCH),Math.cos(PITCH)*Math.SQRT1_2).multiplyScalar(CAMD);
const hemi=new T.HemisphereLight(0xdfe6ff,0x3a3020,1.1);S.add(hemi);
const sun=new T.DirectionalLight(0xfff0d8,2.4);S.add(sun,sun.target);
if(SHAD){sun.castShadow=true;const sz=(MED||isMobile)?1024:2048;sun.shadow.mapSize.set(sz,sz);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:90});sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.04}
const flash=new T.SpotLight(0xfff4d8,0,16,0.55,0.5,1.3);S.add(flash,flash.target);
const PL=[];for(let i=0;i<4;i++){const l=new T.PointLight(0xffc880,0,8,1.6);S.add(l);PL.push(l)}
// loaders
const GL=new T.GLTFLoader(),TL=new T.TextureLoader();const gcache={};
let LD_N=0,LD_D=0;function ldProg(){const el=$('loadP');if(el)el.style.width=Math.round(LD_D/Math.max(1,LD_N)*100)+'%'}
function gltf(n){return gcache[n]||(gcache[n]=new Promise(r=>{LD_N++;ldProg();GL.load(asset(n),g=>{if(LOW)g.scene.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(toLow):toLow(o.material)}});LD_D++;ldProg();r(g)},undefined,e=>{console.error('load',n,e);LD_D++;ldProg();r(null)})}))}
function tex(n,rep=1,srgb=true){const t=TL.load(asset(n));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function pbr(n,rep,o={}){return new T.MeshStandardMaterial(Object.assign({map:tex(n+'_C.jpg',rep),roughness:0.9},LOW?{}:{normalMap:tex(n+'_N.jpg',rep,false)},o))}
function canvasTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function sidingMat(col){const t=canvasTex(256,256,(g)=>{g.fillStyle=col;g.fillRect(0,0,256,256);const id=g.getImageData(0,0,256,256);for(let i=0;i<id.data.length;i+=4){const n=(Math.random()-0.5)*14;id.data[i]+=n;id.data[i+1]+=n;id.data[i+2]+=n}g.putImageData(id,0,0);for(let y=0;y<256;y+=21){g.fillStyle='rgba(0,0,0,0.28)';g.fillRect(0,y+18,256,3);g.fillStyle='rgba(255,255,255,0.12)';g.fillRect(0,y,256,2)}for(let i=0;i<14;i++){g.fillStyle='rgba(60,50,30,0.09)';g.fillRect(Math.random()*256,Math.random()*256,3,40+Math.random()*80)}});
 return new T.MeshStandardMaterial({map:t,normalMap:tex('WoodSiding008_N.jpg',1,false),normalScale:new T.Vector2(0.6,0.6),roughness:0.85})}
function brickMat(){const t=canvasTex(256,256,(g)=>{g.fillStyle='#6a4a3a';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=16)for(let x=-((y/16)%2)*16;x<256;x+=32){const c=110+Math.random()*40;g.fillStyle=`rgb(${c},${c*0.55|0},${c*0.42|0})`;g.fillRect(x+1,y+1,30,14)}});return new T.MeshStandardMaterial({map:t,roughness:0.95})}

// ---------- world ----------
const WH=2.7,WT=0.18,FS=0.55;
const SEGS=[];// {ax,az,bx,bz,kind:'wall'|'door'|'win',ref,house}
const BOXES=[];const VEHQ=[];// furniture/tree colliders {x0,z0,x1,z1}
const HOUSES=[],DOORS=[],WINS=[],CONTS=[],BEDS=[],LIGHTS=[];
const MAPX0=-48,MAPX1=48,MAPZ0=-26,MAPZ1=36;
const M={};// materials
function initMats(){M.grass=pbr('Grass004',1,{color:0x9aa070});M.grass.map.repeat.set(30,22);if(M.grass.normalMap)M.grass.normalMap.repeat.set(30,22);
 M.road=pbr('Asphalt031',1,{color:0x8a8a8a});M.walk=pbr('PavingStones138',1,{color:0xc8c4b8});M.floor=pbr('WoodFloor051',1,{color:0xb08060});
 M.inner=pbr('Wallpaper001A',1,{color:0xb8b0a0});M.roof=pbr('RoofingTiles013A',1,{color:0xd0a890});
 M.sid=['#d9d3c2','#8fa3ad','#c9b98f','#a8b59a','#c4a49a'].map(sidingMat);M.brick=brickMat();
 M.frame=new T.MeshStandardMaterial({color:0xece8e0,roughness:0.6});M.glass=new T.MeshStandardMaterial({color:0x6a8090,roughness:0.15,metalness:0.3,transparent:true,opacity:0.55});
 M.curt=[0x8a3a30,0x3a5a7a,0x6a6a3a].map(c=>new T.MeshStandardMaterial({color:c,roughness:0.9}));M.plank=new T.MeshStandardMaterial({color:0x8a6a44,roughness:0.9});
 M.line=new T.MeshStandardMaterial({color:0xc8a030,roughness:0.8});M.dirt=new T.MeshStandardMaterial({color:0x6a5a44,roughness:1});M.tile=new T.MeshStandardMaterial({color:0xd8d8d0,roughness:0.5});
 M.blood=new T.MeshStandardMaterial({color:0x4a0808,roughness:0.35,transparent:true,opacity:0.85,depthWrite:false});M.pole=new T.MeshStandardMaterial({color:0x2a2c30,metalness:0.6,roughness:0.5});
}
function plane(w,d,m,x,y,z,rep){const g=new T.PlaneGeometry(w,d);if(rep){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/rep,uv.getY(i)*d/rep)}const o=new T.Mesh(g,m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.receiveShadow=true;S.add(o);return o}
function buildGround(){plane(MAPX1-MAPX0+40,MAPZ1-MAPZ0+40,M.grass,0,0,5);
 plane(96,7,M.road,0,0.01,12,4);plane(96,2,M.walk,0,0.02,7.5,2);plane(96,2,M.walk,0,0.02,16.5,2);
 plane(7,40,M.road,24,0.011,-12.5,4);plane(2,40,M.walk,19.5,0.021,-13,2);plane(2,40,M.walk,28.5,0.021,-13,2);
 for(let x=-46;x<47;x+=3){if(Math.abs(x-24)<4)continue;plane(1.6,0.14,M.line,x,0.025,12)}
 for(let z=-31;z<8;z+=3)plane(0.14,1.6,M.line,24,0.026,z);
}
// wall segment mesh
function wallMesh(ax,az,bx,bz,h,m,inM,c,y0=0){const L=Math.hypot(bx-ax,bz-az);const geo=new T.BoxGeometry(L,h,WT);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*L/2.4,uv.getY(i)*h/2.4);
 const rot=-Math.atan2(bz-az,bx-ax);let mm=m;if(inM){const px=(ax+bx)/2,pz=(az+bz)/2;const d=(c[0]-px)*Math.sin(rot)+(c[1]-pz)*Math.cos(rot);mm=d>0?[m,m,m,m,inM,m]:[m,m,m,m,m,inM]}
 const w=new T.Mesh(geo,mm);w.position.set((ax+bx)/2,y0+h/2,(az+bz)/2);w.rotation.y=rot;w.castShadow=w.receiveShadow=true;S.add(w);w.userData.h=h;w.userData.y0=y0;return w}
function makeWindow(x,z,ry,w,b,t,house){const g=new T.Group();const h=t-b,fw=0.07;
 const add=(geo,m,px,py,pz)=>{const o=new T.Mesh(geo,m);o.position.set(px,py,pz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 const glass=add(new T.BoxGeometry(w,h,0.03),M.glass,0,b+h/2,0);
 {const fg=[[w+fw,fw,WT+0.06,0,b],[w+fw,fw,WT+0.04,0,t],[fw,h,WT+0.04,-w/2,b+h/2],[fw,h,WT+0.04,w/2,b+h/2],[w+0.2,0.06,WT+0.2,0,b-0.03]].map(([a,bb,c,px,py])=>{const ge=new T.BoxGeometry(a,bb,c);ge.translate(px,py,0);return ge});add(T.mergeGeometries(fg),M.frame,0,0,0)}
 const mull=add(new T.BoxGeometry(w,0.04,0.06),M.frame,0,b+h/2,0);
 const cm=pick(M.curt);add(new T.BoxGeometry(0.25,h*0.95,0.05),cm,-w/2+0.15,b+h*0.5,-0.13);
 const boards=[];for(let i=0;i<4;i++){const bd=add(new T.BoxGeometry(w+0.3,0.16,0.04),M.plank,0,b+h*(0.15+i*0.23),0.13);bd.rotation.z=(i%2?1:-1)*0.12;bd.visible=false;boards.push(bd)}
 g.position.set(x,0,z);g.rotation.y=ry;S.add(g);
 const W={g,glass,mull,boards,x,z,ry,w,broken:false,planks:0,hp:2,house,id:WINS.length};WINS.push(W);return W}
function makeDoor(hx,hz,ry,w,house,model){const g=new T.Group();g.position.set(hx,0,hz);g.rotation.y=ry;S.add(g);const D={g,x:hx,z:hz,ry,w,open:false,hp:6,broken:false,house,id:DOORS.length,ang:0};
 gltf(model||'Door_1.glb').then(gl=>{if(!gl)return;const o=gl.scene.clone(true);o.scale.setScalar(FS);const bb=new T.Box3().setFromObject(o);const c=bb.getCenter(new T.Vector3());o.position.set(w/2-c.x,-bb.min.y,-c.z);o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;if(!M.doorWood)M.doorWood=[new T.MeshStandardMaterial({color:0x8a6040,roughness:0.75}),new T.MeshStandardMaterial({color:0xd8d2c4,roughness:0.6}),new T.MeshStandardMaterial({color:0x6a7a5a,roughness:0.7})];const c=m.material.color;const lum=c?(c.r+c.g+c.b)/3:0;if(lum<0.25){m.material=M.doorWood[D.id%3]}else if(m.material.metalness>0.5){m.material=m.material.clone();m.material.metalness=0.3}}});const sx=w/(bb.max.x-bb.min.x);o.scale.x*=sx;o.position.x=w/2-c.x*sx;g.add(o)});
 DOORS.push(D);return D}
const tmpV=new T.Vector3();
async function putModel(n,x,z,ry=0,s=FS,o={}){const gl=await gltf(n);if(!gl)return null;const m=gl.scene.clone(true);m.scale.setScalar(s);m.rotation.y=ry;m.position.set(x,o.y||0,z);
 m.userData.static=!o.dyn;m.traverse(k=>{if(k.isMesh){k.castShadow=o.cast!==false;k.receiveShadow=true;if(o.dirty&&!k.material.userData.dirty){k.material=k.material.clone();k.material.color.multiplyScalar(0.78);if(o.tint)k.material.color.multiply(new T.Color(o.tint));k.material.userData.dirty=true}if(!k.material.userData.fixed){k.material.roughness=0.85;k.material.metalness=0;k.material.userData.fixed=true}}});S.add(m);
 if(o.col!==false){m.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(m);if(o.trunk){BOXES.push({x0:x-o.trunk,z0:z-o.trunk,x1:x+o.trunk,z1:z+o.trunk})}else if(bb.max.y-bb.min.y>0.25){const B={x0:bb.min.x+0.05,z0:bb.min.z+0.05,x1:bb.max.x-0.05,z1:bb.max.z-0.05,obj:m};const q=((ry%(Math.PI/2))+Math.PI/2)%(Math.PI/2);if(q>0.05&&q<Math.PI/2-0.05){m.rotation.y=0;m.updateMatrixWorld(true);const lb=new T.Box3().setFromObject(m);m.rotation.y=ry;m.updateMatrixWorld(true);const lcx=(lb.min.x+lb.max.x)/2-x,lcz=(lb.min.z+lb.max.z)/2-z,c=Math.cos(ry),sn=Math.sin(ry);B.ry=ry;B.hx=Math.max(0.05,(lb.max.x-lb.min.x)/2-0.05);B.hz=Math.max(0.05,(lb.max.z-lb.min.z)/2-0.05);B.cx=x+lcx*c+lcz*sn;B.cz=z-lcx*sn+lcz*c}BOXES.push(B)}}
 return m}
// house templates (local: x -w/2..w/2, z back -d/2 .. front +d/2)
const TPL={
 A:{w:9,d:6,mat:'sid',
  walls:[ // [ax,az,bx,bz, openings[[t0,t1,kind,(b,t)]], interior]
   [-4.5,-3,4.5,-3,[[1.4,2.6,'win'],[5.0,6.0,'door'],[6.6,7.8,'win']]],[-4.5,-3,-4.5,3,[[2.4,3.6,'win']]],[4.5,-3,4.5,3,[[2.2,3.2,'win']]],
   [-4.5,3,4.5,3,[[1.6,2.8,'win'],[5.8,6.8,'door']]],[-0.1,-3,-0.1,3,[[3.4,4.4,'gap']],1]],
  furn:[['Bed_Single',-3.3,-1.9,0,'bed'],['NightStand_1',-1.9,-2.6,0,'c:night'],['Drawer_1',-4.1,0.7,Math.PI/2,'c:drawer'],['Carpet_1',-2.4,0.4,Math.PI/2],['Houseplant_3',-4.1,2.5,0],
   ['Kitchen_Fridge',3.9,-2.5,0,'c:fridge'],['Kitchen_Oven',3.2,-2.6,0,'c:oven'],['Kitchen_Sink',2.65,-2.6,0,'c:sink'],['Kitchen_2Drawers',2.1,-2.6,0,'c:kitchen'],['Kitchen_Cabinet1',1.55,-2.6,0,'c:kitchen'],
   ['Table_RoundLarge',2.0,0.3,0],['Chair_1',1.4,0.95,Math.PI],['Chair_1',2.6,-0.35,0],['Trashcan_Large',4.0,2.4,0,'c:trash']],
  lamps:[[-2.3,-0.5],[2.2,-0.5]]},
 B:{w:8,d:7,mat:'sid',
  walls:[[-4,-3.5,4,-3.5,[[0.6,1.8,'win'],[3.2,4.2,'door'],[5.8,6.6,'win',1.4,2.2]]],[-4,-3.5,-4,3.5,[[2.5,3.7,'win']]],[4,-3.5,4,3.5,[[4.6,5.6,'win']]],
   [-4,3.5,4,3.5,[[2,3,'door'],[5.5,6.7,'win']]],[1,-3.5,1,3.5,[[4.7,5.7,'gap']],1],[1,0.2,4,0.2,[[1,1.9,'gap']],1]],
  furn:[['Couch_Medium1',-2.3,-2.8,0],['Bookshelf',0.68,-1.6,-Math.PI/2,'c:shelf'],['Kitchen_Fridge',-3.55,1.7,Math.PI/2,'c:fridge'],['Kitchen_Oven',-3.6,1.0,Math.PI/2,'c:oven'],['Kitchen_Cabinet1',-3.6,0.44,Math.PI/2,'c:kitchen'],['Kitchen_2Drawers',-3.6,-0.12,Math.PI/2,'c:kitchen'],
   ['Chair_2',-1.6,0.6,0],['Houseplant_1',0.5,3.0,0],['Bathroom_Toilet',1.55,-0.4,Math.PI/2],['Bathroom_Sink',2.4,-3.2,0,'c:med'],['Bathroom_Bathtub',3.5,-1.6,0],
   ['Bed_King',2.7,1.9,Math.PI/2,'bed'],['NightStand_1',1.45,0.75,0,'c:night']],
  lamps:[[-1.5,0],[2.5,1.8]]},
 S:{w:10,d:8,mat:'brick',store:1,
  walls:[[-5,-4,5,-4,[[7.2,8.2,'door']]],[-5,-4,-5,4,[[3,4.4,'win']]],[5,-4,5,4,[[3,4.4,'win']]],[-5,4,5,4,[[0.8,3.6,'win'],[4.2,5.8,'door'],[6.4,9.2,'win']]]],
  furn:[['Shelf_Large',-2.6,-1.5,0,'c:store'],['Shelf_Large',1.6,-1.5,0,'c:store'],['Shelf_Large',-2.6,0.8,0,'c:store'],['Shelf_Large',1.6,0.8,0,'c:store'],
   ['Kitchen_Fridge',-4.3,-3.5,0,'c:fridge'],['Kitchen_Fridge',-3.5,-3.5,0,'c:fridge'],['Kitchen_Fridge',-2.7,-3.5,0,'c:fridge'],['Kitchen_Cabinet1',3.0,2.6,0,'c:counter'],['Kitchen_Cabinet1',3.56,2.6,0,'c:counter'],['Trashcan_Large',4.4,3.4,0,'c:trash']],
  lamps:[[-2,-1],[2,1]]}
};
function tr(h,x,z){return h.flip?[h.cx-x,h.cz-z]:[h.cx+x,h.cz+z]}
async function buildHouse(tk,cx,cz,flip){const t=TPL[tk];const h={t,tk,cx,cz,flip,w:t.w,d:t.d,x0:cx-t.w/2,x1:cx+t.w/2,z0:cz-t.d/2,z1:cz+t.d/2,walls:[],wins:[],doors:[],roof:null,cut:false,id:HOUSES.length};
 HOUSES.push(h);const em=t.mat==='brick'?M.brick:pick(M.sid);
 const fl=new T.Mesh(new T.BoxGeometry(t.w,0.12,t.d),t.store?M.tile:M.floor);fl.position.set(cx,-0.04,cz);fl.receiveShadow=true;S.add(fl);
 if(!t.store){const uv=fl.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*t.w/3,uv.getY(i)*t.d/3)}
 for(const wd of t.walls){let [ax,az]=tr(h,wd[0],wd[1]),[bx,bz]=tr(h,wd[2],wd[3]);const inner=!!wd[5];const m=inner?M.inner:em;const L=Math.hypot(bx-ax,bz-az);const dx=(bx-ax)/L,dz=(bz-az)/L;
  // exterior normal (pointing away from center)
  const mx=(ax+bx)/2,mz=(az+bz)/2;let nx=-dz,nz=dx;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz}
  const front=!inner&&(nx+nz)>0.1;
  const P=t=>[ax+dx*t,az+dz*t];let s=0;const ops=(wd[4]||[]).slice().sort((a,b)=>a[0]-b[0]);
  const addW=(t0,t1,hh,y0,kind)=>{const a=P(t0),b=P(t1);const ms=wallMesh(a[0],a[1],b[0],b[1],hh,m,inner?null:M.inner,[cx,cz],y0);h.walls.push({m:ms,front:front||inner,inner});return ms};
  for(const o of ops){if(o[0]>s){addW(s,o[0],WH,0);const a=P(s),b=P(o[0]);SEGS.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],kind:'wall',house:h})}
   const a=P(o[0]),b=P(o[1]);const ry=-Math.atan2(dz,dx);
   if(o[2]==='win'){const wb=o[3]||1.0,wt=o[4]||2.2;addW(o[0],o[1],wb,0);addW(o[0],o[1],WH-wt,wt);const W=makeWindow((a[0]+b[0])/2,(a[1]+b[1])/2,ry,o[1]-o[0],wb,wt,h);W.front=front;W.nx=nx;W.nz=nz;h.wins.push(W);SEGS.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],kind:'win',ref:W,house:h})}
   else if(o[2]==='door'){addW(o[0],o[1],WH-2.25,2.25);const D=makeDoor(a[0],a[1],ry,o[1]-o[0],h,t.store?'Door_4.glb':pick(['Door_1.glb','Door_4.glb']));D.front=front;D.nx=nx;D.nz=nz;D.bx=b[0];D.bz=b[1];h.doors.push(D);SEGS.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],kind:'door',ref:D,house:h})}
   else {addW(o[0],o[1],WH-2.25,2.25);const D=makeDoor(a[0],a[1],ry,o[1]-o[0],h,'Door_1.glb');D.front=true;D.inner=true;if(Math.random()<0.55){D.open=true;D.ang=-Math.PI/2*0.95}D.nx=nx;D.nz=nz;D.bx=b[0];D.bz=b[1];h.doors.push(D);SEGS.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],kind:'door',ref:D,house:h})}
   s=o[1]}
  if(s<L){addW(s,L,WH,0);const a=P(s),b=P(L);SEGS.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],kind:'wall',house:h})}}
 // roof (gable along x)
 const ov=0.35;const sh=new T.Shape();sh.moveTo(-t.d/2-ov,0);sh.lineTo(t.d/2+ov,0);sh.lineTo(0,Math.min(2.4,t.d*0.32));sh.closePath();
 const rg=new T.ExtrudeGeometry(sh,{depth:t.w+ov*2,bevelEnabled:false});const uv=rg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.2,uv.getY(i)/2.2);
 const roof=new T.Mesh(rg,t.store?new T.MeshStandardMaterial({color:0x3a3a40,roughness:0.9,transparent:true}):M.roof.clone());roof.material.transparent=true;h.cutK=0;roof.rotation.y=Math.PI/2;roof.position.set(cx-t.w/2-ov,WH,cz);roof.castShadow=true;roof.receiveShadow=true;S.add(roof);h.roof=roof;
 if(t.store){const sg=canvasTex(512,96,(g,w,hh)=>{g.fillStyle='#1a3a5a';g.fillRect(0,0,w,hh);g.fillStyle='#f0e0a0';g.font='bold 64px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('MERCADO',w/2,hh/2)});const s2=new T.Mesh(new T.BoxGeometry(5,0.9,0.1),new T.MeshStandardMaterial({map:sg,roughness:0.7}));const [sx,sz]=tr(h,0,t.d/2+0.12);s2.position.set(sx,2.9,sz);s2.rotation.y=flip?Math.PI:0;S.add(s2);h.sign=s2}
 // furniture
 await Promise.all(t.furn.map(async f=>{const [x,z]=tr(h,f[1],f[2]);const ry=(f[3]||0)+(flip?Math.PI:0);const m=await putModel(f[0]+'.glb',x,z,ry);
  if(f[4]==='bed')BEDS.push({x,z,house:h});else if(f[4]&&f[4].startsWith('c:'))CONTS.push({x,z,type:f[4].slice(2),name:CNAME[f[4].slice(2)]||'Mueble',items:null,house:h,m,id:CONTS.length})}));
 for(const l of t.lamps){const [x,z]=tr(h,l[0],l[1]);LIGHTS.push({x,y:2.3,z,house:h,on:Math.random()<0.6})}
 return h}
const CNAME={night:'Mesita de noche',drawer:'Cómoda',fridge:'Nevera',oven:'Horno',sink:'Fregadero',kitchen:'Gabinete de cocina',trash:'Basura',shelf:'Librero',med:'Botiquín',store:'Estante',counter:'Mostrador'};
async function buildWorld(){initMats();buildGround();
 const plan=[['A',-34,1,0],['B',-22,0.5,0],['A',-10,1,0],['S',6,0,0],['B',36,0.5,0],['A',-30,22,1],['B',-16,22.5,1],['A',-2,22,1],['B',10,22.5,1],['A',36,22,1],['B',8,-14,0],['A',-6,-15,0],['G',37,-15,0]];for(const p of plan){const m=PLANFIX[p[0]+','+p[1]+','+p[2]];if(m){p[1]=m[0];p[2]=m[1]}}
 for(const p of plan)await buildHouse(p[0],p[1],p[2],p[3]);
 const PRM0=[];await extraWorld(PRM0);
 // paths to doors
 for(const h of HOUSES)for(const d of h.doors){const mx=(d.x+d.bx)/2,mz=(d.z+d.bz)/2;const len=h.flip?(Math.abs(mz-16.5)-0.2):(Math.abs(7.5-mz)-0.2);if(len>0.5&&len<6&&(h.cz>-5)){plane(1.3,len,M.dirt,mx,0.015,h.flip?mz-len/2:mz+len/2)}}
 const PRM=[];
 // nature
 const trees=['CommonTree_1','CommonTree_3','CommonTree_5','PineTree_2','PineTree_4','BirchTree_2'];const P=[];
 for(let i=0;i<70;i++){const x=rnd(MAPX0,MAPX1),z=rnd(MAPZ0,MAPZ1);if(blockedArea(x,z,2.2))continue;if(P.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.5))continue;P.push([x,z]);PRM.push(putModel(pick(trees)+'.glb',x,z,rnd(0,6),rnd(1.5,1.9),{trunk:0.3}))}
 for(let i=0;i<30;i++){const x=rnd(MAPX0,MAPX1),z=rnd(MAPZ0,MAPZ1);if(blockedArea(x,z,1.2))continue;PRM.push(putModel(pick(['Bush_1','Bush_2'])+'.glb',x,z,rnd(0,6),rnd(1.1,1.4),{col:false}))}
 for(let i=0;i<(LOW?25:MED?70:120);i++){const x=rnd(MAPX0,MAPX1),z=rnd(MAPZ0,MAPZ1);if(blockedArea(x,z,0.6))continue;PRM.push(putModel(Math.random()<0.7?'Grass_Short.glb':'Grass.glb',x,z,rnd(0,6),Math.random()<0.7?1.2:0.55,{col:false,cast:false}))}

 // abandoned cars, cones, boxes
 const carN=['sedan','sedan','suv','van','hatchback-sports','taxi','truck','delivery','sedan-sports','suv-luxury','sedan','suv'];const CARCOL=[0xffffff,0xff9a8a,0x9ab0ff,0xb8b8b8,0xf2dca8,0x8a8a8a,0xa8d0a0,0xffffff];
 const parked=[[-40,9.4],[-31,14.6],[-19,9.3],[-8,14.7],[3,9.4],[14,14.6],[33,9.3],[41,14.6],[24.1,-8],[23.2,-24]];
 for(const [x,z] of parked){const along=Math.abs(x-24)>2;const ry=along?(Math.random()<0.5?Math.PI/2:-Math.PI/2)+rnd(-0.15,0.15):rnd(-0.2,0.2);const pm=putModel('car_'+pick(carN)+'.glb',x,z,ry,1.5,{dirty:true,tint:pick(CARCOL),dyn:true});PRM.push(pm);CONTS.push({x,z,type:'trunk',name:'Maletero',items:null,house:null,id:CONTS.length,big:1});VEHQ.push({pm,C:CONTS[CONTS.length-1],street:1})}
 PRM.push(putModel('car_police.glb',9,11.8,0.9,1.5,{dirty:true}));CONTS.push({x:9,z:11.8,type:'police',name:'Maletero de patrulla',items:null,house:null,id:CONTS.length,big:1});PRM.push(putModel('car_garbage-truck.glb',-24,13.5,Math.PI/2+0.08,1.5,{dirty:true}));PRM.push(putModel('car_firetruck.glb',24.5,-16,0.12,1.5,{dirty:true}));PRM.push(putModel('car_ambulance.glb',11.5,13,2.6,1.5,{dirty:true}));
 for(const [x,z] of [[7.5,10],[8.2,13.9],[13.4,10.6],[6.6,12.5]])PRM.push(putModel('car_cone.glb',x,z,rnd(0,6),1.3,{col:false}));
 for(const h of HOUSES){if(h.t.store)continue;for(let i=0;i<2;i++){const sx=h.flip?-1:1;const x=h.x1+0.5,z=h.cz+sx*rnd(-2,0);if(Math.random()<0.6)PRM.push(putModel('car_box.glb',x+rnd(0,0.4),z,rnd(0,6),0.8))}}
 // driveway cars beside some houses
 for(const [hi,h] of HOUSES.entries()){if(!driveOK(hi,h))continue;const x=h.x0-1.6,z=h.flip?h.z0-1:h.z1+0.3;if(blockedArea(x,z,0)&&false)continue;const pm=putModel('car_'+pick(carN)+'.glb',x,z,(h.flip?Math.PI:0)+rnd(-0.1,0.1),1.5,{dirty:true,tint:pick(CARCOL),dyn:true});PRM.push(pm);CONTS.push({x,z,type:'trunk',name:'Maletero',items:null,house:null,id:CONTS.length,big:1});VEHQ.push({pm,C:CONTS[CONTS.length-1],house:h})}
 // picket fences in front yards
 const fenceM=new T.MeshStandardMaterial({color:0xe6e2d6,roughness:0.8});
 for(const [hi,h] of HOUSES.entries()){if(h.t.store||h.cz<-5)continue;const hasCar=driveOK(hi,h);const fz=h.flip?h.z0-1.2:h.z1+1.6;const d=h.doors.find(d=>!d.inner&&(h.flip?d.z<h.cz:d.z>h.cz));const gx=d?(d.x+d.bx)/2:h.cx;
  const runs=[[hasCar?h.x0+0.3:h.x0-1.2,gx-0.8],[gx+0.8,h.x1+1.2]];const geos=[];
  for(const [a,b] of runs){const L=b-a;if(L<0.5)continue;for(let x=a;x<=b+0.01;x+=0.3){const g=new T.BoxGeometry(0.07,0.75,0.05);g.translate(x,0.375,fz);geos.push(g)}for(const y of [0.25,0.58]){const g=new T.BoxGeometry(L,0.06,0.03);g.translate((a+b)/2,y,fz-0.035);geos.push(g)}BOXES.push({x0:a,z0:fz-0.08,x1:b,z1:fz+0.08})}
  if(geos.length){const m=new T.Mesh(T.mergeGeometries(geos),fenceM);m.castShadow=true;m.receiveShadow=true;S.add(m)}}
 // street lamps
 for(const x of [-40,-26,-12,2,16,32,44]){const pole=new T.Mesh(new T.CylinderGeometry(0.06,0.08,4.2,6),M.pole);pole.position.set(x,2.1,6.7);pole.castShadow=true;S.add(pole);const arm=new T.Mesh(new T.BoxGeometry(1.2,0.1,0.12),M.pole);arm.position.set(x+0.5,4.15,6.7);S.add(arm);LIGHTS.push({x:x+1,y:4,z:6.9,street:true,on:true})}
 // edge: dark forest boundary trees
 for(let x=MAPX0;x<=MAPX1;x+=3.2){PRM.push(putModel(pick(['PineTree_2','PineTree_4'])+'.glb',x+rnd(-0.6,0.6),MAPZ0-2+rnd(-1,1),rnd(0,6),1.9,{col:false}));PRM.push(putModel(pick(['PineTree_2','PineTree_4','CommonTree_1'])+'.glb',x+rnd(-0.6,0.6),MAPZ1+2+rnd(-1,1),rnd(0,6),1.9,{col:false}))}
 for(let z=MAPZ0;z<=MAPZ1;z+=3.2){if(Math.abs(z-12)<5)continue;PRM.push(putModel(pick(['PineTree_2','PineTree_4'])+'.glb',MAPX0-2,z,rnd(0,6),1.9,{col:false}));PRM.push(putModel(pick(['PineTree_2','PineTree_4'])+'.glb',MAPX1+2,z,rnd(0,6),1.9,{col:false}))}
 // wait models
 await Promise.all(Object.values(gcache));await Promise.all(PRM);mergeStatic();
}
let _vcm=null;function VCMAT(){return _vcm||(_vcm=new T.MeshStandardMaterial({vertexColors:true,roughness:0.85,metalness:0}))}
function mergeStatic(){const groups=new Map();const rm=[];S.updateMatrixWorld(true);
 for(const o of S.children){if(!o.userData.static)continue;rm.push(o);const ch=Math.floor(o.position.x/14)+','+Math.floor(o.position.z/14);o.traverse(k=>{if(!k.isMesh)return;const mt=k.material;const vc=!Array.isArray(mt)&&!mt.map&&!mt.transparent&&!mt.vertexColors&&mt.color&&(mt.isMeshStandardMaterial||mt.isMeshLambertMaterial)&&!(mt.emissive&&mt.emissive.getHex());const key=(vc?'vc':mt.uuid)+'|'+k.castShadow+'|'+ch;if(!groups.has(key))groups.set(key,{mat:vc?VCMAT():mt,vc,cast:k.castShadow,list:[]});groups.get(key).list.push(k)})}
 for(const g of groups.values()){const skip=[];const need=g.mat.map?['position','normal','uv']:['position','normal'];if(g.vc)need.push('color');const geos=[];for(const k of g.list){let ge=k.geometry.index?k.geometry.toNonIndexed():k.geometry.clone();for(const an of Object.keys(ge.attributes)){const at=ge.attributes[an];if(!(at.array instanceof Float32Array)||at.normalized||at.isInterleavedBufferAttribute){const sz=at.itemSize,f=new Float32Array(at.count*sz);const gt=['getX','getY','getZ','getW'];for(let i=0;i<at.count;i++)for(let c=0;c<sz;c++)f[i*sz+c]=at[gt[c]](i);ge.setAttribute(an,new T.BufferAttribute(f,sz))}}if(!ge.attributes.normal)ge.computeVertexNormals();if(g.vc){const n=ge.attributes.position.count,col=new Float32Array(n*3),cc=k.material.color;for(let i=0;i<n;i++){col[i*3]=cc.r;col[i*3+1]=cc.g;col[i*3+2]=cc.b}ge.setAttribute('color',new T.BufferAttribute(col,3))}if(!need.every(a=>ge.attributes[a])){skip.push(k);continue}for(const a of Object.keys(ge.attributes))if(!need.includes(a))ge.deleteAttribute(a);ge.morphAttributes={};ge.applyMatrix4(k.matrixWorld);geos.push(ge)}
  const keep=(L=g.list)=>{for(const k of L){const c=k.clone();c.matrix.copy(k.matrixWorld);c.matrixAutoUpdate=false;S.add(c)}};if(skip.length)keep(skip);if(!geos.length){keep();continue}const mg=T.mergeGeometries(geos,false);if(!mg){console.warn('merge fail');keep();continue}const m=new T.Mesh(mg,g.mat);m.castShadow=g.cast;m.receiveShadow=true;S.add(m)}
 for(const o of rm)S.remove(o)}
function driveOK(hi,h){if(h.t.store||h.cz<-5||((hi*7+3)%11)<5)return false;return !HOUSES.some(o=>o!==h&&o.x1<=h.x0+0.01&&o.x1>h.x0-3.8&&o.z1>h.z0-2&&o.z0<h.z1+2)}
function blockedArea(x,z,r){if(z>6-r&&z<18+r)return true;if(x>18.5-r&&x<29.5+r&&z<18)return true;for(const h of HOUSES){if(x>h.x0-r-1&&x<h.x1+r+1&&z>h.z0-r-1&&z<h.z1+r+1)return true}return false}

// ---------- collision / nav ----------
function segBlocks(s,who){if(s.kind==='wall')return true;if(s.kind==='door')return !(s.ref.open||s.ref.broken);if(s.kind==='win'){const W=s.ref;if(who==='climb')return false;return true}return true}
function collide(e,r,who){// push entity out of walls and boxes
 for(let it=0;it<2;it++){
 for(const s of SEGS){if(!segBlocks(s,who))continue;const minx=Math.min(s.ax,s.bx)-r-0.2,maxx=Math.max(s.ax,s.bx)+r+0.2,minz=Math.min(s.az,s.bz)-r-0.2,maxz=Math.max(s.az,s.bz)+r+0.2;if(e.x<minx||e.x>maxx||e.z<minz||e.z>maxz)continue;
  const dx=s.bx-s.ax,dz=s.bz-s.az;const L2=dx*dx+dz*dz;let t=((e.x-s.ax)*dx+(e.z-s.az)*dz)/L2;t=clamp(t,0,1);const px=s.ax+dx*t,pz=s.az+dz*t;let ox=e.x-px,oz=e.z-pz;const d=Math.hypot(ox,oz);const R=r+WT/2;
  if(d<R){if(d<1e-4){ox=-dz;oz=dx;}const k=(R-(d||0))/(d||Math.hypot(ox,oz));e.x+=ox*k;e.z+=oz*k}}
 for(const b of BOXES){if(e.x<b.x0-r||e.x>b.x1+r||e.z<b.z0-r||e.z>b.z1+r)continue;if(b.ry!==undefined){const c=Math.cos(b.ry),s=Math.sin(b.ry);const dx=e.x-b.cx,dz=e.z-b.cz;const lx=dx*c-dz*s,lz=dx*s+dz*c;const qx=clamp(lx,-b.hx,b.hx),qz=clamp(lz,-b.hz,b.hz);let ox=lx-qx,oz=lz-qz;const d=Math.hypot(ox,oz);if(d>=r)continue;let nx,nz;if(d<1e-4){const px=b.hx-Math.abs(lx),pz=b.hz-Math.abs(lz);if(px<pz){nx=Math.sign(lx||1)*(b.hx+r);nz=lz}else{nx=lx;nz=Math.sign(lz||1)*(b.hz+r)}}else{nx=qx+ox/d*r;nz=qz+oz/d*r}e.x=b.cx+nx*c+nz*s;e.z=b.cz-nx*s+nz*c;continue}const cx=clamp(e.x,b.x0,b.x1),cz=clamp(e.z,b.z0,b.z1);let ox=e.x-cx,oz=e.z-cz;const d=Math.hypot(ox,oz);
  if(d<r){if(d<1e-4){const l=e.x-b.x0,rr=b.x1-e.x,t=e.z-b.z0,bb=b.z1-e.z;const m=Math.min(l,rr,t,bb);if(m===l)e.x=b.x0-r;else if(m===rr)e.x=b.x1+r;else if(m===t)e.z=b.z0-r;else e.z=b.z1+r}else{e.x=cx+ox/d*r;e.z=cz+oz/d*r}}}}
 e.x=clamp(e.x,MAPX0,MAPX1);e.z=clamp(e.z,MAPZ0,MAPZ1)}
function segX(ax,az,bx,bz,cx,cz,dx,dz){const d=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(Math.abs(d)<1e-9)return false;const u=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/d,v=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/d;return u>0&&u<1&&v>0&&v<1}
function los(ax,az,bx,bz,seeThroughWin=true){for(const s of SEGS){if(s.kind==='win'&&seeThroughWin&&s.ref.planks<3)continue;if(s.kind==='door'&&(s.ref.open||s.ref.broken))continue;if(segX(ax,az,bx,bz,s.ax,s.az,s.bx,s.bz))return false}return true}
function walkLine(ax,az,bx,bz){if(!los(ax,az,bx,bz,false))return false;const n=Math.ceil(Math.hypot(bx-ax,bz-az)/0.5);for(let i=1;i<n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n);for(const b of BOXES){if(x>b.x0-0.25&&x<b.x1+0.25&&z>b.z0-0.25&&z<b.z1+0.25)return false}}return true}
// grid
const GC=0.5,GW=Math.ceil((MAPX1-MAPX0)/GC),GH=Math.ceil((MAPZ1-MAPZ0)/GC);let GRID=null;// 0 free,1 wall,2 door,3 window
function buildGrid(){GRID=new Uint8Array(GW*GH);const mark=(s,v)=>{const L=Math.hypot(s.bx-s.ax,s.bz-s.az);const n=Math.ceil(L/0.15);for(let i=0;i<=n;i++){const x=lerp(s.ax,s.bx,i/n),z=lerp(s.az,s.bz,i/n);const gx=Math.floor((x-MAPX0)/GC),gz=Math.floor((z-MAPZ0)/GC);for(let ox=-0;ox<=0;ox++)for(let oz=0;oz<=0;oz++){const k=(gz+oz)*GW+gx+ox;if(k>=0&&k<GRID.length&&GRID[k]!==1)GRID[k]=Math.max(GRID[k],v)}}};
 for(const s of SEGS)mark(s,s.kind==='wall'?1:s.kind==='door'?2:3);
 for(const b of BOXES){for(let x=b.x0;x<=b.x1;x+=GC*0.5)for(let z=b.z0;z<=b.z1;z+=GC*0.5){const k=Math.floor((z-MAPZ0)/GC)*GW+Math.floor((x-MAPX0)/GC);if(GRID[k]===0)GRID[k]=1}}}
function cellOf(x,z){return [clamp(Math.floor((x-MAPX0)/GC),0,GW-1),clamp(Math.floor((z-MAPZ0)/GC),0,GH-1)]}
function cellCost(k){const v=GRID[k];if(v===0)return 1;if(v===1)return 0;if(v===2)return 3;if(v===3)return 8;return 1}
function astar(sx,sz,tx,tz,maxN=2500){let [ax,az]=cellOf(sx,sz),[bx,bz]=cellOf(tx,tz);const start=az*GW+ax,goal=bz*GW+bx;if(start===goal)return [];
 const g=new Map(),came=new Map();const heap=[[0,start]];g.set(start,0);let n=0;
 const push=(f,k)=>{heap.push([f,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
 const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];let best=start,bestH=1e9;
 while(heap.length&&n++<maxN){const [,k]=pop();if(k===goal){best=k;break}const cx=k%GW,cz=(k/GW)|0;const gk=g.get(k);
  const h0=Math.hypot(cx-bx,cz-bz);if(h0<bestH){bestH=h0;best=k}
  for(const d of D){const nx=cx+d[0],nz=cz+d[1];if(nx<0||nz<0||nx>=GW||nz>=GH)continue;const nk=nz*GW+nx;const c=cellCost(nk);if(!c&&nk!==goal)continue;
   if(d[2]>1&&(!cellCost(cz*GW+nx)||!cellCost(nz*GW+cx)))continue;const ng=gk+d[2]*(c||1);if(ng<(g.get(nk)??1e9)){g.set(nk,ng);came.set(nk,k);push(ng+Math.hypot(nx-bx,nz-bz),nk)}}}
 const path=[];let k=best;while(k!==start&&came.has(k)){path.push([MAPX0+(k%GW+0.5)*GC,MAPZ0+(((k/GW)|0)+0.5)*GC]);k=came.get(k)}path.reverse();
 // smooth: skip points with clear line
 const out=[];let cx=sx,cz=sz,i=0;while(i<path.length){let j=Math.min(path.length-1,i+8);while(j>i&&!walkLine(cx,cz,path[j][0],path[j][1]))j--;out.push(path[j]);cx=path[j][0];cz=path[j][1];i=j+1}
 return out}
function houseAt(x,z){for(const h of HOUSES)if(x>h.x0&&x<h.x1&&z>h.z0&&z<h.z1)return h;return null}

// ---------- items ----------
const IT={
 beans:{n:'Frijoles en lata',w:0.6,t:'food',hun:0.35,thi:0.05,ic:'🥫'},
 soup:{n:'Sopa en lata',w:0.6,t:'food',hun:0.3,thi:-0.1,ic:'🥫'},
 chips:{n:'Papas fritas',w:0.2,t:'food',hun:0.15,thi:0.05,ic:'🍟'},
 bread:{n:'Pan',w:0.3,t:'food',hun:0.25,ic:'🍞',rot:3},
 apple:{n:'Manzana',w:0.2,t:'food',hun:0.12,thi:-0.05,ic:'🍎',rot:4},
 cheese:{n:'Queso',w:0.3,t:'food',hun:0.2,ic:'🧀',rot:2,fridge:1},
 milk:{n:'Leche',w:1,t:'drink',thi:-0.4,hun:0.1,ic:'🥛',rot:2,fridge:1},
 water:{n:'Botella de agua',w:1,t:'drink',thi:-0.55,ic:'💧'},
 soda:{n:'Refresco',w:0.4,t:'drink',thi:-0.3,hun:0.05,ic:'🥤'},
 choco:{n:'Chocolate',w:0.1,t:'food',hun:0.1,ic:'🍫',mood:0.2},
 bandage:{n:'Vendaje',w:0.1,t:'med',ic:'🩹'},
 rag:{n:'Trapo',w:0.1,t:'med',ic:'🧻',rag:1},
 pills:{n:'Analgésicos',w:0.1,t:'med',ic:'💊'},
 antib:{n:'Antibióticos',w:0.1,t:'med',ic:'💉'},
 knife:{n:'Cuchillo de cocina',w:0.6,t:'weap',dmg:0.45,rng:1.1,spd:0.55,dur:15,ic:'🔪',push:0,kd:0.08},
 hammer:{n:'Martillo',w:1,t:'weap',dmg:0.55,rng:1.2,spd:0.8,dur:30,tool:1,ic:'🔨',push:0.6,kd:0.3},
 bat:{n:'Bate de béisbol',w:1.5,t:'weap',dmg:0.75,rng:1.5,spd:0.95,dur:40,ic:'🏏',push:1.2,kd:0.45},
 pan:{n:'Sartén',w:1.5,t:'weap',dmg:0.6,rng:1.2,spd:0.9,dur:25,ic:'🍳',push:1.0,kd:0.4},
 pistol:{n:'Pistola',w:1,t:'gun',dmg:2,rng:9,spd:0.6,ic:'🔫'},
 ammo:{n:'Balas (x6)',w:0.1,t:'ammo',ic:'🟡'},
 plank:{n:'Tabla',w:2.5,t:'mat',ic:'🪵'},
 nails:{n:'Clavos (x6)',w:0.2,t:'mat',ic:'📌'},
 flash:{n:'Linterna',w:0.5,t:'tool',ic:'🔦'},
 bag:{n:'Mochila',w:0.5,t:'bag',cap:10,ic:'🎒'},
};
const LOOT={
 fridge:[['milk',0.4],['cheese',0.4],['water',0.5],['soda',0.5],['apple',0.4],['bread',0.2]],
 oven:[['pan',0.25],['bread',0.15]],
 sink:[['rag',0.4],['water',0.2],['bandage',0.1]],
 kitchen:[['beans',0.5],['soup',0.4],['chips',0.3],['knife',0.25],['choco',0.2],['water',0.15]],
 night:[['pills',0.3],['flash',0.25],['bandage',0.25],['choco',0.15],['pistol',0.04],['ammo',0.08]],
 drawer:[['rag',0.4],['bag',0.15],['hammer',0.15],['nails',0.3],['flash',0.1],['bandage',0.15]],
 trash:[['chips',0.15],['rag',0.2],['plank',0.15]],
 shelf:[['nails',0.2],['hammer',0.1],['plank',0.1]],
 med:[['bandage',0.6],['pills',0.5],['antib',0.15],['bandage',0.3]],
 store:[['beans',0.6],['soup',0.6],['chips',0.6],['choco',0.5],['water',0.5],['soda',0.5],['beans',0.3],['bread',0.3]],
 counter:[['ammo',0.15],['flash',0.3],['nails',0.4],['hammer',0.2]],
};
function rollLoot(type){const out=[];for(const [id,p] of (LOOT[type]||[]))if(Math.random()<p)out.push(mkItem(id));return out}
function mkItem(id){const d=IT[id];const it={id};if(d.dur)it.dur=d.dur;if(id==='ammo')it.n=6;if(id==='nails')it.n=6;if(id==='pistol')it.ammo=Math.random()<0.5?6:0;return it}
function itName(it){const d=IT[it.id];let s=d.n;if(it.id==='nails'||it.id==='ammo')s=d.n.replace(/\(x\d+\)/,'(x'+it.n+')');if(it.id==='pistol')s+=` (${it.ammo}/6)`;if(it.dur!==undefined&&d.dur)s+=` ${Math.round(it.dur/d.dur*100)}%`;if(it.rotten)s+=' (podrido)';return s}
function invWeight(inv){return inv.reduce((a,it)=>a+IT[it.id].w,0)}

// ---------- game state ----------
let G=null;// game state
const NOISE=[];function noise(x,z,r){NOISE.push({x,z,r})}
let ZTPL=[],PTPL=null,BATTPL=null;
const ZN=['z_office_clerk','z_cop','z_red_dress','z_overalls','z_green_sweater','z_ragged'];
let JTPL=null;async function loadChars(){JTPL=await gltf('jake.glb');PTPL=await gltf('surv.glb');BATTPL=await gltf('bat.glb');ZTPL=(await Promise.all((LOW?ZN.slice(0,3):ZN).map(n=>gltf(n+'.glb')))).filter(Boolean)}
function setupShadow(o,cast=true){o.traverse(m=>{if(m.isMesh){m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false}})}
// ---------- player ----------
const P={x:0,z:9,ry:0,vx:0,vz:0,obj:null,mix:null,act:{},cur:null,state:'idle',atkT:0,hitT:0,dead:false,sneak:false,run:false};
const BMAP={Hips:'Hips',Spine:'Spine',Spine1:'Spine01',Spine2:'Spine02',Neck:'neck',Head:'Head',LeftShoulder:'LeftShoulder',LeftArm:'LeftArm',LeftForeArm:'LeftForeArm',LeftHand:'LeftHand',RightShoulder:'RightShoulder',RightArm:'RightArm',RightForeArm:'RightForeArm',RightHand:'RightHand',LeftUpLeg:'LeftUpLeg',LeftLeg:'LeftLeg',LeftFoot:'LeftFoot',LeftToeBase:'LeftToeBase',RightUpLeg:'RightUpLeg',RightLeg:'RightLeg',RightFoot:'RightFoot',RightToeBase:'RightToeBase'};
function bonesOf(o){const b={};o.traverse(n=>{if(n.isBone)b[n.name]=n});return b}
function retargetClips(srcG,tgtRoot,names,restName){const src=T.SkeletonUtils.clone(srcG.scene);const sb=bonesOf(src),tb=bonesOf(tgtRoot);const mx=new T.AnimationMixer(src);
 const rc=srcG.animations.find(a=>a.name===restName);if(rc){const a=mx.clipAction(rc);a.play();mx.setTime(0)}src.updateMatrixWorld(true);tgtRoot.updateMatrixWorld(true);
 const sRest={},tRest={},tRestLocal={};for(const [s_,t_] of Object.entries(BMAP)){if(!sb[s_]||!tb[t_])continue;sRest[s_]=sb[s_].getWorldQuaternion(new T.Quaternion());tRest[t_]=tb[t_].getWorldQuaternion(new T.Quaternion());tRestLocal[t_]=tb[t_].quaternion.clone()}
 const sHip0=sb.Hips.getWorldPosition(new T.Vector3()),tHip0=tb.Hips.getWorldPosition(new T.Vector3());const tHipL0=tb.Hips.position.clone();const hs=tHip0.y/Math.max(0.01,sHip0.y);
 const order=[];tgtRoot.traverse(n=>{if(n.isBone)order.push(n)});const rev={};for(const [a,b] of Object.entries(BMAP))rev[b]=a;
 const out=[];const q=new T.Quaternion(),pq=new T.Quaternion(),tmp=new T.Quaternion(),v=new T.Vector3(),pm=new T.Matrix4();
 for(const nm of names){const clip=srcG.animations.find(a=>a.name===nm);if(!clip)continue;mx.stopAllAction();const a=mx.clipAction(clip);a.reset().play();const fps=30,n=Math.max(2,Math.ceil(clip.duration*fps)+1);const times=[],vals={},hp=[];
  for(const b of order)vals[b.name]=[];
  for(let i=0;i<n;i++){const t=Math.min(clip.duration,i/fps);times.push(t);mx.setTime(t);src.updateMatrixWorld(true);
   for(const b of order){const sn=rev[b.name];if(sn&&sb[sn]&&sRest[sn]){sb[sn].getWorldQuaternion(q);q.multiply(tmp.copy(sRest[sn]).invert()).multiply(tRest[b.name]);b.parent.getWorldQuaternion(pq);b.quaternion.copy(pq.invert().multiply(q))}b.updateMatrixWorld(true);vals[b.name].push(...b.quaternion.toArray())}
   // hips translation (scaled world delta)
   sb.Hips.getWorldPosition(v);v.sub(sHip0).multiplyScalar(hs);v.x=0;v.z=0;tb.Hips.parent.updateMatrixWorld(true);pm.copy(tb.Hips.parent.matrixWorld).invert();const w=tHip0.clone().add(v).applyMatrix4(pm);hp.push(w.x,w.y,w.z)}
  const tracks=order.filter(b=>rev[b.name]).map(b=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,vals[b.name]));tracks.push(new T.VectorKeyframeTrack('Hips.position',times,hp));
  out.push(new T.AnimationClip(nm,clip.duration,tracks));
  for(const b of order){if(tRestLocal[b.name])b.quaternion.copy(tRestLocal[b.name])}tb.Hips.position.copy(tHipL0);tgtRoot.updateMatrixWorld(true)}
 return out}
function initPlayer(){const g=new T.Group();S.add(g);P.obj=g;let o,clips=[];
 if(JTPL){o=T.SkeletonUtils.clone(JTPL.scene);o.updateMatrixWorld(true);{const bn=bonesOf(o);const v=new T.Vector3();const top=(bn.head_end||bn.Head).getWorldPosition(v).y;const s=1.76/top;o.scale.multiplyScalar(s);o.updateMatrixWorld(true);const ft=Math.min(bn.LeftToeBase.getWorldPosition(v).y,bn.RightToeBase.getWorldPosition(new T.Vector3()).y);o.position.y-=ft-0.03}
  o.traverse(m=>{if(m.isMesh&&m.material){m.material.metalness=Math.min(m.material.metalness,0.2);m.material.roughness=Math.max(m.material.roughness,0.75)}});
  const ren={idle:'idle_loop',walk:'walk_loop',run:'run_loop',death:'death'};for(const c of JTPL.animations){const cc=c.clone();cc.name=ren[c.name]||c.name;clips.push(cc)}
  g.add(o);try{clips.push(...retargetClips(PTPL,o,['melee_swing','hit','crouch_idle_loop','crouch_walk_loop','aim_pistol_loop','shoot_pistol_loop'],'tpose'))}catch(e){console.error('retarget',e)}
  P.jake=true}
 else{o=T.SkeletonUtils.clone(PTPL.scene);clips=PTPL.animations;g.add(o)}
 setupShadow(o);P.model=o;P.mix=new T.AnimationMixer(o);
 for(const c of clips){const a=P.mix.clipAction(c);P.act[c.name]=a;if(!c.name.endsWith('_loop')){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}}
 const bones=bonesOf(o);let hand=bones.weapon_r||null;
 if(!hand&&bones.RightHand&&PTPL){// place bat like the source rig's weapon_r
  const src=T.SkeletonUtils.clone(PTPL.scene);const mx=new T.AnimationMixer(src);const rc=PTPL.animations.find(a=>a.name==='tpose');if(rc){mx.clipAction(rc).play();mx.setTime(0)}src.updateMatrixWorld(true);const sbn=bonesOf(src);
  const wr=sbn.weapon_r,sh=sbn.RightHand;o.updateMatrixWorld(true);const jh=bones.RightHand;
  const sock=new T.Object3D();jh.add(sock);
  const wq=wr.getWorldQuaternion(new T.Quaternion()).multiply(sh.getWorldQuaternion(new T.Quaternion()).invert());// source hand->weapon world delta
  const shQ=sh.getWorldQuaternion(new T.Quaternion()),jhQ=jh.getWorldQuaternion(new T.Quaternion());
  const rel=shQ.clone().invert().multiply(wr.getWorldQuaternion(new T.Quaternion()));// weapon in source-hand local (rotation)
  // map: world_weapon_target = jhWorld * inv(jhRest)*shRest*rel  (rest poses aligned)
  const target=shQ.clone().multiply(rel);sock.quaternion.copy(jhQ.clone().invert().multiply(target));
  const offW=wr.getWorldPosition(new T.Vector3()).sub(sh.getWorldPosition(new T.Vector3()));const jhs=jh.getWorldScale(new T.Vector3());
  const offL=offW.clone().applyQuaternion(jhQ.clone().invert()).divide(jhs);sock.position.copy(offL);sock.scale.set(1/jhs.x,1/jhs.y,1/jhs.z);hand=sock}
 P.hand=hand;if(BATTPL&&hand){P.batObj=BATTPL.scene.clone(true);setupShadow(P.batObj);hand.add(P.batObj)}
 playP('idle_loop')}
function playP(n,fade=0.18,ts=1){const a=P.act[n];if(!a)return;if(P.cur===a){a.timeScale=ts;return}a.reset();a.timeScale=ts;a.play();if(P.cur)P.cur.crossFadeTo(a,fade,false);P.cur=a;P.curName=n}
function newGame(){G={min:9*60,day:1,kills:0,hp:1,hun:0.1,thi:0.1,fat:0.15,pan:0,end:1,bleed:0,wounds:[],inf:false,infT:0,inv:[mkItem('bat'),mkItem('water'),mkItem('chips'),mkItem('bandage')],wp:null,flashOn:false,msgs:[],sleeping:false,dead:false,deathCause:''};
 G.wp=G.inv[0];initV15(G);P.x=-1;P.z=9.5;P.dead=false;P.ry=Math.PI;}
// ---------- zombies ----------
const Z=[];const CORPSES=[];
function spawnZombie(x,z,o={}){if(!ZTPL.length)return;const tpl=o.v!==undefined?ZTPL[o.v%ZTPL.length]:pick(ZTPL);const v=ZTPL.indexOf(tpl);const m=T.SkeletonUtils.clone(tpl.scene);setupShadow(m);const g=new T.Group();const inner=new T.Group();inner.add(m);g.add(inner);g.position.set(x,0,z);g.rotation.y=rnd(0,6.28);S.add(g);
 const mix=new T.AnimationMixer(m);const act={};for(const c of tpl.animations){const a=mix.clipAction(c);act[c.name.replace('Zombie ','')]=a}if(act.Attack){act.Attack.setLoop(T.LoopOnce);act.Attack.clampWhenFinished=true}
 const fast=Math.random()<0.12;const zz={g,inner,m,mix,act,cur:null,v,x,z,ry:g.rotation.y,hp:o.hp||rnd(1.1,1.8),spd:zSpeed(fast),state:'idle',st:0,tgt:null,mem:0,path:null,pathT:0,atkT:0,wT:rnd(1,6),stuck:0,bang:null,bangT:0,lastX:x,lastZ:z,dead:false,down:0,stag:0,climb:null,id:Math.random()};
 playZ(zz,'Idle');if(zz.cur)zz.cur.time=rnd(0,2);Z.push(zz);return zz}
function playZ(z,n,fade=0.25,ts=1){const a=z.act[n];if(!a)return;if(z.cur===a){a.timeScale=ts;return}a.reset();a.timeScale=ts;a.play();if(z.cur)z.cur.crossFadeTo(a,fade,false);z.cur=a;z.curName=n}
function killZombie(z){z.dead=true;z.state='dead';G.kills++;z.mix.stopAllAction();z.inner.rotation.x=-Math.PI/2;z.inner.position.y=0.12;z.g.traverse(m=>{if(m.isMesh)m.castShadow=false});
 const b=new T.Mesh(new T.CircleGeometry(rnd(0.4,0.8),10),M.blood);b.rotation.x=-Math.PI/2;b.position.set(z.x+rnd(-0.3,0.3),0.03,z.z+rnd(-0.3,0.3));S.add(b);
 CORPSES.push({z,b,loot:Math.random()<0.35?[mkItem(pick(['chips','water','bandage','pills','choco','soda','nails','ammo','knife']))]:[],x:z.x,z:z.z});
 if(CORPSES.length>18){const c=CORPSES.shift();S.remove(c.z.g);S.remove(c.b);const i=Z.indexOf(c.z);if(i>=0)Z.splice(i,1)}}
function knockdown(z,t){z.down=t;z.state='down';z.mix.stopAllAction();z.cur=null;z.inner.rotation.x=-Math.PI/2;z.inner.position.y=0.12}
function standUp(z){z.inner.rotation.x=0;z.inner.position.y=0;z.state=z.tgt?'chase':'idle';playZ(z,'Idle',0.01)}
let pathBudget=0;
function zSees(z){const dx=P.x-z.x,dz=P.z-z.z,d=Math.hypot(dx,dz);const night=isNight();let R=night?(G.flashOn?13:6):16;R*=wxSight();if(P.sneak)R*=0.55*(1-0.04*(G.sk?G.sk.sneak:0));if(houseAt(P.x,P.z)!==houseAt(z.x,z.z))R*=0.7;if(d>R)return false;
 if(d>2.5){let a=Math.atan2(dx,dz)-z.ry;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>1.2&&z.state!=='chase')return false}return los(z.x,z.z,P.x,P.z,true)}
function updZombies(dt){pathBudget=3;const px=P.x,pz=P.z;
 for(const z of Z){if(z.dead)continue;const dx=px-z.x,dz=pz-z.z,dist=Math.hypot(dx,dz);const far=dist>24/OPT.zoom;
  if(z.state==='down'){z.down-=dt;if(z.down<=0)standUp(z);z.g.position.set(z.x,0,z.z);continue}
  if(z.stag>0){z.stag-=dt;z.x+=z.kx*dt*2;z.z+=z.kz*dt*2;collide(z,0.3,'z');z.g.position.set(z.x,0,z.z);if(!far)z.mix.update(dt*0.3);continue}
  if(z.climb){z.climb.t-=dt;if(z.climb.t<=0){z.x=z.climb.x;z.z=z.climb.z;z.climb=null}z.g.position.set(z.x,0,z.z);if(!far)z.mix.update(dt);continue}
  // perception
  z.st-=dt;if(z.st<=0){z.st=0.3+Math.random()*0.15;if(!P.dead&&zSees(z)){z.tgt={x:px,z:pz};z.mem=8;if(z.state!=='attack')z.state='chase'}
   for(const n of NOISE){if(Math.hypot(n.x-z.x,n.z-z.z)<n.r&&(!z.tgt||z.mem<4)){z.tgt={x:n.x+rnd(-1,1),z:n.z+rnd(-1,1)};z.mem=Math.max(z.mem,5);if(z.state==='idle')z.state='chase';z.path=null}}}
  z.mem-=dt;
  let mvx=0,mvz=0,sp=0;
  if(z.state==='attack'){z.atkT+=dt;const a=z.act.Attack;const dur=a?a.getClip().duration:1.2;if(!z.hit&&z.atkT>dur*0.45){z.hit=true;if(!P.dead&&dist<1.25&&!G.sleeping)playerHit(z)}
   faceTo(z,dx,dz,dt*4);if(z.atkT>dur*0.95){z.state='chase';z.atkT=0}}
  else if(z.state==='chase'){if(z.mem<=0&&!(dist<3)){z.state='idle';z.tgt=null;z.path=null;playZ(z,'Idle')}
   else{if(z.mem>7.5||(dist<6&&!P.dead&&los(z.x,z.z,px,pz,false)))z.tgt={x:px,z:pz};
    if(!P.dead&&dist<0.95&&Math.abs(P.y||0)<1&&los(z.x,z.z,px,pz,false)){z.state='attack';z.atkT=0;z.hit=false;playZ(z,'Attack',0.15);}
    else{const t=z.tgt;let wx=t.x,wz=t.z;
     if(!walkLine(z.x,z.z,t.x,t.z)){z.pathT-=dt;if((!z.path||z.pathT<=0||(z.ptx!==undefined&&Math.hypot(z.ptx-t.x,z.ptz-t.z)>2))&&pathBudget>0){pathBudget--;z.path=astar(z.x,z.z,t.x,t.z,far?600:2500);z.pathT=1.2+Math.random();z.ptx=t.x;z.ptz=t.z}
      if(z.path&&z.path.length){let p0=z.path[0];if(Math.hypot(p0[0]-z.x,p0[1]-z.z)<0.35){z.path.shift();p0=z.path[0]}if(p0){wx=p0[0];wz=p0[1]}}}
     else z.path=null;
     const ddx=wx-z.x,ddz=wz-z.z,dd=Math.hypot(ddx,ddz);if(dd>0.3){mvx=ddx/dd;mvz=ddz/dd;sp=z.spd*(dist<2.2?1.35:1)}else if(Math.hypot(t.x-z.x,t.z-z.z)<0.6&&z.mem<7){z.mem=Math.min(z.mem,1)}}}}
  else{// idle wander
   z.wT-=dt;if(z.wT<=0){z.wT=rnd(3,9);if(Math.random()<0.5){const a=rnd(0,6.28),r=rnd(2,6);const tx=z.x+Math.sin(a)*r,tz=z.z+Math.cos(a)*r;if(walkLine(z.x,z.z,tx,tz))z.wander={x:tx,z:tz}}else z.wander=null}
   if(z.wander){const ddx=z.wander.x-z.x,ddz=z.wander.z-z.z,dd=Math.hypot(ddx,ddz);if(dd>0.3){mvx=ddx/dd;mvz=ddz/dd;sp=Math.min(z.spd*0.5,0.6)}else z.wander=null}}
  // banging doors/windows
  if(z.bang){z.bangT-=dt;faceTo(z,z.bang.cx-z.x,z.bang.cz-z.z,dt*5);if(z.bangT<=0){z.bangT=1.3;bangHit(z,z.bang);playZ(z,'Attack',0.1);z.act.Attack&&(z.act.Attack.reset().play())}
   if(!z.bang||z.bang.done||Math.hypot(z.bang.cx-z.x,z.bang.cz-z.z)>1.3||z.state!=='chase'){z.bang=null}mvx=mvz=0;sp=0}
  if(sp>0){z.x+=mvx*sp*dt;z.z+=mvz*sp*dt;faceTo(z,mvx,mvz,dt*5);collide(z,0.28,'z');
   // stuck detection
   const prog=Math.hypot(z.x-z.lastX,z.z-z.lastZ);if(prog<sp*dt*0.3){z.stuck+=dt;if(z.stuck>0.45&&z.state==='chase'){z.stuck=0;const s=nearBlockSeg(z.x,z.z,0.9);if(s)startBang(z,s);else{z.path=null;z.pathT=0}}}else z.stuck=Math.max(0,z.stuck-dt)
   if(!z.bang&&z.state!=='attack')playZ(z,z.spd>2.4&&z.act.Reach&&z.state==='chase'?'Reach':'Shamble',0.25,zTS(z,sp))}
  else if(z.state!=='attack'&&!z.bang)playZ(z,'Idle',0.35);
  z.lastX=z.x;z.lastZ=z.z;
  // separation
  if(!far)for(const o of Z){if(o===z||o.dead||o.state==='down')continue;const ox=z.x-o.x,oz=z.z-o.z,d=ox*ox+oz*oz;if(d<0.3&&d>1e-6){const k=(0.55-Math.sqrt(d))*0.5/Math.sqrt(d);z.x+=ox*k;z.z+=oz*k}}
  z.g.position.set(z.x,0,z.z);z.g.rotation.y=z.ry;
  if(!far)z.mix.update(dt)}
}
function faceTo(z,dx,dz,k){if(Math.abs(dx)+Math.abs(dz)<1e-4)return;const t=Math.atan2(dx,dz);let d=t-z.ry;d=Math.atan2(Math.sin(d),Math.cos(d));z.ry+=d*Math.min(1,k)}
function nearBlockSeg(x,z,r){let best=null,bd=r;for(const s of SEGS){if(s.kind==='wall')continue;if(s.kind==='door'&&(s.ref.open||s.ref.broken))continue;if(s.kind==='win'&&s.ref.broken&&!s.ref.planks)continue;
 const dx=s.bx-s.ax,dz=s.bz-s.az;const L2=dx*dx+dz*dz;const t=clamp(((x-s.ax)*dx+(z-s.az)*dz)/L2,0,1);const d=Math.hypot(x-(s.ax+dx*t),z-(s.az+dz*t));if(d<bd){bd=d;best=s}}return best}
function startBang(z,s){z.bang={s,cx:(s.ax+s.bx)/2,cz:(s.az+s.bz)/2,done:false};z.bangT=0.3}
function bangHit(z,b){const s=b.s;noise(b.cx,b.cz,10);sfx('bang');
 if(s.kind==='door'){const D=s.ref;if(D.open||D.broken){b.done=true;return}D.hp--;shakeObj(D.g);if(D.hp<=0){D.broken=true;D.g.visible=false;b.done=true;msg('¡Han roto una puerta!');sfx('break');updateGridSeg(s)}}
 else if(s.kind==='win'){const W=s.ref;if(W.planks>0){W.php=(W.php||3)-1;if(W.php<=0){W.planks--;W.php=3;W.boards[W.planks].visible=false;sfx('break')}shakeObj(W.g)}
  else if(!W.broken){W.hp--;if(W.hp<=0){W.broken=true;W.glass.visible=false;W.mull.visible=false;sfx('glass');noise(W.x,W.z,14);glassFx(W.x,W.z)}}
  else{// climb through
   const side=(z.x-W.x)*Math.sin(W.ry)+(z.z-W.z)*Math.cos(W.ry);const s2=side>0?-1:1;z.climb={t:2.2,x:W.x+Math.sin(W.ry)*0.7*s2,z:W.z+Math.cos(W.ry)*0.7*s2};z.bang=null;b.done=true;if(G.hp>0&&Math.hypot(P.x-W.x,P.z-W.z)<10)msg('Un zombi está entrando por la ventana')}}}
function updateGridSeg(s){/* doors broken: grid cost stays 2 (passable) */}
function shakeObj(g){g.userData.shake=0.25}
// ---------- player damage ----------
function playerHit(z){if(G.dead)return;const near=Z.filter(o=>!o.dead&&o.state!=='down'&&Math.hypot(o.x-P.x,o.z-P.z)<1.6).length;
 // defense: facing attacker while not attacking
 let r=Math.random();const bite=0.12+0.08*(near-1),lac=0.3;let w;if(r<bite)w='bite';else if(r<bite+lac)w='lac';else w='scratch';
 if(Math.random()<0.25&&near<2){msg('¡Esquivaste el ataque!');return}
 const dmg={scratch:0.07,lac:0.12,bite:0.2}[w];G.hp-=dmg;G.pan=Math.min(1,G.pan+0.1*desens());
 const bleeds=w!=='scratch'||Math.random()<0.4;G.wounds.push({k:w,bleed:bleeds,t:0});
 const infP={scratch:0.07,lac:0.25,bite:1}[w];if(Math.random()<infP&&!G.inf){G.inf=true;G.infT=rnd(36,60)*60}
 msg({scratch:'Te han arañado',lac:'Te han hecho una laceración',bite:'¡TE HAN MORDIDO!'}[w]);sfx('hurt');flashRed(w==='bite'?0.8:0.45);
 cancelTimed('¡Te interrumpieron!');if(P.state!=='attack'){P.state='hit';P.hitT=0.45;playP('hit',0.05)}
 const k=Math.hypot(P.x-z.x,P.z-z.z)||1;P.x+=(P.x-z.x)/k*0.25;P.z+=(P.z-z.z)/k*0.25;
 if(G.hp<=0)die(w==='bite'?'Mordido por un zombi':'Atacado por zombis')}
function die(cause){if(G.dead)return;G.dead=true;G.hp=0;P.dead=true;G.deathCause=cause;P.state='dead';playP('death',0.1);sfx('die');setTimeout(()=>showDeath(),2200);SS('save',null)}
// ---------- player attack ----------
function equipped(){return G.wp&&G.inv.includes(G.wp)?G.wp:null}
function playerAttack(){if(G.dead||G.sleeping||P.state==='attack'||P.state==='hit')return;if(G.act)cancelTimed();P.goto=null;const w=equipped();const d=w?IT[w.id]:{dmg:0.12,rng:1.0,spd:0.6};
 if(G.end<0.08){msg('Estás agotado');return}
 // auto-face nearest zombie
 let best=null,bd=d.t==='gun'?d.rng:2.6;for(const z of Z){if(z.dead)continue;const dd=Math.hypot(z.x-P.x,z.z-P.z);if(dd<bd&&los(P.x,P.z,z.x,z.z,false)){bd=dd;best=z}}if(best)P.ry=Math.atan2(best.x-P.x,best.z-P.z);
 if(d.t==='gun'){const at=d.ammoT||'ammo',cap=d.mag||6;if(!w.ammo){const am=G.inv.findIndex(i=>i.id===at);if(am>=0){const take=Math.min(cap,G.inv[am].n);w.ammo=take;G.inv[am].n-=take;if(G.inv[am].n<=0)G.inv.splice(am,1);msg('Recargando...');sfx('reload');P.atkT=1.1;P.state='attack';playP('aim_pistol_loop',0.1);return}msg('Sin munición');sfx('click');return}
  w.ammo--;P.state='attack';P.atkT=d.spd;playP('shoot_pistol_loop',0.05);sfx('gun');if(w.id==='shotgun')setTimeout(()=>sfx('gun'),40);noise(P.x,P.z,d.noise||38);G.pan=Math.min(1,G.pan+0.04*desens());muzzle();addXP('gun',2);
  const fx=Math.sin(P.ry),fz=Math.cos(P.ry);const acc=0.7-G.pan*0.3+0.03*(G.sk?G.sk.gun:0);
  if(d.cone){let n=0;for(const z of Z){if(z.dead)continue;const dx=z.x-P.x,dz=z.z-P.z,dd=Math.hypot(dx,dz);if(dd>d.rng||dd<0.1)continue;if((dx*fx+dz*fz)/dd<Math.cos(d.cone))continue;if(!los(P.x,P.z,z.x,z.z,false))continue;if(Math.random()>acc+0.15)continue;z.hp-=d.dmg*(1-dd/d.rng*0.6);bloodFx(z.x,z.z);if(z.hp<=0){killZombie(z);addXP('gun',6)}else{z.stag=0.6;z.kx=fx*1.2;z.kz=fz*1.2;if(Math.random()<0.5)knockdown(z,rnd(1.5,2.5))}if(++n>=4)break}return}
  if(best&&bd<d.rng&&Math.random()<acc){best.hp-=d.dmg;bloodFx(best.x,best.z);if(best.hp<=0){killZombie(best);addXP('gun',6)}else{best.stag=0.5;best.kx=fx*0.5;best.kz=fz*0.5}}return}
 P.state='attack';P.atkT=d.spd*(G.end<0.3?1.4:1)+0.15;P.hitDone=false;P.atkW=w;playP('melee_swing',0.06,0.95/(d.spd||0.9));G.end=Math.max(0,G.end-(w?0.022*IT[w.id].w:0.015)*(1-0.04*(G.sk?G.sk.str:0)));addXP('str',1);noise(P.x,P.z,5);sfx('swing')}
function meleeHit(){const w=P.atkW;const d=w&&G.inv.includes(w)?IT[w.id]:{dmg:0.12,rng:1.0};let hits=0;const fx=Math.sin(P.ry),fz=Math.cos(P.ry);
 const cand=Z.filter(z=>!z.dead).map(z=>({z,d:Math.hypot(z.x-P.x,z.z-P.z)})).filter(o=>o.d<d.rng+0.3).sort((a,b)=>a.d-b.d);
 for(const {z,d:dd} of cand){const ax=(z.x-P.x)/(dd||1),az=(z.z-P.z)/(dd||1);if(ax*fx+az*fz<0.35&&dd>0.6)continue;if(!los(P.x,P.z,z.x,z.z,false))continue;
  const cls=wClass(w);let dmg=d.dmg*(1+0.07*(G.sk?G.sk[cls]||0:0))*rnd(0.8,1.25)*(1-G.pan*0.4)*(G.end<0.1?0.5:G.end<0.25?0.7:G.end<0.5?0.85:1)*(G.fat>0.8?0.8:1);if(z.state==='down')dmg*=2.2;z.hp-=dmg;hits++;sfx('hit');addXP(cls,3);bloodFx(z.x,z.z);noise(P.x,P.z,8);
  const push=d.push!==undefined?d.push:0.4,kd=d.kd!==undefined?d.kd:0.25;
  if(z.hp<=0){if(push>0.3){z.x+=fx*push*0.5;z.z+=fz*push*0.5;collide(z,0.28,'z')}killZombie(z);addXP(cls,6)}else if(z.state!=='down'){if(Math.random()<kd){z.x+=fx*push*0.4;z.z+=fz*push*0.4;collide(z,0.28,'z');knockdown(z,rnd(2,3.5))}else{z.stag=push>0?0.6:0.25;z.kx=fx*push*0.55;z.kz=fz*push*0.55;z.state='chase';z.tgt={x:P.x,z:P.z};z.mem=8}}
  if(hits>=(w&&w.id==='bat'?2:1))break}
 if(hits&&w&&w.dur!==undefined){w.dur-=hits;if(w.dur<=0){msg(IT[w.id].n+' se rompió');const i=G.inv.indexOf(w);G.inv.splice(i,1);G.wp=null;updBat()}}}
function playerShove(){if(G.dead||G.sleeping||P.state==='attack'||P.state==='hit')return;if(G.act)cancelTimed();P.goto=null;if(G.end<0.05){msg('Estás agotado');return}
 let best=null,bd=2.0;for(const z of Z){if(z.dead||z.state==='down')continue;const dd=Math.hypot(z.x-P.x,z.z-P.z);if(dd<bd&&los(P.x,P.z,z.x,z.z,false)){bd=dd;best=z}}if(best)P.ry=Math.atan2(best.x-P.x,best.z-P.z);
 P.state='attack';P.atkT=0.55;P.hitDone=true;playP('hit',0.05,1.6);G.end=Math.max(0,G.end-0.02);sfx('swing');noise(P.x,P.z,4);
 const fx=Math.sin(P.ry),fz=Math.cos(P.ry);setTimeout(()=>{let n=0;for(const z of Z){if(z.dead||z.state==='down')continue;const dx=z.x-P.x,dz=z.z-P.z,dd=Math.hypot(dx,dz);if(dd>1.25)continue;if((dx*fx+dz*fz)/(dd||1)<0.3&&dd>0.5)continue;n++;
   if(z.state==='attack'){z.state='chase'}if(Math.random()<(G.end<0.2?0.25:0.5)){z.x+=fx*0.6;z.z+=fz*0.6;collide(z,0.28,'z');knockdown(z,rnd(1.6,2.6))}else{z.stag=0.7;z.kx=fx*0.8;z.kz=fz*0.8}z.tgt={x:P.x,z:P.z};z.mem=8;if(n>=2)break}if(n)sfx('hit')},160)}
function desens(){return Math.max(0.15,1-G.kills/120)}
function updBatOld(){if(P.batObj)P.batObj.visible=!!(equipped()&&equipped().id==='bat')}

// ---------- audio ----------
let AC=null;function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function tone(f,d,type='sine',v=0.15,f2){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;if(f2)o.frequency.exponentialRampToValueAtTime(f2,AC.currentTime+d);g.gain.value=v;g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}
function noiseB(d,v=0.2,lp=1200){if(!AC)return;const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),ch=b.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length);const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;const g=AC.createGain();g.gain.value=v;s.connect(f).connect(g).connect(AC.destination);s.start()}
function sfx(n){if(!AC||OPT.mute)return;({swing:()=>noiseB(0.15,0.12,2500),hit:()=>{noiseB(0.12,0.35,600);tone(90,0.12,'square',0.08,50)},hurt:()=>{tone(220,0.3,'sawtooth',0.12,90)},bang:()=>{noiseB(0.2,0.3,300);tone(60,0.2,'sine',0.25,40)},break:()=>noiseB(0.4,0.4,900),glass:()=>{noiseB(0.5,0.3,6000);tone(2400,0.3,'triangle',0.05,1200)},
 gun:()=>{noiseB(0.35,0.6,3000);tone(120,0.2,'square',0.2,40)},click:()=>tone(800,0.04,'square',0.05),reload:()=>{tone(500,0.05,'square',0.06);setTimeout(()=>tone(700,0.05,'square',0.06),150)},door:()=>tone(180,0.25,'triangle',0.08,120),loot:()=>noiseB(0.12,0.08,1800),eat:()=>noiseB(0.2,0.1,800),die:()=>tone(160,1.4,'sawtooth',0.15,40),groan:()=>tone(rnd(90,130),rnd(0.5,0.9),'sawtooth',0.035,rnd(60,80))}[n]||(()=>{}))()}
// ---------- fx ----------
const FX=[];const fxGeo=new T.BoxGeometry(0.06,0.06,0.06);
function particles(x,y,z,n,col,sp=2,life=0.6){const m=new T.MeshBasicMaterial({color:col});for(let i=0;i<n;i++){const o=new T.Mesh(fxGeo,m);o.position.set(x,y,z);S.add(o);FX.push({o,vx:rnd(-sp,sp),vy:rnd(0.5,sp*1.5),vz:rnd(-sp,sp),t:life*rnd(0.6,1)})}}
function bloodFx(x,z){particles(x,1.2,z,10,0x6a0a0a,1.6,0.5)}
function glassFx(x,z){particles(x,1.5,z,14,0xaaccdd,2.2,0.7)}
function muzzle(){particles(P.x+Math.sin(P.ry)*0.6,1.3,P.z+Math.cos(P.ry)*0.6,6,0xffd070,1.5,0.15);PL[3].position.set(P.x,1.6,P.z);PL[3].intensity=30;PL[3].userData.flash=0.08}
function updFx(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t-=dt;f.vy-=9*dt;f.o.position.x+=f.vx*dt;f.o.position.y=Math.max(0.03,f.o.position.y+f.vy*dt);f.o.position.z+=f.vz*dt;if(f.t<=0){S.remove(f.o);FX.splice(i,1)}}}
let redT=0;function flashRed(v){redT=v;$('red').style.opacity=v}
// ---------- messages ----------
function msg(t){const d=document.createElement('div');d.className='msg';d.textContent=t;$('msgs').prepend(d);setTimeout(()=>d.classList.add('out'),2600);setTimeout(()=>d.remove(),3200);while($('msgs').children.length>4)$('msgs').lastChild.remove()}
// ---------- input ----------
const K={};addEventListener('keydown',e=>{K[e.code]=true;audio();if(e.code==='Space')playerAttack();if(e.code==='KeyE')doAction();if(e.code==='KeyI'||e.code==='Tab'){e.preventDefault();toggleInv()}if(e.code==='KeyC')P.sneak=!P.sneak;if(e.code==='KeyQ')playerShove();if(e.code==='KeyF')toggleFlash();if(e.code==='Escape')toggleMenu()});
addEventListener('keyup',e=>{K[e.code]=false});
const JOY={id:null,x:0,y:0,cx:0,cy:0,on:false};const jb=$('joy'),jk=$('knob');
function joyStart(e){audio();const t=e.changedTouches?e.changedTouches[0]:e;JOY.id=t.identifier??'m';JOY.on=true;JOY.cx=t.clientX;JOY.cy=t.clientY;jb.style.left=(t.clientX-60)+'px';jb.style.top=(t.clientY-60)+'px';jb.classList.add('on');joyMove(e);e.preventDefault()}
function joyMove(e){if(!JOY.on)return;const ts=e.changedTouches?[...e.changedTouches]:[e];for(const t of ts){if((t.identifier??'m')!==JOY.id)continue;let dx=t.clientX-JOY.cx,dy=t.clientY-JOY.cy;const d=Math.hypot(dx,dy),m=55;if(d>m){dx*=m/d;dy*=m/d}JOY.x=dx/m;JOY.y=dy/m;jk.style.transform=`translate(${dx}px,${dy}px)`}e.preventDefault()}
function joyEnd(e){const ts=e.changedTouches?[...e.changedTouches]:[e];for(const t of ts){if((t.identifier??'m')!==JOY.id)continue;JOY.on=false;JOY.x=JOY.y=0;jk.style.transform='';jb.classList.remove('on')}}
const jz=$('joyzone');jz.addEventListener('touchstart',joyStart,{passive:false});jz.addEventListener('touchmove',joyMove,{passive:false});jz.addEventListener('touchend',joyEnd);jz.addEventListener('touchcancel',joyEnd);
jz.addEventListener('mousedown',joyStart);addEventListener('mousemove',e=>{if(JOY.on&&JOY.id==='m')joyMove(e)});addEventListener('mouseup',e=>{if(JOY.id==='m')joyEnd(e)});
function btn(id,fn){const b=$(id);const h=e=>{e.preventDefault();e.stopPropagation();audio();fn()};b.addEventListener('touchstart',h,{passive:false});b.addEventListener('mousedown',h)}
btn('bAtk',()=>playerAttack());btn('bShove',()=>playerShove());btn('bAct',()=>doAction());btn('bInv',()=>toggleInv());btn('bSneak',()=>{P.sneak=!P.sneak;$('bSneak').classList.toggle('on',P.sneak)});btn('bRun',()=>{P.runT=!P.runT;$('bRun').classList.toggle('on',P.runT)});
btn('bMenu',()=>toggleMenu());btn('bFlash',()=>toggleFlash());btn('bZin',()=>{OPT.zoom=Math.min(1.8,OPT.zoom+0.2);SS_OPT();resize()});btn('bZout',()=>{OPT.zoom=Math.max(0.6,OPT.zoom-0.2);SS_OPT();resize()});
function toggleFlash(){if(!G.inv.some(i=>i.id==='flash')){msg('No tienes linterna');return}G.flashOn=!G.flashOn;sfx('click');$('bFlash').classList.toggle('on',G.flashOn)}
// ---------- context action ----------
function baseTargets(){const L=[];const hasBarr=G.inv.some(i=>i.id==='hammer')&&G.inv.some(i=>i.id==='plank')&&G.inv.some(i=>i.id==='nails');
 for(const D of DOORS){if(D.broken)continue;L.push({k:'door',D,x:(D.x+D.bx)/2,z:(D.z+D.bz)/2,y:1.1,r:1.5,l:D.open?'Cerrar puerta':'Abrir puerta'})}
 for(const C of CONTS)L.push({k:'cont',C,x:C.x,z:C.z,y:0.8,r:C.big?2.5:1.6,l:'Registrar '+C.name.toLowerCase()});
 for(const b of BEDS)L.push({k:'bed',b,x:b.x,z:b.z,y:0.5,r:1.8,l:'Dormir'});
 for(const W of WINS){if(W.broken&&W.planks===0)L.push({k:'climb',W,x:W.x,z:W.z,y:1.4,r:1.3,l:'Saltar ventana'});else if(hasBarr&&W.planks<4)L.push({k:'barr',W,x:W.x,z:W.z,y:1.4,r:1.4,l:'Barricar ventana'})}
 for(const c of CORPSES)if(c.loot.length)L.push({k:'corpse',c,x:c.x,z:c.z,y:0.2,r:1.4,l:'Registrar cadáver'});
 return L}
function nearestAction(){if(!G||G.dead)return null;const fx=Math.sin(P.ry),fz=Math.cos(P.ry);let best=null,bs=1e9;
 for(const o of allTargets()){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d>o.r)continue;const dot=((o.x-P.x)*fx+(o.z-P.z)*fz)/(d||1);const sc=d-dot*0.5;if(sc<bs&&(d<0.9||los(P.x,P.z,o.x,o.z,true))){bs=sc;best=o}}return best}
let curAct=null;
function doAction(a){if(!G||G.dead||G.sleeping||G.act)return;a=a||nearestAction();if(!a)return;P.ry=Math.atan2(a.x-P.x,a.z-P.z);if(extraAction(a))return;
 if(a.k==='door'){const D=a.D;D.open=!D.open;sfx('door');noise(P.x,P.z,3)}
 else if(a.k==='cont'){if(!a.C.items)a.C.items=rollLoot(a.C.type);openLoot(a.C.name,a.C.items);lootOpen.C=a.C;sfx('loot')}
 else if(a.k==='corpse'){openLoot('Cadáver',a.c.loot)}
 else if(a.k==='bed')trySleep();
 else if(a.k==='climb'){const W=a.W;timed('Saltando ventana',1.1,()=>{const side=(P.x-W.x)*Math.sin(W.ry)+(P.z-W.z)*Math.cos(W.ry);const s=side>0?-1:1;P.x=W.x+Math.sin(W.ry)*0.75*s;P.z=W.z+Math.cos(W.ry)*0.75*s;G.end=Math.max(0,G.end-0.1);noise(P.x,P.z,4);if(!W.glassCut&&Math.random()<0.3){G.wounds.push({k:'lac',bleed:true,t:0});G.hp-=0.05;msg('Te cortaste con el vidrio');W.glassCut=true}},'crouch_idle_loop')}
 else if(a.k==='barr'){const W=a.W;timed('Barricando',3.5*(1-0.07*(G.sk?G.sk.carp:0)),()=>{const pi=G.inv.findIndex(i=>i.id==='plank');const n=G.inv.find(i=>i.id==='nails');if(pi<0||!n||W.planks>=4)return;G.inv.splice(pi,1);n.n-=2;if(n.n<=0)G.inv.splice(G.inv.indexOf(n),1);W.boards[W.planks].visible=true;W.planks++;W.php=3;msg('Ventana barricada ('+W.planks+'/4)');addXP('carp',12);refreshInv()},'crouch_idle_loop',()=>{if(Math.random()<0.5){noise(P.x,P.z,12);sfx('bang')}})}
 refreshInv()}
// timed actions (barra de progreso)
function timed(label,dur,fn,anim,tickFn){if(G.act)return;G.act={label,dur,t:0,fn,tickFn,tk:0};$('prog').classList.add('on');$('progL').textContent=label;if(anim)playP(anim,0.2);P.state='act'}
function updTimed(dt){const a=G.act;if(!a)return;a.t+=dt;a.tk-=dt;if(a.tickFn&&a.tk<=0){a.tk=0.7;a.tickFn()}$('progB').style.width=Math.min(100,a.t/a.dur*100)+'%';if(a.t>=a.dur){G.act=null;$('prog').classList.remove('on');P.state='idle';a.fn()}}
function cancelTimed(why){if(!G.act)return;G.act=null;$('prog').classList.remove('on');if(P.state==='act')P.state='idle';if(why)msg(why)}
// ---------- tap on the world ----------
const tapV=new T.Vector3();let tapStart=null;
function screenOf(x,y,z){tapV.set(x,y,z).project(cam);return [(tapV.x+1)/2*innerWidth,(1-tapV.y)/2*innerHeight]}
cv.addEventListener('pointerdown',e=>{tapStart={x:e.clientX,y:e.clientY,t:performance.now()}});
cv.addEventListener('pointerup',e=>{if(!tapStart||!G||G.dead)return;const dx=e.clientX-tapStart.x,dy=e.clientY-tapStart.y;if(Math.hypot(dx,dy)>14||performance.now()-tapStart.t>450){tapStart=null;return}tapStart=null;audio();onTap(e.clientX,e.clientY)});
function onTap(sx,sy){closeMenus();if($('inv').classList.contains('on'))return;
 // zombie?
 let bz=null,bd=44;for(const z of Z){if(z.dead||!z.g.visible)continue;const [x,y]=screenOf(z.x,1.0,z.z);const d=Math.hypot(x-sx,y-sy);if(d<bd){bd=d;bz=z}}
 if(bz&&Math.hypot(bz.x-P.x,bz.z-P.z)<2.8){P.goto=null;playerAttack();return}
 // object?
 let bo=null;bd=46;for(const o of allTargets()){if(Math.abs(o.x-P.x)>20||Math.abs(o.z-P.z)>20)continue;const [x,y]=screenOf(o.x,o.y,o.z);const d=Math.hypot(x-sx,y-sy);if(d<bd){bd=d;bo=o}}
 if(bo){tapMark(bo.x,bo.z);if(Math.hypot(bo.x-P.x,bo.z-P.z)<=bo.r&&(Math.hypot(bo.x-P.x,bo.z-P.z)<0.9||los(P.x,P.z,bo.x,bo.z,true))){doAction(bo)}else walkTo(bo.x,bo.z,bo);return}
 // ground
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(sx/innerWidth*2-1,-(sy/innerHeight)*2+1),cam);const pl=new T.Plane(new T.Vector3(0,1,0),0);const hit=new T.Vector3();if(ray.ray.intersectPlane(pl,hit)){tapMark(hit.x,hit.z);walkTo(hit.x,hit.z,null)}}
function walkTo(x,z,target){cancelTimed();const path=walkLine(P.x,P.z,x,z)?[[x,z]]:astar(P.x,P.z,x,z,4000);if(!path.length&&!target){return}P.goto={path,target,x,z,t:0}}
function updGoto(dt){const g=P.goto;if(!g)return null;g.t+=dt;if(g.t>25){P.goto=null;return null}
 if(g.target){const o=g.target;const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<=Math.min(o.r,1.25)&&(d<0.9||los(P.x,P.z,o.x,o.z,true))){P.goto=null;const fresh=allTargets().find(t=>t.k===o.k&&(t.D||t.C||t.b||t.W||t.c)===(o.D||o.C||o.b||o.W||o.c));doAction(fresh||o);return null}}
 let p=g.path[0];while(p&&Math.hypot(p[0]-P.x,p[1]-P.z)<(g.path.length>1?0.35:0.2)){g.path.shift();p=g.path[0]}
 if(!p){if(g.target&&Math.hypot(g.target.x-P.x,g.target.z-P.z)>0.4){g.path=[[g.target.x,g.target.z]];p=g.path[0]}else{P.goto=null;return null}}
 const dx=p[0]-P.x,dz=p[1]-P.z,d=Math.hypot(dx,dz);return [dx/d,dz/d]}
// tap marker + interaction marker
const markGeo=new T.RingGeometry(0.18,0.26,16);const tapM=new T.Mesh(markGeo,new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:0,depthWrite:false}));tapM.rotation.x=-Math.PI/2;S.add(tapM);
function tapMark(x,z){tapM.position.set(x,0.05,z);tapM.material.opacity=0.9;tapM.scale.setScalar(1)}
const hint=new T.Mesh(new T.RingGeometry(0.32,0.4,28),new T.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:0.6,depthWrite:false}));hint.rotation.x=-Math.PI/2;S.add(hint);hint.visible=false;
function updMarkers(dt,now){if(tapM.material.opacity>0){tapM.material.opacity=Math.max(0,tapM.material.opacity-dt*1.5);tapM.scale.multiplyScalar(1+dt*1.2)}
 const a=curAct;if(a&&!G.act){hint.visible=true;hint.position.set(a.x,0.05,a.z);hint.scale.setScalar(1+Math.sin(now/300)*0.08);hint.material.opacity=0.45+Math.sin(now/300)*0.15}else hint.visible=false}
function closeMenus(){$('imenu').style.display='none'}
// ---------- inventory / loot UI ----------
let lootOpen=null;
function toggleInv(){const p=$('inv');if(p.classList.contains('on')){p.classList.remove('on');lootOpen=null}else{p.classList.add('on');refreshInv()}}
function openLoot(name,items){lootOpen={name,items};$('inv').classList.add('on');refreshInv()}
function cap(){return 12+(G.inv.some(i=>i.id==='bag')?10:0)+0.8*(G.sk?G.sk.str:0)}
function refreshInv(){if(!G||!$('inv').classList.contains('on'))return;const w=invWeight(G.inv);
 $('invW').textContent=`${w.toFixed(1)} / ${cap()} kg`;$('invW').style.color=w>cap()?'#f66':'';
 const L=$('invL');L.innerHTML='';G.inv.forEach((it,i)=>{const d=document.createElement('div');d.className='it'+(it===equipped()?' eq':'');d.innerHTML=`<span>${IT[it.id].ic}</span> ${itName(it)}`;d.onclick=()=>itemMenu(it,d);L.appendChild(d)});
 const C=$('lootC');if(lootOpen){C.style.display='';$('lootN').textContent=lootOpen.name;const LL=$('lootL');LL.innerHTML='';if(!lootOpen.items.length)LL.innerHTML='<div class="empty">Vacío</div>';
  lootOpen.items.forEach((it,i)=>{const d=document.createElement('div');d.className='it';d.innerHTML=`<span>${IT[it.id].ic}</span> ${itName(it)}`;d.onclick=()=>{lootOpen.items.splice(i,1);G.inv.push(it);sfx('loot');refreshInv()};LL.appendChild(d)});
  $('takeAll').onclick=()=>{G.inv.push(...lootOpen.items.splice(0));sfx('loot');refreshInv()}}else C.style.display='none'}
function itemMenu(it,el){const d=IT[it.id];const m=$('imenu');m.innerHTML='';const add=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=e=>{e.stopPropagation();f();m.style.display='none';refreshInv()};m.appendChild(b)};
 if(d.t==='food')add('Comer',()=>timed('Comiendo',2.2,()=>{if(G.inv.includes(it))consume(it);refreshInv()}));if(d.t==='drink')add('Beber',()=>timed('Bebiendo',1.6,()=>{if(G.inv.includes(it))consume(it);refreshInv()}));
 if(it.id==='bandage'||it.id==='rag')add('Vendar herida',()=>{if(!G.wounds.length){msg('No tienes heridas');return}timed('Vendando',2.8*(1-0.07*(G.sk?G.sk.aid:0)),()=>{if(G.inv.includes(it)){bandage(it);addXP('aid',8)}refreshInv()})});if(it.id==='pills')add('Tomar',()=>{G.pan=Math.max(0,G.pan-0.5);G.pain=0;rm(it);msg('Te sientes más calmado')});
 if(it.id==='antib')add('Tomar',()=>{G.wounds.forEach(w=>w.dirty=false);rm(it);msg('Las heridas no se infectarán')});
 if(d.t==='weap'||d.t==='gun')add(equipped()===it?'Guardar':'Equipar',()=>{G.wp=equipped()===it?null:it;updBat()});
 if(it.id==='flash')add(G.flashOn?'Apagar':'Encender',()=>toggleFlash());
 if(lootOpen)add('Dejar aquí',()=>{rm(it);lootOpen.items.push(it)});else add('Soltar',()=>{rm(it);dropItem(it)});
 add('Cancelar',()=>{});const r=el.getBoundingClientRect();m.style.left=Math.min(innerWidth-170,r.left+20)+'px';m.style.top=Math.min(innerHeight-m.children.length*42-10,r.top)+'px';m.style.display='block'}
function rm(it){const i=G.inv.indexOf(it);if(i>=0)G.inv.splice(i,1);if(G.wp===it){G.wp=null;updBat()}}
function consume(it){const d=IT[it.id];if(it.rotten){G.hp-=0.08;msg('¡Estaba podrido! Te sientes mal')}G.hun=clamp(G.hun-(d.hun||0),0,1);G.thi=clamp(G.thi+(d.thi||0),0,1);if(d.mood)G.pan=Math.max(0,G.pan-d.mood);if(d.raw&&Math.random()<0.5){G.hp-=0.12;G.sick=(G.sick||0)+0.4;msg('Comer eso crudo te cayó mal')}if(it.id==='water'||it.id==='bottle_full'){rm(it);G.inv.push(mkItem('bottle'))}else rm(it);sfx('eat');msg((d.t==='drink'?'Bebiste ':'Comiste ')+d.n.toLowerCase())}
function bandage(it){const w=G.wounds.find(w=>w.bleed)||G.wounds.find(w=>!w.band);if(!w){msg('No tienes heridas');return}w.bleed=false;w.band=true;rm(it);msg('Herida vendada')}
// ---------- sleep ----------
function trySleep(){if(G.fat<0.3){msg('No tienes sueño');return}if(Z.some(z=>!z.dead&&Math.hypot(z.x-P.x,z.z-P.z)<14&&z.state==='chase')){msg('No puedes dormir con zombis cerca');return}
 G.sleeping=true;$('fade').classList.add('on');$('fadeT').textContent='Durmiendo...';let hrs=0;const iv=setInterval(()=>{if(!G.sleeping){clearInterval(iv);return}G.min+=30;hrs+=0.5;G.fat=Math.max(0,G.fat-0.055);G.hun=Math.min(1,G.hun+0.008);G.thi=Math.min(1,G.thi+0.012);simWounds(30);
  if(Math.random()<0.04&&Z.some(z=>!z.dead&&Math.hypot(z.x-P.x,z.z-P.z)<25)){wake('¡Un ruido te despertó!');const z=Z.find(z=>!z.dead&&Math.hypot(z.x-P.x,z.z-P.z)<25);z.tgt={x:P.x,z:P.z};z.mem=10;z.state='chase'}
  if(G.fat<=0.02||hrs>=9)wake('Te despertaste')},90)}
function wake(t){G.sleeping=false;$('fade').classList.remove('on');msg(t)}
// ---------- menu ----------
function toggleMenu(){const m=$('menu');m.classList.toggle('on');PAUSED=m.classList.contains('on');if(PAUSED&&G&&!G.dead)saveGame()}
$('mResume').onclick=()=>toggleMenu();$('mNew').onclick=()=>{if(confirm('¿Empezar una partida nueva? Se pierde la actual.')){SS('save',null);location.reload()}};
$('mPix').onclick=()=>{const v=[0,1,1.5,2,3];OPT.pix=v[(v.indexOf(OPT.pix)+1)%v.length];SS_OPT();resize();updMenu()};
$('mDay').onclick=()=>{const v=[30,60,120,180];OPT.day=v[(v.indexOf(OPT.day)+1)%v.length];SS_OPT();updMenu()};
$('mShadow').onclick=()=>{OPT.shadows=!OPT.shadows;SS_OPT();updMenu();msg('Se aplica al reiniciar')};$('mMute').onclick=()=>{OPT.mute=!OPT.mute;SS_OPT();updMenu()};$('mVision').onclick=()=>{OPT.vision=OPT.vision===false?true:false;SS_OPT();updMenu();if(visMesh)visMesh.visible=OPT.vision!==false};
$('mQ').onclick=()=>{const L=['auto','baja','media','alta'];OPT.q=L[(L.indexOf(OPT.q||'auto')+1)%4];SS_OPT();updMenu();msg('Se aplica al reiniciar el juego')};
function updMenu(){$('mQ').textContent='Calidad: '+(OPT.q&&OPT.q!=='auto'?OPT.q:'auto ('+Q+')');$('mPix').textContent='Imagen: '+({0:'suave (HD)',1:'normal',1.5:'rápida',2:'retro',3:'muy retro'}[OPT.pix]);$('mDay').textContent='Duración del día: '+({30:'30 min',60:'1 hora (original)',120:'2 horas',180:'3 horas'}[OPT.day]);$('mShadow').textContent='Sombras: '+(OPT.shadows?'sí':'no');$('mMute').textContent='Sonido: '+(OPT.mute?'no':'sí');$('mVision').textContent='Visión realista: '+(OPT.vision===false?'no':'sí');$('mZsp').textContent='Zombis: '+({lentos:'lentos',normal:'normales (PZ)',rapidos:'rápidos',corredores:'corredores'}[OPT.zsp||'normal'])}
$('mZsp').onclick=()=>{const L=['lentos','normal','rapidos','corredores'];OPT.zsp=L[(L.indexOf(OPT.zsp||'normal')+1)%4];SS_OPT();updMenu();for(const z of Z)z.spd=zSpeed(false)};
function showDeath(){$('death').classList.add('on');const days=Math.floor((G.min-9*60)/1440);const hrs=Math.floor(((G.min-9*60)%1440)/60);$('dTxt').innerHTML=`${G.deathCause}<br>Sobreviviste ${days} días y ${hrs} horas<br>Zombis eliminados: ${G.kills}`}
$('dNew').onclick=()=>{SS('save',null);location.reload()};

$('moods').addEventListener('click',e=>{const d=e.target.closest('.md');if(d&&d.dataset.n)msg(d.dataset.n)});

// ---------- time / light ----------
let PAUSED=false;
function hour(){return (G.min/60)%24}
function isNight(){const h=hour();return h<6||h>=20.5}
function dayLight(){const h=hour();if(h>=7.5&&h<=18.5)return 1;if(h>=5.5&&h<7.5)return (h-5.5)/2;if(h>18.5&&h<=20.5)return 1-(h-18.5)/2;return 0}
const cDay=new T.Color(0xfff0d8),cDusk=new T.Color(0xff9a60),cNight=new T.Color(0x7080b0),hDay=new T.Color(0xdfe6ff),hNight=new T.Color(0x4a5a88),tmpC=new T.Color();
function powerOn(){return G.day<(G.powerCut||7)}function waterOn(){return G.day<(G.waterCut||8)}
function updLight(){const k=dayLight();const h=hour();const dusk=(h>5&&h<8)||(h>17.5&&h<21);
 sun.intensity=0.95+k*1.45;sun.color.copy(cNight).lerp(dusk?cDusk:cDay,k);hemi.intensity=1.15+k*0.0;hemi.color.copy(hNight).lerp(hDay,k);hemi.groundColor.setHex(0x2a2418).lerp(new T.Color(0x3a3020),k);
 R.toneMappingExposure=1.05+k*0.15;
 // sun direction moves with hour
 const a=((h-6)/12)*Math.PI;sun.position.set(P.x+6-Math.cos(a)*10,22,P.z+16);sun.target.position.set(P.x,0,P.z);
 // point light pool
 const night=k<0.6;const cand=[];if(night&&powerOn())for(const L of LIGHTS){if(!L.on)continue;const d=Math.hypot(L.x-P.x,L.z-P.z);if(d<22)cand.push([d,L])}
 cand.sort((a,b)=>a[0]-b[0]);for(let i=0;i<3;i++){const l=PL[i];const c=cand[i];if(c){const L=c[1];l.position.set(L.x,L.y,L.z);l.color.setHex(L.street?0xffd8a0:0xffc880);l.distance=L.street?13:8;l.intensity=(L.street?22:7)*(1-k)}else l.intensity=0}
 if(PL[3].userData.flash>0){PL[3].userData.flash-=1/60;if(PL[3].userData.flash<=0)PL[3].intensity=0}
 const fl=G.flashOn&&G.inv.some(i=>i.id==='flash');flash.intensity=fl?(18*(1-k*0.8)):0;flash.position.set(P.x+Math.sin(P.ry)*0.2,1.5,P.z+Math.cos(P.ry)*0.2);flash.target.position.set(P.x+Math.sin(P.ry)*6,0,P.z+Math.cos(P.ry)*6)}
// ---------- stats ----------
function simWounds(mins){for(const w of G.wounds){w.t+=mins;if(w.bleed)G.hp-=0.0009*mins*(w.k==='bite'?1.4:1)}G.wounds=G.wounds.filter(w=>w.t<(w.k==='scratch'?600:w.k==='lac'?1800:3000)||w.bleed)}
function tScale(){return 1440/OPT.day/60}// game minutes per real second
const MOOD_LV={hun:[0.15,0.25,0.45,0.7],thi:[0.12,0.25,0.7,0.84],fat:[0.6,0.7,0.8,0.9],pan:[0.1,0.3,0.55,0.8]};
function lvl(k,v){const a=MOOD_LV[k];let l=0;for(let i=0;i<4;i++)if(v>=a[i])l=i+1;return l}
function endLvl(){const e=G.end;return e<0.1?4:e<0.25?3:e<0.5?2:e<0.75?1:0}
let seenSet=new Set();
function updStats(dt,mins){if(mins===undefined)mins=dt*tScale();
 G.min+=mins;G.day=1+Math.floor(G.min/1440);
 const act=P.moving&&P.running;
 // hunger: ~0.15 every 5-6 h; thirst faster; fatigue: drowsy after ~16 h awake
 G.hun=Math.min(1,G.hun+mins/(act?1500:2100)*(1));G.thi=Math.min(1,G.thi+mins/(act?1000:1500));G.fat=Math.min(1,G.fat+mins/(act?1000:1600));
 // endurance (real seconds): jog drains slowly, sprint fast, rest regenerates
 if(dt>0){let de;const fitk=1-0.05*(G.sk?G.sk.fit:0);if(act&&P.sprint)de=-0.045*fitk;else if(act)de=-0.009*fitk;if(act)addXP('fit',(P.sprint?0.4:0.15)*dt);if(P.moving&&P.sneak)addXP('sneak',0.2*dt);else if(P.state==='attack')de=0;else de=(P.moving?0.012:0.024)*(G.fat>0.8?0.6:1)*(G.hun>0.45||G.thi>0.7?0.6:1);G.end=clamp(G.end+de*dt,0,1)}
 simWounds(mins);
 if(G.hun>0.7)G.hp-=0.00025*mins*(G.hun>0.9?2:1);if(G.thi>0.84)G.hp-=0.0005*mins*(G.thi>0.95?2:1);
 const bleeding=G.wounds.some(w=>w.bleed);if(!bleeding&&G.hun<0.45&&G.thi<0.7&&!(G.inf&&G.infT<0))G.hp=Math.min(1,G.hp+0.00012*mins*(G.sleeping?3:1));
 if(G.inf){G.infT-=mins;if(G.infT<0)G.hp-=0.0012*mins}
 // panic: spikes when new zombies come into view nearby, desensitizes with kills, decays slowly
 if(dt>0){const near=Z.filter(z=>!z.dead&&z.state!=='down'&&Math.hypot(z.x-P.x,z.z-P.z)<9&&los(P.x,P.z,z.x,z.z,true));let add=0;const now=G.min;for(const z of near){if(!z.seenAt||now-z.seenAt>20)add+=0.06;z.seenAt=now}
  G.pan=clamp(G.pan+add*desens()+(near.length?0.0025*Math.min(4,near.length)*dt*desens():-0.006*dt),0,1)}
 // food rot
 if(Math.floor(G.min/120)!==G._rk){G._rk=Math.floor(G.min/120);for(const it of G.inv){const d=IT[it.id];if(d.rot){it.age=(it.age||0)+120;if(it.age>d.rot*1440)it.rotten=true}}}
 if(G.hp<=0&&!G.dead)die(G.inf&&G.infT<0?'La infección te convirtió':G.wounds.some(w=>w.bleed)?'Te desangraste':G.hun>0.9?'Moriste de hambre':G.thi>0.9?'Moriste de sed':'Moriste')}
// ---------- player update ----------
function updPlayer(dt){if(G.dead){P.mix.update(dt);return}
 let ix=0,iz=0;if(K.KeyW||K.ArrowUp)iz-=1;if(K.KeyS||K.ArrowDown)iz+=1;if(K.KeyA||K.ArrowLeft)ix-=1;if(K.KeyD||K.ArrowRight)ix+=1;
 let jm=0;if(JOY.on){ix=JOY.x;iz=JOY.y;jm=Math.hypot(ix,iz)}else{jm=Math.hypot(ix,iz);if(jm>1){ix/=jm;iz/=jm;jm=1}}
 if(DEMO&&window.__demoMove){ix=__demoMove[0];iz=__demoMove[1];jm=Math.hypot(ix,iz)}
 let wx=(ix+iz)*Math.SQRT1_2,wz=(iz-ix)*Math.SQRT1_2;let m=Math.hypot(wx,wz);
 if(m>0.15){P.goto=null;if(G.act)cancelTimed()}
 else if(P.goto&&!G.act){const v=updGoto(dt);if(v){wx=v[0];wz=v[1];m=1;jm=0.8}}
 if(G.act){updTimed(dt);m=0}
 const over=invWeight(G.inv)>cap();P.running=(P.runT||K.ShiftLeft||(JOY.on&&jm>0.95))&&G.end>0.02&&!P.sneak&&!over;P.sprint=P.running&&(P.runT||K.ShiftLeft)&&G.end>0.1;
 let sp=P.sneak?1.0:P.sprint?4.6:P.running?3.1:1.9;const el=endLvl();if(el>=3)sp*=el===4?0.7:0.85;if(G.fat>0.8)sp*=0.85;if(over)sp*=0.7;if(G.wounds.some(w=>w.k!=='scratch'&&!w.band))sp*=0.9;
 if(P.state==='attack'){P.atkT-=dt;if(!P.hitDone&&P.curName==='melee_swing'&&P.cur.time>0.48){P.hitDone=true;meleeHit()}if(P.atkT<=0)P.state='idle';sp*=0.25}
 if(P.state==='hit'){P.hitT-=dt;if(P.hitT<=0)P.state='idle';sp*=0.4}
 P.moving=m>0.15&&!G.sleeping;P.curSp=sp*Math.min(1,m);
 if(P.moving){wx/=m;wz/=m;const k=Math.min(1,m);P.x+=wx*sp*k*dt;P.z+=wz*sp*k*dt;if(P.state!=='attack'){const t=Math.atan2(wx,wz);let d=t-P.ry;d=Math.atan2(Math.sin(d),Math.cos(d));P.ry+=d*Math.min(1,dt*12)}
  P.stepT=(P.stepT||0)-dt;if(P.stepT<=0){P.stepT=P.sprint?0.28:P.running?0.34:P.sneak?0.6:0.5;stepSfx();noise(P.x,P.z,(P.sprint?10:P.running?6:P.sneak?0.8:2.5)*(1-0.06*(G.sk?G.sk.sneak:0)))}}
 collide(P,0.3,'p');
 if(P.state==='idle'||P.state==='move'){P.state=P.moving?'move':'idle';if(P.moving){const an=P.sneak?'crouch_walk_loop':P.running?'run_loop':'walk_loop';playP(an,0.25,natTS(an,P.curSp,P.sneak?1:P.sprint?1.25:P.running?0.9:1.0))}else playP(P.sneak?'crouch_idle_loop':'idle_loop',0.35)}
 P.obj.position.set(P.x,0,P.z);P.obj.rotation.y=P.ry;P.mix.update(dt)}
// ---------- camera & cutaway ----------
const camPos=new T.Vector3();
let camInit=false;function updCamera(dt){if(!camInit){camPos.set(P.x,0,P.z);camInit=true}camPos.x+=(P.x-camPos.x)*Math.min(1,dt*6);camPos.z+=(P.z-camPos.z)*Math.min(1,dt*6);cam.position.copy(camPos).add(camOff);cam.lookAt(camPos)}
function updCutaway(dt){const pu=P.x-P.z,pd=P.x+P.z;const inH=houseAt(P.x,P.z);
 for(const h of HOUSES){let cut=h===inH;if(!cut){const us=[h.x0-h.z0,h.x1-h.z0,h.x0-h.z1,h.x1-h.z1];const umin=Math.min(...us),umax=Math.max(...us);if(pu>umin-0.8&&pu<umax+0.8&&pd<h.x1+h.z1+0.5&&pd>h.x0+h.z0-7)cut=true}
  const tk=cut?1:0;if(Math.abs(h.cutK-tk)<0.001&&h._applied)continue;h.cutK+=(tk-h.cutK)*Math.min(1,dt*7);if(Math.abs(h.cutK-tk)<0.01)h.cutK=tk;h._applied=true;const k=h.cutK;
  h.roof.material.opacity=1-k;h.roof.visible=k<0.98;h.roof.castShadow=k<0.5;if(h.sign)h.sign.visible=k<0.5;
  for(const w of h.walls){if(!w.front)continue;const m=w.m;if(m.userData.y0>0){m.visible=k<0.5}else{const full=m.userData.h,low=Math.min(full,0.5);const hh=lerp(full,low,k);m.scale.y=hh/full;m.position.y=hh/2}}
  for(const W of h.wins)if(W.front)W.g.visible=k<0.5;
  for(const D of h.doors)if(D.front&&!D.broken){D.g.scale.y=lerp(1,0.22,k)}}}
// doors anim
function updDoors(dt){for(const D of DOORS){const t=D.open?-Math.PI/2*0.95:0;D.ang+=(t-D.ang)*Math.min(1,dt*8);if(D.g.children[0])D.g.children[0].rotation.y=D.ang;
  if(D.g.userData.shake>0){D.g.userData.shake-=dt;D.g.position.x=D.x+Math.sin(D.g.userData.shake*80)*0.03}}
 for(const W of WINS)if(W.g.userData.shake>0){W.g.userData.shake-=dt;W.g.position.x=W.x+Math.sin(W.g.userData.shake*80)*0.02}}
// ---------- HUD ----------
const MOODN={hun:['Con apetito','Hambriento','Muy hambriento','Famélico'],thi:['Con sed','Sediento','Muy sediento','Deshidratado'],fat:['Somnoliento','Cansado','Muy cansado','Agotado de sueño'],pan:['Nervioso','Asustado','Muy asustado','Pánico'],end:['Esfuerzo moderado','Esfuerzo alto','Esfuerzo excesivo','Agotamiento']};
const MOODI={hun:'🍽️',thi:'💧',fat:'😴',pan:'😱',end:'🫁'};const LVC=['','#9a9a3a','#c08a20','#c05020','#b01818'];
let hudT=0;function updHUD(dt){hudT-=dt;if(hudT>0)return;hudT=0.25;const h=hour();const hh=Math.floor(h),mm=Math.floor((h-hh)*60);$('clock').textContent=`Día ${G.day} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
 $('hpb').style.width=(G.hp*100)+'%';$('hpb').style.background=G.hp>0.6?'#6c6':G.hp>0.3?'#dc5':'#d44';$('enb').style.width=(G.end*100)+'%';
 let s='';const md=(ic,l,n)=>`<div class="md" data-n="${n}" style="background:${LVC[l]}">${ic}<i>${'▮'.repeat(l)}</i></div>`;
 for(const k of ['hun','thi','fat','pan']){const l=lvl(k,G[k]);if(l)s+=md(MOODI[k],l,MOODN[k][l-1])}const el=endLvl();if(el)s+=md(MOODI.end,el,MOODN.end[el-1]);
 const hl=G.hp<0.25?4:G.hp<0.5?3:G.hp<0.75?2:G.hp<0.92?1:0;if(hl)s+=md('🤕',hl,['Dolorido','Herido','Muy herido','Crítico'][hl-1]);
 if(G.wounds.some(w=>w.bleed))s+=md('🩸',3,'Sangrando: véndate');if(G.inf&&G.infT<18*60)s+=md('🤢',G.infT<0?4:G.infT<8*60?3:2,G.infT<0?'Febril':'Mareado');if(invWeight(G.inv)>cap())s+=md('🏋️',2,'Sobrecargado');
 $('moods').innerHTML=s;const a=nearestAction();curAct=a;$('bAct').textContent=a?a.l:'—';$('bAct').classList.toggle('dim',!a);
 const w=equipped();$('weap').textContent=w?(IT[w.id].ic+' '+itName(w)):'✊ Sin arma';$('bFlash').style.display=G.inv.some(i=>i.id==='flash')?'':'none'}
// ---------- save/load ----------
function saveGame(){if(!G||G.dead)return;const d={G:Object.assign({},G,{inv:G.inv,wpI:G.inv.indexOf(G.wp)}),P:{x:P.x,z:P.z,ry:P.ry},Z:Z.filter(z=>!z.dead).map(z=>[+z.x.toFixed(2),+z.z.toFixed(2),+z.hp.toFixed(2),z.v]),
 C:CONTS.map(c=>c.items),D:DOORS.map(d=>[d.open?1:0,d.broken?1:0,d.hp]),W:WINS.map(w=>[w.broken?1:0,w.planks,w.hp])};delete d.G.wp;SS('save',d)}
function loadGame(d){G=d.G;initV15(G);G.wp=G.wpI>=0?G.inv[G.wpI]:null;G.sleeping=false;G.dead=false;P.x=d.P.x;P.z=d.P.z;P.ry=d.P.ry;
 d.C.forEach((it,i)=>{if(CONTS[i])CONTS[i].items=it});d.D.forEach((v,i)=>{const D=DOORS[i];if(!D)return;D.open=!!v[0];D.broken=!!v[1];D.hp=v[2];if(D.broken)D.g.visible=false;D.ang=D.open?-Math.PI/2*0.95:0});
 d.W.forEach((v,i)=>{const W=WINS[i];if(!W)return;W.broken=!!v[0];W.planks=v[1];W.hp=v[2];if(W.broken){W.glass.visible=false;W.mull.visible=false}for(let k=0;k<W.planks;k++)W.boards[k].visible=true});
 for(const z of d.Z)spawnZombie(z[0],z[1],{hp:z[2],v:z[3]})}
addEventListener('visibilitychange',()=>{if(document.hidden)saveGame()});
// ---------- spawning ----------
let spawnT=10;
function initialZombies(){for(let i=0;i<30;i++){let x,z,k=0;do{x=rnd(MAPX0+2,MAPX1-2);z=rnd(MAPZ0+2,MAPZ1-2);k++}while((Math.hypot(x-P.x,z-P.z)<16||blockedHard(x,z))&&k<50);spawnZombie(x,z)}
 // some inside houses
 for(const h of HOUSES)if(Math.random()<0.45&&Math.hypot(h.cx-P.x,h.cz-P.z)>12)spawnZombie(h.cx+rnd(-1,1),h.cz+rnd(-1,1))}
function blockedHard(x,z){if(houseAt(x,z))return true;for(const b of BOXES)if(x>b.x0-0.4&&x<b.x1+0.4&&z>b.z0-0.4&&z<b.z1+0.4)return true;return false}
function updSpawn(dt){spawnT-=dt;if(spawnT>0)return;spawnT=20;const alive=Z.filter(z=>!z.dead).length;const want=26+Math.min(14,G.day*2);if(alive>=want)return;
 for(let k=0;k<20;k++){const edge=Math.random()*4|0;const x=edge<2?(edge?MAPX0+1:MAPX1-1):rnd(MAPX0,MAPX1),z=edge>=2?(edge===2?MAPZ0+1:MAPZ1-1):rnd(MAPZ0,MAPZ1);if(Math.hypot(x-P.x,z-P.z)>24&&!blockedHard(x,z)){const zz=spawnZombie(x,z);zz.tgt={x:P.x+rnd(-8,8),z:P.z+rnd(-8,8)};zz.mem=30;zz.state='chase';break}}}
// ---------- loop ----------
let last=performance.now(),saveT=30,groanT=3;
function loop(now){requestAnimationFrame(loop);if(FRAME_MS&&now-last<FRAME_MS-3)return;let dt=Math.min(0.05,(now-last)/1000);last=now;if(!G)return;tick(dt);R.render(S,cam)}
window.__step=(n,dt=1/30)=>{for(let i=0;i<n;i++)tick(dt)};
function tick(dt){
 if(!PAUSED&&!G.sleeping){updPlayer(dt);updZombies(dt);updStats(dt);updSpawn(dt);NOISE.length=0;saveT-=dt;if(saveT<=0){saveT=45;saveGame()}
  groanT-=dt;if(groanT<=0){groanT=rnd(2,6);const n=Z.find(z=>!z.dead&&Math.hypot(z.x-P.x,z.z-P.z)<12);if(n)sfx('groan')}}
 else if(G.sleeping){updStats(0,0)}
 updDoors(dt);updFx(dt);updVision(dt);updShow(dt);updMarkers(dt,performance.now());updCamera(dt);updCutaway(dt);updLight();updV17(dt);updHUD(dt);if(redT>0){redT=Math.max(0,redT-dt);$('red').style.opacity=redT}
 // visibility culling of far zombies
 for(const z of Z){const d=Math.abs(z.x-P.x)+Math.abs(z.z-P.z);z.g.visible=d<34/OPT.zoom&&(z.dead||z.seen!==false)}}
async function main(){resize();$('loadT').textContent='Cargando el pueblo...';await buildWorld();buildGrid();$('loadT').textContent='Cargando sobrevivientes...';await loadChars();initPlayer();
 const sv=DEMO?null:LS('save',null);if(sv){try{newGame();loadGame(sv);msg('Partida cargada')}catch(e){console.error(e);newGame();initialZombies()}}else{newGame();initialZombies()}
 updBat();updMenu();$('load').style.display='none';
 if(!sv&&!DEMO){$('intro').classList.add('on');$('introGo').onclick=()=>{$('intro').classList.remove('on');audio();msg('Busca comida, agua y un lugar seguro')}}
 if(DEMO){const t=parseFloat(QS.get('t')||'9');G.min=t*60;if(QS.has('inside')){P.x=-31;P.z=1}if(QS.has('fight')){spawnZombie(P.x+1.2,P.z-1.0,{v:1});spawnZombie(P.x+2.5,P.z+0.5,{v:2});spawnZombie(P.x-2,P.z-2,{v:3});Z.slice(-3).forEach(z=>{z.state='chase';z.tgt={x:P.x,z:P.z};z.mem=20})}if(QS.has('flash')){G.inv.push(mkItem('flash'));G.flashOn=true}}
 window.__ready=true;requestAnimationFrame(loop)}


// ================= v1.5 =================
Object.assign(IT,{
 axe:{n:'Hacha',w:3,t:'weap',dmg:1.25,rng:1.5,spd:1.15,dur:50,ic:'🪓',push:0.8,kd:0.4,cls:'axe'},
 crowbar:{n:'Palanca',w:2,t:'weap',dmg:0.8,rng:1.4,spd:0.95,dur:80,ic:'🔧',push:0.9,kd:0.35},
 golf:{n:'Palo de golf',w:1.2,t:'weap',dmg:0.65,rng:1.6,spd:0.85,dur:20,ic:'🏌️',push:1.0,kd:0.4},
 shotgun:{n:'Escopeta',w:3.5,t:'gun',dmg:2.6,rng:7,spd:1.0,ic:'🔫',ammoT:'shells',mag:2,cone:0.4,noise:60},
 shells:{n:'Cartuchos (x6)',w:0.2,t:'ammo',ic:'🔴'},
 bottle:{n:'Botella vacía',w:0.1,t:'tool',ic:'🍶'},
 meat:{n:'Carne cruda',w:0.4,t:'food',hun:0.2,ic:'🥩',rot:1.5,raw:1,cook:'steak'},
 steak:{n:'Bistec cocinado',w:0.35,t:'food',hun:0.45,ic:'🍖',rot:3},
 eggs:{n:'Huevos',w:0.3,t:'food',hun:0.1,ic:'🥚',rot:3,raw:1,cook:'friedeggs'},
 friedeggs:{n:'Huevos fritos',w:0.3,t:'food',hun:0.3,ic:'🍳',rot:2},
 pasta_dry:{n:'Pasta seca',w:0.4,t:'food',hun:0.05,ic:'🍝',raw:1,cook:'pasta',needW:1},
 pasta:{n:'Pasta cocida',w:0.5,t:'food',hun:0.5,thi:-0.05,ic:'🍝',rot:2},
 gas:{n:'Bidón de gasolina',w:4,t:'tool',ic:'⛽'},
});
IT.knife.cls='blade';
const add=(k,arr)=>{LOOT[k]=(LOOT[k]||[]).concat(arr)};
add('drawer',[['crowbar',0.07]]);add('shelf',[['golf',0.12],['axe',0.04]]);add('night',[['shotgun',0.025],['shells',0.05]]);
add('fridge',[['meat',0.35],['eggs',0.35]]);add('kitchen',[['pasta_dry',0.3]]);add('counter',[['shells',0.1]]);
LOOT.trunk=[['crowbar',0.2],['golf',0.08],['water',0.25],['rag',0.3],['ammo',0.08],['shells',0.06],['axe',0.04],['gas',0.15],['bag',0.08]];
LOOT.police=[['shotgun',0.5],['shells',0.8],['ammo',0.6],['pistol',0.25],['bandage',0.5]];
LOOT.gasstore=[['chips',0.7],['soda',0.6],['water',0.6],['choco',0.6],['chips',0.4],['soda',0.3]];
LOOT.gascounter=[['flash',0.5],['ammo',0.15],['pills',0.4],['bandage',0.3]];
LOOT.gasback=[['axe',0.45],['crowbar',0.45],['hammer',0.4],['nails',0.6],['plank',0.6],['plank',0.5],['gas',0.5]];
Object.assign(CNAME,{trunk:'Maletero',police:'Maletero de patrulla',gasstore:'Estante',gascounter:'Mostrador',gasback:'Estante de herramientas'});
const _mk=mkItem;mkItem=function(id){const it=_mk(id);if(id==='shells')it.n=6;if(id==='shotgun')it.ammo=Math.random()<0.5?2:0;return it};
const _nm=itName;itName=function(it){let s=_nm(it);if(it.id==='shells')s=IT.shells.n.replace(/\(x\d+\)/,'(x'+it.n+')');if(it.id==='shotgun')s=IT.shotgun.n+` (${it.ammo}/2)`;return s};
// gas station template
TPL.G={w:9,d:6,mat:'sid',store:1,
 walls:[[-4.5,-3,4.5,-3,[]],[-4.5,-3,-4.5,3,[[2.4,3.6,'win']]],[4.5,-3,4.5,3,[]],[-4.5,3,4.5,3,[[0.6,3.4,'win'],[4.0,5.4,'door'],[6.2,8.2,'win']]],[1.8,-3,1.8,3,[[3.6,4.6,'gap']],1]],
 furn:[['Shelf_Large',-2.2,-1.6,0,'c:gasstore'],['Shelf_Large',-2.2,0.6,0,'c:gasstore'],['Kitchen_Fridge',-3.9,-2.5,0,'c:fridge'],['Kitchen_Cabinet1',0.8,1.8,Math.PI/2,'c:gascounter'],['Kitchen_Cabinet1',0.8,1.24,Math.PI/2,'c:gascounter'],
  ['Shelf_Large',3.3,-2.6,0,'c:gasback'],['Drawer_1',4.0,0.4,-Math.PI/2,'c:gasback'],['Trashcan_Large',-4,2.4,0,'c:trash']],
 lamps:[[-1.5,0],[3,0]]};
async function extraWorld(PRM){const h=HOUSES.find(h=>h.tk==='G');if(!h)return;
 const conc=new T.MeshStandardMaterial({color:0x8c8a84,roughness:0.95});plane(16,10,conc,h.cx,0.012,h.z1+4.5);
 const pillM=new T.MeshStandardMaterial({color:0xd8d8d0,roughness:0.6}),redM=new T.MeshStandardMaterial({color:0xb02a1e,roughness:0.6}),roofM=new T.MeshStandardMaterial({color:0xe8e6e0,roughness:0.7});
 for(const [x,z] of [[h.cx-3.6,h.z1+0.6],[h.cx+3.6,h.z1+0.6],[h.cx-3.6,h.z1+4.6],[h.cx+3.6,h.z1+4.6]]){const p=new T.Mesh(new T.BoxGeometry(0.3,4.6,0.3),pillM);p.position.set(x,2.3,z);p.castShadow=true;S.add(p);BOXES.push({x0:x-0.15,z0:z-0.15,x1:x+0.15,z1:z+0.15})}
 const can=new T.Mesh(new T.BoxGeometry(8.2,0.3,5.4),roofM);can.position.set(h.cx,4.8,h.z1+2.6);can.castShadow=true;S.add(can);const band=new T.Mesh(new T.BoxGeometry(8.26,0.22,5.46),redM);band.position.set(h.cx,4.6,h.z1+2.6);S.add(band);h.canopy=[can,band];
 for(const x of [h.cx-2,h.cx+2]){const g=new T.Group();const b=new T.Mesh(new T.BoxGeometry(0.6,1.3,0.45),redM);b.position.y=0.65;const t=new T.Mesh(new T.BoxGeometry(0.62,0.3,0.47),pillM);t.position.y=1.45;const base=new T.Mesh(new T.BoxGeometry(1.6,0.15,0.9),conc);base.position.y=0.07;g.add(base,b,t);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});g.position.set(x,0,h.z1+2.6);S.add(g);BOXES.push({x0:x-0.35,z0:h.z1+2.3,x1:x+0.35,z1:h.z1+2.9});PUMPS.push({x,z:h.z1+2.6})}
 const sg=canvasTex(512,96,(g,w,hh)=>{g.fillStyle='#b02a1e';g.fillRect(0,0,w,hh);g.fillStyle='#fff';g.font='bold 58px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('GASOLINERA',w/2,hh/2)});
 const s2=new T.Mesh(new T.BoxGeometry(5,0.9,0.1),new T.MeshStandardMaterial({map:sg,roughness:0.7}));s2.position.set(h.cx,2.9,h.z1+0.12);S.add(s2);h.sign=s2;
 LIGHTS.push({x:h.cx,y:4.2,z:h.z1+2.6,street:true,on:true,house:h})}
const PUMPS=[];
// ---------- skills ----------
const SKN={fit:'Forma física',str:'Fuerza',blunt:'Contundente',blade:'Cuchillas',axe:'Hacha',gun:'Armas de fuego',sneak:'Sigilo',carp:'Carpintería',cook:'Cocina',aid:'Primeros auxilios'};
function initV15(g){g.sk=g.sk||{};g.xp=g.xp||{};for(const k in SKN){g.sk[k]=g.sk[k]||0;g.xp[k]=g.xp[k]||0}if(g.sk.fit===0&&!g._sk0){g.sk.fit=3;g.sk.str=3;g._sk0=1}if(!g.powerCut){g.powerCut=5+Math.floor(Math.random()*5);g.waterCut=6+Math.floor(Math.random()*6)}}
function xpNeed(l){return 60*(l+1)*(l+1)}
function addXP(k,v){if(!G||!G.sk)return;if(G.sk[k]>=10)return;G.xp[k]+=v;const need=xpNeed(G.sk[k]);if(G.xp[k]>=need){G.xp[k]-=need;G.sk[k]++;msg('⬆ '+SKN[k]+' nivel '+G.sk[k]);sfx('reload')}}
function wClass(w){if(!w)return'blunt';const d=IT[w.id];return d.cls||'blunt'}
function skillsHTML(){let s='<div class="skills">';for(const k in SKN){const l=G.sk[k],p=Math.min(100,G.xp[k]/xpNeed(l)*100);s+=`<div class="sk"><span>${SKN[k]}</span><b>${'■'.repeat(l)}${'□'.repeat(10-l)}</b><i style="width:${p}%"></i></div>`}return s+'</div>'}
// ---------- water / cooking targets ----------
function allTargets(){const L=baseTargets();
 for(const C of CONTS){if((C.type==='sink'||C.type==='med')){L.push({k:'drink',C,x:C.x+0.01,z:C.z,y:1.0,r:1.6,l:'Beber del grifo'});if(G.inv.some(i=>i.id==='bottle'))L.push({k:'fill',C,x:C.x-0.01,z:C.z,y:1.0,r:1.6,l:'Llenar botella'})}
  if(C.type==='oven'&&G.inv.some(i=>IT[i.id].cook))L.push({k:'cook',C,x:C.x,z:C.z+0.01,y:1.0,r:1.6,l:'Cocinar'})}
 for(const p of PUMPS)if(G.inv.some(i=>i.id==='gas'))L.push({k:'pump',p,x:p.x,z:p.z,y:1.2,r:1.6,l:'Bomba de gasolina'});
 return L}
function nearestAction(){if(!G||G.dead)return null;const fx=Math.sin(P.ry),fz=Math.cos(P.ry);let best=null,bs=1e9;
 for(const o of allTargets()){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d>o.r)continue;const dot=((o.x-P.x)*fx+(o.z-P.z)*fz)/(d||1);let sc=d-dot*0.5;if(o.k==='cont')sc+=0.05;if(sc<bs&&(d<0.9||los(P.x,P.z,o.x,o.z,true))){bs=sc;best=o}}return best}
function extraAction(a){
 if(a.k==='drink'){if(!waterOn()){msg('No sale agua: cortaron el suministro');return true}timed('Bebiendo',2,()=>{G.thi=0;msg('Bebiste agua del grifo')});return true}
 if(a.k==='fill'){if(!waterOn()){msg('No sale agua: cortaron el suministro');return true}timed('Llenando',2.5,()=>{const b=G.inv.find(i=>i.id==='bottle');if(b){rm(b);G.inv.push(mkItem('water'));msg('Botella llena');refreshInv()}});return true}
 if(a.k==='cook'){if(!powerOn()){msg('La estufa no funciona: no hay luz');return true}timed('Cocinando',6*(1-0.05*G.sk.cook),()=>{let n=0;for(const it of G.inv.slice()){const d=IT[it.id];if(!d.cook)continue;if(d.needW){const w=G.inv.find(i=>i.id==='water');if(!w)continue;rm(w);G.inv.push(mkItem('bottle'))}rm(it);G.inv.push(mkItem(d.cook));n++}if(n){msg('Cocinaste '+n+' cosa'+(n>1?'s':''));addXP('cook',10*n)}else msg('Necesitas agua para la pasta');refreshInv()},'crouch_idle_loop',()=>{noise(P.x,P.z,3)});return true}
 if(a.k==='pump'){if(!powerOn()){msg('La bomba no funciona sin luz');return true}msg('Bidón lleno de gasolina (para cuando se puedan manejar carros)');return true}
 return false}
// ---------- weapon models in hand ----------
const WMODEL={};function wMat(c,m=0,r=0.6){return new T.MeshStandardMaterial({color:c,metalness:m,roughness:r})}
function buildWeapon(id){const g=new T.Group();const wood=wMat(0x7a5232),metal=wMat(0x9aa0a6,0.7,0.35),dark=wMat(0x2a2a2c,0.5,0.5),red=wMat(0xa02020);
 const box=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;g.add(o)};const cyl=(r,l,m,z)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,l,6),m);o.rotation.x=Math.PI/2;o.position.z=z;o.castShadow=true;g.add(o)};
 if(id==='knife'){box(0.025,0.03,0.11,dark,0,0,-0.0);box(0.006,0.035,0.17,metal,0,0.005,-0.14)}
 else if(id==='hammer'){cyl(0.015,0.34,wood,-0.12);box(0.13,0.04,0.045,metal,0.02,0,-0.3)}
 else if(id==='pan'){cyl(0.015,0.26,dark,-0.08);const p=new T.Mesh(new T.CylinderGeometry(0.14,0.12,0.04,12),dark);p.position.z=-0.34;p.castShadow=true;g.add(p)}
 else if(id==='axe'){cyl(0.018,0.72,wood,-0.28);box(0.17,0.02,0.11,metal,0.07,0,-0.6)}
 else if(id==='crowbar'){cyl(0.011,0.74,red,-0.3);box(0.012,0.012,0.08,red,0,0.03,-0.68)}
 else if(id==='golf'){cyl(0.012,0.12,dark,0);cyl(0.007,0.8,metal,-0.42);box(0.09,0.03,0.045,metal,0.03,0,-0.84)}
 else if(id==='pistol'){box(0.03,0.1,0.04,dark,0,-0.05,0);box(0.03,0.045,0.19,dark,0,0.01,-0.07)}
 else if(id==='shotgun'){box(0.04,0.06,0.25,wood,0,0,0.08);box(0.035,0.04,0.75,dark,0,0.01,-0.4);box(0.04,0.035,0.25,wood,0,-0.02,-0.25)}
 else return null;return g}
function updBat(){const w=equipped();if(P.batObj)P.batObj.visible=!!(w&&w.id==='bat');for(const k in WMODEL)WMODEL[k].visible=false;if(w&&w.id!=='bat'&&P.hand){if(!(w.id in WMODEL)){const m=buildWeapon(w.id);if(m){P.hand.add(m);WMODEL[w.id]=m}else WMODEL[w.id]=new T.Group()}WMODEL[w.id].visible=true}}
// ---------- vision: what you can't see goes dark ----------
let visT=0,visMesh=null;const visMat=new T.MeshBasicMaterial({color:0x05070a,transparent:true,opacity:0.55,depthWrite:false});
function visPoly(px,pz){const N=150,R=26;const pts=[];const segs=SEGS.filter(s=>{if(s.kind==='win'&&s.ref.planks<3)return false;if(s.kind==='door'&&(s.ref.open||s.ref.broken))return false;return Math.min(s.ax,s.bx)<px+R&&Math.max(s.ax,s.bx)>px-R&&Math.min(s.az,s.bz)<pz+R&&Math.max(s.az,s.bz)>pz-R});
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const dx=Math.cos(a),dz=Math.sin(a);let tmin=R;for(const s of segs){const ex=s.bx-s.ax,ez=s.bz-s.az;const den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const ox=s.ax-px,oz=s.az-pz;const t=(ox*ez-oz*ex)/den,u=(ox*dz-oz*dx)/den;if(t>0.05&&u>=-0.02&&u<=1.02&&t<tmin)tmin=t}pts.push(new T.Vector2(px+dx*(tmin+0.35),-(pz+dz*(tmin+0.35))))}return pts}
function updVision(dt){if(!G)return;visT-=dt;if(visT<=0&&OPT.vision!==false){visT=0.12;const sh=new T.Shape();const E=60;sh.moveTo(P.x-E,-(P.z-E));sh.lineTo(P.x+E,-(P.z-E));sh.lineTo(P.x+E,-(P.z+E));sh.lineTo(P.x-E,-(P.z+E));sh.closePath();
  const pts=visPoly(P.x,P.z);const hole=new T.Path(pts.reverse());sh.holes.push(hole);const geo=new T.ShapeGeometry(sh);if(!visMesh){visMesh=new T.Mesh(geo,visMat);visMesh.rotation.x=-Math.PI/2;visMesh.position.y=0.16;visMesh.renderOrder=5;S.add(visMesh)}else{visMesh.geometry.dispose();visMesh.geometry=geo}
  const k=dayLight();visMat.opacity=0.42+(1-k)*0.25;
  for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-P.x,z.z-P.z);z.seen=d<1.6||(d<30&&los(P.x,P.z,z.x,z.z,true))}}
 if(OPT.vision!==false)for(const z of Z){if(!z.dead&&z.g.visible&&!z.seen)z.g.visible=false}}
// skills tab in inventory
const _ri=refreshInv;refreshInv=function(){_ri();if(!G||!$('inv').classList.contains('on'))return;if(!lootOpen){const C=$('lootC');C.style.display='';$('lootN').textContent='Habilidades';$('takeAll').style.display='none';$('lootL').innerHTML=skillsHTML()}else $('takeAll').style.display=''};

// ================= v1.6 =================
// --- bigger, roomier houses ---
const PLANFIX={'A,-34,1':[-36,1],'A,-30,22':[-32,22],'B,-16,22.5':[-18,22.5],'B,10,22.5':[11,22.5]};
TPL.A={w:10,d:7,mat:'sid',
 walls:[[-5,-3.5,5,-3.5,[[1.5,2.7,'win'],[5.4,6.3,'door'],[7.8,9.0,'win']]],[-5,-3.5,-5,3.5,[[2.9,4.1,'win']]],[5,-3.5,5,3.5,[[2.9,4.1,'win']]],
  [-5,3.5,5,3.5,[[1.6,2.8,'win'],[6.4,7.4,'door'],[8.2,9.2,'win']]],[0,-3.5,0,3.5,[[4.6,5.6,'gap']],1]],
 furn:[['Bed_Single',-3.8,-2.3,0,'bed'],['NightStand_1',-2.4,-3.05,0,'c:night'],['Drawer_1',-4.6,1.0,Math.PI/2,'c:drawer'],['Carpet_1',-2.5,0.6,Math.PI/2],['Houseplant_3',-4.6,3.05,0],
  ['Kitchen_Fridge',4.45,-3.0,0,'c:fridge'],['Kitchen_Oven',3.75,-3.1,0,'c:oven'],['Kitchen_Sink',3.2,-3.1,0,'c:sink'],['Kitchen_2Drawers',2.65,-3.1,0,'c:kitchen'],['Kitchen_Cabinet1',2.1,-3.1,0,'c:kitchen'],
  ['Table_RoundLarge',2.9,0.2,0,'c:table'],['Chair_1',2.3,0.85,Math.PI],['Chair_1',3.5,-0.45,0],['Trashcan_Large',4.55,3.05,0,'c:trash']],
 lamps:[[-2.5,-0.5],[2.5,-0.5]]};
TPL.B={w:9.5,d:8,mat:'sid',
 walls:[[-4.75,-4,4.75,-4,[[0.6,1.8,'win'],[3.4,4.4,'door'],[7.2,8.0,'win',1.4,2.2]]],[-4.75,-4,-4.75,4,[[3.0,4.2,'win']]],[4.75,-4,4.75,4,[[5.4,6.6,'win']]],
  [-4.75,4,4.75,4,[[2.2,3.2,'door'],[6.6,7.8,'win']]],[0.75,-4,0.75,4,[[5.4,6.4,'gap']],1],[0.75,-0.2,4.75,-0.2,[[0.3,1.2,'gap']],1]],
 furn:[['Couch_Medium1',-2.6,-3.4,0],['Bookshelf',0.45,-1.9,-Math.PI/2,'c:shelf'],['Kitchen_Fridge',-4.3,2.5,Math.PI/2,'c:fridge'],['Kitchen_Oven',-4.35,1.8,Math.PI/2,'c:oven'],['Kitchen_Cabinet1',-4.35,1.24,Math.PI/2,'c:kitchen'],['Kitchen_2Drawers',-4.35,0.68,Math.PI/2,'c:kitchen'],
  ['Table_RoundLarge',-1.9,1.2,0,'c:table'],['Chair_2',-1.9,2.1,Math.PI],['Houseplant_1',0.35,3.55,0],['Bathroom_Toilet',1.25,-2.7,Math.PI/2],['Bathroom_Sink',2.85,-3.65,0,'c:med'],['Bathroom_Bathtub',4.15,-2.1,0],
  ['Bed_King',3.3,2.2,Math.PI/2,'bed'],['NightStand_1',4.4,0.55,0,'c:night']],
 lamps:[[-1.8,0],[2.8,2.0]]};
CNAME.table='Mesa';TPL.G.furn=TPL.G.furn.map(f=>f[0]==='Kitchen_Cabinet1'?(f[2]>1.5?['Kitchen_Cabinet1',-3.95,0.26,Math.PI/2,'c:gascounter']:['Kitchen_Cabinet1',-3.95,-0.3,Math.PI/2,'c:gascounter']):f);LOOT.table=[['chips',0.3],['soda',0.3],['pills',0.15],['flash',0.12],['knife',0.15],['water',0.2],['choco',0.25],['apple',0.25],['bread',0.15]];
// --- zombie speeds like PZ (sandbox option) ---
const ZSP={lentos:[0.6,0.9,0.05],normal:[0.95,1.35,0.12],rapidos:[1.7,2.2,0.25],corredores:[3.0,3.6,1]};
function zSpeed(fast){const s=ZSP[OPT.zsp||'normal']||ZSP.normal;if(Math.random()<s[2]&&(OPT.zsp||'normal')!=='corredores')return rnd(1.9,2.3)*(OPT.zsp==='rapidos'?1.35:1);return rnd(s[0],s[1])}
// --- feet move at the real speed ---
const NAT={};
function natSpeed(root,clip){if(!clip)return null;const sp=root.position.clone(),sr=root.rotation.y;root.position.set(0,0,0);root.rotation.y=0;const mx=new T.AnimationMixer(root);const a=mx.clipAction(clip);a.play();const bones=[];root.traverse(o=>{if(o.isBone&&/(Left|Right)(Foot|ToeBase)$/i.test(o.name))bones.push(o)});const v=new T.Vector3();let best=0;
 for(const b of bones){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<30;i++){mx.setTime(clip.duration*i/30);root.updateMatrixWorld(true);b.getWorldPosition(v);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z)}best=Math.max(best,Math.max(x1-x0,z1-z0))}
 a.stop();mx.uncacheRoot(root);root.position.copy(sp);root.rotation.y=sr;root.updateMatrixWorld(true);const n=best>0.05?2*best/clip.duration:null;return n&&n<8?n:null}
function natTS(name,sp,fb){if(!(name in NAT)){const a=P.act[name];NAT[name]=a?natSpeed(P.obj,a.getClip()):null}const n=NAT[name];return n?clamp(sp/n,0.4,2.2):fb}
function zTS(z,sp){const nm=z.spd>2.4&&z.act.Reach&&z.state==='chase'?'Reach':'Shamble';const key='z'+z.v+nm;if(!(key in NAT)){const a=z.act[nm];NAT[key]=a?natSpeed(z.g,a.getClip()):null;if(NAT[key]&&nm==='Reach')NAT[key]=Math.max(NAT[key],0.6)}const n=NAT[key];return n?clamp(sp/n,0.4,3.2):sp/0.8*0.9}
// --- items have a real look in the world ---
const _g={};function G_(k,f){return _g[k]||(_g[k]=f())}
function itemParts(id){const P_=[];const box=(w,h,d,c,x=0,y=0,z=0,ry=0)=>P_.push([G_('b'+w+h+d,()=>new T.BoxGeometry(w,h,d)),c,x,y+h/2,z,ry]);const cyl=(r,h,c,x=0,y=0,z=0,s=10)=>P_.push([G_('c'+r+h+s,()=>new T.CylinderGeometry(r,r,h,s)),c,x,y+h/2,z,0]);const sph=(r,c,x=0,y=0,z=0)=>P_.push([G_('s'+r,()=>new T.SphereGeometry(r,8,6)),c,x,y+r,z,0]);
 switch(id){
 case'beans':cyl(0.04,0.1,0xb04a2a);cyl(0.041,0.012,0xc8c8c8,0,0.094);break;
 case'soup':cyl(0.04,0.1,0xd8c040);cyl(0.041,0.012,0xc8c8c8,0,0.094);break;
 case'chips':box(0.16,0.2,0.06,0xe8b020);box(0.165,0.03,0.065,0xc03020,0,0.17);break;
 case'bread':box(0.26,0.11,0.12,0xc8904a);break;
 case'apple':sph(0.045,0xc8201a);break;
 case'cheese':box(0.12,0.06,0.09,0xf0c840);break;
 case'milk':box(0.08,0.2,0.08,0xf4f4f0);box(0.06,0.04,0.06,0x3a70c0,0,0.2);break;
 case'water':cyl(0.035,0.2,0x6ab0e8);cyl(0.016,0.04,0x2050b0,0,0.2);break;
 case'bottle':cyl(0.035,0.2,0xc8e0ea);cyl(0.016,0.04,0x2050b0,0,0.2);break;
 case'soda':cyl(0.033,0.12,0xc81e1e);break;
 case'choco':box(0.16,0.02,0.07,0x5a3018);box(0.08,0.022,0.072,0xd0c8b0,0.04);break;
 case'bandage':cyl(0.035,0.06,0xf0ece0);break;
 case'rag':box(0.18,0.03,0.14,0xb8a888,0,0,0,0.3);break;
 case'pills':cyl(0.025,0.07,0xe07a1a);cyl(0.027,0.02,0xf0f0f0,0,0.07);break;
 case'antib':box(0.09,0.05,0.06,0xf0f0f0);box(0.04,0.052,0.062,0x2a8a3a);break;
 case'ammo':box(0.1,0.06,0.07,0x5a6a3a);break;
 case'shells':box(0.11,0.06,0.08,0xa02018);break;
 case'plank':box(1.0,0.04,0.16,0x9a7048);break;
 case'nails':box(0.09,0.05,0.06,0x8a8a90);break;
 case'flash':P_.push([G_('fl',()=>{const g=new T.CylinderGeometry(0.03,0.025,0.2,10);g.rotateZ(Math.PI/2);return g}),0x2a2a2a,0,0.03,0,0]);break;
 case'bag':box(0.32,0.38,0.18,0x3a5a3a);box(0.26,0.16,0.06,0x2e4a2e,0,0.06,0.11);break;
 case'meat':box(0.18,0.04,0.12,0xb84a4a);break;
 case'steak':box(0.17,0.035,0.11,0x6a3a20);break;
 case'eggs':box(0.2,0.07,0.1,0xd8cdb0);break;
 case'friedeggs':cyl(0.08,0.015,0xf4f0e8);break;
 case'pasta_dry':box(0.07,0.2,0.04,0x2a50a8);break;
 case'pasta':cyl(0.08,0.04,0xe8c870);break;
 case'gas':box(0.28,0.32,0.14,0xb01e18);cyl(0.02,0.06,0x222222,0.08,0.32);break;
 default:return null}return P_}
function weaponGeo(id){let g=null;if(id==='bat'){g=G_('batW',()=>{const c=new T.CylinderGeometry(0.035,0.018,0.85,10);c.rotateX(Math.PI/2);return c});return [[g,0x9a6a3a,0,0.035,0,0]]}
 const m=buildWeapon(id);if(!m)return null;const out=[];m.updateMatrixWorld(true);m.traverse(o=>{if(o.isMesh){const gg=o.geometry.clone();gg.applyMatrix4(o.matrixWorld);out.push([gg,o.material.color.getHex(),0,0.03,0,0,true])}});return out}
const ITMAT=new T.MeshStandardMaterial({vertexColors:true,roughness:0.7,metalness:0.05});
function buildPile(items,spots){const geos=[];const tmp=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(1.6,1.6,1.6),p=new T.Vector3();
 items.forEach((it,i)=>{if(i>=spots.length)return;const sp=spots[i];const parts=itemParts(it.id)||weaponGeo(it.id)||[[G_('def',()=>new T.BoxGeometry(0.12,0.08,0.1)),0x8a7a5a,0,0.04,0,0]];
  for(const pr of parts){const g=pr[0].index?pr[0].toNonIndexed():pr[0].clone();e.set(0,sp.ry+(pr[5]||0),0);q.setFromEuler(e);p.set(sp.x,sp.y,sp.z);const off=new T.Vector3(pr[2],pr[3],pr[4]).multiplyScalar(1.6).applyQuaternion(q);p.add(off);tmp.compose(p,q,s);g.applyMatrix4(tmp);
   const c=new T.Color(pr[1]);const n=g.attributes.position.count;const col=new Float32Array(n*3);for(let k=0;k<n;k++){col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(col,3));for(const a of Object.keys(g.attributes))if(!['position','normal','color'].includes(a))g.deleteAttribute(a);geos.push(g)}});
 if(!geos.length)return null;const mg=T.mergeGeometries(geos,false);if(!mg)return null;const m=new T.Mesh(mg,ITMAT);m.castShadow=true;m.receiveShadow=true;return m}
const SHOWN=new Map();const SURF={table:1,counter:1,kitchen:1,shelf:2,store:2,gasstore:2,gascounter:1,gasback:2,night:1,med:1};
function surfSpots(C,n){if(!C.m)return[];if(!C.bb){C.m.updateMatrixWorld(true);C.bb=new T.Box3().setFromObject(C.m)}const b=C.bb;const W=b.max.x-b.min.x,D=b.max.z-b.min.z,H=b.max.y-b.min.y;const along=W>=D;const out=[];
 const levels=SURF[C.type]===2&&H>1.1?[b.min.y+H*0.08,b.min.y+H*0.42,b.min.y+H*0.74]:[b.max.y+0.005];const per=Math.ceil(n/levels.length);
 levels.forEach((y,li)=>{for(let i=0;i<per;i++){const t=(i+0.5)/per;const L=(along?W:D)*0.8;const a=-L/2+t*L;const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2;const j=((i*7+li*3)%5-2)*0.03;out.push({x:along?cx+a:cx+j,z:along?cz+j:cz+a,y,ry:(i*1.3+li)%3-1.5})}});return out}
function pileSpots(pl,n){const out=[];for(let i=0;i<n;i++){const a=i*2.4,r=i?0.12+0.05*i:0;out.push({x:pl.x+Math.cos(a)*r,z:pl.z+Math.sin(a)*r,y:0.02,ry:a})}return out}
function syncShow(C,spotsFn){const sig=C.items?C.items.map(i=>i.id).join(','):'';const cur=SHOWN.get(C);if(cur&&cur.sig===sig)return;if(cur&&cur.m){S.remove(cur.m);cur.m.geometry.dispose()}
 let m=null;if(sig){const n=Math.min(C.items.length,SURF[C.type]===2?9:C.type==='ground'?8:4);m=buildPile(C.items.slice(0,n),spotsFn(C,n));if(m)S.add(m)}SHOWN.set(C,{sig,m})}
let showT=0;
function updShow(dt){showT-=dt;if(showT>0)return;showT=0.5;if(!G)return;G.ground=G.ground||[];
 for(const C of CONTS){if(!SURF[C.type]||!C.m)continue;const d=Math.abs(C.x-P.x)+Math.abs(C.z-P.z);if(d>40&&!SHOWN.has(C))continue;if(C.items==null)C.items=rollLoot(C.type);syncShow(C,surfSpots);const s=SHOWN.get(C);if(s&&s.m)s.m.visible=d<45}
 for(const pl of G.ground){pl.type='ground';pl.name='Suelo';syncShow(pl,pileSpots)}
 for(const [C,s] of SHOWN)if(C.type==='ground'&&!G.ground.includes(C)){if(s.m)S.remove(s.m);SHOWN.delete(C)}}
function dropItem(it){G.ground=G.ground||[];let pl=G.ground.find(p=>Math.hypot(p.x-P.x,p.z-P.z)<0.8);const fx=Math.sin(P.ry)*0.45,fz=Math.cos(P.ry)*0.45;if(!pl){pl={x:P.x+fx,z:P.z+fz,items:[],type:'ground',name:'Suelo'};G.ground.push(pl)}pl.items.push(it);showT=0;msg('Soltaste '+IT[it.id].n.toLowerCase())}
const _at15=allTargets;allTargets=function(){const L=_at15();if(G&&G.ground){G.ground=G.ground.filter(p=>p.items.length);for(const pl of G.ground)L.push({k:'cont',C:pl,x:pl.x,z:pl.z,y:0.2,r:1.4,l:pl.items.length===1?'Recoger '+IT[pl.items[0].id].n.toLowerCase():'Recoger del suelo'})}return L};
const _ri16=refreshInv;refreshInv=function(){_ri16();showT=0};

// ================= v1.7: sound, weather, alarms, helicopter, rot =================
function noise(x,z,r){NOISE.push({x,z,r:r*(1-0.3*(G&&G.wx?G.wx.rain:0))})}
function wxSight(){if(!G||!G.wx)return 1;return 1-0.4*G.wx.fog-0.2*G.wx.rain}
const _i15b=initV15;initV15=function(g){_i15b(g);g.wx=g.wx||{rain:0,fog:0,tr:0,tf:0,h:-1};g.alarmsDone=g.alarmsDone||[];g.heli=g.heli||{day:2+Math.floor(Math.random()*4),hour:9+Math.floor(Math.random()*8),done:false}};
// ---------- audio helpers ----------
let NB=null;function noiseBuf(){if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const c=NB.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}return NB}
function panOf(x,z){const [sx]=screenOf(x,1,z);return clamp((sx/innerWidth)*2-1,-0.9,0.9)}
function outNode(v,pan){const g=AC.createGain();g.gain.value=v;let last=g;if(AC.createStereoPanner&&pan!==undefined){const p=AC.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(AC.destination)}else g.connect(AC.destination);return g}
function stepSfx(){if(!AC||OPT.mute)return;const inside=!!houseAt(P.x,P.z);const v=(P.sneak?0.25:P.sprint?1:0.6)*(inside?0.09:0.06);const s=AC.createBufferSource();s.buffer=noiseBuf();const f=AC.createBiquadFilter();f.type=inside?'bandpass':'lowpass';f.frequency.value=inside?700+Math.random()*200:(G.wx&&G.wx.rain>0.3?3500:1600+Math.random()*500);const g=outNode(0);s.connect(f);f.connect(g);const t=AC.currentTime;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.09);s.start(t,Math.random()*1.5,0.1)}
function groan(z,d){if(!AC||OPT.mute)return;const t=AC.currentTime,dur=rnd(0.7,1.4);const o=AC.createOscillator();o.type='sawtooth';const f0=rnd(65,115)*(z.v%3===1?1.3:1);o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f0*rnd(0.6,0.85),t+dur);const lf=AC.createOscillator();lf.frequency.value=rnd(5,9);const lg=AC.createGain();lg.gain.value=f0*0.06;lf.connect(lg);lg.connect(o.frequency);
 const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=rnd(400,700);fl.Q.value=4;const g=outNode(0,panOf(z.x,z.z));o.connect(fl);fl.connect(g);const v=0.13*Math.pow(1-d/20,1.5);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.15);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.start(t);lf.start(t);o.stop(t+dur+0.05);lf.stop(t+dur+0.05)}
let AMB=null;function ambStart(){if(AMB||!AC)return;const mk=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=noiseBuf();s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start();return {g,fl}};
 const dr=AC.createOscillator();dr.frequency.value=55;const dg=AC.createGain();dg.gain.value=0;const dr2=AC.createOscillator();dr2.frequency.value=82.4;dr2.connect(dg);dr.connect(dg);dg.connect(AC.destination);dr.start();dr2.start();
 const si=AC.createOscillator();si.type='square';const sg=AC.createGain();sg.gain.value=0;const sl=AC.createOscillator();sl.frequency.value=1.6;const slg=AC.createGain();slg.gain.value=180;sl.connect(slg);slg.connect(si.frequency);si.frequency.value=760;const sf=AC.createBiquadFilter();sf.type='lowpass';sf.frequency.value=2200;si.connect(sf);sf.connect(sg);sg.connect(AC.destination);si.start();sl.start();
 const he=AC.createBufferSource();he.buffer=noiseBuf();he.loop=true;const hf=AC.createBiquadFilter();hf.type='lowpass';hf.frequency.value=260;const hm=AC.createGain();hm.gain.value=0.5;const hl=AC.createOscillator();hl.frequency.value=11;const hlg=AC.createGain();hlg.gain.value=0.5;hl.connect(hlg);hlg.connect(hm.gain);const hg=AC.createGain();hg.gain.value=0;he.connect(hf);hf.connect(hm);hm.connect(hg);hg.connect(AC.destination);he.start();hl.start();
 AMB={wind:mk('bandpass',420,0.7),rain:mk('highpass',1200,0.3),drone:dg,siren:sg,heli:hg}}
function ambUpd(dt){if(!AC)return;ambStart();if(!AMB)return;const m=OPT.mute?0:1,t=AC.currentTime,set=(p,v)=>p.setTargetAtTime(v*m,t,0.4);const inside=!!houseAt(P.x,P.z);
 set(AMB.wind.g.gain,(0.012+0.02*G.wx.rain)*(inside?0.5:1));set(AMB.rain.g.gain,0.09*G.wx.rain*(inside?0.45:1));
 const chase=Z.filter(z=>!z.dead&&z.state==='chase'&&Math.hypot(z.x-P.x,z.z-P.z)<12).length;set(AMB.drone.gain,Math.min(0.05,chase*0.012));
 let sv=0;for(const a of ALARMS){const d=Math.hypot(a.x-P.x,a.z-P.z);sv=Math.max(sv,(a.kind==='car'?0.05:0.07)*Math.max(0,1-d/60))}set(AMB.siren.gain,sv);
 set(AMB.heli.gain,HELI?0.16*Math.max(0,1-Math.hypot(HELI.g.position.x-P.x,HELI.g.position.z-P.z)/70):0)}
let grT=1,crT=2;
// ---------- weather ----------
const RAIN_N=900;const rainGeo=new T.BufferGeometry();const rainPos=new Float32Array(RAIN_N*6);rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));const rainMat=new T.LineBasicMaterial({color:0xb8c8d8,transparent:true,opacity:0,depthWrite:false});const rainL=new T.LineSegments(rainGeo,rainMat);rainL.frustumCulled=false;S.add(rainL);
const RD=[];for(let i=0;i<RAIN_N;i++)RD.push({x:0,y:-1,z:0});
function respawnDrop(d){for(let k=0;k<4;k++){d.x=P.x+rnd(-18,18);d.z=P.z+rnd(-18,18);if(!houseAt(d.x,d.z))break}d.y=rnd(4,14)}
const fogTex=canvasTex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h*0.52,w*0.05,w/2,h/2,w*0.72);gr.addColorStop(0,'rgba(150,158,165,0.12)');gr.addColorStop(0.5,'rgba(150,158,165,0.7)');gr.addColorStop(1,'rgba(140,148,155,0.97)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const fogMat=new T.MeshBasicMaterial({map:fogTex,transparent:true,depthTest:false,depthWrite:false,opacity:0});const fogQ=new T.Mesh(new T.PlaneGeometry(1,1),fogMat);fogQ.renderOrder=999;fogQ.frustumCulled=false;cam.add(fogQ);if(!cam.parent)S.add(cam);
function wxUpd(dt){const w=G.wx;const hr=Math.floor(G.min/60);if(hr!==w.h){w.h=hr;const hod=hr%24;if(w.tr>0){if(Math.random()<0.22)w.tr=0}else if(Math.random()<0.07)w.tr=rnd(0.4,1);if(w.tf>0){if(hod>10||Math.random()<0.3)w.tf=0}else if(hod>=4&&hod<=8&&Math.random()<0.12)w.tf=rnd(0.5,0.85);if(w.tr>0&&!w._msg){msg('Empieza a llover');w._msg=1}if(w.tr===0)w._msg=0}
 const k=Math.min(1,dt*0.05);w.rain+= (w.tr-w.rain)*k;w.fog+=(w.tf-w.fog)*k;if(w.rain<0.01)w.rain=w.tr?w.rain:0;
 rainMat.opacity=0.42*w.rain;rainL.visible=w.rain>0.03;if(rainL.visible){const n=Math.floor(RAIN_N*Math.min(1,w.rain+0.1));for(let i=0;i<RAIN_N;i++){const d=RD[i];if(i>=n){rainPos.fill(0,i*6,i*6+6);continue}d.y-=dt*16;if(d.y<0||Math.abs(d.x-P.x)>20||Math.abs(d.z-P.z)>20)respawnDrop(d);const o=i*6;rainPos[o]=d.x;rainPos[o+1]=d.y;rainPos[o+2]=d.z;rainPos[o+3]=d.x+0.05;rainPos[o+4]=d.y+0.45;rainPos[o+5]=d.z+0.05}rainGeo.attributes.position.needsUpdate=true}
 const dark=1-0.42*w.rain-0.15*w.fog;sun.intensity*=dark;hemi.intensity*=1-0.2*w.rain;fogMat.opacity=w.fog*0.85+w.rain*0.12;fogQ.visible=fogMat.opacity>0.01;if(fogQ.visible){fogQ.scale.set((cam.right-cam.left)/cam.zoom*1.05,(cam.top-cam.bottom)/cam.zoom*1.05,1);fogQ.position.set(0,0,-1)}
 if(w.rain>0.5&&!houseAt(P.x,P.z))G.thi=Math.max(0,G.thi-0.00002*dt)}
// ---------- alarms ----------
const ALARMS=[];let alT=0;
function startAlarm(x,z,kind){ALARMS.push({x,z,t:kind==='car'?35:90,kind});msg(kind==='car'?'¡Saltó la alarma del carro!':'¡Saltó la alarma de la casa!');noise(x,z,kind==='car'?40:60);G.pan=Math.min(1,G.pan+0.15)}
function alarmUpd(dt){alT-=dt;for(let i=ALARMS.length-1;i>=0;i--){const a=ALARMS[i];a.t-=dt;if(a.t<=0)ALARMS.splice(i,1)}if(alT<=0){alT=2;for(const a of ALARMS)noise(a.x,a.z,a.kind==='car'?40:60)}}
const _ea16=extraAction;extraAction=function(a){
 if(a.k==='door'&&!a.D.inner&&!a.D.open){const h=a.D.house;if(h&&!h.t.store&&h.tk!=='G'&&!G.alarmsDone.includes(h.id)){G.alarmsDone.push(h.id);if(alarmRoll(h))startAlarm(h.cx,h.cz,'house')}}
 if(a.k==='climb'){const h=HOUSES.find(h=>h.wins.includes(a.W));if(h&&!G.alarmsDone.includes(h.id)){G.alarmsDone.push(h.id);if(alarmRoll(h))startAlarm(h.cx,h.cz,'house')}}
 if(a.k==='cont'&&a.C.type==='trunk'&&!a.C.items&&!a.C.alarmed){a.C.alarmed=1;if(Math.random()<0.18)startAlarm(a.C.x,a.C.z,'car')}
 return _ea16(a)};
function alarmRoll(h){return ((h.id*7919+13)%100)<28}
// ---------- helicopter ----------
let HELI=null,heT=0;
function buildHeli(){const g=new T.Group();const m=new T.MeshStandardMaterial({color:0x2e3a2a,roughness:0.6}),d=new T.MeshStandardMaterial({color:0x151a14});const body=new T.Mesh(new T.BoxGeometry(1.4,1.2,3.2),m);const tail=new T.Mesh(new T.BoxGeometry(0.3,0.3,3.2),m);tail.position.set(0,0.2,-3);const fin=new T.Mesh(new T.BoxGeometry(0.1,0.9,0.6),m);fin.position.set(0,0.6,-4.5);const glass=new T.Mesh(new T.BoxGeometry(1.2,0.7,0.8),new T.MeshStandardMaterial({color:0x223344,metalness:0.6,roughness:0.2}));glass.position.set(0,0.1,1.5);
 const rot=new T.Mesh(new T.BoxGeometry(8,0.05,0.3),d);rot.position.y=0.8;const rot2=rot.clone();rot2.rotation.y=Math.PI/2;const rg=new T.Group();rg.add(rot,rot2);rg.position.y=0;g.add(body,tail,fin,glass,rg);g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.rot=rg;S.add(g);return g}
function heliUpd(dt){const h=G.heli;if(!HELI&&!h.done&&G.day>=h.day&&(G.day>h.day||(G.min/60)%24>=h.hour)){HELI={t:100,ang:0,g:buildHeli(),out:false};HELI.g.position.set(P.x-60,16,P.z-60);msg('Se oye un helicóptero... atrae a los zombis')}
 if(!HELI)return;HELI.t-=dt;HELI.g.userData.rot.rotation.y+=dt*28;const g=HELI.g;let tx,tz;if(HELI.t>0){HELI.ang+=dt*0.25;tx=P.x+Math.cos(HELI.ang)*7;tz=P.z+Math.sin(HELI.ang)*7}else{tx=P.x+80;tz=P.z+80}
 const dx=tx-g.position.x,dz=tz-g.position.z,dd=Math.hypot(dx,dz);const sp=Math.min(dd,dt*12);if(dd>0.01){g.position.x+=dx/dd*sp;g.position.z+=dz/dd*sp;g.rotation.y=Math.atan2(dx,dz)}
 heT-=dt;if(heT<=0&&HELI.t>0){heT=3;noise(g.position.x,g.position.z,55)}
 if(HELI.t<-12){S.remove(g);HELI=null;h.done=true}}
// ---------- rot in containers ----------
const _rl=rollLoot;rollLoot=function(type){const out=_rl(type);if(!G)return out;const E=G.min-9*60,Pc=((G.powerCut||7)-1)*1440;for(const it of out){const d=IT[it.id];if(!d.rot)continue;it.age=type==='fridge'?0.25*Math.min(E,Pc)+1.5*Math.max(0,E-Pc):E;if(it.age>d.rot*1440)it.rotten=true}return out};
let rotK=-1;function rotUpd(){const k=Math.floor(G.min/120);if(k===rotK)return;if(rotK<0){rotK=k;return}rotK=k;const pw=powerOn();const age=(it,f)=>{const d=IT[it.id];if(!d.rot)return;it.age=(it.age||0)+120*f;if(it.age>d.rot*1440&&!it.rotten){it.rotten=true}};
 for(const C of CONTS){if(!C.items)continue;const f=C.type==='fridge'?(pw?0.25:1.5):1;for(const it of C.items)age(it,f)}for(const pl of (G.ground||[]))for(const it of pl.items)age(it,1)}
const _nm17=itName;itName=function(it){let s=_nm17(it);if(it.rotten&&!/podrid/i.test(s))s+=' (podrido)';return s};
// ---------- main update ----------
function updV17(dt){if(!G||!G.wx)return;wxUpd(dt);alarmUpd(dt);heliUpd(dt);rotUpd();ambUpd(dt);
 grT-=dt;if(grT<=0){grT=rnd(0.6,1.6);const near=Z.filter(z=>!z.dead&&z.state!=='down'&&Math.hypot(z.x-P.x,z.z-P.z)<20);if(near.length){const z=pick(near);const d=Math.hypot(z.x-P.x,z.z-P.z);if(Math.random()<(z.state==='chase'?0.8:0.35))groan(z,d)}}
 crT-=dt;if(crT<=0){crT=rnd(0.8,2.5);if(AC&&!OPT.mute&&isNight()&&G.wx.rain<0.2&&!houseAt(P.x,P.z)){const f=rnd(3900,4500);for(let i=0;i<3;i++)setTimeout(()=>tone(f,0.03,'sine',0.012),i*70)}}}

// ================= v1.9: carros manejables =================
Object.assign(IT,{
 carkey:{n:'Llave de carro',w:0.05,t:'tool',ic:'🔑'},
 screw:{n:'Destornillador',w:0.3,t:'tool',ic:'🪛'},
});
LOOT.drawer.push(['screw',0.12]);LOOT.shelf.push(['screw',0.15]);LOOT.trunk.push(['screw',0.12]);LOOT.gasback.push(['screw',0.5]);LOOT.counter.push(['screw',0.2]);
const VEHS=[];const CARNM=['sedán','camioneta','furgoneta','compacto','taxi','camión','carro'];
const MAXSP=13,REVSP=4;
async function initVehicles(){
 for(const q of VEHQ){const m=await q.pm;if(!m)continue;const ry=m.rotation.y;m.rotation.y=0;m.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(m);m.rotation.y=ry;m.updateMatrixWorld(true);
  const hw=(bb.max.x-bb.min.x)/2*0.92,hl=(bb.max.z-bb.min.z)/2*0.95;const box=BOXES.find(b=>b.obj===m)||null;
  let nm='carro';const f=(m.userData.src||'');VEHS.push({m,box,C:q.C,house:q.house||null,street:!!q.street,hw,hl,id:VEHS.length})}
 VEHS.forEach(v=>placeVeh(v,v.m.position.x,v.m.position.z,v.m.rotation.y))}
function defVeh(v){const r=Math.random();return{x:v.m.position.x,z:v.m.position.z,ry:v.m.rotation.y,fuel:+rnd(0.2,0.6).toFixed(2),bat:+rnd(0.35,1).toFixed(2),hp:Math.random()<0.15?rnd(20,50):rnd(60,100),keyIn:r<0.35,keyAt:r<0.35?'in':(v.house&&r<0.75?'house':'zomb'),keyGiven:false,hot:false}}
function placeVeh(v,x,z,ry){v.m.position.set(x,0,z);v.m.rotation.y=ry;const c=Math.cos(ry),s=Math.sin(ry);const ex=Math.abs(c)*v.hw+Math.abs(s)*v.hl,ez=Math.abs(s)*v.hw+Math.abs(c)*v.hl;
 if(v.box){v.box.x0=x-ex;v.box.x1=x+ex;v.box.z0=z-ez;v.box.z1=z+ez;v.box.ry=ry;v.box.cx=x;v.box.cz=z;v.box.hx=v.hw*0.95;v.box.hz=v.hl*0.95}
 const bx=x-s*(v.hl+0.4),bz=z-c*(v.hl+0.4);v.C.x=bx;v.C.z=bz}
function vS(v){return G.veh[v.id]}
const _i19=initV15;initV15=function(g){_i19(g);if(!VEHS.length)return;
 if(!g.veh||g.veh.length!==VEHS.length)g.veh=VEHS.map(defVeh);if(!g.veh191){g.veh191=1;g.veh.forEach(s=>{s.fuel=Math.max(s.fuel,0.2);s.bat=Math.max(s.bat,0.35);if(Math.random()<0.15)s.keyIn=true})}
 for(const v of VEHS){const s=g.veh[v.id];placeVeh(v,s.x,s.z,s.ry);v.sp=0}
 if(typeof GRID!=='undefined'&&GRID)buildGrid();
 if(g.carId!=null&&VEHS[g.carId])setTimeout(()=>enterCar(VEHS[g.carId],true),0)};
const _bw19=buildWorld;buildWorld=async function(){await _bw19();await initVehicles()};
// keys: hidden in the car's house containers or on zombies
const _ea19=extraAction;extraAction=function(a){
 if(a.k==='cont'&&!a.C.items&&a.C.house&&G.veh){const ks=VEHS.filter(v=>v.house===a.C.house&&vS(v).keyAt==='house'&&!vS(v).keyGiven);if(ks.length&&Math.random()<0.45){const out=rollLoot(a.C.type);for(const v of ks){vS(v).keyGiven=true;out.push(mkKey(v))}a.C.items=out}}
 if(a.k==='car'){carAction(a.v);return true}
 if(a.k==='hot'){hotwire(a.v);return true}
 if(a.k==='refuel'){refuel(a.v);return true}
 if(a.k==='exitcar'){exitCar();return true}
 if(a.k==='pump'){const g=G.inv.find(i=>i.id==='gas'&&(i.fuel||0)<1);if(!powerOn()){msg('La bomba no funciona sin luz');return true}if(!g){msg('Tus bidones ya están llenos');return true}timed('Llenando bidón',4,()=>{g.fuel=1;msg('Bidón lleno de gasolina');refreshInv()});return true}
 return _ea19(a)};
function mkKey(v){const k=mkItem('carkey');k.car=v.id;return k}
const _nm19=itName;itName=function(it){let s=_nm19(it);if(it.id==='carkey'&&it.car!=null){const v=VEHS[it.car];s='Llave de carro'+(v?' ('+(v.house?'casa cercana':'calle')+')':'')}if(it.id==='gas'){const f=it.fuel||0;s+=f>=0.95?' (lleno)':f<=0.02?' (vacío)':' ('+Math.round(f*100)+'%)'}return s};
const _rl19=rollLoot;rollLoot=function(type){const out=_rl19(type);for(const it of out)if(it.id==='gas'&&it.fuel==null)it.fuel=Math.random()<0.4?0:+rnd(0.2,1).toFixed(2);return out};
let corpN=0;function keyOnCorpses(){if(!G.veh)return;while(corpN<CORPSES.length){const c=CORPSES[corpN++];if(Math.random()<0.1){const cand=VEHS.filter(v=>vS(v).keyAt==='zomb'&&!vS(v).keyGiven);if(cand.length){const v=pick(cand);vS(v).keyGiven=true;c.loot.push(mkKey(v))}}}}
function hasKey(v){return vS(v).keyIn||vS(v).hot||G.inv.some(i=>i.id==='carkey'&&i.car===v.id)}
function nearCarSide(v){const s=vS(v);const c=Math.cos(s.ry),sn=Math.sin(s.ry);return{x:s.x+c*(v.hw+0.55),z:s.z-sn*(v.hw+0.55)}}
const _at19=allTargets;allTargets=function(){const L=_at19();if(!G.veh||G.car)return L;
 for(const v of VEHS){const s=vS(v);if(Math.abs(s.x-P.x)>5||Math.abs(s.z-P.z)>5)continue;const p=nearCarSide(v);
  if(s.hp<=0){L.push({k:'car',v,x:p.x,z:p.z,y:1,r:1.8,l:'Carro destrozado'});continue}
  L.push({k:'car',v,x:p.x,z:p.z,y:1,r:1.9,l:hasKey(v)?'Subir al carro':'Revisar el carro'});
  if(!hasKey(v)&&G.inv.some(i=>i.id==='screw'))L.push({k:'hot',v,x:p.x+0.01,z:p.z,y:1,r:1.9,l:'Puentear el carro'});
  if(G.inv.some(i=>i.id==='gas'&&(i.fuel||0)>0.02)&&s.fuel<0.98){const c=Math.cos(s.ry),sn=Math.sin(s.ry);L.push({k:'refuel',v,x:s.x-c*(v.hw+0.5)-sn*v.hl*0.5,z:s.z+sn*(v.hw+0.5)-c*v.hl*0.5,y:1,r:1.8,l:'Echar gasolina'})}}
 return L};
const _na19=nearestAction;nearestAction=function(){if(G&&G.car)return{k:'exitcar',x:P.x+0.001,z:P.z,y:1,r:99,l:'Bajar del carro'};return _na19()};
function carAction(v){const s=vS(v);if(s.hp<=0){msg('Está destrozado, no arranca');return}
 if(!hasKey(v)){msg(G.inv.some(i=>i.id==='screw')?'No tienes la llave. Puedes puentearlo':'No tienes la llave. Búscala en la casa de al lado, en zombis, o puentéalo con un destornillador');return}
 enterCar(v)}
function hotwire(v){const s=vS(v);timed('Puenteando',9*(1-0.05*(G.sk?G.sk.carp:0)),()=>{const ok=Math.random()<0.45+0.06*(G.sk?G.sk.carp:0);noise(P.x,P.z,4);if(ok){s.hot=true;msg('¡Lo puenteaste! Ya puedes subir');addXP&&addXP('carp',8)}else{msg('Fallaste el puente');if(!s.alarmTried){s.alarmTried=1;if(Math.random()<0.3)startAlarm(s.x,s.z,'car')}}},'crouch_idle_loop')}
function refuel(v){const s=vS(v);const g=G.inv.find(i=>i.id==='gas'&&(i.fuel||0)>0.02);if(!g)return;timed('Echando gasolina',4,()=>{const add=Math.min(g.fuel*0.35,1-s.fuel);s.fuel=+(s.fuel+add).toFixed(3);g.fuel=Math.max(0,g.fuel-add/0.35);msg('Tanque al '+Math.round(s.fuel*100)+'%');refreshInv()})}
// ---------- driving ----------
let eng=null,carHud=null;
function enterCar(v,silent){const s=vS(v);G.car=v;G.carId=v.id;v.sp=0;P.obj.visible=false;if(P.wpObj)P.wpObj.visible=false;P.x=s.x;P.z=s.z;P.sneak=false;
 if(!carHud){carHud=document.createElement('div');carHud.id='carHud';carHud.style.cssText='position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(10,10,10,.7);color:#ddd;font:600 13px system-ui;padding:6px 12px;border-radius:8px;z-index:30;pointer-events:none;white-space:nowrap';document.body.appendChild(carHud)}
 carHud.style.display='block';s.on=false;
 if(s.bat<0.05){msg('La batería está muerta');}else if(s.fuel<=0.005){msg('El tanque está vacío');}else{s.on=true;if(!silent){sfx('click');msg('Arrancaste el motor');noise(s.x,s.z,14)}}
 $('bAtk').textContent='CLAXON';}
function exitCar(){const v=G.car;if(!v)return;if(Math.abs(v.sp)>2){msg('Frena primero');return}const s=vS(v);s.on=false;v.sp=0;
 const c=Math.cos(s.ry),sn=Math.sin(s.ry);let px=s.x+c*(v.hw+0.55),pz=s.z-sn*(v.hw+0.55);const t={x:px,z:pz};collide(t,0.3,'p');if(Math.hypot(t.x-px,t.z-pz)>0.3){px=s.x-c*(v.hw+0.55);pz=s.z+sn*(v.hw+0.55)}
 P.x=px;P.z=pz;collide(P,0.3,'p');G.car=null;G.carId=null;P.obj.visible=true;if(P.wpObj)P.wpObj.visible=true;if(carHud)carHud.style.display='none';engSnd(0,0);buildGrid();$('bAtk').textContent='ATACAR';msg('Bajaste del carro')}
const _upd19=updPlayer;updPlayer=function(dt){if(G.car&&!G.dead){drive(dt);return}_upd19(dt)};
const _atk19=playerAttack;playerAttack=function(){if(G.car){if(AC&&!OPT.mute){tone(392,0.5,'square',0.07);tone(330,0.5,'square',0.06)}noise(P.x,P.z,35);msg('¡Pip!');return}_atk19()};
const _sh19=playerShove;playerShove=function(){if(G.car)return;_sh19()};
function carHit(v,pts,old){// true if moving makes the car go deeper into something
 const sv=BOXES.indexOf(v.box);if(sv>=0)BOXES.splice(sv,1);let hit=false;
 const pen=p=>{const t={x:p[0],z:p[1]};collide(t,0.32,'car');return Math.hypot(t.x-p[0],t.z-p[1])};
 for(let i=0;i<pts.length;i++){const a=pen(pts[i]);if(a>0.03){const b=old?pen(old[i]):0;if(a>b+0.01){hit=true;break}}}
 if(sv>=0)BOXES.splice(sv,0,v.box);return hit}
function carPts(v,x,z,ry){const c=Math.cos(ry),s=Math.sin(ry);const out=[];for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]){const lx=a*(v.hw-0.25),lz=b*(v.hl-0.25);out.push([x+lx*c+lz*s,z-lx*s+lz*c])}return out}
let hornT=0,engNT=0;
function drive(dt){const v=G.car,s=vS(v);let ix=0,iz=0;if(K.KeyW||K.ArrowUp)iz-=1;if(K.KeyS||K.ArrowDown)iz+=1;if(K.KeyA||K.ArrowLeft)ix-=1;if(K.KeyD||K.ArrowRight)ix+=1;
 if(JOY.on){ix=JOY.x;iz=JOY.y}if(DEMO&&window.__demoMove){ix=__demoMove[0];iz=__demoMove[1]}
 let wx=(ix+iz)*Math.SQRT1_2,wz=(iz-ix)*Math.SQRT1_2;let m=Math.min(1,Math.hypot(wx,wz));
 if(G.act)cancelTimed();
 let thr=0,steer=0;
 if(m>0.18&&s.on){const th=Math.atan2(wx,wz);let d=th-s.ry;d=Math.atan2(Math.sin(d),Math.cos(d));
  if(Math.abs(d)<2.1||v.sp>2.5){thr=m;steer=clamp(d*1.6,-1,1)}else{let d2=th-(s.ry+Math.PI);d2=Math.atan2(Math.sin(d2),Math.cos(d2));thr=-m;steer=clamp(d2*1.6,-1,1)}}
 // physics
 const top=MAXSP*(s.hp<40?0.6:1);
 if(thr>0){v.sp+=(v.sp<0?9:4.2)*thr*dt;v.sp=Math.min(v.sp,top*thr+0.5)}else if(thr<0){v.sp+=(v.sp>0?-9:-2.5)*(-thr)*dt;v.sp=Math.max(v.sp,-REVSP)}else{const dr=(s.on?2.2:4)*dt;v.sp=Math.abs(v.sp)<dr?0:v.sp-Math.sign(v.sp)*dr}
 const turn=steer*Math.min(2.1,Math.abs(v.sp)*0.42)*dt*(v.sp>=0?1:1);
 const nry=s.ry+turn;const nx=s.x+Math.sin(nry)*v.sp*dt,nz=s.z+Math.cos(nry)*v.sp*dt;
 const oldP=carPts(v,s.x,s.z,s.ry);if(carHit(v,carPts(v,nx,nz,nry),oldP)){const imp=Math.abs(v.sp);if(imp>3){const dmg=imp*imp*0.22;s.hp=Math.max(0,s.hp-dmg);sfx('bang');noise(s.x,s.z,12+imp*2);msg(imp>8?'¡Choque fuerte!':'¡Choque!');camShake=Math.min(1,imp/10);
   if(imp>9){G.hp-=0.04*(imp-8);G.pan=Math.min(1,G.pan+0.2);if(G.hp<=0){G.deathCause='Murió en un choque';}}
   if(s.hp<=0){s.on=false;msg('El motor murió')}}
  v.sp=-v.sp*0.25;// try rotate only
  if(!carHit(v,carPts(v,s.x,s.z,nry),oldP))s.ry=nry}
 else{s.x=nx;s.z=nz;s.ry=nry}
 s.x=clamp(s.x,MAPX0+2,MAPX1-2);s.z=clamp(s.z,MAPZ0+2,MAPZ1-2);
 placeVeh(v,s.x,s.z,s.ry);P.x=s.x;P.z=s.z;P.ry=s.ry;
 // fuel, battery
 if(s.on){s.fuel=Math.max(0,s.fuel-dt*(0.0006+Math.abs(v.sp)*0.00022));s.bat=Math.min(1,s.bat+dt*0.002);if(s.fuel<=0){s.on=false;msg('Se acabó la gasolina')}}
 if(isNight())s.bat=Math.max(0,s.bat-dt*(s.on?0:0.004));
 // zombies
 const c=Math.cos(s.ry),sn=Math.sin(s.ry);
 for(const z of Z){if(z.dead)continue;const dx=z.x-s.x,dz=z.z-s.z;if(Math.abs(dx)>4||Math.abs(dz)>4)continue;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;
  if(Math.abs(lx)<v.hw+0.25&&Math.abs(lz)<v.hl+0.25){const imp=Math.abs(v.sp);
   if(imp>2.2&&z.state!=='down'){bloodFx&&bloodFx(z.x,z.z);sfx('hit');s.hp=Math.max(0,s.hp-imp*0.25);if(imp>7.5){z.hp-=imp*0.4}else z.hp-=imp*0.12;
    const px=Math.sin(s.ry)*Math.sign(v.sp),pz=Math.cos(s.ry)*Math.sign(v.sp);z.x+=px*1.2+lx*0.3;z.z+=pz*1.2;collide(z,0.28,'z');if(z.hp<=0)killZombie(z);else knockdown(z,rnd(2,4));v.sp*=0.85}
   else{// push out sideways
    const ox=Math.sign(lx||1)*(v.hw+0.3-Math.abs(lx));z.x+=ox*c;z.z+=-ox*sn;collide(z,0.28,'z')}}
  // zombies beating the stopped car
  if(Math.abs(lx)<v.hw+0.9&&Math.abs(lz)<v.hl+0.9&&z.state==='chase'&&Math.abs(v.sp)<1.5){z.carT=(z.carT||0)+dt;if(z.carT>1.6){z.carT=0;s.hp=Math.max(0,s.hp-1.2);sfx('bang');G.pan=Math.min(1,G.pan+0.05);if(s.hp<=0){s.on=false;msg('¡Rompieron el carro! Sal ya')}}}}
 // noise
 engNT-=dt;if(engNT<=0){engNT=0.8;if(s.on)noise(s.x,s.z,12+Math.abs(v.sp)*1.6)}
 engSnd(s.on?1:0,Math.abs(v.sp));
 if(carHud)carHud.textContent=`🚗 ${Math.round(Math.abs(v.sp)*3.6)} km/h · ⛽ ${Math.round(s.fuel*100)}% · 🔋 ${Math.round(s.bat*100)}% · 🔧 ${Math.round(s.hp)}%${s.on?'':' · motor apagado'}`;
 P.moving=false;P.curSp=0}
let camShake=0;
function engSnd(on,sp){if(!AC||OPT.mute){if(eng){eng.g.gain.value=0}return}
 if(!eng){const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=380;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(AC.destination);o.start();o2.start();eng={o,o2,f,g}}
 const t=AC.currentTime;eng.g.gain.setTargetAtTime(on?0.045+Math.min(0.03,sp*0.003):0,t,0.15);eng.o.frequency.setTargetAtTime(38+sp*5.5,t,0.1);eng.o2.frequency.setTargetAtTime(19+sp*2.75,t,0.1);eng.f.frequency.setTargetAtTime(300+sp*35,t,0.1)}
// camera zooms out while driving
let carZ=1;const _cam19=updCamera;updCamera=function(dt){const want=G&&G.car?1+Math.min(0.55,Math.abs(G.car.sp)*0.05)+0.15:1;if(Math.abs(want-carZ)>0.002){carZ+=(want-carZ)*Math.min(1,dt*2);const asp=innerWidth/innerHeight;const vh=VH/OPT.zoom*carZ;cam.left=-vh*asp/2;cam.right=vh*asp/2;cam.top=vh/2;cam.bottom=-vh/2;cam.updateProjectionMatrix()}
 _cam19(dt);if(camShake>0){camShake=Math.max(0,camShake-dt*2.5);cam.position.x+=rnd(-1,1)*camShake*0.25;cam.position.z+=rnd(-1,1)*camShake*0.25}};
const _hit19=playerHit;playerHit=function(z){if(G.car)return;_hit19(z)};
const _v17=updV17;updV17=function(dt){_v17(dt);if(!G||!G.veh)return;keyOnCorpses();if(G.car){const v=G.car,s=vS(v);if(s.on&&(isNight()||hour()<7||hour()>19)){flash.intensity=30;flash.distance=22;flash.angle=0.5;flash.position.set(s.x+Math.sin(s.ry)*v.hl,1.0,s.z+Math.cos(s.ry)*v.hl);flash.target.position.set(s.x+Math.sin(s.ry)*14,0,s.z+Math.cos(s.ry)*14)}}if(G.car&&G.hp<=0&&!G.dead){exitCar()}};
window.__veh=()=>VEHS;
main();

