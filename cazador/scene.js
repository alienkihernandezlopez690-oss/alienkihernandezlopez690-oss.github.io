// Hunting field scene (mobile-oriented) — preview
const W=innerWidth,H=innerHeight;
const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.setSize(W,H);
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;document.body.appendChild(R.domElement);
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(55,W/H,0.1,900);
scene.fog=new THREE.Fog('#c8d3df',70,380);
const TL=new THREE.TextureLoader();const tx=(f,srgb)=>{const t=TL.load('tex/'+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
// ---- noise
function hash(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi;const u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z){let s=0,a=1,f=1,n=0;for(let i=0;i<5;i++){s+=vnoise(x*f,z*f)*a;n+=a;a*=0.5;f*=2.03}return s/n}
// ---- terrain height: flat-ish arena, rolling hills, cliff ring
const RIVER=(x)=>-38+10*Math.sin(x/28);
function groundY(x,z){const r=Math.hypot(x,z*0.85),ang=Math.atan2(z,x);let h=(fbm(x*0.02,z*0.02)-0.5)*5+(fbm(x*0.08,z*0.08)-0.5)*1.0;
 const edge=78+22*fbm(Math.cos(ang)*2+5,Math.sin(ang)*2+5)+8*Math.sin(ang*5);const ring=Math.max(0,(r-edge)/10);
 const cl=Math.min(ring,1);const ridge=1-Math.abs(fbm(x*0.045,z*0.045)*2-1);
 h+=cl*cl*(3-2*cl)*(14+16*fbm(x*0.03+3,z*0.03))+ (ring>1?(ring-1)*3:0) + cl*ridge*6 + cl*(1-cl*0.5)*((fbm(x*0.22,z*0.22)-0.5)*12+Math.floor(fbm(x*0.06,z*0.06)*6)*1.6);
 const dr=Math.abs(z-RIVER(x));if(dr<9)h-=(1-dr/9)*(1-dr/9)*3.2;return h}
window.groundY=groundY;
function terrainMat(){const m=new THREE.MeshStandardMaterial({roughness:0.95});const T={g:tx('Grass004_Color.jpg',1),gn:tx('Grass004_NormalGL.jpg'),r:tx('Rock030_Color.jpg',1),rn:tx('Rock030_NormalGL.jpg'),d:tx('Ground037_Color.jpg',1)};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tG:{value:T.g},tR:{value:T.r},tD:{value:T.d},tGN:{value:T.gn},tRN:{value:T.rn}});
  sh.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='uniform sampler2D tG,tR,tD,tGN,tRN;varying vec3 vWP;varying vec3 vWN;\nfloat h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec3 n=normalize(vWN);vec3 b=pow(abs(n),vec3(4.));b/=b.x+b.y+b.z;float s=0.18;
   vec3 rock=(texture2D(tR,vWP.zy*0.12).rgb*b.x+texture2D(tR,vWP.xz*0.12).rgb*b.y+texture2D(tR,vWP.xy*0.12).rgb*b.z)*0.6+(texture2D(tR,vWP.zy*0.03).rgb*b.x+texture2D(tR,vWP.xz*0.03).rgb*b.y+texture2D(tR,vWP.xy*0.03).rgb*b.z)*0.4;rock*=0.7+0.5*vn(vWP.xy*0.15+vWP.zy*0.1);float st=sin(vWP.y*0.9+vn(vWP.xz*0.08)*6.);rock*=0.78+0.22*st;rock*=mix(0.55,1.0,smoothstep(-0.6,0.4,n.y));
   vec3 gr=mix(texture2D(tG,vWP.xz*s).rgb,texture2D(tG,vWP.xz*s*0.23).rgb,0.5);
   vec3 di=texture2D(tD,vWP.xz*s*0.7).rgb;
   float slope=smoothstep(0.62,0.82,n.y);float nz=vn(vWP.xz*0.06)+0.5*vn(vWP.xz*0.2);
   vec3 col=mix(gr*vec3(0.5,0.62,0.34),di*0.9,smoothstep(0.98,1.2,nz));
   col=mix(rock*vec3(1.05,1.0,0.95),col,slope);
   col*=0.85+0.3*vn(vWP.xz*0.5);
   diffuseColor.rgb*=col;`)};return m}
const TS=420,TN=260;const tg=new THREE.PlaneGeometry(TS,TS,TN,TN);tg.rotateX(-Math.PI/2);{const p=tg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,groundY(p.getX(i),p.getZ(i)))}tg.computeVertexNormals();
const terrain=new THREE.Mesh(tg,terrainMat());terrain.receiveShadow=true;scene.add(terrain);window.TER=terrain;
// ---- sky + light
const sun=new THREE.DirectionalLight('#ffd9a8',3.2);sun.position.set(70,55,30);sun.castShadow=true;sun.shadow.mapSize.set(/Android|iPhone/i.test(navigator.userAgent)?1024:2048,/Android|iPhone/i.test(navigator.userAgent)?1024:2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:300});sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.03;scene.add(sun);scene.add(sun.target);
scene.add(new THREE.HemisphereLight('#cfe0ff','#5b5136',0.9));
new RGBELoader().load('tex/sky.hdr',t=>{t.mapping=THREE.EquirectangularReflectionMapping;scene.environment=t;scene.background=t;scene.backgroundBlurriness=0.0;scene.environmentIntensity=0.7});
// ---- river
const water=new Water(new THREE.PlaneGeometry(420,18,60,2),{textureWidth:512,textureHeight:512,waterNormals:tx('waternormals.jpg'),sunDirection:sun.position.clone().normalize(),sunColor:0xfff0d8,waterColor:0x2a6f7f,distortionScale:2.2,fog:true});
water.rotation.x=-Math.PI/2;water.position.y=-2.2;{const p=water.geometry.attributes.position;for(let i=0;i<p.count;i++){p.setY(i,p.getY(i)-RIVER(p.getX(i)))}}
// plane rotated: local y -> world -z ; shift so center follows river
water.geometry.attributes.position.needsUpdate=true;scene.add(water);
// ---- vegetation
window.__grR=230;window.__flR=200;window.__gy=(x,z)=>groundY(x*0.35,z*0.35)/0.35;
window.__skip=(x,z)=>{const X=x*0.35,Z=z*0.35;const gy=groundY(X,Z);if(gy>5)return true;return Math.abs(Z-RIVER(X))<7};
window.__ezLoad=n=>new GLTFLoader().loadAsync('ez/'+n+'.glb');
const go=new EZGrassOptions();go.instanceCount=/Android|iPhone/i.test(navigator.userAgent)?14000:30000;go.maxInstanceCount=30000;go.flowerCount=70;go.size={x:3.0,y:1.35,z:3.0};go.sizeVariation={x:1,y:0.8,z:1};go.patchiness=0.85;
const grass=new EZGrass(go);window.G=grass;grass.scale.setScalar(0.35);scene.add(grass);
const trees=[];function tree(p,x,z,seed,s){const t=new EZTree();t.loadPreset(p);t.options.seed=seed;t.generate();t.position.set(x,groundY(x,z)-0.3,z);t.scale.setScalar(s||0.3);t.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(t);trees.push(t)}
const ring=[['Oak Large',-58,-20,3],['Ash Large',62,-30,7],['Pine Large',-75,35,9],['Oak Medium',48,40,11],['Pine Large',85,10,13],['Ash Medium',-40,62,17],['Oak Large',20,-75,19],['Pine Medium',-88,-55,23],['Pine Large',30,85,29],['Oak Medium',-20,88,31]];
ring.forEach(([p,x,z,s])=>groundY(x,z)<6&&tree(p,x,z,s,p.includes('Pine')?0.4:0.32));
for(let i=0;i<60;i++){const a=i/60*Math.PI*2,r=96+(i%4)*12;const X=Math.cos(a)*r,Z=Math.sin(a)*r*1.15;if(Math.abs(groundY(X+2,Z)-groundY(X-2,Z))>4)continue;tree(['Pine Large','Pine Medium','Oak Large'][i%3],X,Z,40+i,0.45)}
// rocks
{const dl=new DRACOLoader();dl.setDecoderPath('draco/');const gl=new GLTFLoader();gl.setDRACOLoader(dl);
 [['rock1',-14,-14,2.2],['rock2',16,-20,3.2],['rock3',-30,6,4],['rock1',34,18,5],['rock2',-8,30,1.6],['rock3',22,-48,6],['rock1',-46,-36,7]].forEach(([n,x,z,s],i)=>gl.load('ez/'+n+'.glb',g=>{const m=g.scene;m.scale.setScalar(s*0.09);m.position.set(x,groundY(x,z)-0.2,z);m.rotation.y=i*1.7;m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});scene.add(m)}))}
{const dl=new DRACOLoader();dl.setDecoderPath('draco/');const gl=new GLTFLoader();gl.setDRACOLoader(dl);
 for(let i=0;i<40;i++){const a=i/40*Math.PI*2+0.3,r=80+ (i%3)*7;const x=Math.cos(a)*r,z=Math.sin(a)*r*1.12;gl.load('ez/rock'+(1+i%3)+'.glb',g=>{const m=g.scene;if(groundY(x,z)>4)return;m.scale.setScalar(1.6+(i%4)*0.6);m.position.set(x,groundY(x,z)-1,z);m.rotation.set((i%3)*0.4,i*2.3,(i%2)*0.3);m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setRGB(0.85,0.82,0.78)}});m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});scene.add(m)})}}
// ---- particles: pollen + embers
function glow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.35,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const GT=glow();function pts(n,f,col,size){const g=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set(f(i),i*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({map:GT,color:col,size,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(m);return m}
pts(500,()=>{const x=(Math.random()-0.5)*120,z=(Math.random()-0.5)*120;return[x,groundY(x,z)+0.5+Math.random()*8,z]},'#fff4c0',0.25);
// ---- monster
window.MON=null;
new GLTFLoader().load('wyvern.glb',g=>{let mesh;g.scene.traverse(o=>{if(o.isMesh)mesh=o});mesh.material.roughness=0.7;mesh.material.color.setRGB(1.7,1.5,1.4);mesh.material.envMapIntensity=0.8;const sm=rigWyvern(mesh);const root=new THREE.Group();root.add(sm);sm.scale.setScalar(13);
 root.position.set(0,0,-8);root.position.y=groundY(0,-8)+0.23*13-0.1;root.rotation.y=1.25;scene.add(root);MON={root,sm};
 window.__mon=true});
const comp=new EffectComposer(R);comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new THREE.Vector2(W,H),0.25,0.4,0.92));comp.addPass(new OutputPass());
window.setCam=(x,y,z,tx,ty,tz)=>{cam.position.set(x,y,z);cam.lookAt(tx,ty,tz)};setCam(6,3.2,12,-1,4.5,-8);
// --- free look (preview): left half drag = walk, right half drag = look; mouse/keys on PC
const isMob=/Android|iPhone|iPad/i.test(navigator.userAgent);
let yaw=0.6,pitch=0.05,px=8,pz=10;const mv={x:0,y:0},keys={};let lt=null,rt=null;
addEventListener('touchstart',e=>{for(const t of e.changedTouches){if(t.clientX<innerWidth/2&&!lt)lt={id:t.identifier,x:t.clientX,y:t.clientY};else if(!rt)rt={id:t.identifier,x:t.clientX,y:t.clientY}}},{passive:true});
addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(lt&&t.identifier===lt.id){mv.x=Math.max(-1,Math.min(1,(t.clientX-lt.x)/60));mv.y=Math.max(-1,Math.min(1,(t.clientY-lt.y)/60))}if(rt&&t.identifier===rt.id){yaw-=(t.clientX-rt.x)*0.006;pitch=Math.max(-0.6,Math.min(0.8,pitch-(t.clientY-rt.y)*0.004));rt.x=t.clientX;rt.y=t.clientY}}},{passive:true});
addEventListener('touchend',e=>{for(const t of e.changedTouches){if(lt&&t.identifier===lt.id){lt=null;mv.x=mv.y=0}if(rt&&t.identifier===rt.id)rt=null}});
addEventListener('keydown',e=>keys[e.code]=1);addEventListener('keyup',e=>keys[e.code]=0);
let md=false;addEventListener('mousedown',()=>md=true);addEventListener('mouseup',()=>md=false);addEventListener('mousemove',e=>{if(md){yaw-=e.movementX*0.005;pitch=Math.max(-0.6,Math.min(0.8,pitch-e.movementY*0.004))}});
window.FREE=false;setTimeout(()=>{if(!window.__shot)FREE=true},1500);
function free(dt){let fx=mv.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),fz=mv.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);const s=8*dt;px+=(Math.cos(yaw)*fx+Math.sin(yaw)*fz)*s;pz+=(-Math.sin(yaw)*fx+Math.cos(yaw)*fz)*s;const r=Math.hypot(px,pz);if(r>70){px*=70/r;pz*=70/r}
 cam.position.set(px,groundY(px,pz)+1.7,pz);cam.rotation.set(0,0,0);cam.rotation.order='YXZ';cam.rotation.y=yaw;cam.rotation.x=pitch}
let T=0;window.POSE='roar';let poseT=0;const POSES=['idle','roar','idle','walk','tail','bite'];function loop(){T+=1/30;if(FREE){free(1/30);poseT+=1/30;window.POSE=POSES[Math.floor(poseT/4)%POSES.length]}grass.update(T);trees.forEach(t=>t.update(T));water.material.uniforms.time.value=T*0.5;if(MON){wyvPose(MON.sm,window.POSE,T)}comp.render();requestAnimationFrame(loop)}loop();
setTimeout(()=>window.__ready=1,9000);
