// 署名：Codex（OpenAI）｜2026-12-27｜统一原招可用性和法术主攻判定，隔离过载专属效果。
// 署名：Codex（OpenAI）｜2026-12-26｜校准砝码仍仅接受轻击和过载的精确击杀。
// 署名：Codex（OpenAI）｜2026-12-26｜通用主攻承接法术直伤，排除轻击和过载的专属次数。
// 署名：Codex（OpenAI）｜2026-12-25｜共用空间判定与互斥组，隔离预付轻击和复层护盾的重复收益。
// 署名：Codex（OpenAI）｜2026-12-25｜第二、三批遗物的探索效果、空间判定、战前快照、单次结算与存档。
(function(root){
'use strict';
const defs=root.RELICS, extras=Object.values(defs).filter(o=>o.power);
const restore=(r,n)=>{r.hp=Math.min(r.maxHp,r.hp+n)};
const count=(f,key)=>f[key]=(f[key]||0)+1;
const armed=(r,id)=>r.pack?.items?Object.hasOwn(r.pack.items,id):r.relics?.includes(id);
// 战内只读本战装配。B/W/X 增强原招，S 独立施放。旧版无研习时保留初始五招。
function actions(r,b=r.battle){
  const kit=r.training||b?.station?.kit||r.station?.kit||{};
  const ids=b?b.arts?.ids:root.FogArts?.selected?.(r);
  const original=k=>{
    const id=ids?.[k];
    if(!id)return !r.learning||!!r.training;
    const art=root.FogArts?.byId[id];
    return art?!art.spell&&art.slot===k+1:/^[BWX]/.test(id)
  };
  const variant=kit.heal==='mini'||kit.heal==='slow';
  const canHeal=(b?.gear||r.gear?.slots)?.armor!=='DX10';
  return {light:true,guard:true,basic:!kit.shield||kit.shield==='basic',
    overload:(!kit.attack||kit.attack==='overload')&&original(2),
    aid:canHeal&&(variant||original(3)),standardAid:canHeal&&!variant&&original(3),jam:original(4)}
}
function compatibility(r,id,b=r.battle){
  const item=defs[id];
  if(!item)return null;
  const enabled=actions(r,b),routes=item.actionRoutes||[[]];
  const available=routes.map(route=>route.every(key=>enabled[key]));
  return {status:available.every(Boolean)?'active':available.some(Boolean)?'partial':'inactive',
    available,spellMain:!!item.spellMain}
}
// 反制轻重描述的是主攻类型，不授予 F1 / F3 身份。动作编号永远不作槽位下标。
function main(k,p){
  if(k===0||k===2)return true;
  return (k===5||k===6||k===7)&&(p?.counterType==='light'||p?.counterType==='heavy')&&
    !!p.effects&&('hit' in p.effects||'all' in p.effects)
}
function spellBonus(p,add){
  if(!main(p.actionId,p)||p.actionId<5)return null;
  return (id,value)=>{
    if(defs[id]?.spellMain&&Number.isFinite(value)&&value)add(id,'main',value)
  }
}
function value(r,id){
  const lit=r.lit;
  if(!armed(r,id))return 0;
  const tier=lit?.item===id?(lit.strong?2:1):r.job==='mechanic'&&lit?.strong&&lit.parallel===id?1:0;
  return defs[id].power[tier]
}
// 复用背包的旋转、实格和空洞判定。只有装入空间件时才建立占用图。
let grid;
function spatial(r){
  const items=r.pack?.items;
  if(!items||!root.createPack)return {};
  const layout=root.FogRelicJourney?.spatial?.(r)||{};
  if(!items.corner&&!items.spring&&!items.bridge)return layout;
  grid??=root.createPack({});
  const board=Array(25).fill(null),spots={};
  for(const [id,pose] of Object.entries(items)){
    const cells=grid.cells(id,pose)||[];
    spots[id]=cells;
    for(const i of cells)board[i]=id
  }
  const adj=(a,b)=>Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1;
  const active=layout;
  if(items.corner){
    const cells=spots.corner,rows=new Set(cells.map(i=>Math.floor(i/5))),cols=new Set(cells.map(i=>i%5));
    active.corner=board.some((k,i)=>defs[k]?.size===1&&rows.has(Math.floor(i/5))&&cols.has(i%5))
  }
  if(items.spring){
    const middle=spots.spring[1];
    active.spring=board.some((k,i)=>!k&&adj(i,middle))
  }
  if(items.bridge){
    const touching=board.filter((k,i)=>k&&k!=='bridge'&&spots.bridge.some(j=>adj(i,j)));
    active.bridge=touching.some(k=>defs[k].size===1)&&touching.some(k=>defs[k].size>=6)
  }
  return active
}
function snapshot(r,stats,equipped,tier,giftType){
  for(const o of extras)if(equipped(o.id))stats[o.id]=o.power[tier(o.id)];
  if(stats.corner||stats.spring||stats.bridge){
    const active=spatial(r);
    for(const id of ['corner','spring','bridge'])if(stats[id]&&!active[id])stats[id]=0
  }
  if(stats.printer){
    const stamp=r.latestStamp??r.tiles?.findLast(t=>t.kind!=null)?.kind;
    const route=giftType(stamp);
    if(route===0)stats.mapLight=stats.printer;
    if(route===1)stats.mapShield=stats.printer-2;
    if(route===2)stats.mapHeal=stats.printer*2-4
  }
  if(stats.homing)stats.homing=Math.min(stats.homing,r.tiles?.[r.pos]?.homing||0);
  // 历史快照或外部试配数据可能带入同组物。装入检查以外再守住结算边界。
  for(const group of root.FogRelicGroups||[['pump','cannon']]){
    const active=group.filter(id=>stats[id]);
    for(const duplicate of active.slice(1))stats[duplicate]=0
  }
}
function wind(r,s){
  if(s.kite)r.storedWind=Math.max(r.storedWind||0,s.kite)
}
function branch(r,t){
  const power=value(r,'homing');
  if(power)t.homing=power
}
function ticket(r,s){
  const act=Math.max(1,Math.ceil(r.pos/6));
  const spent=r.spentTickets??={};
  if(spent[act])return 0;
  spent[act]=true;
  const gain=s.ticket||0;
  r.gold+=gain;
  return gain
}
function compass(r){
  const cache=r.tiles[r.pos]?.cache,h=r.hero;
  if(!cache||cache.taken||!h||!armed(r,'pendulum'))return null;
  const x=cache.x-h.x,y=cache.z-h.z;
  return Math.hypot(x,y)<=value(r,'pendulum')?Math.atan2(y,x):null
}
function begin(r,b,t){
  b.relicFx={wind:Math.min(r.storedWind||0,b.stats.kite||0)};
  if(!r.training){delete t.homing;delete r.storedWind}
}
function victory(r,b,t){
  if(b.stats.cashbox&&!r.training&&!t.cashPaid&&t.enemy!=='boss'&&t.enemy!=='hawks'&&t.task!=='boss'&&
     b.charge-r.stored-Number(b.bottleHeal>0)>=1){
    b.cashGold=b.stats.cashbox;b.loot+=b.cashGold;t.cashPaid=true
  }
}
function answer(b,ok,mode,full){
  const f=b.relicFx??={},s=b.stats;
  if(!ok){delete f.lastMode;return}
  if(s.medkit&&f.second&&f.wait>0)f.wait--;
  if(full&&s.spill&&!f.spillUsed){f.spill=s.spill;f.spillUsed=true}
  if(s.tuner&&f.lastMode&&f.lastMode!==mode&&!f.tunerUsed){f.tuner=s.tuner;f.tunerUsed=true}
  f.lastMode=mode
}
function loadout(r,kit,overload){
  const b=r.battle,s=b?.stats,f=b?.relicFx||{};
  // 原招费用钩子早于法术覆盖槽位，先在本次只读配装中统一判断可用分支。
  const enabled=kit.relicActions=actions(r,b);
  if(!s)return;
  if(s.medkit&&enabled.standardAid){
    kit.names[3]=f.second?'第二针':'第一针';kit.costs[3]=1;
    if(f.wait>0)kit.blocked[3]='还需答对 '+f.wait+' 题'
  }
  if(overload&&enabled.overload&&(f.bursts||0)<2&&(s.pump||s.cannon)){
    kit.names[2]=s.pump?'定量过载':'排空过载';
    kit.costs[2]=kit.overloadUse=s.pump?3:5
  }
}
function holds(b,mark){
  const e=mark&&b?.foes[mark.idx];
  return e&&e.hp>0&&e.turn===mark.turn&&e.left>0&&e.intent.ring!==2
}
function combo(f,i){return f.older===i&&f.last!==i&&(f.reels||0)<2}
// 预览时不消耗触发次数。用实际的轻击花费判断风隙簧。
function preview(r,p,kit,s,basic,overload){
  const b=r.battle,f=b?.relicFx||{},i=b?.target;
  if(s.medkit){
    p.healWait=f.wait||0;
    p.heal=f.second?s.medkit:Math.max(0,p.heal-9)
  }
  if(s.mapHeal&&!f.second)p.heal+=s.mapHeal;
  if(basic){
    if(s.mapShield&&(f.shields||0)<2)p.shield+=s.mapShield;
    if(f.spill)p.shield+=f.spill;
    if(holds(b,f.ratchet)&&(f.ratchets||0)<2)p.shield+=s.ratchet
  }
  if(s.mapLight&&(f.lights||0)<2)p.light+=s.mapLight;
  if(!b)return;
  let bonus=f.transfer||0;
  if(s.reel&&combo(f,i))bonus+=s.reel;
  if(s.homing&&f.consecutive===i&&(f.pairs||0)<2)bonus+=s.homing;
  p.light+=bonus;
  if(s.ember&&f.ember===i)p.light+=s.ember;
  if(s.spring&&kit.costs[0]>0&&b.charge-kit.costs[0]===1&&(f.springs||0)<2)p.light+=s.spring;
  if(holds(b,f.whistle)&&f.whistle.idx!==i&&(f.whistles||0)<2)p.light+=s.whistle;
  if(overload||kit.variant)p.overload+=bonus;
  if(overload){
    p.overload+=f.loaded||0;
    if((f.bursts||0)<2)p.overload+=s.pump||s.cannon||0
  }
  if(f.tuner)p.jamDamage=f.tuner
}
// 仅在整次主攻及其副击结算后处理。精确击杀按护甲和蛛丝吸收后的实际伤害判定。
function hit(r,b,k,i,before,amount,used){
  const s=b.stats,f=b.relicFx??={},foe=b.foes[i];
  const overload=k===2&&actions(r,b).overload;
  f.transfer=0;
  if(k===0){
    count(f,'lights');
    if(s.spring&&used!==0&&b.charge===1&&(f.springs||0)<2)count(f,'springs');
    if(f.ember===i)delete f.ember;
    if(holds(b,f.whistle)&&f.whistle.idx!==i)count(f,'whistles')
  }else if(overload){
    count(f,'bursts');f.loaded=0;
    if(s.ember&&!f.emberUsed&&foe.hp>0){f.ember=i;f.emberUsed=true}
  }
  delete f.whistle;
  if(foe.hp<=0){
    const excess=amount-before.armor-before.hp;
    if((k===0||overload)&&s.scale&&!f.precise&&Math.abs(excess)<1e-7){restore(r,s.scale);f.precise=true}
    if(s.hook&&!f.hooked&&excess>0&&b.foes.some(e=>e.hp>0)){
      f.transfer=Math.min(s.hook,excess);f.hooked=true
    }
  }
  if(s.relay&&!f.relayUsed&&f.last!==i&&b.foes[f.last]?.hp>0){
    f.relay=f.last;f.relayUsed=true
  }
  if(s.homing&&f.consecutive===i){delete f.consecutive;count(f,'pairs')}
  else f.consecutive=i;
  // 线轮末击不能同时当下一组首击，换防扣仍须查看紧邻的主攻。
  if(s.reel&&combo(f,i)){count(f,'reels');delete f.older;f.endOfReel=true}
  else if(f.endOfReel){delete f.endOfReel;delete f.older}
  else f.older=f.last;
  f.last=i;
}
function aid(b,excess){
  const f=b.relicFx??={},s=b.stats;
  if(f.second)return;
  if(s.pouch)f.buffer=Math.min(s.pouch,Math.max(0,excess));
  if(s.medkit){f.wait=2;f.second=true;b.healed=false}
}
function cast(r,b,k,i,stripped,basic,strike,used){
  const s=b.stats,f=b.relicFx??={},foe=b.foes[i];
  if(k===1&&basic){
    count(f,'shields');f.basic=true;f.absorbed=false;f.spill=0;
    if(holds(b,f.ratchet))count(f,'ratchets')
  }
  delete f.ratchet;
  if(k===4){
    if(stripped>0&&s.rivet&&!f.riveted){restore(r,Math.min(stripped,s.rivet));f.riveted=true}
    if(f.tuner){strike(b,foe,f.tuner);f.tuner=0}
    const mark={idx:i,turn:foe.turn};
    if(s.whistle)f.whistle=mark;
    if(s.ratchet)f.ratchet=mark
  }
  if(used!==0&&!b.charge&&s.bridge&&!f.bridge&&(f.bridges||0)<2){
    f.bridge=s.bridge;count(f,'bridges')
  }
}
function expire(r,b){
  const s=b.stats,f=b.relicFx;
  if(!f?.basic||!b.shield)return;
  if(f.absorbed){
    if(s.sponge&&!f.squeezed){restore(r,Math.min(s.sponge,b.shield));f.squeezed=true}
  }else if(s.washer&&!f.washerUsed){f.washer=s.washer;f.washerUsed=true}
  f.basic=false
}
function protect(b,i,blocked,loss){
  const s=b.stats,f=b.relicFx??={};
  if(!blocked&&!b.foes[i].intent.damage)return 0;
  if(f.basic&&blocked){
    f.absorbed=true;
    if(b.shield<=0){
      f.basic=false;
      if(!f.layerBroken&&s.winch&&!f.loaded&&(f.windings||0)<2){f.loaded=s.winch;count(f,'windings')}
    }
  }
  let left=loss;
  if(left>0&&s.corner&&!f.cornerUsed){left=Math.max(0,left-s.corner);f.cornerUsed=true}
  if(left>0&&s.rope&&!f.ropeUsed&&f.previous!==i&&b.elapsed-f.time<=2+1e-8){
    left=Math.max(0,left-s.rope);f.ropeUsed=true
  }
  if(s.rope){f.time=b.elapsed;f.previous=i}
  if(left>0&&f.buffer){left=Math.max(0,left-f.buffer);f.buffer=0}
  if(left>0&&f.wind&&(f.gusts||0)<2){left=Math.max(0,left-f.wind);count(f,'gusts')}
  if(f.relay===i){left=Math.max(0,left-s.relay);delete f.relay}
  if(left>0&&f.washer){left=Math.max(0,left-f.washer);f.washer=0}
  if(left>0&&f.bridge){left=Math.max(0,left-f.bridge);f.bridge=0}
  return loss-left
}
function injury(r,b,before){
  const f=b.relicFx??={},s=b.stats;
  if(s.wax&&!f.waxUsed&&before>r.maxHp/2&&r.hp>0&&r.hp<=r.maxHp/2){restore(r,s.wax);f.waxUsed=true}
}
function spellPlan(b,p,add){
  const f=b.relicFx||{},s=b.stats,i=p.target;
  const bonus=spellBonus(p,add);
  if(!bonus)return;
  bonus('hook',f.transfer);
  if(combo(f,i))bonus('reel',s.reel);
  if(f.consecutive===i&&(f.pairs||0)<2)bonus('homing',s.homing)
}
root.FogRelics={actions,compatibility,main,spellBonus,spellPlan,spatial,snapshot,wind,branch,ticket,compass,shoes:r=>value(r,'shoes'),begin,victory,
  answer,loadout,preview,hit,aid,cast,expire,protect,injury};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜按主目标实伤与实耗结算换手、过载、归零和斩杀。
// 署名：Codex（OpenAI）｜2026-12-26｜法术主攻按整次命中处理换手与斩杀，不重复触发过载和追击。
// 署名：Codex（OpenAI）｜2026-12-25｜第四批 043–060、085–096 的轻击、实耗、换手和斩杀。预览与命中共用同一次伤害计算。
(function(root){
'use strict';
const available=(s,f,id,cap=1)=>s[id]>0&&(f[id]||0)<cap;
const spend=(f,id)=>f[id]=(f[id]||0)+1;
const heal=(r,n)=>{r.hp=Math.min(r.maxHp,Math.round((r.hp+n)*1000)/1000)};
const main=(k,p)=>root.FogRelics.main(k,p);
const switched=(f,i)=>f.previous!=null&&f.previous!==i;
const oneRight=(b,shot)=>shot&&b.n-shot.n===1&&b.ok-shot.ok===1;

function begin(r,b){
  b.attackFx={};
}

function answer(r,b,ok){
  const f=b.attackFx??={},s=b.stats;
  // 折页刀等下一次成功出招，压字机等下一次轻击，各自从头蓄力。
  if(available(s,f,'r045')&&f.fold!==2)f.fold=ok?(f.fold||0)+1:0;
  if(available(s,f,'r048',2)&&f.press!==2)f.press=ok?(f.press||0)+1:0;
  if(f.zero!=null&&f.zero<2)f.zero=ok?f.zero+1:0;
  delete f.recoil;
}

function loadout(r,kit,overload){
  const b=r.battle;
  if(!b)return;
  const f=b.attackFx||{},s=b.stats,n=f.lights||0;
  if(s.r060&&n<4){
    kit.lightRepriced=true;
    kit.costs[0]=n%2?0:2;
    kit.names[0]=n%2?'联票轻击':'预付轻击';
  }else if(s.r048&&f.press===2){
    kit.lightRepriced=true;
    kit.costs[0]=2;
    kit.names[0]='压字轻击';
  }
  if(overload&&kit.relicActions.overload&&s.r054&&(f.bursts||0)<2){
    kit.costs[2]=kit.overloadUse=f.bursts?3:4;
    kit.names[2]=f.bursts?'风箱二段':'风箱一段';
  }
}

// 多段只在原本的致死段或末段判断斩杀。照面已由法术方案扣过，剩余段不会打到尸体。
// 在独立的敌人与装备快照上预判段间新生护甲，开战快照和实战触发次数保持不变。
function lastSegment(b,p,foe,armor,silk){
  const e={...foe,armor,silk,intent:{...foe.intent}};
  const view={...b,gearFx:{...b.gearFx},foes:b.foes.map(other=>other===foe?e:other)};
  for(const [index,damage] of p.hits.entries()){
    const need=e.hp+e.silk+(p.bypass?0:e.armor)-damage;
    if(need<=0||index===p.hits.length-1)return {index,need};
    const hp=e.hp,priorArmor=e.armor,web=Math.min(e.silk,damage);
    const blocked=p.bypass?0:Math.min(e.armor,damage-web);
    e.silk-=web;e.armor-=blocked;e.hp-=damage-web-blocked;
    p.rules?.afterStrike?.(view,e,hp,priorArmor);
    if(view.mutation===1&&!e.mutated&&e.hp<=e.max/2){
      e.armor+=root.FogGear?.newArmor?.(view,e,12)??12;
      e.mutated=true
    }
  }
}

// 预测当前技能实际经过的防护。断丝、装备削甲、挑丝梭、折页刀依次处理。
// 只记下新增的削减量，真正出手时发动相应分支，不能在过载预览里混入折页刀。
function finishPlan(b,p,k,raw){
  const s=b.stats,f=b.attackFx||{},foe=b.foes[b.target],light=k===0;
  const gearStrip=light?p.strip:(p.stripOverload??p.strip);
  let armor=Math.max(0,foe.armor-gearStrip);
  let silk=light&&foe.kind==='M03'&&foe.intent.web===b.target?0:(foe.silk||0);
  const plan={strip:0,silk:0,amount:raw};
  if(available(s,f,'r086')&&switched(f,b.target)&&(silk||armor)){
    plan.shuttle=true;
    plan.silk=Math.min(silk,s.r086);
    plan.strip=Math.min(armor,s.r086-plan.silk);
    armor-=plan.strip;silk-=plan.silk;
  }
  if(light&&f.fold===2&&foe.hp===foe.max){
    const cut=Math.min(armor,s.r045);
    plan.fold=true;
    plan.strip+=cut;armor-=cut;
    plan.amount+=s.r045-cut;
  }
  // 斩杀只算一次。锯/铆机增加的主伤害也要先打穿残余防护。绕甲不绕丝。
  const segment=p.hits?.length>1&&(s.r093||s.r095||s.r096)?lastSegment(b,p,foe,armor,silk):null;
  const need=segment?.need??(foe.hp+silk+(light||!p.bypass?armor:0)-plan.amount);
  if(need>=1){
    if(available(s,f,'r095',2)&&need<=s.r095){
      plan.finish='r095';plan.amount+=need;
    }else if(available(s,f,'r096',2)&&need<=s.r096-2){
      plan.finish='r096';plan.amount+=s.r096;
    }
  }else if(need<=-1&&available(s,f,'r093')&&-need<=s.r093){
    plan.finish='r093';plan.trim=-need;plan.amount+=need;
  }
  if(segment&&plan.finish){
    plan.hits=p.hits.slice(0,segment.index+1);
    plan.hits[segment.index]+=plan.amount-raw;
    plan.amount=plan.hits.reduce((sum,n)=>sum+n,0);
  }
  return plan;
}

function preview(r,p,kit,s,basic,overload){
  const b=r.battle;
  if(!b)return;
  const f=b.attackFx||{},i=b.target,e=b.foes[i],prior=b.foes[f.previous];
  const can=(id,cap)=>available(s,f,id,cap);
  const plan=p.attackPlan={basic,overload};
  if(s.r043&&b.lastSkill==null&&b.ok===1)p.light+=s.r043;
  if(can('r044')&&oneRight(b,f.light)){plan.jump=true;p.light+=s.r044}
  if(can('r047',2)&&f.rail&&!f.railShield&&b.ok-f.rail.ok>=2&&b.n-f.rail.n===b.ok-f.rail.ok){
    plan.rail=f.rail.i===i?'light':'shield';
    if(plan.rail==='light')p.light+=s.r047;
  }
  if(s.r048&&f.press===2)p.light+=s.r048;
  if(f.temperature===3)p.light+=s.r053;
  if(f.chain===3)p.light+=s.r059;
  if(s.r060&&(f.lights===1||f.lights===3))p.light+=s.r060;
  let bonus=(f.tooth?s.r055:0)+(f.zero===2?s.r058:0);
  if(can('r087')&&switched(f,i)&&prior?.hp>0&&e.left<prior.left){
    plan.faster=true;bonus+=s.r087;
  }
  if(can('r090',2)&&f.route?.length===2&&f.route[0]!==i&&f.route[1]===i){
    plan.turnout=true;bonus+=s.r090;
  }
  p.light+=bonus;
  if(basic){
    if(can('r046')&&b.lastSkill===0&&f.light?.loss>0&&oneRight(b,f.light)){
      plan.returnShield=true;p.shield+=Math.min(f.light.loss,s.r046);
    }
    if(f.railShield)p.shield+=s.r047;
    if(f.temperature===4)p.shield+=s.r053;
    if(can('r056')&&f.lastCost===2&&kit.costs[1]===1){plan.halve=true;p.shield+=s.r056}
    if(f.twin)p.shield+=s.r088;
  }
  // 署名：Codex（OpenAI）｜2026-12-25｜双切先把轻击分给主副目标，再判断主目标斩杀。
  if(p.split)root.FogStationBattle?.split(b,p);
  plan.light=finishPlan(b,p,0,p.light);
  p.light=plan.light.amount;
  if(overload||kit.variant){
    p.overload+=bonus;
    if(overload&&can('r052')&&b.relicFx?.basic&&b.relicFx.absorbed&&b.guard>0&&b.shield>0){
      plan.dropShield=true;p.overload+=s.r052;
    }
    if(overload&&s.r054&&(f.bursts||0)<2)p.overload+=s.r054;
    plan.burst=finishPlan(b,p,2,p.overload);
    p.overload=plan.burst.amount;
  }
}

function beforeCast(r,b,k,i,p,used){
  const f=b.attackFx??={},s=b.stats,plan=p.attackPlan;
  f.paidToZero=used>0&&b.charge===used;
  if(main(k,p)&&switched(f,i)&&available(s,f,'r085')&&b.foes[i].hp===b.foes[i].max){
    heal(r,s.r085);spend(f,'r085');
  }
  if(k===2&&plan.dropShield){
    b.guard=0;b.shield=0;b.refundReady=false;b.mirrorShield=false;
    b.relicFx.basic=false;
    if(b.tactics)b.tactics.basic=false;
    spend(f,'r052');
  }
}

function beforeHit(r,b,k,i,p){
  const a=k===0?p.attackPlan.light:p.attackPlan.burst,e=b.foes[i],f=b.attackFx;
  if(a.silk){
    e.silk-=a.silk;
    if(!e.silk)delete e.silkSource;
  }
  e.armor-=a.strip;
  if(a.fold)spend(f,'r045');
  if(a.shuttle)spend(f,'r086');
}

// 此时主副击已经打完。寄信筒先寄回主击实际打掉的生命，再让双针表比较。
// 附伤调用底层伤害结算，不发送主攻事件，不能继续连锁斩杀。
function hit(r,b,k,i,before,amount,p,used,strike){
  const s=b.stats,f=b.attackFx,e=b.foes[i],old=b.foes[f.previous],a=p.attackPlan;
  const loss=before.hp-e.hp,change=switched(f,i);
  if(a.faster)spend(f,'r087');
  if(change&&old?.hp>0&&loss>=2&&available(s,f,'r089',2)){
    strike(b,old,Math.min(s.r089,Math.floor(loss/2)));spend(f,'r089');
  }
  if(change&&old?.hp>0&&e.hp>0&&Math.abs(old.hp-e.hp)<=3&&available(s,f,'r088')){
    f.twin=true;spend(f,'r088');
  }
  if(s.r090){
    if(a.turnout){f.route=[];spend(f,'r090')}
    else f.route=[...(f.route||[]).slice(-1),i];
  }
  f.previous=i;
  if(k===0){
    if(a.jump)spend(f,'r044');
    f.light={n:b.n,ok:b.ok,loss};
    if(a.rail){
      spend(f,'r047');delete f.rail;
      if(a.rail==='shield')f.railShield=true;
    }else f.rail={i,n:b.n,ok:b.ok};
  }else{
    delete f.rail;
    if(k===2&&a.overload&&s.r049&&!f.bursts&&e.hp>0&&e.hp<=e.max/4)heal(r,s.r049);
  }
  if(e.hp>0)return;
  const excess=amount-before.armor-before.hp;
  // 先确认主目标真的倒下。多段之间可能出现新护甲，预览不扣斩杀次数。
  const finisher=k===0?a.light:a.burst;
  if(finisher?.finish){
    spend(f,finisher.finish);
    if(finisher.trim&&Math.abs(excess)<1e-7)f.trim=finisher.trim;
  }
  if(Math.abs(excess)<1e-7){
    const t=r.tiles[b.step];
    if(s.r091&&!r.training&&t&&!t.punchPaid&&t.task!=='boss'&&!root.FogDeep?.is(b.enemy)&&!['boss','hawks'].includes(t.enemy)&&!['boss','hawks'].includes(b.enemy)){
      t.punchPaid=true;b.punchGold=s.r091;r.gold+=s.r091;
    }
    if(available(s,f,'r094')){
      let next=null;
      for(const enemy of b.foes)if(enemy.hp>0&&(!next||enemy.left<next.left))next=enemy;
      if(next){strike(b,next,s.r094);spend(f,'r094')}
    }
  }else if(available(s,f,'r092')){
    const rest=excess-(b.relicFx?.transfer||0);
    if(rest>0){heal(r,Math.min(rest,s.r092));spend(f,'r092')}
  }
}

function cast(r,b,k,i,p,used){
  const s=b.stats,f=b.attackFx,a=p.attackPlan,zero=f.paidToZero;
  delete f.paidToZero;
  if(f.fold===2)f.fold=0;
  if(main(k,p)){
    delete f.tooth;
    if(f.zero===2){spend(f,'r058');delete f.zero}
  }
  if(k===0){
    spend(f,'lights');
    if(f.press===2){spend(f,'r048');f.press=0}
    if(f.temperature===3)delete f.temperature;
  }else if(k===1&&a.basic){
    if(a.returnShield)spend(f,'r046');
    if(a.halve)spend(f,'r056');
    if(f.temperature===4)delete f.temperature;
    delete f.railShield;delete f.twin;
  }else if(k===2&&a.overload){
    spend(f,'bursts');
    if(zero&&available(s,f,'r050')){f.recoil=s.r050;spend(f,'r050')}
    if(used===4&&available(s,f,'r051')){f.flask=s.r051;spend(f,'r051')}
    if(s.r053&&!f.temperature&&(f.temps?.length||0)<2&&!f.temps?.includes(used)&&used>=3&&(used!==4||a.basic)){
      (f.temps??=[]).push(used);
      if(used===5)heal(r,s.r053);
      else f.temperature=used;
    }
  }else if(k===4&&f.flask){
    heal(r,f.flask);delete f.flask;
  }
  if(!main(k,p)&&zero&&available(s,f,'r055')){f.tooth=true;spend(f,'r055')}
  if(available(s,f,'r057')){
    if(used!==1)f.abacus=[];
    else{
      const seq=f.abacus??=[];
      seq.push(k);
      if(seq.length===3){
        if(seq[0]!==k||seq[1]!==k){heal(r,s.r057);spend(f,'r057')}
        seq.shift();
      }
    }
  }
  if(available(s,f,'r058')&&f.zero!==2){
    if(zero)f.zero=0;
    else delete f.zero;
  }
  // 计功链的两位分别表示恰好一费和至少两费。释放强化轻击时仍在暂停期。
  if(available(s,f,'r059',2)){
    if(f.chain===3){
      if(k===0){spend(f,'r059');f.chain=0}
    }else if(used>0)f.chain=(f.chain||0)|(used===1?1:2);
  }
  f.lastCost=used;
}

function protect(r,b,i,blocked,loss){
  const f=b.attackFx;
  if(!f?.recoil)return 0;
  const amount=Math.min(loss,f.recoil);
  delete f.recoil;
  return amount;
}
function protectTrim(r,b,i,blocked,loss){
  const f=b.attackFx;
  if(!f?.trim||loss<=0)return 0;
  const amount=Math.min(loss,f.trim);
  delete f.trim;
  return amount;
}
function spellPlan(b,p,add){
  const s=b.stats,f=b.attackFx||{},i=p.target,e=b.foes[i],old=b.foes[f.previous];
  p.attackPlan={};
  const bonus=root.FogRelics.spellBonus(p,add);
  if(!bonus)return;
  if(f.tooth)bonus('r055',s.r055);
  if(f.zero===2)bonus('r058',s.r058);
  if(available(s,f,'r087')&&switched(f,i)&&old?.hp>0&&e.left<old.left){
    p.attackPlan.faster=true;bonus('r087',s.r087)
  }
  if(available(s,f,'r090',2)&&f.route?.length===2&&f.route[0]!==i&&f.route[1]===i){
    p.attackPlan.turnout=true;bonus('r090',s.r090)
  }
}
function spellFinish(b,p,raw,rules){
  if(!main(p.actionId,p))return;
  const fx=p.effects;
  return p.attackPlan.burst=finishPlan(b,{strip:fx.strip||0,bypass:fx.pierce,hits:p.mainHits,rules},p.actionId,raw)
}
root.FogRelicAttacks={spellPlan,spellFinish,begin,answer,loadout,preview,beforeCast,beforeHit,hit,cast,protect,protectTrim};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜区分真实急救与换栏，接收施法返能并只消费一次窗格扣。
// 署名：Codex（OpenAI）｜2026-12-26｜法术主攻按主守卫和巡逻怪共用缉雾号旗次数。
// 署名：Codex（OpenAI）｜2026-12-25｜第四批 073–078、103–114 的战果、路线、内衬和跨战奖励。
(function(root){
'use strict';
const spaceIds=['r109','r110','r111','r112','r113','r114'];
const recent=r=>r.latestStamp??r.tiles?.findLast(t=>t.kind!=null)?.kind;
const row=i=>Math.floor(i/5);
const adjacent=(i,j)=>Math.abs(i%5-j%5)+Math.abs(row(i)-row(j))===1;
let grid;
function spatial(r){
  const items=r.pack?.items,active={};
  if(!items||!spaceIds.some(id=>items[id]))return active;
  if(items.r114)active.r114=recent(r)!=null&&r.lit?.kind!=null;
  if(!root.createPack||!spaceIds.some(id=>id!=='r114'&&items[id]))return active;
  grid??=root.createPack({});
  const board=Array(25).fill(null),spots={};
  for(const [id,pose] of Object.entries(items)){
    const cells=spots[id]=grid.cells(id,pose)||[];
    for(const i of cells)board[i]=id
  }
  if(items.r109)active.r109=[0,4,20,24].includes(spots.r109[0]);
  if(items.r110)active.r110=spots.r110.length===2&&Object.values(spots).some(cells=>cells.length>=4&&
    spots.r110.every(i=>cells.some(j=>adjacent(i,j))));
  if(items.r111){
    const cells=spots.r111,lo=Math.min(...cells),hi=Math.max(...cells);
    const step=row(lo)===row(hi)?1:5,a=board[lo-step],b=board[hi+step];
    active.r111=!!(a&&b&&a!==b&&adjacent(lo-step,lo)&&adjacent(hi,hi+step)&&spots[a].length===spots[b].length)
  }
  if(items.r112)active.r112=spots.r112.includes(12);
  if(items.r113){
    // 缺口位于 3×3 外框的中心，旋转会改变外框原点，但不会改变中心相对外框的位置。
    const cells=spots.r113,x=Math.min(...cells.map(i=>i%5)),y=Math.min(...cells.map(row));
    active.r113=spots[board[5*(y+1)+x+1]]?.length===1
  }
  return active
}
function snapshot(r,s){
  if(!spaceIds.some(id=>s[id]))return;
  const active=spatial(r);
  for(const id of spaceIds)if(s[id]&&!active[id])s[id]=0;
  if(s.r114)s.sameImprint=recent(r)===r.lit.kind
}
function heal(r,amount){
  const gain=Math.min(amount,r.maxHp-r.hp);
  r.hp+=gain;
  return gain
}
// 待领期间不覆盖；下一场正式战斗即使未装入，也会清掉该份奖励。
function save(r,id,value){
  if(value)(r.journeyNext??={})[id]??=value
}
function expand(r,t,s){
  if(s.r104&&r.tiles.filter(o=>Math.abs(o.x-t.x)+Math.abs(o.y-t.y)===1).length>=2)
    t.spoolHeal=heal(r,s.r104);
  if(s.r105&&t.quest&&!t.polluted)t.chalkFloor=s.r105;
  // from 是实际驱雾的出发区；相邻但不是从这里开出的区不计，进来的路也不计。
  if(s.r106&&r.tiles.filter(o=>o.from===t.from).length===2)t.forkShield=s.r106
}
function update(r,s){
  const t=r.tiles.at(-1);
  if(t?.chalkFloor&&!t.cleared)t.chalkFloor=Math.min(t.chalkFloor,s.r105||0)
}
function secret(r,t,s){
  if(r.training||t.sealPaid||!s.r103)return 0;
  t.sealPaid=s.r103;
  r.gold+=t.sealPaid;
  return t.sealPaid
}
function complete(r,t,s){
  if(t.journeyDone||t.task==='boss'||t.enemy==='boss'||t.enemy==='hawks')return;
  t.journeyDone=true;
  const explore=!!t.quest&&!t.polluted;
  if(explore&&!t.started&&t.chalkFloor&&s.r105)save(r,'r105',Math.min(t.chalkFloor,s.r105));
  if(!s.r108){delete r.lastLedger;return}
  // 前一次交任务只记类型，完成切换时才获得奖励，取此刻与下一战的较低档。
  const skill=explore?1:0;
  if(r.lastLedger!=null&&r.lastLedger!==skill)save(r,'r108',{power:s.r108,skill});
  r.lastLedger=skill
}
function carried(r,t,s){
  const next=r.journeyNext||{};
  return {
    brace:Math.min(next.r075||0,s.r075||0),
    aid:Math.min(next.r077||0,s.r077||0),
    chalk:Math.min(next.r105||0,s.r105||0),
    fork:t?.started?0:Math.min(t?.forkShield||0,s.r106||0),
    book:Math.min(next.r108?.power||0,s.r108||0),
    bookSkill:next.r108?.skill
  }
}
function begin(r,b,t){
  const f=b.journeyFx=carried(r,t,b.stats);
  delete r.journeyNext;
  delete t.forkShield;
  if(b.stats.r107&&b.main&&b.foes.length>1){
    const main=t.field?.mobs?.find(m=>m.main);
    if(main&&b.foes.some(e=>e.mobId!==main.id))f.guardId=main.id
  }
}
function changeCharge(r,b,previousCharge){
  // 施法传入的是本次实付后的余额，不能用施法前余额或栏位推算。2 表示本战已经兑现。
  if(r.training||!b.stats.r112||!Number.isFinite(previousCharge)||previousCharge>=3||!(b.charge>=3))return;
  (b.journeyFx??={}).window??=1
}
function answer(r,b,ok){
  if(ok&&b.charge===3)changeCharge(r,b,2)
}
function loadout(r,kit){
  const equipped=r.pack?.items?r.pack.items.r078:r.relics?.includes('r078');
  const jar=r.battle?r.battle.stats.r078:equipped;
  if(jar&&kit.relicActions.standardAid&&!kit.blocked[3]){
    kit.names[3]='封口急救';
    kit.costs[3]=2
  }
}
const banner=(b,f,i)=>f.guardId==null?null:b.foes[i].mobId===f.guardId?'guardHit':'patrolHit';
function preview(r,p,kit,s,basic,overload){
  const b=r.battle,f=b?b.journeyFx||{}:carried(r,r.tiles?.[r.pos],s);
  const fx=b?.relicFx||{},lights=fx.lights||0,shields=fx.shields||0;
  if(!kit.blocked[3])p.heal=Math.max(0,p.heal-(s.r078?8:0)+(f.aid||0));
  if(!lights&&s.r109)p.light+=s.r109;
  if(overload&&!fx.bursts&&s.r111)p.overload+=s.r111;
  if(f.window===1)p.light+=s.r112;
  if(basic&&!shields)p.shield+=(s.r110||0)+(f.brace||0)+(f.fork||0);
  if(f.book&&f.bookSkill===0&&lights<2)p.light+=f.book;
  if(f.book&&f.bookSkill===1&&basic&&shields<2)p.shield+=f.book;
  if(s.r114){
    const lightReady=s.sameImprint?lights===0:f.first!==1&&lights<2;
    const shieldReady=s.sameImprint?shields===0:f.first!==0&&shields<2;
    if(lightReady)p.light+=s.r114;
    if(basic&&shieldReady)p.shield+=s.r114
  }
  const key=b&&banner(b,f,b.target);
  if(key&&!f[key]){
    p.light+=s.r107;
    if(overload||kit.variant)p.overload+=s.r107
  }
  const damage=(f.chalk||0)+((f.jams||0)<2?s.r113||0:0);
  if(damage)p.jamDamage=(p.jamDamage||0)+damage
}
function beforeCast(r,b,k){
  // 此时预览已锁定。若这一击付款后又返能跨过 3 点，新准备的加成留给下一击。
  if(k===0&&b.journeyFx?.window===1)b.journeyFx.window=2
}
function cast(r,b,k,i,p,used,stripped,strike){
  const f=b.journeyFx??={},s=b.stats;
  if(s.r114&&(k===0||k===1&&b.relicFx?.basic))f.first??=k;
  if(root.FogRelics.main(k,p)){
    const key=banner(b,f,i);
    if(key)f[key]=true
  }
  if(k===3){
    f.aid=0;
    if(s.r078)f.sealed=true;
    if(s.r074)f.aidUsed=true
  }
  if(k===4&&(f.chalk||s.r113)){
    const foe=b.foes[i];
    if(f.chalk&&foe.hp>0)strike(b,foe,f.chalk);
    f.chalk=0;
    if(s.r113&&(f.jams||0)<2){
      f.jams=(f.jams||0)+1;
      if(foe.hp>0)strike(b,foe,s.r113)
    }
  }
}
function afterMove(r,b,i,m,blocked,loss){
  if(b.stats.r076&&loss>0){
    const f=b.journeyFx??={};
    f.loss=(f.loss||0)+loss
  }
}
function victory(r,b,t,hpBeforeBottle){
  const s=b.stats,f=b.journeyFx||{},fx=b.relicFx||{};
  const low=hpBeforeBottle<=r.maxHp/2;
  // 管组与水瓶只分配剩余充能，不改写 b.charge。以下均为直接战后回复，不重新触发急救。
  const restore=(id,amount=s[id])=>{
    if(amount)(b.journeyHeal??={})[id]=heal(r,amount)
  };
  if(f.sealed)restore('r078');
  if(b.charge===0)restore('r073');
  if(s.r074&&!f.aidUsed&&!b.healed&&root.FogRelics.actions(r,b).aid)restore('r074');
  if(s.r075&&fx.basic&&fx.absorbed&&b.guard>0&&b.shield>0)save(r,'r075',Math.min(b.shield,s.r075));
  if(s.r076&&b.foes.length>=2&&f.loss)restore('r076',Math.min(s.r076,f.loss));
  if(s.r077&&low){
    restore('r077');
    save(r,'r077',s.r077)
  }
}
function spellPlan(b,p,add){
  const bonus=root.FogRelics.spellBonus(p,add);
  if(!bonus)return;
  const f=b.journeyFx||{},key=banner(b,f,p.target);
  if(key&&!f[key])bonus('r107',b.stats.r107)
}
root.FogRelicJourney={spellPlan,spatial,snapshot,expand,update,secret,complete,begin,changeCharge,answer,loadout,
  preview,beforeCast,cast,afterMove,victory};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜按实际原招承接基础盾与复沓唱筒，通用标记仅供法术主攻。
// 署名：Codex（OpenAI）｜2026-12-26｜主攻共享针剂、血线与计时加成，法术不消耗过载专属效果。
// 署名：Codex（OpenAI）｜2026-12-25｜第四批护盾、治疗、截频、答题和通用遗物。预览不改变状态，按战斗存档续算。
(function(root){
'use strict';
const heal=(r,n)=>{r.hp=Math.min(r.maxHp,Math.round((r.hp+n)*1000)/1000)};
const state=b=>b.tactics??={};
const mark=(b,i)=>({i,turn:b.foes[i].turn});
function pending(b,m){
  const e=m&&b.foes[m.i];
  return e&&e.hp>0&&e.turn===m.turn&&e.left>0&&e.intent.ring!==2
}
function begin(r,b){
  b.tactics={};
}
function loadout(r,kit){
  const s=r.battle?.stats, f=r.battle?.tactics||{};
  if(!s)return;
  const enabled=kit.relicActions;
  if(enabled.standardAid&&s.r072){kit.costs[3]=2;kit.names[3]='巡诊急救'}
  if(enabled.jam&&s.r083&&!f.jams){
    kit.costs[4]=1;kit.names[4]='窄频截断';kit.jamCap=s.r083
  }else if(enabled.jam&&s.r084&&(f.jams||0)<2){
    kit.costs[4]=3;kit.names[4]='重锤截频'
  }
  if(enabled.basic&&(f.shields||0)<2&&(s.r066||s.r120))kit.names[1]=s.r066?'单响闸':'复层盾'
}
function lostHealth(s,f){
  if(s.r116&&!f.patchSpent){f.patch=s.r116;f.patchSpent=true}
}
// 结算在止血蜡之前，保留这次敌招是否越过半血的事实。
function injury(r,b,before){
  if(r.hp<=0||before<=r.hp)return;
  const f=state(b),s=b.stats;
  lostHealth(s,f);
  if(r.hp>r.maxHp/2)return;
  if(s.r068&&!f.capUsed)f.cap=true;
  if(s.r070&&f.aid&&before>r.maxHp/2&&!f.trayUsed){f.tray=s.r070;f.trayUsed=true}
}
function protect(r,b,i,blocked,loss){
  const f=b.tactics;
  if(!f||loss<=0)return 0;
  let left=loss;
  if(f.knot){left=Math.max(0,left-f.knot);f.knot=0}
  if(left>0&&f.defensive){left=Math.max(0,left-b.stats.r071);f.defensive--}
  return loss-left
}
function answer(r,b,ok,mode,full,loss){
  const f=state(b),s=b.stats;
  if(!ok){
    if(loss>0)lostHealth(s,f);
    if(s.r097&&!f.corrected){f.erratum=Math.min(loss,s.r097);f.corrections=0}
    delete f.lastMode;delete f.pairMode;delete f.page;delete f.cap;
    return
  }
  if(f.cap){heal(r,s.r068);f.capUsed=true;delete f.cap}
  if(f.drops>0){heal(r,s.r072);f.drops--}
  if(f.erratum&&++f.corrections===2){
    heal(r,f.erratum);f.erratum=0;f.corrected=true
  }
  if(f.echo&&pending(b,f.echo)&&f.echo.answers<2)f.echo.answers++;
  if(s.r098&&!f.clipUsed&&f.lastMode&&f.lastMode!==mode&&mode!=='C'&&f.lastMode!=='C'){
    f.clip=s.r098;f.clipUsed=true
  }
  f.lastMode=mode;
  if(s.r099&&mode==='C'&&!f.traced){
    f.traced=true;
    if(f.basic&&b.guard>0)f.paper=Math.min(s.r099,b.shield)
  }
  if(s.r100&&f.pageTarget===undefined){
    if(f.page?.i===b.target&&f.page.turn===b.foes[b.target].turn)f.pageTarget=b.target;
    else f.page=mark(b,b.target)
  }
  if(s.r101&&!f.chant&&(f.chants||0)<2){
    if(f.pairMode===mode){
      // 装配在开战时锁定。不可兑现的那一支既不占待用位，也不扣本战组数。
      const enabled=root.FogRelics.actions(r,b);
      if(mode==='C'?enabled.overload:enabled.basic){
        f.chant=mode==='C'?'overload':'shield';f.chants=(f.chants||0)+1
      }
      delete f.pairMode
    }else f.pairMode=mode
  }
  if(s.r102&&!f.printed){
    f.types??={};
    f.letters=(f.letters||0)+(f.types[mode]?1:2);
    f.types[mode]=true;
    if(f.letters>=6){f.letterLight=f.letterShield=s.r102;f.printed=true}
  }
}
function preview(r,p,kit,s,basic,overload){
  const b=r.battle,f=b?.tactics||{},i=b?.target;
  if(basic){
    if((f.shields||0)<2&&s.r066)p.shield+=s.r066;
    p.shield+=(f.anklet||0)+(f.hammer||0)+(f.patch||0)+(f.letterShield||0);
    if(f.chant==='shield')p.shield+=s.r101;
    if(f.watch==='shield')p.shield+=s.r119;
    if(s.r117&&!f.hinged&&b?.lastSkill===3)p.shield+=s.r117
  }
  if(!f.aid){
    if(s.r072)p.heal=Math.max(0,p.heal-6);
    if(b&&pending(b,f.stitch))p.heal+=s.r069;
    if(s.r117&&!f.hinged&&b?.lastSkill===1&&basic)p.heal+=s.r117
  }
  if(!b)return;
  let both=(f.tray||0)+(f.paper||0);
  if(f.offensive)both+=s.r071;
  if(f.watch==='attack')both+=s.r119;
  if(pending(b,f.needle)&&f.needle.i===i)both+=s.r080;
  p.light+=both+(f.scratch||0)+(f.clip||0)+(f.letterLight||0)+(f.wedge||0)+(f.wrench||0);
  if(f.pageTarget===i)p.light+=s.r100;
  if(overload||kit.variant)p.overload+=both;
  if(overload&&f.chant==='overload')p.overload+=s.r101;
  if(s.r064&&!f.folded&&b.guard>0&&f.basic&&b.relicFx?.absorbed)p.fold=Math.min(s.r064,b.shield);
  const jam=(p.fold||0)+(f.wrench||0)+((f.jams||0)<2?s.r084||0:0);
  if(jam){p.tacticJam=jam;p.jamDamage=(p.jamDamage||0)+jam}
}
function beforeCast(r,b,k,i,p){
  const f=state(b),s=b.stats;
  const basic=p.attackPlan?.basic??root.FogRelics.actions(r,b).basic;
  if(s.r115&&b.lastSkill==null&&(k===1&&basic||k===4))f.wedge=s.r115;
  if(s.r117&&basic&&((k===1&&b.lastSkill===3)||(k===3&&!f.aid&&b.lastSkill===1)))f.hinged=true;
  if(k===3&&!f.aid&&s.r071){
    if(r.hp>r.maxHp/2)f.offensive=2;else f.defensive=2
  }
  if(k===4&&s.r069&&r.hp<=r.maxHp/2&&!f.aid)f.stitch=mark(b,i)
}
function withdraw(b){
  b.guard=0;b.shield=0;b.mirrorShield=false;b.refundReady=false;
  b.relicFx.basic=false;state(b).basic=false
}
function jam(r,b,i,p,strike){
  const f=state(b),s=b.stats,e=b.foes[i];
  f.jams=(f.jams||0)+1;
  if(p.fold){f.folded=true;withdraw(b)}
  if(s.r081&&!f.clipped&&f.basic&&b.guard>0){b.guard+=s.r081;f.clipped=true}
  if(s.r079&&!f.cotton&&['heal','armor','siphon'].includes(e.intent.effect)){
    heal(r,s.r079);f.cotton=true
  }
  if(p.tacticJam&&e.hp>0)strike(b,e,p.tacticJam);
  if(e.hp<=0)return;
  if(s.r080&&!f.needleUsed)f.needle=mark(b,i);
  if(s.r082&&!f.echoUsed&&(!f.echo||!b.foes[f.echo.i]?.hp)){
    f.echo={...mark(b,i),answers:0}
  }
}
function cast(r,b,k,i,p,used,stripped,strike){
  const s=b.stats,f=state(b);
  if(root.FogRelics.main(k,p)){
    // 击杀后原读条已经消失，仍需把成功兑现的听诊针记作已用。
    if(f.needle?.i===i&&f.needle.turn===b.foes[i].turn&&b.foes[i].intent.ring!==2)f.needleUsed=true;
    delete f.needle;
    f.tray=f.paper=0;
    if(f.offensive)f.offensive--;
    if(f.watch==='attack')delete f.watch;
    if(k===0){
      f.scratch=f.clip=f.letterLight=f.wedge=0;
      if(f.pageTarget===i)f.pageTarget=-1
    }else if(k===2&&p.attackPlan?.overload&&f.chant==='overload')delete f.chant
  }
  if(k===1&&b.relicFx.basic){
    f.shields=(f.shields||0)+1;
    f.basic=true;f.firstBlock=null;
    f.anklet=f.hammer=f.letterShield=0;
    f.single=f.shields<=2&&!!s.r066;f.layer=f.shields<=2&&s.r120;
    f.broken=false;b.relicFx.layerBroken=false;
    if(f.chant==='shield')delete f.chant;
    if(f.watch==='shield')delete f.watch
  }
  if(k===3&&!f.aid){
    f.aid=true;
    if(s.r067&&r.hp===r.maxHp)f.knot=s.r067;
    if(s.r072)f.drops=3
  }
  if(k===4)jam(r,b,i,p,strike);
  f.patch=f.wrench=0
}
function shieldHit(r,b,i,m,blocked,strike,guardLeft){
  const f=state(b),s=b.stats;
  if(!f.basic||blocked<=0)return;
  const broken=b.shield<=0;
  if(s.r061&&!f.scratched&&b.shield>=1&&b.shield<=3){f.scratch=s.r061;f.scratched=true}
  if(f.firstBlock==null)f.firstBlock=i;
  else if(s.r063&&f.firstBlock!==i&&!f.arcUsed){heal(r,s.r063);f.arcUsed=true}
  if(broken&&!f.broken){
    f.broken=b.relicFx.layerBroken=true;
    const exact=blocked===m.damage;
    if(!exact&&s.r062&&!f.ankletUsed){f.anklet=s.r062;f.ankletUsed=true}
    if(s.r065&&(f.breaks||0)<2){
      f.breaks=(f.breaks||0)+1;
      if(!exact)f.hammer=s.r065;
      else if(b.foes[i].hp>0)strike(b,b.foes[i],s.r065)
    }
  }
  if(f.layer&&guardLeft>0){
    // 第二层是同一面盾。沿用到期时刻和已消耗的每盾次数，不能回挡第一响。
    b.shield=f.layer;b.guard=Math.max(guardLeft,b.guard);f.layer=0;
    b.relicFx.basic=true
  }else if(f.single||broken)withdraw(b)
}
function afterMove(r,b,i,m,blocked,loss,strike,repeat,guardLeft){
  if(r.hp<=0)return;
  const f=state(b),s=b.stats,e=b.foes[i];
  shieldHit(r,b,i,m,blocked,strike,guardLeft);
  if(s.r119&&!f.watch&&loss>0)f.watchLoss=true;
  if(repeat)return;
  if(f.echo?.i===i&&f.echo.turn===e.turn){
    if(f.echo.answers>=2&&e.hp>0){strike(b,e,s.r082);f.echoUsed=true}
    delete f.echo
  }
  if(s.r119&&!f.watch&&(f.groups||0)<2){
    f.moves=(f.moves||0)+1;
    if(f.moves===2){
      if(!f.watchLoss||root.FogRelics.actions(r,b).basic){
        f.watch=f.watchLoss?'shield':'attack';f.groups=(f.groups||0)+1
      }
      f.moves=0;f.watchLoss=false
    }
  }
}
function checkKills(r,b){
  if(!b.stats?.r118)return;
  const f=state(b);
  if(!f.wrenchUsed&&b.foes.some(e=>!e.hp)&&b.foes.some(e=>e.hp>0)){
    f.wrench=b.stats.r118;f.wrenchUsed=true
  }
}
function spellPlan(b,p,add){
  const bonus=root.FogRelics.spellBonus(p,add);
  if(!bonus)return;
  const f=b.tactics||{},s=b.stats;
  bonus('r070',f.tray);bonus('r099',f.paper);
  if(f.offensive)bonus('r071',s.r071);
  if(f.watch==='attack')bonus('r119',s.r119);
  if(pending(b,f.needle)&&f.needle.i===p.target)bonus('r080',s.r080)
}
root.FogRelicTactics={spellPlan,begin,answer,preview,loadout,beforeCast,cast,protect,injury,afterMove,checkKills};
})(window);
