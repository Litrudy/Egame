// 署名：Codex（OpenAI）｜2026-12-25｜接通八地商摊寻路、停留期限、地图标识及碰撞避让。
/* 署名：Codex（OpenAI）｜2026-12-24｜探索记忆、罗盘小地图、林间拾取物与非 WebGL 导航视图。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜罗盘标出当前任务和方向，钱袋避开任务点，俯视导航图同步任务模型、朝向与人物宝箱比例。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜扩大群系地图，分段保存探索记录，适配罗盘、迷雾、外圈钱袋与俯视人物及宝箱。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜在导航图绘制支路及三类野外发现，罗盘只标出已探索的地点。 */
(function(){
'use strict';
const size=window.FOG_SIDE,half=size/2,colors=['#719c59','#cfb57a','#bf7756','#477e77','#bf9c4f','#6c8991','#6965a8','#a45f4c'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// 每 2 个场景单位留一格记录。每行拆成 30 位一段，避免第 32 格之后的位移回绕。
const cell=2,cols=size/cell,bits=30,stride=Math.ceil(cols/bits),sight=9.2/cell;
const chartIndex=(i,j)=>j*stride+Math.floor(i/bits);
const chartBit=i=>1<<(i%bits);
const seen=(t,i,j)=>!!(t.chart[chartIndex(i,j)]&chartBit(i));
function plotted(t,p){
 return seen(t,Math.floor((p.x-t.x*size+half)/cell),Math.floor((p.z-t.y*size+half)/cell))
}
function mark(t,h){
 const x=(h.x-t.x*size+half)/cell-.5,z=(h.z-t.y*size+half)/cell-.5;
 for(let j=Math.max(0,Math.ceil(z-sight));j<=Math.min(cols-1,z+sight);j++){
   const length=Math.sqrt(Math.max(0,sight**2-(z-j)**2));
   const a=Math.max(0,Math.ceil(x-length)),b=Math.min(cols-1,Math.floor(x+length));
   for(let i=a;i<=b;i++)t.chart[chartIndex(i,j)]|=chartBit(i)
 }
}
function dot(c,x,y,r,color,edge=null){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
 if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
}
function diamond(c,x,y,n,color){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=color;c.strokeStyle='#312038';c.lineWidth=2;
 c.fillRect(-n,-n,n*2,n*2);c.strokeRect(-n,-n,n*2,n*2);c.restore()
}
function sitePin(c,x,y,used){
 if(Math.hypot(x,y)<22)return;
 c.save();c.translate(x,y);c.beginPath();
 for(let j=0;j<10;j++){
   const a=j*Math.PI/5-Math.PI/2,r=j%2?4.5:10.8;
   c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 c.closePath();c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#1f2433';c.stroke();
 c.fillStyle=used?'#78918e':'#74fff2';c.fill();c.restore()
}
const violet='#e1a0ff';
function available(t,i){
 const q=t.quest,p=q.points[i];
 if(p.done)return false;
 if(t.polluted&&t.field?.mobs.some(m=>!m.dead))return false;
 if(['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type)){
   if(p.kind==='secret'||p.kind==='warehouse')return !!q.secretReady;
   if(t.cleared&&!['mill','prism','valve'].includes(p.kind))return false;
   if(p.kind==='main')return !!q.mainReady;
   return true
 }
 if(q.type==='tide'){
   const gates=q.gates||{};
   if(p.kind==='wreck')return gates.west&&gates.east;
   if(p.kind==='west'||p.kind==='east')return !!q.gaugeRead;
   if(t.cleared)return false;
   if(p.kind==='beacon')return gates.west||gates.east;
   return true
 }
 return !t.cleared&&(q.type!=='trace'||i===q.progress)
}
function taskPin(c,x,y){
 const d=Math.hypot(x,y);
 c.save();
 if(d<18){
   // 靠近时给玩家箭头加外环，避免盖住箭头。
   c.beginPath();c.arc(0,0,21,0,Math.PI*2);
 }else if(d>117){
   c.translate(117*x/d,117*y/d);c.rotate(Math.atan2(y,x));
   c.beginPath();c.moveTo(-7,-9);c.lineTo(5,0);c.lineTo(-7,9);
 }else{
   diamond(c,x,y,8.7,violet);dot(c,x,y,3.1,'#532b72');c.restore();return
 }
 c.lineJoin='round';c.lineCap='round';c.strokeStyle='#312038';c.lineWidth=9;c.stroke();
 c.strokeStyle=violet;c.lineWidth=5;c.stroke();c.restore()
}
window.createAtlas=function(veil,mini){
 const ctx=veil.getContext('2d'),mc=mini.getContext('2d'),mask=document.createElement('canvas'),fog=mask.getContext('2d');
 let lastKey='',stamp='',tMini=0;
 function ensure(r){
   for(const [i,t] of r.tiles.entries()){
     t.chart??=Array(cols*stride).fill(0);
     if(!t.cache){
       let seed=i;for(const letter of r.seed+'@stow'+i)seed=Math.imul(seed^letter.charCodeAt(0),16777619)>>>0;
       const f=t.field,water=f.tide;
       // 优先落在外圈支路。每一圈先试不同方向，再向内寻找空地，保留读档时原有位置。
       for(let n=0;n<64;n++){
         const dir=(seed+n*5)%16*Math.PI/8;
         const radius=half-6-(((seed>>>5)%4+Math.floor(n/16))%4)*3;
         const dx=Math.round(radius*Math.cos(dir)),dz=Math.round(radius*Math.sin(dir));
         const cache={x:t.x*size+dx,z:t.y*size+dz,taken:false};
         if(water&&(water.z>0?dz>=water.z-water.depth/2-1:dz<=water.z+water.depth/2+1))continue;
         if(f.blocks.some(b=>dist(cache,b)<b.r+1.8)||dist(cache,f.chest)<4||dist(cache,f.gate)<4||f.site&&dist(cache,f.site)<5||f.merchant&&dist(cache,f.merchant)<4||f.door&&dist(cache,f.door)<4)continue;
         if(f.mobs.some(m=>dist(cache,m.home)<5)||t.quest?.points.some(p=>dist(cache,p)<4))continue;
         t.cache=cache;break
       }
     }
   }
   lastKey='';stamp='';tMini=0
 }
 function discover(r,tiles){
   const h=r.hero,key=r.seed+'~'+Math.round(h.x*2)+'/'+Math.round(h.z*2)+'~'+r.tiles.length;
   if(lastKey!==key){
     for(const t of tiles)mark(t,h);
     lastKey=key
   }
   const c=r.tiles[r.pos].cache;
   if(c&&!c.taken&&dist(c,h)<1.25){
     c.taken=true;r.gold+=8;return true
   }
   return false
 }
 function compass(r,tiles){
   const h=r.hero,k=292/size,origin=150,c=mc;
   c.fillStyle='#1c2032';c.fillRect(0,0,300,300);
   c.save(); c.translate(origin,origin);
   const px=x=>(x-h.x)*k,pz=z=>(z-h.z)*k;
   for(const t of tiles){
     const x=px(t.x*size-half),y=pz(t.y*size-half);
     c.save();c.translate(x,y);
     c.fillStyle='#34384e';c.fillRect(0,0,k*size,k*size);
     c.fillStyle=colors[t.biome];
     c.beginPath();
     for(let j=0;j<cols;j++){
       for(let i=0;i<cols;i++)if(seen(t,i,j))c.rect(i*cell*k,j*cell*k,cell*k+.65,cell*k+.65)
     }
     c.fill();c.clip();
     c.fillStyle='#f5d3949c';c.fillRect((half-1)*k,0,2*k,size*k);c.fillRect(0,(half-1)*k,size*k,2*k);
     if(t.field.tide){
       const w=t.field.tide,g=t.quest.gates||{};
       c.fillStyle='#347f91cc';c.fillRect(0,(half+w.z-w.depth/2)*k,size*k,w.depth*k);
       c.fillStyle='#dfc78c';
       if(g.west)c.fillRect((half+w.westX-w.halfWidth)*k,(half+w.z-w.depth/2)*k,w.halfWidth*2*k,w.depth*k);
       if(g.east)c.fillRect((half+w.eastX-w.halfWidth)*k,(half+w.z-w.depth/2)*k,w.halfWidth*2*k,w.depth*k);
       if(g.west&&g.east)c.fillRect(0,(half+w.z-w.depth/2)*k,size*k,w.depth*k);
     }
     for(const b of t.field.blocks){
       dot(c,px(b.x)-x,pz(b.z)-y,b.r*k,b.kind==='tree'?'#224f48':b.kind==='rock'?'#4b4359':'#b4f6e1')
     }
     c.restore();
     c.strokeStyle='#f1cf843b';c.lineWidth=2;c.strokeRect(x,y,k*size,k*size);
     if(t.polluted&&t.field.mobs.some(m=>!m.dead)){c.strokeStyle='#d18aff';c.lineWidth=4;c.strokeRect(x+2,y+2,k*size-4,k*size-4)}
   }
   c.lineWidth=2;c.strokeStyle='#eee4cb20';
   const grid=Math.ceil(origin/(6*k))+1;
   for(let n=-grid;n<=grid;n++){
     const dx=(n*6-h.x%6)*k,dz=(n*6-h.z%6)*k;
     c.beginPath();c.moveTo(dx,-150);c.lineTo(dx,150);c.moveTo(-150,dz);c.lineTo(150,dz);c.stroke()
   }
   for(const [x,y] of [[0,-1],[0,1],[-1,0],[1,0]]){
     const t=r.tiles[r.pos];
     // 署名：Codex（OpenAI）｜2026-12-25｜已开通的出口用青色，尚可驱散的雾墙用金色。
     if(!r.tiles.some(u=>u.x===t.x+x&&u.y===t.y+y)){
       if(r.tiles.at(-1).cleared&&!r.done&&r.tiles.length<=(r.sea?30:12)){
         c.save();c.translate(126*x,126*y);c.rotate(Math.atan2(y,x));c.beginPath();c.moveTo(-6,-8);c.lineTo(4,0);c.lineTo(-6,8);
         c.lineWidth=5;c.strokeStyle='#ffcf5a';c.stroke();c.restore()
       }
       continue
     }
     const a=px(size*t.x+half*x),b=pz(size*t.y+half*y),s=Math.min(1,128/Math.hypot(a,b));
     c.save();c.translate(a*s,b*s);c.rotate(Math.atan2(b,a));c.beginPath();c.moveTo(-6,-8);c.lineTo(4,0);c.lineTo(-6,8);c.lineWidth=5;c.strokeStyle='#80f0d4';c.stroke();c.restore()
   }
   for(const t of tiles){
     const f=t.field;
     if(!t.chest&&plotted(t,f.chest))diamond(c,px(f.chest.x),pz(f.chest.z),6.7,'#ffcf5a');
     if(plotted(t,f.gate))diamond(c,px(f.gate.x),pz(f.gate.z),6,'#68f3dd');
     if(f.door){const p=f.door;diamond(c,px(p.x),pz(p.z),6,'#ffce75');dot(c,px(p.x),pz(p.z),2.4,'#674126')}
     const shop=f.merchant;
     if(shop&&!shop.away&&plotted(t,shop)){
       const u=px(shop.x),v=pz(shop.z);
       dot(c,u,v,7,shop.type==='black'?'#db90ff':'#ffca60','#40243a');
       diamond(c,u,v,2.3,'#ffe8a2')
     }
     if(t.cache&&!t.cache.taken&&plotted(t,t.cache))dot(c,px(t.cache.x),pz(t.cache.z),4.3,'#ffe8a1','#514331');
     if(f.site&&plotted(t,f.site))sitePin(c,px(f.site.x),pz(f.site.z),f.site.used);
     for(const m of f.mobs)if(!m.dead&&(dist(m,h)<=10.25||m.carry&&r.gear?.sight?.step===r.pos&&r.tiles[r.pos]===t)){
       const a=px(m.x),b=pz(m.z);
       if(m.carry&&r.gear?.sight?.step===r.pos&&r.tiles[r.pos]===t){
         const k=Math.min(1,119/Math.max(1,Math.hypot(a,b))),x=k*a,y=k*b;
         const label=window.FogBeasts?.[m.kind]?.name||({moss:'苔团',crab:'潮壳蟹',moth:'引路蛾'})[m.kind];
         diamond(c,x,y,8,'#ffdc77');
         c.save();c.font='bold 15px "Microsoft YaHei",sans-serif';c.lineWidth=4;c.textAlign='center';
         c.strokeStyle='#2e192b';c.fillStyle='#ffecac';
         c.strokeText(label,x,y-11);c.fillText(label,x,y-11);c.restore();continue
       }
       // 署名：Codex（OpenAI）｜2026-12-25｜可和平观察的怪物显示为青色，区分主动追击者。
       if(m.main)diamond(c,a,b,8,'#ff655a');else if(m.wild&&m.passive)dot(c,a,b,6,'#6febda','#163136');else dot(c,a,b,6,'#f24d55','#341827')
     }
   }
   if(r.waypoint){
     c.strokeStyle='#fffcc6';c.lineWidth=2.8;c.setLineDash([5,5]);c.beginPath();c.moveTo(0,0);
     c.lineTo(px(r.waypoint.x),pz(r.waypoint.z));c.stroke();c.setLineDash([])
   }
   c.beginPath();c.arc(0,0,9*k,0,Math.PI*2);c.strokeStyle='#eaffdb66';c.lineWidth=2;c.stroke();
   const here=r.tiles[r.pos];
   if(here.quest)here.quest.points.forEach((p,i)=>{
     if(available(here,i))taskPin(c,px(p.x),pz(p.z))
   });
   // 署名：Codex（OpenAI）｜2026-12-25｜寻金摆锤在罗盘中心用金色指针报方向，不标记未探明的坐标。
   const heading=window.FogRelics?.compass(r);
   if(heading!=null){
     c.save();c.rotate(heading);c.beginPath();
     c.moveTo(39,0);c.lineTo(25,8);c.lineTo(28,0);c.lineTo(25,-8);c.closePath();
     c.lineWidth=4;c.strokeStyle='#5a3721';c.stroke();c.fillStyle='#ffd763';c.fill();c.restore()
   }
   c.rotate(-h.face);c.beginPath();c.moveTo(0,17);c.lineTo(-11,-10);c.lineTo(0,-6);c.lineTo(11,-10);c.closePath();
   c.fillStyle='#fffdee';c.strokeStyle='#382631';c.lineWidth=4;c.stroke();c.fill();
   c.restore()
 }
 function draw(r,world,now){
   const h=r.hero,tiles=r.tiles.filter(t=>Math.abs(t.x*size-h.x)<size+8&&Math.abs(t.y*size-h.z)<size+8);
   const picked=discover(r,tiles);
   const w=veil.clientWidth,H=veil.clientHeight;
   const u=world.unproject(0,0),v=world.unproject(w,H),sx=(v.x-u.x),sz=(v.z-u.z);
   if(!sx||!sz)return picked;
   if(veil.width!==w||veil.height!==H){veil.width=w;veil.height=H;stamp=''}
   const k=[lastKey,w,H,Math.round(10*u.x),Math.round(10*u.z),Math.round(100*sx)].join('|');
   if(k!==stamp){
     stamp=k;
     // 低分辨率的连续雾带覆盖地面，走过的区块只留一层薄雾。
     const mw=112,mh=Math.max(26,Math.min(160,Math.round(112*H/w)));
     if(mask.width!==mw||mask.height!==mh){mask.width=mw;mask.height=mh}
     const data=fog.createImageData(mw,mh),a=data.data;
     let offset=0;
     for(let j=0;j<mh;j++){
       const z=u.z+(j+.5)*sz/mh,dy=(z-h.z)**2,tz=Math.floor((z+half)/size);
       let tx=-999,t=null;
       for(let i=0;i<mw;i++){
         const x=u.x+(i+.5)*sx/mw,ix=Math.floor((x+half)/size);
         if(tx!==ix){tx=ix;t=tiles.find(o=>o.x===tx&&o.y===tz)}
         const n=Math.sin(x*1.36+z*.74)+Math.cos(z*.91-x*.62),d=Math.sqrt((x-h.x)**2+dy)+n*.27;
         const m=Math.min(1,Math.max(0,(d-6.4)/5.6));
         const visible=t&&seen(t,Math.floor((x-size*tx+half)/cell),Math.floor((z-size*tz+half)/cell));
         a[offset++]=90+n*6;a[offset++]=90+n*7;a[offset++]=142+n*8;
         a[offset++]=t?m*m*(3-2*m)*(visible?65:218):225+n*8;
       }
     }
     fog.putImageData(data,0,0)
   }
   ctx.clearRect(0,0,w,H);ctx.drawImage(mask,0,0,w,H);
   for(const t of tiles){
     const treasure=t.cache;
     if(!treasure||treasure.taken||dist(h,treasure)>8.75)continue;
     const {x,y}=world.project(treasure.x,treasure.z,.42);
     const sc=Math.max(6,w/sx*.2);
     ctx.save();ctx.translate(x,y+3*Math.sin(now*.003));
     const gradient=ctx.createRadialGradient(0,0,0,0,0,sc*3.2);
     gradient.addColorStop(0,'#fff7b4f0');gradient.addColorStop(1,'#ffd76700');dot(ctx,0,0,sc*3.2,gradient);
     diamond(ctx,0,0,sc,'#f5ae47');diamond(ctx,0,0,sc*.6,'#ffef98');
     ctx.restore()
   }
   if(now-tMini>70||!tMini){compass(r,tiles);tMini=now}
   return picked
 }
 return {ensure,draw}
};
// 无 WebGL 时依然使用相同的地图、碰撞、AI、迷雾和存档。
function flatTrail(c,trail){
 if(!trail?.length)return;
 c.save();c.lineCap='round';c.lineJoin='round';c.beginPath();
 for(const p of trail)c.lineTo(p.x,p.z);
 c.lineWidth=1.17;c.strokeStyle='#7b503c4a';c.stroke();
  c.setLineDash([1.04,.72,.42,.56]);c.lineWidth=.71;c.strokeStyle='#ffdb927f';c.stroke();c.restore();
  for(const i of [1,Math.floor(trail.length/2)]){
    const p=trail[i];c.save();c.translate(p.x,p.z);c.scale(.1,.1);diamond(c,0,0,4,'#61f2dc');c.restore()
  }
}
function flatSite(c,p){
 const {kind,used}=p;
 c.save();c.translate(p.x,p.z);c.lineJoin='round';c.lineCap='round';
 dot(c,0,.08,1.32,'#29233869');
 if(!used&&!p.beacon){
   const glow=c.createRadialGradient(0,-.4,.2,0,-.4,2.6);
   glow.addColorStop(0,kind==='camp'?'#ffae4d97':'#64fff684');
   glow.addColorStop(1,'#ffffff00');dot(c,0,-.4,2.6,glow)
 }
 function shape(fill,points,edge='#342a39'){
   c.beginPath();for(const [x,z] of points)c.lineTo(x,z);
   c.closePath();c.lineWidth=.105;c.strokeStyle=edge;c.stroke();c.fillStyle=fill;c.fill()
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜俯视图保留初航的红白灯塔与点亮效果。
 if(p.beacon){
   shape('#efe1bf',[[-.93,.26],[-.52,-2.42],[.52,-2.42],[.93,.26]]);
   shape('#b75237',[[-.81,-.48],[-.70,-1.32],[.70,-1.32],[.81,-.48]]);
   shape('#45394b',[[-.25,.23],[-.25,-.41],[.25,-.41],[.25,.23]]);
   shape(p.lit?'#ffed9a':'#4b7880',[[-.53,-2.22],[-.53,-3.16],[.53,-3.16],[.53,-2.22]]);
   shape('#cc6541',[[-.9,-3.15],[0,-3.97],[.9,-3.15]]);
   c.fillStyle='#372f41';c.fillRect(-.9,-2.32,1.8,.21);
   if(p.lit){
     const lamp=c.createRadialGradient(0,-2.72,0,0,-2.72,3);
     lamp.addColorStop(0,'#ffed97');lamp.addColorStop(1,'#f5c05e00');dot(c,0,-2.72,3,lamp)
   }
   c.restore();return
 }
 if(kind==='camp'){
   for(let n=0;n<9;n++){
     const a=n*Math.PI*2/9;dot(c,.91*Math.cos(a),.6*Math.sin(a),.24,n%2?'#6b6576':'#90898d')
   }
   for(const d of [-1,1]){
     c.save();c.rotate(.58*d);c.fillStyle=used?'#423942':'#81492f';c.fillRect(-.8,-.13,1.6,.26);c.restore()
   }
   if(!used){
     shape('#fc7239',[[-.68,-.16],[-.6,-1.21],[-.27,-.94],[.03,-1.99],[.43,-.83],[.69,-1.07],[.6,-.1],[.12,.22],[-.36,.16]]);
     shape('#fff3ab',[[-.31,0],[.11,-.95],[.33,-.03],[.01,.18]],'#ffbf40')
   }
 }else if(kind==='cart'){
   shape('#704639',[[-1.08,-1.27],[1.02,-1.27],[.84,-.18],[-.82,-.18]]);
   if(!used){
     c.fillStyle='#f2bd63';c.fillRect(-.78,-1.57,.74,.96);
     c.fillStyle='#73e7d4';c.fillRect(.06,-1.76,.68,1.07)
   }
   shape(used?'#7d6658':'#bc7541',[[-1.04,-.88],[1.04,-.88],[.89,.09],[-.89,.09]]);
   c.fillStyle=used?'#a18c79':'#ffda84';c.fillRect(-1,-.86,2,.18);
   for(const d of [-1,1]){
     dot(c,.72*d,.03,.36,'#352c38');dot(c,.72*d,.03,.19,'#dbac6e')
   }
 }else{
   shape('#575369',[[-.86,.29],[-.48,-1.02],[.48,-1.02],[.86,.29]]);
   c.fillStyle=used?'#827d89':'#f5c472';c.fillRect(-.8,-.12,1.6,.17);
   shape(used?'#5b626d':'#62ebe0',[[0,-2.49],[.62,-1.42],[0,-.64],[-.62,-1.42]]);
   shape(used?'#869294':'#dcfff9',[[0,-2.43],[0,-.7],[-.51,-1.42]],used?'#71828a':'#85fff4')
 }
 c.restore()
}
function flatTask(c,type,p){
 c.save();c.translate(p.x,p.z);
 dot(c,0,0,1.17,'#31203888');
 if(!p.done){c.lineWidth=.09;c.strokeStyle=violet;c.stroke()}
 if(type==='signal'){
   // 与镜台模型相同，编号 0 指北，顺时针每次旋转 90°。
   dot(c,0,0,.99,p.done?'#89ffde':'#ffcf74');dot(c,0,0,.86,'#245165');
   c.save();c.rotate(p.goal*Math.PI/2);c.translate(0,-1.04);c.rotate(Math.PI/4);
   c.fillStyle='#312038';c.fillRect(-.23,-.23,.46,.46);
   c.fillStyle='#65ffe9';c.fillRect(-.16,-.16,.32,.32);c.restore();
   c.rotate(p.rot*Math.PI/2);c.beginPath();c.moveTo(0,.56);c.lineTo(0,-.6);
   c.moveTo(-.36,-.15);c.lineTo(0,-.6);c.lineTo(.36,-.15);
   c.lineWidth=.19;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#ffe169';c.stroke()
 }else if(type==='search'){
   c.fillStyle='#653c40';c.fillRect(-.95,-.41,1.9,1.01);
   c.fillStyle='#be7643';c.fillRect(-.91,-.36,1.82,.72);
   c.translate(0,-.44);c.fillStyle='#ffce58';
   for(let j=0;j<8;j++){c.fillRect(-.13,-.79,.26,.33);c.rotate(Math.PI/4)}
   dot(c,0,0,.62,'#ffce58');dot(c,0,0,.45,'#ac5729');
   dot(c,0,0,.31,'#ffea89');dot(c,0,0,.15,'#482d3b')
 }else if(type==='tide'){
   if(p.kind==='gauge'){
     c.fillStyle='#ffcf74';c.fillRect(-.18,-1.1,.36,2.1);c.fillStyle='#65ffe9';
     for(let j=0;j<4;j++)c.fillRect(.18,-.85+j*.48,.45,.09);
   }else if(p.kind==='west'||p.kind==='east'){
     dot(c,0,-.25,1,p.done?'#65ffe9':'#d49a51');dot(c,0,-.25,.72,'#374353');
     c.strokeStyle=p.done?'#b9fff0':'#ffdc83';c.lineWidth=.16;
     for(let j=0;j<6;j++){c.beginPath();c.moveTo(0,-.25);c.lineTo(Math.cos(j*Math.PI/3)*.66,-.25+Math.sin(j*Math.PI/3)*.66);c.stroke()}
   }else if(p.kind==='beacon'){
     c.save();c.translate(0,-.4);c.rotate(Math.PI/4);c.fillStyle=p.done?'#8affdf':'#ffcf74';c.fillRect(-.65,-.65,1.3,1.3);c.restore();dot(c,0,-.4,.3,'#effff7');
   }else{
     c.fillStyle='#694434';c.beginPath();c.moveTo(-1.3,-.3);c.lineTo(1.3,-.3);c.lineTo(.8,.65);c.lineTo(-.8,.65);c.closePath();c.fill();
     c.fillStyle='#ffcf74';c.fillRect(-.12,-1.4,.24,1.2);c.fillStyle='#65ffe9';c.fillRect(.12,-1.25,.8,.55);
   }
 }else if(type==='trace'){
   const gem=p.done?'#93879b':'#8bffdc';
   dot(c,0,-.35,.96,'#756d8a');dot(c,0,-.35,.81,'#403851');dot(c,0,-.13,.33,gem);
   for(const s of [-1,1]){dot(c,s*.18,-.79,.14,gem);dot(c,s*.47,-.55,.13,gem)}
 }else{
   const col={echo:'#8dffae',fracture:'#ff9c62',lantern:'#ffdc72',wind:'#9de9ff',cargo:'#d89b60',prism:'#c99aff',furnace:'#ff875c'}[type]||'#8bffdc';
   if(p.kind==='crate'){
     c.fillStyle='#8b5c3d';c.fillRect(-.8,-.8,1.6,1.6);c.fillStyle=col;c.fillRect(-.5,-.2,1,.35);
   }else if(p.kind==='wall'){
     for(let j=0;j<4;j++)dot(c,(j-1.5)*.45,-.3+(j%2)*.25,.55,col);
   }else if(p.kind==='clue'){
     c.fillStyle=col;c.fillRect(-.18,-1.1,.36,2.1);for(let j=0;j<4;j++)c.fillRect(.18,-.85+j*.48,.45,.09);
   }else if(p.kind==='secret'||p.kind==='warehouse'){
     c.fillStyle='#694434';c.fillRect(-1,-.55,2,1.1);c.fillStyle=col;c.fillRect(-.8,-.75,1.6,.3);
   }else{
     dot(c,0,-.35,1,col);dot(c,0,-.35,.66,'#354353');
   }
 }
 c.restore()
}
window.flatExpedition=function(canvas){
 const c=canvas.getContext('2d');let ox=0,oz=0,k=1;
 function project(x,z,y=0){return {x:(x-ox)*k,y:(z-oz)*k*.66-y*k*.8}}
 function unproject(x,y){return {x:x/k+ox,z:y/(k*.66)+oz}}
 function draw(r){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   k=Math.min(w/18.87,h/12.03)/r.hero.view;
   ox=r.hero.x-w/k/2;oz=r.hero.z-h/(k*1.32);
   c.fillStyle='#4a4868';c.fillRect(0,0,w,h);
   c.save();c.scale(k,k*.66);c.translate(-ox,-oz);
   for(const t of r.tiles){
     const x=t.x*size,z=t.y*size,f=t.field;
     if(Math.abs(r.hero.x-x)>size+8||Math.abs(r.hero.z-z)>size+8)continue;
     c.fillStyle=colors[t.biome];c.fillRect(x-half,z-half,size,size);
     if(t.polluted&&f.mobs.some(m=>!m.dead)){c.fillStyle='#7b3fa033';c.fillRect(x-half,z-half,size,size)}
     c.fillStyle='#f3d19896';c.fillRect(x-1,z-half,2,size);c.fillRect(x-half,z-1,size,2);
     if(f.tide){
       const w=f.tide,g=t.quest.gates||{};
       c.fillStyle='#327f91';c.fillRect(x-half,z+w.z-w.depth/2,size,w.depth);
       c.fillStyle='#dbc38b';
       if(g.west)c.fillRect(x+w.westX-w.halfWidth,z+w.z-w.depth/2,w.halfWidth*2,w.depth);
       if(g.east)c.fillRect(x+w.eastX-w.halfWidth,z+w.z-w.depth/2,w.halfWidth*2,w.depth);
       if(g.west&&g.east)c.fillRect(x-half,z+w.z-w.depth/2,size,w.depth);
     }
     flatTrail(c,f.trail);
     for(const a of f.blocks){
       dot(c,a.x,a.z,a.r*1.1,'#24294766');
       dot(c,a.x,a.z-.42,a.r,a.kind==='rock'?'#66617b':a.kind==='tree'?'#2b6457':'#80f8d8');
       dot(c,a.x-.13,a.z-.75,a.r*.71,a.kind==='rock'?'#aaa1b4':a.kind==='tree'?'#449465':'#c2fef8')
     }
     c.fillStyle='#393354';c.fillRect(f.gate.x-1.15,f.gate.z-1.3,2.3,1.8);c.fillStyle='#76efcf';c.fillRect(f.gate.x-.62,f.gate.z-1,.99,1.52);
     if(!t.chest){
       c.save();c.translate(f.chest.x,f.chest.z);c.scale(.68,.68);
       c.fillStyle='#6a3633';c.fillRect(-.8,-1,1.6,1.5);c.fillStyle='#ffcb68';c.fillRect(-.75,-.6,1.5,.36);c.restore()
     }
     if(f.site&&(dist(f.site,r.hero)<=10||plotted(t,f.site)))flatSite(c,f.site);
     if(f.door){
       c.save();c.translate(f.door.x,f.door.z);c.scale(.05,.07);
       dot(c,0,0,21,'#241b3966');
       c.fillStyle='#302739';c.fillRect(-17,-23,34,33);
       c.fillStyle='#ffce80';c.fillRect(-15,-20,30,28);
       c.fillStyle='#885046';c.fillRect(-12,-21,24,28);
       c.fillStyle='#b5fffa';c.fillRect(-7,-19,14,26);
       c.beginPath();c.moveTo(-23,-18);c.lineTo(0,-36);c.lineTo(23,-18);c.closePath();
       c.fillStyle=window.FogSea.zone(r,r.tiles.indexOf(t)).color;c.fill();
       c.strokeStyle='#47354a';c.lineWidth=2;c.stroke();
       diamond(c,0,-21,6,'#ffcd68');dot(c,0,-21,3,'#357782');
       for(const e of [-1,1])dot(c,17*e,-11,3,'#ffecbe','#54333a');c.restore()
     }
     const vendor=f.merchant;
     if(vendor&&!vendor.away&&(dist(vendor,r.hero)<=10||plotted(t,vendor))){
       c.save();c.translate(vendor.x,vendor.z);dot(c,0,.24,1.22,'#241b3966');
       c.fillStyle='#54333a';c.fillRect(-1.06,-1,2.12,1.75);
       for(let k=0;k<5;k++){
         c.fillStyle=k%2?'#ffedb6':({local:'#278e74',supply:'#d25240',rover:'#d18628',black:'#9453c8'})[vendor.type];
         c.fillRect(-1.2+.48*k,-1.32,.49,.86)
       }
       dot(c,0,-.14,.39,'#ffdcac');c.fillStyle='#e3a652';c.fillRect(-1,.29,2,.24);c.restore()
     }
     if(t.quest)t.quest.points.forEach((p,i)=>{
       if(dist(p,r.hero)<=10&&(t.quest.type==='tide'||available(t,i)||p.done&&t.quest.type!=='search'))flatTask(c,t.quest.type,p)
     });
     for(const m of f.mobs)if(!m.dead&&dist(m,r.hero)<12){
       // 署名：Codex（OpenAI）｜2026-12-25｜无 WebGL 时沿用对应队员和怪物的模型肖像。
       if(window.FogActors?.portrait(c,m.kind,m.x,m.z-.34,1.72))continue;
       dot(c,m.x,m.z,.94,'#312438');dot(c,m.x,m.z-.18,.83,m.kind==='moss'?'#8fbd43':m.kind==='moth'?'#a07bc9':'#e95643');
       for(const s of [-1,1])dot(c,m.x+s*.3,m.z-.28,.16,'#332039')
     }
   }
   const p=r.hero;c.translate(p.x,p.z);c.scale(.68/.87,.68/.87);
   if(window.FogActors?.portrait(c,r.job||'scout',0,-.72,1.95)){c.restore();return}
   dot(c,0,0,.82,'#2d253d70');dot(c,0,-.55,.69,'#ffbc4a');dot(c,0,-1.17,.57,'#442934');
   dot(c,.27*Math.sin(p.face),-1.02+.27*Math.cos(p.face),.32,'#ffddaa');c.restore()
 }
 return {draw,project,unproject,dispose(){}}
}
})();
