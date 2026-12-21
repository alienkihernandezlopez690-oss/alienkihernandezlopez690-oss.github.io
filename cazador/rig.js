// Auto-rig for TRELLIS wyvern (static mesh -> SkinnedMesh with procedural skeleton)
const WYV_BONES={ // name:[parent, x,y,z] in raw model space (y up, head +z)
 root:[null,0.05,0.0,0.02],
 tail1:['root',0.03,0.0,-0.1], tail2:['tail1',-0.04,-0.03,-0.22], tail3:['tail2',-0.13,-0.06,-0.33], tail4:['tail3',-0.18,-0.08,-0.43], tailE:['tail4',-0.18,-0.06,-0.52],
 spine:['root',0.055,0.04,0.14], chest:['spine',0.055,0.07,0.26], neck:['chest',0.06,0.11,0.35], head:['neck',0.065,0.13,0.42], headE:['head',0.06,0.10,0.52],
 thighL:['root',0.0,0.0,-0.04], shinL:['thighL',0.01,-0.11,-0.02], footL:['shinL',0.013,-0.21,-0.07], toeL:['footL',0.013,-0.23,0.0],
 thighR:['root',0.14,0.0,0.06], shinR:['thighR',0.17,-0.11,0.09], footR:['shinR',0.189,-0.21,0.099], toeR:['footR',0.19,-0.23,0.16],
 armL:['chest',-0.01,0.09,0.26], foreL:['armL',-0.1,-0.02,0.25], handL:['foreL',-0.157,-0.2,0.225], tipL:['foreL',-0.22,0.12,-0.17],
 armR:['chest',0.12,0.09,0.28], foreR:['armR',0.22,-0.02,0.33], handR:['foreR',0.266,-0.2,0.365], tipR:['foreR',0.30,0.12,-0.27]
};
function rigWyvern(mesh){
 const geo=mesh.geometry.clone();geo.computeVertexNormals();
 const names=Object.keys(WYV_BONES),bones={},list=[];
 names.forEach(n=>{const b=new THREE.Bone();b.name=n;bones[n]=b;list.push(b)});
 names.forEach(n=>{const [p,x,y,z]=WYV_BONES[n];const b=bones[n];if(p){const [,px,py,pz]=WYV_BONES[p];b.position.set(x-px,y-py,z-pz);bones[p].add(b)}else b.position.set(x,y,z)});
 // segments: bone -> its children (deform bones = all with children; end bones carry no weight)
 const seg=[];names.forEach((n,i)=>{const [p]=WYV_BONES[n];if(!p)return;const pi=names.indexOf(p);const a=new THREE.Vector3(...WYV_BONES[p].slice(1)),b=new THREE.Vector3(...WYV_BONES[n].slice(1));seg.push({bi:pi,a,b,name:p})});
 const pos=geo.attributes.position,N=pos.count,SI=new Uint16Array(N*4),SW=new Float32Array(N*4),v=new THREE.Vector3(),t=new THREE.Vector3();
 for(let i=0;i<N;i++){v.fromBufferAttribute(pos,i);const best={};
  for(const s of seg){const ab=t.copy(s.b).sub(s.a);const l2=ab.lengthSq();let u=v.clone().sub(s.a).dot(ab)/l2;u=Math.max(0,Math.min(1,u));const q=s.a.clone().addScaledVector(ab,u);let d=v.distanceTo(q);
   // wing membrane belongs to fore/tip chain, legs low
   const w=1/Math.pow(d+0.004,4);best[s.bi]=Math.max(best[s.bi]||0,w)}
  const top=Object.entries(best).sort((a,b)=>b[1]-a[1]).slice(0,4);let sum=top.reduce((a,b)=>a+b[1],0);
  top.forEach(([bi,w],k)=>{SI[i*4+k]=+bi;SW[i*4+k]=w/sum})}
 geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));
 const mat=mesh.material;const sm=new THREE.SkinnedMesh(geo,mat);sm.add(bones.root);sm.bind(new THREE.Skeleton(list));sm.castShadow=true;sm.frustumCulled=false;
 sm.userData.bones=bones;sm.userData.rest={};names.forEach(n=>sm.userData.rest[n]=bones[n].quaternion.clone());return sm}
// procedural poses
function wyvPose(sm,st,t){const B=sm.userData.bones;const e=(n,x,y,z)=>{B[n].rotation.set(x||0,y||0,z||0)};
 for(const n in B)B[n].rotation.set(0,0,0);B.root.position.y=WYV_BONES.root[2];
 const br=Math.sin(t*2)*0.02;e('spine',br,0,0);e('neck',-br*2,0,0);
 const tw=Math.sin(t*1.3)*0.15;e('tail1',0,tw*0.5,0);e('tail2',0,tw,0);e('tail3',0,tw*1.3,0);e('tail4',0,tw*1.5,0);
 if(st==='walk'){const p=t*5;const s=Math.sin(p),c=Math.cos(p);
  e('thighL',s*0.5,0,0);e('shinL',Math.max(0,-c)*0.6,0,0);e('thighR',-s*0.5,0,0);e('shinR',Math.max(0,c)*0.6,0,0);
  e('armL',0,0,-s*0.25);e('foreL',-s*0.3,0,0);e('armR',0,0,-s*0.25);e('foreR',s*0.3,0,0);B.root.position.y+=Math.abs(s)*0.01;e('neck',s*0.08,c*0.1,0)}
 if(st==='roar'){e('chest',-0.35,0,0);e('neck',-0.5,0,0);e('head',-0.3,0,0);e('armL',0,0,0.6);e('armR',0,0,-0.6);e('foreL',0.4,0,0);e('foreR',0.4,0,0);B.root.position.y+=0.03}
 if(st==='bite'){e('chest',0.15,0,0);e('neck',0.5,0,0);e('head',0.2,0,0)}
 if(st==='tail'){const a=Math.sin(t*6)*1.2;e('root',0,a*0.4,0);e('tail1',0,a*0.4,0);e('tail2',0,a*0.5,0);e('tail3',0,a*0.6,0)}}
window.rigWyvern=rigWyvern;window.wyvPose=wyvPose;
