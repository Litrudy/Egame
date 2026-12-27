// 署名：Codex（OpenAI）｜2026-12-25｜接通八地商摊寻路、停留期限、地图标识及碰撞避让。
// 署名：Codex（OpenAI）｜2026-12-24｜连续区块、可复现的野外布局、寻路、追击脱战与附近支援。
// 署名：Codex（OpenAI）｜2026-12-25｜合并驱雾停步、跨界与旧区寻路，按来向摆放潮汐航线以免水闸封住入口。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.11.0 地方怪、支路精英与游荡向导，限定支援搭配，保留旧区布怪。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.11.2 八群系巡逻轮换、游荡带路、回访调查与精英和领主的单次支路挑战。
(function(root){
'use strict';
// 署名：Codex（OpenAI）｜2026-12-25｜72×72 区块、分区碰撞索引、林间支路和可回访的野外补给。
root.FOG_SIDE=72;
root.createField=function createField(){
  const SIDE=root.FOG_SIDE, HALF=SIDE/2, AREA=SIDE*SIDE, BINS=Math.ceil(SIDE/6);
  const SPEED=7.2, BODY=.31, INTERACT=2.4, WAKE=6.2, BREAK=10, CONTACT=1.35, JOIN=6;
  const TAU=2*Math.PI, routes=new WeakMap(), graphs=new WeakMap(), hunts=new WeakMap();
  const boss=k=>k==='boss'||k==='hawks'||!!root.FogDeep?.is(k);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const center=t=>({x:t.x*SIDE,z:t.y*SIDE});
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  const key=(i,j)=>i*1024+j;
  const round=n=>Math.round(n*100)/100;

  function random(seed){
    let s=2166136261;
    for(const c of seed)s=Math.imul(s^c.charCodeAt(0),16777619);
    return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  }
  function eventPoints(type,i,at,rand){
    const qtype=type,points=[];
    // 保留机关的相对方位，线索、终点、秘密使用不同的远近布局。
    const reach=1.08+rand()*.22, depth=1.06+rand()*.22;
    function pt(x,z,kind,label,index='',extra={}){
      if(kind==='main'){x=5+rand()*8;z=-20-rand()*6}
      else if(kind==='warehouse'||kind==='secret'){
        x=(type==='fracture'?1:Math.sign(x))*(18+rand()*5);z=-17-rand()*6
      }else if(kind!=='crate'){x*=reach;z*=depth}
      points.push({...at(x,z),id:'q'+i+'-'+kind+index,kind,label,index:extra.index??index,done:false,...extra})
    }
    pt(0,10,'clue',{echo:'查看回声记录',fracture:'调查爆破注记',lantern:'阅读守灯记录',wind:'查看风向记录',cargo:'查看货运单',prism:'阅读折光记录',furnace:'查看泄压记录'}[qtype]);
    if(type==='echo'){
      [[-14,3],[0,-4],[14,-12]].forEach(([x,z],j)=>pt(x,z,'tree',['低音共鸣树','中音共鸣树','高音共鸣树'][j],j,{tone:j}));
    }else if(type==='fracture'){
      pt(-16,3,'wall','击破西壁 · 安全通道','west',{side:'west'});pt(14,3,'wall','击破东壁 · 宝藏与巡逻','east',{side:'east'});
    }else if(type==='lantern'){
      [[-15,5],[-5,0],[5,-5],[15,-10]].forEach(([x,z],j)=>pt(x,z,'lamp','切换联动灯 '+(j+1),j));
    }else if(type==='wind'){
      pt(-12,4,'mill','调整西风车',0);pt(12,4,'mill','调整东风车',1);
    }else if(type==='cargo'){
      pt(-6,6,'crate','推动左货箱',0,{pushes:0});pt(6,6,'crate','推动右货箱',1,{pushes:0});
    }else if(type==='prism'){
      pt(-12,4,'prism','旋转青晶柱',0);pt(0,0,'prism','旋转金晶柱',1);pt(12,-6,'prism','旋转紫晶柱',2);
    }else if(type==='furnace'){
      pt(-12,4,'valve','切换增压阀 +2',0);pt(0,2,'valve','切换泄压阀 −1',1);pt(12,-2,'valve','切换稳压阀 +1',2);
    }
    pt(8,-17,'main',{echo:'回应林心主回声',fracture:'穿过坍塌通道',lantern:'点亮主灯路',wind:'启动北向主风道',cargo:'完成货箱装船',prism:'启动折光晶阵',furnace:'稳定熔炉主路'}[type]);
    if(type==='cargo'){
      pt(-18,-16,'warehouse','搜查西仓','a',{side:'a'});pt(18,-16,'warehouse','搜查东仓','b',{side:'b'});
    }else pt(-18,-16,'secret',{echo:'调查空心树',fracture:'搜寻东壁暗格',lantern:'查找长明灯芯',wind:'查找东风滑翔囊',prism:'检查折光密室',furnace:'打开冷却密室'}[type]);
    return points
  }
  function sidePath(r,t,i,at,chest,mobs){
    if(i&&boss(t.enemy))return {site:null,trail:[]};
    // 小径独用自己的种子，不改变群系、掉落或抽词。哨站东侧有一辆教学用补给车。
    const gen=random(r.seed+'|fork|'+i+'|'+t.x+'|'+t.y);
    const kind=i?['camp','cart','tower'][Math.floor(gen()*3)]:'cart';
    const options=i?[[1,1],[-1,1],[1,-1],[-1,-1]]:[[1,1]];
    const avoid=[chest,...(t.quest?.points||[]),...mobs];
    let target,score=-1,dir;
    for (const [sx,sz] of options){
      if(t.quest?.type==='tide'&&sz<0)continue;
      const point=i?at(sx*(23+gen()*6),sz*(22+gen()*7)):at(17,14);
      const clearance=Math.min(...avoid.map(p=>dist(point,p)));
      const rank=Math.min(clearance,15)+gen()*4;
      if(rank>score){target=point;score=rank;dir=[sx,sz]}
    }
    const [sx,sz]=dir,dx=target.x-t.x*SIDE,dz=target.z-t.y*SIDE;
    const horizontal=!i||t.quest?.type==='tide'||gen()<.5;
    const u=horizontal?sx*(i?14+gen()*6:7):0,v=horizontal?0:sz*(13+gen()*6);
    const curve=(gen()>.5?1:-1)*(i?2.7:1.2),trail=[];
    const steps=Math.ceil(Math.hypot(dx-u,dz-v)/1.35);
    for(let n=0;n<=steps;n++){
      const a=n/steps,b=Math.sin(2*Math.PI*a)*curve;
      trail.push(at(u+(dx-u)*a+(horizontal?b:0),v+(dz-v)*a+(horizontal?0:b)))
    }
    return {site:{...target,id:'site',kind,used:false},trail}
  }
  // 仅在首次生成的非污染区替换巡逻位，守卫、地貌、机关、携装抽取序列均不重掷。
  const local=['M01','M02','M04','M03','M05','M06','M07','M08'];
  const habitat=t=>root.FogFauna?.zones?.find(z=>z.representative===local[t.biome]);
  const special=kind=>kind[0]==='E'||kind[0]==='L';
  function populateWild(r,t,i,mobs,zone){
    const quest=t.quest?.type;
    // 错仓和炉压会强制附近怪物追击。只换一个位置，并留下原来的关键追兵。
    const slot=quest&&quest!=='echo'&&quest!=='furnace'?0:1,m=mobs[slot];
    if(!m||m.main||mobs.length<2)return;
    const past=r.tiles.slice(0,i).map(a=>a.field?.mobs.find(n=>n.wild)?.wild.native);
    const prior=past.at(-1),seen=new Set(past);
    const roll=random([r.seed,t.x,t.y,i,m.id,'wildlife-2'].join('|'));
    const guide=zone.ids.R[0],chance=(quest==='cargo'||quest==='furnace') ? .45 : .15;
    const wander=(i===3||i===8||roll()<chance)&&guide!==prior&&root.FogBeasts[guide];
    const pool=zone.ids.M.filter(k=>k!==prior&&root.FogBeasts[k]);
    const fresh=pool.filter(k=>!seen.has(k)),choices=fresh.length?fresh:pool;
    const kind=wander?guide:choices[Math.floor(roll()*choices.length)];
    if(!kind)return;
    m.lootFamily=m.kind;m.kind=kind;m.passive=kind===guide;m.wild={native:kind};
  }
  function populate(r,t,i,mobs){
    if(!root.FogBeasts||i<2||i>(r.sea?29:11)||i%6===0||t.polluted||boss(t.enemy))return;
    const zone=habitat(t);
    if(zone)return populateWild(r,t,i,mobs,zone);
    const quest=t.quest?.type,prior=r.tiles[i-1]?.field?.mobs||[];
    let id=local[t.biome],slot=quest?(quest==='echo'?1:0):1;
    if(!id||!mobs[slot]||mobs[slot].main)return;
    const pick=random([r.seed,i,mobs[slot].id,'bestiary-1'].join('|'))();
    const elite=!quest&&i>=7&&[0,2].includes(t.biome)&&
      !r.tiles.slice(0,i).some(z=>z.field?.mobs.some(m=>m.kind==='E01'||m.kind==='E02'));
    if(elite)id=t.biome===0?'E02':'E01';
    else if(quest==='cargo'&&pick<.45)id='R01';
    else if(quest==='furnace'&&pick<.45){slot=1;id='R02'}
    // 同种不连投。旧港错仓和熔炉高压必须始终留有主动追兵。
    const m=mobs[slot];
    if(!m||prior.some(o=>o.kind===id)||id[0]==='R'&&mobs.length<2)return;
    m.lootFamily=m.kind;m.kind=id;m.passive=id[0]!=='M';
    if(id[0]==='E')m.carry=true;
  }
  // 巡逻位只抽一次携装。切换观察物种不会重抽，精英/领主的保底仅对可挑战的对象生效。
  function locked(r,m,kind){
    if(m.wild.echo)return '这个位置已结算，只能旁观。';
    if(!special(kind))return '';
    if(!r.tiles[6]?.cleared)return '击败第 6 格守关首领后可挑战。';
    if(r.wildChallenge&&(r.wildChallenge.id!==m.id||r.wildChallenge.kind!==kind))
      return '本局的精英或领主挑战机会已用完。';
    return ''
  }
  function present(r,m,kind){
    if(m.wild.rolled===undefined&&typeof m.carry==='boolean'&&!special(m.kind))m.wild.rolled=m.carry;
    m.kind=kind;m.passive=true;m.state='patrol';m.moving=false;hunts.delete(m);
    m.carry=special(kind)?!locked(r,m,kind):!m.wild.echo&&m.wild.rolled;
  }
  function revisit(r,index){
    const t=r.tiles[index],zone=habitat(t),f=t?.field;
    if(!zone||!t.cleared||!f||t.polluted)return;
    let m=f.mobs.find(n=>n.wild?.echo)||f.mobs.find(n=>n.wild);
    if(!m)return;
    const first=!m.wild.returned;
    const [wander]=zone.ids.R,[story]=zone.ids.X,[lord]=zone.ids.L;
    const known=m.wild.seen||[];
    const kind=[story,wander,lord].find(k=>root.FogBeasts[k]&&!known.includes(k))||(m.wild.returned?m.kind:null);
    if(!root.FogBeasts[kind])return;
    if(m.dead){
      // 保留死去的实体和装备结算记录。补演独立编号，不碰撞、不支援、无战斗入口。
      m={...m,id:m.id+'-echo',wild:{...m.wild,echo:true},dead:false,gearPaid:true,carry:false};
      f.mobs.push(m);
    }
    if(first){
      const blocked=[f.site,f.chest,f.gate,...(t.quest?.points||[]),...f.mobs.filter(n=>n!==m&&!n.dead)];
      const p=f.trail?.slice().reverse().find(p=>blocked.every(q=>!q||dist(p,q)>4.5)&&legal(graph(r),p.x,p.z));
      if(p){m.home={...p};Object.assign(m,p)}
      m.wild.returned=true;
    }
    present(r,m,kind)
  }
  function observationTarget(r,id){
    if(!r.hero||r.battle||r.done)return null;
    const m=target(r,id);
    return m?.wild&&m.passive&&dist(m,r.hero)<=INTERACT+.001?m:null
  }
  function observe(r,id,kind){
    const m=observationTarget(r,id),t=r.tiles[r.pos],z=habitat(t);
    if(!m||!z)return null;
    const ids=z.ids,seen=m.wild.seen??=[],[wander]=ids.R,[story]=ids.X,[lord]=ids.L;
    // 略过的巡逻怪仍可在原地找到。它和这条支路的其他对象共用同一个结算位置。
    const native=!m.wild.echo&&m.wild.native[0]==='M'?[m.wild.native]:[];
    const clues=()=>seen.includes(wander)&&seen.includes(story);
    const options=()=>[wander,...(t.cleared?[story,ids.E[0],...(clues()?[lord]:[]),...native]:[])]
      .filter(k=>root.FogBeasts[k]&&root.FogFauna.byId[k]);
    kind??=m.kind;
    if(!options().includes(kind))return null;
    if(!seen.includes(kind))seen.push(kind);
    present(r,m,kind);
    const reason=locked(r,m,kind),entry=root.FogFauna.byId[kind];
    const hint=!t.cleared?'完成本区任务后再来调查异闻。':!clues()?'观察游荡怪和异闻后可寻找领主。':'';
    const text=[kind===lord?z.returnScene:kind===wander?z.sign:'',entry.field,hint].filter(Boolean).join(' ');
    return {kind,text,hint,canFight:!reason,reason,options:options().filter(k=>k!==kind)
      .map(k=>({kind:k,text:root.FogFauna.byId[k].name,guaranteed:special(k)&&!locked(r,m,k)}))}
  }
  // 预览可以退出。只有引擎真正开战后才占用精英和领主共享的一次挑战。
  function challenge(r,id,kind){
    const m=observationTarget(r,id);
    return !!(m&&m.kind===kind&&m.wild.seen?.includes(kind)&&!locked(r,m,kind))
  }
  function generate(r,t,i){
    const rand=random([r.seed,t.x,t.y,t.biome,'field'].join('|'));
    const randBetween=(a,b)=>a+(b-a)*rand();
    const c=center(t),at=(x,z)=>({x:round(c.x+x),z:round(c.z+z)});
    const sx=rand()<.5?-1:1,sz=rand()<.5?-1:1;
    const chest=i?at(sx*randBetween(18,29),sz*randBetween(15,28)):at(-5,-2);
    const gate=at(4,-4),mobs=[],blocks=[];
    // 署名：Codex（OpenAI）｜2026-12-25｜任务沿安全通道布置，支线怪巡逻宝箱和边角，完成主任务无需击杀。
    if(t.quest&&!t.quest.points?.length){
      const q=t.quest;
      if(q.type==='tide'){
        q.gates={west:false,east:false};q.gaugeRead=false;q.secret=false;
        q.points=[
          {...at(0,10),id:'q'+i+'-gauge',kind:'gauge',done:false},
          {...at(-18,7),id:'q'+i+'-west',kind:'west',done:false},
          {...at(14,4),id:'q'+i+'-east',kind:'east',done:false},
          {...at(8,-17),id:'q'+i+'-beacon',kind:'beacon',done:false},
          {...at(0,-7),id:'q'+i+'-wreck',kind:'wreck',done:false}
        ];
        chest.x=c.x-10;chest.z=c.z+10;gate.x=c.x+4;gate.z=c.z+12;
      }else if(['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type)){
        q.points=eventPoints(q.type,i,at,rand);q.mainReady=false;q.secretReady=false;q.moves=0;
        if(q.type==='echo'){
          q.step=0;q.mistakes=0;q.sequence=[0,1,2];
          for(let j=2;j>0;j--){const k=Math.floor(rand()*(j+1));[q.sequence[j],q.sequence[k]]=[q.sequence[k],q.sequence[j]]}
        }else if(q.type==='lantern')q.lit=[false,true,true,true];
        else if(q.type==='wind')q.dirs=[3,3];
        else if(q.type==='cargo')q.safe=rand()<.5?'a':'b';
        else if(q.type==='prism'){
          q.colors=[0,0,0];q.target=[0,1,2];
          for(let j=2;j>0;j--){const k=Math.floor(rand()*(j+1));[q.target[j],q.target[k]]=[q.target[k],q.target[j]]}
        }else if(q.type==='furnace'){q.pressure=0;q.valves=[false,false,false]}
      }else{
        const dir=Math.floor(rand()*4),arm=(side,n,offset=0)=>{
          const k=side%4,dx=[0,1,0,-1][k],dz=[-1,0,1,0][k];
          return at(dx*n-dz*offset,dz*n+dx*offset)
        };
        const next=(dir+(rand()<.5?1:3))%4;
        const anchor=dir%2===0?at(0,0):at(0,2.5);
        const locs=q.type==='trace'?[anchor,arm(dir,8.8,.5),arm(dir,18,-1.2)]:
          q.type==='search'?[arm(dir,randBetween(11,15),-1.3),arm(next,randBetween(13,19),1.2)]:
          [arm(dir,7.5,0),arm(next,9.5,0)];
        q.points=locs.map((pos,j)=>{
          const goal=Math.floor(rand()*4);
          return {...pos,id:'q'+i+'-'+j,goal,rot:(goal+1+Math.floor(rand()*3))%4,done:false};
        });
      }
    }
    if(t.quest?.points.some(p=>dist(p,chest)<5)){
      // 预留交互距离，避免主箱挡在仓库或隐藏机关上。
      Object.assign(chest,at(sx*27,24))
    }
    function add(x,z,kind){
      const j=mobs.length,p=at(x,z);
      if(dist(p,chest)<3)p.z=round(p.z+(p.z<chest.z?-4:4));
      mobs.push({id:'m'+i+'-'+j,kind,...p,home:{...p},phase:rand()*TAU,
        main:!t.quest&&j===0,dead:!t.quest&&j===0&&t.cleared,state:'patrol',face:facing(p,c)});
    }
    if(i&&['tide','echo','fracture','lantern','wind','cargo','prism','furnace'].includes(t.quest?.type)){
      // 西闸保持安全。爆破区的东岸有守卫，其余巡逻随地貌散开，给主任务留出绕行空间。
      const k=t.quest.type;
      if(k==='tide'||k==='fracture'){
        add(k==='tide'?12:15,2,'crab');add(k==='tide'?16:19,0,'moth')
      }else{
        const alternate=['moss','crab','moth'].filter(a=>a!==t.enemy);
        add(randBetween(25,28),randBetween(9,13),t.enemy);
        if(k==='cargo'){
          const side=t.quest.safe==='a'?1:-1;
          const trap=t.quest.points.find(p=>p.kind==='warehouse'&&p.side!==t.quest.safe);
          add(trap.x-c.x-side*4,trap.z-c.z+6,'crab')
        }else{
          add(-randBetween(22,27),randBetween(16,20),alternate[Math.floor(rand()*2)])
        }
      }
    }else if(i&&t.quest){
      const alt=['moss','crab','moth'].filter(k=>k!==t.enemy);
      add(chest.x-c.x+sx*2.7,chest.z-c.z+sz*1.1,t.enemy);
      add(-sx*randBetween(15,21),-sz*randBetween(15,21),alt[0]);
      if(rand()<.45)add(-sx*randBetween(13,20),sz*randBetween(15,19),alt[1]);
    }else if(i){
      const north=rand()<.5;
      const x=north?randBetween(-2.4,-.4):randBetween(-6.1,-5.5);
      const z=north?randBetween(-6,-5.3):randBetween(-1.5,.8);
      add(x,z,t.enemy);
      if(!boss(t.enemy)){
        const alt=['moss','crab','moth'].filter(k=>k!==t.enemy);
        if(rand()<.5)alt.reverse();
        const count=2+Math.floor(rand()*3);
        add(chest.x-c.x-3.6*sx,chest.z-c.z-1.8*sz,alt[0]);
        // 一只在侧翼宝箱附近，另外一两只可能在主路结伴巡逻。
        if(count>=3)add(x-4.2,z-1.5,alt[1]);
        if(count===4){
          if(rand()<.5)add(x-1.2,z-4.7,alt[0]);
          else add(-sx*randBetween(14,19),sz*randBetween(14,20),t.enemy);
        }
      }
    }
    const tide=t.quest?.type==='tide'?{z:-7,depth:10,westX:-18,eastX:14,halfWidth:1.6}:null;
    const kinds=['tree','tree','tree','rock','rock','crystal'];
    const {site,trail}=sidePath(r,t,i,at,chest,mobs);
    const quota=176+Math.floor(rand()*22);
    function addBlock(x,z,kind){
      const b={...at(x,z),kind,r:round(kind==='tree'?randBetween(.65,1.12):kind==='rock'?randBetween(.48,1.15):randBetween(.46,.88))};
      // 署名：Codex（OpenAI）｜2026-12-24｜把出生点所在的横向道路留宽，按住左右键即可穿过相邻区块。
      if(Math.min(Math.abs(x),Math.abs(z))<2+b.r||z>0&&z<2.95+b.r)return;
      if(!i&&x<0&&x>-6.5&&z>=-3.3&&z<2.8)return;
      if(t.quest?.points.some(p=>dist(b,p)<b.r+2.45))return;
      if(site&&(dist(b,site)<b.r+3.3||trail.some(a=>dist(b,a)<b.r+1.16)))return;
      if(t.quest?.type==='cargo'&&Math.abs(Math.abs(x)-6)<b.r+1.5&&Math.abs(z)<9)return;
      // 保持两条开闸通道可达，桥头与对岸横向通路不生成树石。
      if(tide&&(Math.abs(z+17)<b.r+1.6||
          (z>-17-b.r&&z<8+b.r&&Math.min(Math.abs(x-tide.westX),Math.abs(x-tide.eastX))<tide.halfWidth+b.r)))return;
      if(dist(b,chest)<b.r+2.4||dist(b,gate)<b.r+2.8||mobs.some(m=>dist(m,b)<b.r+2.3))return;
      if(blocks.some(a=>dist(a,b)<a.r+b.r+1.32))return;
      blocks.push(b);
    }
    for(const [x,z,k] of [[-8,-4,'tree'],[-7,4,'tree'],[8,-3.6,'tree'],[7,4.5,'tree'],
      [-3.1,5.3,'crystal'],[3.7,3.6,'rock'],[7.8,.1+3,'crystal'],[3.7,-8,'crystal']])addBlock(x,z,k);
    for(let n=0;n<1700&&blocks.length<quota;n++){
      addBlock(randBetween(2-HALF,HALF-2),randBetween(2-HALF,HALF-2),kinds[Math.floor(rand()*kinds.length)]);
    }
    // 署名：Codex（OpenAI）｜2026-12-25｜教程专用营地和近岸巡守。无论从哪侧驱雾，入场后的道路都会通向雾灯。
    if(r.induction){
      if(!i)return {chest,gate,mobs:[],blocks,tide:null,site:null,trail:[],roster:1};
      const along=n=>at(t.x*(n-HALF),t.y*(n-HALF));
      const post=along(12),light=along(21);
      const trail=Array.from({length:9},(_,j)=>along(13+j));
      const guard={...mobs[0],...post,home:{...post},kind:t.enemy,main:true,dead:false};
      const clean=blocks.filter(b=>Math.abs(t.x?b.z-c.z:b.x-c.x)>3.5+b.r);
      t.chest=true;
      return {chest,gate,mobs:[guard],blocks:clean,tide:null,site:{...light,id:'site',kind:'tower',beacon:true,used:false},trail,roster:1}
    }
    populate(r,t,i,mobs);
    return {chest,gate,mobs,blocks,tide,site,trail,roster:1};
  }

  // 入口在北岸时沿东西轴镜像整座河谷。岸上标尺与两闸仍在近侧，潮标留在对岸。
  // 视图和碰撞共同读取水位与机关坐标，已读标尺或已进入的旧存档保持原有方向。
  function orientTide(r,t,i){
    const f=t.field,w=f.tide;
    if(!w||w.oriented)return;
    w.oriented=true;
    if(w.z>0||t.quest.gaugeRead||t.cleared||r.pos===i&&r.hero&&
       Math.abs(r.hero.x-t.x*SIDE)<HALF&&Math.abs(r.hero.z-t.y*SIDE)<HALF)return;
    // 署名：Codex（OpenAI）｜2026-12-25｜侧面任意位置开雾时，按入口所在半边摆放潮汐近岸。
    const north=r.tiles.find(n=>n.x===t.x&&n.y===t.y-1),origin=r.tiles[t.from];
    if(origin){
      if(origin.y>t.y||origin.y===t.y&&(r.hero?.z??t.y*SIDE)>=t.y*SIDE)return;
    }else if(!north||north!==r.tiles[r.pos]&&r.tiles.some(n=>n.x===t.x&&n.y===t.y+1))return;
    w.z=-w.z;
    const flip=o=>{o.z=round(2*t.y*SIDE-o.z)};
    for(const o of [f.gate,f.chest,...t.quest.points,...f.blocks,...f.mobs,...(f.trail||[])])flip(o);
    if(f.site)flip(f.site);
    for(const m of f.mobs)flip(m.home);
    graphs.delete(r);
  }

  // 每块只建一次碰撞索引。静态障碍分桶，寻路和逐帧移动共用同一个实际半径。
  function graph(r){
    const cached=graphs.get(r);
    if(cached&&cached.size===r.tiles.length)return cached;
    const indices=new Map(),tiles=r.tiles.map((t,i)=>{
      indices.set(key(t.x,t.y),i);
      const cache={...center(t),source:t,bins:Array.from({length:BINS*BINS},()=>[])};
      const {blocks,gate,chest}=t.field;
      const solid=[...blocks,{...gate,r:1.3},{...chest,r:.6}];
      if(t.field.site)solid.push({...t.field.site,r:.86});
      if(t.field.door)solid.push({...t.field.door,r:.86});
      if(t.field.merchant)solid.push({...t.field.merchant,r:1.02});
      for(const o of solid){
        const x=o.x-cache.x+HALF,z=o.z-cache.z+HALF,d=o.r+BODY+.25;
        for(let y=Math.max(0,Math.floor((z-d)/6));y<=Math.min(BINS-1,Math.floor((z+d)/6));y++)
          for(let j=Math.max(0,Math.floor((x-d)/6));j<=Math.min(BINS-1,Math.floor((x+d)/6));j++)
            cache.bins[y*BINS+j].push(o);
      }
      return cache;
    });
    const g={indices,tiles,size:tiles.length};
    graphs.set(r,g);return g;
  }
  const tileAt=(g,x,z)=>g.indices.get(key(Math.floor((x+HALF)/SIDE),Math.floor((z+HALF)/SIDE)));
  function legal(g,x,z,margin=0){
    const tx=Math.floor((x+HALF)/SIDE),tz=Math.floor((z+HALF)/SIDE),i=g.indices.get(key(tx,tz));
    if(i===undefined)return false;
    const t=g.tiles[i],xx=x-t.x+HALF,zz=z-t.z+HALF;
    const source=t.source,water=source?.field?.tide;
    if(water){
      const gates=source.quest?.gates||{},lx=x-source.x*SIDE,lz=z-source.y*SIDE,both=gates.west&&gates.east;
      const onWest=gates.west&&Math.abs(lx-water.westX)<=water.halfWidth;
      const onEast=gates.east&&Math.abs(lx-water.eastX)<=water.halfWidth;
      if(Math.abs(lz-water.z)<water.depth/2+BODY+.25&&!both&&!onWest&&!onEast)return false;
      const farBank=water.z>0?lz>water.z-water.depth/2:lz<water.z+water.depth/2;
      if(!(gates.west||gates.east)&&farBank&&(Math.abs(lx)>HALF-1.5||Math.abs(lz)>HALF-1.5))return false;
    }
    // 区块仅在共边处互通，不能沿对角穿过未开放的陆地。
    const ox=xx<BODY?-1:xx>SIDE-BODY?1:0,oz=zz<BODY?-1:zz>SIDE-BODY?1:0;
    if(ox&&!g.indices.has(key(tx+ox,tz))||oz&&!g.indices.has(key(tx,tz+oz))||
       ox&&oz&&!g.indices.has(key(tx+ox,tz+oz)))return false;
    if(source?.quest?.type==='cargo')for(const p of source.quest.points){
      if(p.kind==='crate'&&!p.done&&(x-p.x)**2+(z-p.z)**2<(1.05+BODY+margin)**2)return false;
    }
    const bucket=t.bins[Math.min(BINS-1,Math.floor(zz/6))*BINS+Math.min(BINS-1,Math.floor(xx/6))];
    for(const b of bucket)if((x-b.x)**2+(z-b.z)**2<(b.r+BODY+margin)**2)return false;
    return true;
  }
  function line(g,a,b){
    const n=Math.max(1,Math.ceil(dist(a,b)*5));
    for(let i=1;i<=n;i++)
      if(!legal(g,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.008))return false;
    return true;
  }
  function buildGrid(r,g){
    const n=AREA*g.size,open=g.open=new Uint8Array(n),edges=g.edges=new Int32Array(4*n);
    for(const [i,t] of g.tiles.entries()){
      const at=r.tiles[i];
      const adjacent=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>g.indices.get(key(at.x+dx,at.y+dz))??-1);
      for(let z=0;z<SIDE;z++)for(let x=0;x<SIDE;x++){
        const id=i*AREA+z*SIDE+x;
        if(!legal(g,t.x+x-HALF+.5,t.z+z-HALF+.5,.18))continue;
        open[id]=1;
        edges[id*4]=x<SIDE-1?id+1:adjacent[0]*AREA+z*SIDE;
        edges[id*4+1]=x?id-1:adjacent[1]*AREA+z*SIDE+SIDE-1;
        edges[id*4+2]=z<SIDE-1?id+SIDE:adjacent[2]*AREA+x;
        edges[id*4+3]=z?id-SIDE:adjacent[3]*AREA+AREA-SIDE+x;
      }
    }
    g.queue=new Int32Array(n);g.prev=new Int32Array(n);
    // 署名：Codex（OpenAI）｜2026-12-24｜过滤树石之间在离散网格上孤立的小空隙。
    let head=0,tail=0;
    for(let i=0;i<g.size;i++){
      const k=i*AREA+HALF*SIDE+HALF;
      if(open[k]){open[k]=2;g.queue[tail++]=k}
    }
    while(head<tail){
      const begin=g.queue[head++]*4;
      for(let i=begin;i<begin+4;i++){
        const k=edges[i];
        if(open[k]===1){open[k]=2;g.queue[tail++]=k}
      }
    }
    for(let i=0;i<n;i++)open[i]=Number(open[i]===2);
  }
  function point(g,id){
    const t=g.tiles[Math.floor(id/AREA)];
    return {x:t.x+id%SIDE-HALF+.5,z:t.z+Math.floor(id%AREA/SIDE)-HALF+.5};
  }
  function nearNode(g,p){
    const i=tileAt(g,p.x,p.z);
    if(i===undefined)return -1;
    const t=g.tiles[i],a=Math.floor(p.x-t.x+HALF),b=Math.floor(p.z-t.z+HALF);
    let best=-1,d=Infinity;
    const free=legal(g,p.x,p.z);
    for(let x=Math.max(0,a-4);x<=Math.min(SIDE-1,a+4);x++){
      for(let z=Math.max(0,b-4);z<=Math.min(SIDE-1,b+4);z++){
        const k=i*AREA+z*SIDE+x;
        if(!g.open[k])continue;
        const loc=point(g,k),v=dist(p,loc);
        if(v<d&&(!free||line(g,p,loc))){best=k;d=v}
      }
    }
    return best
  }
  // 直线可达时略过寻路。其余情况按合法网格寻路，再用视线合并折点。
  function plan(r,a,b){
    const g=graph(r);
    if(!Number.isFinite(b.x)||!Number.isFinite(b.z)||tileAt(g,b.x,b.z)===undefined)return null;
    if(line(g,a,b))return [{x:b.x,z:b.z}];
    if(!g.open)buildGrid(r,g);
    const from=nearNode(g,a),to=nearNode(g,b);
    if(from<0||to<0)return null;
    const {prev,queue,open,edges}=g;
    prev.fill(-1);prev[from]=from;queue[0]=from;
    let head=0,tail=1;
    while(head<tail&&prev[to]===-1){
      const start=queue[head++]*4;
      for(let i=start;i<start+4;i++){
        const k=edges[i];
        if(k>=0&&open[k]&&prev[k]===-1){prev[k]=start/4;queue[tail++]=k}
      }
    }
    if(prev[to]===-1)return null;
    const reverse=[];
    for(let k=to;k!==from;k=prev[k])reverse.push(point(g,k));
    reverse.push(point(g,from));
    if(line(g,reverse[0],b))reverse.unshift({x:b.x,z:b.z});
    const path=[];let p=a;
    for(let n=reverse.length-1;n>=0;){
      let end=Math.max(0,n-16);
      while(end<n&&!line(g,p,reverse[end]))end++;
      p=reverse[end];path.push(p);n=end-1;
    }
    return path;
  }
  function stop(r){
    routes.delete(r);r.waypoint=null;
    if(r.hero){r.hero.moving=false;delete r.hero.follow}
  }
  function spawn(r,index){
    const t=r.tiles[index];
    r.pos=index;
    Object.assign(r.hero,center(t),{moving:false,face:Math.PI,safe:3});
    r.hero.z+=t.field.tide?.z>0?-2.5:2.5;
    stop(r);
  }
  function ensure(r){
    for(const [i,t] of r.tiles.entries()){
      if(!t.field)t.field=generate(r,t,i);
      if(t.field.tide)orientTide(r,t,i);
      if(!r.induction){
        root.FogTraders?.place(r,t,i,SIDE);
        root.FogSea?.place(r,t,i,SIDE)
      }
      if(t.cleared)for(const m of t.field.mobs)if(m.main)m.dead=true;
    }
    const g=graph(r);
    if(!r.hero||!Number.isFinite(r.hero.x)||!Number.isFinite(r.hero.z)||!legal(g,r.hero.x,r.hero.z)){
      r.hero={view:1};spawn(r,r.tiles[r.pos]?r.pos:0);
    }else{
      r.hero.view=clamp(Number(r.hero.view)||1,.85,1.2);
      r.pos=tileAt(g,r.hero.x,r.hero.z);
      if(r.waypoint&&!routes.has(r)){
        // 署名：Codex（OpenAI）｜2026-12-25｜读档时仍沿旧区块走向边缘，不抄近路穿过新地块。
        const path=plan(r.waypoint.edge?beforeFront(r):routeArea(r,r.waypoint.fog?'fog':r.hero.follow),r.hero,r.waypoint);
        if(path)routes.set(r,path);else stop(r);
      }
    }
    return r.hero
  }
  function sendHome(m){
    m.state='return';hunts.delete(m)
  }
  function retreat(r){
    stop(r);r.hero.safe=3.5;
    for(const m of r.tiles[r.pos].field.mobs){
      if(!m.dead&&(m.state==='chase'||dist(m,r.hero)<=WAKE))sendHome(m);
    }
  }
  function travel(r,index){
    if(!Number.isInteger(index)||!r.tiles[index]||r.battle||r.done)return false;
    ensure(r);retreat(r);
    if(index!==r.pos)revisit(r,index);
    spawn(r,index);return true
  }
  function objectives(t){
    const q=t.quest;
    if(!q)return [];
    if(t.polluted&&t.field?.mobs.some(m=>!m.dead))return [];
    if(['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type)){
      return q.points.filter(p=>{
        if(p.done)return false;
        if(p.kind==='secret'||p.kind==='warehouse')return !!q.secretReady;
        if(t.cleared&&!['mill','prism','valve'].includes(p.kind))return false;
        if(p.kind==='main')return !!q.mainReady;
        return true
      })
    }
    if(q.type==='tide'){
      const gates=q.gates||{},both=gates.west&&gates.east;
      return q.points.filter(p=>{
        if(p.done)return false;
        if(p.kind==='wreck')return both;
        if(p.kind==='west'||p.kind==='east')return !!q.gaugeRead;
        if(t.cleared)return false;
        if(p.kind==='beacon')return gates.west||gates.east;
        return true
      })
    }
    if(t.cleared)return [];
    return q.points.filter((p,j)=>!p.done&&(q.type!=='trace'||j===q.progress))
  }
  function target(r,id){
    const t=r.tiles[r.pos],f=t.field;
    if(id==='gate')return f.gate;
    if(id==='door')return f.door;
    if(id==='merchant')return f.merchant&&!f.merchant.away?f.merchant:null;
    if(id==='site')return f.site&&!f.site.used?f.site:null;
    if(id==='chest')return t.chest?null:f.chest;
    if(typeof id==='string'&&id.startsWith('q'))return objectives(t).find(p=>p.id===id);
    return f.mobs.find(m=>!m.dead&&m.id===id);
  }
  // 跟随当前区块的浮标时不绕进邻区。刷新机关后跟随主图重建本区寻路缓存。
  function routeArea(r,id){
    if(!id)return r;
    const cell=graph(r).tiles[r.pos];
    return cell.area??={tiles:[cell.source]}
  }
  function move(r,x,z,area=r){
    if(r.battle||r.done)return false;
    const path=plan(area,r.hero,{x,z});
    if(!path)return false;
    routes.set(r,path);r.waypoint={...path.at(-1)};delete r.hero.follow;
    return true
  }
  // 署名：Codex（OpenAI）｜2026-12-25｜驱雾寻路到共边前半格，兼容远端扩展、多入口和中途接管。
  // 署名：Codex（OpenAI）｜2026-12-27｜旧区视图复用主图的有效期，扩图或刷新机关时一同失效。
  const beforeFront=r=>graph(r).beforeFront??={tiles:r.tiles.slice(0,-1)};
  function crossing(r){
    const front=r.tiles.at(-1),t=r.tiles[r.pos],h=r.hero;
    if(!h||!t||front.cleared||r.battle||r.done||front===t)return null;
    const dx=front.x-t.x,dz=front.y-t.y;
    if(Math.abs(dx)+Math.abs(dz)!==1)return null;
    const gap=HALF-(h.x-t.x*SIDE)*dx-(h.z-t.y*SIDE)*dz;
    if(gap<0||gap>INTERACT+1e-8)return null;
    // 沿共边留出角色半径，即使贴着拐角也能迈进下一块。
    const c=center(front);
    const dest={x:c.x+(dx?-dx*(HALF-.45):clamp(h.x-c.x,-HALF+.5,HALF-.5)),
      z:c.z+(dz?-dz*(HALF-.45):clamp(h.z-c.z,-HALF+.5,HALF-.5)),dx,dz};
    return legal(graph(r),dest.x,dest.z)?dest:null
  }
  function toEdge(r){
    const front=r.tiles.at(-1);
    if(!r.hero||r.battle||r.done||front.cleared||front===r.tiles[r.pos])return false;
    stop(r);
    if(crossing(r))return true;
    // 只在原有连通区域寻路。如果能从当前区块进入，优先选当前区块的出口。
    const old=beforeFront(r);
    const exits=old.tiles.filter(t=>Math.abs(t.x-front.x)+Math.abs(t.y-front.y)===1);
    exits.sort((a,b)=>Number(b===r.tiles[r.pos])-Number(a===r.tiles[r.pos]));
    let chosen=null,shortest=Infinity;
    for(const t of exits){
      const dx=front.x-t.x,dz=front.y-t.y,c=center(t);
      const target={x:c.x+dx*(HALF-.5),z:c.z+dz*(HALF-.5)};
      if(!legal(graph(r),target.x+dx,target.z+dz))continue;
      const path=plan(old,r.hero,target);
      if(!path||dist(path.at(-1),target)>.01)continue;
      const length=path.reduce((sum,p,i)=>sum+dist(i?path[i-1]:r.hero,p),0);
      if(length<shortest){shortest=length;chosen=path}
      if(t===r.tiles[r.pos])break;
    }
    if(!chosen)return false;
    routes.set(r,chosen);r.waypoint={...chosen.at(-1),edge:true};
    return true
  }
  // 地图与雾墙浮标只能导航到本区边缘，进入 2.4 单位后由玩家确认是否消耗核心。
  function approach(r,dx,dz,along=false){
    if(r.battle||r.done||!r.hero||!r.tiles.at(-1).cleared||!Number.isInteger(dx)||!Number.isInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)return false;
    const t=r.tiles[r.pos],c=center(t),h=r.hero;
    if(r.tiles.some(o=>o.x===t.x+dx&&o.y===t.y+dz))return false;
    const span=HALF-.6,near=clamp(dx?h.z-c.z:h.x-c.x,-span,span);
    for(const offset of [...new Set([along?near:0,0,near,-9,9,-18,18,-27,27])]){
      const x=c.x+(dx?dx*span:offset),z=c.z+(dz?dz*span:offset);
      if(!legal(graph(r),x,z))continue;
      const path=plan(routeArea(r,'fog'),h,{x,z});
      if(!path||dist(path.at(-1),{x,z})>.05)continue;
      stop(r);routes.set(r,path);r.waypoint={x,z,fog:true};return true
    }
    return false
  }
  function go(r,id){
    if(r.battle||r.done)return false;
    const obj=target(r,id);
    if(!obj||!move(r,obj.x,obj.z,routeArea(r,id)))return false;
    r.hero.follow=id;
    return true
  }
  function nearby(r){
    const t=r.tiles[r.pos],hero=r.hero;
    if(!hero||!t?.field||r.battle)return '';
    let nearest='',min=INTERACT;
    for(const id of ['chest','gate','site','merchant','door',...objectives(t).map(p=>p.id),...t.field.mobs.map(m=>m.id)]){
      const obj=target(r,id);
      if(!obj)continue;
      const d=dist(obj,hero);
      if(d<=INTERACT&&id===hero.follow)return id;
      if(obj.wild&&obj.passive&&nearest&&(nearest==='merchant'||!nearest.startsWith('m')))continue;
      if(d<=min){min=d;nearest=id}
    }
    return nearest;
  }
  function party(r,id){
    const m=target(r,id);
    if(!m?.home||m.wild&&(m.wild.echo||locked(r,m,m.kind)))return [];
    if(boss(m.kind)||m.passive)return [m.id];
    const others=r.tiles[r.pos].field.mobs.filter(n=>
      n!==m&&!n.dead&&!n.passive&&!boss(n.kind)&&dist(n,m)<=JOIN);
    others.sort((a,b)=>dist(a,m)-dist(b,m)||a.id.localeCompare(b.id));
    const spec=root.FogBeasts?.[m.kind];
    const old=others.filter(n=>!root.FogBeasts?.[n.kind]);
    if(!spec&&old.length>=2)return [id,old[0].id,old[1].id];
    const companion=others.find(n=>spec?spec.ally===n.kind:!root.FogBeasts?.[n.kind]||root.FogBeasts[n.kind].ally===m.kind);
    return companion?[id,companion.id]:[id];
  }
  function shift(g,p,dx,dz){
    const before={x:p.x,z:p.z};
    if(legal(g,p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
    else{
      if(legal(g,p.x+dx,p.z))p.x+=dx;
      if(legal(g,p.x,p.z+dz))p.z+=dz;
    }
    if(dist(before,p)<1e-6)return false;
    p.face=facing(before,p);return true
  }
  function advance(g,p,q,speed){
    const length=dist(p,q);
    if(length<1e-5)return false;
    const fraction=Math.min(speed/length,1);
    return shift(g,p,(q.x-p.x)*fraction,(q.z-p.z)*fraction)
  }
  function walk(r,dt,keys){
    const h=r.hero,g=graph(r),speed=SPEED*(r.tiles[r.pos]?.quest?.type==='wind'&&r.tiles[r.pos].quest.mainReady?1.3:1);
    const down=(a,b)=>Number(!!(keys?.has(a)||keys?.has(b)));
    const dx=down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
    const dz=down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
    h.moving=false;
    if(dx||dz){
      stop(r);
      const d=speed*dt/Math.hypot(dx,dz);
      h.moving=shift(g,h,dx*d,dz*d);
    }else{
      const path=routes.get(r);
      if(!path?.length)return;
      const focus=h.follow&&target(r,h.follow);
      if(h.follow&&!focus){stop(r);return}
      if(focus?.home&&dist(focus,r.waypoint)>.8){
        if(!go(r,focus.id)){stop(r);return}
      }
      const route=routes.get(r),point=route[0];
      h.moving=advance(g,h,point,speed*dt);
      if(dist(h,point)<.001){if(legal(g,point.x,point.z)){h.x=point.x;h.z=point.z}route.shift()}
      if(!h.moving&&route[0]===point||!route.length&&!h.follow)stop(r);
    }
    const idx=tileAt(g,h.x,h.z);
    if(idx!==r.pos){
      for(const m of r.tiles[r.pos].field.mobs)if(!m.dead&&m.state==='chase')sendHome(m);
      revisit(r,idx);
      r.pos=idx;
      if(h.follow)stop(r);
    }
  }
  function pursue(r,m,to,dt,speed,area=r){
    const g=graph(r);
    let path=hunts.get(m);
    if(!path?.length||dist(path.at(-1),to)>.9){
      path=plan(area,m,to);
      if(!path)return;
      hunts.set(m,path);
    }
    const p=path[0];
    m.moving=advance(g,m,p,speed*dt);
    if(!m.moving||dist(m,p)<.001)path.shift();
  }
  function creatures(r,dt){
    const h=r.hero,g=graph(r);
    const notice=WAKE-(root.FogRelics?.shoes(r)||0);
    let contact='';
    for(const [index,t] of r.tiles.entries()){
      const here=index===r.pos;
      const list=t.field.mobs;
      for(const m of list){
        if(m.dead)continue;
        m.moving=false;
        if(!here&&m.state==='patrol')continue;
        const d=dist(m,h);
        if(m.passive&&m.state==='chase')sendHome(m);
        // 游荡怪在玩家靠近时带路，跟丢时等候。货单和密室仍由玩家亲自互动。
        if(here&&m.state==='patrol'&&!m.wild?.returned&&(m.kind==='R01'||m.kind==='R02'&&t.cleared||
            m.wild&&m.kind[0]==='R'&&m.kind!=='R02')){
          const point=m.kind==='R02'?'secret':t.quest?.type==='tide'?'gauge':'clue';
          const destination=t.quest?.points.find(p=>p.kind===point)|| (m.wild&&t.field.site);
          if(destination){
            const gap=dist(m,destination);
            if(d<=8&&gap>2.8)pursue(r,m,destination,dt,3.4,routeArea(r,m.id));
            else if(gap>0)m.face=facing(m,destination);
            continue
          }
        }
        if(m.state==='chase'&&(!here||d>BREAK||dist(h,m.home)>14||h.safe>0))sendHome(m);
        // 西路和东路的风险由玩家选择。先读标尺或爆破注记，再触发这里的自动追击。
        const waiting=!t.polluted&&(t.quest?.type==='tide'&&!t.quest.gaugeRead||t.quest?.type==='fracture'&&!t.quest.clue);
        if(m.state==='patrol'&&here&&!waiting&&!m.passive&&h.safe<=0&&d<=(m.main||boss(m.kind)?WAKE:notice))m.state='chase';
        if(m.state==='return'){
          if(dist(m,m.home)<.1){
            m.state='patrol';hunts.delete(m)
          }else pursue(r,m,m.home,dt,3.7);
        }else if(m.state==='chase'){
          if(d>CONTACT)pursue(r,m,h,dt,4.1);
          if(dist(m,h)<=CONTACT&&!contact)contact=m.id;
        }else{
          m.phase=(m.phase+dt*.72)%TAU;
          const dest={x:m.home.x+Math.cos(m.phase)*1.28,z:m.home.z+Math.sin(m.phase)*.95};
          m.moving=advance(g,m,dest,dt*1.08);
        }
      }
      if(here){
        for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){
          const m=list[a],n=list[b],d=dist(m,n);
          if(m.dead||n.dead||m.wild?.echo||n.wild?.echo||d>=1.48)continue;
          const dx=d?(m.x-n.x)/d:1,dz=d?(m.z-n.z)/d:0,f=(1.48-d)/2;
          shift(g,m,dx*f,dz*f);shift(g,n,-dx*f,-dz*f)
        }
      }
    }
    return contact;
  }
  function step(r,dt,keys){
    if(r.battle||r.done||!Number.isFinite(dt))return '';
    if(!r.hero||!r.tiles.at(-1).field||!graphs.has(r))ensure(r);
    const h=r.hero;
    // 短子步防止低帧率下跳过接触范围或整块障碍。
    let remain=clamp(dt,0,1);
    while(remain>1e-8){
      const delta=Math.min(remain,.032);remain-=delta;
      h.safe=Math.max(0,(h.safe||0)-delta);
      walk(r,delta,keys);
      let id=creatures(r,delta);
      if(!id&&h.follow){
        const obj=target(r,h.follow);
        if(obj&&dist(h,obj)<=INTERACT)id=h.follow;
        else if(!routes.get(r)?.length)stop(r);
      }
      if(id){
        const obj=target(r,id);if(obj)h.face=facing(h,obj);
        stop(r);return id;
      }
    }
    return '';
  }
  function refresh(r){
    stop(r);graphs.delete(r);return ensure(r)
  }
  return {ensure,travel,move,go,nearby,party,observe,challenge,step,retreat,stop,objectives,refresh,toEdge,crossing,approach};
};
})(typeof window==='undefined'?globalThis:window);
