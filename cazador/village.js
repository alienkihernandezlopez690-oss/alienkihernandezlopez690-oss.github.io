// Aldea estilo Yukumo — vista previa (entrada + plaza)
const W=innerWidth,H=innerHeight,MOB=/Android|iPhone|iPad/i.test(navigator.userAgent);
const R=new THREE.WebGLRenderer({antialias:!MOB,powerPreference:'high-performance'});R.setPixelRatio(MOB?Math.min(devicePixelRatio,1):Math.min(devicePixelRatio,1.5));R.setSize(W,H);
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;document.body.appendChild(R.domElement);
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(55,W/H,0.1,900);scene.fog=new THREE.Fog('#d9cdb8',80,420);
const TL=new THREE.TextureLoader();const tx=(f,srgb)=>{const t=TL.load('tex/'+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
function hash(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi;const u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z){let s=0,a=1,f=1,n=0;for(let i=0;i<5;i++){s+=vnoise(x*f,z*f)*a;n+=a;a*=0.5;f*=2.03}return s/n}
const sst=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// terreno: plaza plana, terraza alta detrás (casa/cocina), terraza superior (termas), montañas alrededor
function groundY(x,z){let h=0;
 h+=4.5*sst(-24,-28,z)+5*sst(-52,-56,z);
 const free=1-sst(26,34,Math.abs(x))*0;const r=Math.hypot(x*0.9,z*0.75+8);
 const mnt=sst(70,115,r);const rg=1-Math.abs(fbm(x*0.03+2,z*0.03)*2-1);h+=mnt*(28+38*fbm(x*0.015+7,z*0.015))+mnt*rg*rg*22+(fbm(x*0.09,z*0.09)-0.5)*14*mnt+Math.floor(fbm(x*0.05,z*0.05)*7)*2.2*mnt;
 const side=sst(36,42,Math.abs(x))*(z<30?1:0.4);h+=side*(7+8*fbm(x*0.04,z*0.04))+side*(fbm(x*0.15,z*0.15)-0.5)*5;
 h+=(fbm(x*0.08,z*0.08)-0.5)*1.2*sst(20,30,Math.hypot(x,z));
 if(z>20)h-=sst(20,70,z)*2*(1-side);return h}
window.groundY=groundY;
const rbx=(px,pz,bx,bz,r)=>{const qx=Math.abs(px)-bx+r,qz=Math.abs(pz)-bz+r;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-r};
function pave(x,z){let d=rbx(x,z+2,21,17,7);d=Math.min(d,rbx(x,z-40,3.2,22,1));d=Math.min(d,rbx(x,z+38,10,11,4));d=Math.min(d,rbx(x,z+68,12,12,4));d=Math.min(d,rbx(x,z+26,4,3,1));return d}
function terrainMat(){const m=new THREE.MeshStandardMaterial({roughness:0.95});const T={g:tx('Grass004_Color.jpg',1),gn:tx('Grass004_NormalGL.jpg'),r:tx('Rock051_Color.jpg',1),p:tx('Pave_Color.jpg',1),rn:tx('Rock030_NormalGL.jpg'),d:tx('Ground037_Color.jpg',1)};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tG:{value:T.g},tR:{value:T.r},tD:{value:T.d},tGN:{value:T.gn},tRN:{value:T.rn},tP:{value:T.p}});
  sh.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='uniform sampler2D tG,tR,tD,tGN,tRN,tP;float rbx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}varying vec3 vWP;varying vec3 vWN;\nfloat h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec3 n=normalize(vWN);vec3 b=pow(abs(n),vec3(4.));b/=b.x+b.y+b.z;float s=0.18;
   vec3 rock=(texture2D(tR,vWP.zy*0.12).rgb*b.x+texture2D(tR,vWP.xz*0.12).rgb*b.y+texture2D(tR,vWP.xy*0.12).rgb*b.z)*0.6+(texture2D(tR,vWP.zy*0.03).rgb*b.x+texture2D(tR,vWP.xz*0.03).rgb*b.y+texture2D(tR,vWP.xy*0.03).rgb*b.z)*0.4;rock*=0.7+0.5*vn(vWP.xy*0.15+vWP.zy*0.1);float st=sin(vWP.y*0.9+vn(vWP.xz*0.08)*6.);rock*=0.78+0.22*st;rock*=mix(0.55,1.0,smoothstep(-0.6,0.4,n.y));
   vec3 gr=mix(texture2D(tG,vWP.xz*s).rgb,texture2D(tG,vWP.xz*s*0.23).rgb,0.5);
   vec3 di=texture2D(tD,vWP.xz*s*0.7).rgb;
   float slope=smoothstep(0.62,0.82,n.y);float nz=vn(vWP.xz*0.06)+0.5*vn(vWP.xz*0.2);
   vec3 col=mix(gr*vec3(0.5,0.62,0.34),di*0.9,smoothstep(0.98,1.2,nz));
   col=mix(rock*vec3(1.05,1.0,0.95),col,slope);
   col*=0.85+0.3*vn(vWP.xz*0.5);
   vec2 P=vWP.xz;float pd=rbx(P+vec2(0.,2.),vec2(21.,17.),7.);pd=min(pd,rbx(P-vec2(0.,40.),vec2(3.2,22.),1.));pd=min(pd,rbx(P+vec2(0.,38.),vec2(10.,11.),4.));pd=min(pd,rbx(P+vec2(0.,68.),vec2(12.,12.),4.));pd=min(pd,rbx(P+vec2(0.,26.),vec2(4.,3.),1.));
   pd+=(vn(P*0.35)-0.5)*1.6;float pm=1.-smoothstep(-0.4,0.6,pd);vec3 pv=texture2D(tP,P*0.32).rgb*mix(0.85,1.08,vn(P*0.12));pv=mix(pv,pv*vec3(0.75,0.68,0.55),smoothstep(-1.5,0.4,pd)*0.6);
   col=mix(col,pv*1.05,pm*smoothstep(0.55,0.75,n.y));
   diffuseColor.rgb*=col;`)};return m}
const TS=440,TN=240;const tg=new THREE.PlaneGeometry(TS,TS,TN,TN);tg.rotateX(-Math.PI/2);{const p=tg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,groundY(p.getX(i),p.getZ(i)))}tg.computeVertexNormals();
const terrain=new THREE.Mesh(tg,terrainMat());terrain.receiveShadow=true;scene.add(terrain);
const sun=new THREE.DirectionalLight('#ffcf98',3.4);sun.position.set(-60,48,45);sun.castShadow=true;const SM=MOB?1024:2048;sun.shadow.mapSize.set(SM,SM);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:300});sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.03;scene.add(sun);scene.add(sun.target);
scene.add(new THREE.HemisphereLight('#ffe8d0','#5b4a36',0.85));
new RGBELoader().load('tex/sky.hdr',t=>{t.mapping=THREE.EquirectangularReflectionMapping;scene.environment=t;scene.background=t;scene.environmentIntensity=0.6});
// ---- texturas procedurales
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const rnd=(a,b)=>a+Math.random()*(b-a);
const T_plank=cv(256,256,(x,w,h)=>{for(let i=0;i<8;i++){const l=rnd(30,45);x.fillStyle=`hsl(24,${rnd(35,45)}%,${l}%)`;x.fillRect(i*32,0,32,h);for(let k=0;k<30;k++){x.strokeStyle=`rgba(40,20,10,${rnd(.05,.2)})`;x.beginPath();const xx=i*32+rnd(2,30);x.moveTo(xx,0);x.bezierCurveTo(xx+rnd(-4,4),h/3,xx+rnd(-4,4),h*2/3,xx,h);x.stroke()}x.fillStyle='rgba(20,10,5,.6)';x.fillRect(i*32,0,2,h)}});
const T_dark=cv(256,256,(x,w,h)=>{x.fillStyle='#3b2418';x.fillRect(0,0,w,h);for(let k=0;k<120;k++){x.strokeStyle=`rgba(${rnd(60,110)},40,20,${rnd(.1,.3)})`;x.beginPath();const y=rnd(0,h);x.moveTo(0,y);x.lineTo(w,y+rnd(-6,6));x.stroke()}});
const T_plaster=cv(256,256,(x,w,h)=>{x.fillStyle='#e7dcc4';x.fillRect(0,0,w,h);for(let k=0;k<3000;k++){x.fillStyle=`rgba(120,100,70,${rnd(0,.06)})`;x.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,4))}const g=x.createLinearGradient(0,h,0,h*0.6);g.addColorStop(0,'rgba(90,70,40,.35)');g.addColorStop(1,'rgba(90,70,40,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
const T_tile=(c1,c2)=>cv(256,256,(x,w,h)=>{x.fillStyle=c2;x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let i=0;i<8;i++){const g=x.createLinearGradient(i*32,0,i*32+32,0);g.addColorStop(0,c2);g.addColorStop(.5,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(i*32+2,r*32,28,30);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(i*32,r*32+28,32,4);if(Math.random()<.15){x.fillStyle='rgba(90,110,50,.35)';x.fillRect(i*32+rnd(0,20),r*32+rnd(0,20),rnd(6,14),rnd(4,10))}}});
const T_roofB=T_tile('#7a4a34','#3e2219'),T_roofG=T_tile('#5d6670','#2b3036'),T_roofR=T_tile('#a4442f','#5a2016');
const T_stone=cv(512,512,(x,w,h)=>{x.fillStyle='#6d665c';x.fillRect(0,0,w,h);for(let k=0;k<160;k++){const cx=rnd(0,w),cy=rnd(0,h),r=rnd(18,38);const l=rnd(52,72);x.fillStyle=`hsl(35,${rnd(5,12)}%,${l}%)`;x.beginPath();for(let a=0;a<7;a++){const an=a/7*6.283,rr=r*rnd(.75,1.1);x.lineTo(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr*0.8)}x.closePath();x.fill();x.strokeStyle='rgba(30,25,20,.5)';x.lineWidth=2;x.stroke()}});
const T_cloth=(bg,fg,sym)=>cv(128,256,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font='bold 80px serif';x.textAlign='center';x.fillText(sym,w/2,150);x.fillStyle='rgba(0,0,0,.15)';for(let i=0;i<w;i+=8)x.fillRect(i,0,1,h)});
const M=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:0.85},o));
const mPlank=M({map:T_plank}),mDark=M({map:T_dark}),mPlaster=M({map:T_plaster}),mStone=M({map:T_stone,roughness:0.95}),mRed=M({color:'#b0322a',roughness:0.6}),mBlack=M({color:'#141010'});
const sh=o=>{o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o};
const box=(w,h,d,m,x=0,y=0,z=0,p)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);if(p)p.add(b);return b};
function tex(m,rx,ry){const c=m.clone();if(c.map){c.map=c.map.clone();c.map.repeat.set(rx,ry);c.map.needsUpdate=true}return c}
// ---- edificio japonés: base de piedra, armazón de madera oscura, paredes de yeso, tejado a dos aguas curvado
function roof(w,d,h,mat,over=1.2){const g=new THREE.Group();const hw=w/2+over,hd=d/2+over;const ang=Math.atan2(h,hd);const L=Math.hypot(h,hd)+0.3;
 for(const s of[-1,1]){const geo=new THREE.BoxGeometry(hw*2,0.28,L,1,1,8);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getZ(i)/L+0.5);p.setY(i,p.getY(i)+0.35*(1-t)*(1-t)*-1+0.0)}geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,tex(mat,w/3,L/3));m.rotation.x=s*ang;m.position.set(0,h/2,s*(hd/2-0.05));g.add(m)}
 box(hw*2+0.4,0.45,0.6,mDark,0,h+0.1,0,g);
 for(const s of[-1,1]){const e=box(0.5,0.9,0.5,mDark,s*(hw+0.1),h+0.2,0,g);e.rotation.z=s*0.3}
 return g}
function building(x,z,w,d,h,ry,o={}){const g=new THREE.Group();const y0=o.y??groundY(x,z);
 box(w+0.8,0.7,d+0.8,tex(mStone,w/4,1),0,0.15,0,g);
 const walls=box(w,h,d,tex(mPlaster,w/4,h/4),0,0.5+h/2,0,g);
 const pm=tex(mDark,1,1);for(const sx of[-1,1])for(const sz of[-1,1])box(0.35,h+0.3,0.35,pm,sx*w/2,0.5+h/2,sz*d/2,g);
 for(const yy of[0.65,h*0.55+0.5,h+0.45]){box(w+0.3,0.28,0.3,pm,0,yy,d/2+0.05,g);box(w+0.3,0.28,0.3,pm,0,yy,-d/2-0.05,g);box(0.3,0.28,d+0.3,pm,w/2+0.05,yy,0,g);box(0.3,0.28,d+0.3,pm,-w/2-0.05,yy,0,g)}
 for(let i=1;i<Math.floor(w/2.2);i++){const xx=-w/2+i*w/Math.floor(w/2.2);box(0.22,h,0.2,pm,xx,0.5+h/2,d/2+0.08,g)}
 // abertura frontal
 if(o.open){box(o.open,h*0.62,0.1,mBlack,0,0.5+h*0.31,d/2+0.12,g)}
 const r=roof(w,d,o.rh??2.6,o.roof??mPlank,o.over??1.3);r.position.y=0.5+h;g.add(r);
 if(o.second){const s=building(0,0,w*0.62,d*0.62,o.second,0,{y:0,roof:o.roof,rh:1.8,over:0.9});s.position.y=0.5+h+0.2;g.add(s)}
 g.position.set(x,y0,z);g.rotation.y=ry;scene.add(sh(g));return g}
// noren (cortina de entrada)
function noren(g,w,y,z,bg,fg,sym){const t=T_cloth(bg,fg,sym);const n=Math.max(2,Math.round(w/0.8));for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(w/n-0.05,1.4),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:1}));m.position.set(-w/2+(i+0.5)*w/n,y,z);g.add(m)}}
// farol de papel rojo
const lanterns=[];const mLan=new THREE.MeshStandardMaterial({color:'#ff5a32',emissive:'#ff3a10',emissiveIntensity:1.6,roughness:0.6});
function lantern(x,y,z,p){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(0.42,16,12),mLan);b.scale.y=1.25;g.add(b);box(0.5,0.1,0.5,mBlack,0,0.55,0,g);box(0.5,0.1,0.5,mBlack,0,-0.55,0,g);g.position.set(x,y,z);(p||scene).add(g);lanterns.push(g);return g}
function lampPost(x,z){const y=groundY(x,z);const g=new THREE.Group();box(0.25,3.4,0.25,mDark,0,1.7,0,g);box(1.3,0.18,0.18,mDark,0.5,3.3,0,g);lantern(1.0,2.75,0,g);g.position.set(x,y,z);scene.add(sh(g))}
// estandarte vertical (nobori)
function nobori(x,z,col,sym){const y=groundY(x,z);const g=new THREE.Group();box(0.14,6,0.14,mDark,0,3,0,g);box(1.2,0.08,0.08,mDark,0.6,5.8,0,g);const m=new THREE.Mesh(new THREE.PlaneGeometry(1.2,3.6),new THREE.MeshStandardMaterial({map:T_cloth(col,'#fff',sym),side:THREE.DoubleSide,roughness:1}));m.position.set(0.65,3.9,0);g.add(m);g.position.set(x,y,z);g.rotation.y=rnd(-0.3,0.3);scene.add(sh(g));return m}
// muro de contención de la terraza + escalera
for(const [z0,y0,y1] of [[-25.5,0,4.5],[-53.5,4.5,9.5]]){const hgt=y1-y0+1;for(const s of[-1,1]){box(40,hgt,2.5,tex(mStone,10,1.2),s*24,y0+hgt/2-0.6,z0,scene).receiveShadow=true}
 const n=10;for(let i=0;i<n;i++){const st=box(7,(y1-y0)/n*(i+1)+0.3,0.55,tex(mStone,2,0.4),0,((y1-y0)/n*(i+1)+0.3)/2+y0-0.3,z0+2.2-i*0.5,scene);st.receiveShadow=true;st.castShadow=true}
 for(const s of[-1,1]){box(0.6,1.2,0.6,mStone,s*4,y1+0.6,z0-3.2,scene);lantern(s*4,y1+1.6,z0-3.2)}}





for(const z of[52,44,28,20])for(const s of[-1,1])lampPost(s*4.2,z);
// ---- edificios de la plaza

// ---- modelos 3D reales (Grab3D, CC0)
const GL=new GLTFLoader();{const d=new DRACOLoader();d.setDecoderPath('draco/');GL.setDRACOLoader(d)}const mixers=[];
function lowerArms(m,sx,sy,ang){m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m);const H=bb.max.y-bb.min.y,cx=(bb.min.x+bb.max.x)/2;const v=new THREE.Vector3(),inv=new THREE.Matrix4();
 m.traverse(q=>{if(!q.isMesh)return;const P=q.geometry.attributes.position;inv.copy(q.matrixWorld).invert();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(q.matrixWorld);const X=(v.x-cx)/H,Y=(v.y-bb.min.y)/H;const ax=Math.abs(X);if(ax<sx||Y<sy-0.3)continue;
  const w=sst(sx,sx+0.07,ax)*sst(sy-0.3,sy-0.12,Y);const a=-Math.sign(X)*ang*w;const dx=X-Math.sign(X)*sx,dy=Y-sy;const c=Math.cos(a),sn=Math.sin(a);const nx=Math.sign(X)*sx+dx*c-dy*sn,ny=sy+dx*sn+dy*c;v.x=cx+nx*H;v.y=bb.min.y+ny*H;v.applyMatrix4(inv);P.setXYZ(i,v.x,v.y,v.z)}P.needsUpdate=true;q.geometry.computeVertexNormals()})}
function place(f,x,z,size,ry,o={}){return GL.loadAsync('vilo/'+f+'.glb').then(g=>{const m=g.scene;if(o.arms)lowerArms(m,...o.arms);if(f.startsWith('t-'))m.traverse(q=>{if(q.isMesh){q.material=new THREE.MeshStandardMaterial({map:q.material.map,roughness:0.85,metalness:0})}});const bb=new THREE.Box3().setFromObject(m);const sz=bb.getSize(new THREE.Vector3());const s=o.h?o.h/sz.y:size/Math.max(sz.x,sz.z);m.scale.setScalar(s);
 const bb2=new THREE.Box3().setFromObject(m);const c=bb2.getCenter(new THREE.Vector3());m.position.set(-c.x,-bb2.min.y,-c.z);const p=new THREE.Group();p.add(m);p.position.set(x,(o.y??groundY(x,z))+(o.dy||0),z);p.rotation.y=ry;scene.add(p);
 m.traverse(q=>{if(q.isMesh){q.castShadow=true;q.receiveShadow=true;q.frustumCulled=false}});
 if(g.animations.length){const mx=new THREE.AnimationMixer(m);const cl=g.animations.find(a=>a.name===(o.anim||'idle'))||g.animations[0];mx.clipAction(cl).play();mx.setTime(Math.random()*3);mixers.push(mx)}return p})}
const pend=[];const P=(...a)=>pend.push(place(...a));
const SIGNS=[];
P('japanese-village-gate',0,36,11,0);
P('japanese-yagura-watchtower',-12,40,6,0.4);
// lado izquierdo (miran a la plaza)
P('japanese-noren-shopfront',-26,8,10,Math.PI/2);       SIGNS.push([-20.5,8,Math.PI/2,'Mostrador de Misiones']);
P('japanese-machiya-townhouse',-27,-5,11,Math.PI/2);    SIGNS.push([-20.5,-5,Math.PI/2,'Armería']);
P('v-machiya-townhouse',-27,-17,10,Math.PI/2);          SIGNS.push([-20.5,-16,Math.PI/2,'Mercader de Materiales']);
// lado derecho
P('japanese-market-stall',24,10,8,-Math.PI/2);          SIGNS.push([20,13.5,-Math.PI/2,'Tienda de Objetos']);
P('japanese-barrel-stack',25,15,2.6,-1.2);P('japanese-barrel-stack',24.5,5,2.2,0.7);
P('kura-storehouse',28,-2,10,-Math.PI/2);               SIGNS.push([21,-2,-Math.PI/2,'Herrería']);
P('japanese-pottery-kiln',24,-9.5,6,-Math.PI/2);
P('japanese-tea-house',27,-16,10,-Math.PI/2);           SIGNS.push([21,-16,-Math.PI/2,'Cocina Felyne']);
// frente (junto a la entrada)
P('v-public-bathhouse',-16,24,13,Math.PI);              SIGNS.push([-13,17.5,Math.PI,'Posada y Termas']);
P('v-thatched-farmhouse',16,24,12,Math.PI);             SIGNS.push([13,17.5,Math.PI,'Granja']);
// fondo de la plaza
P('japanese-village-well',-9,-12,2.6,0.3);
// puestos en la plaza
P('japanese-market-stall',-9,4,6,Math.PI/2+0.2);   SIGNS.push([-6.5,7.5,Math.PI/2,'Puesto de Pociones']);
P('japanese-market-stall',9,4,6,-Math.PI/2-0.2);   SIGNS.push([6.5,7.5,-Math.PI/2,'Intercambio']);
P('japanese-barrel-stack',-10,-1,2.2,0.4);P('japanese-barrel-stack',10.5,-1,2.2,2);
P('v-castle-turret',-27,-29,9,Math.PI/2);
P('v-garden-gazebo',10,-17,5.5,-0.4);                   SIGNS.push([10,-12.8,0,'Jefa de la Aldea']);
// terraza 1
P('v-temple-hall',0,-42,16,0);                          SIGNS.push([0,-33,0,'Sala del Gremio']);
P('japanese-house',-23,-40,13,0.45);                    SIGNS.push([-19,-31.5,0.3,'Casa del Cazador']);
P('japanese-minka-farmhouse',23,-41,12,-0.45);          SIGNS.push([19,-32,-0.3,'Campo de Entrenamiento']);
// terraza 2
P('v-shinto-shrine',2,-74,10,0);P('v-five-story-pagoda',20,-72,7,-0.3);
P('sakura-tree-large',-30,30,10,0.5);P('sakura-tree-large',30,30,10,2);
// personajes
P('t-recep',-20,6,0,Math.PI/2,{h:1.65,y:0,arms:[0.1,0.8,1.15]});
P('cozy-villager-market-vendor',20.5,9.5,0,-Math.PI/2,{h:1.7,y:0});
P('cozy-villager-blacksmith',21.5,-6,0,-Math.PI/2+0.4,{h:1.85,y:0});
P('t-jefa',10,-17.3,0,0.2,{h:1.75,y:groundY(10,-17)+0.35,arms:[0.11,0.8,1.0]});
P('kunoichi',-3,3,0,0.4,{h:1.7,y:0,anim:'walk'});
P('t-felyne',20.5,-13,0,-1.4,{h:0.8,y:0});P('t-felyne',19.8,-18,0,-1.8,{h:0.75,y:0});P('t-felyne',-18.5,10.5,0,1.2,{h:0.75,y:0});P('t-felyne',-2,1,0,0.6,{h:0.8,y:0});
P('t-caja',-17.5,-33.5,1.3,0.45,{dy:0});P('t-cama',-27,-33,2.2,0.45);
Promise.allSettled(pend).then(r=>{window.__models=r.filter(x=>x.status==='fulfilled').length;console.log('models',__models,r.filter(x=>x.status!=='fulfilled').map(x=>String(x.reason)).join(';'))});
















// estandartes
function sign(x,z,ry,t){const g=new THREE.Group();for(const sx of[-1,1])box(0.18,3.2,0.18,mDark,sx*1.4,1.6,0,g);box(3.2,0.14,0.2,mDark,0,3.05,0,g);
 const tx2=cv(512,128,(c,w,h)=>{c.fillStyle='#4a2c18';c.fillRect(0,0,w,h);for(let k=0;k<60;k++){c.strokeStyle='rgba(20,10,5,.25)';c.beginPath();const y=Math.random()*h;c.moveTo(0,y);c.lineTo(w,y+Math.random()*6-3);c.stroke()}c.strokeStyle='#c9a24a';c.lineWidth=6;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#f3e2b0';let fs=58;c.font='bold '+fs+'px Georgia,serif';while(c.measureText(t).width>w-40){fs-=4;c.font='bold '+fs+'px Georgia,serif'}c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,h/2+3)});
 const b=new THREE.Mesh(new THREE.BoxGeometry(2.8,0.75,0.08),[mDark,mDark,mDark,mDark,new THREE.MeshStandardMaterial({map:tx2,roughness:0.8}),new THREE.MeshStandardMaterial({map:tx2,roughness:0.8})]);b.position.y=2.45;g.add(b);
 g.position.set(x,groundY(x,z),z);g.rotation.y=ry;scene.add(sh(g))}
SIGNS.forEach(a=>sign(...a));
for(const [x,z] of[[-19,15],[19,16],[-21,0],[21,4],[-21,-11],[21,-11],[-6,-18],[4,-19],[-4,15],[4,15]])lampPost(x,z);
const FOOT=[[-9,4,3],[9,4,3],[-26,8,6],[-27,-5,6],[-27,-17,6],[24,10,5],[28,-2,6],[24,-9.5,4],[27,-16,6],[-16,24,8],[16,24,7],[10,-17,3.5],[0,-42,10],[-23,-40,8],[23,-41,8],[2,-74,7],[20,-72,5],[0,36,4],[-12,40,4]];
// ---- árboles: cerezos en la aldea, pinos en la montaña
const trees=[];function tree(p,x,z,seed,s,pink){const t=new EZTree();t.loadPreset(p);t.options.seed=seed;if(pink){t.options.leaves.size*=0.8}t.generate();if(pink)t.traverse(o=>{if(o.isMesh&&o.material&&o.material.alphaTest>0){const m=o.material.clone();m.color.set(0xffffff);m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(1.,.62,.74),vec3(1.,.86,.9),clamp(lu*2.5,0.,1.))*(0.55+lu*1.6);')};o.material=m}});t.position.set(x,groundY(x,z)-0.3,z);t.scale.setScalar(s);t.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(t);trees.push(t)}
const SAK=0xffb3c8;[[-6,-6,3,0.3],[-33,12,5,0.3],[33,-8,7,0.3],[-33,-26,9,0.28],[34,-30,11,0.28],[-14,-55,13,0.28],[14,-58,15,0.28],[-12,50,17,0.26],[12,52,19,0.26],[-30,-46,21,0.3]].forEach(([x,z,s,k])=>tree('Oak Medium',x,z,s,k,SAK));
for(let i=0;i<70;i++){const a=i/70*Math.PI*2,r=75+(i%5)*14;const X=Math.cos(a)*r,Z=Math.sin(a)*r*1.1-15;if(Math.abs(X)<8&&Z>40)continue;tree(i%4?'Pine Large':'Pine Medium',X,Z,50+i,0.42+(i%3)*0.05)}
for(let i=0;i<24;i++){const s=i%2?1:-1,z=60-i*5.5;tree(i%3?'Pine Medium':'Ash Medium',s*rnd(36,46),z,80+i,0.33)}
// ---- hierba 3D (EZGrass) fuera del empedrado y edificios
window.__grR=165;window.__flR=150;window.__gy=(x,z)=>groundY(x*0.35,z*0.35)/0.35;
window.__skip=(x,z)=>{const X=x*0.35,Z=z*0.35;if(pave(X,Z)<1.2)return true;for(const f of FOOT)if(Math.hypot(X-f[0],Z-f[1])<f[2])return true;const g=groundY(X,Z);if(Math.abs(groundY(X+1,Z)-g)+Math.abs(groundY(X,Z+1)-g)>1.2)return true;if(Math.abs(Z+25.5)<1.6||Math.abs(Z+53.5)<1.6)return true;return Math.hypot(X+30,Z+61)<8.5};
window.__ezLoad=n=>new GLTFLoader().loadAsync('ez/'+n+'.glb');
const go=new EZGrassOptions();go.instanceCount=MOB?16000:40000;go.maxInstanceCount=MOB?16000:40000;go.flowerCount=90;go.size={x:3.2,y:1.6,z:3.2};go.sizeVariation={x:1,y:0.8,z:1};go.patchiness=0.97;
const grass=new EZGrass(go);window.G=grass;grass.scale.setScalar(0.35);scene.add(grass);
// ---- rocas grandes en las laderas
{const dl=new DRACOLoader();dl.setDecoderPath('draco/');const gl=new GLTFLoader();gl.setDRACOLoader(dl);
 const spots=[];for(let i=0;i<46;i++){const a=i/46*Math.PI*2+0.2,r=62+(i%4)*9;spots.push([Math.cos(a)*r*0.95,Math.sin(a)*r*1.15-12,2.2+(i%5)*0.7,i])}
 for(let i=0;i<14;i++){const sx=i%2?1:-1;spots.push([sx*(38+(i%3)*3),40-i*7,1.4+(i%3)*0.5,100+i])}
 spots.forEach(([x,z,s,i])=>{if(Math.abs(x)<10&&z>30)return;gl.load('ez/rock'+(1+i%3)+'.glb',g=>{const m=g.scene;m.scale.setScalar(s);m.position.set(x,groundY(x,z)-s*0.6,z);m.rotation.set((i%3)*0.4,i*2.3,(i%2)*0.3);m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});scene.add(m)})})}
// ---- personajes sencillos (provisionales): jefa con sombrilla roja, felynes
function chief(x,z,ry){const y=groundY(x,z);const g=new THREE.Group();box(2.6,0.5,0.9,mPlank,0,0.8,0,g);for(const s of[-1,1])box(0.2,0.6,0.7,mDark,s*1.1,0.3,0,g);
 const kim=new THREE.Mesh(new THREE.ConeGeometry(0.55,1.3,16),M({color:'#c94b6a'}));kim.position.set(0,1.65,0);g.add(kim);box(0.9,0.18,0.5,M({color:'#e8c35a'}),0,1.55,0,g);
 const hd=new THREE.Mesh(new THREE.SphereGeometry(0.28,16,12),M({color:'#f1d2b4'}));hd.position.y=2.5;g.add(hd);const hr=new THREE.Mesh(new THREE.SphereGeometry(0.3,16,12,0,6.3,0,1.7),M({color:'#2a1a14'}));hr.position.y=2.55;g.add(hr);const bun=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8),M({color:'#2a1a14'}));bun.position.set(0,2.85,-0.1);g.add(bun);
 box(0.08,3.6,0.08,mDark,0.7,1.8,0.2,g);const um=new THREE.Mesh(new THREE.ConeGeometry(2.3,0.8,24,1,true),M({color:'#c3271f',side:THREE.DoubleSide,roughness:0.7}));um.position.set(0.7,3.7,0.2);g.add(um);
 box(1.3,0.6,0.9,M({color:'#b9433a'}),0,0.3,1.2,g);g.position.set(x,y,z);g.rotation.y=ry;scene.add(sh(g))}

function felyne(x,z,ry,col,s=1){const y=groundY(x,z);const g=new THREE.Group();const mc=M({color:col});const b=new THREE.Mesh(new THREE.SphereGeometry(0.28,14,10),mc);b.scale.set(1,1.2,0.9);b.position.y=0.36;g.add(b);
 const h=new THREE.Mesh(new THREE.SphereGeometry(0.3,16,12),mc);h.position.y=0.88;g.add(h);for(const sx of[-1,1]){const e=new THREE.Mesh(new THREE.ConeGeometry(0.11,0.24,8),mc);e.position.set(sx*0.17,1.15,0);e.rotation.z=-sx*0.3;g.add(e);const ey=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),mBlack);ey.position.set(sx*0.1,0.92,0.26);g.add(ey)}
 const tl=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.03,0.6,6),mc);tl.position.set(0,0.5,-0.3);tl.rotation.x=-0.8;g.add(tl);const ap=new THREE.Mesh(new THREE.ConeGeometry(0.3,0.5,12),M({color:'#efe6d0'}));ap.position.set(0,0.42,0.04);g.add(ap);
 g.scale.setScalar(s*1.4);g.position.set(x,y,z);g.rotation.y=ry;scene.add(sh(g));return g}

// ---- partículas: pétalos, humo de herrería, vapor de termas
function glow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.4,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const GT=glow();function pts(n,f,col,size,op=1,add=false){const g=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set(f(i),i*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({map:GT,color:col,size,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));scene.add(m);return m}
const petals=pts(400,()=>{const x=rnd(-35,35),z=rnd(-60,50);return[x,groundY(x,z)+rnd(0.3,10),z]},'#ffc2d4',0.22);
const chW=new THREE.Vector3(25.5,4,-9.5);
const smoke=pts(60,i=>[chW.x+rnd(-.5,.5),chW.y+i*0.25,chW.z+rnd(-.5,.5)],'#9a948c',3.5,0.35);
const steam=pts(160,()=>[rnd(-38,-22),9.6+rnd(0,8),rnd(-66,-56)],'#ffffff',5,0.22);
// termas (agua humeante en la terraza superior)
{const sp=new THREE.Mesh(new THREE.CircleGeometry(7,32),new THREE.MeshStandardMaterial({color:'#7fb8b0',roughness:0.05,metalness:0.2,transparent:true,opacity:0.85}));sp.rotation.x=-Math.PI/2;sp.position.set(-30,groundY(-30,-61)+0.15,-61);scene.add(sp);
 for(let i=0;i<22;i++){const a=i/22*6.283;const r=box(rnd(1,1.8),rnd(0.6,1.2),rnd(1,1.6),mStone,-30+Math.cos(a)*7.3,groundY(-30,-61)+0.3,-61+Math.sin(a)*7.3,scene);r.rotation.y=a;r.castShadow=true}}
const comp=new EffectComposer(R);comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new THREE.Vector2(W,H),0.35,0.5,0.88));comp.addPass(new OutputPass());
window.setCam=(x,y,z,tx,ty,tz)=>{cam.position.set(x,y,z);cam.lookAt(tx,ty,tz)};setCam(0,3.2,50,0,4,-10);
// ---- recorrido libre (vista previa)
let yaw=0,pitch=0.02,px=0,pz=48;const mv={x:0,y:0},keys={};let lt=null,rt=null;
addEventListener('touchstart',e=>{for(const t of e.changedTouches){if(t.clientX<innerWidth/2&&!lt)lt={id:t.identifier,x:t.clientX,y:t.clientY};else if(!rt)rt={id:t.identifier,x:t.clientX,y:t.clientY}}},{passive:true});
addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(lt&&t.identifier===lt.id){mv.x=Math.max(-1,Math.min(1,(t.clientX-lt.x)/60));mv.y=Math.max(-1,Math.min(1,(t.clientY-lt.y)/60))}if(rt&&t.identifier===rt.id){yaw-=(t.clientX-rt.x)*0.006;pitch=Math.max(-0.6,Math.min(0.8,pitch-(t.clientY-rt.y)*0.004));rt.x=t.clientX;rt.y=t.clientY}}},{passive:true});
addEventListener('touchend',e=>{for(const t of e.changedTouches){if(lt&&t.identifier===lt.id){lt=null;mv.x=mv.y=0}if(rt&&t.identifier===rt.id)rt=null}});
addEventListener('keydown',e=>keys[e.code]=1);addEventListener('keyup',e=>keys[e.code]=0);
let md=false;addEventListener('mousedown',()=>md=true);addEventListener('mouseup',()=>md=false);addEventListener('mousemove',e=>{if(md){yaw-=e.movementX*0.005;pitch=Math.max(-0.6,Math.min(0.8,pitch-e.movementY*0.004))}});
window.FREE=false;setTimeout(()=>{if(!window.__shot)FREE=true},1500);
function free(dt){let fx=mv.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),fz=mv.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);const s=7*dt;px+=(Math.cos(yaw)*fx+Math.sin(yaw)*fz)*s;pz+=(-Math.sin(yaw)*fx+Math.cos(yaw)*fz)*s;px=Math.max(-30,Math.min(30,px));pz=Math.max(-75,Math.min(62,pz));
 cam.position.set(px,groundY(px,pz)+1.7,pz);cam.rotation.order='YXZ';cam.rotation.set(pitch,yaw,0)}
let T=0;function loop(){T+=1/30;if(FREE)free(1/30);trees.forEach(t=>t.update&&t.update(T));grass.update(T);
 {const p=petals.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-0.02,x=p.getX(i)+0.03*Math.sin(T+i);if(y<groundY(x,p.getZ(i)))y+=10;p.setXY(i,x,y)}p.needsUpdate=true}
 {const p=smoke.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)+0.04;if(y>chW.y+15)y=chW.y;p.setXY(i,chW.x+(y-chW.y)*0.25+Math.sin(T+i)*0.3,y)}p.needsUpdate=true}
 {const p=steam.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)+0.03;if(y>18)y=9.6;p.setY(i,y)}p.needsUpdate=true}
 mixers.forEach(m=>m.update(1/30));lanterns.forEach((l,i)=>l.rotation.z=Math.sin(T*1.3+i)*0.05);comp.render();requestAnimationFrame(loop)}loop();
setTimeout(()=>window.__ready=1,15000);
