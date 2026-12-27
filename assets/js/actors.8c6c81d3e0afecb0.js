// 署名：Codex（OpenAI）｜2026-12-25｜按需读取项目精细、轻量两档 GLB，驱动角色与群系怪物，复用战斗画布与降级头像。
// 署名：Codex（OpenAI）｜2026-12-25｜沿用勘探员 01 的 GLB 原始作者、模型日期与分件元数据。
// 署名：Codex（OpenAI）｜2026-12-25｜独立战斗层在动画混合后为八名队员和怪物叠加动作，不改变探索或图鉴姿势。
// 署名：Codex（OpenAI）｜2026-12-26｜保护深海首领共享部件，退场时取消占位加载并回收贴图，限制双档 GLB 解码缓存。
(function(root){
'use strict';
const T=root.THREE,models=root.FogModels,cache=new Map(),thumbs={};
// 署名：Codex（OpenAI）｜2026-12-25｜网慢时先画出队员和巡逻怪，肖像和模型均未取得也能辨别敌我。
const miniatures={};
function miniature(id){
 const monster=!!root.FogBeasts?.[id]||/^[MERXL]\d\d$/.test(id),key=monster?'beast':'scout';
 if(miniatures[key])return miniatures[key];
 const canvas=root.document.createElement('canvas');canvas.width=canvas.height=144;
 const c=canvas.getContext('2d'),ink='#261f35';
 function oval(x,y,w,h,color,line=3){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
  if(line){c.lineWidth=line;c.strokeStyle=ink;c.stroke()}
 }
 oval(72,133,42,8,'#16112e65',0);
 for(const k of [-1,1])oval(72+k*15,122,12,10,'#744740');
 if(monster){
  for(const k of [-1,1])oval(72+k*31,42,10,26,'#ffe4b2');
  oval(72,81,51,44,'#af434d');oval(72,75,47,38,'#ed7958',0);
  oval(72,82,36,21,ink);
  for(const k of [-1,1])oval(72+k*13,83,5,9,'#ffdf77',0)
 }else{
  for(const k of [-1,1])oval(72+k*27,96,9,15,'#f6b42f');
  oval(72,95,25,22,'#f6b42f');oval(72,82,29,9,'#38bdab');
  oval(72,49,44,39,'#58303b');oval(72,57,37,25,'#ffd19c');
  for(const k of [-1,1])oval(72+k*14,59,4,7,ink,0);
  for(let k=-2;k<=2;k++)oval(72+k*16,29+Math.abs(k)*4,12,12,'#58303b',0)
 }
 return miniatures[key]=canvas
}
function thumb(id){
 if(!root.FogPortraits[id])return null;
 if(!thumbs[id]){const pic=new Image();pic.src=root.FogPortraits[id];thumbs[id]=pic}
 return thumbs[id].naturalWidth?thumbs[id]:root.FogPages?miniature(id):null
}
function portrait(c,id,x,y,w){
 const pic=thumb(id);if(!pic)return false;
 c.save();c.beginPath();c.arc(x,y,w/2,0,2*Math.PI);c.clip();
 c.fillStyle='#282336';c.fillRect(x-w/2,y-w/2,w,w);c.drawImage(pic,x-w/2,y-w/2,w,w);c.restore();return true
}
// 本项目的 GLB 为单缓冲、带索引的顶点色分件模型。姿势与动作时间独立，几何可跨模型实例共享。
// 署名：Codex（OpenAI）｜2026-12-25｜按需解压八地怪物，在探索、图鉴和试炼之间共享几何与动作。
const pending=new Map();
// 两档共 160 份，解压约 56 MiB。按物种和精度共用 12 个 LRU 位置，最重组合不足 10 MiB。
const CACHE_LIMIT=12;
function cached(key){
 const asset=cache.get(key);
 if(asset){cache.delete(key);cache.set(key,asset)}
 return asset
}
function freeAsset(asset){
 for(const geometry of asset.meshes)geometry.dispose();
 asset.mat.dispose()
}
function remember(asset){
 if(cache.size>=CACHE_LIMIT){
  // 优先移除闲置模型。全在用时只移出索引，等最后一个实例退场再释放。
  let oldest;
  for(const entry of cache.values()){
   oldest??=entry;
   if(!entry.users&&!pending.has(entry.key)){oldest=entry;break}
  }
  cache.delete(oldest.key);
  if(!oldest.users&&!pending.has(oldest.key))freeAsset(oldest)
 }
 cache.set(asset.key,asset);
 return asset
}
// 署名：Codex（OpenAI）｜2026-12-25｜网页版按人物与精度加载压缩 GLB。两版共用解压器、并发请求及已解码的几何缓存。
async function loadModel(id,high){
 if(!root.FogPages)return unpack(id,high);
 const response=await root.fetch(models[id][high?1:0],{mode:'same-origin'});
 if(!response.ok)throw Error('模型下载失败 '+id+' ('+response.status+')');
 return new Uint8Array(await response.arrayBuffer())
}
function unpack(id,high){
 const binary=atob(models[id][high?1:0]),bytes=new Uint8Array(binary.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes
}
async function preload(id,high){
 const key=id+(high?'+':'-'),hit=cached(key);
 if(hit)return hit;
 if(pending.has(key))return pending.get(key);
 const task=(async()=>{
  const bytes=await loadModel(id,high);
  if(bytes[0]!==31)return decode(id,high,bytes);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return decode(id,high,new Uint8Array(await new Response(stream).arrayBuffer()))
 })();
 pending.set(key,task);
 try{return await task}finally{pending.delete(key)}
}
function decode(id,high,bytes){
 // 离线队员可同步装配，预载等待期间可能已经有了同一份网格。
 const key=id+(high?'+':'-'),hit=cached(key);
 if(hit)return hit;
 const dv=new DataView(bytes.buffer),len=dv.getUint32(12,true),base=28+len;
 const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
 function array(i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],stride={SCALAR:1,VEC3:3,VEC4:4}[a.type];
  const ArrayType={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  if(!ArrayType||!stride||(v.byteStride&&v.byteStride!==stride*ArrayType.BYTES_PER_ELEMENT))throw Error('模型格式不匹配 '+id);
  return new ArrayType(bytes.buffer,base+(v.byteOffset||0)+(a.byteOffset||0),a.count*stride)
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 const meshes=doc.meshes.map(m=>{
  const p=m.primitives[0],a=p.attributes,g=new T.BufferGeometry();
  for(const [k,i] of [['position',a.POSITION],['normal',a.NORMAL],['color',a.COLOR_0]])g.setAttribute(k,new T.BufferAttribute(array(i),3));
  g.setIndex(new T.BufferAttribute(array(p.indices),1));return g
 });
 const clips=doc.animations.map(anim=>{
  const tracks=anim.channels.map(ch=>{
   const s=anim.samplers[ch.sampler],t=ch.target,k={translation:'position',rotation:'quaternion',scale:'scale'}[t.path];
   const Track=k==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
   return new Track('part'+t.node+'.'+k,array(s.input),array(s.output))
  });
  return new T.AnimationClip(anim.name,-1,tracks)
 });
 return remember({key,users:0,doc,mat,meshes,clips})
}
// 署名：Codex（OpenAI）｜2026-12-25｜三位深海守闸者的程序化立体模型，战场和探索共用网格、材质与关节动作。
let parts;
const deepModel=id=>root.FogDeep?.is(id);
function guardian(id,height,width){
 const {sin,cos,PI}=Math,ta=2*PI;
 const geo=parts??={ell:new T.IcosahedronGeometry(.5,1),gem:new T.OctahedronGeometry(.5),
  block:new T.BoxGeometry(),tube:new T.CylinderGeometry(.5,.5,1,12),
  bell:new T.CylinderGeometry(.34,.55,1,12),tip:new T.ConeGeometry(.5,1,8),
  ring:new T.TorusGeometry(.46,.04,6,28),paint:new Map()};
 const nodes=[],body=new T.Group();body.name=id;
 function group(p,x=0,y=0,z=0,label=''){
  const o=new T.Group();o.position.set(x,y,z);p.add(o);if(label){o.userData.label=label;nodes.push(o)}return o
 }
 function m(p,key,color,x,y,z,sx,sy,sz,rz=0,rx=0,light=false){
  const tag=color+(light?'*':'');
  if(!geo.paint.has(tag)){
   const material=light?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color,flatShading:true});
   geo.paint.set(tag,material)
  }
  const o=new T.Mesh(geo[key],geo.paint.get(tag));o.userData.prefab=true;p.add(o);
  o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,0,rz);return o
 }
 const hull=group(body,0,0,0,'GroundLift');
 const navy=0x1a203c,brass=0xe8a244,gilt=0xffdc80,iron=0x47425c,copper=0xa9513c,fire=0xff701c,cyan=0x63ffef;
 const sides=[-1,1],pivots=[],smoke=[];
 let animate;
 if(id==='furnaceLord'){
  // 肩部高架风箱，双足是分开的活塞，两组拳套沿肩轴挥动。
  const mast=group(hull,0,1.46,0),head=group(mast,0,.52,.24,'Head');
  m(mast,'bell',iron,0,0,0,1.68,1.33,1.5);
  m(mast,'tube',navy,0,-.51,0,1.85,.32,1.65);
  m(mast,'tube',brass,0,-.39,0,1.88,.08,1.68);
  m(mast,'tube',brass,0,.45,0,1.49,.14,1.34);
  m(head,'ell',navy,0,.12,.16,1.23,1.01,1.08);
  m(head,'ell',copper,0,.4,.12,1.42,.78,1.33);
  m(head,'tube',brass,0,.27,.13,1.39,.085,1.37);
  m(head,'gem',gilt,0,.51,.715,.2,.44,.2,0,0,true);
  m(mast,'tube',navy,0,0,.7,.95,.36,.95,0,PI/2);
  m(mast,'ring',brass,0,0,.88,.98,.98,1.15);
  m(mast,'ell',fire,0,0,.855,.81,.81,.22,0,0,true);
  m(mast,'gem',0xffef80,0,-.02,.991,.28,.59,.15,0,0,true);
  for(const d of sides){
   m(head,'gem',0xffd669,d*.233,.057,.673,.34,.18,.13,d*.26,0,true);
   m(mast,'block',navy,d*.211,0,.99,.086,.83,.085);
   const leg=group(hull,.53*d,.95,0);
   m(leg,'tube',iron,0,-.31,0,.55,.64,.51);
   m(leg,'bell',navy,0,-.65,.12,.83,.46,.98);
   m(leg,'tube',brass,0,-.5,.09,.73,.14,.82);
   const arm=group(mast,d*1.01,.38,0);
   m(arm,'ell',copper,0,0,0,.98,.85,.98);
   m(arm,'tube',brass,0,-.064,0,.98,.12,.99);
   m(arm,'bell',navy,0,-.51,0,.73,.75,.71);
   m(arm,'bell',iron,0,-.87,.12,.96,.69,.91);
   m(arm,'tube',fire,0,-.69,.12,.83,.1,.85,0,0,true);
   m(arm,'tube',brass,0,-1.05,.12,.98,.12,.96);
   for(let j=-1;j<=1;j++)m(arm,'block',navy,j*.228,-1.19,.42,.197,.34,.24);
   pivots.push({leg,arm,d});
   const vent=group(mast,.52*d,.53,-.31);vent.rotation.z=d*-.15;
   m(vent,'tube',navy,0,.29,0,.46,1.08,.46);
   m(vent,'bell',brass,0,.75,0,.69,.2,.69);
   m(vent,'tube',fire,0,.864,0,.46,.08,.46,0,0,true);
   for(let j=0;j<3;j++)smoke.push({d,j,o:m(vent,'gem',j===1?fire:gilt,0,.98,0,.12,.21,.12,0,0,true)})
  }
  animate=(t,move,charge,attack)=>{
   const cycle=t*5.1;
   mast.position.y=1.46+Math.abs(sin(cycle))*.073*move+.035*sin(t*1.82);
   mast.rotation.z=.038*sin(cycle)*move;mast.rotation.x=.2*attack-.07*charge;
   for(const {leg,arm,d} of pivots){
    leg.rotation.x=d*.38*move*sin(cycle);
    leg.position.y=.95+Math.max(0,d*cos(cycle))*.13*move;
    arm.rotation.x=-.25-d*.25*move*sin(cycle)-charge*.79-(d===1?1.06:.33)*attack;
    arm.rotation.z=d*(.13+.18*charge)
   }
   for(const {j,d,o} of smoke){
    const v=(t*1.32+j/3+(d+1)*.14)%1;
    o.position.set(.1*sin(t*5+j),.9+v*(.48+.3*charge),0);o.scale.setScalar(.16*(1-v)+.012)
   }
  }
 }else if(id==='clockmaker'){
  // 逆转的黄铜表盘、可读的两根指针、悬空的钟摆。
  const robe=group(hull,0,1.55),head=group(robe,0,.61,.2,'Head');
  m(robe,'bell',0x215b74,0,-.04,0,1.32,1.18,1.24);
  m(robe,'tube',gilt,0,-.59,0,1.43,.09,1.34);
  m(head,'ell',navy,0,.1,0,1.02,.94,.98);
  m(head,'tube',brass,0,.45,0,1.32,.09,1.11);
  m(head,'bell',0x393064,0,.65,0,.92,.45,.95);
  m(head,'tube',gilt,0,.87,0,.69,.072,.74);
  const halo=group(robe,0,.16,-.26);
  m(halo,'ring',brass,0,0,0,2.56,2.56,1.47);
  m(halo,'ring',cyan,0,0,0,2.32,2.32,.6,0,0,true);
  const dial=group(robe,0,-.085,.54);
  m(dial,'tube',0x171541,0,0,0,1.22,.18,1.22,0,PI/2);
  m(dial,'ring',brass,0,0,.105,1.25,1.25,1.8);
  for(let i=0;i<12;i++){
   const a=i*ta/12;
   m(halo,'block',i%3===0?gilt:copper,1.26*sin(a),1.26*cos(a),0,.18,.2,.18,-a);
   m(dial,'block',gilt,.48*sin(a),.48*cos(a),.117,.044,i%3?.075:.146,.06,-a)
  }
  const hand1=group(dial,0,0,.17),hand2=group(dial,0,0,.21);
  m(hand1,'gem',cyan,0,.228,0,.092,.615,.1,0,0,true);
  m(hand2,'gem',0xff7f42,0,.145,0,.139,.46,.1,0,0,true);
  m(dial,'ell',gilt,0,0,.243,.136,.136,.136);
  const pend=group(robe,0,-.52,.4);
  m(pend,'tube',brass,0,-.286,0,.048,.65,.048);
  m(pend,'gem',cyan,0,-.637,0,.267,.37,.267,0,0,true);
  for(const d of sides){
   m(head,'ell',cyan,d*.188,.12,.433,.11,.226,.112,0,0,true);
   m(head,'ring',brass,d*.188,.12,.46,.297,.35,.69);
   const arm=group(robe,d*.83,.085,.11);
   m(arm,'bell',0x234e69,0,-.056,0,.51,.72,.54);
   m(arm,'tube',gilt,0,-.34,0,.536,.108,.536);
   m(arm,'ell',navy,0,-.54,.11,.363,.412,.386);
   m(arm,'gem',d<0?fire:cyan,0,-.76,.196,.182,d<0?.46:.72,.137,0,0,true);
   pivots.push({d,arm})
  }
  animate=(t,move,charge,attack,motion)=>{
   const long=motion?.intent?.name==='长针';
   robe.position.y=1.55+.11*sin(t*2.2);robe.rotation.y=sin(t*1.45)*.13;
   halo.rotation.z=t*.29;hand1.rotation.z=t*.8;hand2.rotation.z=t*.166-1.5;pend.rotation.z=.63*sin(t*3);
   for(const {arm,d} of pivots){
    arm.rotation.z=d*(.36+.17*sin(t*2+d)+charge*.36);
    arm.rotation.x=-.37-((d>0)===long?.85:.11)*charge-1.21*attack
   }
  }
 }else{
  // 海鲸的尾柄、尾叶、胸鳍和呼吸孔独立摆动。背上的灯塔始终朝上。
  const torso=group(hull,0,1.38),head=group(torso,0,0,.18,'Head');
  m(head,'ell',0x254275,0,0,0,2.42,1.95,2.69);
  m(head,'ell',0x7198b2,0,-.232,.085,2.374,1.72,2.61);
  m(head,'ell',0xffe6b8,0,-.447,.102,2.14,1.05,2.47);
  m(head,'ell',navy,0,-.222,.879,1.91,.238,1.14);
  m(head,'ell',0x236984,0,.205,.114,2.41,1.69,2.67);
  const tail=group(torso,0,.096,-.74);
  m(tail,'ell',0x284b7a,0,.06,-.53,1.49,1.27,1.82);
  m(tail,'ell',0x247a98,0,.37,-1.196,.76,.916,1.29,0,.42);
  const spout=group(tail,0,.57,-1.718);
  for(const d of sides){
   m(spout,'ell',0x45bcbd,d*.45,0,0,1.15,.29,.688,d*.29,.16);
   m(head,'ell',navy,d*.859,.076,1.037,.358,.36,.246);
   m(head,'ell',gilt,d*.903,.084,1.13,.16,.19,.138,0,0,true);
   m(head,'ell',0xfff2d6,d*.918,.134,1.19,.07,.074,.058,0,0,true);
   for(let j=0;j<4;j++)m(head,'gem',cyan,d*(1.149-.044*j),.1+j*.088,.281-.279*j,.18,.14,.197,0,0,true);
   const fin=group(torso,d*1.008,-.155,.217);
   m(fin,'ell',0x29639b,.418*d,0,-.236,1.238,.248,1.014,d*-.361,.126);
   m(fin,'ell',0x81e4d2,.83*d,-.16,-.43,.439,.15,.541,d*-.3);
   pivots.push({d,fin});
   for(let j=0;j<3;j++)smoke.push({d,j,o:m(torso,'gem',cyan,0,1,0,.167,.24,.134,0,0,true)})
  }
  const tower=group(torso,0,.941,-.28);
  m(tower,'ell',0x228b87,0,-.049,0,1.312,.369,1.152);
  m(tower,'bell',0xffdfa2,0,.332,0,.544,.65,.573);
  m(tower,'tube',copper,0,.5,0,.488,.131,.537);
  m(tower,'tube',gilt,0,.728,0,.409,.252,.405,0,0,true);
  m(tower,'tip',0xd35547,0,.943,0,.695,.298,.695);
  m(tower,'tube',brass,0,1.155,0,.04,.242,.04);
  m(tower,'block',0xf6544f,.149,1.197,0,.293,.142,.032);
  animate=(t,move,charge,attack)=>{
   const stroke=sin(t*3.3);
   torso.position.y=1.38+.119*sin(t*2.3)-.15*attack;
   torso.rotation.z=.058*stroke;torso.rotation.x=.061*sin(t*2)-.132*charge+.31*attack;
   tail.rotation.x=.31*stroke+.15*charge;spout.rotation.x=.38*sin(t*3.3-.58);
   for(const {d,fin} of pivots)fin.rotation.z=d*(.31*stroke+.19*charge);
   for(const {j,d,o} of smoke){
    const v=(t*1.34+j/3)%1;
    o.position.set(d*v*.56,.96+1.93*v*(1-v)+charge*.384,.621);o.scale.setScalar(.167*(1-v)+.026)
   }
  }
 }
 const bb=new T.Box3().setFromObject(hull,true),sz=bb.getSize(new T.Vector3());
 const scale=Math.min(height/sz.y,width/Math.max(sz.x,sz.z));
 hull.scale.setScalar(scale);hull.position.y=-bb.min.y*scale;
 let time=0;
 function step(dt,move=0,charge=0,attack=0,foe=null){
  time+=dt*(1+.16*move);animate(time,move,charge,attack,foe)
 }
 return {id,body,nodes,actions:{},step}
}
// Three 的 removed 不冒泡。探索移除的是 foe 或 hero，战斗和图鉴直接移除 body。
function watchRemoval(body,dispose){
 const chain=[];
 let top=body;
 function attach(){
  top.removeEventListener('added',attach);
  while(!top.isScene){
   if(!top.parent){top.addEventListener('added',attach);break}
   chain.push(top);top.addEventListener('removed',dispose);top=top.parent
  }
 }
 attach();
 return ()=>{
  top.removeEventListener('added',attach);
  for(const node of chain)node.removeEventListener('removed',dispose);
  chain.length=0;top=null
 }
}
function actor(id,high,height,width=Infinity){
 if(deepModel(id))return guardian(id,height,width);
 const body=new T.Group(),unit={id,body,step(){},actions:{},nodes:[],dispose};
 body.name=id;
 let badge,asset,model;
 const unwatch=watchRemoval(body,dispose);
 function showBadge(map){
  map.colorSpace=T.SRGBColorSpace;
  badge=new T.Sprite(new T.SpriteMaterial({map,transparent:true}));
  badge.material.addEventListener('dispose',retireBadge);
  badge.addEventListener('removed',dispose);
  badge.scale.set(height,height,1);badge.position.y=height/2;body.add(badge)
 }
 function dropBadge(retiring=false){
  if(!badge)return;
  const sprite=badge,material=sprite.material;
  badge=null;
  sprite.removeEventListener('removed',dispose);
  material.removeEventListener('dispose',retireBadge);
  material.map?.dispose();material.map=null;
  // world.retire 正在遍历子树和销毁材质，不能在遍历中改 children 或重复销毁。
  if(retiring){
   sprite.visible=false;
   Promise.resolve().then(()=>sprite.removeFromParent())
  }else{
   sprite.removeFromParent();material.dispose()
  }
 }
 function retireBadge(){dropBadge(true);dispose()}
 function dispose(){
  if(unit.aborted)return;
  unit.aborted=true;unit.loading=false;unit.step=()=>{};
  unwatch();dropBadge();
  if(!asset)return;
  model.removeFromParent();
  unit.nodes=[];unit.actions={};unit.parts?.clear();unit.stagePose?.clear();
  if(--asset.users===0&&cache.get(asset.key)!==asset)freeAsset(asset);
  asset=model=null
 }
 function mount(data){
  if(unit.aborted)return;
  dropBadge();
  if(unit.aborted)return;
  const live=instantiate(data,height,width);
  asset=data;asset.users++;model=live.model;
  Object.assign(unit,{step:live.step,actions:live.actions,nodes:live.nodes,loading:false});
  body.add(model)
 }
 const hit=cached(id+(high?'+':'-'));
 if(hit||(!root.FogPages&&!models[id][high?1:0].startsWith('H4sI'))){
  mount(hit||decode(id,high,unpack(id,high)));
  return unit
 }
 unit.loading=true;
 if(!high||root.FogPages){
  const map=root.FogPages?new T.CanvasTexture(thumb(id)):new T.TextureLoader().load(root.FogPortraits[id]);
  showBadge(map);
  if(root.FogPages&&map.image!==thumbs[id])unit.step=()=>{
   if(badge?.material.map!==map||!thumbs[id].naturalWidth)return;
   const portrait=new T.Texture(thumbs[id]);portrait.colorSpace=T.SRGBColorSpace;portrait.needsUpdate=true;
   badge.material.map=portrait;map.dispose();unit.step=()=>{}
  }
 }
 // 只取消本实例。其他场景可能正等同一份下载，直接装配它返回的资源。
 unit.ready=preload(id,high).then(mount).catch(err=>{
  if(unit.aborted)return;
  unit.failed=true;unit.loading=false;dropBadge();
  // 战斗由 paint 绘制肖像。只有仍在探索或基地出场时才需要静态替身，随实例一并释放。
  unit.step=()=>{
   if(unit.aborted||!body.parent||badge)return;
   showBadge(new T.CanvasTexture(thumb(id)||miniature(id)));
   unit.step=()=>{}
  };
  console.warn('模型加载失败，使用肖像',id,err)
 });
 return unit
}
function instantiate({doc,mat,meshes,clips},height,width){
 const nodes=doc.nodes.map((n,i)=>{
  const o=n.mesh==null?new T.Group():new T.Mesh(meshes[n.mesh],mat);
  o.name='part'+i;Object.assign(o.userData,n.extras,{prefab:true,label:n.name});
  if(n.translation)o.position.fromArray(n.translation);
  if(n.rotation)o.quaternion.fromArray(n.rotation);
  if(n.scale)o.scale.fromArray(n.scale);return o
 });
 doc.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[i].add(nodes[j])));
 const model=new T.Group();
 doc.scenes[doc.scene].nodes.forEach(i=>model.add(nodes[i]));
 const mixer=new T.AnimationMixer(model),actions={};
 for(const clip of clips)actions[clip.name]=mixer.clipAction(clip).play().setEffectiveWeight(clip.name==='Idle'?1:0);
 mixer.update(0);
 const box=new T.Box3().setFromObject(model,true),d=box.getSize(new T.Vector3());
 const scale=Math.min(height/d.y,width/Math.max(d.x,d.z));
 model.scale.setScalar(scale);model.position.y=-box.min.y*scale;
 function step(dt,move=0,skill=0){
  const run=actions.Run||actions.Patrol,special=actions.Guard||actions.Skill;
  actions.Idle.setEffectiveWeight((1-move)*(1-skill));
  run.setEffectiveWeight(move*(1-skill));special.setEffectiveWeight(skill);
  mixer.update(dt)
 }
 return {model,step,actions,nodes}
}
function lights(scene){
 const sun=new T.DirectionalLight(0xffefd9,2.15),rim=new T.DirectionalLight(0xb2e5ff,1.28);
 sun.position.set(-4,7,4);rim.position.set(2,4,-5);
 scene.add(sun,rim,new T.HemisphereLight(0xfff4e8,0xc7a5d1,1.72))
}
// 同一个离屏场景覆盖最多四个战斗位置。画面仅在有动作时重绘，独立的主画布继续负责战斗特效。
// 署名：Codex（OpenAI）｜2026-12-25｜按怪物读条驱动分件与双响动作，仅读取战斗实例的状态。
function telegraph(o,f,state,dt){
 const move=f.intent,list=root.FogBeasts[o.id].moves,first=move.name===list?.[f.phase===2?2:0]?.[0];
 // 与图鉴相同的可拆节点。只设置本场角色的节点可见性，不修改共享几何、动画或预览模型。
 if(!o.parts)o.parts=new Map(o.nodes.map(n=>[n.userData.label,n]));
 const show=(name,on)=>{const node=o.parts.get(name);if(node)node.visible=on};
 if(o.id==='M01'){
  show('MalletL',move.hammers===2);show('MalletR',move.hammers>0)
 }else if(o.id==='M03'){
  show('Silk',!!state.foes[move.web]?.silk)
 }else if(o.id==='M06'){
  const weights=first?(state.charge??0):Math.ceil(f.armor/4);
  show('WeightA',weights>=2);show('WeightB',weights>=1)
 }else if(o.id==='M08'){
  show('DoorR',!move.broken);show('DoorL',!move.broken)
 }else if(o.id==='M09'){
  show('FirShot',first&&!move.used)
 }else if(o.id==='M15'){
  show('Lasso',first&&move.mark!=null)
 }else if(o.id==='M19'){
  show('KilnBrick-1',first&&move.mark!=null);show('KilnBrick1',first&&move.mark!=null)
 }else if(o.id==='M22'){
  show('ReflectedRay',first||move.effect==='special')
 }else if(o.id==='M28'){
  show('DownL',!move.delayed);show('DownR',!move.delayed)
 }else if(o.id==='M31'){
  show('Dispatch',first&&!move.torn&&move.mark!=null)
 }else if(o.id==='M36'){
  show('LoneStone',first&&!!(state.charge%2))
 }else if(o.id==='M39'){
  show('SquareCoal',first&&state.foes[move.mark]===f)
 }else if(o.id==='L01'&&move.hammers!=null){
  show('HollowDrum-1',move.hammers===2);show('HollowDrum1',move.hammers>0)
 }else if(o.id==='L01'){
  show('HollowDrum-1',true);show('HollowDrum1',true)
 }
 // 首招动画的冲击帧与游戏内倒计时对齐。第二响延续同一段动画，暂停、延时和读档后亦可复现。
 const peak=({M02:1.3,E02:.881,M05:1.36}[o.id]??1.5)+(move.ring===2?1.5:0);
 const skill=o.actions.Skill;
 skill.paused=true;skill.time=Math.max(0,peak-f.left);
 const lead=move.ring===2?1:Math.max(0,Math.min(1,(peak+.4-f.left)/.4));
 o.step(dt,first?0:lead*.85,first?lead:0)
}
let layer;
function stage(){
 if(!document.createElement('canvas').getContext('webgl2'))return null;
 const gl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 gl.setSize(1152,384,false);gl.setClearColor(0,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,2,-2,.1,48);lights(scene);
 camera.position.set(0,2.45,16);camera.lookAt(0,1.42,0);
 const slots=[],out=document.createElement('canvas');out.width=1152;out.height=384;
 const ctx=out.getContext('2d');
 let last=-1;
 // 先记录混合后的姿势。下次更新前原样恢复，避免混合器跳过未变化的轨道后产生累计偏转。
 function stagePose(o,player,fx){
  const {strike=0,hurt=0,fall=0,rise=0,salute=0,cast=0}=fx;
  if(!o.parts)o.parts=new Map(o.nodes.map(n=>[n.userData.label,n]));
  const saved=o.stagePose??=new Map();
  function limb(name,x,y=0,z=0,dy=0){
   const part=name?o.parts.get(name):o.body;
   if(!part)return;
   if(!saved.has(part))saved.set(part,{q:new T.Quaternion(),y:0});
   const pose=saved.get(part);
   pose.q.copy(part.quaternion);pose.y=part.position.y;
   part.rotateY(y);part.rotateX(x);part.rotateZ(z);part.position.y+=dy
  }
  if(player){
   const brace=fall+.24*hurt;
   limb(null,0,-.33*salute-.10*hurt+.19*strike);
   limb('Stride',0,0,0,-.19*brace-.035*strike);
   limb('Torso',.15*strike-.18*hurt+.36*fall-.12*salute,.30*strike-.20*hurt,.08*cast);
   limb('Head',-.12*strike+.23*fall-.08*salute,-.19*strike+.23*cast);
   limb('Arm_R',-.89*strike-.71*salute+.23*fall,.16*strike,-.63*salute-.22*strike);
   limb('Elbow_R',-.30*salute+.20*strike-.12*fall);
   limb('Arm_L',-.54*cast+.31*strike-.39*fall,.12*salute,.23*salute);
   limb('Elbow_L',-.28*cast-.33*fall);
   limb('Leg_R',-.75*brace-.25*strike);
   limb('Knee_R',1.34*brace+.29*strike);
   limb('Boot_R',-.59*brace-.04*strike);
   limb('Leg_L',-.40*brace+.13*strike);
   limb('Knee_L',1.38*brace);
   limb('Boot_L',-.76*brace-.15*strike)
  }else{
   // 绕脚底转向。局部运动让怪物的技能读条和专属分件仍可辨识。
   limb(null,.08*strike-.09*hurt+.13*fall,.30*hurt+.67*fall+.46*rise,.045*strike-.07*fall);
   limb('Head',-.18*hurt+.28*fall);
   limb('GroundLift',0,0,0,-.08*fall)
  }
 }
 function update(t,state){
  const ids=[state.job||'scout',...state.kinds].slice(0,4);
  let refresh=false;
  for(let i=0;i<4;i++){
   const id=ids[i];
   if(slots[i]?.id===id)continue;
   if(slots[i]){scene.remove(slots[i].body);slots[i]=null;refresh=true}
   if(!models[id]&&!deepModel(id))continue;
   const a=slots[i]=deepModel(id)?actor(id,true,2.79,id==='whale'?3.06:2.56):actor(id,true,i?2.18:2.47,2.55);
   a.body.position.x=-4.5+3*i;a.body.rotation.y=i?-.72:.78;
   scene.add(a.body);refresh=true
  }
  if(!refresh&&t-last<1/28)return;
  const dt=Math.min(.08,t-last);last=t;
  slots.forEach((o,i)=>{
   if(!o||o.failed||o.aborted)return;
   if(o.posed){
    for(const [part,pose] of o.stagePose){
     part.quaternion.copy(pose.q);part.position.y=pose.y
    }
    o.posed=false
   }
   const f=state.foes?.[i-1],threat=f?Math.max(0,Math.min(1,(2.5-f.left)*2)):0;
   if(f?.intent&&root.FogBeasts?.[o.id]&&o.actions.Skill)telegraph(o,f,state,dt);
   else o.step(dt,0,i?threat:state.shield?1:.32,state.motion?.[i]?.strike||0,f);
   const fx=state.motion?.[i];
   if(fx&&!o.loading){stagePose(o,!i,fx);o.posed=true}
  });
  gl.render(scene,camera);ctx.clearRect(0,0,out.width,out.height);ctx.drawImage(gl.domElement,0,0)
 }
 function paint(c,id,i){
  if(!slots[i]||slots[i].loading||slots[i].failed||slots[i].aborted||slots[i].id!==id)return false;
  c.drawImage(out,i*288,0,288,384,-145,-331,290,386);return true
 }
 return {update,paint}
}
function prepare(t,state){
 if(layer===undefined){
  try{layer=stage()}catch(e){console.warn('使用战斗肖像',e);layer=null}
 }
 if(layer)layer.update(t,state)
}
function paint(c,id,i){
 if(!models[id]&&!deepModel(id))return false;
 if(layer&&layer.paint(c,id,i))return true;
 if(deepModel(id))return false;
 const w=i?178:206;portrait(c,id,0,-w*.55,w);return true
}
root.FogActors={actor,portrait,lights,prepare,paint,preload};
})(window);
