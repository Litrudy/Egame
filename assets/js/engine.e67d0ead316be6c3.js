// 署名：Codex（OpenAI）｜2026-12-27｜旧局卸下或替换法术时保留原卷，招式录与书摊共用同一装配入口。
// 署名：Codex（OpenAI）｜2026-12-27｜主线按实际装配读取战前与战内栏位。
// 署名：Codex（OpenAI）｜2026-12-27｜跨栏装配只保留一份，战前按实际装配预览，旧档远海法术按持有记录开放。
// 署名：Codex（OpenAI）｜2026-12-26｜旧局已购买的跨区法术迁移后依然可用。
// 署名：Codex（OpenAI）｜2026-12-26｜跨栏保留治疗限制，地方群缓每战两次，未穿盾保留减伤，余响不可延迟。
// 署名：Codex（OpenAI）｜2026-12-26｜地方招式不再需要连招或先学其他技能，法术可在三个自由栏间移动。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 按本局领悟记录验证每一招、锁定空栏并单列首领秘技。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.12.0 统一研习、驱雾、购书和随行手册的五栏选择与开战快照。
// 署名：Codex（OpenAI）｜2026-12-25｜地方技能登记、招式预览、接招与战斗状态。只在成功施放时结算。
(function(root){
'use strict';
const zones=['雨杉林','盐潮滩','赤陶坡','灯芯泽','风车原','旧港','晶辉洞','灰烬炉',
             '雾岸前哨','沉钟港','悬帆高原','赤轨炉城','晶脊矿庭','长夜灯市','倒悬钟庭','鲸眠雾海'];
const base=['轻击','基础盾','过载','急救','截频'], price=['1','1','3+','2','2'];
const bankKeys=['nextLight','nextShield','nextBurst',null,'nextJam'];
const effectText={
 hit:n=>'本击伤害 +'+n,side:n=>'对另一敌人分击 '+n,strip:n=>'先削 '+n+' 甲',block:n=>'盾值 +'+n,
 time:n=>'盾时长 +'+n+' 秒',heal:n=>'本次回复 +'+n,jam:n=>'截频 +'+n+' 秒',
 shield:n=>'法盾 +'+n+'（4 秒）',burn:n=>'每秒灼伤 '+n+'，持续 3 秒',regen:n=>'每秒回复 '+n+'，持续 3 秒',
 summon:n=>'召唤物每 2 秒追击 '+n+'，共 3 次',slow:n=>'全体敌人延后 '+n+' 秒（每战前两次，余响除外）',
 nextLight:n=>'下次轻击 +'+n,nextShield:n=>'下次护盾 +'+n,nextBurst:n=>'下次过载 +'+n,nextJam:n=>'下次截频 +'+n+' 秒',
 ward:n=>'下次敌方攻击穿盾后减伤 '+n,delay:n=>'另一名最先出手的敌人推迟 '+n+' 秒（每战共两次）',refund:n=>'返还 '+n+' 充能（每战共一次）'
};
const list=[],byId=Object.create(null),resolvers=Object.create(null);
function add(zone,entries){
 const index=zones.indexOf(zone),special=entries.length===1;
 const prefix=(index<8?'B':'W')+(index%8+1)+'-';
 if(index<0||(!special&&entries.length!==8))throw Error('地方编排错误 '+zone);
 entries.forEach(([slot,name,fx,story,en,zh],i)=>{
   const id=prefix+(special?9:i+1);
   if(byId[id]||!base[slot-1]||!story||!en||!zh)throw Error('招式记录错误 '+name);
   const cost=price[slot-1]+' 充能',trigger=base[slot-1]+'施放时';
   const outcome=Object.entries(fx).map(([k,n])=>effectText[k](n)).join('，');
   const item=Object.freeze({zone,id,index,slot,name,fx,story,en,zh,cost,trigger,outcome,special,
     desc:base[slot-1]+' · '+cost+'。'+outcome+'。'});
   byId[id]=item;list.push(item)
 })
}
// 首领秘技共用战斗结算，但不进入地方技能随机池、地区列表或商店。
const bossList=[];
function addBoss(boss,row,resolve){
 const [id,slot,name,trigger,outcome,story,en,zh]=row;
 if(byId[id]||!base[slot-1]||!boss||!name||!trigger||!outcome||!story||!en||!zh||typeof resolve!=='function'||
    [...list,...bossList].some(s=>s.name===name))throw Error('首领秘技记录错误 '+id);
 const cost='保留基础数值';
 const item=Object.freeze({id,slot,name,boss,zone:'首领秘技',index:16,special:true,delta:0,
   cost,trigger,outcome,cond:trigger,fx:outcome,story,en,zh,desc:cost+'。'+trigger+'，'+outcome+'。'});
 resolvers[id]=resolve;
 byId[id]=item;bossList.push(item)
}
const slots=['light','shield','attack','heal','jam'];
const studying=r=>!!r?.learning&&!r.training;
const known=r=>Array.isArray(r.learning?.known)?r.learning.known:[];
// 已学法术不限定默认栏，已装备的手册也能独立开启该栏。
function slotReady(r,k){
 return Number.isInteger(k)&&k>=0&&k<slots.length&&
   (k<2||!studying(r)||!!(r.battle?.station?.kit||r.station?.kit)?.[slots[k]]||
    known(r).some(id=>byId[id]?.spell||byId[id]?.slot===k+1))
}
function available(r){
 if(r.training)return new Set([...zones,'首领秘技']);
 if(studying(r))return new Set(known(r).map(id=>byId[id]?.zone).filter(Boolean));
 if(r.trade?.demo)return new Set();
 const open=new Set([zones.slice(0,8)[r.school]||zones[0]]);
 for(const t of r.tiles?.slice(1)||[])if(zones[t.biome]&&t.biome<8)open.add(zones[t.biome]);
 if(r.sea)for(const [i,k] of r.sea.route.entries())if(r.tiles[i*6+1]&&zones[8+k])open.add(zones[8+k]);
 return open
}
// 购书只提前学会这一本，不能顺带打开同地其他招式、秘传或远方世界。
function learned(r,a,open){
 if(!a)return false;
 if(r?.training)return !!byId[a.id];
 if(studying(r))return !!byId[a.id]&&known(r).includes(a.id);
 if(a.boss)return false;
 // 旧档按区域开放地方招式。远海法术只认历史购买或已装配的卷，不能靠抵达首格获得全区法术。
 if(a.spell&&a.index>=8){
   return !!(r?.trade?.books?.includes(a.id)||r?.arts?.slice(2,5).includes(a.id))
 }
 if(open?.has(a.zone))return true;
 return (a.index<8||a.spell)&&!a.special&&Array.isArray(r?.trade?.books)&&r.trade.books.includes(a.id)
}
function valid(ids,open,r){
 return base.map((_,i)=>{
   const a=byId[ids?.[i]];
   if(!a||(a.spell?i<2||ids.indexOf(a.id)!==i:a.slot!==i+1))return null;
   return (open||studying(r)||a.boss&&r)&&!learned(r,a,open)?null:a.id
 })
}
function selected(r){
 // 旧版商队购买记录仍可使用。旧版仅靠一个槽位编号不能凭空拿到书。
 const old=!r.learning&&!r.training&&!r.arts&&r.trade?.manuals;
 const raw=old?base.map((_,k)=>r.trade.books?.includes(old[k])?old[k]:null):r.arts;
 const ids=valid(raw,r.training||studying(r)?null:available(r),r);
 const kit=r.training||r.station?.kit;
 if(kit)slots.forEach((slot,k)=>{
   if(kit[slot]&&!(k===1&&kit.shield==='basic')&&!(k===2&&kit.attack==='overload'))ids[k]=null
 });
 return ids
}
// 无研习记录的技能旧档可能只记了已装配的法术。改装前留在书架，不在只读预览时写档。
function storeSlots(r,ids){
 if(!r.learning&&Array.isArray(r.arts)){
   for(const id of r.arts.slice(2,5)){
     const a=byId[id];
     if(!a?.spell||a.index<8)continue;
     const books=(r.trade??={}).books??=[];
     if(!books.includes(id))books.push(id)
   }
 }
 if(Array.isArray(r.arts))r.arts.splice(0,r.arts.length,...ids);
 else r.arts=ids;
 return true
}
// 学会不等于穿戴。装入手册仅清空本栏，不移除购买记录。
function clearSlot(r,slot){
 if(r.training||r.battle||r.mechanism||r.done||r.hp<=0)return false;
 if(slot===null)return storeSlots(r,base.map(()=>null));
 const k=Number.isInteger(slot)?slot:slots.indexOf(slot);
 if(k<0||k>=slots.length)return false;
 const ids=selected(r);
 ids[k]=null;
 return storeSlots(r,ids)
}
function equip(r,id,k=byId[id]?.slot-1){
 const a=byId[id];
 if(r.training||r.battle||r.done||r.mechanism||r.hp<=0||!learned(r,a,available(r)))return false;
 if(!Number.isInteger(k)||(a.spell?k<2||k>4:k!==a.slot-1))return false;
 const ids=selected(r);
 for(let i=0;i<ids.length;i++)if(ids[i]===id)ids[i]=null;
 if(r.station?.kit)delete r.station.kit[slots[k]];
 ids[k]=a.id;
 return storeSlots(r,ids)
}
function begin(r,b){
 const ids=selected(r);
 if(ids.some(Boolean))b.arts={ids,bank:{},counts:[0,0,0,0,0],delays:0,refunds:0}
}
function loadout(r,kit){
 const a=r.battle?.arts;
 if(!a&&!studying(r)&&(r.battle||!r.arts))return;
 const ids=r.battle?valid(a?.ids,null,r):selected(r);
 kit.originalNames=kit.names.slice();
 kit.spells={};
 const healBlock=kit.blocked[3];
 ids.forEach((id,k)=>{
   const art=byId[id];if(!art)return;
   kit.names[k]=art.name;
   if(art.spell){
     kit.spells[k]=art;kit.costs[k]=art.mana;kit.locked[k]=false;
     const reason=root.FogSpells.reason(r,art,healBlock);
     if(reason)kit.blocked[k]=reason;else delete kit.blocked[k]
   }
 });
 if(!studying(r))return;
 const choice=r.battle?.station?.kit||r.station?.kit||{};
 const attack=choice.attack==='tide'||(['fork','pierce'].includes(choice.attack)&&choice.attack===kit.variant);
 const heal=['mini','slow'].includes(choice.heal)&&choice.heal===kit.heal;
 for(let k=2;k<5;k++){
   const ready=slotReady(r,k);
   if(ids[k]||(ready&&(k===2?attack:k===3&&heal)))continue;
   kit.locked[k]=true;
   kit.names[k]=ready?'未装配':'未领悟';
   kit.blocked[k]=ready?'请先为 F'+(k+1)+' 装入招式':'按 L 领悟任意法术或本栏招式'
 }
}
function answer(b,ok){
 const a=b.arts;
 if(ok&&a?.regen?.length)return a.regen.shift()
}
// 所有预览均基于扣费前快照。保留原装盾、过载对象及改价，用独立字段记录招式名称。
function alternateAttack(r){const atk=(r.training||r.battle?.station?.kit||r.station?.kit)?.attack;return !!atk&&atk!=='overload'}
function preview(r,p,kit,used){
 const b=r.battle,a=b?.arts;if(!a||b.over)return;
 const e=b.foes[b.target],live=b.foes.filter(f=>f.hp>0);
 const other=live.filter(f=>f!==e).sort((f,g)=>f.left-g.left)[0];
 const plans=p.artPlans=[];
 const fields=['light','shield','overload','heal','jam'];
 const origStrip=p.strip;
 for(let k=0;k<5;k++){
   if(kit.locked?.[k]||kit.spells?.[k])continue;
   const s=byId[a.ids[k]],banked=k===2&&alternateAttack(r)?0:a.bank[bankKeys[k]]||0;
   if(s&&studying(r)&&(s.slot!==k+1||!learned(r,s)))continue;
   if(!s&&!banked)continue;
   const x={r,b,e,live,other,a,k,p,used,kit};
   const special=s?.boss?resolvers[s.id](x):null;
   const active=!!s;
   const fx=active?{...(special?.fx||s.fx)}:{};
   if(!other)delete fx.side;
   if(!other||a.delays>=2||other.intent?.ring===2)delete fx.delay;
   if(fx.slow&&a.counts[k]>=2)delete fx.slow;
   if(a.refunds>=1)delete fx.refund;
   const direct=fx[['hit','block','hit','heal','jam'][k]]||0;
   const key=fields[k],delta=direct+banked;
   p[key]=Math.max(k===4 ? .5 : 0,p[key]+delta);
   if(fx.time)p.seconds=Math.round(1000*(p.seconds+fx.time))/1000;
   if(fx.side)p[k===0?'sideLight':'sideOverload']+=fx.side;
   if(fx.strip){
     // 两种攻击分别预览削甲，不能把轻击的削甲算进过载。
     p.stripOverload??=origStrip;
     const strip=k===0?'strip':'stripOverload';
     p[strip]=Math.min(e.armor,p[strip]+fx.strip)
   }
   plans[k]={active,fx,banked,hint:special?.hint||'',other:other?b.foes.indexOf(other):-1};
 }
}
function cast(r,b,k,i,p,used,amount){
 const a=b.arts;if(!a)return '';
 const plan=p.artPlans?.[k],fx=plan?.fx||{},msg=[];
 if(bankKeys[k])delete a.bank[bankKeys[k]];
 for(const key of bankKeys)if(key&&fx[key]){
   if(key==='nextBurst'&&alternateAttack(r))continue;
   a.bank[key]=Math.max(a.bank[key]||0,fx[key]);msg.push(effectText[key](a.bank[key]))
 }
 if(fx.ward){a.ward=Math.max(a.ward||0,fx.ward);msg.push('减伤 '+a.ward)}
 if(fx.delay){
   const f=b.foes[plan.other];
   const seconds=root.FogSpells?.postpone(b,f,fx.delay);
   if(seconds){a.delays++;msg.push('旁敌 +'+seconds+'s')}
 }
 if(fx.refund&&b.charge<5&&used>0){b.charge++;a.refunds++;msg.push('返还 1 能')}
 if(root.FogSpells)msg.push(...root.FogSpells.effects(b,i,fx));
 if(Array.isArray(fx.regen)){a.regen=fx.regen.slice();msg.push('留药 '+a.regen.reduce((m,n)=>m+n,0))}
 if(k===1)delete a.reflect;
 if(fx.reflect){a.reflect=fx.reflect;msg.push(byId[a.ids[1]]?.boss?'铁钳待发':'已架反风帆')}
 if(fx.future){a.future={i,turn:b.foes[i].turn};msg.push('下招延后')}
 a.counts[k]++;
 if(plan?.active)a.triggers=(a.triggers||0)+1;
 return msg.join(' · ')
}
function protect(b,loss){
 const a=b.arts;if(!a?.ward||loss<=0)return 0; // 署名：Codex（OpenAI）｜2026-12-26｜全挡时保留穿盾减伤。
 const n=Math.min(loss,a.ward);delete a.ward;return n
}
function afterMove(r,b,i,m,blocked,loss,strike){
 const a=b.arts;if(!a)return '';
 a.hurt=loss>0;
 if(!(m.damage>0)||m.effect)return '';
 a.blocked=blocked===m.damage;
 const foe=b.foes[i];let note='';
 if(a.reflect&&blocked>0){
   const n=Math.min(blocked,a.reflect);
   if(foe.hp>0&&r.hp>0){strike(b,foe,n);note=(byId[a.ids[1]]?.boss?'回钳 ':'反风 ')+n}
   delete a.reflect
 }
 return note
}
function intention(b,i){
 const a=b.arts;if(a?.future?.i!==i)return;
 const e=b.foes[i];if(e.turn<=a.future.turn)return;
 root.FogSpells.postpone(b,e,3);delete a.future
}
root.FogArts={base,price,bankKeys,zones,list,bossList,byId,add,addBoss,available,valid,learned,slotReady,selected,clearSlot,equip,begin,loadout,preview,answer,cast,protect,afterMove,intention};
})(typeof window==='undefined'?globalThis:window);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜保留技能编号、栏位及原寄语，将地方招式改为单独生效，移除前置与面板扣减。
// 署名：Codex（OpenAI）｜2026-12-25｜整合十六地招式录到 v0.12.0。
// 署名：Codex（OpenAI）｜2026-12-25｜雨杉林、盐潮滩、赤陶坡、灯芯泽各八式，含当地见闻与双语口令。
FogArts.add('雨杉林',[
  [1,'叩门两响',{hit:2},'叩木獾每敲一下都要等树里应一声。答得太慢，它会自己推门。','Knock and wait.','敲完门，等一等。'],
  [2,'檐沟接露',{block:1,summon:1},'鹿角碰响第二口钟，睡鼠便把檐沟接来的雨珠弹回去。','Listen for the second bell.','留心听第二声钟响。'],
  [3,'根下第三声',{hit:3,summon:1},'头两声从钟楼往下落，第三声从鞋底钻上来。','The ground is humming.','脚下的地在嗡嗡响。'],
  [4,'嫁枝',{heal:2,shield:6},'嫁枝鹭总要先把翅膀撑在伤员头顶，免得接好的嫩芽给雨打歪。','Keep the wound dry.','别让伤口沾水。'],
  [5,'已读不回',{jam:1,shield:2},'已读鸮把盾牌翻到空白那面。林子那头又等了一阵。','No reply yet.','还没回信。'],
  [1,'杉果奉还',{hit:1,side:2},'弹果鼯第一回把杉果递来时，记得连壳一起弹回去。','Send it back.','把它送回去。'],
  [2,'满囊藏冬',{block:2,ward:2},'藏冬鸡把最后一枚杉果塞进盾沿。开春后，盾上长了棵树。','Save some for winter.','留点儿过冬。'],
  [3,'年轮齐鸣',{hit:3,side:5},'木槌、盾沿、铜哨各试过一声，藏在老杉里的鼓手才肯合奏。','Join in when you’re ready.','准备好了就一起奏。']
]);

FogArts.add('盐潮滩',[
  [1,'换桩松缆',{shield:1,side:3},'系缆鳐最怕人绕到另一根桩后。它打的活结会顺着旧绳滑回来。','Switch sides.','换到另一边。'],
  [2,'铺长堤',{time:2},'西闸的木板薄，胜在够长。隔着三座盐池也能从容过岸。','Take the long way around.','从远路绕过去。'],
  [3,'退潮露骨',{strip:6,shield:4},'潮钟一停，水面下的老船肋就露出一整排，正好借力。','Wait for low tide.','等到退潮。'],
  [4,'半瓢淡水',{heal:1,regen:2},'晒盐人把最后半瓢水藏在倒扣的桶里。取水前先看桶有没有脚。','Take small sips.','小口慢慢喝。'],
  [5,'松开袋口',{jam:0.5,ward:3},'漏盐鹈装得越满，袋口的绳结就越显眼。顺手一抽，滩上又白了。','Loosen the knot.','把绳结松开。'],
  [1,'留一粒盐',{hit:1,shield:2},'盐工出门带两粒粗盐，一粒打虾钳，一粒垫住盾上松动的铆钉。','Keep one in reserve.','留一粒备用。'],
  [2,'抢短桥',{block:3,time:0.5},'东闸最后一块桥板翘起来时，连巡逻的盐锋虾都得让路。','Cross it now!','趁现在过桥！'],
  [3,'双闸齐开',{hit:2,side:6,delay:1},'两道浪头挤进同一条水道，守闸人等的正是这一刻。','Open both gates!','两道闸一起开！']
]);

FogArts.add('赤陶坡',[
  [1,'趁软试坯',{hit:1,strip:3},'拉坯獭在湿泥上按个指印。等到窑火烧旺，就只好借锤子了。','Press while the clay is soft.','趁陶泥还软，按下去。'],
  [2,'西窑抬梁',{block:3,ward:1},'西拱下的木梁有两道角痕。撞窑羊每回来一次，梁就矮一寸。','Brace the beam.','撑住横梁。'],
  [3,'东窑破壁',{hit:2,strip:8},'东壁最厚的那块砖反而空心，拓瓦犰狳早在上头留了爪印。','Find the hollow brick.','找到那块空心砖。'],
  [4,'裂碗合口',{heal:7},'陶母捡起刚摔碎的碗，趁两半还在唱同一个音把裂口合上。','Fit the pieces together.','把碎片拼起来。'],
  [5,'撤回一砖',{jam:0.5,shield:4},'东墙刚倒，泥偶便伸手捞回一块砖。它说这样就不算拆过。','I take it back.','我收回刚才那句话。'],
  [1,'双铲揭盖',{hit:2,ward:1},'吃灰鼹听见第二铲落地就掀盖换气。再多挖一下，灰会扑满脸。','Stop after the second scoop.','挖完第二铲就停。'],
  [2,'留本验资',{block:4},'守财蜥查账时，窑工只肯挪一枚铜钱去补盾。余下的摊在桌上。','Check the balance.','查一查余额。'],
  [3,'半窑反烧',{burn:2,ward:1},'窑里只剩半炉红炭时，陶母会把风门反过来，再烧一道薄釉。','Turn the vent around.','把风口转过来。']
]);

FogArts.add('灯芯泽',[
  [1,'挑断灯丝',{hit:1,strip:4},'缝灯蛛教过守灯员，灯罩再厚，也只靠一根线吊在梁上。','Cut the thread.','剪断那根线。'],
  [2,'水面回照',{time:0.5,ward:3},'先拿剑尖点一下水，再用盾接住倒影。这一招是跟照水黾学的。','Watch the reflection.','留意水里的倒影。'],
  [3,'合剪修芯',{hit:4,strip:4},'剪芯螳的短刃先挑起焦黑的灯花，长刃才合上。','Trim the wick.','把灯芯剪短。'],
  [4,'留灯归岸',{regen:2,ward:2},'渡婆看见一盏灯完好无缺地穿过浪头，就知道该来接人了。','Leave a light on for me.','给我留盏灯。'],
  [5,'空船候渡',{jam:0.5,delay:2},'船还在等远处那盏灯，先到的那位只好陪渡婆再听一段旧事。','Hold the ferry!','让渡船等一等！'],
  [1,'自备油瓶',{burn:1},'卖油狸今天真肯买三送一了。守灯员带来了第四只瓶子。','Bring your own bottle.','请自带瓶子。'],
  [1,'隔盏牵灯',{hit:1,side:3},'连盏鲤衔起一截短绳。扯动眼前的纸灯，隔壁那盏也跟着晃。','Pull the cord.','拉动灯绳。'],
  [3,'四灯一线',{hit:1,refund:1},'沿木廊依次点到第四盏，浮叶底下便会亮起一枚旧灯芯。','Light them in order.','按顺序把灯点亮。']
]);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜保留技能编号、栏位及原寄语，将地方招式改为单独生效，移除前置与面板扣减。
// 署名：Codex（OpenAI）｜2026-12-25｜整合十六地招式录到 v0.12.0。
// 署名：Codex（OpenAI）｜2026-12-25｜编写风车原、旧港、晶辉洞和灰烬炉的 32 招，配地方见闻与双语口令。
// 署名：Codex（OpenAI）｜2026-12-25｜区分双塔引风与红帆兜风，初稿返能，校订货舱复点口令。
FogArts.add('风车原',[
  [1,'合镰剪穗',{hit:2,strip:1},'剪穗螳先用短镰压低草头，长镰再贴着草尖扫过去。','Cut on the second beat.','第二拍再下刀。'],
  [1,'尾羽拨风',{hit:1,delay:1},'报风雉的尾巴指向哪边，哪边的合唱就慢半拍。','Watch the tail feathers.','看它的尾羽。'],
  [2,'滚帆兜风',{block:5},'滚帆羊快撞上磨坊时才展开双角间那半幅旧帆。','Wait for the gust.','等那阵风吹来。'],
  [2,'双塔引风',{time:1.5,ward:1},'两只风套一齐指北，连磨坊门前的麦糠都吹不进来。','Point both sails north.','让两面帆都朝北。'],
  [3,'牧鲸尾浪',{hit:4,side:3},'驭风牧鲸擦过草海，牧人踩着它身后的浪头越过篱笆。','Ride the wake.','借着尾浪走。'],
  [4,'帆底穿针',{heal:4,shield:4},'滑翔棚的裁缝习惯躲到帆下，先缝伤口，再缝破洞。','Stitch it up out of the wind.','找个背风处缝好。'],
  [5,'反手结袖',{jam:1,delay:1},'追袖鼬跑过第一座风车，才发现两只袖口已系在一起。','Tie the sleeves together.','把两只袖子系起来。'],
  [5,'午休鸣笛',{slow:1},'带薪风滚草刚打完卡，隔壁磨坊的午休铃就响了。','Time for a break!','该歇会儿啦！']
]);

FogArts.add('旧港',[
  [1,'敲箱查验',{hit:1,ward:2},'空箱蜗牛学会了屏住呼吸。可惜敲完箱门它还会敲回来。','Is this box empty?','这箱子是空的吗？'],
  [1,'回舱复点',{summon:1},'理货八爪鱼从一舱数到二舱，又回一舱认出了同一根触手。','Recount the cargo in Hold One.','再点一遍一号舱的货。'],
  [2,'当面签收',{block:2,time:1},'满仓把签名刻在盾面上，回执鹈鹕总算不用飞第二趟了。','Sign here, please.','请在这里签收。'],
  [3,'凭单放货',{hit:6,strip:2},'第三份正本终于到了。叼签鸥松嘴，岸吊也跟着松了钩。','Release the cargo.','放货吧。'],
  [3,'双轨倒箱',{hit:1,side:7,delay:0.5},'先拨东轨，再扳西轨，最后一只油桶荡过半座码头。','Swap those two containers.','把那两个集装箱换个位置。'],
  [4,'吊带夹板',{heal:3,ward:5},'旧港的医箱里常备一截船板，正好能用废吊带捆牢。','Keep that arm still.','那条胳膊别动。'],
  [5,'泊位顺延',{jam:1.5},'候泊獭又来问靠泊时间。上一艘船刚把第二只锚放下去。','The berth is still occupied.','泊位还占着呢。'],
  [5,'退单重签',{refund:1},'骑缝鹈鹕盯着收货人那栏，等墨禾把漏掉的最后一个字母补齐。','Check the spelling on the bill.','核对一下单据上的拼写。']
]);

FogArts.add('晶辉洞',[
  [1,'倒刻回锋',{hit:2,side:1},'倒刻螳翻过一对镜镰，刚才劈开的光从另一头折了回来。','Trace the line backwards.','沿着线反向描一遍。'],
  [1,'紫棱牵光',{ward:2,side:2},'藏辉鼹留了一对光点，挑走一颗，剩下那颗便钻进刃口。','Leave one light on.','留一盏灯亮着。'],
  [2,'照壁留影',{block:1,time:0.5,ward:2},'照壁獐低头的一瞬，岩壁上还立着一双完整的晶角。','Stand behind the reflection.','站到倒影后面。'],
  [2,'井底藏光',{block:1,time:1.5},'采光井的工人敲停转轮，把一束长光拢在弧形镜面上。','Hold the mirror steady.','把镜子拿稳。'],
  [3,'三棱窄光',{hit:3,strip:6},'青圆、金三角、紫菱重合，廊蛇的鳞片间亮起一道细缝。','Aim for the gap.','瞄准那道缝。'],
  [3,'四面分辉',{hit:4,side:4},'裂谱蝠展开双翼，四面石壁上同时飞起一道白影。','Split the beam in two.','把光束分成两道。'],
  [4,'合片补棱',{heal:2,ward:6},'补棱蚌先后吐出两片薄晶，合拢时正好夹住伤口。','Fit the two pieces together.','把这两片拼起来。'],
  [5,'关闭倒影',{jam:1,ward:2},'低配水晶兽熄掉水里的倒影。整座洞里只剩风扇停转的声音。','Turn off reflections.','关闭倒影。']
]);

FogArts.add('灰烬炉',[
  [1,'隔炉传炭',{burn:1,side:1},'送炭鼬把红炭拨到隔壁炉口，火星又沿着传送带跑了回来。','Pass the coal along.','把煤往下传。'],
  [1,'趁热拔钉',{hit:2,strip:2},'铸钉犀一锤砸在盾上。铜豆顺着震颤摸到了松动的铆钉。','Pull out the loose rivet.','拔掉那颗松动的铆钉。'],
  [2,'二格升闸',{block:2,time:0.5,ward:1},'压力刚到第二格，升降台带着整块铁闸顶了上来。','Stop at the second mark.','到第二道刻度就停。'],
  [2,'冷库落锁',{time:1,ward:2},'炉工放掉最后一缕蒸汽，冷库门缝里立刻结了一圈霜。','Let the last of the steam out.','把最后一点蒸汽放掉。'],
  [3,'撞开炉膛',{hit:3,strip:7},'鼓炉蟾把肚皮撑得滚圆，露出了两片腹甲之间的卡扣。','Break the seal.','破开封口。'],
  [3,'三阀齐开',{hit:3,shield:4},'汽阀钳虫的三根管子一起尖叫，泵房屋顶升高了半尺。','Open all three valves.','打开全部三个阀门。'],
  [4,'炭篓回温',{heal:4,regen:1},'拾炭貘拱开灰堆。底下那块炭还热着，够暖一双手。','Warm your hands.','暖暖手。'],
  [5,'用回初稿',{jam:0.5,refund:1},'返工火鸡批完第八份终稿，从引火纸里叼回了第一张。','Go with the first draft.','还是用初稿吧。']
]);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜保留技能编号、栏位及原寄语，将地方招式改为单独生效，移除前置与面板扣减。
// 署名：Codex（OpenAI）｜2026-12-25｜整合十六地招式录到 v0.12.0。
// 署名：Codex（OpenAI）｜2026-12-25｜创作雾岸前哨、沉钟港、悬帆高原、赤轨炉城的 32 招与双语见闻。世界分区取自路线提案 01。
FogArts.add('雾岸前哨',[
  [1,'路桩刻痕',{hit:1,strip:2,shield:1},'趁灯罩挡住视线，岚枝在木桩背面刻下了进攻的箭头。','Look behind the post.','看看路桩背面。'],
  [1,'回头点灯',{hit:1,shield:1,side:1},'桅灯扫过第二处反光，折回来时，第一处已亮出了爪印。','Swing the light back.','把灯转回来。'],
  [2,'残罩迎锚',{block:1,ward:4},'铁闸蟹的锚影刚好嵌进旧灯罩的缺口。阿烛说这就算瞄准了。','Watch the shadow.','盯住影子。'],
  [2,'长夜巡灯',{time:1,burn:1},'出发前，守灯员习惯先把一整圈灯油添满。','Fill the lamp before dark.','天黑前把灯油加满。'],
  [3,'三灯开道',{hit:3,burn:1},'三盏桅灯连成一线，雾墙后传来了值夜人的长哨。','Line up the three lights.','让三盏灯排成一线。'],
  [3,'循哨折返',{summon:2,shield:1},'换岗哨一响，巡夜队就从上次漏看的岔路包了回来。','Take the old path back.','沿老路折返。'],
  [4,'路边小灶',{heal:5,ward:3},'锅盖下压着一张字条。“粥趁热喝，盖子可以挡一下。”','Keep the lid.','锅盖留着。'],
  [5,'换岗长哨',{jam:0.5,summon:1},'先在路桩上敲一下，再吹哨。叩木獾至今没学会后半句。','Knock once, then whistle.','敲一下，再吹哨。'],
]);

FogArts.add('沉钟港',[
  [1,'铜尺探底',{hit:1,strip:1,ward:1},'水面降到最后一道铜痕，尺尖正好够到沉船的舷板。','How deep is it here?','这里水有多深？'],
  [1,'退水凿缝',{strip:5,shield:1},'浪头退去的一刹，船板之间会露出一道能容下凿尖的细缝。','Drive the chisel in!','把凿子打进去！'],
  [2,'船脊避浪',{time:1.5,block:2},'第一声钟响就伏到船脊下。双钟螺总要替钟楼再敲一遍。','Stay low until the echo fades.','回声消失前别抬头。'],
  [2,'绞盘回锁',{block:1,ward:3},'钟索绷直的那一刻，把绞盘的摇柄横过来挡在身前。','Lock the winch.','锁住绞盘。'],
  [3,'起舱捞货',{refund:1,shield:2},'第三盏航灯亮了。舱里还剩一节干电池和半扇舱门。','The hatch is above water.','舱口露出水面了。'],
  [3,'放钟撞舷',{hit:5,delay:1.5},'钟索一松，铜钟撞上桅杆。隔壁那只隼吓得收回了爪子。','Let the bell drop.','把钟放下去。'],
  [4,'干舱储备',{heal:5,shield:3},'潮退了一半，才够得着挂在舱梁上的药箱和救生衣。','The kit stayed dry.','药箱没进水。'],
  [5,'钟声限速',{jam:0.5,delay:1.5,ward:1},'沉钟敲出两短一长。后面的船刚减速，前面的隼也收了翅。','Slow down in the fog.','雾中减速。'],
]);

FogArts.add('悬帆高原',[
  [1,'追袖回刺',{hit:2,delay:0.5},'追袖鼬松开左边的袖口，借风一转，咬上了另一件外套。','Follow the loose sleeve.','跟着那截飘起的袖子。'],
  [1,'顺风抛钩',{hit:1,strip:1,side:2},'钩尖搭上冲在最前的风隼，钩尾的配重还在半空打转。','Hook the one in front.','钩住前面那只。'],
  [2,'红帆兜风',{time:1,block:1,ward:1},'两条风带快要交叠时，撑起整面红帆，接住两股来风。','The gusts are closing in.','两股阵风快撞上了。'],
  [2,'踩索借力',{block:2,delay:1.5},'等隼爪碰到围巾再踩下绷紧的索道。接下来就看弹多高了。','Push off at the last second.','最后一刻再蹬出去。'],
  [3,'货箱空投',{hit:5,strip:3},'把挡风帆往上一掀，货箱就能翻个角，让包铁的那面先着地。','This side up.','此面朝上。'],
  [3,'双崖牵索',{side:6,shield:3},'两只货篮拴在同一条索上。放下这头，另一头便撞过崖顶。','Mind the other basket.','当心另一只篮子。'],
  [4,'帆边裹伤',{heal:6,ward:2},'挡风帆的边角正好缠住伤手，打个结还能握稳刀。','Tie it tight.','绑紧些。'],
  [5,'临时禁飞',{jam:1,delay:1.5},'试风台升起了红旗。双隼里总有一只会停下来读告示。','No flying beyond this point.','前方禁飞。'],
]);

FogArts.add('赤轨炉城',[
  [1,'双钩并车',{hit:1,ward:1,side:1},'头一钩扣住空车，第二钩把满载红矿的车厢接上来。','Link the carts in pairs.','把矿车两两连起来。'],
  [1,'侧线调车',{shield:1,side:2,delay:0.5},'冷却站鸣笛放行，最后一节煤车沿着侧轨甩向隔壁站台。','Take the side track.','走旁边的岔道。'],
  [2,'改道铸造间',{block:1,burn:1},'敲过道岔就往左扳，铸造间会先送来一块还烫手的挡板。','Send it to the foundry.','把车送去铸造间。'],
  [2,'空斗隔热',{ward:4},'卸完滚烫的矿料，赶紧把空斗反扣，躲过扑来的炉灰。','Turn the empty cart over.','把空矿车翻过来。'],
  [3,'整列进炉',{hit:5,side:3},'满载的矿车推着前车过了停车线。司机说他只开了第一辆。','Where are the brakes?','刹车在哪儿？'],
  [3,'冷轨撞门',{strip:5,shield:5},'沿冷却管冲进炉门，撞裂的封板刚好能带回来当盾。','Aim for the seam.','对准接缝。'],
  [4,'车尾药箱',{heal:3,slow:1},'被甩到最后一节才发现，急救箱和紧急拉铃装在了一起。','Pull the cord for help.','拉绳呼救。'],
  [5,'改道冷却站',{ward:4,delay:1},'敲过道岔就往右扳，冷却喷口喷出的白汽能盖住一记敲击。','Divert the cart to the right.','把矿车改道到右边。'],
]);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜保留技能编号、栏位及原寄语，将地方招式改为单独生效，移除前置与面板扣减。
// 署名：Codex（OpenAI）｜2026-12-25｜整合十六地招式录到 v0.12.0。
// 署名：Codex（OpenAI）｜2026-12-25｜创作晶脊矿庭、长夜灯市、倒悬钟庭、鲸眠雾海的 32 招与双语见闻。世界分区取自路线提案 01。
FogArts.add('晶脊矿庭',[
  [1,'描棱留影',{shield:3},'描棱盲鳗游过砂地，只画一遍轮廓。铜豆赶紧把纸覆上去。','Trace the outline.','沿着轮廓描一遍。'],
  [1,'同痕拓缝',{strip:3,ward:1},'第一道刻痕留下白粉。下一凿落在同一处，整块晶壳就松了。','Hit the same spot.','打在同一个地方。'],
  [2,'叠镜校光',{block:3,delay:1},'两行刻字一一对上，水面和岩壁之间就会多出一道镜墙。','Line up the letters.','把字母对齐。'],
  [3,'透壁一线',{hit:6,strip:1},'趁光脉前没有遮挡，把镜片稍稍倾斜，出口会亮成一道白线。','Tilt the mirror slightly.','稍微倾斜镜子。'],
  [4,'压片止血',{shield:5,ward:4},'医师把一半绷带换成两块薄晶片。伤口包好后，外头还多了一层硬壳。','Keep the pressure on.','按住别松手。'],
  [4,'暗室取药',{heal:5,burn:1},'镜后室的药柜认字。墨禾补齐药名，隔壁的火药柜也弹开了。','Spell it out for me.','给我拼出来。'],
  [5,'反写门牌',{jam:1,delay:0.5,shield:1},'开战前先把门牌反着挂。倒刻螳进门时总要退回去看一眼。','Read it backwards.','倒过来读。'],
  [5,'镜内封门',{shield:6},'把光打进厚甲的倒影，合拢镜框，留一线光给下一发。','Trap the light inside.','把光困在里面。'],
]);

FogArts.add('长夜灯市',[
  [1,'敲舷问价',{hit:1,delay:0.5,ward:1},'夜市第一笔买卖得从敲船舷开始，惊醒船夫也惊醒了看灯的猫。','How much for a crossing?','过河要多少钱？'],
  [2,'渡灯候针',{time:0.5,ward:4},'守夜人第一次举灯，水里那根长针先刺破了自己的倒影。','Watch the long hand.','看好那根长针。'],
  [3,'卸货开市',{hit:2,refund:1},'药包刚拆，货船就把压舱的铁秤卸了下来。秤盘里还躺着一枚灯芯。','Unload the scales first.','先把秤卸下来。'],
  [3,'一灯独照',{hit:7},'水上只剩一道船影，整条灯街的倒影都拐进了它的船舱。','Only one boat remains.','只剩下一条船了。'],
  [4,'挂灯货船',{summon:2,heal:1},'渡灯挂给货船。船掌柜留下半包药，拿另一半换来了两件趁手的家伙。','Trade the rest for tools.','把剩下的换成工具。'],
  [4,'挂灯渡船',{shield:6,ward:3},'渡灯挂给摆渡人。他分走半包药，把自己的蓑衣和斗笠留给了你。','Keep the raincoat and hat.','蓑衣和斗笠你留着。'],
  [5,'写名留客',{ward:1,refund:1},'药铺掌柜递来一本账簿。刚写下名字，已经划走的船又退回来找零。','You forgot your change!','你忘拿找零了！'],
  [5,'末班撑渡',{jam:0.5,ward:4},'只剩最后一位客人，渡婆才肯把长篙横在船头，替他拦一道浪。','Last ferry of the night!','今晚最后一班渡船！'],
]);

FogArts.add('倒悬钟庭',[
  [1,'短针抢拍',{hit:1,delay:0.5,side:1},'短针在两声滴答之间横扫过来，正好赶在翻开下一页之前。','No time to turn the page.','来不及翻页了。'],
  [2,'提前报时',{time:2,ward:1},'报时器抢了两拍。守卫还没看清钟面，城门已经合上了。','Two beats ahead.','快了两拍。'],
  [2,'再上一弦',{block:2,ward:3},'第一次转钥匙只听见发条咬合。再拧，表壳才翻出第二层。','Wind it up again.','再上一次发条。'],
  [3,'长针摆锤',{hit:4,shield:3},'钟锤向外摆时擦出火星，摆回时却只够把倒挂的钟匠摇醒。','Strike on the outward swing.','往外摆的时候出手。'],
  [4,'药车早班',{heal:6,shield:2},'左表把药车往前拨了一站。车夫赶着出门，连开箱刀也忘了收。','The cart is early.','车来早了。'],
  [4,'药车晚班',{heal:3,shield:5},'药车在钟摆落下前赶到，车夫把药箱塞过来，顺手关上了厚车门。','Just in time!','刚好赶上！'],
  [5,'拨慢一拍',{jam:1,delay:1,ward:1},'听清一声滴答再压住擒纵轮，墙上那对小表盘会各自顿一下。','Wait for one tick.','等一声滴答。'],
  [5,'长短易位',{jam:1.5,delay:0.5},'给走得快的那只表坠上砝码。两根针靠得够近，就能换个先后。','Slow the faster clock down.','把走得快的钟调慢些。'],
]);

FogArts.add('鲸眠雾海',[
  [1,'旧镜剖鳞',{strip:4,shield:2},'鲸背上那面落灰的旧镜还合得拢。擦去盐霜，封板的接缝又亮了。','Wipe the salt off the glass.','擦掉镜面上的盐。'],
  [2,'残帆背浪',{block:1,time:1,ward:2},'鲸翻身露出半边脊背，崖顶那幅破红帆又兜住了落锚掀起的浪。','Shelter behind the sail.','躲到帆后面。'],
  [3,'雾里冷车',{strip:7,shield:3},'第一车冲进海里。第二次听见车铃时，冷却车已从鲸背冲上了炉门。','Here comes another cart!','又来了一辆车！'],
  [3,'归航终响',{hit:3,slow:1},'三处旧地标的倒影在水上拼成了航线。尽头是一根磨白的钟绳。','Ring the bell for home.','敲响归航钟。'],
  [4,'不灭渡灯',{regen:3},'鲸潜下一半，岸边已经看不见了。借出去的那盏灯还在水下等你。','The light is still on.','灯还亮着。'],
  [4,'重描海图',{heal:1,refund:1},'三段旧航迹缺了最后一笔。把药箱里的荧光粉洒上去，哨站便亮了。','Mark the way home.','标出回家的路。'],
  [5,'贝壳旧钟',{jam:1,shield:3},'锚链第二次从雾里滑出，沉钟港的旧钟响了，壳屑落满盾面。','Listen for the anchor chain.','留心听锚链的声音。'],
  [5,'怀表回拨',{jam:1.5,ward:1},'倒走的怀表第一次报时，指针停在昨天。再按一下，它开始归还借走的时间。','I want my time back.','把我的时间还给我。'],
]);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜保留技能编号、栏位及原寄语，将十六地秘传改为单独生效，移除前置与面板扣减。
// 署名：Codex（OpenAI）｜2026-12-25｜整合十六地招式录到 v0.12.0。
// 署名：Codex（OpenAI）｜2026-12-25｜十六地各一招秘传，独立计算时序、往返、分支与留存。

FogArts.add('雨杉林',[
  [1,'叩杉问路',{hit:2,shield:2},'林里有问路的规矩。先敲树干，再敲盾面，听见脚底答话，才敢敲第三声。','Knock, block, knock.','敲一下，挡一下，再敲一下。']
]);

FogArts.add('盐潮滩',[
  [5,'退潮拾贝',{shield:5,summon:1},'退潮后沿红绳摸过去。绳头要是自己在动，今天这顿就归它吃。','Pull when the tide turns.','转潮时再拉。']
]);

FogArts.add('赤陶坡',[
  [3,'一窑两烧',{strip:5,burn:2},'西边出来的是砖，东边出来的是炸开的砖。老师傅两边都按成品收钱。','Which kiln is hotter?','哪座窑更热？']
]);

FogArts.add('灯芯泽',[
  [2,'环灯守夜',{block:4,time:1},'守灯人每走一盏就换只手提灯。一圈走完，最后一盏在水里。','Keep all four lamps lit.','让四盏灯都亮着。']
]);

FogArts.add('风车原',[
  [2,'风向倒转',{time:1,summon:1},'磨坊主试着把风叶装反了。从那天起，门口再也不用扫雪。','Turn the blades around.','把叶片反过来。']
]);

FogArts.add('旧港',[
  [1,'一式三联',{hit:1,summon:1},'满仓拿三份正本换一箱鱼。鸥给三份都盖了爪印，只认一箱。','Three originals, one delivery.','三份正本，只交一次货。']
]);

FogArts.add('晶辉洞',[
  [3,'逆谱开镜',{hit:4,strip:3,side:4},'青光入镜，金光出镜。翻转镜片，采光井底竟多了一条路。','Reverse the order.','把顺序反过来。']
]);

FogArts.add('灰烬炉',[
  [1,'阀下余温',{hit:1,burn:1},'炉工的扳手柄上刻着两行字。第一行说趁热，第二行说别徒手。','Strike while it’s hot.','趁热打铁。']
]);

FogArts.add('雾岸前哨',[
  [1,'灯塔复扫',{hit:2,side:2},'灯扫得不快，却从不漏掉同一条小路上的第二排脚印。','Sweep the path again.','再扫一遍小路。']
]);

FogArts.add('沉钟港',[
  [5,'绞盘择潮',{shield:6,delay:1.5},'绞盘只够转一回。往上拉起一片舱板，往下就能听见那口钟。','Raise the hatch or ring the bell?','拉起舱盖，还是敲钟？']
]);

FogArts.add('悬帆高原',[
  [1,'红旗换道',{hit:1,side:2,delay:1},'两只货篮迎面相遇。拉错了绳，迟到的那只反倒先下班了。','Switch landing spots.','交换落点。']
]);

FogArts.add('赤轨炉城',[
  [3,'双轨岔口',{hit:3,side:4,shield:4},'司炉工从来不数车，只数经过道岔的那几声咔嗒。','Count the clicks.','数一数咔嗒声。']
]);

FogArts.add('晶脊矿庭',[
  [2,'镜后半身',{block:3,time:1,ward:1},'洞壁缺了一半，镜子里却严丝合缝。矿工从此把镜片当作随身的墙。','Match the missing half.','把缺的一半拼上。']
]);

FogArts.add('长夜灯市',[
  [4,'两岸分灯',{heal:4,regen:2},'渡婆把灯芯分成两截。她说人可以先过河，光会跟上来。','Leave a light across the river.','在河对岸留一盏灯。']
]);

FogArts.add('倒悬钟庭',[
  [5,'迟到的秒针',{jam:2},'报时人从来不迟到。迟的是第二声。','The next chime will be late.','下一声钟会晚一些。']
]);

FogArts.add('鲸眠雾海',[
  [3,'鲸背拾遗',{hit:3,shield:4,summon:1},'鲸一翻身，旧门、断帆和长街上的灯同时掉进海里。你认出了自己的脚印。','What did you bring back?','你带回了什么？']
]);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜把首领秘技的跨栏奖励改为随本招落地的直伤、灼烧和法盾。
// 署名：Codex（OpenAI）｜2026-12-25｜五道闸各三卷首领秘技。预览与实战使用同一份招式效果。
(function(A){
'use strict';
const seal=(boss,...row)=>A.addBoss(boss,row.slice(0,-1),row.at(-1));
const proc=(fx,hint)=>({on:true,fx,hint});

seal('boss','X1-1',2,'铁闸回钳','举盾时','盾值 +6，首次挡下攻击时按格挡量反击，最多 10 伤',
 '闸门落地前会停一下。螃蟹等的就是伸手去托闸的人。',
 'The gate snaps shut.','闸门猛地合上。',
 ()=>proc({block:6,reflect:10},'格挡反击'));
seal('boss','X1-2',3,'断锚重钳','施放过载时','先削 10 甲，本击 +10 伤。目标原本无甲则改为 +16 伤',
 '第一钳夹住锚链，第二钳落下，连锚带船一并放走。',
 'Cut the chain and set the ship free.','斩断锁链，放船离去。',
 ({e})=>e.armor>0?proc({strip:10,hit:10},'破甲'):proc({hit:16},'直击'));
seal('boss','X1-3',4,'蜕甲生息','急救时','本次多回复 8 生命，下次敌方攻击穿盾后减伤 8',
 '换壳的那一夜，铁闸蟹把旧甲扣在了身上。',
 'Keep the old shell for one more night.','把旧壳再留一夜。',
 ()=>proc({heal:8,ward:8},'旧壳护身'));

seal('hawks','X2-1',1,'双翼掠阵','挥出轻击时','本击 +3 伤并分击另一敌人 6 伤。只剩一敌则改为本击 +6 伤',
 '风隼从不争抢猎物。一只掠过水面，另一只飞进它的倒影。',
 'Two wings cast a single shadow.','双翼投下一道影子。',
 ({other})=>other?proc({hit:3,side:6},'双翼分击'):proc({hit:6},'孤隼'));
seal('hawks','X2-2',3,'裂空俯冲','施放过载时','本击 +16 伤，另分击一敌 12 伤',
 '山路上有两道平行的长沟。领航员说它们是风隼收翅太晚留下的。',
 'Fold your wings before you dive.','俯冲前收拢双翼。',
 ()=>proc({hit:16,side:12},'双翼俯冲'));
seal('hawks','X2-3',5,'逆风长啸','截频时','额外推迟目标 2 秒，另推迟最早出招的旁敌 3 秒（每战最多两次）。同时获得 5 点法盾，持续 4 秒',
 '两声隼鸣隔着峡谷撞在一起，桅杆上的风旗全都垂了下来。',
 'The cry stops the wind.','长啸让风停了下来。',
 ()=>proc({jam:2,delay:3,shield:5},'逆风'));

seal('furnaceLord','X3-1',2,'封窑铸垒','举盾时','盾值 +8，护盾延长 1.5 秒，使目标每秒灼伤 2 点，持续 3 秒',
 '守卫封窑时从不熄火，下一锤的力气就藏在窑门后面。',
 'Seal the kiln to hold in the heat.','封住窑口，留住热量。',
 ()=>proc({block:8,time:1.5,burn:2},'蓄热'));
seal('furnaceLord','X3-2',3,'熔心坠锤','施放过载时','每消耗 1 充能多造成 5 伤，并获得 6 点法盾，持续 4 秒',
 '铁锤落下那一瞬，炉工看清了锤底的纹样。那是他昨天打的盾。',
 'Each spark makes the hammer heavier.','每颗火星都让铁锤更重。',
 ({used})=>proc({hit:used*5,shield:6},'熔心 +'+used*5));
seal('furnaceLord','X3-3',4,'炉火续命','急救时','本次多回复 6 生命，随后三次答对各再回复 5 生命',
 '炉边常备三块暖砖。第一块捂手，第二块暖脚，最后一块留给夜班。',
 'The fire lasts through the night.','炉火整夜不熄。',
 ()=>proc({heal:6,regen:[5,5,5]},'三次留药'));

seal('clockmaker','X4-1',1,'短针追刻','挥出轻击时','本击 +4 伤。目标出招还剩至多 3 秒时改为 +9 伤',
 '钟匠说短针从来没有走慢过。它只是喜欢等人快迟到了才跑。',
 'Strike before the bell rings.','在钟响前出手。',
 ({e})=>e.left<=3?proc({hit:9},'抢拍'):proc({hit:4},'正拍'));
seal('clockmaker','X4-2',4,'逆拨一刻','急救时','本次多回复 12 生命，返还 1 充能（每战共一次），获得 6 点法盾，持续 4 秒',
 '钟匠只肯倒拨一刻。再早一些，他还不认识来求医的人。',
 'Turn the clock back fifteen minutes.','把时钟往回拨十五分钟。',
 ()=>proc({heal:12,refund:1,shield:6},'逆拨'));
seal('clockmaker','X4-3',5,'双针停摆','截频时','目标当前出招额外推迟 3 秒，下一招再推迟 3 秒。仅追踪最近截频的目标',
 '他先拔下短针，又摘走长针。走廊尽头的脚步声停了两次。',
 'Both hands of the clock stand still.','钟上的两根指针都停了。',
 ()=>proc({jam:3,future:true},'两招延时'));

seal('whale','X5-1',1,'吞雾回声','挥出轻击时','本击 +5 伤。每第三次轻击改为 +12 伤，并获得 5 点法盾，持续 4 秒',
 '海雾把鲸歌吞下两遍，第三遍，整座港口都跟着它唱。',
 'The third call wakes the harbor.','第三声长鸣唤醒了港口。',
 ({a})=>a.counts[0]%3===2?proc({hit:12,shield:5},'鲸歌'):proc({hit:5},'回声 '+(a.counts[0]%3+1)+'/3'));
seal('whale','X5-2',2,'鲸背浮城','举盾时','盾值 +10，护盾延长 2 秒，下次敌方攻击穿盾后减伤 6',
 '海图上的岛屿每年向北挪一点。岛上的居民说，冬天它还会潜水。',
 'The island rises with every breath.','岛屿随着每一次呼吸浮起。',
 ()=>proc({block:10,time:2,ward:6},'浮城庇护'));
seal('whale','X5-3',5,'雾海长眠','截频时','目标额外推迟 4 秒，召唤雾鲸每 2 秒追击 3 伤，共 3 次。首次成功返还 1 充能（每战共一次）',
 '船长教我听鲸的呼吸。吸气的时候划桨，呼气的时候把雾当作帆。',
 'Row while the whale sleeps.','趁鲸沉睡时划桨。',
 ()=>proc({jam:4,summon:3,refund:1},'长眠'));
})(typeof window==='undefined'?globalThis.FogArts:window.FogArts);

// 署名：Codex（OpenAI）｜2026-12-27｜按实际余甲、存活旁敌、缺血和减伤生成预览，施法上报实击目标并拒绝旧请求。
// 署名：Codex（OpenAI）｜2026-12-27｜接入技能组法术模块，按实际命中段接收遗物斩杀方案，保留扣费后返能的单次通知。
// 署名：Codex（OpenAI）｜2026-12-26｜溢伤按主目标逐段实耗计算，排除新生棘甲、丝幕和旁敌吸收。
// 署名：Codex（OpenAI）｜2026-12-26｜按扣费后充能触发真实返能跨阈值事件。
// 署名：Codex（OpenAI）｜2026-12-26｜法术伤害预览计入镜面反制，直击零伤时仍能触发持续伤害。
// 署名：Codex（OpenAI）｜2026-12-26｜按契约生成只读施放方案，整次缩放后拆段，预览与实战共用主攻、消耗及触发记录。
// 署名：Codex（OpenAI）｜2026-12-26｜累加多段与群体伤害的棘甲反馈，追击和灼烧携带独立受击事件。
// 署名：Codex（OpenAI）｜2026-12-26｜退役卷轴保留旧编号，治疗各栏同限，独立计时的法盾与余响免疫。
// 署名：Codex（OpenAI）｜2026-12-26｜仅成功施法才通知怪物，三种法术栏使用独立动作编号。
// 署名：Codex（OpenAI）｜2026-12-26｜十系法术名册、自由装槽、独立消耗与战斗时钟结算。
(function(root){
'use strict';
const A=root.FogArts,schools=Object.freeze({fire:'火焰',ice:'冰霜',storm:'风雷',stone:'岩土',tide:'潮汐',leaf:'生长',light:'圣光',shadow:'幽影',steel:'钢铁',time:'时光'});
const first='S8-1',list=[],aliases=Object.create(null);
const resolveId=id=>aliases[id]||id;
const fmt={
 strip:n=>'先削去目标 '+n+' 甲',
 hit:(n,f)=>'目标受到 '+n+(f.hits?' × '+f.hits:'')+' 伤害'+(f.pierce?'，无视护甲':''),
 all:n=>'每名敌人受到 '+n+' 伤害',
 splash:n=>'其余每名敌人受到 '+n+' 伤害',
 burn:n=>'目标每秒灼伤 '+n+'，持续 3 秒',
 summon:n=>'召唤物每 2 秒攻击 '+n+'，共 3 次，目标倒下后自动转火',
 shield:n=>'获得 '+n+' 点法盾，每层独立持续 4 秒，合计上限 40',
 ward:n=>'下次敌人攻击穿盾后减伤 '+n+'，同类取较高值',
 heal:n=>'立即回复 '+n+' 生命',
 regen:n=>'每秒回复 '+n+' 生命，持续 3 秒',
 delay:n=>'目标出招延后 '+n+' 秒',
 slow:n=>'所有敌人出招延后 '+n+' 秒'
};
const compact={
 hit:(n,f)=>n+(f.hits?'×'+f.hits:'')+(f.pierce?' 穿甲':' 伤'),
 all:n=>'全体 '+n,splash:n=>'溅射 '+n,strip:n=>'破甲 '+n,
 burn:n=>'灼烧 '+n+'×3',summon:n=>'召唤 '+n+'×3',shield:n=>'法盾 '+n,ward:n=>'减伤 '+n,
 heal:n=>'回血 '+n,regen:n=>'再生 '+n+'×3',delay:n=>'延后 '+n+'s',slow:n=>'群缓 '+n+'s'
};
function describe(f,dict=fmt){
 return Object.keys(dict).filter(key=>f[key]).map(key=>dict[key](f[key],f))
}
function add(zone,entries){
 const index=A.zones.indexOf(zone);
 if(index<0||entries.length!==6)throw Error('法术分区有误 '+zone);
 entries.forEach((row,i)=>{
   const id='S'+(index+1)+'-'+(i+1);
   if(typeof row==='string'){aliases[id]=row;return}
   const [slot,name,mana,element,fx,story,en,fr,zh]=row;
   if(A.byId[id]||!schools[element]||![3,4,5].includes(slot)||!(mana>=1&&mana<=5)||!describe(fx).length)throw Error('法术记录有误 '+id);
   const limit=fx.heal||fx.regen?1:fx.delay||fx.slow?2:0;
   const cost=mana+' 充能',trigger=schools[element]+' · F3–F5 任一栏';
   const outcome=describe(fx).join('，')+(limit?'。每战可用 '+limit+' 次':'');
   const item=Object.freeze({id,zone,index,slot,name,mana,element,fx:Object.freeze(fx),story,en,fr,zh,
     spell:true,special:false,limit,cost,trigger,outcome,desc:cost+'。'+outcome+'。',brief:describe(fx,compact).join(' · ')});
   A.byId[id]=item;A.list.push(item);list.push(item)
 })
}
function remaining(b,s){return s.limit?Math.max(0,s.limit-(b.magic?.uses?.[s.id]||0)):null}
function reason(r,s,healBlock){
 const b=r.battle,f=s.fx;
 if(!b||b.over)return '';
 if(remaining(b,s)===0)return '本战已用完';
 if(f.heal||f.regen){
   if((b.gear?.armor??r.gear?.slots?.armor)==='DX10')return '油衣禁用治疗';
   if(healBlock)return healBlock;
   if(b.relicFx?.wait>0)return '还需答对 '+b.relicFx.wait+' 题';
   if(r.hp>=r.maxHp&&Object.keys(f).every(k=>k==='heal'||k==='regen'))return '生命已满'
 }
 return ''
}
// 旧版的总盾量和剩余秒数迁成单层。始终先消耗最早过期的层。
function normalize(m){
 if(!m.layers)m.layers=m.barrier>0&&m.ttl>0?[{hp:m.barrier,left:m.ttl}]:[];
 return m
}
function state(b){
 return normalize(b.magic??={queue:[],uses:{},barrier:0,ttl:0,layers:[]})
}
function sync(m){
 m.barrier=m.layers.reduce((v,l)=>v+l.hp,0);
 m.ttl=m.layers[0]?.left||0
}
function shield(b,amount){
 const m=state(b),n=Math.min(40-m.barrier,amount);
 if(n<=0)return 0;
 const left=layersDuration(b);
 m.raised=true;
 const same=m.layers.find(l=>l.left===left);
 if(same)same.hp+=n;
 else m.layers.push({hp:n,left});
 sync(m);return n
}
function postpone(b,e,seconds){
 const n=scaledDelay(b,e,seconds);
 if(n){e.left+=n;e.intent.duration+=n}
 return n
}
function effects(b,i,f,plan){
 const notes=[];
 if(f.shield){
   const added=shield(b,f.shield);
   if(plan)plan.barrierAdded=added;
   notes.push(added?'法盾 +'+added:'法盾已满')
 }
 if(plan?.delays){
   const applied=[];
   plan.delays.forEach((n,j)=>{
     const e=b.foes[j];
     if(n&&e.hp>0&&e.intent.ring!==2){e.left+=n;e.intent.duration+=n;applied.push(n)}
   });
   if(applied.length)notes.push('延后 '+[...new Set(applied)].join('/')+'s')
 }else if(f.slow){
   const seconds=b.foes.map(e=>postpone(b,e,f.slow)).filter(Boolean);
   if(seconds.length)notes.push('群缓 +'+[...new Set(seconds)].join('/')+'s')
 }
 for(const kind of ['burn','summon','regen']){
   if(!(typeof f[kind]==='number'&&f[kind]>0)||kind==='burn'&&!b.foes[i].hp)continue;
   const interval=kind==='summon'?2:1;
   const parts=plan?.[kind];
   state(b).queue.push({kind,i,n:f[kind],interval,left:interval,times:3,...(parts?{parts:parts.slice()}:{})});
   notes.push(parts?({regen:'再生 ',summon:'召唤 ',burn:'灼烧 '})[kind]+total(parts):compact[kind](f[kind]))
 }
 return notes
}
// 旧版 96 门按原行序记录直击费用。旧样本迁移先读类型，再合并退役书卷。
const oldRows=['--2233','25-3-4','52-24-','-133--','3234-3','3522-4','13-321','254-1-',
               '13--13','34--32','43--24','53--24','342-35','23--2-','25--52','55--44'];
function legacyType(id){
 const m=/^S(\d+)-([1-6])$/.exec(id),n=m&&Number(oldRows[m[1]-1]?.[m[2]-1]);
 return n?n<3?'light':'heavy':'none'
}
const total=arr=>arr.reduce((v,n)=>v+n,0);
function distribute(weights,budget){
 const sum=total(weights);if(!sum)return weights.slice();
 const parts=weights.map(n=>Math.floor(n*budget/sum));
 for(let i=0,left=budget-total(parts);i<parts.length&&left>0;i++)if(weights[i]){parts[i]++;left--}
 return parts
}
const whole=n=>Math.max(0,Math.round(n));
function scaledDelay(b,e,seconds){
 if(!e||e.hp<=0||e.intent?.ring===2||!(seconds>0))return 0;
 return b.ascent>=7&&e===b.foes[b.target]?Math.max(.5,seconds-.5):seconds
}
const layersDuration=b=>b.ascent>=9&&!b.raised&&!b.magic?.raised?3.5:4;
const statAt=(s,key)=>Number.isFinite(s?.[key])?s[key]:0;
const relics=()=>[root.FogRelicAttacks,root.FogRelicJourney,root.FogRelicTactics];
// 正式战斗由引擎转发。独立调用 cast 未传事件入口时，用同一组遗物接收事件，两条路径互斥。
function emitRelic(event,r,...args){
 if(!r.training)for(const provider of relics())provider?.[event]?.(r,...args)
}
function planCast(r,k,s,rules){
 const b=r.battle,i=b.target,e=b.foes[i],base=s.fx,f={...base};
 const main=!!(f.hit||f.all),offensive=!!(main||f.burn||f.summon);
 const p={castId:(b.castSerial||0)+1,actionId:k+3,slot:k+1,skillId:s.id,target:i,spent:s.mana,
   spell:s,offensive,counterType:main?s.mana<=2?'light':'heavy':'none',
   tags:[...(offensive?['attack']:[]),...Object.keys(f)],effects:f,procs:[],attackPlan:{}};
 const add=(source,effect,value)=>{
   if(Number.isFinite(value)&&value&&!p.procs.some(x=>x.source===source&&x.effect===effect))
     p.procs.push({source,effect,value})
 };
 const sum=key=>p.procs.reduce((n,x)=>n+(x.effect===key?x.value:0),0);
 const stats=b.stats||{},gear=b.gear||{},forge=b.forge||{};
 const act=Math.max(0,Math.min(4,Math.floor(((b.step||1)-1)/6)));
 const lambda=[.50,.65,.80,.90,1][act];
 if(offensive){
   add('stats.burst','power',stats.burst);
   if(gear.weapon==='lamp')add('lamp','power',5);
   add('forge.accessory','power',forge.accessory);
   add('stats.damage','attack',stats.damage)
 }
 if(f.heal||f.regen){
   add('stats.heal','heal',statAt(stats,'heal')*.5);
   if(gear.a1==='herb'||gear.a2==='herb')add('herb','heal',3);
   add('stats.healing','heal',stats.healing)
 }
 if(f.shield){add('stats.def','shield',stats.def);add('forge.armor','shield',forge.armor)}
 if(f.delay||f.slow)add('stats.delay','delay',stats.delay);
 if(main){
   root.FogGear?.spellPlan?.(b,p,add);
   root.FogRelics?.spellPlan?.(b,p,add);
   if(!r.training)for(const provider of relics())
     provider?.spellPlan?.(b,p,add);
   add(e.kind||'monster','main',rules?.spellBonus?.(b,i,p))
 }
 // 施放时只计算一次，队列保存拆分好的整数，后续跳伤不再读取装备。
 const raw=[...Array(main?f.hits||1:0).fill(f.hit||f.all),...Array(f.burn?3:0).fill(f.burn),...Array(f.summon?3:0).fill(f.summon)];
 const scale=n=>whole(n*(1+lambda*sum('power')/50)+sum('attack'));
 const parts=distribute(raw,scale(total(raw)));
 p.mainHits=parts.splice(0,main?f.hits||1:0);
 if(f.burn){p.burn=parts.splice(0,3);f.burn=p.burn[0]}
 if(f.summon){p.summon=parts.splice(0,3);f.summon=p.summon[0]}
 p.sideAmount=(f.all||f.splash)&&b.foes.some(t=>t!==e&&t.hp>0)?scale(f.all||f.splash):0;
 if(f.strip)f.strip=Math.min(f.strip,e.armor);
 if(main){
   p.mainHits[0]=Math.max(0,p.mainHits[0]+sum('main'));
   rules?.spellMirror?.(b,p);
   const n=total(p.mainHits);
   const final=!r.training&&root.FogRelicAttacks?.spellFinish?.(b,p,n,rules);
   if(final?.hits)p.mainHits=final.hits;
   else if(final&&final.amount!==n){
     if(final.amount>n)p.mainHits[0]+=final.amount-n;
     else p.mainHits=distribute(p.mainHits,final.amount)
   }
   f[f.all?'all':'hit']=p.mainHits[0]
 }
 if(f.splash)f.splash=p.sideAmount;
 if(f.heal||f.regen){
   const boost=Math.round(sum('heal'));
   if(f.heal)f.heal=Math.min(r.maxHp-r.hp,Math.max(0,f.heal+boost));
   if(f.regen){
     p.regen=distribute(Array(3).fill(f.regen),Math.max(0,3*f.regen+(base.heal?0:boost)));
     f.regen=p.regen[0]
   }
 }
 if(f.shield){
   f.shield=Math.min(40,whole(f.shield+sum('shield')));
   p.barrierAdded=Math.min(f.shield,40-(b.magic?.barrier||0));p.duration=layersDuration(b)
 }
 if(f.delay||f.slow){
   const requested=(f.delay||f.slow)+Math.min(1,sum('delay'));
   p.delays=b.foes.map((enemy,j)=>j===i||f.slow?scaledDelay(b,enemy,requested):0);
   f[f.delay?'delay':'slow']=p.delays[i]
 }
 if(f.ward)f.ward=Math.max(b.arts?.ward||0,f.ward);
 p.brief=brief(p);
 return p
}
function brief(p){
 const f=p.effects,parts=[];
 if(p.mainHits.length)parts.push((p.spell.fx.all?'主':'')+total(p.mainHits)+(f.pierce?' 穿甲':' 伤'));
 if(p.sideAmount)parts.push('旁敌 '+p.sideAmount);
 const strip=(f.strip||0)+(p.attackPlan.burst?.strip||0);
 if(strip)parts.push('破甲 '+strip);
 if(p.burn)parts.push('灼烧 '+total(p.burn));
 if(p.summon)parts.push('召唤 '+total(p.summon));
 if(f.heal)parts.push('回复 '+f.heal);
 if(p.regen)parts.push('再生 '+total(p.regen));
 if(f.shield)parts.push('法盾 +'+p.barrierAdded);
 if(f.ward)parts.push('减伤 '+f.ward);
 if(p.delays)parts.push((p.spell.fx.slow?'群缓 ':'延后 ')+[...new Set(p.delays.filter(Boolean))].join('/')+(p.delays.some(Boolean)?'s':'无效'));
 return parts.join(' · ')
}
function hitText(out){
 const parts=[];
 if(out.amount)parts.push('−'+out.amount+' 生命');
 if(out.silk)parts.push('丝幕吸收 '+out.silk);
 if(out.armor)parts.push('护甲吸收 '+out.armor);
 if(out.mutationArmor)parts.push('棘甲 +'+out.mutationArmor);
 return parts.join(' · ')
}
function cast(r,k,s,strike,rules,p,emit=emitRelic){
 const b=r.battle;
 if(!b||b.over||!Number.isInteger(k)||k<2||k>4||!s?.spell||A.byId[s.id]!==s||
   b.charge<s.mana||reason(r,s)||b.arts?.ids[k]!==s.id)return null;
 const i=b.target,t=b.foes[i];if(!t||t.hp<=0)return null;
 // 外部传来的预览不能决定效果或重放已提交的一次施法。
 if(p&&(p.castId!==(b.castSerial||0)+1||p.slot!==k+1||p.target!==i||p.skillId!==s.id))return null;
 p=planCast(r,k,s,rules);
 const action=p.actionId,f=p.effects,m=state(b),a=b.arts,armor=t.armor;
 const before={armor,live:b.foes.filter(e=>e.hp>0).length};
 const main=p.counterType!=='none';
 emit?.('beforeCast',r,b,action,i,p,s.mana);
 rules?.beforeCast?.(r,b,action,i,p,s.mana);
 b.charge-=s.mana;const paidCharge=b.charge;b.lastSkill=action;b.castSerial=p.castId;
 m.uses[s.id]=(m.uses[s.id]||0)+1;
 a.counts[k]++;a.triggers=(a.triggers||0)+1;
 let stripped=Math.min(f.strip||0,armor);t.armor-=stripped;
 if(main&&p.attackPlan.burst){
   emit?.('beforeHit',r,b,action,i,p);
   stripped+=p.attackPlan.burst.strip
 }
 const preHit={hp:t.hp,armor:(f.pierce?0:t.armor)+(t.silk||0)};
 const out={amount:0,mutationArmor:0,silk:0,armor:0};
 const hitTargets=[];
 let delivered=0;
 for(const e of b.foes){
   const hits=e===t?p.mainHits:p.sideAmount?[p.sideAmount]:[];
   if(!hits.length||e.hp<=0)continue;
   const hp=e.hp,blocked=out.silk+out.armor,budget=out.delivered||0;
   for(let j=0;j<hits.length&&e.hp>0;j++){
     out.mutationArmor+=strike(b,e,hits[j],!!f.pierce&&e===t,e===t&&!j?armor:e.armor,out)||0;
   }
   if(e===t){
     delivered=(out.delivered||0)-budget;
     preHit.armor=out.silk+out.armor-blocked
   }
   if((out.delivered||0)>budget)hitTargets.push(b.foes.indexOf(e));
   out.amount+=hp-e.hp
 }
 if(main){
   root.FogRelics?.hit?.(r,b,action,i,preHit,delivered,s.mana);
   emit?.('hit',r,b,action,i,preHit,delivered,p,s.mana,strike)
 }
 const notes=[];
 if(p.mirrorAbsorb)notes.push('镜面吸收 '+p.mirrorAbsorb);
 if(stripped)notes.push('破甲 '+stripped);
 const damage=hitText(out);if(damage)notes.push(damage);
 if(f.heal){
   const n=Math.min(f.heal,r.maxHp-r.hp);r.hp+=n;
   if(n)notes.push('回复 '+n)
 }
 if(f.ward){a.ward=Math.max(a.ward||0,f.ward);notes.push('减伤 '+a.ward)}
 notes.push(...effects(b,i,f,p));
 root.FogGear?.spellCommit?.(b,p,before);
 root.FogRelics?.cast?.(r,b,action,i,stripped,false,strike,s.mana);
 emit?.('cast',r,b,action,i,p,s.mana,stripped,strike);
 rules?.afterCast?.(r,b,action,i,p,s.mana);
 // 保留实耗。例：5 支付 3 后返 1，窗格扣要收到 2 → 3，而非 5 → 3。
 if(b.charge>paidCharge)emit('changeCharge',r,b,paidCharge);
 return {k,target:i,spell:true,hitTargets,...out,stripped,attack:p.offensive,actionId:action,slot:p.slot,skillId:s.id,
   spent:p.spent,castId:p.castId,counterType:p.counterType,barrierAdded:p.barrierAdded||0,note:notes.join(' · ')||p.brief}
}
function protect(b,loss){
 const m=b.magic;if(!m?.barrier||loss<=0)return 0;
  normalize(m);let n=0;
 while(m.layers.length&&n<loss){
   const first=m.layers[0],absorbed=Math.min(first.hp,loss-n);
   n+=absorbed;first.hp-=absorbed;
   if(first.hp<=0)m.layers.shift()
 }
 sync(m);return n
}
// 推进到最近的灼伤、召唤、再生或法盾失效点。时间与敌人读条共用，暂停时自然冻结。
function next(b){
 const m=b.magic;if(!m)return Infinity;
 return m.queue.reduce((n,q)=>Math.min(n,q.left),m.barrier?m.ttl:Infinity)
}
function advance(r,b,delta,strike,events){
 const m=b.magic;if(!m)return false;
 if(m.barrier){
   normalize(m);
   for(const layer of m.layers)layer.left-=delta;
   while(m.layers.length&&m.layers[0].left<=1e-8)m.layers.shift();
   sync(m)
 }
 let changed=false;
 for(const q of m.queue){
   q.left-=delta;
   if(q.left>1e-8)continue;
   q.times--;q.left=q.interval;
   let note='';
   const out={amount:0,mutationArmor:0,silk:0,armor:0};
   if(q.kind==='regen'){
     const n=Math.min(q.n,r.maxHp-r.hp);r.hp+=n;
     if(n){out.healed=n;note='再生 +'+n}
   }else{
     if(q.kind==='summon'&&!b.foes[q.i]?.hp){
       q.i=b.foes[b.target]?.hp>0?b.target:b.foes.findIndex(e=>e.hp>0)
     }
     const e=b.foes[q.i];
     if(!e?.hp){q.times=0;continue}
     const hp=e.hp,prior=b.foes.filter(f=>f.hp>0).length;
     out.mutationArmor=strike(b,e,q.n,false,e.armor,out)||0;
     out.amount=hp-e.hp;
     if(e.hp<=0)root.FogGear?.spellTick?.(b,prior);
     note=(q.kind==='burn'?'灼烧':'召唤追击')+' · '+(hitText(out)||'未造成伤害')
   }
   if(q.parts){q.parts.shift();q.n=q.parts[0]??0}
   if(note){events.push({spellTick:true,kind:q.kind,i:q.i,note,loss:0,...out});changed=true}
 }
 m.queue=m.queue.filter(q=>q.times>0&&(q.kind!=='burn'||b.foes[q.i]?.hp>0));
 return changed
}
function status(b){
 const m=b.magic,rows=[];
 if(m?.barrier)rows.push('法盾 '+m.barrier+(m.layers?.length>1?' · 首层 ':' · ')+m.ttl.toFixed(1)+'s');
 if(b.arts?.ward)rows.push('减伤 '+b.arts.ward);
 if(m)for(const [kind,label] of [['burn','灼烧'],['regen','再生'],['summon','追击']]){
   const n=m.queue.reduce((v,q)=>v+(q.kind===kind?q.times:0),0);
   if(n)rows.push(label+'×'+n)
 }
 return rows.join('　')
}
root.FogSpells={add,legacyType,planCast,aliases,resolveId,normalize,postpone,schools,list,first,describe,remaining,reason,cast,effects,protect,next,advance,status};
})(typeof window==='undefined'?globalThis:window);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜沿岸八地各保留四门法术，旧编号直达现役招式，保留旧档与地方短句。
// 署名：Codex（OpenAI）｜2026-12-26｜八个沿岸群系的 48 门独立技能、地方见闻与英法口令。
// 数组为现役招式，依次是建议栏位、名称、费用、元素、效果、见闻、英法中短句。字符串为旧卷的迁移目标，不改变行序。

FogSpells.add('雨杉林',[
  [4,'荆棘护甲',2,'leaf',{shield:16,summon:3},
   '松籽教大家编藤甲，第一句就是“刺朝外”。','Keep the thorns on the outside.','Gardez les épines à l’extérieur.','让刺朝外。'],
  [4,'回春术',2,'leaf',{heal:8,regen:4},
   '育苗车最底下那盆枯苗发了芽，连花盆上的裂缝也合上了。','It’s coming back to life.','La plante reprend vie.','它又活过来了。'],
  [3,'穿林箭',2,'leaf',{hit:17,pierce:true},
   '叩木獾在树干上敲了个洞。林子另一头的树也跟着开了个洞。','Aim between the branches.','Visez entre les branches.','瞄准树枝间的空隙。'],
  [5,'毒藤缠绕',2,'leaf',{hit:5,delay:2},
   '钟楼窗边的藤专缠靴带。巡林人都在窗台上备一双拖鞋。','Watch your ankles.','Faites attention à vos chevilles.','当心脚踝。'],
  'S9-2', // 原「松针雨」
  'S5-4' // 原「落雷术」
]);

FogSpells.add('盐潮滩',[
  [5,'寒冰箭',2,'ice',{hit:12,delay:1},
   '鲸骨救护所的医师把针放进冰盒。再开盖时，针已经长成了箭。','Straight through the ice.','Droit à travers la glace.','径直穿过冰层。'],
  [3,'暴风雪',5,'ice',{all:17,slow:2},
   '盐工说今天的盐格外白。等他把第一袋扛回家，袋里只剩水了。','I can’t see a thing.','Je ne vois rien du tout.','我什么也看不见。'],
  [4,'潮汐护盾',2,'tide',{shield:21,ward:4},
   '小鳐翻过肚皮，一面薄薄的水墙便立在了担架前。','Stay behind the wave.','Restez derrière la vague.','躲到浪后面。'],
  'S14-5', // 原「冰锥术」
  [4,'净水术',1,'tide',{heal:7,ward:3},
   '救护所的淡水壶有个秘密。摇得越响，壶底沉下的盐就越多。','Fresh water at last!','Enfin de l’eau douce !','终于有淡水了！'],
  'S13-2' // 原「碎浪斩」
]);

FogSpells.add('赤陶坡',[
  [3,'陨石术',5,'stone',{hit:32,splash:12},
   '阿半往戏台上扔了一颗石子。天上的观众回了一块大的。','Watch out above!','Attention, ça tombe !','小心上面！'],
  [3,'大地之刺',2,'stone',{hit:13,strip:9},
   '跺脚谢幕是面具戏的老传统。自从石笋戳穿了台板，大家改鞠躬了。','The ground is cracking.','Le sol se fissure.','地面正在开裂。'],
  'S2-3', // 原「石肤术」
  [5,'碎甲锤',2,'stone',{hit:9,strip:14},
   '老窑工听一听响，就知道该敲哪条缝。','Find the weak spot.','Trouvez le point faible.','找到薄弱处。'],
  'S5-3', // 原「地震术」
  [4,'陶俑卫士',3,'stone',{shield:14,summon:6},
   '谢幕之后总有一尊陶俑留下来。它签的合约里还包夜巡。','Guard the stage door.','Gardez l’entrée des artistes.','守好后台入口。']
]);

FogSpells.add('灯芯泽',[
  [4,'治疗术',2,'light',{heal:21},
   '阿烛把水下邮局退回的平安信按在伤处，墨迹一点点淡了。','You’ll be all right.','Ça va aller.','你会没事的。'],
  [3,'圣光弹',1,'light',{hit:10},
   '灯廊最小的灯只有拇指大，打出的光却能穿过整片苇荡。','Follow that light.','Suivez cette lumière.','跟着那道光。'],
  [3,'吸血术',3,'shadow',{hit:19,heal:11},
   '漂字苇荡的蚊子管这招叫借。借条上没写还款日。','I’ll pay you back.','Je vous rembourserai.','我会还你的。'],
  [5,'毒雾术',3,'shadow',{all:10,delay:2},
   '水下邮局有只绿色墨瓶，瓶身画着一朵云和一张捂鼻子的脸。','Don’t breathe it in.','Ne respirez pas ça.','别吸进去。'],
  'S14-4', // 原「守护之光」
  'S8-1' // 原「鬼火术」
]);

FogSpells.add('风车原',[
  [3,'连锁闪电',3,'storm',{hit:20,splash:12},
   '磨坊顶的铜线连着隔壁几座风车。雷一响，整条街同时开工。','The whole street lit up.','Toute la rue s’est illuminée.','整条街都亮了。'],
  'S15-1', // 原「风刃术」
  [5,'龙卷风',3,'storm',{all:9,slow:2},
   '风向台的布尾打了个结。午后，七只草帽在天上排成一圈。','There goes my hat!','Mon chapeau s’envole !','我的帽子飞了！'],
  [5,'雷霆一击',4,'storm',{hit:28,strip:8,delay:1},
   '滚帆羊撞响了磨坊的铜铃。整座山谷都听见了午休结束的信号。','Back to work!','Au travail !','开工啦！'],
  [4,'风墙术',1,'storm',{shield:12},
   '把退役的风套扎紧一头，迎面飞来的石子便纷纷拐了弯。','Stay out of the wind.','Restez à l’abri du vent.','待在避风处。'],
  'S13-3' // 原「风中剑舞」
]);

FogSpells.add('旧港',[
  [5,'重锚投掷',3,'steel',{hit:8,delay:3},
   '晚潮号的锚链从不打结。毕竟岸吊连船锚和链子一起扔了出去。','Drop anchor here.','Jetez l’ancre ici.','在这里抛锚。'],
  'S16-1', // 原「舷炮齐射」
  'S12-5', // 原「抛网术」
  [3,'鱼叉突刺',2,'steel',{hit:18,strip:4},
   '客轮饭厅只剩一把比人还高的叉子。船厨说那是给整条鱼准备的。','Aim for the scales.','Visez les écailles.','瞄准鱼鳞。'],
  [4,'海员急救',1,'tide',{heal:3,regen:2},
   '晚潮号救生艇里备着绷带和鱼汤。老满坚信后者才是主药。','Drink it while it’s hot.','Buvez tant que c’est chaud.','趁热喝。'],
  [4,'铁索横江',4,'steel',{shield:30,all:8},
   '两架岸吊同时绷紧吊索。码头上跑得最快的秤尾鼠第一个停了下来。','Tighten both cables.','Tendez les deux câbles.','拉紧两条缆绳。']
]);

FogSpells.add('晶辉洞',[
  [3,'魔法飞弹',1,'light',{hit:3,hits:3,strip:2},
   '地心星馆里一颗流星碎成了三颗。许愿的人倒是挺高兴。','Make a wish.','Faites un vœu.','许个愿吧。'],
  'S1-3', // 原「棱镜射线」
  [4,'寒冰屏障',3,'ice',{shield:40},
   '井底镜廊的水汽一夜冻成整面墙。墙上挂了块木牌，写着“请走侧门”。','Use the side door.','Passez par la porte latérale.','请走侧门。'],
  [5,'冰霜新星',3,'ice',{hit:13,slow:2},
   '星盘亮起时，矿工第一次看清了雪花在半空中绽开的样子。','The frost is spreading.','Le givre s’étend.','白霜正在蔓延。'],
  [4,'奥术护身',2,'light',{hit:14,ward:6},
   '双影晶滩上的另一道影子总比人快一步，挡在飞来的碎晶前。','I’ve got you covered.','Je vous couvre.','我掩护你。'],
  'S9-5' // 原「闪光术」
]);

FogSpells.add('灰烬炉',[
  [3,'火球术',2,'fire',{hit:15,burn:2},
   '灰烬炉的学徒拿它点炉。','Watch the sparks.','Attention aux étincelles.','当心火星。'],
  [3,'炎爆术',5,'fire',{hit:36,burn:5},
   '值班室的交班册上留着个焦洞。旁边写着“火候正好”。','Stand well back.','Reculez bien.','站远一点。'],
  [5,'烈焰风暴',4,'fire',{all:14,burn:4},
   '灰雪浴场的烟囱忽然往下喷火。三池洗澡水一起烧开了。','The water is boiling!','L’eau bout !','水烧开了！'],
  [4,'熔岩护甲',3,'fire',{shield:23,burn:4},
   '铁匠把刚出炉的铠甲往木架上一挂。第二天，木架只剩一捧灰。','It’s hot. Don’t touch it.','C’est brûlant, n’y touchez pas.','太烫了，别碰。'],
  'S8-1', // 原「火焰箭」
  'S3-6' // 原「火灵召唤」
]);

// 署名：Codex（OpenAI）｜2026-12-27｜保留既有招式编号、效果与旧卷指向，接入主线名册。
// 署名：Codex（OpenAI）｜2026-12-26｜破雾箭基础伤害上调一点，稳定达到后两幕纯单攻每能下限。
// 署名：Codex（OpenAI）｜2026-12-26｜远海八地各保留四门法术，旧编号直达现役招式，保留旧档与地方短句。
// 署名：Codex（OpenAI）｜2026-12-26｜五幕八个世界分区新增 48 招独立法术、武技与召唤，附本地见闻和英法双语短句。
// 数组为现役招式，依次是建议栏位、名称、费用、元素、效果、见闻、英法中短句。字符串为旧卷的迁移目标，不改变行序。

FogSpells.add('雾岸前哨',[
  [3,'破雾箭',1,'light',{hit:9,pierce:true},
   '木匠阿畔把路牌上剩的夜光漆涂在箭尖。箭穿过铁甲，背后那棵树上多了个路标。','Aim for the light.','Vise la lumière.','瞄准亮光。'],
  [3,'烽火箭雨',3,'fire',{all:11,burn:3},
   '三座灯塔一起点火，火箭密密落下。值夜人把最亮的一支留给了领头的家伙。','Get under cover!','Mets-toi à couvert !','快找地方躲起来！'],
  'S1-1', // 原「蘑菇守卫」
  [4,'守夜祝福',2,'light',{heal:9,ward:10},
   '阿烛把一缕灯光缝进绷带。伤口合上了，剩下的光还在外面值班。','I’ll take the first watch.','Je prends le premier quart.','我来值第一班。'],
  [5,'照明弹',1,'light',{hit:4,delay:1},
   '海灯小径拐弯处升起一道白光。偷袭者举爪遮眼，倒把自己的影子投上了雾墙。','Cover your eyes.','Couvre-toi les yeux.','挡住眼睛。'],
  'S13-5' // 原「拒马阵」
]);

FogSpells.add('沉钟港',[
  'S5-1', // 原「水龙卷」
  [3,'幽灵船',4,'shadow',{hit:9,summon:10},
   '一艘早已注销的渡船撞开雾幕，沿旧航线鸣炮。港务处还在等它补交到港通知。','The ship is back.','Le navire est de retour.','那艘船回来了。'],
  [4,'蟹壳阵',2,'stone',{shield:18,ward:6},
   '一桶寄居蟹亮出团体票，挤到最前排。几十只小壳咔嗒一声拼成了大盾。','Make room for everyone.','Fais de la place pour tout le monde.','给大家都腾点地方。'],
  'S1-2', // 原「深海回春」
  [5,'沉钟震荡',3,'steel',{all:5,slow:2,shield:6},
   '海底铜钟一响，整排船屋往后退了半个门牌号。连钟楼上的鸥都没站稳。','Can you hear that bell?','Tu entends cette cloche ?','你听得见那口钟吗？'],
  [5,'冰封锁链',2,'ice',{hit:4,delay:1,strip:8},
   '九号泊位的旧锚链冻成一条银蛇。它从水下窜起，紧紧缠住来敌的脚踝。','Watch your ankles!','Attention à tes chevilles !','当心脚踝！']
]);

FogSpells.add('悬帆高原',[
  [3,'天雷枪',4,'storm',{hit:35,pierce:true},
   '山崖上最高的帆杆藏着一杆雷枪。雷光笔直地穿过铠甲，山谷里这才响起第一声雷。','Count the seconds.','Compte les secondes.','数一数过了几秒。'],
  [3,'纸牛奔袭',3,'storm',{hit:8,hits:3,splash:5},
   '芒叔掀开幕布，一头纸牛冲了出来。它连顶三下，甩尾时还扫倒了旁边的观众席。','The show has begun.','Le spectacle a commencé.','演出开始了。'],
  'S5-5', // 原「御风盾」
  [4,'雷鹰召唤',3,'storm',{summon:6,ward:12},
   '雷鹰从崖边俯冲而下，留一翼雷光护住驭鹰人，自己扑向敌群。','Give it room to land.','Laisse-lui de la place pour atterrir.','给它留个落脚的地方。'],
  'S3-2', // 原「真空斩」
  [5,'雷云术',4,'storm',{all:12,slow:3},
   '试风台收起所有旗子，只留一片压得极低的雷云。双隼都得弯着脖子飞。','The clouds are hanging low.','Les nuages sont bas.','云压得很低。']
]);

FogSpells.add('赤轨炉城',[
  [3,'流星雨',5,'fire',{all:21,burn:5},
   '铸造间的天窗一开，烧红的矿石逆着烟囱飞上夜空。最大的一颗落地后还在烧。','Look up at the sky.','Lève les yeux vers le ciel.','抬头看天。'],
  [3,'攻城锤',3,'steel',{hit:23,strip:12},
   '工人把整根废轨装上矿车。车头撞进炉门时，铆钉像烤熟的栗子一样蹦了出来。','Clear the track!','Dégage la voie !','让开铁轨！'],
  [4,'瓷兽送汤',2,'leaf',{regen:4,summon:2},
   '杏姨的小瓷兽钻出通风砖，把热汤塞给你，转身叼着空碗去敲敌人的脑袋。','The soup is still hot.','La soupe est encore chaude.','汤还热着。'],
  'S7-3', // 原「铸铁壁垒」
  [5,'蒸汽爆破',2,'fire',{all:7,slow:1},
   '站台底下的汽管同时泄压。整条街白茫茫一片，只有杏姨的饭铃还找得到方向。','I can’t see a thing.','Je ne vois rien du tout.','我什么都看不见。'],
  'S8-1' // 原「熔岩喷发」
]);

FogSpells.add('晶脊矿庭',[
  [3,'镜像分身',3,'light',{hit:6,hits:2,summon:6},
   '葵朝岩壁连拍两张。闪光落在敌人身上，相纸里的另一个你却提着刀走了出来。','Is that you or your reflection?','C’est toi ou ton reflet ?','那是你还是你的倒影？'],
  [3,'虹光炮',4,'light',{hit:28,strip:7,splash:6},
   '叠镜室的七色光汇成一束，先钻开甲片，再从裂口照向四周。','Don’t stare at the light.','Ne fixe pas la lumière.','别盯着亮光看。'],
  [4,'水晶甲',2,'ice',{shield:22,hit:4},
   '矿工轻敲胸前的晶扣，整套护甲应声结成。多出来的一片照例飞向对面。','It fits perfectly.','C’est exactement ma taille.','大小正合适。'],
  'S3-6', // 原「岩石傀儡」
  [5,'结晶术',3,'ice',{hit:14,delay:2,strip:5},
   '一小撮晶砂钻进护甲接缝，瞬间长成一簇晶刺。拔剑的手也被卡在了里面。','My arm is stuck.','J’ai le bras coincé.','我的胳膊卡住了。'],
  'S2-2' // 原「雪崩术」
]);

FogSpells.add('长夜灯市',[
  'S14-5', // 原「月牙斩」
  [3,'鬼灯游行',3,'fire',{all:8,summon:5},
   '一列青灯烧亮河面，领头那盏越过桥栏追了出去。渡婆低头数了数，果然又少一盏。','One lantern is missing.','Il manque une lanterne.','少了一盏灯。'],
  [4,'圣光术',3,'light',{heal:20,shield:11},
   '守夜人举起渡灯，光落在伤处暖得像白昼。还有一圈金色波纹停在身边。','You’re safe here.','Ici, tu es en sécurité.','你在这里很安全。'],
  [4,'河灯结界',3,'light',{ward:12,regen:5},
   '河灯绕着渡口排成一个圆。圈外浪再大，圈里那碗热面也不洒一滴。','Stay inside the circle.','Reste dans le cercle.','留在圈里。'],
  [5,'墨雨术',2,'shadow',{hit:10,splash:4,delay:1},
   '招牌上的墨鱼朝空中打了个喷嚏。领头的敌人忙着擦眼睛，旁边几位各分到一个墨点。','There’s ink on your face.','Tu as de l’encre sur le visage.','你脸上有墨。'],
  'S9-5' // 原「灯火禁锢」
]);

FogSpells.add('倒悬钟庭',[
  [3,'时轮飞刃',2,'time',{hit:5,hits:4},
   '报时轮从钟楼飞下，四枚刻着整点的刃齿依次掠过同一道伤口。','It’s four o’clock sharp.','Il est quatre heures pile.','现在是四点整。'],
  'S11-1', // 原「时空裂隙」
  [4,'时光回溯',3,'time',{heal:13,regen:6},
   '梭梭把药车的到站表往回拧。车夫送完药，又在下一个街角碰见了同一个伤员。','Have we met before?','On se connaît déjà ?','我们以前见过吗？'],
  [4,'逆雨伞阵',2,'time',{shield:14,slow:1},
   '候车亭的公伞齐刷刷撑开，雨滴纷纷倒飞回天上，追兵只好顶着雨往前挪。','The rain is falling upwards.','La pluie tombe vers le haut.','雨正往天上落。'],
  [5,'时停术',5,'time',{all:6,slow:5},
   '长针掠过庭院，所有敌人都停在原地。只有修表铺的计费钟照常往前走。','Time stands still.','Le temps s’arrête.','时间静止了。'],
  'S1-4' // 原「缓速术」
]);

FogSpells.add('鲸眠雾海',[
  [3,'海啸术',5,'tide',{all:25},
   '吞雾鲸换了一口气，整条水线向上抬起。远处的船和近处的礁石一齐没入浪中。','Head for higher ground!','Monte sur les hauteurs !','快往高处走！'],
  [3,'召唤巨鲸',5,'tide',{hit:13,summon:12},
   '泊音朝贝壳唱了一个低音。浪头先撞上船舷，随后一头巨鲸从雾里游来，甩尾应和。','Something is swimming below us.','Quelque chose nage sous nos pieds.','有东西在我们脚下游动。'],
  [4,'归航颂歌',4,'light',{heal:16,regen:4,ward:10},
   '五只空杯在浮木上轻轻相撞，归航曲空着的那一拍，终于落在你的心跳上。','Sing the last line with me.','Chante la dernière ligne avec moi.','和我一起唱最后一句。'],
  'S15-4', // 原「海雾结界」
  [5,'深渊漩涡',4,'tide',{hit:16,splash:6,delay:3},
   '归航钟下的海水忽然塌了下去。漩涡中心卷走一整截锚链，边缘还拖着几只空桶。','Keep clear of the whirlpool.','Reste loin du tourbillon.','离漩涡远一点。'],
  'S5-4' // 原「深海龙息」
]);

// 署名：Codex（OpenAI）｜2026-12-27｜奖励键与来源格绑定，未生成的格子不能取书。回访、补领沿用原始格号和已生成候选。
// 署名：Codex（OpenAI）｜2026-12-26｜按宝箱或精英所在格开启第三至五幕远海法术，优先本区，保留首箱和当地掉落。
// 署名：Codex（OpenAI）｜2026-12-26｜首箱赠火球术，地方书池全开，传承提高掉率，研习后优先填入空栏。
// 署名：Codex（OpenAI）｜2026-12-25｜技能书掉落、分区导师、首领传承、三题领悟与存档恢复。
(function(root){
'use strict';
const arts=root.FogArts;
const firstBook=root.FogSpells.first;
function ratesFor(r){
 const tier=Number.isInteger(r)?r:r?.learning?.tier??r?.station?.scrollTier??0;
 return {monster:(15+2*tier)/100,chest:(30+5*tier)/100}
}
const rates=ratesFor();
function emptySlot(r,a){
 const ids=arts.selected(r),kit=r.station?.kit||{};
 const slots=['light','shield','attack','heal','jam'];
 const free=k=>k>=2&&!ids[k]&&(!kit[slots[k]]||k===2&&kit.attack==='overload');
 const k=a.slot-1;
 if(free(k))return k;
 return a.spell?slots.findIndex((_,i)=>free(i)):-1
}
function slotLabel(a){
 return a.spell?'F3–F5':'F'+a.slot
}
const bosses=['boss','hawks','furnaceLord','clockmaker','whale'];
const keyOK=k=>/^[a-zA-Z0-9_-]{1,96}$/.test(k)&&!Object.hasOwn(Object.prototype,k);
const ready=r=>r?.learning&&!r.training&&!r.battle&&!r.mechanism&&!r.done&&r.hp>0;
function init(p,r){
 if(r.learning||r.training)return;
 const tier=p.station?.scrollTier||0;
 const s=r.learning={tier,known:[],books:[],records:{},offers:{},serial:0};
 r.arts=Array(5).fill(null);
 if(p.nextLesson){
   const ids=arts.bossList.filter(a=>a.boss==='whale').map(a=>a.id);
   if(ids.includes(p.nextLesson))grant(r,p.nextLesson,'吞雾鲸 · 上局传承');
   else if(p.nextLesson==='choose')s.offers.whaleGift={key:'whaleGift',source:'吞雾鲸 · 上局传承',step:0,ids,chosen:null};
   delete p.nextLesson
 }
}
function pending(r){return Object.values(r?.learning?.offers||{}).filter(o=>o.ids.length>1&&!o.chosen&&!o.bequest)}
function has(r,id){
 const s=r?.learning;
 return !!s&&(s.known.includes(id)||s.books.includes(id)||pending(r).some(o=>o.ids.includes(id)))
}
function receive(r,id,source,step){
 const s=r.learning;
 if(!s||r.done||r.training||!arts.byId[id]||has(r,id))return false;
 s.books.push(id);s.records[id]={source,step,done:[],miss:0};return true
}
function grant(r,id,source){
 const a=arts.byId[id];
 if(a?.spell&&a.index>=8&&(!r.tiles?.[r.pos]||!eligibleBooks(r.pos,districtAt(r,r.pos),'fallback').includes(a))&&
    !root.FogManuals?.onShelf?.(r,id))return false;
 return receive(r,id,source,r.pos)
}
function rand(r,key){
 let h=2166136261;
 for(const ch of r.seed+'|scroll|'+key)h=Math.imul(h^ch.charCodeAt(0),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296
}
// 署名：Codex（OpenAI）｜2026-12-26｜按 v0.17.0 契约统一 S9 起远海池准入。W 卷轴按原规则投放。
const seaSupply=[
 {max:13,chest:.40,elite:1},
 {max:15,chest:.55,elite:1},
 {max:16,chest:.70,elite:2}
];
const seaRule=step=>Number.isInteger(step)&&step>=13&&step<=30?seaSupply[Math.floor((step-13)/6)]:null;
const districtAt=(r,step)=>r.tiles[step]?.district??r.sea?.route?.[Math.floor((step-1)/6)];
// 只返回各来源可新投放的远海法术，按本区优先。已持有、待领和已生成货架保留原资格。
function eligibleBooks(step,district,source){
 const rule=seaRule(step);
 if(!rule||!['chest','elite','merchant','scroll','fallback'].includes(source))return [];
 const here=Number.isInteger(district)?8+district:-1;
 return root.FogSpells.list.filter(a=>a.index>=8&&a.index<rule.max&&(source!=='scroll'||a.index===here))
   .sort((a,b)=>Number(b.index===here)-Number(a.index===here))
}
function pool(r,zone,step=r.pos){
 const sea=zone>=8&&r.tiles[step]?eligibleBooks(step,districtAt(r,step),'scroll'):[];
 return arts.list.filter(a=>a.index===zone&&(zone<8||!a.spell||sea.includes(a))&&!has(r,a.id))
}
// 奖励看来源格而非全图进度。依次抽本区、已开放的异区，远海卷不够时剩余名额交给近岸。
function seaSpells(r,step,source,key){
 const rule=seaRule(step);
 if(!rule||!r.learning||r.training||r.induction||!r.tiles?.[step])return [];
 const district=districtAt(r,step);
 const sea=eligibleBooks(step,district,source).filter(a=>!has(r,a.id));
 const here=sea.filter(a=>a.index===8+district);
 if(source==='merchant')return here.length?here:sea;
 const count=source==='elite'?rule.elite:1;
 const chosen=[];
 while(sea.length&&chosen.length<count){
   const list=here.length?here:sea;
   const pick=list[Math.floor(rand(r,key+'/spell/'+chosen.length)*list.length)];
   chosen.push(pick);
   if(here.length)here.splice(here.indexOf(pick),1);
   sea.splice(sea.indexOf(pick),1)
 }
 return chosen
}
function offer(r,key,source,zone,count=1,prefer=false,step=r.pos){
 const s=r?.learning;
 if(!s||r.done||r.training||!keyOK(key)||s.offers[key]||![1,3].includes(count))return [];
 // 回访或延迟结算时，已编码的来源格优先于当前位置。旧的自定义键仍可显式传格号。
 const origin=/^(chest|elite|mob|mentor|room)_(\d+)(?:_|$)/.exec(key);
 if(origin)step=Number(origin[2]);
 if(!Number.isInteger(step)||!r.tiles[step])return [];
 if(origin)zone=origin[1]==='room'?8+districtAt(r,step):r.tiles[step].biome;
 const occupied=new Set([...s.known,...s.books].map(id=>arts.byId[id]?.slot));
 // 首箱未开时为营地保留赠书，避免先选中同一本后失去保底。
 const local=k=>pool(r,k,step).filter(a=>a.id!==firstBook||r.tiles[0].chest);
 const candidates=local(zone),ids=[],rule=seaRule(step);
 const elite=key.startsWith('elite_')&&count===3,chest=key.startsWith('chest_')&&count===1;
 if(rule&&(elite||chest&&(!candidates.length||rand(r,key+'/sea')<rule.chest))){
   ids.push(...seaSpells(r,step,elite?'elite':'chest',key).map(a=>a.id))
 }
 const voyage=rule&&(elite||chest);
 if((voyage||count===3)&&candidates.length+ids.length<count){
   const coast=[0,1,2,3,4,5,6,7];
   const zones=voyage?coast:[...new Set(r.tiles.slice(1,step+1).flatMap(t=>[t.biome,8+(t.district??0)]).concat([8],coast))];
   for(const k of zones){
    if(k!==zone)candidates.push(...local(k).filter(a=>a.index<8||!a.spell));
    if(candidates.length+ids.length>=count)break
   }
 }
 const rank=a=>(prefer&&a.slot>=3&&!occupied.has(a.slot)?-4:0)+(a.index===zone?-2:0)+rand(r,key+'/'+a.id);
 candidates.sort((a,b)=>rank(a)-rank(b));
 for(const a of candidates)if(ids.length<count&&!ids.some(id=>arts.byId[id].slot===a.slot))ids.push(a.id);
 for(const a of candidates)if(ids.length<count&&!ids.includes(a.id))ids.push(a.id);
 if(!ids.length)return [];
 if(ids.length===1&&!receive(r,ids[0],source,step))return [];
 s.offers[key]={key,source,step,ids,chosen:ids.length===1?ids[0]:null};
 return ids
}
function choose(r,key,id){
 const o=r.learning?.offers[key];
 if(!o||r.training||o.chosen||!o.ids.includes(id)||r.battle&&r.battle.over!=='win')return false;
 if(o.bequest){
   if(!r.done||r.battle?.enemy!=='whale'||r.battle?.lessonKey!==key)return false;
   o.chosen=id;return true
 }
 if(r.done)return false;
 o.chosen=id;
 if(!receive(r,id,o.source,o.step)){o.chosen=null;return false}
 return true
}
function chest(r){
 if(!ready(r))return [];
 const key='chest_'+r.pos,t=r.tiles[r.pos];
 if(r.learning.offers[key]||!t.chest||r.pos&&rand(r,key)>=ratesFor(r).chest)return [];
 if(!r.pos){
   const id=has(r,firstBook)?arts.list.find(a=>a.spell&&a.index<8&&a.slot===3&&!has(r,a.id))?.id:firstBook;
   if(grant(r,id,'起始营地 · 首箱')){
     r.learning.offers[key]={key,source:'起始营地 · 首箱',step:0,ids:[id],chosen:id};
     return [id]
   }
 }
 return offer(r,key,'群系宝箱',t.biome,1,true,r.pos)
}
function victory(r,b,t){
 if(!r.learning||r.induction||r.training||b.over!=='win'||b.lessonPaid||t!==r.tiles[b.step])return;
 b.lessonPaid=true;
 const s=r.learning,idx=bosses.indexOf(b.enemy);
 if(idx>=0&&b.main){
   const key='boss_'+b.step,bequest=b.enemy==='whale';
   if(s.offers[key])return;
   const ids=arts.bossList.filter(a=>a.boss===b.enemy).map(a=>a.id);
   s.offers[key]={key,ids,source:'首领秘技',step:b.step,chosen:null,bequest};
   b.lessonKey=key;return
 }
 const elite=b.elite||b.foes.some(f=>/^[EL]\d\d$/.test(f.kind||b.enemy));
 const foes=[...new Set(b.foes.map(f=>f.mobId||'main'))].sort();
 if(elite){
   const key='elite_'+b.step+'_'+foes[0];
   if(offer(r,key,'精英战利品',t.biome,3,true,b.step).length)b.lessonKey=key;
   return
 }
 const chance=ratesFor(r).monster;
 for(const mob of foes){
   const key='mob_'+b.step+'_'+mob;
   if(rand(r,key)<chance){
     const ids=offer(r,key,'怪物掉落',t.biome,1,false,b.step);
     if(ids.length)(b.lessonDrops??=[]).push(...ids)
   }
 }
}
function question(r,id,G){
 if(!ready(r)||!r.learning.books.includes(id))return null;
 const s=r.learning,rec=s.records[id];
 if(rec.q)return rec.q;
 const seed=[r.seed,'learn',id,rec.done.length,rec.miss].join('|');
 // 署名：Codex（OpenAI）｜2026-12-25｜雾灯初航复用正式书卷的进度和判题，首航从身边三个名词开始。
 if(r.induction){
   // 署名：Codex（OpenAI）｜2026-12-26｜法语初航用 A1 的雾、水、灯，答错重试同一词。
   const n=rec.done.length,lemma=['brouillard','eau','lampe'][n];
   const w=r.band===5?[...G.rows.values()].find(v=>v.band===5&&v.lemma===lemma&&v.pos==='n'):
     G.rows.get(['fog','water','lamp'][n]+'.n.01');
   const q=w&&G.makeQ(w,1,seed,'A');
   if(q){rec.token=++s.serial;rec.q=q;return q}
 }
 const words=[...G.rows.values()].filter(w=>w.band===(r.band||1)&&!rec.done.includes(w.id)&&w.id!==rec.last);
 for(const w of G.mix(words,seed,'words')){
   const q=G.makeQ(w,r.level,seed+'|'+w.id);
   if(q){rec.token=++s.serial;rec.q=q;return q}
 }
 return null
}
function answer(r,id,token,text,G){
 const s=r?.learning,rec=s?.records?.[id],q=rec?.q;
 if(!ready(r)||!q||rec.token!==token||!s.books.includes(id)||typeof text!=='string'||!G.norm(text))return null;
 if(q.mode!=='C'&&!q.options.includes(text))return null;
 const w=G.rows.get(q.id),ok=q.mode==='C'?w.accept.some(v=>G.norm(v)===G.norm(text)):text===q.key;
 delete rec.q;delete rec.token;rec.last=w.id;
 if(ok){rec.done.push(w.id);r.stats.ok++}else{rec.miss++;r.stats.bad++}
 const complete=rec.done.length===3;
 if(complete){
   s.known.push(id);s.books.splice(s.books.indexOf(id),1)
 }
 return {id:w.id,mode:q.mode,ok,complete,correct:q.key,loss:0}
}
root.FogLearn={init,has,ready,grant,offer,pending,choose,pool,eligibleBooks,seaSpells,seaRule,victory,chest,question,answer,rates,ratesFor,firstBook,emptySlot,slotLabel};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜书摊按实际栏位卸下技能并保留持有记录。
// 署名：Codex（OpenAI）｜2026-12-27｜远海购书核对所在摊位的未售书目，旧货架仍按原报价成交。
// 署名：Codex（OpenAI）｜2026-12-26｜按启用名册生成沿岸与远海书架，兼容已购旧法术编号。
// 署名：Codex（OpenAI）｜2026-12-26｜八地书架各收录六种独立法术，按实际栏位卸下，满栏时交给招式录挑选替换。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 商人将技能书收入待学列表，书架按单招领悟状态管理装卸。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.12.0 与招式录共用同一组已装技能，书架不另行绑定战斗事件。
// 署名：Codex（OpenAI）｜2026-12-25｜将八地 64 招做成本局技能书，独立管理购买、换招、卸下与战斗快照。
(function(root){
'use strict';
const arts=root.FogArts;
const listPrice=36;
const books=Object.create(null);
const shelves=arts.zones.slice(0,8).map(()=>[]),overseas=arts.zones.slice(8).map(()=>[]);
for(const art of arts.list){
  if(!art.spell&&(art.special||art.index>=8))continue;
  const {id,slot,name,zone,en,fr,zh,desc,index,spell}=art;
  const label=root.FogLearn.slotLabel(art);
  const detail=label+(spell?'':' '+arts.base[slot-1])+' · '+desc;
  books[id]=Object.freeze({
    id,slot,name,zone,biome:index,price:listPrice,en,fr,zh,story:art.story,spell,label,
    desc:detail+' '+en+' '+zh,descFr:fr?detail+' '+fr+' '+zh:null
  });
  (index<8?shelves[index]:overseas[index-8]).push(id);
}
if([...shelves,...overseas].some(ids=>!ids.length))throw Error('商队技能书缺页，请先载入全部地区的招式和法术。');
Object.freeze(books);
const description=(r,b)=>r.band>=5&&b.descFr?b.descFr:b.desc;
const stock=biome=>Number.isInteger(biome)&&shelves[biome]?shelves[biome].slice():[];
const seaStock=district=>Number.isInteger(district)&&overseas[district]?overseas[district].slice():[];
const resolve=id=>typeof id==='string'?(root.FogSpells.resolveId?.(id)??id):null;
const known=r=>Array.isArray(r.trade?.books)?[...new Set(r.trade.books.map(resolve).filter(id=>books[id]))]:[];
const owned=(r,id)=>typeof id==='string'&&!!books[id]&&
  (r.learning?root.FogLearn.has(r,id):arts.learned(r,arts.byId[id],arts.available(r)));
const editable=r=>!r.training&&!r.battle&&!r.mechanism&&!r.done&&r.hp>0;
function current(r,k){
  if(!Number.isInteger(k)||k<0||k>=5||r.training)return null;
  const id=r.battle?r.battle.arts?.ids[k]:arts.selected(r)[k];
  const item=books[id]||arts.byId[id];
  return (item?.slot===k+1||item?.spell&&k>=2)?item:null
}
// 购买记录只用于书架。正式局的装配权限以领悟记录为准。
function onShelf(r,id){
  const m=root.FogTraders?.nearby(r),store=m&&r.trade?.shops?.[m.id];
  return !!store&&['localBook','otherBook'].some(k=>!store.sold[k]&&resolve(store.goods[k])===id)
}
function learn(r,id){
  if(!editable(r)||typeof id!=='string'||!books[id]||owned(r,id))return false;
  if(books[id].biome>=8&&!onShelf(r,id))return false;
  if(r.learning&&!root.FogLearn.grant(r,id,'商人购书'))return false;
  r.trade??={};
  r.trade.books=[...known(r),id];
  return !!r.learning||arts.equip(r,id)
}
function offers(r){
  if(!editable(r))return [];
  const selected=arts.selected(r);
  return known(r).filter(id=>owned(r,id)).map(id=>{
    const book=books[id];
    if(r.learning&&!arts.learned(r,arts.byId[id],arts.available(r))){
      return {id:'study-'+id,bookId:id,section:'books',price:0,pending:true,
        disabled:'待领悟',tag:book.zone+' · '+book.label,name:book.name,desc:description(r,book)}
    }
    const at=selected.indexOf(id),remove=at>=0;
    const k=remove?at:book.spell&&r.learning?root.FogLearn.emptySlot(r,book):book.slot-1;
    const choose=k<0,old=arts.byId[selected[k]];
    const after=r.learning&&k>=2?'卸下后 F'+(k+1)+' 空置':'恢复'+arts.base[k];
    const action=remove?after:choose?'F3–F5 已满，请在招式录选择替换位置':old?'替换'+old.name:'装入 F'+(k+1);
    return {id:(remove?'unread-':'read-')+id,bookId:id,remove,k,choose,
      section:'books',price:0,disabled:'',tag:book.zone+' · '+(remove?'F'+(k+1):book.label),
      name:(remove?'卸下 · ':choose?'换招 · ':'装上 · ')+book.name,
      desc:action+'，本局可随时换回。'+description(r,book)};
  }).sort((a,b)=>books[a.bookId].slot-books[b.bookId].slot);
}
function apply(r,offer){
  const selected=offers(r).find(o=>o.id===offer?.id);
  if(!selected||selected.disabled||selected.choose)return false;
  const {bookId,remove,k}=selected;
  if(!remove)return arts.equip(r,bookId,k);
  return arts.clearSlot(r,k)
}
root.FogManuals=Object.freeze({books,stock,seaStock,owned,current,learn,offers,apply,description,resolve,known,onShelf});
})(typeof window==='undefined'?globalThis:window);

if(window.FogGear && window.RELICS){
// 署名：Codex（OpenAI）｜2026-12-25｜接入 v0.12.0 哨站寄存与拆售、进阶物品资格、战技改造快照。
// 署名：Codex（OpenAI）｜2026-12-25｜商队工坊。出售、拆解、强化、群系附魔与同档重铸，共用穿戴快照和技能预览。
(function(root){
'use strict';
const items=root.FogGear.items, relics=root.RELICS;
// 四张专用图纸以不可枚举属性注册，仅由巡游工匠制作。
const eligible=(r,catalog,id)=>Object.prototype.propertyIsEnumerable.call(catalog,id)&&(!root.FogAscent||root.FogAscent.allowed(r,id));
const gearAllowed=(r,id)=>eligible(r,items,id)&&!r.gear?.sold?.includes(id)&&r.station?.deposit!==id;
const relicAllowed=(r,id)=>eligible(r,relics,id)&&![r.station?.locker?.held,r.station?.locker?.reserved].includes(id);
function discard(r,id){
  if(r.trade?.mods)delete r.trade.mods[id];
  if(r.station?.repair===id)delete r.station.repair
}
const effects={
  weapon:n=>'对每个敌人的首次轻击 +'+(2*n)+' 伤害',
  armor:n=>'每次举盾 +'+n+' 护盾',
  accessory:n=>'过载对主目标 +'+n+' 伤害'
};
// 每店一款。只修正技能预览中的数值，不另发伤害、返能或改变答题惩罚。
const marks={
  supply:['帆布衬','举盾持续时间 +0.4 秒',16],
  rover:['回风','上招为截频时，轻击 +3 伤害',18],
  black:['血墨','半血或以下时轻击 +3 伤害，否则 −1',16],
  local0:['杉脂','每战第一次举盾 +4 护盾',18],
  local1:['盐霜','主目标有甲时，轻击和过载对其 +2 伤害',18],
  local2:['赤釉','有护盾时轻击 +2 伤害',18],
  local3:['萤芯','半血或以下时急救多回 6 生命',16],
  local4:['风牙','主目标读条剩余不超过 2 秒时，轻击 +3 伤害',18],
  local5:['压舱','敌人至少两名时，举盾 +3 护盾',16],
  local6:['折光','上一招为轻击时，过载对主目标 +4 伤害',22],
  local7:['炭火','满 5 格充能时，过载对主目标 +5 伤害',22]
};
const mod=(r,id)=>r.trade?.mods?.[id]||{};
function label(r,id){
  const {level,mark}=mod(r,id);
  return [level?'+'+level:'',marks[mark]?.[0]].filter(Boolean).join(' · ')
}
function detail(r,id){
  const {level,mark}=mod(r,id),o=items[id],m=marks[mark];
  return [level&&o?'强化 +'+level+'　'+effects[o.slot](level)+'。':'',
    m?m[0]+'　'+m[1]+'。同名附魔不叠加。':''].filter(Boolean).join(' ')
}
function equipment(list,r,merchant,id){
  const o=items[id],{level=0,mark}=mod(r,id),worn=Object.values(r.gear.slots||{}).includes(id);
  const boss=o.family==='boss'||r.gear.boss===id, name=o.name+(level?' +'+level:'');
  const scrap=r.trade?.scrap||0, prefix=worn?'已穿戴。':'备用。';
  const blocked=worn?'请先在装备栏卸下':'';
  const discard=level||mark?'强化和附魔会一起清除。':'';
  const basePrice=({专精:30,改装:36})[o.category]||24;
  const value=Math.floor(basePrice*.3),metal=basePrice>=30?2:1;
  function add(kind,section,title,desc,price,cost,disabled='',extra={}){
    list.push({id:['work',kind,id,level,mark||'none',extra.mark||''].join('-'),
      kind,section,gearId:id,name:title,desc:prefix+desc,price,scrapCost:cost,
      disabled:disabled||(cost>scrap?'还差 '+(cost-scrap)+' 份工料':''),...extra})
  }
  if(!boss){
    add('sell','sell','出售 · '+name,'交出这件装备，获得 '+value+' 金。'+discard+o.desc,-value,0,blocked);
    add('salvage','sell','拆解 · '+name,'交出这件装备，获得 '+metal+' 份工料，不收金币。'+discard+o.desc,0,-metal,blocked)
  }
  const next=Math.min(2,level+1),cost=level?2:0;
  const levelText=level>=2?'已满级。'+effects[o.slot](level):
    '强化 +'+level+' → +'+next+'，'+effects[o.slot](next)+'。'+(cost?'消耗 2 份工料。':'无需工料。');
  add('upgrade','forge','强化 · '+name,levelText,level?28:18,cost,level>=2?'已满级':'',{next});
  const key=merchant.type==='local'?'local'+merchant.biome:merchant.type, m=marks[key];
  if(!m)return;
  const before=marks[mark]?.[0];
  add('enchant','forge',m[0]+' · '+name,
    (before?'替换「'+before+'」。':'')+m[1]+'。消耗 1 份工料，同名附魔不叠加。',m[2],1,
    mark===key?'已有「'+m[0]+'」':'',{mark:key})
}

// 先在未领的同档候选中换，收齐该档才从全图鉴补位。两条路径均不增减每档件数。
// 排除候选中其它物品的互斥项，保证以后开箱也不会与新物冲突。
function recast(list,r,merchant,id){
  const old=relics[id],pool=r.relicPool||[],reserved=new Set([...pool,...r.relics]);
  const available=k=>k!==id&&relicAllowed(r,k)&&!r.relics.includes(k)&&relics[k]?.tier===old.tier&&
    !relics[k].excludes.some(other=>other!==id&&reserved.has(other));
  const within=pool.filter(available),outside=!within.length;
  const choices=outside?Object.keys(relics).filter(available):within;
  if(!choices.length||!pool.includes(id))return;
  let seed=0;
  for(const c of JSON.stringify([r.seed,merchant.id,id]))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  const to=choices[seed%choices.length],o=relics[to];
  const equipped=r.pack?.items?.[id]||r.lit?.item===id||r.lit?.parallel===id;
  list.push({id:'work-recast-'+id+'-'+to,kind:'recast',section:'recast',relicId:to,fromRelicId:id,
    name:old.name+' → '+o.name,price:14+old.tier*2,scrapCost:0,outside,
    desc:'消耗「'+old.name+'」，新物存入备用栏。'+(outside?'旧物移出本局候选。':'旧物可从宝箱再领。')+
      o.size+' 格 · '+o.family+'。'+o.desc+' '+o.values[0]+'。',
    disabled:equipped?'请先在背包收起「'+old.name+'」':!r.pack?.known?.includes(id)?'请先打开背包':''})
}
function offers(r,merchant){
  if(!r||r.hp<=0||r.done||r.training||r.battle||r.mechanism||!merchant)return [];
  const list=[],owned=r.gear?.owned||[],slots=Object.values(r.gear?.slots||{});
  for(const id of new Set([...slots,...owned]))
    if(owned.includes(id)&&gearAllowed(r,id))equipment(list,r,merchant,id);
  for(const id of new Set(r.relics||[]))
    if(eligible(r,relics,id))recast(list,r,merchant,id);
  return list
}
// 收银台校验位置、余额、签单并统一收付金币。工坊只执行当前有效报价的物品和工料部分。
function apply(r,merchant,request){
  const offer=offers(r,merchant).find(o=>o.id===request?.id);
  if(!offer||offer.disabled)return false;
  const {kind,gearId:id,scrapCost,fromRelicId:from,relicId:to}=offer;
  const trade=r.trade??={};
  if(kind==='sell'||kind==='salvage'){
    r.gear.owned.splice(r.gear.owned.indexOf(id),1);
    discard(r,id)
  }else if(kind==='recast'){
    r.relics[r.relics.indexOf(from)]=to;
    if(offer.outside){
      r.relicPool[r.relicPool.indexOf(from)]=to;
      if(r.relicOpening)r.relicOpening=r.relicOpening.map(k=>k===from?to:k)
    }
    // 标记为已见，避免背包下次整理时把新物自动放入内衬，改变已点亮的印记。
    r.pack.known=r.pack.known.map(k=>k===from?to:k);
    if(r.pack.adjust)r.pack.adjust=r.pack.adjust.filter(k=>k!==from)
  }else{
    const mods=trade.mods??={},entry=mods[id]??={};
    if(kind==='upgrade')entry.level=offer.next;
    else entry.mark=offer.mark
  }
  if(scrapCost)trade.scrap=(trade.scrap||0)-scrapCost;
  return true
}
function snapshot(r,slots){
  const s={weapon:0,armor:0,accessory:0,marks:[]};
  for(const id of new Set(Object.values(slots||{}))){
    if(!gearAllowed(r,id)||!r.gear?.owned?.includes(id))continue;
    const {level,mark}=mod(r,id);
    s[items[id].slot]+=level||0;
    if(marks[mark]&&!s.marks.includes(mark))s.marks.push(mark)
  }
  return s
}
function opening(r,b){
  if(!r.training&&r.trade?.mods)b.forge=snapshot(r,b.gear)
}
function preview(r,p){
  if(r.training)return;
  const b=r.battle,s=b?b.forge:r.trade?.mods&&snapshot(r,root.FogGear.forKit(r.gear?.slots,r.station?.kit));
  if(!s)return;
  const f=b?.foes[b.target],half=r.hp<=r.maxHp/2,kit=(b?b.station:r.station)?.kit;
  // 「潮汐」「分潮」「贯穿」替代过载时暂停只增强过载的改造。
  const overload=!kit?.attack||kit.attack==='overload';
  if(!f?.lightHit)p.light+=2*s.weapon;
  p.shield+=s.armor;
  if(overload)p.overload+=s.accessory;
  for(const mark of s.marks){
    switch(mark){
      case 'supply':p.seconds=Math.round((p.seconds+.4)*1000)/1000;break;
      case 'rover':if(b?.lastSkill===4)p.light+=3;break;
      case 'black':p.light=Math.max(0,p.light+(half?3:-1));break;
      case 'local0':if(!b?.raised)p.shield+=4;break;
      case 'local1':if(f?.armor>0){p.light+=2;if(overload)p.overload+=2}break;
      case 'local2':if(b?.guard>0&&b.shield>0)p.light+=2;break;
      case 'local3':if(half)p.heal+=6;break;
      case 'local4':if(f?.left<=2)p.light+=3;break;
      case 'local5':if(b?.foes.filter(e=>e.hp>0).length>=2)p.shield+=3;break;
      case 'local6':if(overload&&b?.lastSkill===0)p.overload+=4;break;
      case 'local7':if(overload&&b?.charge===5)p.overload+=5;break
    }
  }
}
root.FogForge={offers,apply,opening,preview,label,detail,discard,gearAllowed,relicAllowed};
})(window);

}
// 署名：Codex（OpenAI）｜2026-12-25｜五幕航线、分区卡池、回访机关、首领援助与鲸背回忆。区块次序与物理坐标相互独立。
(function(root){
'use strict';
const zones=[
 ['雾岸前哨','海灯小径','等第三盏灯亮起，回到第一格。',[0,1,3,2],50,89.4,'#9be8bf'],
 ['沉钟港','沉船绞盘','第 9 格退潮。回到码头，登船、寻铃，或敲响船钟。',[5,1,3,0],21.2,75.2,'#78e3f0'],
 ['悬帆高原','山崖主帆','第 9 格后架起索道，或把帆布带到闸口挡风。',[4,0,2,6],79.1,75.2,'#ffbb82'],
 ['赤轨炉城','运煤站台','为最后一车赤矿扳动道岔。铸成装备，或用它冷却炉门。',[7,2,5,4],20,51.5,'#ffab77'],
 ['晶脊矿庭','叠镜岩室','把水中的半幅图对上岩壁，照开密室或找出炉甲的弱点。',[6,3,1,7],80,50.4,'#83dcff'],
 ['长夜灯市','月下渡口','只剩一盏渡灯。引来换货的船，或让摆渡人替你守夜。',[3,5,0,1],21.5,26.1,'#ffcb79'],
 ['倒悬钟庭','逆行表盘','先看未来两站。提前药车，或调换钟匠的长针与短针。',[4,6,5,7],82,24.2,'#dac2ff'],
 ['鲸眠雾海','鲸背回廊','鲸背上浮起沿途见过的三件旧物。带一件去拉响归航钟。',[1,6,0,7],51,19.2,'#9de8ec']
].map(([name,land,tip,pool,x,y,color],id)=>({id,name,land,tip,pool,x,y,color}));
const paths=[[0],[1,2],[3,4],[5,6],[7]],numbers=['一','二','三','四','五'];
const step=i=>Math.max(0,Math.floor((i-1)/6));
const zone=(r,i=r.pos)=>zones[r.sea?.route?.[step(i)]??paths[step(i)]?.[0]??0];
const cleared=(r,n)=>!!r.tiles[n]?.cleared;
const ready=r=>r?.sea&&!r.battle&&!r.done&&!r.training&&!r.mechanism&&r.hp>0;
const gate=r=>{const i=(r?.tiles.length||0)-1;return ready(r)&&i>0&&i<30&&i%6===0&&cleared(r,i)?i/6:-1};
function sync(r){
 if(!r?.sea||r.training)return;
 const s=r.sea;
 s.visits??=0;
 if(s.last!==r.pos){if(s.last!=null)s.visits++;s.last=r.pos}
 for(let j=0;j<paths.length&&r.tiles.length>j*6+1;j++){
  if(!paths[j].includes(s.route[j]))s.route[j]=paths[j][0];
 }
 for(let i=1;i<r.tiles.length;i++)r.tiles[i].district=zone(r,i).id;
 if(r.battle?.main&&r.battle.step%6===0&&r.battle.step)s.closed[r.battle.step/6]=true;
}
function init(r){
 if(r.training||r.sea)return;
 r.sea={route:[0],boons:{},closed:{},wins:{},questions:{},visits:0,sailed:r.tiles.length>13};
 sync(r)
}
function choose(r,id){
 const a=gate(r);
 if(a<1||!paths[a].includes(id))return false;
 r.sea.route[a]=id;
 if(a===2)r.sea.sailed=true;
 if(r.diversion?.n===r.tiles.length)delete r.diversion;
 return true
}
function cards(r,list){
 const n=r.tiles.length;
 if(!r.sea||n<13||n>30)return list;
 const z=zone(r,n),ids=z.pool.slice();
 let h=2166136261;
 for(const c of r.seed+'|'+n+'|'+z.id)h=Math.imul(h^c.charCodeAt(0),16777619);
 for(let i=3;i>0;i--){h=(Math.imul(h,1664525)+1013904223)>>>0;const j=h%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]]}
 if(r.job==='ranger'&&r.diversion?.n===n&&n%6&&ids[3]===r.diversion.biome)ids[r.diversion.index]=ids[3];
 const jobs=['echo','tide','fracture','lantern','wind','cargo','prism','furnace'];
 list.forEach((o,j)=>{
  const k=ids[j];o.biome=k;o.perk=[0,1,2,1,0,2,1,0][k];
  o.task=n%6===0?'boss':j?jobs[k]:'guard';
  o.enemy=n%6===0?({18:'furnaceLord',24:'clockmaker',30:'whale'})[n]:['moss','crab','crab','moth','moss','moth','moth','crab'][k]
 });
 return list
}
// 入口沿十字主路选址，给商人、机关、潮沟与怪物巡逻点留出余量。
function place(r,t,i,side){
 if(!r.sea||r.training||!i||i%6===0||t.field.door)return;
 const f=t.field,cx=t.x*side,cz=t.y*side,candidates=[];
 const near=[f.gate,f.site,f.chest,f.merchant,t.cache,...(t.quest?.points||[]),...f.mobs].filter(Boolean);
 for(let d=6;d<=29;d+=2)for(const sign of [-1,1]){
   for(const k of [-1.88,1.88])candidates.push([d*sign,k],[k,d*sign]);
 }
 const points=candidates.map(([x,z])=>({x:cx+x,z:cz+z}));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 for(const pad of [3.9,2.7,1.9]){
  const location=points.find(p=>!(f.tide&&(p.z-cz)*Math.sign(f.tide.z)>Math.abs(f.tide.z)-f.tide.depth/2-1.9)&&
   !(t.quest?.type==='cargo'&&Math.abs(Math.abs(p.x-cx)-6)<2.65&&Math.abs(p.z-cz)<10)&&
   !near.some(b=>dist(p,b)<pad)&&!f.blocks.some(b=>dist(p,b)<b.r+1.38)&&(!r.hero||dist(p,r.hero)>1.6));
  if(location){f.door=location;return}
 }
}
const memories=[null,['贝壳铜钟','回放落锚的读条延长 3 秒'],['崖边红帆','回放落锚伤害降低 6'],['冷却车','回放封窑只得 8 甲'],['叠影镜片','回放封窑后轻击额外削 8 甲'],['渡灯','进入回放时恢复 12 生命'],['倒走的怀表','回放后的第一招延后 4 秒']];
function options(r,i=r.pos){
 if(!r.sea||!i||i%6===0||!r.tiles[i])return [];
 const s=r.sea,d=zone(r,i).id,a=step(i)+1;
 const out=[],add=(id,name,detail,value)=>out.push({id,name,detail,value});
 if(d===6&&i===(s.wins[4]==='advance'?23:22)){
   const m=r.tiles[i].field?.mobs.find(m=>!m.dead&&!m.main&&!m.wild);
   if(m)add('patrol','跟上巡逻队','离开房间，跟随这一站的巡逻怪。到达后可决定是否迎战。',m.id)
 }
 if(d===6&&i===(s.wins[4]==='advance'?22:23)&&!s.medicine)add('medicine','药车 · 补给','恢复 20 生命，满血时可留到回程。');
 if(s.closed[a])return out;
 if(d===7){
   if(i>=28&&i<30)for(const k of s.route.slice(1,4))add('memory'+k,...memories[k],k);
   return out
 }
 if(s.wins[a]||!cleared(r,(a-1)*6+3))return out;
 if(!d&&i===1)add('cache','拾起海灯下的补给','获得 1 张换货券。');
 if(d&&a===2&&![7,11].includes(i)||a===3&&i<15||a===4&&i<21)return out;
 if(d===1||d===3||d===5){
  const A=root.FogGear,gear=A.ensure(r),equipped=Object.values(gear.slots);
  const local=Object.values(A.items).filter(o=>o.biome===r.tiles[(a-1)*6+1].biome&&root.FogForge.gearAllowed(r,o.id)&&!gear.owned.includes(o.id));
  if(d===5){
   const spare=gear.owned.filter(k=>!equipped.includes(k)&&A.items[k]?.family!=='boss'&&root.FogForge.gearAllowed(r,k));
   for(const from of spare){
    const item=local.find(o=>o.slot===A.items[from].slot);
    if(item){add('exchange_'+from+'_'+item.id,'货船 · 换取'+item.name,'交出备用的「'+A.items[from].name+'」及其改造，换取同部位装备。',[from,item.id]);if(out.length>=3)break}
   }
  }else for(const item of local.slice(0,2))add('gear_'+item.id,(d===1?'货舱':'铸造间')+' · '+item.name,item.desc,item.id);
  if(!out.length)add('ticket',d===5?'货船 · 换货券':d===3?'铸造间 · 换货券':'货舱 · 换货券','无可领取的当地装备，改领 1 张换货券。')
 }
 if(d===1)add('bell','落钟 · 延缓双隼','第二只风隼第一招推迟 3 秒。');
 if(d===2){add('cable','架设索道 · 货台','把货篮拉到崖边，取得 18 金与 1 张换货券。');add('sail','挂起挡风帆','双生风隼第一记伤害降低 6。')}
 if(d===3)add('cool','扳向冷却站','熔炉守卫第一次封窑只能获得 8 甲。');
 if(d===4){
  const relic=r.relicPool?.find(k=>!r.relics.includes(k)&&root.FogForge.relicAllowed(r,k));
  add('crystal','照向岩壁 · 镜后室',relic?'领取遗物「'+root.RELICS[relic].name+'」。':'遗物已集齐，领取 1 张换货券。',relic);
  add('mirror','照向炉门','首次轻击命中有甲守卫时额外削掉 8 甲。')
 }
 if(d===5)add('lamp','灯船 · 守夜','逆时钟匠的第一记长针额外减伤 8。');
 if(d===6&&i===21){if(!r.tiles[22]&&!s.medicine)add('advance','给左表上弦','第 22 格先遇药车，第 23 格再遇支路巡逻。');add('clock','给右表上弦','保留第 23 格药车。钟匠先出短针再出长针。')}
 return out
}
function take(r,id){
 if(!ready(r))return false;
 const o=options(r).find(k=>k.id===id);if(!o)return false;
 const s=r.sea,a=step(r.pos)+1;
 if(id==='patrol'||zone(r).id===4&&!s.rubbing)return false;
 if(id==='medicine'){
  if(r.hp>=r.maxHp)return false;
  r.hp=Math.min(r.hp+20,r.maxHp);s.medicine=true;return true
 }
 if(a===5){s.boons[5]=o.value;return true}
 if(id.startsWith('gear_')&&!root.FogGear.take(r,o.value,{}))return false;
 if(id.startsWith('exchange_')){
   const [from,to]=o.value;
   if(!root.FogGear.take(r,to,{}))return false;
   r.gear.owned.splice(r.gear.owned.indexOf(from),1);root.FogForge.discard(r,from)
 }
 if(id==='cache'||id==='ticket')r.rerolls++;
 if(id==='cable'){r.gold+=18;r.rerolls++}
 if(id==='crystal'){if(o.value)r.relics.push(o.value);else r.rerolls++}
 if(['bell','sail','mirror','cool','lamp','clock'].includes(id))s.boons[a]=id;
 s.wins[a]=id;
 return true
}
root.FogSea={zones,paths,numbers,step,zone,ready,gate,sync,init,choose,cards,place,memories,options,take}
})(window);

// 署名：Codex（OpenAI）｜2026-12-25｜每格导师赠书与邻屋卷轴独立保存，沿用楼内机关和取证条件。
// 署名：Codex（OpenAI）｜2026-12-25｜依据八群系场所手册实装十六处室内、双端线索、岔路与回访。每格单独保存。
(function(root){
'use strict';
const areas=[
 {
  name:['听雨钟楼','树冠育苗车'],locale:['收音室','空心树根','玻璃暖房','积水底舱','倒雨林'],
  en:['bell tower','greenhouse'],ink:['#25575a','#72dab1','#ffe298'],task:'借一场雨',npc:'松籽',
  opening:'檐下三条水沟通往树心。钟绳旁有个黄铜分水头，另一端通向树上的玻璃暖房。',
  clue:['检查出水口','分水头拓印','树皮上的水痕把水管分成两支。一支通向上面的苗床，另一支通到树脚的水塘。'],
  break:'割断侧窗枯藤',shortcut:'侧窗绳梯',meet:'旋梯尽头是一辆悬空的育苗车。两边的苗叶挺得笔直，只有中排低着头。哪一排陶芯堵了？',
  options:['左排','中排','右排'],correct:1,move:'拔出朽木塞',unlock:'水沿陶芯爬回花盆。中排苗床升起，露出下到底舱的台阶。',
  second:'底舱积水退去，一截泛白的系带在铁梁下飘动。',proof:['捡起布围裙','钟楼围裙','布围裙内侧缝着一枚分水头的图样。松籽抱着一截软管跳进车内。'],
  talk:'“这管子只够接一边。树顶的幼苗在等雨，树脚也好久没长出荷叶了。”',
  ends:[['接向树冠','暖房玻璃蒙上细雾。','根须已经编成一架梯子，直通育苗车。','攀上根梯'],['接向树脚','一汪水重新灌满树脚的池塘。','荷叶依次翻开，沿着空心树根指向林道。','踏上荷叶']],
  rare:['水珠正从草尖往天上升。抬头看，树瘤的开口朝下。','伸手探进树瘤','雨滴琥珀','一滴倒着落的雨封在金黄树脂里。']
 },
 {
  name:['双闸晒盐场','鲸骨救护所'],locale:['绞盘房','海床检修道','浅水病房','潮洞','镜盐窝'],
  en:['salt pans','ray clinic'],ink:['#244b66','#83e5e1','#faddac'],task:'最后一副担架',npc:'阿沫',
  opening:'两间房一高一矮。透过地板的缝，桥板下有条白石检修道。海床上的船尾有一道奇怪的弯钩。',
  clue:['描下船尾','船尾钩纹','弯钩的末端恰好指向骨拱。医师把同一枚标记刻在潮洞口，给退潮时上岸的人指路。'],
  break:'敲掉检修窗盐壳',shortcut:'骨拱侧梯',meet:'绷带裹着最细的肋骨。水面木片漂向洞口，水下海草却被吸向里侧。回水口可能堵在哪儿？',
  options:['洞口木片','骨拱顶','海草尽头'],correct:2,move:'割开破渔网',unlock:'水面打了个旋，小鳐平稳地转了个弯。顺着水流就能看见潮洞岩画。',
  second:'墙上的小鳐和弯钩刻在一起，下面画了两种搬运担架的走法。',proof:['拓下岩画','放归岩画','弯钩连着长堤，水纹连着潮洞。阿沫把最后一副担架靠在墙边。'],
  talk:'“小家伙这次肯游了。送它走干燥的长堤，还是让它从熟悉的潮洞自己游出去？”',free:true,
  ends:[['拜托长堤盐工','盐工接过担架，一站站把小鳐送到海边。','旧担架已横跨浅坑，搭成检修道旁的小桥。','走担架桥'],['经潮洞放归','小鳐用额头顶开浮草，滑进大海。','浅水里多了一道银色游迹，绕到骨拱背面。','跟随游迹']],
  rare:['明明只有十二根肋骨，水里却映着十三根。多出的倒影落在薄盐上。','查看倒影末端','骨针匣','老医师的名字刻在匣底，匣里还有一小卷绷带。']
 },
 {
  name:['双口龙窑','面具戏窟'],locale:['烧坯间','晾坯室','山腹看台','操偶坑与后台','会笑的土坎'],
  en:['kiln','mask theatre'],ink:['#603839','#ffac72','#ffe3a1'],task:'缺席的主角',npc:'阿半',
  opening:'两座砖拱共用一根梁。窑背堆着空车，窑腹封着一排陶罐。绕到后面，可以看见两块用过的泥样。',
  clue:['翻看泥样','两枚泥模','一块刻着失传的演员名，另一块全是观众留下的小手印。两块都缺了右边的一角。'],
  break:'击落松动的戏台挂钩',shortcut:'戏台软梯',meet:'幕布上是完整的笑脸。左架有弯眉，中架只有耳朵，右架有牙齿。要让眉和嘴同时投到幕上，得拉哪两架？',
  options:['左与右','中与右','左与中'],correct:0,move:'拉下共用提绳',unlock:'眉和嘴合拢，完整的笑脸指向台阶下面那扇薄泥门。',
  second:'假门上凸起一只手印，泥层背后传来轻轻的敲击。',barrier:'敲掉假门薄泥',proof:['听陶偶说话','半张陶面','阿半从门后走出，捧着只够补半张脸的泥。看台一片安静。'],
  talk:'“大家都等我上台。你想看那个被忘掉的演员，还是想让每个人都演一次主角？”',free:true,
  ends:[['补上演员名字','阿半缓缓低头，向空荡的看台谢幕。','晾坯室每一张面具下面，都刻上了阿半的旧角色名。','去读角色名'],['补上观众手印','台下的小孩举起陶面，成了今晚的主角。','后台已向观众开放。摇动提绳，台下的剪影就会跟着你抬手。','操纵影偶']],
  rare:['土坎上的牙缝映在幕布上。笑脸缺了一颗牙，缝里露着半截红纸。','拾起缝中的红纸','首演戏票','票面写着“主角待定”，背后写着“凭票入梦”。']
 },
 {
  name:['四盏引灯廊','水下邮局'],locale:['守灯屋','引索梁架','半沉分拣室','窗后夹道','漂字苇荡'],
  en:['lantern hall','post office'],ink:['#34345f','#a5def4','#ffd487'],task:'第五扇窗',npc:'笺叔',
  opening:'四扇高窗临着水，水中却有五扇。踩着引索往梁上看，那儿倒扣着一块旧门牌。',
  clue:['翻转旧门牌','五号门牌','原来第五扇窗早就拆了。门牌背面写了两个新地址，守灯屋楼上和邮局分拣室。'],
  break:'撕开小门湿纸',shortcut:'芦苇折梯',meet:'三条退信管通往水窗后面。靠窗那条的纸屑往屋里飘，另外两条积着灰。哪条还能通气？',
  options:['门边','桌底','靠窗'],correct:2,move:'送入空信筒',unlock:'信筒顶开了水窗后的检修盖，露出一截干燥的走道。',
  second:'走道尽头有封退信。水草穿过锁眼，把小门勒得严严实实。',barrier:'割断缠门水草',proof:['拾取退信','五号窗来信','“谁先有了新屋，就替我点盏灯。”笺叔用手绢把信一点点擦干。'],
  talk:'“灯屋刚搬进一家人，分拣室也刚修好。你觉得谁更需要这封信？”',free:true,
  ends:[['送去守灯屋','楼上那扇空窗终于挂起一盏纸灯。','灯下一家人正在吃饭，桌边给送信人多留了一把椅子。','看看灯下的家人'],['交给分拣室','笺叔拆下床头灯，照亮了整面退信墙。','夹道里多了一排回信。它们都写给素未谋面的邻居。','翻读回信']],
  rare:['水面漂着残缺的地址，透过圆窗却拼成一枚邮戳。缺口对着芦苇间的木桩。','翻看木桩背面','防水邮票','邮票上的两只水鸟还带着一层薄薄的鱼鳞。']
 },
 {
  name:['双帆引风站','悬空裁缝铺'],locale:['磨坊','风向台','试衣间','配重夹层','无风麦圈'],
  en:['windmill','tailor’s shop'],ink:['#27556b','#9fded8','#ffe096'],task:'风的尺寸',npc:'麦线',
  opening:'风车叶片转得飞快，塔顶的布尾却垂着。磨坊内梯向上，一卷退役的风套挂在栏杆上。',
  clue:['摊开旧风套','磨损的风套','风套两端磨得一样薄，中间却完好。沿磨痕裁开可以做两片翼，整块展开足以跨过两屋。'],
  break:'割掉阁楼废绑带',shortcut:'检修网',meet:'吊篮向右歪，线轴全滚到了墙根。右边的布卷留着方形压痕，只有左边的空架是方的。布卷该回哪儿？',
  options:['左架','右架','门边圆筐'],correct:0,move:'移动配重布卷',unlock:'吊篮恢复平衡。立镜滑开，露出通往夹层的窄梯。',
  second:'一把破伞卡在晾衣台门外。风鼓起门缝中露出的那一截布。',barrier:'拆下破伞骨',proof:['量取长布','谷风布样','晾衣台上的布边和磨坊风套同样薄。麦线抱着一把比胳膊还长的剪刀。'],
  talk:'“想知道山谷里的风有多大吗？试着跟风飞一次，或把这条布一直铺到对岸。”',free:true,
  ends:[['裁成一双短翼','两片新翼已经挂在试衣间外，等第一阵风吹来。','短翼迎风张开，顺风落到磨坊脚下的小麦田。','乘短翼滑翔'],['保留长布','整条白布连起了磨坊和吊篮。','桥下晾着每一家人的彩衣。踩上布桥，两个屋檐可以直接往返。','踏上布桥']],
  rare:['整片麦子都向风倒，只有一圈直立。圈上的缺口正对着一只被线缠住的旧纸鸢。','翻看旧纸鸢','手绘风图','没有一条笔直的线，所有路径都绕过了那圈麦子。']
 },
 {
  name:['双轨吊装场','搁浅客轮'],locale:['磅房','岸吊司机室','斜坡饭厅','外甲板','旱地泊位'],
  en:['cargo crane','ocean liner'],ink:['#254665','#8de1e5','#f4ac69'],task:'最后一桌',npc:'老满',
  opening:'三块卸货牌被风吹得叮当响。磅房墙上贴着一张从没撕下的交班表。',
  clue:['查看交班板','夜班名册','夜班组每个人的名字后都画着一只空饭盒。最后一栏写着“等客轮靠岸再开饭”。'],
  break:'撬开磅房旧木板',shortcut:'轨下检修沟',meet:'杯子滚向左舷，一只碗却粘在桌上。揭开碗底蜡封，回程票上写着“三桌靠窗”。从哪儿能看清裂缝？',
  options:['一桌过道','三桌靠窗','三桌过道'],correct:1,move:'转动舷窗摇柄',unlock:'三桌的舷窗敞开了。救生艇底有块开裂的薄板，舷梯通向外甲板。',
  second:'风把艇底的木片掀了起来，缝里飘出胡椒和海盐的气味。',barrier:'敲开救生艇薄板',proof:['读手写菜单','未上船的客人','菜单背面是一长串没能回船的旅客。老满把最后一锅鱼汤端上了桌。'],
  talk:'“夜班还没吃上饭，客人们也一路饿着。汤只有这一锅，眼看就要凉了。”',free:true,
  ends:[['送往岸吊','夜班工人把饭盒排成长队，一个接一个地传过去。','检修沟的工作灯排成一串，尽头有架直上司机室的梯子。','登上司机梯'],['在原桌开餐','老满拉响船笛。岸边的人闻着热汤的香气上了船。','窗边坐满了旅客。有人拉开最后一张空椅，请你听一段航海往事。','听航海往事']],
  rare:['从三桌往外看，两根缆桩上的吃水线连在一起，第三根桩本来该在草坡上。','查看草坡上的铜光','旧船名牌','“晚潮号”。铜绿里还留着铸造时的一枚指印。']
 },
 {
  name:['三棱采光井','地心星馆'],locale:['校准室','井底镜廊','环形看台','星盘夹层','双影晶滩'],
  en:['light well','planetarium'],ink:['#332957','#bda7ff','#7df1ed'],task:'晚了一夜的日出',npc:'弦婆',
  opening:'三束光穿过石拱，背墙上的纹样却是反的。备用反光板压在校准室边缘，井底可以看清两面。',
  clue:['查看反光板','备用反光板','反光板的一面照得见洞顶，另一面映着星馆的铜穹。把手上刻有观测员的名字。'],
  break:'敲掉侧壁雾晶',shortcut:'地面光径',meet:'穹顶的北星刻有八角，地上同一颗星却落在脚后。椅背上也有个八角孔，怎样让真星对准它？',
  options:['转四分之一圈','转半圈','转整圈'],correct:1,move:'转动观测椅',unlock:'八角星穿过椅背。三颗假星连成一线，指向夹层中第三块松板。',
  second:'第三块松板下传来沙沙的电流声。铜穹上的假星微微颤动。',barrier:'撬起第三块松板',proof:['播放早年录音','观测录音','“明天请叫醒我看日出。”弦婆捧着一盏烧坏的晨星灯，听完又倒回去一遍。'],
  talk:'“晨星灯不亮了。反光板剩下这点光，还能送人回家，也能让这里天亮一次。”',
  ends:[['朝上照井沿','光从井底一跳一跳地升起，连成一串脚印。','最后一个矿工已沿脚印出洞，留下一条直上井沿的绳索。','攀井壁绳索'],['朝下照星馆','天还没亮，观众席已被金红的晨光铺满。','弦婆把观测椅改成升降台，看台和星盘夹层之间多了直达座。','乘坐升降台']],
  rare:['只有一簇晶石拖着两道影子。站到交点抬头看，穹顶裂隙间有东西正在落下。','接住发亮的薄片','星座云母','透过薄片能看见穹顶上已经磨掉的旧星座。']
 },
 {
  name:['余压泵房','灰雪浴场'],locale:['值班室','维修坑','三池浴室','蓄水洞','热雪坡'],
  en:['pump house','bathhouse'],ink:['#59373c','#ffb26b','#fff1bd'],task:'还有一个人没下班',npc:'七姨',
  opening:'压力表下方有本油乎乎的交班册。值班室的小升降台通到维修坑，里面传来一阵不合拍的呼噜。',
  clue:['查看交班册','未划去的工号','只有十七号没划掉。十七号炉工在旧管子后睡着了，得赶紧叫他起来。'],
  break:'掰开焦脆护栏',shortcut:'旧梯',meet:'三块池砖分别刻着雪、掌心和火。雪花上凝了霜，火焰上冒着汽，只有掌心的水珠原封不动。哪条是温水管？',
  options:['雪花','掌心','火焰'],correct:1,move:'打开温水管检修盖',unlock:'温水管从搓背凳下穿过，后面竟藏着通往蓄水洞的矮道。',
  second:'滤筐被水垢糊住。一件木头做的东西在筐后打转。',barrier:'敲掉筐底水垢',proof:['捞起木鞋','十七号木鞋','木鞋上烙着十七号。七姨认出了那位离开前总要洗一次澡的炉工。'],
  talk:'“醒醒，末班车快开啦！”只剩一管余汽，送往车棚可以发车，送往浴场可以让疲倦的炉工再洗一回澡。',
  ends:[['送往车棚','车厢喷着白汽停在澡堂门口，炉工拎着木鞋跳上车。','空车已经回到站台，靠近就能往返浴场与泵房。','乘末班车'],['送往浴场','热水漫过木凳。炉工把木鞋并排放好，舒舒服服泡进池里。','炉工已经走回家。更衣镜上的热汽勾出一扇通往维修坑的暗门。','推开雾门']],
  rare:['灰白的雪坡上，有一圈始终没被盖住的脚印。末端的暖管正冒着蒸汽。','拾起暖管间的薄片','搪瓷澡票','密密麻麻的工号中，十七号旁画着一只木鞋。']
 }
];
const floor=st=>st.at>=2?1:0;
const returned=(r,s)=>!!s.end&&(r.sea.visits||0)>s.departure;
function enter(r){
 if(!r?.sea||r.training||r.battle||r.done||r.hp<=0||!r.pos||r.pos%6===0)return null;
 const t=r.tiles[r.pos];if(!t||!areas[t.biome])return null;
 if(!t.interior){
  let n=2166136261;
  for(const ch of String(r.seed)+'-room-'+r.pos+'-'+t.biome)n=Math.imul(n^ch.charCodeAt(0),16777619);
  t.interior={at:0,rare:(n>>>8)%4===0,found:1}
 }
 const s=t.interior;
 if(!Number.isInteger(s.at)||s.at<0||s.at>4||s.at===4&&!s.rare||s.at>=3&&!s.gate)s.at=0;
 if(returned(r,s))s.back=true;
 return s
}
function study(r,kind){
 if(!r?.learning||r.mechanism||!root.FogLearn?.offer)return null;
 const s=enter(r);if(!s)return null;
 const t=r.tiles[r.pos],a=areas[t.biome],mentor=kind==='mentor';
 if(mentor){
  if(s.at!==0||s.mentor)return null
 }else if(kind!=='scroll'||s.at!==3||!s.gate||!s.b||s.scroll||!Number.isInteger(t.district)||t.district<0||t.district>=8)return null;
 const key=(mentor?'mentor_':'room_')+r.pos;
 const source=mentor?'导师 · '+a.npc:a.name[1]+' · 卷轴';
 const [id]=root.FogLearn.offer(r,key,source,mentor?t.biome:8+t.district,1,mentor);
 if(!id)return null;
 s[kind]=id;
 return id
}
function badge(t){
 const a=areas[t?.biome],s=t?.interior;if(!a)return '';
 return !s?a.name[0]+' · '+a.name[1]:a.task+' · '+(s.end?(s.back?'重访':'已结局'):'线索 '+(+!!s.a + +!!s.b)+'/2')+(s.token?' · '+a.rare[2]:s.rare?' · '+a.locale[4]:'')
}
// 四个可达房间与一处稀有景观。所有通道只改变楼内位置，楼外任务由原有机关自行结算。
function links(s){
 const p=s.at,to=[ [1,2], [0], [0], [2], [3] ][p].slice();
 if(s.cut&&p===1)to.push(2);
 if(s.cut&&p===2)to.push(1);
 if(s.gate&&p===2)to.push(3);
 if(s.rare&&p===3)to.push(4);
 return to
}
function actions(a,s){
 const items=links(s).map(n=>({id:'go'+n,title:(n===4?'寻访 ':'前往 ')+a.locale[n],kind:'walk',target:n}));
 const push=(id,title,quiz=false,kind='item')=>items.push({id,title,quiz,kind});
 if(s.at===0)push('hint','查看地表线索');
 if(s.at===1){
  if(!s.a)push('inspect',a.clue[0]);
  if(!s.cut)push('cut',a.break,true)
 }
 if(s.at===2&&!s.gate){
  for(let i=0;i<3;i++)push('pick'+i,a.options[i],false,'plan');
  if(s.plan===a.correct)push('gate',a.move,true)
 }
 if(s.at===3&&!s.b){
  if(a.barrier&&!s.broken)push('break',a.barrier,true);
  else push('inspect2',a.proof[0])
 }
 if(s.at===4&&!s.token)push('token',a.rare[1]);
 if(s.a&&s.b&&!s.end){
  if(!s.ask)push('talk','找'+a.npc+'交谈',false,'talk');
  else if(!s.propose){
   push('side1',a.ends[0][0],false,'decision');push('side2',a.ends[1][0],false,'decision')
  }else{
   push('decide','确定 · '+a.ends[s.propose-1][0],!a.free,'decision');push('change','重新考虑',false,'change')
  }
 }
 if(s.back&&s.end)push('memory',a.ends[s.end-1][3],false,'memory');
 return items
}
function perform(r,id,validated=false){
 const s=enter(r);if(!s)return false;
 const t=r.tiles[r.pos],a=areas[t.biome],action=actions(a,s).find(x=>x.id===id);
 if(!action||action.quiz&&!validated)return false;
 s.report='';
 if(action.kind==='walk'){
  s.at=action.target;s.ask=false;delete s.propose;
 }else if(action.kind==='plan'){
  s.plan=Number(id.slice(-1));s.report=s.plan===a.correct?'位置吻合，确认操作后才会启动机关。':'位置没对上。再观察一次周围的痕迹，试排不消耗生命。'
 }else switch(id){
  case 'hint':s.report='hint';break;
  case 'inspect':s.a=true;s.report=a.clue[2];break;
  case 'cut':s.cut=true;s.report='已打开'+a.shortcut+'，从这里就能往返'+a.locale[2]+'。';break;
  case 'gate':s.gate=true;s.report=a.unlock;break;
  case 'break':s.broken=true;s.report='障碍物松开了。现在可以查看后面的东西。';break;
  case 'inspect2':s.b=true;s.report=a.proof[2];break;
  case 'token':s.token=true;s.report=a.rare[3];break;
  case 'talk':s.ask=true;break;
  case 'side1':case 'side2':s.propose=Number(id.slice(-1));break;
  case 'change':delete s.propose;break;
  case 'decide':s.end=s.propose;delete s.propose;s.ask=false;s.departure=r.sea.visits||0;break;
  case 'memory':{
   s.memory=(s.memory||0)+1;
   const back=floor(s)===0,n=t.biome;
   const dest=[[2,1],[1,3],[1,3],[0,3],[0,back?2:0],[1,2],[0,s.at===3?2:3],[back?2:0,back?1:2]];
   s.at=dest[n][s.end-1];s.report=a.ends[s.end-1][2];
   if(s.end===2){
    if(n===2)s.report=s.memory%2?'你抬起影偶左手，台下的影子也齐刷刷抬起左手。':'你让影偶鞠躬，满场的影子也一起弯下腰。';
    if(n===3)s.report=['“谢谢你的灯。下次寄信，把门牌写成芦苇荡第三声蛙鸣。”','“我们还在船上。请把信交给那盏最靠近水面的灯。”','“以前的门牌已经拆了，我把它钉在新家的饭桌上。”'][(s.memory-1)%3];
    if(n===5)s.report=['“晚潮号那回在雾里迷了三天，船长靠岸边一锅汤的气味找回了家。”','“风暴过后，厨师把船笛拉得很长。附近四条船误以为开饭，都靠了过来。”'][(s.memory-1)%2]
   }
   break
  }
  default:return false
 }
 s.found|=1<<s.at;
 return true
}
root.FogRooms={areas,enter,badge,actions,perform,links,returned,study};
})(window);

// 署名：Codex（OpenAI）｜2026-12-25｜将《雾中事件簿》的八件偶遇与八条人物支线编入正式航程。事件抽签、海港与世界机关各自保存。
(function(root){
'use strict';
const regions=['雾岸前哨','沉钟港','悬帆高原','赤轨炉城','晶脊矿庭','长夜灯市','倒悬钟庭','鲸眠雾海'];
const echoes=['檐下木板','水拍船舷','帆布迎风','煤车过轨','晶片相碰','灯市叫卖','表针滴答','鲸背换气','自己的脚步'];
// 选项依次包含行动、即时回应、回访后的现场。没有人的时候，也会有当地人自己的结局。
const encounters=[
 ['请勿踩鞋','三双靴子站在路中央。木牌写着 “Wet paint.”（油漆未干）。绕到背后，六株蘑菇正顶着鞋底。木牌背面还空着。',
  [['写「六脚巷」','漆刚好够写三个字。','蘑菇长到了膝盖高。小木牌上写着「六脚巷」。'],['写「请勿踩鞋」','你认真数过，六只鞋都没有脚。','蘑菇把靴子托了起来。有人在「请勿踩鞋」下面画了两只赤脚。']],
  '靴子被蘑菇顶到了膝盖高。木牌上只画了一双脚。'],
 ['排队的木桶','渡口队尾跟着一只木桶。掀开布角，寄居蟹一家正举着一张盖满小脚印的团体票。',
  [['给它们让个位置','小蟹们一起抬起桶，向前挪了半步。','小壳沿着渡口排开，恰好拼成一个「谢」字。'],['站到桶后一起排','排到渡口时，船夫请大家靠拢些，拍一张照。','寄居蟹寄回一张合照。排在队尾的你只有两只脚入镜。']],
  '空桶还留在岸边，里面只剩几只旧壳。它们已经换了新家。'],
 ['一只沉甸甸的袜子','崖边六只袜子有五只往天上飘。最沉的一只里压着洗衣单和 8 金，背面写着「代收跑腿费」。',
  [['领取跑腿费 · 8 金','钱落进口袋，最后一只袜子也扑了起来。','六只袜子在空中给每个过路人挥手。'],['放回原处','钱压住了洗衣单，袜子垂下来，指向断崖。','失主正挨个往袜子里放石头，还特意留了那张洗衣单。']],
  '失主带了一篮子石头来。他说今天得给袜子们压压惊。'],
 ['碗形站牌','锅盖探出蒸汽，敲出发车的节奏。等你走近，蒸汽里有人喊「开饭！」地上画了一只空碗。',
  [['坐下听一支曲子','锅沿敲了两下，勺子和小碗接住了下一拍。','你的座位前，多了一只印着队员头像的搪瓷碗。']],
  '洗碗小车占了空位，正沿着一排白色碗印往回开。'],
 ['石头慢半拍','石壁下方有一扇很小的门。门缝里，小石偶正在临摹你的动作，每次总慢半拍。',
  [['朝它挥手','你刚把手放下，石偶就举起了自己的小手。','门框旁刻了一个挥手的小人，指尖碰着门楣。'],['弯腰鞠躬','石偶弯腰的时候，头顶的小石头滚到了门外。','门口刻着你鞠躬的小像。它也深深鞠了一躬。']],
  '小石偶刻下了自己第一次从门缝里探头的样子。'],
 ['昨天的月亮','摊主把一轮月光舀成两碗。招牌上写着「今天只卖昨天的月亮」。他推过来一只小凳，照脸不收钱。',
  [['照弯月','碗底的月牙绕过你的鼻尖。','棚布绣着细细的弯月，月牙弯处留着你的侧影。'],['照满月','你一笑，月亮也在碗里晃了两下。','一轮满月挂上了棚布。月亮边沿多了一个熟悉的侧影。']],
  '掌柜已经睡着了，月亮在盆里陪他打盹。'],
 ['明天捡到的帽子','“Found tomorrow.”（明天找到了。）这张遗失启事后面粘着一顶昨天掉的帽子。门口的石像正淋着雨。',
  [['替石像戴上','帽檐接住第一滴倒着流的雨。','新告示上印着石像戴帽子的画像，标题是「失主已找到」。'],['留在原处','帽子下面有几声轻轻的啄击。','几只才出壳的小鸟正把帽沿当成跳板。']],
  '帽檐下面露出一排小黄嘴。雏鸟们替失主照看着它。'],
 ['五只空杯','一截浮木托着五只空杯，前四只在回响来路，第五只里是脚步声。挑一只把声音留在海图上。',[],
  '杯子浮走了，旧岸上留下五圈白色的盐渍。']
];
// 每条故事有两幅沿途线索、一次抉择和一次异地回响。场景中的先后按生成序号计算。
const chains=[
 ['路牌背面有路','木匠阿畔','阿畔把木箭头全钉向林子深处。他说在给夜班人指路，路牌背面却刻着一排小手印。','从低低的石凳看过去，手印竟是一排小脚。孩子们穿矮篱，扛桨人绕石堤。','最后一罐夜光漆，给哪条路？',
  [['照脚下','矮篱下刷出一串夜光脚印。','背小书包的孩子们钻过树拱，带你抄了一段近道。','旧牌背面多了一张孩子画的近道图。'],['照高处','阿畔爬上石堤，把回程的箭头刷得雪亮。','一队扛桨人沿高处的箭头回家。','旧牌上挂了一排夜班人捡来的反光贝壳。']],
  '阿畔在牌子两面各点了一个光点。下班的人和放学的孩子结伴走大路。'],
 ['九号泊位的住址','小满与送水人','小满托人捎一封信，写着「九号泊位，蓝门」。水上却有三扇蓝门，分别挂着烟囱、风铃和藤。','信封上压出三片藤叶。水里的倒影告诉你，挂藤的门下面还有船底。这条街会跟着潮水搬家。','退潮了。门牌吊在空中，去哪里等收信的人？',
  [['在原址等','送水人搬来一张折桌，摆出临时邮局。','整条街都来取信。手绘地址图的背面写着「新家到了，我也到了」。','旧门牌下已经开了一间干地邮局。'],['跟着门走','船屋挨个儿靠近，信封从一扇蓝门传到下一扇。','一艘纸船漂回来，展开是小满写给搬家前自己的信。「新家到了，我也到了。」','一串活动门牌钉上船帮，随着潮水一起搬家。']],
  '小满把信夹在藤上。藤叶在旧门牌上投下一张笑脸。'],
 ['逆风放映','巡演人芒叔','天上跑过一头牛。芒叔拉住你，白布上的影子少了一半，赶牛的人不见了。','站到草结石圈里，山羊和纸牛的影子叠在一起。赶牛的纸偶原来挂在背风岩后。','观众坐在哪边？两张草图，一幅在羊群里，一幅高过山尖。',
  [['摆在低谷','幕布低低铺开，羊走到哪，戏就演到哪。','一只真羊把纸牛赶回了家。观众都笑了，只有羊没笑。','羊蹄在开场的空地上踩出了一个圆圈。'],['抬上山脊','风把赶牛人吹得比整座山还高。','巨人刚转过身，就被一只小鸟追出了画面。','岩壁旁画了一道长长的巨人身高线。']],
  '牛独自演完了全场。入口处写着「主演一位，谢幕四蹄」。'],
 ['空座也要打饭','炊事员杏姨','杏姨每餐都在长凳尽头放一只小碗。桌下有一串黑脚印，走到墙角就消失了。','通风砖后，小瓷兽把热汤捂在肚子里，给不能离岗的工人送饭。凳下藏着它画的送餐图。','新一锅汤要出发了。让小瓷兽走哪边？',
  [['地面的空轨','杏姨把餐盘装上手推车，小瓷兽在前面领路。','工人们把空碗推回来，顺手打开饭堂侧门，留出一条穿屋便道。','长凳添了轮子，变成了会送饭的长桌。'],['墙里的旧烟道','杏姨给每碗汤缝了一只不会烫爪的布套。','检修窗次第亮起，墙后是地下班组下工的剪影。','长凳旁挂满了绣着小爪印的布套。']],
  '小瓷兽仍按旧路送汤。空座上多了一块专用坐垫。'],
 ['合影里多了一个人','照相师葵','十一位矿工站在一起，底片上却有十二顶头盔。暗处那个人胸前还闪着星光。','站到晶片旁，镜头后的葵出现在画面里。她的星形纽扣被采光缝照得通亮。','相纸只够冲洗一张。葵想听听你的意见。',
  [['保留倒影','葵没有换下工作围裙。镜头照见了她的微笑。','照片晒干了，葵第一次和所有同伴站在了一起。','旧相框里的人穿着围裙，星形纽扣仍在发亮。'],['留下空位','你接过相机，葵摘下围裙走进队伍。','晶壁里多出你举着相机的身影。葵把照片冲了两份。','旧相框里的人正举着相机，像在给你拍照。']],
  '相框里仍有十二顶头盔。旁边多了一张小凳，坐下正好能看见葵。'],
 ['招牌下班了','面摊柳嫂','面摊的招牌只剩一个「面」字。水洼里一尾墨鱼逆流游走，尾巴上恰有四点墨。','沿岸的招牌都开始缺字了。孩子们追着水里的字念菜单，柳嫂端着热面赶了过来。','客人要点菜，字想游泳。天黑前怎么开张？',
  [['把菜单写在碗底','柳嫂把下一碗的名字写在上一碗的碗底。','翻过三只空碗，鱼头、鱼身和鱼尾正好拼成一张画。手写菜单已留在海图上。','原来的摊位多了一整面彩碗墙。'],['把摊挪到桥上','柳嫂把桌椅摆在桥面，游过来的字都成了招牌。','走过桥洞，「鱼汤面」转眼变成了「面汤鱼」。手写菜单已留在海图上。','原来的摊位留下一块木板。「搬去桥上。」']],
  '「鱼」字自己回来了。柳嫂在招牌底下补上一行「每晚休息半个潮汐」。'],
 ['昨天借走的伞','修表匠梭梭','梭梭说「谢谢你昨天借我那把伞」。你还没见过他。空伞架上却投下两把伞的影子。','这里的梭梭还不认识你。他摊开两张草图，上面的指印和道谢卡一模一样。','候车亭的伞架上有两把公伞，借他哪一把？',
  [['长柄伞','长柄恰好能挂在向上落的雨里。','梭梭倒挂在屋檐下给雏鸟遮雨。归还的伞里落下一片羽毛。','道谢卡上早就印着一片羽毛，墙上只剩长柄伞的影子。'],['方伞','打开的方伞正好盖住小摊。','梭梭在钟面上晾晒怀表。归还的伞里留下一个还在走的表盘水印。','那只表盘在最初的道谢卡上也走了起来。']],
  '梭梭自己借走了两把。道谢卡下面还有一行小字「候车亭的管理员先生」。'],
 ['归航曲少了一个音','领唱人泊音','泊音把一只贝壳贴上鲸背。壳里响起一段熟悉的声音。','又有一段旋律加入。贝壳边缘亮起两道纹路，开头却总是空着一拍。','第三段旋律终于赶上了。最开始的空拍，该交给谁？',
  [['把脚步借给她','你踏出在哨站登船时的第一步。','小蟹们跟着节拍，整整齐齐地踏过海岸。','贝壳边留下两行脚印。俯身就能重听那天的合奏。'],['给海留一拍','泊音抬起手，等海面先开口。','一串气泡从鲸背升起，把三段旋律托到空中。','贝壳旁围了一圈气泡。俯身就能重听那天的合奏。']],
  '泊音轻轻敲了一下壳，自己唱完了整首歌。']
];
function draw(run,k,zone,tag){
 let n=2166136261;
 for(const ch of [run.seed,k,regions[zone],tag].join('/'))n=Math.imul(n^ch.charCodeAt(0),16777619);
 n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);
 return (n^n>>>16)>>>0
}
function sync(run){
 if(!run?.sea||run.training||!Array.isArray(run.tiles)||!Array.isArray(run.sea.route))return;
 const sea=run.sea,log=sea.tales??=[];
 for(let k=0;k<5&&run.tiles[6*k+1];k++){
  const zone=sea.route[k];
  if(!Number.isInteger(zone)||!regions[zone])continue;
  if(!log[k]){
   const chain=k>=2&&log[k-2]&&log[k-1]&&log[k-1].chain===log[k-2].chain?!log[k-1].chain:!!(draw(run,k,zone,'paper')&1);
   const at=chain?(zone===3?2:1):1+draw(run,k,zone,'where')%3;
   log[k]={zone,chain,at,read:0,pick:null,over:false}
  }
  if(run.tiles[k*6+4]?.cleared)log[k].over=true;
  if(k===1&&zone===1)sea.port??={loc:'dock',rare:draw(run,k,zone,'moon')%4===0,seq:[],attempt:0}
 }
}
function view(run,index){
 if(!run?.sea||run.training||!Number.isInteger(index)||index<1||!run.tiles?.[index])return null;
 const k=Math.floor((index-1)/6),i=index-6*k,s=run.sea.tales?.[k];
 if(!s||i>4||i<s.at||(!s.chain&&i!==s.at))return null;
 const zone=s.zone,t=s.chain?chains[zone]:encounters[zone],picked=s.pick!==null;
 const notes=zone===7?run.sea.route.slice(s.chain?1:0,4):[];
 if(zone===7&&!s.chain)notes.push(8);
 const choices=s.chain?t[5]:zone!==7?t[2]:notes.map((n,j)=>['第'+(j+1)+'杯 · '+echoes[n],'你把「'+echoes[n]+'」收进海图。','岸上第 '+(j+1)+' 圈白盐还在回响。「'+echoes[n]+'」。']);
 const waitTide=s.chain&&zone===1&&!run.tiles[6*k+3]?.cleared;
 const allowed=!s.over&&!picked&&!waitTide&&(!s.chain||i>=3);
 const after=picked?choices[s.pick]:null;
 const text=s.chain?(i===s.at?t[2]:i===2?t[3]:waitTide?'海水还没退。第 9 格主任务完成后再来看看门牌。':t[4]):t[1];
 const result=s.over&&!after?t.at(-1):!after?'':!s.chain?after[s.over?2:1]:i===4?after[2]:i===s.at?after[3]:after[1];
 const chapter=(s.chain?'C':'S')+'0'+(zone+1);
 const through=s.over||run.tiles[6*k+4]?4:run.tiles[6*k+3]?3:run.tiles[6*k+2]?2:1;
 return {s,k,i,zone,chapter,through,title:t[0],person:s.chain?t[1]:'沿途偶遇',region:regions[zone],notes,choices,allowed,waitTide,text,result,after,plot:t}
}
function decide(run,index,pick){
 const v=view(run,index);
 if(!v?.allowed||!Number.isInteger(pick)||!v.choices[pick])return false;
 v.s.pick=pick;
 if(!v.s.chain&&v.zone===2&&pick===0)run.gold+=8;
 return true
}
root.FogTales={regions,echoes,encounters,chains,sync,view,decide};
})(window);

// 署名：Codex（OpenAI）｜2026-12-25｜第三至五幕守闸者、回放顺序、五幕世界选择的战斗效果。
// 署名：Codex（OpenAI）｜2026-12-27｜按 E/G 契约统一远海成长，调整三闸生命、热浪双响与炉锤、钟匠加压和鲸的常规重击。
// 署名：Codex（OpenAI）｜2026-12-27｜兼容旧引擎新开战快照，已接入统一成长的版本直接跳过，不重算旧档。
(function(root){
'use strict';
// count 仍是实际驱雾数，extra 供下一格预览。先算等效步数，再由引擎处理难度、组队和污染。
function growth(r,extra=0,base={}){
 const count=r.training?0:Math.max(0,r.tiles.length-1+extra);
 const g=count<=12?count:Math.min(21,12+(count-12)/2);
 return {count,hp:1+(base.hpGrowth??.035)*g,damage:1+(base.damageGrowth??.018)*g}
}
// 三闸已含幕次成长，血量、攻击只乘一次难度倍率。
const roster={
 furnaceLord:{name:'熔炉守卫',hp:160,caption:'第三道闸 · 封窑',tip:'封窑后热浪连打两次，间隔 1.5 秒。首响前破甲能削弱两击，接着留盾挡炉锤。'},
 clockmaker:{name:'逆时钟匠',hp:200,caption:'第四道闸 · 逆时',tip:'短针 8 秒，长针 14 秒。首对长短针走完后，长针加重。按预告的两招留盾。'},
 whale:{name:'吞雾鲸',hp:250,caption:'归航钟 · 雾海尽头',tip:'换气 10 秒，深潜 13 秒打得更重。半血后先结清当前招，再回放落锚和封窑，不回满生命。'}
};
const gates={6:'boss',12:'hawks',18:'furnaceLord',24:'clockmaker',30:'whale'};
const is=kind=>Object.hasOwn(roster,kind);
const main=kind=>kind==='boss'||kind==='hawks'||is(kind);
// C 组统一入口为 engine.js 的 growth(r,extra) 首行 if(deep?.growth)return deep.growth(r,extra,base);
// 旧版在创建快照后才调用 start。仅在这个时点校正旧版的线性结果，开战加成尚未触发。
function alignOpening(r,b){
 if(!b.growth||!r.tiles||(!r.training&&r.tiles.length<=13))return;
 const rules=root.gameData?.rules,scale=growth(r,0,rules?.base);
 if(b.growth.hp===scale.hp&&b.growth.damage===scale.damage)return;
 b.growth=scale;
 if(main(b.enemy))return;
 const level=rules?.levels?.[r.level-1];
 if(!level)return;
 const group=[0,1,.82,.70][b.foes.length];
 for(const foe of b.foes){
   const hp=root.FogBeasts?.[foe.kind]?.hp??32;
   const single=Math.round(hp*scale.hp*level.hp);
   foe.hp=foe.max=Math.max(1,Math.round(single*group*(b.elite?1.2:1)))
 }
}
function start(r,b){
 alignOpening(r,b);
 if(!main(b.enemy)||b.enemy==='boss')return;
 const k=b.enemy==='hawks'?2:b.enemy==='furnaceLord'?3:b.enemy==='clockmaker'?4:5;
 const boon=(!r.training&&r.sea?.boons?.[k])||null;
 if(b.enemy==='hawks'&&!boon)return;
 const s=b.deep={boon};
 if(b.enemy==='clockmaker')s.queue=boon==='clock'?['短针','长针']:['长针','短针'];
 if(b.enemy==='whale')s.replay=0
}
const needle=(n,turn)=>n==='长针'?['长针',14,turn<=2?24:40]:['短针',8,22];
function choose(b,e,rnd){
 const s=b.deep;
 if(b.enemy==='clockmaker'){
   const current=s.queue.shift();
   // 抽好一对才排进队列。截频和读档都不会重排已经公开的两招。
   if(s.queue.length<2)s.queue.push(...(rnd<.5?['短针','长针']:['长针','短针']));
   return needle(current,e.turn)
 }
 if(b.enemy==='furnaceLord'){
   if(e.intent?.name==='封窑')return ['热浪',10,e.armor?18:14];
   if(e.intent?.name==='热浪')return ['炉锤',8,32];
   return ['封窑',8,0,'armor']
 }
 if(s.replay===1){s.replay=2;return ['回放·落锚',12+(s.boon===1?3:0),18]}
 if(s.replay===2){s.replay=3;return ['回放·封窑',8,0,'armor']}
 const extra=s.replay===3&&s.boon===6?4:0;
 if(s.replay===3)s.replay=4;
 return rnd<.5?['换气',10+extra,32]:['深潜',13+extra,44]
}
function decorate(b,e,m,i,mult){
 const s=b.deep;if(!s)return;
 if(b.enemy==='hawks'){
   if(s.boon==='bell'&&i===1&&e.turn===1){e.left+=3;m.duration=e.left;m.bell=true}
 }else if(b.enemy==='clockmaker'){
   m.next=s.queue.slice(0,2);
   if(s.boon==='lamp'&&m.name==='长针'&&!s.lampSpent)m.lamp=true
 }else if(m.effect==='armor'){
   const cold=b.enemy==='furnaceLord'?s.boon==='cool'&&!s.chilled:s.boon===3;
   m.armorAward=cold?8:16;
   if(cold)s.chilled=true
 }else if(m.name==='热浪'){
   m.ring=1;m.repeatCount=2;m.gap=1.5;
   if(e.armor>0)m.sealedDamage=Math.round(14*mult)
 }else if(m.name==='回放·落锚'&&s.boon===2)m.damage=Math.max(0,m.damage-6)
}
// 挡风帆挡的是第一记实际打出的风刃。打断、延时或击败领头隼时，预告要转给另一只。
function gust(b){
 if(b.deep.boon!=='sail'||b.deep.sailSpent)return;
 const first=b.foes.filter(e=>e.hp>0).sort((x,y)=>x.left-y.left)[0];
 for(const e of b.foes){
   const m=e.intent;
   if(m.sail&&e!==first){m.damage+=m.sail;delete m.sail}
   if(e===first&&!m.sail){m.sail=Math.min(6,m.damage);m.damage-=m.sail}
 }
}
function check(r,b){
 const s=b.deep;if(!s||r.hp<=0||b.over)return;
 if(b.enemy==='hawks')return gust(b);
 const e=b.foes[0];
 // 引擎在首响落下时自然清甲。余响沿用首响伤害，不把自然清甲当成一次破甲。
 if(e.left>1e-8&&e.intent?.sealedDamage!=null&&e.intent.ring!==2&&!e.armor&&!e.intent.broken){
   e.intent.damage=e.intent.sealedDamage;e.intent.broken=true
 }
 // 不打断已经读条的技能。半血时排入两个回忆，封窑落地后再恢复常规招式。
 if(b.enemy==='whale'&&s.replay===0&&e.hp>0&&e.hp*2<=e.max){
   s.replay=1;
   if(s.boon===5){s.lampHeal=Math.min(12,r.maxHp-r.hp);r.hp+=s.lampHeal}
 }
}
function preview(b,p){
 const s=b?.deep;
 if(!s||s.mirrorSpent||!(s.boon==='mirror'||b.enemy==='whale'&&s.boon===4&&s.replay>=4))return;
 const armor=b.foes[b.target]?.armor||0;
 if(!armor)return;
 // 既有共同削甲值先单独留给过载，镜片只增强这次轻击。
 p.stripOverload??=p.strip;
 p.mirrorStrip=Math.min(8,Math.max(0,armor-p.strip));
 p.strip+=p.mirrorStrip
}
function protect(b,m,amount){
 if(!m.lamp||b.deep.lampSpent)return 0;
 b.deep.lampSpent=true;return Math.min(8,amount)
}
function label(b,e,text){
 const m=e.intent;
 if(m.next)return text+(m.lamp?' · 灯−8':'')+' · 后续 '+m.next.map(n=>n[0]).join('→');
 if(m.broken&&m.sealedDamage!=null)return text+' · 已破甲';
 if(m.sealedDamage!=null)return text+' · 破甲减弱';
 if(m.bell||m.sail)return text+(m.bell?' · 钟鸣':' · 挡风');
 if(b.enemy==='whale'&&b.deep?.replay===1)return text+' · 将回放';
 return text
}
root.FogDeep={roster,gates,is,main,growth,start,choose,decorate,check,preview,protect,label};
})(typeof window==='undefined'?globalThis:window);

// 署名：Codex（OpenAI）｜2026-12-27｜按摊位所在格接入技能书目录，保留旧货架、售罄记录和 L 键提示。
// 署名：Codex（OpenAI）｜2026-12-26｜修正购书后的领悟快捷键提示为 L。
// 署名：Codex（OpenAI）｜2026-12-26｜第三至五幕异乡书位优先出售本区远海法术，保留旧货架的售罄与换货记录。
// 署名：Codex（OpenAI）｜2026-12-26｜商队法术按可选栏位显示，按冒险语种展示短句，首箱未开时为营地保留火球术。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 商队避免重复售书，区分待领悟、已领悟和保留中的奖励。
// 署名：Codex（OpenAI）｜2026-12-25｜接入 v0.12.0 出发资格、旧物柜约定和研习过滤。
// 署名：Codex（OpenAI）｜2026-12-25｜雾路商队。商人排期、独立货架、委托、换货及柜台结算。
(function(root){
'use strict';
const local=[
 ['松针药铺','青禾','雨快停了。缠好伤口再进林子。','护盾与回复','杉脂药膏',10,{heal:20},2],
 ['退潮栈桥','砾叔','码头上的规矩，趁着落潮把电储好。','储能与回响','潮汐蓄瓶',10,{energy:1},2],
 ['赤陶窑口','红手','别怕烫。凉透了的陶片才卖不上价。','过载与锻造','烧结坯料',14,{scrap:2},3],
 ['渡灯纸铺','灯婆','纸灯别吹灭，回来还能认得路。','截频与急救','续命灯芯',18,{max:4,heal:12},5],
 ['风帆商队','阿梭','趁我收帆前挑一件。风一转，可就换了价。','轻击与连招','顺风邮袋',14,{ticket:1,heal:12},1],
 ['铜轨货行','老秤','货单一式两份，封条断了就算签收。','换货与工料','港务联票',16,{ticket:2,scrap:1},5],
 ['折光矿铺','镜姐','拿一块晶石对着光看，你会看到两条路。','储能与过载','双生晶簇',18,{energy:1,scrap:1},3],
 ['余火铁坊','炭头','想要一把趁手的刀？先把旧的放到砧上。','爆发与改装','淬火炉心',24,{scrap:2,max:3,heal:3},1]
];
const profiles={
 supply:['零号补给铺','余婶','留点盘缠。第一单送到下一站，就能拿回押金和运费。','日用补给'],
 rover:['折帆行脚铺','小满','货从别处来，价随风走。我只多等一片雾。','异乡货 · 装备八折'],
 black:['无灯夜市','乌鸦','钱不够，可以拿血来换。规矩写在价签上。','改装与风险交易']
};
const types={supply:'普通商人',local:'群系商人',rover:'流浪商人',black:'黑市商人'};
const typeAt=i=>!i?'supply':i%6===2?'rover':i%6===4?'black':i%6?'local':null;
function profile(m){
 const [shop,who,line,focus]=profiles[m.type]||local[m.biome];
 return {shop,who,line,focus,title:types[m.type]}
}
// 在现有道路旁选空地，不消耗地形随机数，也不挪动原有宝箱或任务点。
function place(r,t,i,side){
 const f=t.field,type=typeAt(i);
 if(!type||r.training)return;
 if(!f.merchant){
   const cx=t.x*side,cz=t.y*side,sign=f.tide?.z>0?-1:1;
   const obstacles=[f.gate,f.site,f.chest,t.cache,...(t.quest?.points||[]),...f.mobs].filter(Boolean);
   const choices=i?[[-4.8,4.5],[-5.3,2.2],[4.8,2.1],[-1.55,6.5],[1.55,6.5]]:
     [[1.9,5.55],[1.6,5.8],[1.6,6.9],[5.7,1.42]];
   for(let d=5;d<=25;d+=2)choices.push([-d,1.65],[d,1.65],[-1.6,d],[1.6,d]);
   const dist=(p,b)=>Math.hypot(p.x-b.x,p.z-b.z);
   const pos=choices.map(([x,z])=>({x:cx+x,z:cz+z*sign})).find(p=>
     (i||p.x>0)&&!(t.quest?.type==='cargo'&&Math.abs(Math.abs(p.x-cx)-6)<2.8&&Math.abs(p.z-cz)<9)&&
     !obstacles.some(o=>dist(p,o)<3.6)&&!f.blocks.some(b=>dist(p,b)<b.r+1.52)&&
     !(r.hero&&dist(p,r.hero)<1.5));
   if(!pos)return;
   f.merchant={...pos,id:'mkt-'+i,tile:i,type,biome:t.biome}
 }
 f.merchant.away=gone(r,f.merchant)
}
const gone=(r,m)=>m.type==='rover'&&r.tiles.length-1>=m.tile+2;
const live=r=>!!r&&!r.training&&!r.done&&!r.battle&&!r.mechanism&&r.hp>0;
function nearby(r){
 if(!live(r)||!r.hero)return null;
 const m=r.tiles[r.pos]?.field?.merchant;
 return m&&m.tile===r.pos&&!gone(r,m)&&Math.hypot(m.x-r.hero.x,m.z-r.hero.z)<=2.400001?m:null
}
const label=i=>({supply:'营地补给',local:'群系货摊',rover:'流浪商人',black:'黑市交易'})[typeAt(i)];
const supply={
 potion:['应急药剂',14,{heal:20}],ticket:['空白换货券',10,{ticket:1}],
 metal:['铜制零件',10,{scrap:1}],spark:['便携蓄瓶',14,{energy:1}],
 tent:['远征补给箱',65,{max:10,heal:30,scrap:3,ticket:2}],
 mystery:['封蜡盲包',12,{}]
};
const effects=e=>[e.max&&'生命上限 +'+e.max,e.heal&&'回复 '+e.heal+' 生命',e.energy&&'储备 1 点开战充能（与晶塔共用，满能保留）',e.ticket&&'换货券 +'+e.ticket,e.scrap&&'工料 +'+e.scrap].filter(Boolean).join('，');
const slots={weapon:'武器',armor:'防具',accessory:'饰品'};
const price=o=>({常备:24,专精:30,改装:36})[o.category]||24;
root.FogTraders={place,profile,types,nearby,gone,label,typeAt};
root.createMarket=function(G,P){
 const A=root.FogGear,M=root.FogManuals,R=root.RELICS,F=root.FogForge;
 function init(r){
   const s=r.trade??={};
   s.shops??={};s.scrap??=0;s.log??=[];s.orders??={};s.revision??=0;
   if(Array.isArray(s.books))s.books=M.known(r);
   root.FogCrew.pool(r,G);
   return s
 }
 // 货架按格子而非到访次数保存。刷新只换未售的五个基础位置，特供和委托都有各自的上限。
 function fill(r,m,store){
   const {roll,sold,goods}=store;
   const mix=(pool,k)=>G.mix(pool,r.seed,'caravan-v1',m.id,roll,k);
   const seen=new Set(store.seen);
   function choose(k,pool){
     if(sold[k])return;
     const order=mix(pool,k);
     goods[k]=order.find(id=>!seen.has(id))||order.find(id=>id!==goods[k])||order[0]||null;
     if(goods[k])store.seen.push(goods[k])
   }
   const localShop=m.type==='local',rover=m.type==='rover',black=m.type==='black';
   const gear=Object.values(A.items).filter(o=>o.family!=='boss'&&F.gearAllowed(r,o.id)&&!r.gear.owned.includes(o.id));
   const primary=gear.filter(o=>m.type==='supply'?o.biome==null:rover?o.biome!=null&&o.biome!==m.biome:
     o.biome===m.biome&&(!black||o.category==='改装'));
   const customer=gear.filter(o=>o.biome===m.biome);
   choose('gear',(primary.length?primary:customer.length?customer:gear).map(o=>o.id));
   // 已领悟、待学习或列入待选奖励的招式不再上架。同一招不会同时占用两处位置。
   const books=Object.values(M.books).filter(b=>b.biome<8&&!M.owned(r,b.id)&&
     (!r.learning||r.tiles[0].chest||b.id!==root.FogLearn.firstBook));
   const domestic=books.filter(b=>b.biome===m.biome);
   const home=localShop&&roll===0?domestic.filter(b=>b.slot===local[m.biome][7]):[];
   const suggested=books.filter(b=>b.id!==goods.otherBook);
   const pick=home.length?home:domestic.length?domestic:suggested.length?suggested:books;
   choose('localBook',pick.map(b=>b.id));
   const alternate=books.filter(b=>b.id!==goods.localBook);
   const foreign=alternate.filter(b=>b.biome!==m.biome),abroad=foreign.length?foreign:alternate;
   const other=abroad.filter(b=>b.slot!==M.books[goods.localBook]?.slot);
   const sea=root.FogLearn.seaSpells(r,m.tile,'merchant');
   choose('otherBook',(sea.length?sea:other.length?other:abroad).map(b=>b.id));
   choose('relic',r.relicPool.filter(id=>F.relicAllowed(r,id)&&!r.relics.includes(id)));
   choose('provision',!roll&&(!m.tile||m.tile%6===5)?['potion']:
     (m.tile?['potion','metal','spark','ticket']:['potion','spark','ticket']));
   if(!roll){
     if(localShop)goods.special='regional';
     if(rover||black)goods.special='mystery';
     if(!m.tile)goods.special='metal';
     if(m.tile%6===5)goods.reserve='tent'
   }
 }
 function open(r){
   const m=nearby(r);if(!m)return null;
   const s=init(r);
   const existing=s.shops[m.id];
   if(!existing){
     const store={goods:{},sold:{},roll:0,seen:[]};
     fill(r,m,store);s.shops[m.id]=store
   }else{
     // 旧货架原位换号，不重抽、不补货，保留原来的购买记录与剩余换货次数。
     for(const k of ['localBook','otherBook']){
       const id=M.resolve(existing.goods[k]);
       if(M.books[id])existing.goods[k]=id
     }
     existing.seen=Array.isArray(existing.seen)?existing.seen.map(M.resolve):[]
   }
   return m
 }
 function good(r,m,store,key,id){
   const isLocal=m.type==='local',isBlack=m.type==='black',rover=m.type==='rover';
   const o={key,id:'shelf-'+key+'-'+id,kind:'stock',section:'buy',disabled:'',sold:!!store.sold[key]};
   if(key==='gear'){
     const item=A.items[id];o.gearId=id;o.name=item.name;
     o.tag=(item.category||'通用')+' · '+slots[item.slot];
     o.base=price(item);o.price=rover?Math.ceil(o.base*.8):isBlack?Math.ceil(o.base*.5):o.base;
     if(m.type==='supply'){o.price=18;o.tag+=' · 开张价'}
     if(isBlack)o.blood=12;
     o.desc=item.desc+' '+(item.trade||'')+' 收入装备栏，按 I 自行穿戴。';
     if(!F.gearAllowed(r,id))o.disabled='本局不可交易';
     else if(r.gear.owned.includes(id))o.disabled='已持有这件装备'
   }else if(key==='relic'){
     const item=R[id];o.relicId=id;o.name=item.name;o.price=42;
     o.tag='遗物 · '+item.size+' 格';o.desc=item.family+'。'+item.desc+' '+item.values[0]+'。放不下时存入备用栏。';
     if(r.relics.includes(id))o.disabled='已持有这件遗物';
     else if(!F.relicAllowed(r,id))o.disabled='本局不可交易';
     else if(!r.relicPool.includes(id))o.disabled='已移出本局候选'
   }else if(key.endsWith('Book')){
     const b=M.books[id];o.name=b.name;o.bookId=id;o.tag=b.zone+' · '+b.label;
     const recommended=isLocal&&key==='localBook';
     if(recommended)o.tag='荐书 · '+o.tag;
     else if(b.biome>=8)o.tag='远海 · '+o.tag;
     o.base=b.price;o.price=recommended?b.price-6:b.price;o.desc=M.description(r,b);
     if(id===root.FogLearn.firstBook&&r.learning&&!r.tiles[0].chest)o.disabled='请先领取营地首箱';
     else if(M.owned(r,id))o.disabled=!r.learning?'已经学会':r.learning.known.includes(id)?'已领悟':
       r.learning.books.includes(id)?'已收入待学书卷':'已在待选奖励中'
   }else{
     const [name,cost,bonus]=id==='regional'?local[m.biome].slice(4):supply[id];
     o.name=name;o.price=cost;o.bonus=bonus;o.tag=({regional:'本地特产',mystery:'神秘商品',tent:'决战特供'})[id]||'补给';
     o.desc=effects(bonus)+'。';o.icon=bonus.energy?'bolt':bonus.heal?'heart':bonus.ticket?'retry':'diamond';
     if(id==='mystery'){
       o.mystery=true;o.icon='chest';o.desc='拆封后随机获得一份物资。50% 得 1 份工料，25% 得 3 份工料，25% 得 2 张换货券和 1 份工料。每摊一包，换货和读档不会改变结果。'
     }
     if(bonus.energy&&r.towerCharge)o.disabled='已储备晶塔充能';
     if(bonus.heal&&Object.keys(bonus).length===1&&r.hp>=r.maxHp)o.disabled='生命已满'
   }
   if(o.blood&&r.hp<=o.blood)o.disabled='支付生命后须存活';
   if(o.sold)o.disabled='已售罄';
   return o
 }
 // 每幕一张押运单。接单后必须再驱雾，主线不需要此货，不占背包格，不允许原地交货。
 function freight(r,m){
   if(r.trade.demo)return null;
   const s=r.trade,n=r.tiles.length-1,act=Math.floor(n/6)+1,parcel=s.parcel;
   if(parcel){
     const ok=m.tile>parcel.step&&m.id!==parcel.origin;
     return {id:'deliver-'+parcel.step,kind:'deliver',section:'buy',icon:'bag',name:'交付 · '+parcel.name,tag:'押运结算',price:-18,
       desc:'收到 8 金押金和 10 金运费。只交给接单后新开区域的商人。',disabled:ok?'':'需前往第 '+(parcel.step+1)+' 格或更晚的新摊位'}
   }
   if(s.orders[act]||n%6>=5||n>=(r.sea?29:11)||m.type==='black')return null;
   const name=['密封药材','精密镜片','耐火砖模','渡船灯油','鲸骨罗盘'][act-1];
   return {id:'ship-'+act+'-'+n,kind:'ship',section:'buy',name:'押运 · '+name,tag:'委托 · 每幕一次',icon:'bag',price:8,act,cargo:name,
     desc:'先付 8 金押金。再驱雾一次，到新区域的任一商人处交货，共领 18 金。货物不占背包，未交付就结束冒险会损失押金。',disabled:''}
 }
 function offers(r,remote=false){
   if(!live(r))return [];
   const s=r.trade,m=remote?null:nearby(r),v=s?.revision||0;
   const list=[];
   if(m&&s?.shops?.[m.id]){
     const store=s.shops[m.id];
     for(const [key,raw] of Object.entries(store.goods)){
       const id=key.endsWith('Book')?M.resolve(raw):raw;
       if(!id)continue;
       // 在其他地区获得了已陈列的商品时保留原价与库存记录，禁用重复购买。
       if(key==='gear'&&!Object.prototype.propertyIsEnumerable.call(A.items,id))continue;
       if(key==='relic'&&!Object.prototype.propertyIsEnumerable.call(R,id))continue;
       if(key.endsWith('Book')&&!M.books[id])continue;
       list.push(good(r,m,store,key,id))
     }
     const order=freight(r,m);if(order)list.push(order);
     const left=Object.entries(store.goods).some(([k,id])=>id&&!store.sold[k]&&!['special','reserve'].includes(k));
     if(store.roll<2&&left){
       for(const byTicket of [false,true])list.push({id:byTicket?'reroll-ticket':'reroll-gold',kind:'refresh',section:'refresh',byTicket,
         name:byTicket?'换货券刷新':'金币刷新',price:byTicket?0:(store.roll+1)*8,desc:'只更换未售出的常规货物。特供和押运单保留，售罄位置不会补货。',
         disabled:byTicket&&!r.rerolls?'没有换货券':''})
     }
     list.push(...F.offers(r,m))
   }
   list.push(...M.offers(r));
   return list.map(o=>{
     const disabled=o.disabled||(o.price>r.gold?'还差 '+(o.price-r.gold)+' 金':'');
     return {...o,disabled,ref:[m?.id||'shelf',v,o.id].join('/')}
   })
 }
 function add(r,e){
   r.maxHp+=e.max||0;r.hp=Math.min(r.maxHp,r.hp+(e.heal||0));
   if(e.energy)r.towerCharge=1;
   r.trade.scrap+=e.scrap||0;r.rerolls+=e.ticket||0
 }
 // 仅接受带版号的报价标识，名称、价格、材料与交易对象均由当前局重新核定。
 function transact(r,ref,remote=false){
   if(!live(r))return false;
   const o=offers(r,remote).find(x=>x.ref===ref);
   if(!o||o.disabled||!Number.isSafeInteger(o.price)||!Number.isSafeInteger(r.gold)||r.gold<o.price)return false;
   const s=r.trade,m=nearby(r),store=m&&s.shops[m.id],before=r.gold;
   let info='';
   if(o.section==='books'){
     if(!M.apply(r,o))return false
   }else if(!m||!store||remote)return false;
   else if(o.kind==='stock'){
     if(o.gearId){
       if(!A.take(r,o.gearId,{}))return false;
       info='已放入装备栏 · I 键穿戴'
     }else if(o.relicId){
       r.relics.push(o.relicId);P.ensure(r);
       info=r.pack.items[o.relicId]?'已装入背包':'已收入备用栏'
     }else if(o.bookId){
       if(!M.learn(r,o.bookId))return false;
       info=r.learning?'已收书 · 按 L 领悟':'已装入 F'+M.books[o.bookId].slot+' · 可在书架换招'
     }else{
       const bonus=o.mystery?G.mix([{scrap:1},{scrap:1},{scrap:3},{scrap:1,ticket:2}],r.seed,m.id,'sealed')[0]:o.bonus;
       const hpBefore=r.hp;
       add(r,bonus);
       info=effects(bonus.heal?{...bonus,heal:Number((r.hp-hpBefore).toFixed(3))}:bonus)
     }
     if(o.blood){r.hp=Number((r.hp-o.blood).toFixed(6));info+=' · 生命 −'+o.blood}
     store.sold[o.key]=true
   }else if(o.kind==='refresh'){
     if(o.byTicket)r.rerolls--;
     store.roll++;fill(r,m,store);info='本摊剩 '+(2-store.roll)+' 次刷新'
   }else if(o.kind==='ship'){
     s.orders[o.act]=true;s.parcel={name:o.cargo,origin:m.id,step:r.tiles.length-1};info='再驱雾后，到新摊位交货'
   }else if(o.kind==='deliver'){
     delete s.parcel;info='已收回押金和运费'
   }else if(!F.apply(r,m,o))return false;
   r.gold-=o.price;
   s.revision++;
   const record={name:o.name,shop:o.section==='books'?'随身书架':profile(m).shop,tile:r.pos,change:r.gold-before,balance:r.gold,info};
   if(o.section!=='books')s.log.unshift(record);
   G.updateBadge(r);
   return record
 }
 return {init,open,offers,transact}
};
})(window);

// 署名：Codex（OpenAI）｜2026-12-25｜八地生态名册及按编号检索，保留设计来源和预留标记。
// 署名：Codex（OpenAI）｜2026-12-27｜更新三闸数值、17 种盾反的战前提示、主攻印记与轻重取样说明。
window.FogFauna={"credit":"署名：Codex（OpenAI）｜2026-12-25｜《逃出迷雾禁区》怪物系统设计 02。仅供策划与制作交接，样词来自项目待审校分级词库。\n署名：Codex（OpenAI）｜2026-12-27｜更新三闸数值、17 种盾反的战前提示、主攻印记与轻重取样说明。","version":"02","basis":"v0.11.0 开发源码与 v0.8 远期首领草案","zones":[{"zone":"雨杉林","site":"听雨钟楼","title":"树根里有第三声","ecology":"掉下的空杉果先被獾当木槌，又被鼯当弹丸。雨一来，睡鼠把果壳倒扣在沟里，声音就顺着根系传进了鼓腔。","sign":"在林道外缘找成对深坑，再看看树梢被剥空的果荚。","clue":"读钟楼记录后跟着睡鼠听一遍，也可以摸倒扣的果壳看三道水痕。","returnScene":"旧路的树根鼓起，留下一条空心杉小径。鹿角碰钟时，大杉从地下回它第三声。","souvenir":"一块有双爪印的鼓皮","pilot":"M09","partners":["moss","moss","moss","moss"],"cue":"树冠的果壳张开，第一击把杉果打回去。","representative":"M01","ids":{"M":["M01","M09","M10","M11","M12"],"R":["R03"],"E":["E02"],"X":["X01"],"L":["L01"]}},{"zone":"盐潮滩","site":"双闸晒盐场","title":"一座岛在退潮","ecology":"双钟螺用潮鸣催小螺归巢，描潮鲎循着声音描线。系缆鳐把空绳拴在母螺背上的盐田，整座岛被挪到了岸边。","sign":"在闸外辨认平行拖痕。绳索绕过桩脚却没有系紧。","clue":"读尺后请描潮鲎画桥，也可把散绳铺回潮线，比对两条弯曲的旧痕。","returnScene":"返程的浅水里多出一座会呼吸的小岛，螺壳上的两枚海珠先后滚动。","souvenir":"一枚会响的盐扣","pilot":"M15","partners":["moth","moth","moth","moth"],"cue":"绳圈套谁就先打谁，另一个目标仍留在视线内。","representative":"M02","ids":{"M":["M02","M13","M14","M15","M16"],"R":["R04"],"E":["E03"],"X":["X02"],"L":["L02"]}},{"zone":"赤陶坡","site":"双口龙窑","title":"泥碗在唱和声","ecology":"拉坯獭做碗，传砖猴从窑口往外运。被它们挑剩的裂碗没人要，陶母把这些独一无二的声音烧进了自己的背。","sign":"沿一行偏心泥圈走到碎碗堆，找带指印的断口。","clue":"看犰狳压出岔路泥模，或把两半裂碗扣在废砖上。两边烟会暂时反向。","returnScene":"墙外排成一列的小泥脸都朝向废窑，最走音的那只负责起头。","souvenir":"一只会唱跑调的碗","pilot":"M19","partners":["moth","moth","moth","moth"],"cue":"递出的砖提前亮在未来的攻击条上，截断接力。","representative":"M04","ids":{"M":["M04","M17","M18","M19","M20"],"R":["R05"],"E":["E01"],"X":["X03"],"L":["L03"]}},{"zone":"灯芯泽","site":"四盏引灯廊","title":"没有乘客的渡船","ecology":"剪芯螳剪短的灯芯让水黾捡去折灯。鱼会把最后两盏灯连起来，渡婆沿着亮线寻找迟迟没回岸的空船。","sign":"观察两枚灯影之间忽明忽暗的水线。","clue":"跟纸灯看一次联动，或用岸边脱落的芦穗拨开倒影。浮叶下露出半块船牌。","returnScene":"回到旧廊时，指向码头的灯已转向水面。渡船慢慢靠近，却没有靠岸。","souvenir":"一盏倒着照的船灯","pilot":"M22","partners":["moss","moss","moss","moss"],"cue":"第一次伤害全挡，下次攻击的箭头立刻朝向水黾。","representative":"M03","ids":{"M":["M03","M21","M22","M23","M24"],"R":["R06"],"E":["E04"],"X":["X04"],"L":["L04"]}},{"zone":"风车原","site":"双帆引风站","title":"看不见的鲸道","ecology":"剪穗螳清出草道，滚帆羊把它压平。追袖鼬在道口等风，牧鲸穿过时，躲进草窝的种子会飞到下一座山上。","sign":"顺着草辙找到没有脚印的一段，抬头看一条逆风的影子。","clue":"让鼬展示风袖，或把一撮蒲绒扔到草道上。绒球会先沉再升。","returnScene":"旧风车停转半拍，风帆下掠过一块会唱歌的阴影，空地的地锚被拉紧。","souvenir":"一缕不会落地的绒","pilot":"M28","partners":["moss","moth","moss","moth"],"cue":"升到满能的一刻气囊瘪下去，让玩家看见多出的五秒。","representative":"M05","ids":{"M":["M05","M25","M26","M27","M28"],"R":["R07"],"E":["E05"],"X":["X05"],"L":["L05"]}},{"zone":"旧港","site":"双轨吊装场","title":"一票没上船的货","ecology":"秤尾鼠偷走砝码，理货八爪鱼补了一笔。鸥沿着错误的重量追回货签，蜗牛却已经带着整只空箱去排队了。","sign":"看磅房外的两道弧痕和木桩上多出来的那一笔。","clue":"跟鸥读货签，或把空钩放到废磅旁比重。单上写着「空」，吊索仍在绷紧。","returnScene":"沿原路返回，水边的吊斗一只刻空圈，一只刻三道杠。船坞深处传来两声试吊铃。","souvenir":"一张收货人签了两遍的空单","pilot":"M31","partners":["crab","crab","crab","crab"],"cue":"货签挂在潮壳蟹身上，先打蟹能把两边的血线一起压低。","representative":"M06","ids":{"M":["M06","M29","M30","M31","M32"],"R":["R01"],"E":["E06"],"X":["X06"],"L":["L06"]}},{"zone":"晶辉洞","site":"三棱采光井","title":"照不到的第七节","ecology":"棱镜貂把光打上井壁，补棱蚌修好碎面，盲鳗用背鳍一节节摸过去。唯独第七段总是空的，那里藏着一颗真头。","sign":"沿碎晶的修补痕走一圈，找不随视角改变的黑缝。","clue":"请盲鳗描一次亮柱，也可将地上的无光蜕片覆上废镜，看缺掉的轮廓。","returnScene":"再来时六个反光点依次闭眼。采光井后，第七个没有倒影的孔终于张开。","souvenir":"一片有体温的旧蜕","pilot":"M36","partners":["moss","moss","moss","moss"],"cue":"充能奇偶变化要在读条上同步报出实际伤害。","representative":"M07","ids":{"M":["M07","M33","M34","M35","M36"],"R":["R08"],"E":["E07"],"X":["X07"],"L":["L07"]}},{"zone":"灰烬炉","site":"余压泵房","title":"最后一壶热水","ecology":"鼓炉蟾把热气送进风门，送炭鼬沿管道传炭。拾炭貘专挑冷的捡，它每叼走一块，总管的茶壶就往下沉一点。","sign":"在泵房后找扇形空白区和三枚方形炭印。","clue":"炉稳后跟随貘，或用废管口的一缕灰试气。灰会被吸进墙后。","returnScene":"回程能听到水开声。另一条小路尽头，六条腿各守着一只杯子。","souvenir":"一只总装不满的茶杯","pilot":"M39","partners":["moth","moth","moth","moth"],"cue":"持炭者头顶有方炭，两次传递后自动熄灭，转火有收益。","representative":"M08","ids":{"M":["M08","M37","M38","M39","M40"],"R":["R02"],"E":["E08"],"X":["X08"],"L":["L08"]}}],"entries":[{"id":"M01","name":"叩木獾","zone":"雨杉林","role":"拆双槌","hp":32,"look":"两只空心杉果套住前爪，落槌后露出短爪。","field":"循两长一短的空响找到它。左右杉果会在树上留下不同的凹痕。","a":"举槌，10 秒打 18。主目标轻击每次拆一槌，依次减为 12、6。","b":"探爪，9 秒打 10。","counter":"先点獾再轻击两次，脱掉的槌也是减伤标记。","pool":"苔团","words":["knock","wood","tree"],"tip":"左爪负责敲门，右爪负责问怎么还没开。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"M09","name":"弹果鼯","zone":"雨杉林","role":"抢摘首果","hp":32,"look":"三角翼膜撑成弹弓，胸口兜着一枚比脑袋还大的杉果。","field":"树根散着裂成果瓣的壳，抬头能看见它从两树间斜滑到林道外沿。","a":"绷弦，10 秒打 14。绷弦中首次对它的主目标攻击额外打 8，果壳随即弹飞。","b":"蹬枝，8 秒打 9，再从枝头摘一枚杉果。","counter":"绷弦中首次主攻加 8。选中它用轻击、过载或直击法术，只有主目标首段生效，持续伤害不耗果壳。","pool":"苔团","words":["branch","glide","seed"],"tip":"它负责把种子送到远方。至于哪边算远方，常由路人决定。","type":"地方怪","phase":"新增设计","levels":[2,3,2],"ally":"moss","pilot":true},{"id":"M10","name":"檐沟甲","zone":"雨杉林","role":"余盾反弹","hp":34,"look":"穿山甲的背鳞像三层屋檐，蜷起后只剩一枚竖立的杉果。","field":"离开钟楼水沟的圆形泥辙在坡底折返，它每滚一趟就甩掉一圈水珠。","a":"滚檐，9 秒打 9。若被盾全挡，按这一击后剩余盾值反受等量伤害，最多 8，不扣余盾。","b":"扫尾，9 秒打 12，不会反弹。","counter":"全挡滚檐后按两盾剩余总量反弹，最多 8 点，不扣余盾。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["mud","drop","hill"],"tip":"钟楼每年检修三次檐沟，第三次通常是把它请出来。","type":"地方怪","phase":"新增设计","levels":[2,1,1],"ally":"moss","pilot":false},{"id":"M11","name":"嫁枝鹭","zone":"雨杉林","role":"抢断救援","hp":28,"look":"弯喙叼着嫩枝，单脚托起用半枚杉果做成的树脂碗。","field":"一颗颗琥珀色树脂滴到树洞边，它低头为附近受伤的兽类挑掉木刺。","a":"补枝，10 秒后给起手时生命最低的同伴回 8 血。独处时给自己回，标记目标已死则落空。","b":"挑刺，8 秒打 11。","counter":"先打鹭，让满血同伴白挨一次包扎。同伴残血时可抢先击败它。","pool":"苔团","words":["heal","root","grow"],"tip":"每次出诊都送一棵树。拔完刺，顺手就把它栽下了。","type":"地方怪","phase":"新增设计","levels":[3,2,1],"ally":"moss","pilot":false},{"id":"M12","name":"藏冬鸡","zone":"雨杉林","role":"借存充能","hp":36,"look":"球形嗉囊裹着一圈果鳞，头顶翘起一撮像钥匙的羽毛。","field":"杉根旁有一溜新刨的小坑，它倒退着埋果，走两步又回来数一次。","a":"藏冬，12 秒打 15。每战仅存一次，把本招期间满能答对溢出的 1 能放入果囊。","b":"开仓，9 秒打 10。若有存能，本招内玩家首次花能后返还 1 能，未领则清空。","counter":"带着开局充能时可存一次溢出，再举盾等开仓。没有余能就照常抢攻。","pool":"苔团","words":["chicken","save","hide"],"tip":"据说雨杉林一半的树，都长在它忘记密码的粮仓上。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"R03","name":"檐沟睡鼠","zone":"雨杉林","role":"回听音序","hp":28,"look":"折成小雨槽的耳廓下，三颗松脂珠沿尾巴排开。","field":"沿落叶上的圆水印找到睡鼠。读过钟楼记录后，选观察可让尾珠按已知音序发声并显示刻痕。","a":"甩露 9 秒打 8。若护盾挡住至少 1 点，尾珠挂在盾上，下一招失去水珠。","b":"弹珠 10 秒打 13。水珠已掉时改为打 7，下次甩露重新接水。","counter":"甩露实际挡住至少 1 点，下一招弹珠从 13 降至 7。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["rain","leaf","drop"],"tip":"钟楼请它当过闹钟。头一天，它比全村晚醒了两小时。","type":"游荡怪","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X01","name":"已读鸮","zone":"雨杉林","role":"让它先回","hp":30,"look":"眼圈像两枚对勾。嘴里始终叼着那张没寄出的叶片。","field":"在回音树桩上敲一下，出现两个对勾。选「留个空白」，它把叶片塞回树洞，背面正是你的敲击声谱。","a":"已读，9 秒打 8。期间若玩家没有使用攻击技能，叶片翻面。","b":"回信，10 秒打 12。叶片翻面时改成它自己失去 12 血。","counter":"可以正常答题、举盾和治疗。第一条忍住不攻击，等它回信再打。","pool":"苔团","words":["silent","wait","knock"],"tip":"它不是没回。它把草稿攒到明年春天才发芽。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E02","name":"驮钟鹿","zone":"雨杉林","role":"双响削角","hp":56,"look":"枝角间悬着两枚警钟，先后摆动。","field":"钟楼下的低枝挂满旧钟绳。鹿只在支路等候。","a":"巡夜，9 秒与 10.5 秒各打 6。两响均被全挡时削弱次招。","b":"角撞，12 秒打 18。上次两响均挡住则改打 10。","counter":"巡夜两响分别全挡，角撞从 18 降至 10。第一响前约 1 秒举盾。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["clock","forest","watch"],"tip":"静音巡夜的提议已经通过。负责解铃的人还没回来。","type":"支路精英","phase":"已有模型","levels":[1,1,1],"ally":null,"pilot":false},{"id":"L01","name":"年轮司鼓","zone":"雨杉林","role":"拆槌留拍","hp":76,"look":"朽木长成的熊，前臂各套一截中空老杉，胸腔里吊着一圈年轮。","field":"两枚树桩互相应答，沿树根走到空心大杉，选「合奏」。先敲空鼓也能看完仪式。","a":"一阶段按双槌、回声循环。双槌 12 秒打 20，主目标轻击每次拆一边减 6，最多两次。回声 9 秒打 10。","b":"半血后改为齐鸣、余震循环。齐鸣 10 秒和 11.5 秒各打 8。余震 12 秒打 18，每全挡一响减 5。","counter":"上半先轻击拆槌。下半齐鸣逐响判定，每全挡一响，余震减 5 点。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["forest","beat","wood"],"tip":"树根替它上过三百年鼓课。最后一次点名，整座山都到了。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M02","name":"双钟螺","zone":"盐潮滩","role":"一盾两响","hp":32,"look":"高低两层螺壳共用腹足，两枚珠舌一前一后摆动。","field":"滩上只有一道爬痕，听起来却像两只怪在接近。","a":"潮鸣，8 秒与 9.5 秒各打 6。首响落下后不再接受本次截频。","b":"推浪，10 秒打 9。","counter":"在第一响前约 1 秒举盾，三秒盾可以盖住两次落点。","pool":"潮壳蟹","words":["loud","wave","coast"],"tip":"涨潮闹钟有两个按钮。一个响，另一个再响一次。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moth","pilot":false},{"id":"M13","name":"盐锋虾","zone":"盐潮滩","role":"压低血线","hp":34,"look":"一只前螯长成半月盐刃，另一只小螯拖着生锈的潮钟舌。","field":"东侧浅滩留着一道深沟和一列细点，潮水退后它沿沟磨刃。","a":"开潮，11 秒打 18。起手时或读条中生命不超过一半，盐刃折断，本击改打 6。","b":"磨钳，9 秒打 9。","counter":"看它血条中线，算好两次轻击够不够折刃。打不进半血就先举盾。","pool":"潮壳蟹","words":["salt","knife","tide"],"tip":"它每晚把刀磨得薄如纸。东闸守夜人管这道工序叫自助拆刃。","type":"地方怪","phase":"新增设计","levels":[1,1,3],"ally":"moth","pilot":false},{"id":"M14","name":"扣钟鲎","zone":"盐潮滩","role":"挡住结壳","hp":31,"look":"铜钟似的扁圆背甲贴住沙面，长尾从钟沿弯成一根上弦杆。","field":"东闸背风处有半圆形盐圈，长尾扫过圈口时露出钟底的爪。","a":"扣沙，8 秒打 8。此击若未被盾全挡，鲎将沙压实，结算后获得 10 甲。","b":"翻钟，11 秒打 14，出手前余甲散落。","counter":"全挡扣沙，阻止它获得 10 甲。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"潮壳蟹","words":["sand","shell","shallow"],"tip":"沙滩上最后一个倒扣着的桶，经常会自己走回海里。","type":"地方怪","phase":"新增设计","levels":[1,2,2],"ally":"moth","pilot":false},{"id":"M15","name":"系缆鳐","zone":"盐潮滩","role":"选敌拆索","hp":32,"look":"菱形双翼撑起半张旧帆，尾部的活绳套穿过一只小潮钟。","field":"盐池东沿有两道并行的浅划痕，它会绕巡逻同伴游一周再折返。","a":"绞缆，11 秒打 16。套住一名同伴，独处时套自己。被套者受主目标攻击或阵亡即松索，本击降为 6。","b":"抖帆，8 秒打 10。上轮的绳套不保留。","counter":"先打绳圈标出的目标，再转向鳐。分击无法松索。","pool":"潮壳蟹","words":["rope","sail","tie"],"tip":"港里给它开过一回工钱，后来发现它每个结都打在同事身上。","type":"地方怪","phase":"新增设计","levels":[1,2,1],"ally":"moth","pilot":true},{"id":"M16","name":"漏盐鹈","zone":"盐潮滩","role":"截频泄盐","hp":35,"look":"长喙底下垂着沙漏形喉袋，袋口别着一枚开裂的钟扣。","field":"东桥外的脚印之间有一条白盐细线，停步时它会把漏出的盐铲回嘴里。","a":"满袋，12 秒打 20。若玩家对本招成功截频，袋口松脱，本击降为 5，仍按正常规则延时。","b":"空喙，8 秒打 8。","counter":"可花两能截频，换来低伤害和更多答题时间。若快能斩杀，也可省能直接过载。","pool":"潮壳蟹","words":["pour","bag","delay"],"tip":"装船净重永远对不上。它坚持说，起飞时盐确实都在。","type":"地方怪","phase":"新增设计","levels":[1,1,2],"ally":"moth","pilot":false},{"id":"R04","name":"描潮鲎","zone":"盐潮滩","role":"试探桥路","hp":34,"look":"墨盘似的半圆背甲拖着一根羽毛笔形长尾。","field":"标尺旁有细长墨迹。读尺后选一座桥，它会在沙上画出该桥的走向和巡逻侧，水位保持原样。","a":"泼墨 10 秒打 9。尾尖在自己的背甲上画一圈墨线。","b":"描边 11 秒打 12。开招时获 6 甲，余甲在出手前随墨线洗去。","counter":"第一轮趁墨未干先攻。若它已披甲，轻击即可打穿，或留能等退潮。","pool":"潮壳蟹","words":["sand","coast","cross"],"tip":"它画过一张完整的海图。涨潮后，只剩一个比例尺。","type":"游荡怪","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X02","name":"漏勺魟","zone":"盐潮滩","role":"一击收网","hp":28,"look":"身上密布圆孔，尾巴拴着一只比它还小的漏勺。","field":"退潮沟边有一片连水都兜不住的浅网。选「捞月亮」，它沿着漏光游上来，叼走月亮底下那枚旧纽扣。","a":"打捞，10 秒打 10。举起带孔的网，首个对它的主目标轻击会将网翻过来。","b":"收网，8 秒得 12 甲。网已翻面则得 0 甲，并从网里掉出纽扣砸自己 6 血。","counter":"先轻击翻网，再积攒过载。它落下的纽扣不进入背包。","pool":"潮壳蟹","words":["sand","fish","water"],"tip":"今晚战果，海水三桶。到岸时只剩桶。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E03","name":"沉碇鳐","zone":"盐潮滩","role":"耗能卸重","hp":54,"look":"翼尖各压一枚石碇，脱落后露出月牙形缺口。","field":"晒盐池外沿拖着两条深沟。鳐只在沟尽头的废水车下翻身，不踏上堤道。","a":"拖潮 12 秒打 10。读条内玩家实耗每满 2 能，它就甩掉一枚石碇，每轮最多两枚。","b":"压浪 10 秒打 8，每枚剩余石碇加 6，最高打 20。下次拖潮时重新挂碇。","counter":"两次轻击就能减掉一枚。三能过载后再开盾，可让下一浪只打 8。","pool":"潮壳蟹","words":["anchor","wave","sink"],"tip":"船长下过两次锚。第三次他决定把锚拴在船上。","type":"支路精英","phase":"新增设计","levels":[3,1,2],"ally":null,"pilot":false},{"id":"L02","name":"负岛母螺","zone":"盐潮滩","role":"潮线换挡","hp":80,"look":"壳顶是一小块干燥盐田，侧面两道潮线各悬一枚巨珠。","field":"沿背离海岸的潮痕走到搁浅盐岛。选「敲潮钟」请战，或选「把壳浇湿」看它下海。","a":"一阶段涨潮 10 秒打 14，若全挡或实际挡住至少 10 点，则次招退潮 9 秒落空，否则退潮打 9。","b":"半血后先退礁，8 秒得 12 甲。再起回涌，11 秒、12.5 秒各打 9，首响前主动破甲则两响锁定为各打 5。","counter":"涨潮全挡或实挡至少 10 点，退潮落空。下半在回涌首响前破甲。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"潮壳蟹","words":["island","sea","rise"],"tip":"地图上这座岛的位置每天都在变。卖地图的已经改卖船票。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M04","name":"窑背兽","zone":"赤陶坡","role":"抢先爆发","hp":32,"look":"层层窑砖护住脊背，歪烟囱吐火星。","field":"先看坡顶一串歪斜的烟。烟停时它正准备掉头。","a":"焙烧，12 秒打 20。","b":"热气，9 秒打 8。","counter":"长读条先攒 3 能估算击杀。来不及就留 1 能挡焙烧。","pool":"潮壳蟹","words":["warm","temperature","cook"],"tip":"刚烤好的陶罐都有点歪。窑在跑。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moth","pilot":false},{"id":"M17","name":"拉坯獭","zone":"赤陶坡","role":"趁软抢攻","hp":32,"look":"扁尾顶起旋转陶盘，两爪托着一只边沿还在晃动的湿罐。","field":"东窑口散着偏心泥圈，它在砖堆后蹲下拉坯，受惊时端着盘子跑。","a":"拉坯，10 秒打 11。泥坯未干，期间每次以獭为主目标的轻击额外打 4。","b":"烧定，9 秒打 12。陶盘已硬，本招期间没有轻击加成。","counter":"趁泥软连打三次轻击，共 36 伤。若已烧硬，攒能过载或举盾等下一盘。","pool":"苔团","words":["soft","mud","clay"],"tip":"每个罐子都是孤品。主要是上一批还没来得及晾干。","type":"地方怪","phase":"新增设计","levels":[1,2,2],"ally":"moth","pilot":false},{"id":"M18","name":"撞窑羊","zone":"赤陶坡","role":"接撞破角","hp":36,"look":"方砖垒成两根短羊角，砖缝里夹着隔热的草绳。","field":"东拱外侧的废砖墙缺了两块方口，它每次后退都踩进同一对蹄印。","a":"顶梁，12 秒打 18。护盾实际挡住至少 10 点就震掉砖角。","b":"回顶，9 秒打 14。上一撞若已断角，改打 5。出手后再装角。","counter":"顶梁实际挡住至少 10 点就能断角，回顶从 14 降至 5。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["stone","knock","rock"],"tip":"修窑的师傅从不问它撞坏了哪面墙，只问新门开在哪边。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moth","pilot":false},{"id":"M19","name":"传砖猴","zone":"赤陶坡","role":"阻断接力","hp":29,"look":"尾巴卷成吊钩，背后插着两片像翅膀的长窑砖。","field":"东侧砖垛总有一层错开半块，它蹲在高处等下方的同伴伸爪。","a":"递砖，9 秒后标记同伴接砖，下一次新起手的攻击加 5 基础伤，最高 20。独处时自接，目标阵亡则落空。","b":"甩钩，9 秒打 10。若独自接砖，此击打 15。","counter":"先杀猴或接砖者都能阻断递砖。砖未用完不叠加，不改变已经亮出的读条。","pool":"苔团","words":["monkey","give","hand"],"tip":"它找了份日结的活。东窑到西窑算一趟，西窑搬回来又算一趟。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moth","pilot":true},{"id":"M20","name":"吃灰鼹","zone":"赤陶坡","role":"凑整泄压","hp":33,"look":"扁鼻像风箱拉杆，背上的砖烟道排着两个能翻起的小盖。","field":"东窑砖堆下偶尔冒出两缕灰烟，隆起的土包会追着落灰的方向移动。","a":"憋灰，11 秒打 16。本招内累计实耗充能恰好达到 2 时开盖，本击固定降至 4。跳过 2 则无效。","b":"掘土，8 秒打 9。下轮憋灰重新计数。","counter":"两次轻击、轻击加举盾或一次普通截频都能开盖。若过载能击杀就不必凑数。","pool":"苔团","words":["dust","earth","soil"],"tip":"开窑时师傅们围着它等第二声喷嚏，等到的常常是午饭铃。","type":"地方怪","phase":"新增设计","levels":[2,1,1],"ally":"moth","pilot":false},{"id":"R05","name":"拓瓦犰狳","zone":"赤陶坡","role":"预演岔路","hp":36,"look":"背甲像一排弧瓦，肚皮下藏着两块能拼成砖拱的泥模。","field":"沿湿泥滚痕找到它。读过爆破注记后，可选一边看它压下泥模，另一边同步合拢，真墙不动。","a":"滚印 11 秒打 13。若玩家用轻击命中过它，本次滚印后留下一枚裂印。","b":"合瓦 9 秒打 8。无裂印时开招得 8 甲，有裂印则不获甲。出手前清除余甲和裂印。","counter":"开局先敲一记，留下裂印，也可直接攒能在滚印前击败它。","pool":"苔团","words":["mud","stone","dry"],"tip":"它拒绝在成品上留爪印，理由是刚洗过手。","type":"游荡怪","phase":"新增设计","levels":[2,1,1],"ally":null,"pilot":false},{"id":"X03","name":"撤回泥偶","zone":"赤陶坡","role":"挑一招留","hp":32,"look":"腹部一排湿泥手印，脑袋顶着弯箭头形的拉坯把手。","field":"在废坯台按下手印，再选「抹平」。泥偶很礼貌地伸出手，把你的指纹一个个按回原处。","a":"留痕 11 秒打 8。记录最后一记主攻的轻重类型。","b":"撤回 9 秒。轻型印使它自损 8，重型印使它得 8 甲，未取样则打 8。","counter":"留痕结束前补一记轻型主攻。轻击或 1–2 费直击法术算轻型，过载或 3–5 费直击法术算重型。只看主目标，纯持续和辅助不取样。","pool":"苔团","words":["hand","earth","repeat"],"tip":"对方撤回了一条消息，并留下了八百块砖。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E01","name":"守财蜥","zone":"赤陶坡","role":"留能验资","hp":56,"look":"颈扇露出三枚方孔铸币，双手向前摊开。","field":"窑后散落三枚不肯离开阴影的铜钱。选择挑战才开战。","a":"验资，10 秒打 12。结算时玩家存活且至少有 3 能，蜥自身失去 12 血。","b":"扫尾，10 秒打 14。","counter":"有 4 能可花 1 能举盾。剩 3 能时比较承伤与保命，别为反伤倒下。","pool":"潮壳蟹","words":["wealth","budget","rich"],"tip":"它只看余额，至今没成交过一笔。","type":"支路精英","phase":"已有模型","levels":[1,1,1],"ally":null,"pilot":false},{"id":"L03","name":"百窑陶母","zone":"赤陶坡","role":"选烧何物","hp":84,"look":"一座嵌满小陶脸的移动陶窑，左右手各托一只未烧的泥碗。","field":"烟从废窑底下往地里钻。将裂碗扣在地上可听见合唱，选「开窑」后才开战。","a":"塑形 12 秒打 12。上釉 9 秒，塑形首记主攻为轻型则得 4 甲，其余得 12 甲。","b":"半血后反烧 12 秒打 20，首记主攻为重型则降至 8。摔碗 9 秒打 10。","counter":"每轮重采。塑形先轻，反烧先重。轻击或 1–2 费直击法术算轻型，过载或 3–5 费直击法术算重型。只看主目标，纯持续和辅助不取样。","pool":"苔团","words":["oven","pot","heat"],"tip":"每张脸都坚持说自己才是原作。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M03","name":"缝灯蛛","zone":"灯芯泽","role":"先断丝","hp":32,"look":"腹部像亮灯囊，丝线两端各有一枚同形绳结。","field":"一条发亮的丝在芦苇间移动，线尽头总有另一盏灯。","a":"牵丝刺，8 秒打 8。起手给同伴套 12 点丝幕，独处套自己。","b":"挑灯，9 秒打 10。","counter":"选中蛛作主目标，轻击一次断丝，再决定是否换靶。","pool":"引路蛾","words":["lamp","silk","connect"],"tip":"它给所有人补灯，唯独自己的灯一直漏。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"M21","name":"剪芯螳","zone":"灯芯泽","role":"轻重接招","hp":35,"look":"两片细长前臂交成剪刀，刃口各衔一粒橙亮的灯花。","field":"远离灯绳的芦苇尖被剪得齐平，它贴着芦秆横移，经过处落下细碎灯花。","a":"合剪，13 秒打 17。期间先轻击螳再过载，均以螳为主目标，过载额外打 8，限一次。","b":"修芯，8 秒打 8，旧的轻击标记失效。","counter":"先花一能试刃，再攒三能接过载，共打 46。来不及凑齐时，可改用护盾。","pool":"引路蛾","words":["lamp","bright","spark"],"tip":"它修灯芯从来不收钱。守灯员付出的代价是每月换一次刘海。","type":"地方怪","phase":"新增设计","levels":[1,1,3],"ally":"moss","pilot":false},{"id":"M22","name":"照水黾","zone":"灯芯泽","role":"全挡引光","hp":30,"look":"四条撑水长腿托起纸灯，倒影里多出一对细短的触角。","field":"廊外水面有六个移动的浅窝，靠岸才看见它用两根触角拨动灯影。","a":"投光，8 秒打 9。若护盾全挡，下一招的落点改到水黾身上，并标出反向箭头。","b":"回照，9 秒打 12。若已反向，改为水黾自身失去 8 血，玩家不受伤。","counter":"全挡投光，下一招回照改为它自己失去 8 血。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"引路蛾","words":["mirror","shine","reflection"],"tip":"第一次见到自己的倒影，它愣了足足九秒。现在每次都一样。","type":"地方怪","phase":"新增设计","levels":[1,1,3],"ally":"moss","pilot":true},{"id":"M23","name":"连盏鲤","zone":"灯芯泽","role":"借光分击","hp":32,"look":"背鳍分成一大一小两盏鱼灯，中间穿着一根细藤。","field":"水草后亮起成对的光点，它跟着巡逻同伴游，始终不碰木廊上的灯索。","a":"串灯，10 秒打 12。标记一名同伴，该目标首次受主目标攻击时鲤另失 8 血。独处时鲤首次受主目标攻击额外失 4 血。","b":"摆尾，8 秒打 10，断开灯线。","counter":"先打连线对象，一击伤两只。对方倒下不转挂，额外伤害不触发分击。","pool":"引路蛾","words":["follow","connect","light"],"tip":"灯廊上的绳只管下一盏，鱼背上的绳专管上一条鱼的麻烦。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"M24","name":"卖油狸","zone":"灯芯泽","role":"余能换伤","hp":34,"look":"大尾巴绕成提壶把，腰间三只刻度油瓶会随步伐前后摇晃。","field":"廊外树桩旁漂着三个油圈，它每走几步就停下来把尾巴上的灯油拧回瓶里。","a":"兑油，12 秒打 13。首次以狸为主目标的轻击，按扣费后剩余充能每点额外打 3，最多加 9。","b":"泼油，9 秒打 11，本招期间不兑油。","counter":"攒到四能再轻击可打 17，余下三能仍能过载。若还得防守，提前轻击也有收益。","pool":"引路蛾","words":["lamp","sell","market"],"tip":"账本上写着买三送一。送的是一张提醒下次带瓶来的纸条。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"R06","name":"折灯水黾","zone":"灯芯泽","role":"看灯联动","hp":30,"look":"六条细腿撑开两盏折纸灯，脚下的涟漪像小号灯廊。","field":"循着双圈水纹靠近。选一盏灯，它会在水面用纸灯演示受牵连的位置，末灯单独起落。","a":"点水 8 秒打 7。两盏纸灯一明一暗，预告下一招的基础伤害为 14。","b":"合灯 11 秒打 14。读条内成功举盾或实际增加法盾，折灯一次，基础伤害降至 9。","counter":"合灯期间举盾或获得新法盾即可折灯。已有法盾、满盾刷新和减伤都不触发。","pool":"引路蛾","words":["light","lamp","dark"],"tip":"这里的灯不怕水。怕水的是那份写着防水的说明书。","type":"游荡怪","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X04","name":"路灯鱼","zone":"灯芯泽","role":"隔招点亮","hp":30,"look":"头顶弯杆挂一盏小灯，身后总有两条只露眼睛的小鱼。","field":"在两盏相向的废灯旁选「站中间」。小鱼各游一边，它却从你脚下升起来给你撑灯。","a":"亮灯，9 秒打 10。全挡此击，灯罩里会多一枚小影子。","b":"散场，10 秒打 14。若有影子，小鱼提灯游走，本招落空并清掉影子。","counter":"全挡亮灯，下一招散场落空。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"引路蛾","words":["lamp","alone","friend"],"tip":"一开始只是来照个亮，后来被邀请参加了婚礼。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E04","name":"剪影鹭","zone":"灯芯泽","role":"择时暴露","hp":50,"look":"一长一短两片剪刀喙，翅下藏着一排折扇形灯罩。","field":"灯廊外的芦苇被剪成整齐的斜茬。鹭站在断桩上，只啄水里的倒影。","a":"掀帘 10 秒打 11。预告下一招的两种灯影，期间若放过过载就亮起长喙图案。","b":"落剪通常 9 秒打 9，长喙亮起则 13 秒打 21。灯影在本招开始时锁定。","counter":"先轻击或举盾，等短喙锁定再过载。若已触发长喙，多出的 4 秒正好可用来抢杀。","pool":"引路蛾","words":["shadow","appear","bright"],"tip":"剪影摊招牌写着立等可取。等了半天，它只肯把影子还给我。","type":"支路精英","phase":"新增设计","levels":[2,1,1],"ally":null,"pilot":false},{"id":"L04","name":"千灯渡婆","zone":"灯芯泽","role":"决定灯向","hp":76,"look":"一只披着芦苇蓑衣的巨鹭，喙下挂着摆渡灯，水里有一艘空船。","field":"走到不靠岸的旧渡口，放下一只空灯。选「送它走」能看完送渡，选「逆渡」才发起挑战。","a":"一阶段引渡 11 秒打 14，期间轻击一次可把灯拨向鹭。过河 9 秒打 10，灯朝鹭则由它承受 10。","b":"半血后双向渡 12 秒打 16，每次轻击都会翻转灯向，初始朝玩家。归岸 10 秒打 14，由灯指向的一方承受。","counter":"上半拨一次即可，下半看灯头和箭头。过载不翻灯，结算后灯归位。","pool":"引路蛾","words":["lantern","guide","alone"],"tip":"她载人不收钱，只问岸上还有没有人等你。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M05","name":"风鸢","zone":"风车原","role":"挡后延时","hp":32,"look":"布翼沿竹骨折叠，三段风带贴着地面掠过。","field":"风带先绕麦秆一圈，随后整个身体压低。","a":"掠过，7 秒打 7。全挡会让下一次俯冲推迟 3 秒。","b":"俯冲，11 秒打 15。掠过被全挡时变为 14 秒。","counter":"全挡掠过，下一次俯冲推迟 3 秒。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["fly","grass","speed"],"tip":"风停时，它会若无其事地往前走几步。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"M25","name":"剪穗螳","zone":"风车原","role":"连击破绽","hp":31,"look":"两柄镰足一长一短，合起时像一把豁口剪刀。","field":"草穗齐腰折断，沿断口找过去，能看见它侧着身子逆风割草。","a":"合剪，8 秒打 14。读条中连续两次以它为主目标轻击，第二击额外打 8，每条限一次。","b":"磨镰，10 秒打 9。合剪的连击记录不带入下一招。","counter":"先连打两次，基础伤害合计 24。来不及补第三击就留一点举盾。","pool":"苔团","words":["grass","cut","sharp"],"tip":"站里的园丁请过它一次。第二天，草地和晾衣绳一样高。","type":"地方怪","phase":"新增设计","levels":[1,1,2],"ally":"moss","pilot":false},{"id":"M26","name":"滚帆羊","zone":"风车原","role":"借力反弹","hp":35,"look":"弯角撑着半张旧帆，四蹄缩拢时只露出圆滚滚的毛边。","field":"山坡有一道压平的草辙。它沿草辙滚下，再绕到背风面慢慢爬坡。","a":"下坡冲，11 秒打 14。撞到盾时，羊自身失去等同实际挡伤的生命，最多 8 点。","b":"翻身蹬，8 秒打 10。蹄子着地，这一击不反弹。","counter":"下坡冲按实际挡伤反弹，最多 8 点，部分挡住也有效。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"潮壳蟹","words":["wind","sail","fall"],"tip":"它学会了顺风下坡。上坡那一课，教练至今没追上它。","type":"地方怪","phase":"新增设计","levels":[1,2,1],"ally":"moth","pilot":false},{"id":"M27","name":"报风雉","zone":"风车原","role":"压住领唱","hp":29,"look":"喉头有一只横笛形气囊，三片长尾羽竖起来像音叉。","field":"风车外圈传来三声短哨。它朝同伴抬尾示意，独处时对着自己的影子唱。","a":"领唱，9 秒打 7。标记同伴，独处标自己。若标记者未被主攻命中，下次新起的伤招加 4，最高 20，不叠加。","b":"啄风，9 秒打 10。若自己带有领唱加成，本招消耗加成。","counter":"先轻击尾羽指向的目标，或在唱完前击败雉。","pool":"引路蛾","words":["song","sound","direction"],"tip":"本来只打算报风向，后来发现合唱团管饭。","type":"地方怪","phase":"新增设计","levels":[1,1,2],"ally":"moss","pilot":false},{"id":"M28","name":"蒲囊狸","zone":"风车原","role":"满能借风","hp":34,"look":"一对蓬松的蒲绒颊囊拖着细带，越鼓越像两只小气球。","field":"一串白绒在空中绕圈。它会抓住风带飘过田埂，再落回原来的草窝。","a":"鼓颊，12 秒打 15。首次充满 5 能，颊囊漏气，读条顺延 5 秒。开招已满也生效，每条限一次。","b":"吐绒，8 秒打 8。此时攒满能不会延时。","counter":"已有四能可以再等一题，争取额外时间。离满能太远就正常举盾。","pool":"潮壳蟹","words":["air","bag","float"],"tip":"请别拿它当风向标。它只指着有吃的那一边。","type":"地方怪","phase":"新增设计","levels":[1,1,2],"ally":"moth","pilot":true},{"id":"R07","name":"追袖鼬","zone":"风车原","role":"辨认风向","hp":30,"look":"尾巴套着一截旧风袖，鼻尖顶着一只三叶草风标。","field":"草丛中一截布袖时隐时现。选一座风车，它从十字地标中心奔向该塔的下风口，停下后尾袖顺风伸直。","a":"滑草 8 秒打 8。若这一招被截频，风袖打结，下一招多读 4 秒。","b":"甩袖 9 秒打 12。打结时改读 13 秒，出手后解开。","counter":"可以截频争取两段时间，也可以在滑草前攒出三能过载，视剩余血量收尾。","pool":"苔团","words":["grass","hill","wild"],"tip":"风停时它还在跑。据说是为了给风做个示范。","type":"游荡怪","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X05","name":"带薪风滚草","zone":"风车原","role":"主动歇风","hp":28,"look":"长着小短腿的蓬草球，草梗上别着一张圆形考勤牌。","field":"在废风车背风面拨到「休息」。风停了，草球还在认真原地打滚。把考勤牌翻过来即可收录。","a":"打卡，8 秒打 8。记录玩家是否在此条内施放过技能，答题不计。","b":"摸鱼，12 秒回 8 血。若无人刷卡，它睡过头，本次改为失去 8 血。","counter":"第一条只答题可让它睡过头。血低时照常举盾，第二条抢在回血前收掉。","pool":"苔团","words":["grass","sleep","clock"],"tip":"风力零级，工时八小时，滚动距离三公里。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E05","name":"逆帆鲟","zone":"风车原","role":"截频改道","hp":52,"look":"鼻端伸出分叉桅杆，背鳍撑起一面有补丁的三角帆。","field":"北站侧后方的麦穗总朝两边倒伏。鲟沿草浪逆行，到了篱笆便调头。","a":"抢风 9 秒打 8。若本招被截频，缆绳脱钩，下一招的帆面立刻卷起。","b":"撞桅 10 秒打 20。卷帆时改为 14 秒打 10，结算后重新系缆。","counter":"在抢风阶段花两能截频能同时改变两招。错过后仍可延后撞桅，用盾减伤。","pool":"潮壳蟹","words":["sail","steer","drift"],"tip":"明明四周全是草，它晕起船来却比谁都认真。","type":"支路精英","phase":"新增设计","levels":[2,3,3],"ally":null,"pilot":false},{"id":"L05","name":"驭风牧鲸","zone":"风车原","role":"拿风换时","hp":78,"look":"长须鲸形的风囊，八片风帆左右交替展开，腹下悬着草籽。","field":"看草浪分出一道航道。放开地锚可远观迁徙，拉紧白索才挑战。","a":"一阶段低飞 9 秒打 9，全挡后尾浪由 10 秒延至 15 秒，尾浪打 16。","b":"半血后逆风 12 秒打 18。读条中累计实耗每满 2 能，随后顺风的 8 秒读条加 3 秒，最多两次。顺风打 14。","counter":"全挡低飞，尾浪延后 5 秒。半血后改在逆风时花能。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["whale","high","fly"],"tip":"它迁徙时不认方向，只数经过多少座磨坊。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M06","name":"秤尾鼠","zone":"旧港","role":"主动清能","hp":32,"look":"弯尾下悬铜盘，两枚独立砝码随充能落盘。","field":"尾盘擦过磅房地板留下弧线。靠近时它会把硬币藏进胸毛。","a":"藏钱，8 秒结算。每剩 1 能，鼠得 4 甲，最多 8 甲。","b":"拍秤，9 秒打 10。","counter":"在藏钱结束前花掉充能。只看能量槽，金币不会减少。","pool":"潮壳蟹","words":["coin","weigh","balance"],"tip":"它把自己的尾巴也算进了毛重。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"crab","pilot":false},{"id":"M29","name":"封箱犰狳","zone":"旧港","role":"首击取舍","hp":30,"look":"背甲像一摞合拢的木箱盖，腰间绕着一圈带齿的打包钢带。","field":"码头散着咬断的钢带。人一靠近，最小的木箱就会自己挪窝。","a":"收带，10 秒打 11。读条中第一次挨打后若仍存活，立刻获得 8 甲，收带结算前清掉余甲。","b":"弹盖，9 秒打 13。箱盖敞开，挨打不再收紧钢带。","counter":"蓄能一击制胜。若钢带已收紧，留盾等开盖，别打快过期的甲。","pool":"潮壳蟹","words":["cargo","dock","metal"],"tip":"理货员点了三遍，数量都对。就是箱号每次都排得不一样。","type":"地方怪","phase":"新增设计","levels":[3,3,2],"ally":"crab","pilot":false},{"id":"M30","name":"回执鹈鹕","zone":"旧港","role":"举盾签收","hp":33,"look":"长喙下挂着信袋似的皮囊，喙尖长了一枚方方正正的硬印。","field":"一排方印从栈桥延伸到邮筒。它来回敲着空木板，等人伸手签收。","a":"投递，9 秒打 10。护盾全挡算签收，印章翻面。","b":"二次派送，10 秒打 16。已签收则改为整理回执 10 秒，伤害为 0，清除签收记录。","counter":"全挡投递即可签收，下一次派送不造成伤害。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"引路蛾","words":["letter","name","delivery"],"tip":"退件原因写着“收件人拒绝伸手”。目击者说他当时正在游泳。","type":"地方怪","phase":"新增设计","levels":[1,1,4],"ally":"crab","pilot":false},{"id":"M31","name":"理货八爪鱼","zone":"旧港","role":"按签追击","hp":32,"look":"左右四对短腕各攥一截粉笔，头顶夹着两张锯齿货签。","field":"木桩上有一串正字。它每经过一根桩，就在原处添一笔。","a":"串单，10 秒打 10。给同伴挂签，独处挂自己。主攻命中带签者，八爪鱼另失 6 血并撕签。到时或目标死亡即摘签。","b":"复点，8 秒打 9。若刚才被撕签，改打 5。","counter":"先打带签的，顺手伤到八爪鱼，还能压低下一击。","pool":"引路蛾","words":["list","order","box"],"tip":"它坚称数了八遍。其实是八只手各数了一遍。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"crab","pilot":true},{"id":"M32","name":"候泊獭","zone":"旧港","role":"截频脱缆","hp":36,"look":"两条粗缆交叉盘在背上，扁尾末端拖着一枚小锚。","field":"锚链从岸边一直拖进浅水。它围着空泊位打转，听见汽笛就往后退。","a":"绞缆，12 秒打 19。截频除了正常延时，还会绷断缆绳使獭失去 10 血，每条限一次。","b":"甩尾，9 秒打 8。锚已收回，截频只保留原有效果。","counter":"两能截频换时间和反伤。若只差一击，轻击更省。","pool":"潮壳蟹","words":["anchor","rope","delay"],"tip":"它报的 ETA 一向很准。至于 ETB，得等前面那只先把锚拔出来。","type":"地方怪","phase":"新增设计","levels":[3,1,2],"ally":"crab","pilot":false},{"id":"R01","name":"叼签鸥","zone":"旧港","role":"跟踪货签","hp":32,"look":"喙边挂一张打孔货签，飞低时露出封印。","field":"跟随它找到货运单，也可主动挑战。先看货签去向再决定。","a":"衔签，10 秒后得 8 甲。","b":"俯啄，9 秒打 11。","counter":"跟随不必开战。若挑战，先抢伤害，或等它得甲再破甲。","pool":"潮壳蟹","words":["ship","trade","check"],"tip":"单子在飞，货还在等。","type":"游荡怪","phase":"已有模型","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X06","name":"空箱蜗牛","zone":"旧港","role":"先验空箱","hp":32,"look":"背着一只四角带锁的空货箱。两根触角各挂一条封志。","field":"在空箱区查看一行持续增加的毛重，再选「复磅」。它把头缩回箱子，磅单立即多出一条收货人签名。","a":"申报空箱，10 秒后获得 16 甲。主目标轻击一次就能敲出回声，查验成功改得 0 甲。","b":"补单，9 秒打 12。若上次查验成功，箱门反弹，本招改打 6 且它自己失去 6 血。","counter":"先花 1 能敲箱。即使过载也能打穿，敲箱则连下一招也变轻。","pool":"潮壳蟹","words":["ship","check","weigh"],"tip":"收货人写着「本人」。签收后，它连箱一起走了。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E06","name":"骑缝鹈鹕","zone":"旧港","role":"交替用招","hp":56,"look":"上下喙各嵌半枚红章，合嘴时正好印在鼓起的单据袋上。","field":"废磅房门前铺满对折的空白运单。它守在废轨末端，不占仓门和移箱机。","a":"收单 11 秒打 10。记下本招内前两次成功施放的技能，两个图标并排显示。","b":"退单 11 秒打 14。若两个图标相同，开招时另获 10 甲，空栏不算重复。余甲在出手前清除。","counter":"轻击后接盾，或只用一次过载。若已经重复出招，等甲过期再打也行。","pool":"潮壳蟹","words":["cargo","port","load"],"tip":"退单理由是两页骑缝章没对齐。经查，盖章时它打了个嗝。","type":"支路精英","phase":"新增设计","levels":[3,2,2],"ally":null,"pilot":false},{"id":"L06","name":"压舱巨螯","zone":"旧港","role":"空载与满载","hp":82,"look":"双钳各挂一个深水吊斗，左斗刻空圈，右斗刻三条横线。","field":"两道吊索围着一口干船坞。选「卸钩」看它捞回沉物，选「试吊」挑战它。","a":"一阶段空箱 10 秒打 10，每剩 1 能它得 4 甲，最多 12。再放吊钩，10 秒打 14。","b":"半血后重箱 12 秒打 15。玩家存活且结算时至少有 3 能，配重砸它自己 16 血。再放甩钩，9 秒打 12。","counter":"先花空，后留三。换相时吊斗翻面，空圈换成三条横线，提前告诉你下一条规则。","pool":"潮壳蟹","words":["ship","balance","weigh"],"tip":"全港都在等它卸完最后一箱。箱子底下坐着它自己。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M07","name":"棱镜貂","zone":"晶辉洞","role":"小额过载","hp":32,"look":"尾尖三枚晶片合拢，投出长短不同的光束。","field":"地上三条短光带会一起转向，尾尖才是光源。","a":"聚光，11 秒打 14。首个以貂为主目标的过载消耗 3／4／5 能时，额外打 10／5／0。","b":"尾扫，8 秒打 8。","counter":"三能过载能打到基础 40。先看剩余血量，再决定要不要继续攒。","pool":"引路蛾","words":["mirror","shine","bright"],"tip":"越贵的光越不打折。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moss","pilot":false},{"id":"M33","name":"裂谱蝠","zone":"晶辉洞","role":"轻击引爆","hp":35,"look":"两翼外缘像断开的彩窗，胸前嵌着一条细长的亮缝。","field":"洞顶有一束细光反复开合。每次翅膀张开，石壁上就多一条短暂的裂纹。","a":"展翼，11 秒打 15。轻击点亮胸缝，随后过载额外打 9。两次都须主攻蝠，每条限一次。","b":"倒挂，9 秒打 8。双翼合拢，清除未用的亮缝。","counter":"有四能先轻击再过载，基础合计 47。能量紧张就先挡展翼。","pool":"引路蛾","words":["wing","light","flash"],"tip":"白天倒挂，夜里也倒挂。倒影看着倒是一直站得很直。","type":"地方怪","phase":"新增设计","levels":[1,1,2],"ally":"moss","pilot":false},{"id":"M34","name":"照壁獐","zone":"晶辉洞","role":"镜面卸力","hp":30,"look":"额前长着一面椭圆银镜，耳后两片暗色绒毛像一对收拢的帘子。","field":"先在洞壁看见跑动的白斑，再低头找它。它总贴着反光井外沿走。","a":"照面，10 秒打 12。镜面抵消首次所受攻击的至多 10 点伤害后碎裂，到时也消失。","b":"低头撞，10 秒打 13。镜面朝下，本条内攻击不受削减。","counter":"别拿过载试镜。用一次轻击碎镜，或先挡住照面，等它低头再出手。","pool":"引路蛾","words":["mirror","reflection","bright"],"tip":"照镜子时它不怕陌生人，怕的是陌生人也有一面镜子。","type":"地方怪","phase":"新增设计","levels":[1,3,1],"ally":"moss","pilot":false},{"id":"M35","name":"补棱蚌","zone":"晶辉洞","role":"截断修补","hp":28,"look":"蚌壳边缘缺了一角，一圈小晶片像针脚般沿着缺口转动。","field":"地上有一串刚补好的亮石。顺着新鲜的接缝找，能看到它拖着晶片爬行。","a":"补棱，9 秒打 7，另给开招时的同伴回 8 血，独处修自己，不超上限。截频或受护者倒下可取消恢复。","b":"抛片，9 秒打 11，此时没有修补效果。","counter":"先打脆弱的蚌或抢杀受护者。来不及击杀就用截频。","pool":"潮壳蟹","words":["crystal","shape","help"],"tip":"考察队在洞口留下一块拼图。第二天，所有缺口都被补成了实心。","type":"地方怪","phase":"新增设计","levels":[3,1,1],"ally":"moss","pilot":false},{"id":"M36","name":"藏辉鼹","zone":"晶辉洞","role":"调整奇偶","hp":33,"look":"长鼻前架着两排透镜，一边少了一格，光点总是成对挪动。","field":"泥堆上总有两列成对的小孔，最后一颗发亮的石子被它单独衔在嘴里。","a":"对光，11 秒后按剩余充能结算。偶数含零打 16，奇数打 6。伤害预告实时更新。","b":"钻岩，9 秒打 10，不检查充能。","counter":"两能时花一点举盾，恰好剩一能。等快出手时再定，举盾也会改变奇偶。","pool":"引路蛾","words":["pair","dark","shine"],"tip":"矿工怀疑它偷了一颗宝石。它说自己只是把单数藏起来了。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moss","pilot":true},{"id":"R08","name":"描棱盲鳗","zone":"晶辉洞","role":"触读刻纹","hp":32,"look":"额前两根晶须像描针，背鳍能拱成圆、三角和菱形。","field":"循岩壁的细亮划痕找到它。选择已点亮的柱座，它会用背鳍描出该柱当前形状，并在地面留下一道同形光斑。","a":"扫须 9 秒打 10。若期间没有发动主动攻击，晶须便收回洞中。","b":"折返 10 秒打 14。晶须收回时改为打 8，结算后重新伸出。","counter":"可以守住第一击再过载。若有把握一击结束，直接进攻也无妨。","pool":"引路蛾","words":["shine","notice","bright"],"tip":"采光井里唯一不怕眩光的向导，每晚都要摸黑检查灯有没有关。","type":"游荡怪","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X07","name":"低配水晶兽","zone":"晶辉洞","role":"关掉反光","hp":30,"look":"身体只有几块大晶面，周围却漂着一整圈复杂的假倒影。","field":"在观景石上选「闭一只眼」。倒影全部消失，只剩六个面的小兽。此选项与真实画质设置无关。","a":"全开，11 秒打 16。第一次受到截频或主目标过载时，镜面全部熄灭，伤害降为 6。","b":"省电，10 秒打 8。镜面熄灭时它额外失去 6 血，然后恢复反光。","counter":"两能截频可以同时争取时间和关闭镜面。三能过载也能关镜，剩余生命不超过 30 时基础伤害就足够收尾。","pool":"引路蛾","words":["mirror","picture","light"],"tip":"它坚称自己有一万根毛。开了倒影确实有。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E07","name":"倒刻螳","zone":"晶辉洞","role":"反向破镜","hp":50,"look":"双镰内侧一面凹、一面凸，合拢时拼成倒置的菱形镜。","field":"采光井旁的盲巷有成对划痕。它用镰背磨平碎晶，遇光就朝石壁转身。","a":"取样 12 秒打 9。记下第一记主攻的轻重类型，之后不覆盖。","b":"翻刻 12 秒打 18。用另一类型主攻击中降至 8，未取样则打 12。","counter":"翻刻时用相反类型破解。轻击或 1–2 费直击法术算轻型，过载或 3–5 费直击法术算重型。只看主目标，纯持续和辅助不取样。","pool":"引路蛾","words":["mirror","reflection","remember"],"tip":"它抄得很像，直到第一次听写。整行字得从纸背面看。","type":"支路精英","phase":"新增设计","levels":[1,3,1],"ally":null,"pilot":false},{"id":"L07","name":"折光廊蛇","zone":"晶辉洞","role":"校准过载","hp":78,"look":"七段透明躯体在洞顶首尾相接，头部是唯一没有倒影的晶蛇。","field":"循着没有倒影的缺口绕至井后。转开遮镜板看蜕皮，合拢两片镜才挑战。","a":"一阶段窄光 12 秒打 14。首个主目标过载实耗 3 能时，蛇额外失去 12 血。接着扫镜 9 秒打 10。","b":"半血后宽光 14 秒打 20。读条中首次到达 5 能便裂镜，伤害降至 6，入招已满也生效。随后卷尾 10 秒打 12。","counter":"晶节亮三格时直接过载，亮五格时先攒满再花。错过窗口仍可照常举盾。","pool":"引路蛾","words":["mirror","bright","shine"],"tip":"测量员给它量过三次身长，三次都走回了原点。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"M08","name":"鼓炉蟾","zone":"灰烬炉","role":"破甲降温","hp":32,"look":"风箱喉囊鼓起，两扇炉门咬合，门缝透出火光。","field":"泵房旁的灰随它一呼一吸向两边分开。","a":"鼓炉，起手得 12 甲，12 秒打 20。全部破甲后此招降为 8。","b":"喷灰，9 秒打 9。","counter":"用截频破甲并延时，或两次轻击拆门。读条上的伤害会随之下降。","pool":"引路蛾","words":["door","red","open"],"tip":"请勿投喂木炭。上次投喂以后，整个班组提前下班了。","type":"地方怪","phase":"已有模型","levels":[1,1,1],"ally":"moth","pilot":false},{"id":"M37","name":"焦壳蜈蚣","zone":"灰烬炉","role":"抢压半血","hp":36,"look":"身子卷成半圈，前半截通红，后半截挂着焦黑的散热鳍。","field":"炉台外有两列细密爪印，爪印间的焦痕在转弯处突然中断。","a":"连炉，10 秒打 18。生命一降至一半或以下，本招降为 6，入招时已过线也生效。","b":"甩节，8 秒打 10。尾节独立发热，不受半血影响。","counter":"争取把它压到血条中线以下。高血量时三能过载比两次轻击更容易过线。","pool":"苔团","words":["burn","heat","line"],"tip":"炉工给每节甲都编了号。刚编到一半，前面几节已经下班了。","type":"地方怪","phase":"新增设计","levels":[1,1,1],"ally":"moth","pilot":false},{"id":"M38","name":"扇灰龟","zone":"灰烬炉","role":"余盾反击","hp":34,"look":"龟壳像一把摊开的折扇，扇骨之间夹着薄薄的白灰。","field":"地上出现扇形无灰区。它把灰扫成一堆，转身时又全吹了回去。","a":"扬灰，9 秒打 8。全挡时记下撞击后的余盾值，最多 8 点。","b":"拍壳，10 秒打 14。首次主目标轻击龟时加上余盾记录，用后或读条结束时清空。","counter":"全挡扬灰后，两盾剩余总量加到下次轻击，最多 8 点。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["dust","protect","stone"],"tip":"值班牌上写着“今日已除灰”。翻到背面，写着“明天还得来”。","type":"地方怪","phase":"新增设计","levels":[2,1,1],"ally":"moth","pilot":false},{"id":"M39","name":"送炭鼬","zone":"灰烬炉","role":"追炭换靶","hp":30,"look":"背着漏火的小炭篓，长尾卷住一块方炭，尾尖泛着橙光。","field":"沿路的炭粒忽明忽暗。遇到同伴，它就把尾巴上的方炭递过去。","a":"递炭，10 秒打 12。鼬先持炭。主攻命中持炭者额外打 4 并传炭给同伴，最多两次。只剩一敌时炭归它。","b":"空篓，9 秒打 9。收回方炭，下轮从鼬开始。","counter":"主攻持炭者加 4，最多传两次。直击法术只加主目标首段，溅射、纯持续和召唤不传炭。","pool":"引路蛾","words":["carry","flame","spark"],"tip":"筐底的洞是故意留的。送完炭，它得跟着火星找回家的路。","type":"地方怪","phase":"新增设计","levels":[1,2,3],"ally":"moth","pilot":true},{"id":"M40","name":"汽阀钳虫","zone":"灰烬炉","role":"混用技能","hp":35,"look":"两钳像两把活动扳手，头顶三根长短不一的排汽管依次冒白气。","field":"泵房外传来三次排气声。它巡查废管，不碰机关手轮。","a":"憋压，13 秒打 20。每成功使用一种不同技能，打开一根汽管，基础伤害减 4，最多三根。","b":"夹击，8 秒打 9。三根汽管合拢，下一轮重新计数。","counter":"轻击再举盾即可降至 12。若还有余力，截频再降 4，重复技能不多算。","pool":"引路蛾","words":["steam","alarm","noisy"],"tip":"三根汽管分别负责泄压、报警，以及跟隔壁那只吵架。","type":"地方怪","phase":"新增设计","levels":[2,1,2],"ally":"moth","pilot":false},{"id":"R02","name":"拾炭貘","zone":"灰烬炉","role":"嗅探密室","hp":32,"look":"分节长鼻贴地，铲形鼻尖卷起一块蓝纹冷炭。","field":"稳定熔炉后跟着它找冷却密室。可以主动挑战。","a":"卷炭，11 秒打 14。","b":"伏地，8 秒回 6 血，满血时改用卷炭。","counter":"先办完炉区任务再跟随。若开战，在伏地读条内集中输出。","pool":"苔团","words":["cold","stone","heat"],"tip":"炉区唯一一个下班时鼻子比上班时更干净的。","type":"游荡怪","phase":"已有模型","levels":[1,1,1],"ally":null,"pilot":false},{"id":"X08","name":"返工火鸡","zone":"灰烬炉","role":"只补一次","hp":32,"look":"焦黑尾羽像一排烧过的火柴，嘴里叼一张写满修改意见的炭纸。","field":"烧废的工单旁有两道脚印。选「按第一版烧」，它掀开七层炉灰，第一版还热着。","a":"再改一点，10 秒打 10。记本条内成功使用的轻击次数，计数封顶 2。","b":"定稿，10 秒打 14。恰好轻击一次时它点头盖章，改为自己失去 10 血。","counter":"轻击一次就停，其他技能照用。计数到二也能正常打赢。","pool":"苔团","words":["change","chicken","paper"],"tip":"最后一版、最终版、真的最终版。它用第一版点了火。","type":"隐藏异闻","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"E08","name":"铸钉犀","zone":"灰烬炉","role":"借盾反铸","hp":60,"look":"角尖扁成铁砧，护颈一圈短铆钉，出手前钉帽逐个翘起。","field":"泵房后方的旧渣坑有圆钉压痕。它在坑底锻角，避开阀轮和升降台。","a":"试锤 10 秒打 14。记下护盾实际吸收的伤害，每挡 5 点就使一枚铆钉松动，最多两枚。","b":"撞砧 12 秒打 17。读条内首次轻击引爆所有松钉，每枚使这次轻击额外打 6。结算后清空松钉。","counter":"试锤每实挡 5 点松一枚钉，最多两枚。撞砧时首次轻击每枚多打 6。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"苔团","words":["stone","surface","thick"],"tip":"泵房的钉子一颗没少。少的是整扇门。","type":"支路精英","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"L08","name":"熄火总管","zone":"灰烬炉","role":"先破后护","hp":86,"look":"巨大六足炉兽，背部两扇风门，胸前挂着一只巴掌大的冷却壶。","field":"泵房后有一口向里吸灰的炉膛。合上风门可看它煮水，插入摇柄才开始试压。","a":"一阶段加压起手得 16 甲，13 秒打 20。读条结束前主动破甲降为 8。接着排渣 9 秒打 10。","b":"半血后冷却 10 秒打 12，按实际挡伤每满 5 点开一扇风门，最多两扇。再过热 13 秒打 22，每开一扇减 7。","counter":"先破甲。下半冷却每实挡 5 点开一扇风门，最多两扇，每扇让过热减 7。普通盾和法盾合计挡伤，减伤不算格挡。","pool":"引路蛾","words":["open","door","degree"],"tip":"它把全厂最后一点余热拿来烧水，茶叶忘带了。","type":"群系领主","phase":"新增设计","levels":[1,1,1],"ally":null,"pilot":false},{"id":"moss","name":"苔团","zone":"全境","role":"压制回复","hp":32,"look":"草皮裹着一团会滚动的软泥，停下时顶出一朵小伞菌。","field":"顺着湿石上被擦净的半圆找它。碰到树根会抖掉一圈泥。","a":"滚动，9 秒打 10。","b":"晒太阳，7 秒回 6 血。满血改用滚动。","counter":"先打出一轮伤害。遇到回复条，算好能否在它回血前收掉。","pool":"苔团","words":["soft","green","grow"],"tip":"研究员给它翻了个面。三天后，两面都长好了。","type":"共通怪","phase":"原有敌人","levels":[1,1,1],"ally":null,"pilot":false},{"id":"crab","name":"潮壳蟹","zone":"全境","role":"抢在增甲前","hp":32,"look":"侧身走，壳沿一排浮盐。收足时顶壳像扣紧的锅盖。","field":"浅水边一对平行脚印忽然横拐，方向正好与壳上的箭头相反。","a":"砸壳，8 秒打 18。","b":"缩壳，6 秒得 10 甲。","counter":"砸壳将落时举盾。若它缩壳，优先抢杀或等出甲后再截频。","pool":"潮壳蟹","words":["beach","salt","sea"],"tip":"横着走很省事，只有过闸时需要解释。","type":"共通怪","phase":"原有敌人","levels":[1,1,1],"ally":null,"pilot":false},{"id":"moth","name":"引路蛾","zone":"全境","role":"提前花能","hp":32,"look":"宽翅合拢像一盏提灯，振翅时露出明亮眼斑。","field":"雾线内有一段发亮粉尘，翅膀每次张开都会把痕迹吹散。","a":"振翅，8 秒打 9。","b":"闪光，10 秒吸走 1 能。起手时玩家无能量则用振翅。","counter":"看见闪光就安排花能，结算前用光可避免损失。","pool":"引路蛾","words":["light","wing","guide"],"tip":"它也迷路了。只是它自带照明。","type":"共通怪","phase":"原有敌人","levels":[1,1,1],"ally":null,"pilot":false},{"id":"boss","name":"铁闸蟹","zone":"主线","role":"半血留盾","hp":72,"look":"闸板横在双钳之间，背甲有一道半高水位刻线。","field":"第 6 次驱雾守关。锚链松动时，先看它还有多少血。","a":"横扫，9 秒打 10。","b":"落锚，12 秒打 18。首次跌至半血或以下，下一次选招必定落锚。","counter":"跨过半血前留出举盾所需的 1 能。当前读条继续原样结算。","pool":"三池合并","words":["guard","gate","strong"],"tip":"闸门是它的。钥匙也是。","type":"主线首领","phase":"原有敌人","levels":[1,1,1],"ally":null,"pilot":false},{"id":"hawks","name":"双生风隼","zone":"主线","role":"同步压血","hp":50,"look":"两道相反方向的翼纹，各有独立血条。基础生命为每只 50。","field":"第 12 次驱雾守关。同一地图目标进入双隼战，第二只首招晚 5 秒。","a":"风刃，双隼在场时每只读 12 秒打 9。","b":"疾风连斩，只剩一只时从下次起手改为 10 秒打 12。","counter":"可先压低两只血量再接连收掉，或迅速减员以减少同时读条。","pool":"苔团＋引路蛾","words":["bird","pair","sky"],"tip":"调查表只有一格姓名。两只坚持分开签。","type":"主线首领","phase":"原有敌人","levels":[1,1,1],"ally":null,"pilot":false},{"id":"B03","name":"熔炉守卫","zone":"主线","role":"破甲熄火","hp":160,"look":"腹部是可抽出的窑封，两侧各伸出一只长柄铁掌。","field":"第 18 次驱雾守关。先在炉边看到一块重新烧红的封板。","a":"封窑 8 秒得 16 甲。热浪 10 秒和 11.5 秒各打 18，首响前破甲则各打 14。","b":"炉锤 8 秒打 32，随后重新封窑。","counter":"首响前打空护甲，同时削弱两次热浪。给紧随其后的炉锤留一次防御。","pool":"潮壳蟹","words":["temperature","tool","work"],"tip":"它有权停炉。没学过怎么下班。","type":"主线首领","phase":"主线守关","levels":[1,1,1],"ally":null,"pilot":false},{"id":"B04","name":"逆时钟匠","zone":"主线","role":"预排两招","hp":200,"look":"长短两只工具臂共用表盘，背后的小盘显示后续两招。","field":"第 24 次驱雾守关。路边两座报时器总比它快两拍。","a":"短针 8 秒打 22，长针 14 秒。首对长针打 24，此后长针打 40。","b":"以长短针为一组，提前显示后续两招。截频只延后读条，不重排。","counter":"走完首对后长针加重。长针相邻时，提前留出两次防御的充能。","pool":"引路蛾","words":["time","order","record"],"tip":"迟到时它会把表往前拨，方便下次再迟到。","type":"主线首领","phase":"主线守关","levels":[1,1,1],"ally":null,"pilot":false},{"id":"B05","name":"吞雾鲸","zone":"主线","role":"旧招回放","hp":250,"look":"背上竖起锚链、炉门和一排旧界碑，吸气时轮廓从雾里显现。","field":"第 30 次驱雾守关。入口留下前几次守关时见过的痕迹。","a":"换气 10 秒打 32，深潜 13 秒打 44。","b":"过半血后按顺序回放落锚 12 秒打 18、封窑 8 秒得 16 甲，不回满。","counter":"先为深潜留盾。回放封窑后破甲，随后恢复常规招式。","pool":"三池合并","words":["whale","fog","remember"],"tip":"哨站以为沿路立了三十块界碑。清点时少了一整排。","type":"主线首领","phase":"主线守关","levels":[1,1,1],"ally":null,"pilot":false}]};
window.FogFauna.byId=Object.fromEntries(window.FogFauna.entries.map(e=>[e.id,e]));
// 署名：Codex（OpenAI）｜2026-12-27｜同步引擎先注册的风鸢和驮钟鹿，战前与手记共用双盾说明。
// 旧版单文件包先执行名册，再同步注册 FogBeasts。脚本结束时补齐两个内置条目。
window.FogFauna.syncTips=function(beasts){
  for(const id of ['M05','E02'])if(beasts?.[id])beasts[id].tip=this.byId[id].counter
};
if(window.FogBeasts)window.FogFauna.syncTips(window.FogBeasts);
else Promise.resolve().then(()=>window.FogFauna.syncTips(window.FogBeasts));

// 署名：Codex（OpenAI）｜2026-12-27｜对齐技能分支主攻加值、镜面与双盾判定。
// 署名：Codex（OpenAI）｜2026-12-27｜只在主目标法术首段纳入本次印记加值后耗标，兼容未接入加值的调用方。
// 署名：Codex（OpenAI）｜2026-12-26｜照面先扣法术首段再计算斩杀，实际出手时才消耗一次镜面。
// 署名：Codex（OpenAI）｜2026-12-26｜法术只在选中目标直击时触发主攻标记，M09 与 M39 预览和结算共用判定，M10 与 M38 读取双盾余量。
// 署名：Codex（OpenAI）｜2026-12-26｜直接伤害法术可击中怪物标记，保留专属轻击和过载判定。
// 署名：Codex（OpenAI）｜2026-12-25｜八地 M09–M40 双招、连线、能量与反击结算。标记仅存目标下标，战斗可中途读档。
// 署名：Codex（OpenAI）｜2026-12-25｜区分哨站手册与试炼技能，潮汐使用群体命中规则。
(function(root){
'use strict';
const moves={
  M09:[['绷弦',10,14],['蹬枝',8,9]],
  M10:[['滚檐',9,9],['扫尾',9,12]],
  M11:[['补枝',10,0,'heal'],['挑刺',8,11]],
  M12:[['藏冬',12,15],['开仓',9,10]],
  M13:[['开潮',11,18],['磨钳',9,9]],
  M14:[['扣沙',8,8],['翻钟',11,14]],
  M15:[['绞缆',11,16],['抖帆',8,10]],
  M16:[['满袋',12,20],['空喙',8,8]],
  M17:[['拉坯',10,11],['烧定',9,12]],
  M18:[['顶梁',12,18],['回顶',9,14]],
  M19:[['递砖',9,0,'special'],['甩钩',9,10]],
  M20:[['憋灰',11,16],['掘土',8,9]],
  M21:[['合剪',13,17],['修芯',8,8]],
  M22:[['投光',8,9],['回照',9,12]],
  M23:[['串灯',10,12],['摆尾',8,10]],
  M24:[['兑油',12,13],['泼油',9,11]],
  M25:[['合剪',8,14],['磨镰',10,9]],
  M26:[['下坡冲',11,14],['翻身蹬',8,10]],
  M27:[['领唱',9,7],['啄风',9,10]],
  M28:[['鼓颊',12,15],['吐绒',8,8]],
  M29:[['收带',10,11],['弹盖',9,13]],
  M30:[['投递',9,10],['二次派送',10,16]],
  M31:[['串单',10,10],['复点',8,9]],
  M32:[['绞缆',12,19],['甩尾',9,8]],
  M33:[['展翼',11,15],['倒挂',9,8]],
  M34:[['照面',10,12],['低头撞',10,13]],
  M35:[['补棱',9,7],['抛片',9,11]],
  M36:[['对光',11,0],['钻岩',9,10]],
  M37:[['连炉',10,18],['甩节',8,10]],
  M38:[['扬灰',9,8],['拍壳',10,14]],
  M39:[['递炭',10,12],['空篓',9,9]],
  M40:[['憋压',13,20],['夹击',8,9]]
};
const local=b=>b.foes.find(e=>moves[e.kind]);
const main=(r,k)=>k===0||k===2&&(r.training||r.battle?.station?.kit)?.attack!=='tide';
const setDamage=(m,n)=>{m.damage=Math.round(n*m.scale)};
const lose=(e,n)=>{const loss=Math.min(e.hp,n);e.hp-=loss;return loss};
const addArmor=(b,e,n)=>{
  const gain=root.FogGear?.newArmor?.(b,e,n)??n;
  e.armor+=gain;return gain
};
function partner(b,i){
  const other=b.foes.findIndex((f,j)=>i!==j&&f.hp>0);
  return other<0?i:other
}
function choose(b,e){
  if(e.turn%2)return;
  const last=e.intent;
  switch(e.kind){
    case 'M18':if(last.broken)return ['回顶',9,5];break;
    case 'M22':if(last.reverse)return ['回照',9,0,'special'];break;
    case 'M30':if(last.signed)return ['整理回执',10,0,'special'];break;
    case 'M31':if(last.torn)return ['复点',8,5];break;
    case 'M38':e.savedShield=last.savedShield||0;break;
  }
}
function intent(b,e,m,i){
  if(e.turn%2===0){
    if(e.kind==='M38'){m.savedShield=e.savedShield;delete e.savedShield}
    return
  }
  switch(e.kind){
    case 'M11':case 'M15':case 'M19':case 'M23':case 'M27':case 'M31':case 'M35':
      m.mark=partner(b,i);
      if(e.kind==='M11'){m.healTarget=m.mark;m.heal=8}
      break;
    case 'M20':m.paid=0;break;
    case 'M39':m.mark=i;m.passes=0;break;
    case 'M40':m.valves=[];break;
  }
  update(b,e)
}
// 半血、满能、挂签对象的变化来自任何一次结算。额外伤害只在主攻处触发。
function update(b,e){
  if(!e||e.turn%2===0)return;
  const m=e.intent;
  if(m.mark!=null&&b.foes[m.mark].hp<=0){
    if(e.kind==='M39')m.mark=b.foes.findIndex(f=>f.hp>0);
    else{
      if(e.kind==='M15')setDamage(m,6);
      delete m.mark
    }
  }
  switch(e.kind){
    case 'M13':case 'M37':
      if(e.hp<=e.max/2)setDamage(m,6);
      break;
    case 'M28':
      if(!m.delayed&&b.charge>=5){m.delayed=true;e.left+=5;m.duration+=5}
      break;
    case 'M36':setDamage(m,b.charge%2?6:16);break;
  }
}
function check(r,b){
  const e=local(b);
  if(e?.left>0&&e.hp>0)update(b,e)
}
function answer(r,b,ok,full){
  const e=local(b);
  if(e?.kind==='M12'&&e.hp>0&&e.turn%2&&ok&&full&&!e.storedOnce){
    e.storedOnce=true;e.stashed=true
  }
}
function hasPrimary(plan,target){
  return (plan?.counterType==='light'||plan?.counterType==='heavy')&&
    (plan.target==null||plan.target===target)
}
function markBonus(b,e,target){
  if(!e||e.hp<=0||e.turn%2!==1||!(b.foes[target]?.hp>0))return 0;
  const m=e.intent;
  if(e.kind==='M09'&&e===b.foes[target]&&!m.used)return 8;
  if(e.kind==='M39'&&m.mark===target&&m.passes<2)return 4;
  return 0
}
function spellBonus(b,target,plan){
  return hasPrimary(plan,target)?markBonus(b,local(b),target):0
}
// 法术的 planCast 将本次额外伤害按「被命中者编号 + main」写入 procs。
// 传炭后被命中者可能是同伴。仅有动作号、攻击标签或持续伤害时均不消耗。
function paidMark(b,e,k,target,plan){
  const bonus=markBonus(b,e,target);
  if(!bonus)return false;
  if(k===0||k===2)return true;
  return plan?.mainHits?.[0]>0&&plan.procs?.some(x=>
    x.source===b.foes[target].kind&&x.effect==='main'&&x.value===bonus)
}
function preview(r,b,p,used,kit){
  const e=local(b);
  if(!e)return;
  const m=e.intent,burst=kit.attack.name!=='潮汐';
  const bonus=markBonus(b,e,b.target);
  if(bonus){p.light+=bonus;if(burst)p.overload+=bonus}
  if(b.foes[b.target]!==e||e.hp<=0)return;
  if(e.turn%2===0){
    if(e.kind==='M38')p.light+=m.savedShield||0;
    return
  }
  switch(e.kind){
    case 'M17':p.light+=4;break;
    case 'M21':case 'M33':
      if(m.lit&&!m.used&&burst)p.overload+=e.kind==='M21'?8:9;
      break;
    case 'M24':if(!m.used)p.light+=3*Math.min(3,Math.max(0,b.charge-kit.costs[0]));break;
    case 'M25':if(m.lit&&!m.used)p.light+=8;break;
  }
}
const mirror=e=>e.kind==='M34'&&e.turn%2&&!e.intent.used;
function spellMirror(b,plan){
  if(plan.mainHits[0]>0&&mirror(b.foes[plan.target])){
    plan.mirrorAbsorb=Math.min(10,plan.mainHits[0]);
    plan.mainHits[0]-=plan.mirrorAbsorb
  }
}
function finishPreview(r,b,p){
  if(mirror(b.foes[b.target])){
    if((r.training||b.station?.kit)?.attack==='tide')p.tideOther=p.overload;
    p.light=Math.max(0,p.light-10);
    p.overload=Math.max(0,p.overload-10)
  }
}
function beforeStrike(b,e,amount){
  // 非主攻的溅射、遗物反击等也会碎镜，但不触发主攻印记。
  if(mirror(e)&&amount>0){e.intent.used=true;return Math.max(0,amount-10)}
}
function afterStrike(b,e,hpBefore){
  if(e.kind==='M29'&&e.turn%2&&!e.intent.used&&e.hp>0&&e.hp<hpBefore){
    e.intent.used=true;addArmor(b,e,8)
  }
}
function beforeCast(r,b,k,target,p,used){
  const e=local(b);
  if(!e)return;
  const m=e.intent,attack=main(r,k)||(k>=5&&k<=7&&hasPrimary(p,target)),self=b.foes[target]===e;
  // 主目标镜面已在最终数值预览中扣除。此处只消耗一次碎镜机会。
  if(self&&mirror(e)&&(k===0||k===2||p?.mirrorAbsorb))m.used=true;
  if(e.kind==='M39'&&attack&&paidMark(b,e,k,target,p)){
    if(++m.passes===2)delete m.mark;
    else m.mark=partner(b,target)
  }
  if(e.hp<=0)return;
  if(e.turn%2===0){
    if(e.kind==='M38'&&self&&k===0)m.savedShield=0;
    return
  }
  if(attack&&m.mark===target){
    if(e.kind==='M15'){delete m.mark;setDamage(m,6)}
    if(e.kind==='M27')delete m.mark;
    if(e.kind==='M23'||e.kind==='M31'){
      m.linkLoss=e.kind==='M31'?6:self?4:8;
      if(e.kind==='M31')m.torn=true;
      delete m.mark
    }
  }
  switch(e.kind){
    case 'M09':if(attack&&paidMark(b,e,k,target,p))m.used=true;break;
    case 'M20':m.paid+=used;if(m.paid===2)setDamage(m,4);break;
    case 'M21':case 'M33':
      if(self&&k===0)m.lit=true;
      if(self&&attack&&k===2&&m.lit)m.used=true;
      break;
    case 'M24':if(self&&k===0)m.used=true;break;
    case 'M25':
      if(self&&k===0&&m.lit)m.used=true;
      m.lit=self&&k===0;
      break;
    case 'M40':
      if(m.valves.length<3&&!m.valves.includes(k)){m.valves.push(k);setDamage(m,20-4*m.valves.length)}
      break;
  }
}
function afterCast(r,b,k,target,p,used){
  const e=local(b);
  if(!e)return;
  const m=e.intent;
  if(m.linkLoss){lose(e,m.linkLoss);delete m.linkLoss}
  // 逆风长弓还能截频副目标。只认真实消耗的本轮截频机会。
  if(e.turn%2&&k===4&&e.jamTurn===e.turn&&!m.used){
    if(e.kind==='M16')setDamage(m,5);
    if(e.kind==='M35')delete m.mark;
    if(e.kind==='M32'){m.used=true;lose(e,10)}
  }
  if(e.kind==='M12'&&e.turn%2===0&&e.stashed&&used>0){
    e.stashed=false;b.charge=Math.min(5,b.charge+1)
  }
}
function beforeMove(r,b,e){
  if(e.kind==='M36')update(b,e)
}
function afterMove(r,b,e,m,i,blocked){
  if(!moves[e.kind])return;
  const full=m.damage>0&&blocked===m.damage;
  const remaining=full?Math.min(8,(b.shield||0)+(b.magic?.barrier||0)):0;
  if(e.turn%2===0){
    if(e.kind==='M12')e.stashed=false;
    if(e.kind==='M22'&&m.effect==='special')return '反照自损 '+lose(e,8);
    if(e.kind==='M30'&&m.effect==='special')return '回执已签收';
    return
  }
  const recipient=b.foes[m.mark];
  switch(e.kind){
    case 'M10':if(remaining)return '余盾反弹 '+lose(e,remaining);break;
    case 'M11':return m.healed!=null?'回复 '+m.healed:'补枝落空';
    case 'M35':
      if(!recipient?.hp)return '修补取消';
      const gain=Math.min(8,recipient.max-recipient.hp);
      m.healTarget=m.mark;m.healed=gain;recipient.hp+=gain;
      return '回复 '+gain;
    case 'M14':if(!full)return '护甲 +'+addArmor(b,e,10);break;
    case 'M18':m.broken=blocked>=10;if(m.broken)return '断角';break;
    case 'M19':case 'M27':
      if(!recipient?.hp)return '未获加成';
      recipient.nextBuff=e.kind==='M19'?5:4;
      return '下次攻击 +'+recipient.nextBuff;
    case 'M22':m.reverse=full;if(full)return '回照反向';break;
    case 'M26':if(blocked)return '撞盾自损 '+lose(e,Math.min(8,blocked));break;
    case 'M30':m.signed=full;if(full)return '签收成功';break;
    case 'M38':m.savedShield=remaining;if(m.savedShield)return '轻击 +'+m.savedShield;break;
  }
}
function label(b,e,m){
  const hit=m.damage+' 伤',marked=b.foes[m.mark],who=marked===e?'自己':
    ({moss:'苔团',moth:'引路蛾',crab:'潮壳蟹'})[marked?.kind];
  if(e.turn%2===0){
    if(e.kind==='M12'&&e.stashed)return hit+' · 花能返 1';
    if(e.kind==='M22'&&m.effect==='special')return '反向 · 自损 8';
    if(e.kind==='M30'&&m.effect==='special')return '已签收 · 0 伤';
    if(e.kind==='M38'&&m.savedShield)return hit+' · 轻击 +'+m.savedShield;
    return
  }
  switch(e.kind){
    case 'M09':if(!m.used)return hit+' · 果壳 +8';break;
    case 'M10':return hit+' · 全挡反弹';
    case 'M11':return who?who+' 回复 8':'目标已倒下';
    case 'M12':return hit+(e.stashed?' · 已存 1':e.storedOnce?'':' · 可存溢能');
    case 'M14':return hit+' · 未全挡 +10甲';
    case 'M15':return hit+(who?' · 系住'+who:' · 已松索');
    case 'M16':if(e.jamTurn!==e.turn)return hit+' · 可截频';break;
    case 'M17':return hit+' · 轻击 +4';
    case 'M18':return hit+' · 挡10断角';
    case 'M19':return who?who+' 下击 +5':'递砖落空';
    case 'M20':return hit+' · 实耗 '+m.paid;
    case 'M21':case 'M33':if(!m.used)return hit+(m.lit?' · 过载增伤':' · 轻击点亮');break;
    case 'M23':return hit+(who?' · 连'+who+' −'+(marked===e?4:8):' · 断线');
    case 'M24':if(!m.used)return hit+' · 可兑油';break;
    case 'M25':if(!m.used)return hit+(m.lit?' · 轻击 +8':' · 连击 0/2');break;
    case 'M26':return hit+' · 撞盾反伤';
    case 'M27':return hit+(who?' · '+who+' 下击 +4':' · 领唱中断');
    case 'M28':return hit+(m.delayed?' · 已漏气':' · 满能延时');
    case 'M29':if(!m.used)return hit+' · 受击 +8甲';break;
    case 'M30':return hit+' · 全挡签收';
    case 'M31':return hit+(who?' · 签挂'+who+' −6':m.torn?' · 已撕签':' · 摘签');
    case 'M32':if(!m.used)return hit+' · 截频 −10';break;
    case 'M34':if(!m.used)return hit+' · 镜面挡10';break;
    case 'M35':return hit+(who?' · '+who+' 回8':' · 取消修补');
    case 'M36':return hit+(b.charge%2?' · 奇数能':' · 偶数能');
    case 'M38':return hit+' · 全挡存余盾';
    case 'M39':if(who)return hit+' · 炭在'+who+' +4';break;
    case 'M40':return hit+' · 已开 '+m.valves.length+'/3';
  }
}
root.FogLocalMoves={moves,choose,intent,check,answer,preview,spellBonus,spellMirror,finishPreview,beforeStrike,afterStrike,beforeCast,afterCast,beforeMove,afterMove,label};
})(typeof window==='undefined'?globalThis:window);

// 署名：Codex（OpenAI）｜2026-12-27｜潮汐触发扫须和已读但不取轻重样本，错靶施法不计入怪物反制。
// 署名：Codex（OpenAI）｜2026-12-27｜同步主线的直击费用回退、错靶过滤及合灯去重。
// 署名：Codex（OpenAI）｜2026-12-27｜对齐技能分支轻重取样、旧样本迁移和合灯反馈。
// 署名：Codex（OpenAI）｜2026-12-27｜限定即时主攻与费用回退，缺失样本安全降级，法盾折灯每条只触发一次。
// 署名：Codex（OpenAI）｜2026-12-26｜轻重取样与动作号分离，兼容旧法术编号和纯持续攻击，合灯识别有效法盾。
// 署名：Codex（OpenAI）｜2026-12-26｜怪物辨认法术攻击和重复出手，收单显示实际栏位。
// 署名：Codex（OpenAI）｜2026-12-25｜新增六种游荡、六种精英、八种异闻与八位两阶段群系领主的招式及战斗提示。
// 署名：Codex（OpenAI）｜2026-12-25｜区分哨站手册与试炼技能，潮汐使用群体命中规则。
(function(root){
'use strict';
// 每两招一组。领主的后两招只在第二阶段使用。数字均为基础值，由引擎统一处理难度与成长。
const moves={
 R03:[['甩露',9,8],['弹珠',10,13]],
 R04:[['泼墨',10,9],['描边',11,12]],
 R05:[['滚印',11,13],['合瓦',9,8]],
 R06:[['点水',8,7],['合灯',11,14]],
 R07:[['滑草',8,8],['甩袖',9,12]],
 R08:[['扫须',9,10],['折返',10,14]],
 E03:[['拖潮',12,10],['压浪',10,20]],
 E04:[['掀帘',10,11],['落剪',9,9]],
 E05:[['抢风',9,8],['撞桅',10,20]],
 E06:[['收单',11,10],['退单',11,14]],
 E07:[['取样',12,9],['翻刻',12,18]],
 E08:[['试锤',10,14],['撞砧',12,17]],
 X01:[['已读',9,8],['回信',10,12]],
 X02:[['打捞',10,10],['收网',8,0,'armor']],
 X03:[['留痕',11,8],['撤回',9,8]],
 X04:[['亮灯',9,10],['散场',10,14]],
 X05:[['打卡',8,8],['摸鱼',12,0,'heal']],
 X06:[['申报空箱',10,0,'armor'],['补单',9,12]],
 X07:[['全开',11,16],['省电',10,8]],
 X08:[['再改一点',10,10],['定稿',10,14]],
 L01:[['双槌',12,20],['回声',9,10],['齐鸣',10,8],['余震',12,18]],
 L02:[['涨潮',10,14],['退潮',9,9],['退礁',8,0,'armor'],['回涌',11,9]],
 L03:[['塑形',12,12],['上釉',9,0,'armor'],['反烧',12,20],['摔碗',9,10]],
 L04:[['引渡',11,14],['过河',9,10],['双向渡',12,16],['归岸',10,14]],
 L05:[['低飞',9,9],['尾浪',10,16],['逆风',12,18],['顺风',8,14]],
 L06:[['空箱',10,10],['吊钩',10,14],['重箱',12,15],['甩钩',9,12]],
 L07:[['窄光',12,14],['扫镜',9,10],['宽光',14,20],['卷尾',10,12]],
 L08:[['加压',13,20],['排渣',9,10],['冷却',10,12],['过热',13,22]]
};
const scaled=(m,n)=>Math.round(n*m.scale);
const pairs=t=>Math.min(2,Math.floor((t.spent||0)/2));
const plates=b=>4*Math.min(3,b.charge);
const armor=(b,e,n,peek=false)=>root.FogGear?.newArmor?.(b,e,n,peek)??n;
const lord=e=>moves[e.kind]?.length===4;
const damageSelf=(e,n)=>{e.hp=Math.max(0,e.hp-n)};

// 保留 0/2 的旧样本格式。5–7 只用于收单等动作轨迹，不能直接用于轻重比较。
function sampleCode(type){
  return type==='light'?0:type==='heavy'?2:null
}
function sampleOf(b,raw){
  if(raw===0||raw===2)return raw;
  if(![5,6,7].includes(raw))return null;
  const id=b.arts?.ids?.[raw-3];
  if(!id)return null;
  if(root.FogSpells?.legacyType)return sampleCode(root.FogSpells.legacyType(id));
  const s=root.FogArts?.byId?.[id];
  return s?.spell?directSample(s.fx,s.mana):null
}
function directSample(fx,cost){
  if(!(fx?.hit>0||fx?.all>0)||!Number.isInteger(cost)||cost<1||cost>5)return null;
  return cost<=2?0:2
}
function spellSample(b,k,plan,used){
  if(![5,6,7].includes(k))return null;
  // 统一协议的 none 也是有效分类，不能再从本战槽位误推成攻击。
  if(plan?.counterType!=null)return sampleCode(plan.counterType);
  const fx=plan?.effects??plan?.spell?.fx;
  return fx?directSample(fx,plan.spent??plan.spell?.mana??used):sampleOf(b,k)
}
function normalizeSamples(b){
  // 用迁移前的槽位取样，不能先把旧法术换成费用或出招方式不同的新卷。
  for(const e of b?.foes||[]){
    const t=e.bout;if(!t)continue;
    const key=e.kind==='X03'?'last':e.kind==='E07'||e.kind==='L03'?'first':null;
    if(!key||t[key]==null)continue;
    const code=sampleOf(b,t[key]);
    if(code==null)delete t[key];else t[key]=code
  }
}
// 把本组记录留在敌人身上，存档可直接恢复。余响不另起招，上一组的甲由引擎自然到期。
function choose(b,e){
  const list=moves[e.kind];if(!list)return null;
  if(e.turn%2===1){
    if(lord(e)){
      e.phase=e.phasePending?2:(e.phase||1);
      e.phasePending=false
    }
    e.bout={};
    return list[e.phase===2?2:0]
  }
  const t=e.bout,move=list[e.phase===2?3:1];
  const [name,seconds]=move;
  const hit=(amount,time=seconds)=>[name,time,amount];
  const special=[name,seconds,0,'special'];
  switch(name){
    case '弹珠':if(t.dropped)return hit(7);break;
    case '甩袖':if(t.jammed)return hit(12,13);break;
    case '折返':if(!t.attacked)return hit(8);break;
    case '压浪':return hit(20-6*pairs(t));
    case '落剪':if(t.longBeak)return hit(21,13);break;
    case '撞桅':if(t.jammed)return hit(10,14);break;
    case '翻刻':if(sampleOf(b,t.first)==null)return hit(12);break;
    case '回信':if(!t.attacked)return special;break;
    case '收网':if(t.flipped)return special;break;
    case '撤回':{const last=sampleOf(b,t.last);if(last===0)return special;if(last===2)return [name,seconds,0,'armor'];break}
    case '散场':case '退潮':if(t.miss)return special;break;
    case '摸鱼':if(!t.punched)return special;break;
    case '补单':if(t.checked)return hit(6);break;
    case '定稿':if(t.lights===1)return special;break;
    case '余震':return hit(18-5*(t.blockedRings||0));
    case '过河':case '归岸':if(t.reversed)return special;break;
    case '尾浪':if(t.delayed)return hit(16,15);break;
    case '顺风':return hit(14,8+3*pairs(t));
    case '过热':return hit(22-7*t.vents)
  }
  return move
}

function intent(b,e,m){
  if(!moves[e.kind])return;
  const t=e.bout;
  switch(m.name){
    case '描边':e.armor+=armor(b,e,6);break;
    case '合瓦':if(!t.cracked)e.armor+=armor(b,e,8);break;
    case '收单':t.slips=[];break;
    case '退单':if(t.slips.length===2&&t.slips[0]===t.slips[1])e.armor+=armor(b,e,10);break;
    case '回信':if(!t.attacked)m.self=12;break;
    case '收网':if(t.flipped)m.self=6;else m.armorAward=12;break;
    case '撤回':{const last=sampleOf(b,t.last);if(last===0)m.self=8;else if(last===2)m.armorAward=8;break}
    case '摸鱼':if(!t.punched)m.self=8;else m.heal=8;break;
    case '申报空箱':m.armorAward=16;break;
    case '补单':if(t.checked)m.self=6;break;
    case '省电':if(t.dim)m.self=6;break;
    case '定稿':if(t.lights===1)m.self=10;break;
    case '齐鸣':case '回涌':m.ring=1;m.repeatCount=2;m.gap=1.5;break;
    case '退礁':m.armorAward=12;break;
    case '上釉':m.armorAward=sampleOf(b,t.first)===0?4:12;break;
    case '过河':if(t.reversed)m.self=10;break;
    case '归岸':if(t.reversed)m.self=14;break;
    case '宽光':wideBeam(b,m);break;
    case '加压':e.armor+=armor(b,e,16);break
  }
}

function wideBeam(b,m){
  if(b.charge>=5&&!m.cracked){m.cracked=true;m.damage=scaled(m,6)}
}
function check(r,b){
  for(const e of b.foes){
    if(!lord(e)||e.hp<=0)continue;
    if(e.phase!==2&&e.hp*2<=e.max)e.phasePending=true;
    if(e.intent.name==='宽光')wideBeam(b,e.intent)
  }
}
// 仅由引擎在主动攻击/截频使正护甲归零时调用。首响已过后不追改余响。
function breakArmor(b,e){
  const m=e.intent;
  if(e.kind==='L08'&&m.name==='加压'){m.broken=true;m.damage=scaled(m,8)}
  if(e.kind==='L02'&&m.name==='回涌'&&m.ring===1){m.broken=true;m.damage=scaled(m,5)}
}

function preview(r,b,values){
  const e=b?.foes[b.target];
  if(e?.kind==='E08'&&e.intent.name==='撞砧')values.light+=6*e.bout.rivets
}
function foldLamp(m){
  if(m.folded)return;
  m.folded=true;m.damage=scaled(m,9)
}
function barrierGained(b,added){
  if(!(added>0))return;
  for(const e of b.foes)if(e.kind==='R06'&&e.hp>0&&e.intent.name==='合灯')foldLamp(e.intent)
}
// 只记录一次成功施放。返还充能不冲销实耗，副击、反伤和失血也不视为主动攻击。
function afterCast(r,b,k,target,values,used){
  const e=b.foes[target];if(!e||!moves[e.kind]||e.hp<=0)return;
  if(k>=5&&values?.target!=null&&values.target!==target)return;
  const m=e.intent,t=e.bout;
  const light=k===0,burst=k===2&&(r.training||b.station?.kit)?.attack!=='tide';
  const primary=light?0:burst?2:spellSample(b,k,values,used);
  // 旧招潮汐、纯灼烧和召唤均可惊动怪物，只有即时主攻参与轻重取样。
  const attack=k===2||primary!=null||values?.offensive||values?.tags?.includes('attack');
  switch(m.name){
    case '滚印':if(light)t.cracked=true;break;
    case '合灯':if(k===1||values?.barrierAdded>0)foldLamp(m);break;
    case '滑草':case '抢风':if(k===4)t.jammed=true;break;
    case '扫须':case '已读':if(attack)t.attacked=true;break;
    case '拖潮':case '逆风':t.spent=(t.spent||0)+used;break;
    case '掀帘':if(burst)t.longBeak=true;break;
    case '收单':if(t.slips.length<2)t.slips.push(k);break;
    case '取样':case '塑形':case '反烧':
      if(primary!=null&&sampleOf(b,t.first)==null){
        t.first=primary;
        if(m.name==='反烧'&&primary===2)m.damage=scaled(m,8)
      }
      break;
    case '翻刻':{
      const first=sampleOf(b,t.first);
      if(primary!=null&&first!=null&&primary!==first){m.reversed=true;m.damage=scaled(m,8)}
      break
    }
    case '撞砧':if(light)t.rivets=0;break;
    case '打捞':if(light)t.flipped=true;break;
    case '留痕':if(primary!=null)t.last=primary;break;
    case '打卡':t.punched=true;break;
    case '申报空箱':if(light){t.checked=true;m.armorAward=0;m.effect='special'}break;
    case '全开':if(k===4||burst){t.dim=true;m.damage=scaled(m,6)}break;
    case '再改一点':case '双槌':
      if(light){
        t.lights=Math.min(2,(t.lights||0)+1);
        if(m.name==='双槌')m.damage=scaled(m,20-6*t.lights)
      }
      break;
    case '引渡':if(light)t.reversed=true;break;
    case '双向渡':if(light)t.reversed=!t.reversed;break;
    case '窄光':
      if(burst&&t.burst==null){
        t.burst=used;
        if(used===3)damageSelf(e,12)
      }
      break
  }
}

function afterMove(r,b,e,m,i,blocked){
  if(!moves[e.kind]||r.hp<=0||e.hp<=0)return '';
  const t=e.bout,full=m.damage>0&&blocked===m.damage;
  const count=Math.min(2,Math.floor(blocked/5));
  switch(m.name){
    case '甩露':t.dropped=blocked>0;break;
    case '试锤':t.rivets=count;break;
    case '亮灯':t.miss=full;break;
    case '涨潮':t.miss=full||blocked>=10;break;
    case '低飞':t.delayed=full;break;
    case '齐鸣':if(full)t.blockedRings=(t.blockedRings||0)+1;break;
    case '冷却':t.vents=count;break;
    case '空箱':
      e.armor+=armor(b,e,plates(b));
      return '护甲 +'+e.armor;
    case '重箱':if(b.charge>=3)m.self=16;break;
    case '申报空箱':if(t.checked)return '查验成功，无护甲';break
  }
  if(m.self){
    damageSelf(e,m.self);
    return '自损 '+m.self
  }
  return m.effect==='special'?'落空':''
}

const icons=['轻','盾','攻','救','截','法3','法4','法5'];
const sample=k=>k===0?'已记轻型':k===2?'已记重型':'未取样';
function hint(b,e,m){
  const t=e.bout;
  switch(m.name){
    case '甩露':return '挡住掉珠';
    case '滚印':return t.cracked?'已裂':'轻击破印';
    case '合灯':return m.folded?'已折灯':'举盾或新增法盾';
    case '滑草':case '抢风':return t.jammed?'已截断':'截频牵制';
    case '扫须':return t.attacked?'须未收':'将收须';
    case '拖潮':return '剩 '+(2-pairs(t))+' 碇';
    case '掀帘':return t.longBeak?'长喙':'短喙';
    case '收单':return [0,1].map(j=>icons[t.slips[j]]??'□').join(' ');
    case '取样':case '塑形':return sample(sampleOf(b,t.first));
    case '翻刻':{
      const first=sampleOf(b,t.first);
      if(first==null)return '未取样';
      return m.reversed?'已破解':sample(first)+(first===0?' · 用重型破解':' · 用轻型破解')
    }
    case '试锤':return '挡 5 松钉';
    case '撞砧':return t.rivets?'轻击 +'+t.rivets*6:'';
    case '已读':return t.attacked?'回信给你':'将翻面';
    case '打捞':return t.flipped?'网已翻':'轻击翻网';
    case '留痕':return sample(sampleOf(b,t.last));
    case '亮灯':return '全挡留影';
    case '打卡':return t.punched?'已打卡':'未打卡';
    case '全开':return t.dim?'已熄灭':'截频熄镜';
    case '再改一点':return '轻击 '+(t.lights||0);
    case '双槌':return 2-(t.lights||0)+' 槌';
    case '涨潮':return '挡 10 退潮';
    case '反烧':return sampleOf(b,t.first)==null?'未取样 · 先用重型':sample(sampleOf(b,t.first));
    case '引渡':case '双向渡':return t.reversed?'灯朝敌':'灯朝你';
    case '低飞':return '全挡缓浪';
    case '逆风':return '顺风 +'+pairs(t)*3+'s';
    case '空箱':return '甲 +'+armor(b,e,plates(b),true);
    case '重箱':return b.charge>=3?'自损 16':'留 3 能';
    case '窄光':return t.burst==null?'3 能过载':t.burst===3?'已折光':'已错过';
    case '宽光':return m.cracked?'已裂镜':'攒 5 能';
    case '加压':return m.broken?'已破甲':'破甲减伤';
    case '冷却':return '挡 5 开门'
  }
}
function label(b,e,m){
  if(!moves[e.kind])return null;
  let text=m.damage+' 伤';
  if(m.ring===1)text=m.damage+'×2 / 1.5s';
  else if(m.ring===2)text='余响 '+text;
  else if(m.effect==='armor')text='护甲 +'+armor(b,e,m.armorAward,true);
  else if(m.effect==='heal')text='回复 '+m.heal;
  else if(m.effect==='special')text=m.self?'自损 '+m.self:m.name==='申报空箱'?'将得 0 甲':'落空';
  else if(m.self)text+=' · 自损 '+m.self;
  const tip=hint(b,e,m);
  if(tip)text+=' · '+tip;
  if(e.phasePending)text+=' · 待转段';
  else if(e.phase===2)text+=' · Ⅱ';
  return text
}

root.FogSpecialMoves={moves,choose,intent,label,preview,afterCast,barrierGained,normalizeSamples,breakArmor,afterMove,check}
})(typeof window!=='undefined'?window:globalThis);

// 署名：Codex（OpenAI）｜2026-12-27｜保留冻结版规则，首盾与法盾共享雾压次数。
// 署名：Codex（OpenAI）｜2026-12-25｜十级雾压挑战、首胜收藏、局内风险与资源收益。旧存档未启用的局保留旧规则。
// 署名：Codex（OpenAI）｜2026-12-27｜按雾压档位记录吞雾鲸终幕首胜，独立结算荣誉晶砂并在战报提示。
(function(root){
'use strict';
// 每次首胜开放一件非起手遗物和一件地方改装。资格在出发时冻结，和本局抽出的十二件名单分离。
const steps=[
 ['初航','没有额外限制','r047','YS09'],
 ['雾核','普通区有概率受雾核污染','r064','YC10'],
 ['抢潮','首位敌人首招提前 1 秒','r071','CT12'],
 ['覆甲','非主线首领战的首位敌人开场 +4 甲','r076','DX09'],
 ['误读','每战首次答错，当前目标 +4 甲','r090','FC09'],
 ['封闸','主线首领各带 6 甲开战','r101','JG10'],
 ['杂波','主目标的截频与法术延后少 0.5 秒','r107','JH11'],
 ['急流','每名敌人每第三招提前 1.5 秒','r113','HJ11'],
 ['薄冰','每战首面盾（含法盾）少持续 0.5 秒','r119','JG09'],
 ['回铸','每名敌人首次降到半血时 +6 甲','r120','HJ09']
];
const requirements=new Map(steps.flatMap((s,i)=>s.slice(2).map(id=>[id,i+1])));
const need=id=>requirements.get(id)||0;
const allowed=(r,id)=>!r?.ascent||need(id)<=(r.ascent.cleared||0);
const valid=n=>Number.isInteger(n)&&n>=1&&n<=steps.length;
function init(profile){
 if(profile.ascent?.cleared!==0&&!valid(profile.ascent?.cleared))profile.ascent={cleared:0};
 return profile.ascent
}
function max(profile){return Math.min(steps.length,init(profile).cleared+1)}
function start(profile,r){
 if(!valid(r.level)||r.level>max(profile)||r.ascent||r.done||r.battle)return false;
 r.ascent={level:r.level,cleared:profile.ascent.cleared,trial:!!r.training};
 return true
}
function gold(r){return r.ascent&&!r.training&&!r.ascent.trial?Math.floor(r.ascent.level/2):0}
function details(n){
 if(!valid(n))throw Error('未知难度');
 const [title,risk,relic,equip]=steps[n-1],ratio=root.gameData?.rules?.levels?.[n-1]?.reward;
 const bonus=Math.floor(n/2),gear=root.FogGear?.items?.[equip];
 const reward=(ratio?'晶砂 ×'+ratio.toFixed(2):'晶砂按难度结算')+(bonus?' · 每格主线额外 +'+bonus+' 金':'');
 const unlock=(root.RELICS?.[relic]?.name||relic)+'（遗物）和'+(gear?.name||equip)+'（'+(gear?.source||'地方')+'装备）';
 const risks=n===1?risk:steps.slice(1,n).map((s,i)=>(i+2)+'档 '+s[1]).join('。');
 return {title,risk,risks,reward,unlock,relic,equip}
}
// 署名：Codex（OpenAI）｜2026-12-25｜双隼首胜在第十二格存入档案，晶砂等回营再结算。
function settle(profile,r){
 if(!r?.done)return '';
 return checkpoint(profile,r)
}
// 每档的首胜账目同时作为荣誉记录，不占用本局结算的种子键。
const whaleBonus=60,whaleKey=n=>'ascent:whale:'+n;
function whaleHonors(profile){
 return steps.map((_,i)=>i+1).filter(n=>Object.hasOwn(profile.ledger||{},whaleKey(n)))
}
function whaleVictory(profile,r){
 const {ascent:a,battle:b,level:n,sea}=r;
 if(!r.done||!sea||a.whaleNotice||b.step!==30||r.pos!==30||r.tiles?.length!==31||!r.tiles.every(t=>t.cleared))return;
 const ledger=profile.ledger??={};
 if(Object.hasOwn(ledger,whaleKey(n)))return;
 // 旧版双隼胜局可带着已领的晶砂续航，其余已结算的局不追发。
 if(Object.hasOwn(ledger,r.seed)&&!(sea.credited>0&&sea.credited===ledger[r.seed]))return;
 ledger[whaleKey(n)]=whaleBonus;
 const count=whaleHonors(profile).length;
 a.whaleNotice='终幕荣誉 · 难度 '+n+' 首次击败吞雾鲸，额外获得 '+whaleBonus+' 晶砂。'+
   (count===steps.length?'十档终幕全通！':'已通关 '+count+' / '+steps.length+' 档。');
 b.stationNote=[b.stationNote,a.whaleNotice].filter(Boolean).join('　·　')
}
function checkpoint(profile,r){
 if(!r?.done&&!r?.sea)return '';
 const a=r?.ascent,b=r?.battle,n=r?.level;
 if(!a||!valid(n)||n!==a.level||a.trial||r.training||r.induction||!(r.hp>0)||!b?.main||b.over!=='win')return '';
 // 返回值只报告雾压解锁，终幕荣誉另见战报。
 if(b.enemy==='whale'){whaleVictory(profile,r);return ''}
 if(a.notice||b.enemy!=='hawks'||b.step!==12||r.pos!==12||r.tiles?.length!==13||!r.tiles.every(t=>t.cleared)||
    Object.hasOwn(profile.ledger||{},r.seed)||init(profile).cleared!==n-1)return '';
 profile.ascent.cleared=n;
 const next=n===steps.length?'十档全通':'已开启难度 '+(n+1);
 a.notice='难度 '+n+' 首胜 · '+next+'。新冒险可获得 '+details(n).unlock+'。';
 if(r.sea&&!r.done&&!Object.hasOwn(profile.ledger||{},whaleKey(n)))
  a.notice+='继续深入至第 30 格，本档首胜吞雾鲸可再得 '+whaleBonus+' 晶砂。';
 return a.notice
}
function addArmor(b,e,amount){
 if(e?.hp>0)e.armor+=root.FogGear?.newArmor?.(b,e,amount)??amount
}
function opening(b){
 if(!(b.ascent>=4))return;
 if(['boss','hawks','furnaceLord','clockmaker','whale'].includes(b.enemy)){
   if(b.ascent>=6)for(const e of b.foes)addArmor(b,e,6)
 }else addArmor(b,b.foes[0],4)
}
function miss(b){
 if(b.ascent>=5&&!b.guardMistake){
   b.guardMistake=true;addArmor(b,b.foes[b.target],4)
 }
}
function check(b){
 if(b.ascent>=10)for(const e of b.foes){
   if(!e.halfPlate&&e.hp>0&&e.hp*2<=e.max){
     e.halfPlate=true;addArmor(b,e,6)
   }
 }
}
function advance(b,i,turn){
 if(b.ascent>=8&&turn%3===0)return 1.5;
 return b.ascent>=3&&i===0&&turn===1?1:0
}
function preview(r,p){
 if(r.ascent?.level>=7)p.jam=Math.max(.5,p.jam-.5);
 if(r.ascent?.level>=9&&!r.battle?.raised&&!r.battle?.magic?.raised)p.seconds=Math.max(.5,Math.round((p.seconds-.5)*1000)/1000)
}
root.FogAscent={init,max,start,settle,checkpoint,whaleHonors,whaleBonus,details,allowed,need,gold,opening,miss,check,advance,preview};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜错词延迟避开不可延后的余响，保留双目标契约。
// 署名：Codex（OpenAI）｜2026-12-25｜哨站战技、替换盾和急救、四张工匠图纸及修补摊。战中状态随当前遭遇保存。
// 署名：Codex（OpenAI）｜2026-12-27｜在攻击落下前为两面夹击保留各敌人的生命、护甲和丝幕，供本次出手结算。
(function(root){
'use strict';
const lights={drain:'汲取',split:'双切',last:'背水'};
const guards={
 wall:{name:'矮墙',cost:1,power:10,seconds:5},
 double:{name:'双层盾',cost:2,power:13,seconds:3}
};
const attacks={
 fork:{name:'分潮',cost:3,single:21,multi:21},
 pierce:{name:'贯穿',cost:3,single:23,multi:23}
};
const aid={slow:'缓释',mini:'小瓶'};
const restore=(r,n)=>{r.hp=Math.min(r.maxHp,Math.round((r.hp+n)*1000)/1000)};
function begin(r,b){
 const s=r.station;
 if(!s)return;
 const kit={...s.kit},craft={...s.craft};
 const fx=b.station={kit,craft};
 if(s.repair){
   fx.repaired=s.repair===r.gear?.slots?.armor;
   delete s.repair
 }
 if(craft.C04){
   const prior=new Set(s.oldErrors||[]);
   fx.errors=b.deck.filter(id=>prior.has(id));
   b.oldErrorCount=fx.errors.length
 }
 // 替换手册只暂停对应基础技能的专属改造。背包、档位、其他栏位和永久装备均保留。
 if(kit.shield&&kit.shield!=='basic')for(const k of ['r066','r120'])delete b.stats[k];
 if(aid[kit.heal])for(const k of ['medkit','r072','r078'])delete b.stats[k]
}
function loadout(r,kit,choice){
 if(!choice)return;
 const {light,attack,shield,heal}=choice,b=r.battle;
 if(lights[light]){
   kit.light=light;
   if(light==='last'&&(b?.station?.last||0)>=2)delete kit.light;
   if(kit.light)kit.names[0]=lights[light]
 }
 if(guards[shield]){
   kit.shield=guards[shield];kit.names[1]=kit.shield.name;kit.costs[1]=kit.shield.cost
 }
 if(attacks[attack]){
   kit.variant=attack;kit.attack=attacks[attack];kit.names[2]=kit.attack.name;kit.costs[2]=kit.attack.cost
 }
 if(aid[heal]){
   kit.heal=heal;kit.names[3]=aid[heal];kit.costs[3]=heal==='mini'?1:2
 }
}
function finishLoadout(r,k){
 const b=r.battle;
 if(k.light==='last'){
   const copper=b?.gear?.a1==='HJ12'||b?.gear?.a2==='HJ12';
   const other=copper&&r.hp<=r.maxHp/2&&r.hp>=4&&!b.gearFx?.HJ12?3:0;
   if(r.hp<=other+2)k.blocked[0]='自耗后须留 1 生命'
 }
 if(k.light&&k.lightRepriced)k.names[0]=k.names[0].replace('轻击',lights[k.light])
}
function preview(r,p,kit,stats,basic){
 const b=r.battle,fx=b?.station,s=r.station;
 if(!fx&&!s)return;
 const art=fx?.craft||s?.craft;
 if(kit.light==='drain'){
   p.light-=2;p.drain=(fx?.drains||0)<5
 }else if(kit.light==='last')p.light+=3;
 else if(kit.light==='split')p.split=true;
 if(fx?.shell)p.light+=6;
 if(art?.A04&&(!kit.light||kit.light==='drain')&&kit.costs[0]>0&&b?.charge===kit.costs[0])p.light+=4;
 if(kit.variant==='pierce'){p.bypass=p.pierce=true;p.stripOverload=0}
 if(kit.variant==='fork'&&b?.foes.filter(e=>e.hp>0).length>1)p.sideOverload=10;
 if(kit.heal==='mini'){p.heal=8;p.mini=2-(fx?.bottles||0)}
 if(kit.heal==='slow'){p.heal=10;p.slow=fx?.doses??0}
 if(kit.shield===guards.double)p.double=b?.guard>0?fx?.layers||1:2;
 if(!b?.raised&&(fx?fx.repaired:s?.repair&&s.repair===r.gear?.slots?.armor))p.shield+=4
}
// 在斩杀与修正前分拆。无可用副目标时仍消耗余量。
function split(b,p){
 if(!p.split)return;
 const main=Math.ceil(p.light*.6);
 if(b?.foes.some((e,i)=>e.hp>0&&i!==b.target))p.sideLight+=p.light-main;
 p.light=main;delete p.split
}
function finish(r,p,kit){
 if(!r.station&&!r.battle?.station)return;
 split(r.battle,p);
 if(kit.variant&&p.attackPlan&&!p.attackPlan.burst)p.attackPlan.burst={silk:0,strip:0,amount:p.overload};
 if(kit.light==='last'){p.lifeLight=(p.lifeLight||0)+2;p.last=true}
 if(kit.shield===guards.double)p.shield=Math.min(13+(r.battle?.station?.repaired&&!r.battle?.raised?4:0),p.shield)
}
function beforeCast(r,b,k,p){
 if(b.contract&&b.foes.length>1&&(k===0||k===2)){
   // 轻击牵丝者会先解除它给同伴的丝幕，解除本身不算同伴受击。
   p.contractBefore=b.foes.map(({hp,armor,silk,silkSource})=>({
     hp,armor,silk:k===0&&silkSource===b.target?0:silk
   }))
 }
 if(k===0&&p.last){
   r.hp=Math.round((r.hp-2)*1000)/1000;
   b.station.last=(b.station.last||0)+1
 }
}
function light(r,b,p,hurt){
 const fx=b.station;
 if(p.drain&&hurt&&r.hp<r.maxHp){restore(r,1);fx.drains=(fx.drains||0)+1}
 fx.shell=false
}
function cast(b,k,p){
 const fx=b.station;
 if(p.contractBefore){
   // 此时主副击与遗物溅射都已落下，敌人的连带自损和战后清理尚未发生。
   b.contract.sideHits=[];
   b.foes.forEach((f,i)=>{
     const prev=p.contractBefore[i];
     if(i===b.target||prev.hp<=0)return;
     if(f.hp<prev.hp||f.armor<prev.armor||(f.silk||0)<prev.silk)b.contract.sideHits.push(i)
   })
 }
 if(k===1&&p.double)fx.layers=2;
 if(k===3&&fx.kit.heal==='mini'){
   fx.bottles=(fx.bottles||0)+1;b.healed=fx.bottles>=2
 }
 if(k===3&&fx.kit.heal==='slow')fx.doses=2
}
function answer(r,b,q){
 const fx=b.station;
 if(fx.doses>0){restore(r,6);fx.doses--}
 if(fx.craft.D04&&!fx.bookmark&&['A','B'].includes(q.mode)){
   if(fx.direction&&fx.direction!==q.mode){
     restore(r,Number(fx.craft.D04));fx.bookmark=true
   }else fx.direction=q.mode
 }
 if(!fx.eye&&fx.errors?.includes(q.id)&&b.foes[b.target].intent.ring!==2){
   const target=b.foes[b.target];
   target.left+=1.5;target.intent.duration+=1.5;
   fx.eye=true;
   return 1.5
 }
 return 0
}
function blocked(b,shieldBefore,n,guardLeft){
 const fx=b.station;
 if(fx.craft.B04&&n===shieldBefore&&!fx.shell&&(fx.shellUses||0)<2){
   fx.shell=true;fx.shellUses=(fx.shellUses||0)+1
 }
 if(fx.layers>0){
   fx.layers--;
   b.shield=fx.layers?13:0;b.guard=fx.layers?guardLeft:0
 }
}
root.FogStationBattle={begin,loadout,finishLoadout,preview,split,finish,beforeCast,light,cast,answer,blocked};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜预览剔除已被替换或不可用的招式，统一余响、举盾和治疗判定。
// 署名：Codex（OpenAI）｜2026-12-27｜合入技能战斗引擎，保留冻结版战斗和难度入口。
// 署名：Codex（OpenAI）｜2026-12-27｜施放凭据绑定战斗、序号、栏位与目标，提交只计算一次，潮汐无样本且零伤不触发全挡。
// 署名：Codex（OpenAI）｜2026-12-26｜报时器和黄铜尺避开余响，反馈记录实际入防伤害预算。
// 署名：Codex（OpenAI）｜2026-12-26｜只接受当前战斗签发的施放方案，拦截跨战和已失效的请求。
// 署名：Codex（OpenAI）｜2026-12-26｜统一施放接口，按实际栏位预览，重新核算并拒绝重复提交，兼容旧招法盾。
// 署名：Codex（OpenAI）｜2026-12-26｜普通盾与法盾分别记账，怪物读合计，普通盾专属奖励只读普通盾。
// 署名：Codex（OpenAI）｜2026-12-26｜伤害管道按实扣分别回传丝幕与护甲吸收。
// 署名：Codex（OpenAI）｜2026-12-26｜战外、已结算战斗提前返回，先结算法盾再消耗穿盾减伤。
// 署名：Codex（OpenAI）｜2026-12-26｜让怪物记录法术耗能、出手方式与施放栏位。
// 署名：Codex（OpenAI）｜2026-12-26｜固定费法术独立结算，允许过载连用，定时效果与敌人行动共用时钟。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 轻击与防御起步，战斗预览和施放共用锁栏判定，胜利接入技能书战利品。
// 署名：Codex（OpenAI）｜2026-12-25｜开战锁定五个技能栏，一套钩子结算地方招式与商队书架；工坊改造参与同一预览。
/* Codex（OpenAI）｜2026-12-24｜v0.8 战斗、题库、地图、路线印和结算逻辑。浏览器与 Node 共用。 */
/* 署名：Codex（OpenAI）｜2026-12-24｜按接战名单创建独立目标，合并词池，区分守卫、巡逻怪和双生首领的奖励。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜按实际装入的十二件遗物与四个装备栏结算，统一技能预览、战斗快照、工牌与战后奖励。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜v0.11.0 十二种群系与支路怪物，分级借词、双响读条、丝幕和两招循环。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜v0.11.2 按生态名册注册六十种敌人，接入技能预览、实际消耗、主动破甲、双响和阶段结算。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜按开局快照处理十档雾压、主线奖金、预约路线和哨站手册。 */
// 署名：Codex（OpenAI）｜2026-12-25｜五幕远航保留全图成长，新增首领招式、世界机关与闸后回复。
(function(root){
'use strict'
// 署名：Codex（OpenAI）｜2026-12-25｜接入第四批的战前快照、费用与预览、主动施放、敌招、战果和区域事件。
// 各模块只保存可序列化的单战或单局数据。旧存档及试炼可跳过没有启用的能力。
const attacksFx=root.FogRelicAttacks, journey=root.FogRelicJourney, tactics=root.FogRelicTactics;
const effects=[attacksFx,journey,tactics].filter(Boolean);
const ascent=root.FogAscent,books=root.FogStationBattle,deep=root.FogDeep;
const mainBoss=k=>k==='boss'||k==='hawks'||deep?.is(k);
function emit(action,r,...args){
  if(!r.training)for(const module of effects)module[action]?.(r,...args)
}
// 共用名册。词池、可支援物种与实体的原始携装家族分别保存。
const beasts=root.FogBeasts={
 M01:{name:'叩木獾',pool:'moss',ally:'moss',tip:'举槌时，主目标轻击每次拆掉一只木槌，最多两次。',moves:[['举槌',10,18],['探爪',9,10]]},
 M02:{name:'双钟螺',pool:'crab',ally:'moth',tip:'潮鸣连响两次，间隔 1.5 秒。等第一响快落下再举盾，首响后不能截频。',moves:[['潮鸣',8,6],['推浪',10,9]]},
 M03:{name:'缝灯蛛',pool:'moth',ally:'moss',tip:'蛛用 12 点丝幕保护同伴，独处时保护自身。选中蛛并轻击一次即可断丝。',moves:[['牵丝刺',8,8],['挑灯',9,10]]},
 M04:{name:'窑背兽',pool:'crab',ally:'moth',tip:'先有一道蓄力很久的焙烧，随后是较轻的热气。可提前攒能抢攻。',moves:[['焙烧',12,20],['热气',9,8]]},
 M05:{name:'风鸢',pool:'moss',ally:'moss',tip:'用护盾完全挡住掠过，下一次俯冲就会推迟 3 秒。',moves:[['掠过',7,7],['俯冲',11,15]]},
 M06:{name:'秤尾鼠',pool:'crab',ally:'crab',tip:'藏钱结束时每剩 1 充能，鼠获得 4 甲，最多 8 甲。不会扣你的金币。',moves:[['藏钱',8,0,'armor'],['拍秤',9,10]]},
 M07:{name:'棱镜貂',pool:'moth',ally:'moss',tip:'每次聚光期间的首次主目标过载，消耗 3 或 4 充能可多打 10 或 5 点。',moves:[['聚光',11,14],['尾扫',8,8]]},
 M08:{name:'鼓炉蟾',pool:'moth',ally:'moth',tip:'鼓炉时立刻获得 12 甲。攻击或截频破掉全部护甲能减弱鼓炉。',moves:[['鼓炉',12,20],['喷灰',9,9]]},
 E01:{name:'守财蜥',pool:'crab',hp:56,tip:'支路精英，必携装备。撑过验资且保留至少 3 充能，守财蜥会反噬自身 12 点。',moves:[['验资',10,12],['扫尾',10,14]]},
 E02:{name:'驮钟鹿',pool:'moss',hp:56,tip:'支路精英，必携装备。用盾挡下巡夜的两次钟声，下一招角撞就会减弱。',moves:[['巡夜',9,6],['角撞',12,18]]},
 R01:{name:'叼签鸥',pool:'crab',tip:'游荡怪，随它去找货运单，或主动挑战。衔签结束会获得 8 甲。',moves:[['衔签',10,0,'armor'],['俯啄',9,11]]},
 R02:{name:'拾炭貘',pool:'moss',tip:'游荡怪，熔炉稳定后它会带路去冷却密室。主动挑战时，注意它会伏地回血。',moves:[['卷炭',11,14],['伏地',8,0,'heal']]}
};
// 旧版独立引擎可以不带名册运行。只注册有完整招式的物种，不替换旧怪和主线首领。
const ruleById=Object.create(null),pools={'苔团':'moss','潮壳蟹':'crab','引路蛾':'moth'};
for(const row of root.FogFauna?.entries||[]){
  const {id,name,hp,ally,counter,pool}=row;
  const rules=id.startsWith('M')?root.FogLocalMoves:root.FogSpecialMoves;
  if(beasts[id]||!rules?.moves[id]||!pools[pool])continue;
  beasts[id]={name,hp,pool:pools[pool],ally,tip:counter,moves:rules.moves[id]};
  ruleById[id]=rules
}
// 合法队伍只有一个新物种。其钩子仍能看见同伴受击和出招，无需把函数写进战斗存档。
const battleRules=b=>ruleById[b.foes.find(e=>ruleById[e.kind])?.kind];
const newGroupAllowed=(group,contaminated)=>{
  const newcomers=group.filter(m=>beasts[m.kind]);
  if(!newcomers.length)return true;
  if(contaminated||newcomers.length!==1||group.length>2)return false;
  return group.length===1||group.some(m=>m.kind===beasts[newcomers[0].kind].ally)
};
function createGame(cfg,words,legacyWords=[]){
 const rows=new Map(words.map(w=>[w.id,w])), base=cfg.base, slice=cfg.slice;
 const norm=s=>String(s).trim().toLowerCase().normalize('NFKC').replace(/[’‘]/g,"'");
 function rng(...parts){
   let a=2166136261;
   for(const c of parts.join('|'))a=Math.imul(a^c.charCodeAt(0),16777619);
   return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}
 }
 function mix(items,...parts){
   const r=rng(...parts),out=[...items];
   for(let i=out.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
   return out
 }
 const enemies={moss:'苔团',crab:'潮壳蟹',moth:'引路蛾',boss:'铁闸蟹',hawks:'双生风隼'};
 for(const [id,info] of Object.entries(beasts))enemies[id]=info.name;
 for(const [id,info] of Object.entries(deep?.roster||{}))enemies[id]=info.name;
 const mutations=[
   {name:'迅捷雾核',short:'迅捷',desc:'敌人生命 +20%，所有招式读条缩短 20%。'},
   {name:'棘甲壳核',short:'棘甲',desc:'敌人生命 +20%，每只敌人首次降至半血时获得 12 点护甲。'},
   {name:'回响雾核',short:'回响',desc:'敌人生命 +20%，每次答错都会使所有存活敌招提前 1.5 秒。'}
 ];
 // 署名：Codex（OpenAI）｜2026-12-25｜由三格布局确定印记朝向，分开结算下战奖励与背包点亮效果。
 // 旧的 0、1、2 类型保留原值。每一行对应一个固定形状，弯印的方位取两条臂的方向。
 const seals=[
   {name:'横直印',type:0,effect:{atk:1},desc:'轻击伤害 +1'},
   {name:'右下弯印',type:1,effect:{duration:.6},desc:'护盾持续 +0.6 秒'},
   {name:'散印',type:2,effect:{},desc:'单格点亮一件遗物'},
   {name:'竖直印',type:0,effect:{def:2},desc:'护盾值 +2'},
   {name:'左下弯印',type:1,effect:{burst:4},desc:'过载总伤害 +4'},
   {name:'左上弯印',type:1,effect:{heal:5},desc:'急救回复 +5'},
   {name:'右上弯印',type:1,effect:{charge:1},desc:'开局充能 +1'}
 ];
 const gifts=seals.map(s=>s.name),sealDesc=seals.map(s=>s.desc);
 const giftType=kind=>Number.isInteger(kind)?seals[kind]?.type??null:null;
 const once=['首次轻击 +'+slice.straightAtk+' 伤害','首次基础盾 +'+slice.bendShield+' 护盾','开局 +'+slice.scatteredCharge+' 充能'];
 const giftDesc=seals.map(s=>once[s.type]);
 const valid=new Set(['A','B','C']);
 if(rows.size!==words.length||words.some(w=>!w.types?.length||w.types.some(t=>!valid.has(t))))throw Error('词义编号重复或题型白名单无效');
 const related=[
 'oar sail rope anchor deck cabin compass ferry shell cargo',
 'tide coast shore island bay wave dock port sea',
 'forest wood leaf bark grass tree seed branch flower root moss bush',
 'fog mist rain storm sand salt depth mud soil stone',
 'signal flame spark light star moon lamp shadow mirror reflection',
 'memory sound silence fear dream hope','dawn dusk night east path trail bridge direction',
 'wet dry soft sticky smooth thick shallow deep narrow wild rough calm',
 'float sink steer drift depart arrive load unload cross rescue'
 ].map(s=>s.split(' '));
// 署名：Codex（OpenAI）｜2026-12-25｜按词库等级分池，隔离旧词，过滤近义干扰项并兼容无例句拼写。
// 本段在构建时插入 createGame 内。旧词只用于旧记录、旧战斗和错词复习。
 // 署名：Codex（OpenAI）｜2026-12-26｜DELF 同级同类出题，选项含冠词，拼写保留重音，机关日志随冒险语种切换。
 const byBand=new Map(), byPos=new Map(), byMonster=new Map(), byTheme=new Map(), hints=new Map();
 const meta=new WeakMap();
 function addIndex(index,k,v){
   if(!index.has(k))index.set(k,[]);
   index.get(k).push(v)
 }
 for(const w of [...words,...legacyWords]){
   if(!rows.has(w.id))rows.set(w.id,w);
   const band=w.band??0,lemma=norm(w.lemma),key=band+'|'+w.pos;
   const parts=norm(w.zh).split(/[;；、，,]/).map(x=>x.trim()).filter(Boolean);
   const hint=[key,norm(w.zh),lemma[0],lemma.length].join('|');
   if(!w.cloze)hints.set(hint,(hints.get(hint)||0)+1);
   const monster=key+'|'+w.monsters[0];
   meta.set(w,{lemma,key,monster,parts,hint});
   addIndex(byBand,band,w);
   addIndex(byPos,key,w);
   addIndex(byMonster,monster,w);
   if(w.lang==='fr')addIndex(byTheme,key+'|'+w.theme,w)
 }
 function options(w,mode,seed){
   const french=w.lang==='fr',term=french?'display':'lemma';
   const to=mode==='A'?'zh':term, from=mode==='A'?term:'zh';
   const {key,monster}=meta.get(w),family=!french&&related.find(set=>set.includes(w.lemma));
   const pool=byPos.get(key),close=byMonster.get(monster),seen=[w];
   const topic=french?byTheme.get(key+'|'+w.theme):family?pool.filter(v=>family.includes(v.lemma)):[];
   const avoid=french?(cfg.avoidFr||[]):cfg.avoid;
   // 同主题优先，再选同怪物、同词性。所有候选均在当前等级内。
   for(const candidates of [topic,close,pool]){
     if(!candidates.length)continue;
     for(const v of mix(candidates,seed,'neg')){
       if(!v.types.includes(mode))continue;
       const entry=meta.get(v);
       if(seen.some(s=>{
         const other=meta.get(s);
         return entry.lemma===other.lemma||entry.parts.some(p=>other.parts.includes(p))||
           norm(v.zh)===norm(s.zh)||avoid.some(g=>g.includes(s.lemma)&&g.includes(v.lemma))
       }))continue;
       seen.push(v);
       if(seen.length===4){
         return {mode,stem:w[from],options:mix(seen.map(s=>s[to]),seed,'order'),key:w[to]}
       }
     }
   }
   return null
 }
 function canSpell(w){
   const letters=w.lang==='fr'?/^[a-zàâäçéèêëîïôöùûüÿœæ]+$/i:/^[a-z]+$/i;
   return w.types.includes('C')&&letters.test(w.lemma)&&w.accept?.includes(w.lemma)&&
     (w.cloze?w.cloze.split('___').length===2:hints.get(meta.get(w).hint)===1)
 }
 function makeQ(w,lvl,seed,preferred){
   const [a,b]=cfg.levels[lvl-1].ABC,n=rng(seed,'mode')()*100;
   const requested=preferred||(n<a?'A':n<a+b?'B':'C');
   for(const mode of new Set([requested,...'ABC'])){
     if(!w.types.includes(mode))continue;
     if(mode==='C'){
       if(canSpell(w))return {id:w.id,mode,requested,stem:w.zh,key:w.lemma}
     }else{
       const q=options(w,mode,seed);if(q)return {...q,id:w.id,requested}
     }
   }
   return null
 }
 function deal(enemy,seed,lvl,band=1){
   const kinds=Array.isArray(enemy)?enemy:[enemy];
   const names=new Set(kinds.flatMap(k=>k==='hawks'?[enemies.moss,enemies.moth]:[enemies[beasts[k]?.pool??k]]));
   const candidates=byBand.get(band).filter(w=>kinds.some(k=>k==='boss'||deep?.is(k))||w.monsters.some(n=>names.has(n)));
   if(!candidates.length)throw Error('所选怪物没有可用词条。');
   const unique=new Set(),ids=[];
   for(const w of mix(candidates,seed,'deck')){
     const k=norm(w.lemma);
     if(unique.has(k)||!makeQ(w,lvl,seed+'|'+w.id))continue;
     unique.add(k);ids.push(w.id);if(ids.length===base.batch)break
   }
   if(ids.length!==25)throw Error('所选等级有效题目不足 25 个，已取消本次开战。');
   return ids
 }

 function nextQ(b){
   if(b.n&&b.n%25===0){
     const seen=mix(b.deck,b.seed,'round',b.n);
     const first=seen.filter(id=>b.wrong.includes(id)),rest=seen.filter(id=>!b.wrong.includes(id));
     const top=first.length?first:rest;
     if(top.length>1&&top[0]===b.q.id)top.push(top.shift());
     b.order=first.concat(rest);
   }
   const id=b.order[b.n%25];
   b.q=makeQ(rows.get(id),b.level,[b.seed,b.n,id].join('|'));b.input='';
 }
 function stamp(cells){
   if(cells.length!==3||new Set(cells.map(c=>c.x+','+c.y)).size!==3)return null;
   for(let i=0;i<3;i++){
     const c=cells[i],ends=cells.filter(z=>Math.abs(c.x-z.x)+Math.abs(c.y-z.y)===1);
     if(ends.length===2){
       // 正交坐标向右为东，向下为南。用相对方向判型，调换探访顺序不改变结果。
       const dx=ends[0].x+ends[1].x-2*c.x,dy=ends[0].y+ends[1].y-2*c.y;
       if(!dx&&!dy)return {kind:ends[0].y===c.y?0:3,center:i};
       return {kind:dy>0?(dx>0?1:4):(dx>0?6:5),center:i}
     }
   }
   return {kind:2,center:null};
 }
 function glow(cells){
   if(cells.length===1&&cells[0].item)return {item:cells[0].item,strong:false};
   const s=stamp(cells);
   if(!s||s.kind===2||!cells.every(c=>c.item)||new Set(cells.map(c=>c.item)).size!==3)return null;
   return {item:cells[s.center].item,strong:true};
 }
 function start(seed,level,band=1){
   if(!Number.isInteger(band)||band<1||!byBand.has(band))throw Error('词库等级无效');
   if(!Number.isInteger(level)||level<1||level>10)throw Error('难度无效');
   return {seed,level,band,hp:100,maxHp:100,gold:20,atk:8,tiles:[{x:0,y:0,biome:0,cleared:true,chest:false,enemy:'moss'}],
     pos:0,pending:null,stamps:[],relics:[],lit:null,rerolls:0,stats:{ok:0,bad:0,kills:0,optional:0},battle:null,done:false};
 }
  // 署名：Codex（OpenAI）｜2026-12-25｜支路补给按地点结算，满血和充能已储备时可稍后回来。
  function supply(r){
    const s=r.tiles[r.pos]?.field?.site;
    if(!s||s.used||!r.hero||r.battle||r.done||!(Math.hypot(s.x-r.hero.x,s.z-r.hero.z)<=2.4))return null;
    let gain;
    if(s.kind==='camp'){
      gain=Math.min(12+(buffs(r).ash||0),r.maxHp-r.hp);
      if(gain<=0)return {locked:'生命已满，受伤后可以回来休息。'};
      r.hp+=gain
    }else if(s.kind==='cart'){
      gain=1;r.rerolls++
    }else if(s.kind==='tower'){
      if(r.towerCharge)return {locked:'已储备 1 点塔能，下次战斗后可以再来。'};
      gain=1;r.towerCharge=1
    }else return null;
    s.used=true;
    root.FogRelics?.wind(r,buffs(r));
    return {kind:s.kind,gain}
  }
 const sailing=r=>!!(r.sea&&deep&&!r.training);
 const limit=r=>sailing(r)?30:slice.steps;
 const stopped=r=>r.tiles.length>limit(r)||(sailing(r)&&r.tiles.length===13&&!r.sea.sailed);
 function frontier(r){
   if(sailing(r)&&stopped(r))return [];
   const all=new Map();
   for(const {x,y} of r.tiles)for(const [dx,dy] of [[1,0],[0,-1],[-1,0],[0,1]]){
     const c={x:x+dx,y:y+dy};
     if(r.tiles.some(t=>t.x===c.x&&t.y===c.y))continue;
     c.kind=(r.tiles.length%3===0)?stamp([...r.tiles.slice(-2),c]).kind:null;
     all.set(c.x+','+c.y,c)
   }
   return [...all.values()];
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜出发前预览探索任务，主线按任务结算；接入蓄能管和遮雨布。
 function choices(r){
   if(sailing(r)&&stopped(r))return [];
   const n=r.tiles.length,ids=mix(cfg.biomes.map((_,i)=>i),r.seed,n,'choices').slice(0,3),biomeTasks=['echo','tide','fracture','lantern','wind','cargo','prism','furnace'];
   // 署名：Codex（OpenAI）｜2026-12-25｜记录改道、出战印记和抄写员的独立落笔状态。
   if(r.job==='ranger'&&r.diversion?.n===n&&n%6!==0)ids[r.diversion.index]=r.diversion.biome;
   const jobs=['search','signal','trace'];
   const prev=r.tiles.at(-1)?.task;
   const pick=jobs.filter(k=>k!==prev);
   // 署名：Codex（OpenAI）｜2026-12-25｜只检查实际展示的两个探索选项，首格打守卫也能在第二格看到足迹。
   const variants=n===1?['search','signal']:mix(pick,r.seed,n,'jobs').slice(0,2);
   if(n===2&&!variants.includes('trace'))variants[1]='trace';
   const cards=ids.map((i,j)=>({task:n%6===0?'boss':j===0?'guard':biomeTasks[i],biome:i,enemy:n===6?'boss':n===12?'hawks':['moss','crab','crab','moth','moss','moth','moth','crab'][i],perk:[0,1,2,1,0,2,1,0][i]}));
   // 署名：Codex（OpenAI）｜2026-12-25｜初航三条航路均保留一次守卫遭遇，沿用群系奖励和边缘判定。
   if(r.induction&&n===1)return cards.map(c=>({...c,task:'guard'}));
   if(!r.training&&n%6!==0)root.FogServices?.routes?.(r,cards,cfg);
   if(sailing(r)&&n>12){
     if(n%6===0)for(const c of cards)c.enemy=deep.gates[n];
     const final=root.FogSea?.cards?.(r,cards,cfg)||cards;
     if(n%6===0)for(const c of final){c.task='boss';c.enemy=deep.gates[n]}
     return final
   }
   return cards
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜从人物实际站立的区块向外驱雾，扩张不搬动人物。
 function atEdge(r,x,y){
   const h=r.hero,t=r.tiles[r.pos],side=root.FOG_SIDE||72,half=side/2;
   if(!t||!h||!Number.isInteger(x)||!Number.isInteger(y))return false;
   const dx=x-t.x,dz=y-t.y;
   if(Math.abs(dx)+Math.abs(dz)!==1||r.tiles.some(c=>c.x===x&&c.y===y))return false;
   const u=h.x-t.x*side,v=h.z-t.y*side;
   return Math.abs(u)<=half&&Math.abs(v)<=half&&half-u*dx-v*dz<=2.4+1e-8;
 }
 function expand(r,x,y,biome){
   if(r.done||r.battle||stopped(r)||!r.tiles.at(-1).cleared||!atEdge(r,x,y))return false;
   const c=frontier(r).find(t=>t.x===x&&t.y===y), dest=choices(r).find(t=>t.biome===biome);
   if(!c||!dest)return false;
   if(c.kind!==null){
     r.pending=c.kind;
     r.latestStamp=c.kind;
     if(!r.stamps.includes(c.kind))r.stamps.push(c.kind);else r.rerolls++;
   }
   const quest=['search','signal','trace','tide','echo','fracture','lantern','wind','cargo','prism','furnace'].includes(dest.task)?{type:dest.task,progress:0,points:[]}:null;
   const n=r.tiles.length,polluted=r.level>=2&&n%6!==0&&rng(r.seed,'pollution',n,x,y)()<.08+.03*(r.level-2)?{kind:mix([0,1,2],r.seed,'pollution-kind',n,x,y)[0],rewarded:false}:null;
   r.tiles.push({...c,...dest,quest,polluted,cleared:false,chest:false,from:r.pos,badgeFloor:n%6?buffs(r).badge:0});
   root.FogGear?.markScout?.(r,n);
   if(r.pos<n-1)root.FogRelics?.branch(r,r.tiles[n]);
   if(n%6===0)r.hp=Math.max(r.hp,r.maxHp*.6);
   if(dest.perk===0)r.hp=Math.min(r.maxHp,r.hp+10);
   if(dest.perk===2)r.gold+=12;
   if(!r.training)journey?.expand?.(r,r.tiles[n],buffs(r));
   return true;
 }
 // 任务物不进入背包，每处只计一次。接近可触发，选区和远程寻路都不结算。
 function workTide(r,t,q,p){
   q.gates??={west:false,east:false};
   if(p.kind==='gauge'){
     p.done=true;q.gaugeRead=true;q.progress=1;
     return {aligned:true,complete:false,log:true,progress:q.progress}
   }
   if(p.kind==='west'||p.kind==='east'){
     p.done=true;q.gates[p.kind]=true;q.progress=1+Number(q.gates.west)+Number(q.gates.east);
     return {aligned:true,complete:false,tide:p.kind,both:q.gates.west&&q.gates.east,progress:q.progress}
   }
   if(p.kind==='wreck'){
     if(!(q.gates.west&&q.gates.east))return {locked:'沉船仍被水围住，也许两座水闸都与它有关。'};
     p.done=true;q.secret=true;r.gold+=20;r.rerolls++;root.FogRelics?.wind(r,buffs(r));
     return {aligned:true,complete:t.cleared,secret:true,sealGold:journey?.secret?.(r,t,buffs(r))||0,progress:q.progress}
   }
   if(p.kind==='beacon'){
     return completeEvent(r,t,q,p)
   }
   return null
 }
 function completeEvent(r,t,q,p){
   p.done=true;q.progress=4;
   return {aligned:true,complete:true,progress:q.progress,badgeGold:completeQuest(r,t)}
 }
 function secretEvent(r,t,q,p){
   p.done=true;q.secret=true;r.gold+=16;r.rerolls++;root.FogRelics?.wind(r,buffs(r));
   return {aligned:true,complete:t.cleared,secret:true,sealGold:journey?.secret?.(r,t,buffs(r))||0,progress:q.progress}
 }
 const frenchClues={
   echo:'Les racines creuses répondent par trois.',
   fracture:'Ouvrez un passage, préservez l’autre.',
   lantern:'Quatre flammes éveillent la route.',
   wind:'Deux ailes vers le nord, un secret à l’est.',
   cargo:'La caisse marquée n’est pas toujours vide.',
   prism:'Trois couleurs ouvrent la voie.',
   furnace:'Deux barres pour le passage, zéro pour le coffre.'
 };
 function workBiome(r,t,q,p){
   const kind=p.kind,type=q.type;
   if(kind==='clue'){
     p.done=true;q.clue=true;
     const logs={
       echo:['林间回声记录','“Hollow roots answer in threes.”','按 '+(q.sequence||[]).map(n=>['低','中','高'][n])+' 音顺序回应三棵共鸣树。无错完成会发现空心树秘密。'],
       fracture:['赤陶爆破注记','“Break one path. Keep the other.”','西壁通往安全长路；东壁藏有补给，但爆破会惊动巡逻怪。两壁只能选其一。'],
       lantern:['灯芯泽守灯记录','“Four flames wake the road.”','每座灯会切换自身与下一座灯的状态。四座全亮开启主路，恰好四次操作会发现秘密。'],
       wind:['风车原风向记录','“Two tails to the north; the east remembers.”','双风车都朝北开通主风道并提高移动速度；主线后调整为东风可发现秘密。'],
       cargo:['旧港货运单','“The marked crate is not always empty.”','将两只货箱各推三次到装船区。货运单显示'+(q.safe==='a'?'西仓':'东仓')+'有青色封条，另一仓可能有埋伏。'],
       prism:['晶辉洞折光记录','“Three colors open the dawn.”','按 '+(q.target||[]).map(n=>['青','金','紫'][n])+' 顺序调整三色晶柱；主线后使用反向光序可显现秘密。'],
       furnace:['灰烬炉泄压记录','“Two bars feed the road; zero bars cool the vault.”','三只阀门分别改变 +2、−1、+1 压力。压力 2 开通主路，主线后降到 0 打开冷却密室；高压会惊动怪物。']
     }[type];
     const text=byBand.get(r.band)?.[0]?.lang==='fr'?'« '+frenchClues[type]+' »':logs[1];
     return {aligned:true,complete:false,log:{title:logs[0],text,note:logs[2]}}
   }
   if(kind==='main')return completeEvent(r,t,q,p);
   if(kind==='secret')return q.secretReady?secretEvent(r,t,q,p):{locked:'这里仍有未解开的环境机关。'};
   if(kind==='warehouse'){
     if(!q.secretReady)return {locked:'先完成货箱装船，再按货运单搜查仓库。'};
     if(p.side===q.safe)return secretEvent(r,t,q,p);
     p.done=true;q.secret=true;for(const m of t.field.mobs)if(!m.dead&&!m.passive)m.state='chase';
     return {trap:true,aligned:false,complete:t.cleared}
   }
   if(type==='echo'&&kind==='tree'){
     if(p.tone===q.sequence[q.step]){
       p.done=true;q.step++;q.mainReady=q.step===3;q.secretReady=q.mainReady&&q.mistakes===0;
       return {aligned:true,status:q.mainReady?'三重回声已连通，林心道路开启':'回声回应正确 · '+q.step+' / 3'}
     }
     q.mistakes++;q.step=0;for(const o of q.points)if(o.kind==='tree')o.done=false;
     return {aligned:false,status:'音序不符，回声散去了。从第一棵重新开始。'}
   }
   if(type==='fracture'&&kind==='wall'){
     q.route=p.side;p.done=true;q.mainReady=true;q.secretReady=p.side==='east';
     if(p.side==='east')for(const m of t.field.mobs)if(!m.dead&&!m.passive)m.state='chase';
     return {aligned:true,status:p.side==='east'?'东壁坍塌，宝藏通道露出，巡逻怪被惊动了':'西壁坍塌，安全通道已经打开'}
   }
   if(type==='lantern'&&kind==='lamp'){
     const i=p.index;q.lit[i]=!q.lit[i];if(i<q.lit.length-1)q.lit[i+1]=!q.lit[i+1];q.moves++;
     q.mainReady=q.lit.every(Boolean);q.secretReady=q.mainReady&&q.moves===4;
     return {aligned:true,status:'灯火 '+q.lit.filter(Boolean).length+' / 4　·　操作 '+q.moves+' 次'}
   }
   if(type==='wind'&&kind==='mill'){
     q.dirs[p.index]=(q.dirs[p.index]+1)%4;q.moves++;
     q.mainReady=q.dirs.every(n=>n===0);q.secretReady=t.cleared&&q.dirs.every(n=>n===1);
     return {aligned:true,status:'风向 '+q.dirs.map(n=>['北','东','南','西'][n]).join(' / ')}
   }
   if(type==='cargo'&&kind==='crate'){
     p.pushes++;p.z-=4;if(p.pushes>=3)p.done=true;
     q.mainReady=q.points.filter(o=>o.kind==='crate').every(o=>o.done);q.secretReady=q.mainReady;
     return {aligned:true,refresh:true,status:p.done?'货箱已装入装船区':'货箱向前移动 · '+p.pushes+' / 3'}
   }
   if(type==='prism'&&kind==='prism'){
     q.colors[p.index]=(q.colors[p.index]+1)%3;
     q.mainReady=q.colors.every((n,i)=>n===q.target[i]);q.secretReady=t.cleared&&q.colors.every((n,i)=>n===q.target[2-i]);
     return {aligned:true,status:'晶柱光序 '+q.colors.map(n=>['青','金','紫'][n]).join(' / ')}
   }
   if(type==='furnace'&&kind==='valve'){
     q.valves[p.index]=!q.valves[p.index];q.pressure=Math.max(0,Math.min(4,q.valves.reduce((sum,on,i)=>sum+(on?[2,-1,1][i]:0),0)));
     if(q.pressure>=3)for(const m of t.field.mobs)if(!m.dead&&!m.passive)m.state='chase';
     q.mainReady=q.pressure===2;q.secretReady=t.cleared&&q.pressure===0;
     return {aligned:true,status:'熔炉压力 '+q.pressure+'　·　主路 2　·　密室 0'}
   }
   return null
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜机关每操作一次答一题。出题、提交都校验位置和前置条件，机关题独立计数。
 const quizKinds=new Set(['tree','wall','lamp','mill','crate','prism','valve','main','west','east','beacon']);
 const needsAnswer=(q,p)=>q.type==='signal'||quizKinds.has(p.kind);
 const mechanismLoss=r=>Math.round(r.maxHp*.04*1000)/1000;
 function inspectPoint(r,id){
   const t=r.tiles[r.pos],q=t?.quest;
   if(!q||r.battle||r.done||!r.hero||r.hp<=0)return null;
   const p=q.points.find(o=>o.id===id);
   if(!p||p.done||!(Math.hypot(p.x-r.hero.x,p.z-r.hero.z)<=2.401))return null;
   if(t.cleared&&!(q.type==='tide'&&['wreck','west','east'].includes(p.kind))&&!['secret','warehouse','mill','prism','valve'].includes(p.kind))return null;
   const living=t.field?.mobs.filter(m=>!m.dead).length||0;
   if(t.polluted&&living>0)return {locked:'雾核污染仍在扩散：清理本区全部怪物后才能操作主任务，剩余 '+living+' 只。'};
   if(p.kind==='main'&&!q.mainReady)return {locked:'主事件尚未完成，先按当前群系的环境线索操作。'};
   if(p.kind==='tree'&&!q.clue)return {locked:'先查看回声记录，确认三棵树的回应顺序。'};
   if(p.kind==='wall'&&!q.clue)return {locked:'先调查爆破注记。'};
   if(p.kind==='wall'&&q.route)return {locked:'另一侧通道已经坍塌，本次只能选择已打开的路线。'};
   if(p.kind==='crate'&&!q.clue)return {locked:'先查看货运单和装船标记。'};
   if(q.type==='tide'&&p.kind!=='gauge'&&!q.gaugeRead)return {locked:'先调查岸边的潮汐标尺，了解水闸与航道。'};
   if(p.kind==='beacon'&&!(q.gates?.west||q.gates?.east))return {locked:'先开启至少一座潮汐闸，露出通往对岸的航道。'};
   return {t,q,p}
 }
 function applyWork(r,{t,q,p}){
   if(q.type==='tide')return workTide(r,t,q,p);
   if(['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type))return workBiome(r,t,q,p);
   if(q.type==='trace'&&q.points[q.progress]!==p)return null;
   if(q.type==='signal'){
     p.rot=(p.rot+1)%4;
     if(p.rot!==p.goal)return {rot:p.rot,aligned:false};
   }
   p.done=true;q.progress++;
   const badgeGold=q.progress===q.points.length?completeQuest(r,t):0;
   return {aligned:true,complete:t.cleared,progress:q.progress,badgeGold}
 }
 // 取消、移动、重载不增加题序。未作答时再打开同一机关，词条和选项顺序保持不变。
 function mechanismQuestion(r){
   const words=byBand.get(r.band??1)||[];
   if(!words.length)return null;
   const n=r.mechanismCount||0,seed=r.seed+'|mechanism|'+r.level;
   const order=mix(words,seed,Math.floor(n/words.length));
   for(let i=0;i<words.length;i++){
     const w=order[(n+i)%words.length];
     const question=makeQ(w,r.level,seed+'|'+n+'|'+w.id);
     if(question)return question
   }
   return null
 }
 function work(r,id){
   const point=inspectPoint(r,id);
   if(!point||point.locked)return point;
   if(!needsAnswer(point.q,point.p)){delete r.mechanism;return applyWork(r,point)}
   const pending=r.mechanism;
   if(pending&&pending.pos===r.pos&&pending.id===id)return pending;
   const question=mechanismQuestion(r);
   if(!question)return {locked:'当前词库暂无可用题目。'};
   const token=r.mechanismSerial=(r.mechanismSerial||0)+1;
   return r.mechanism={id,pos:r.pos,token,question}
 }
 function cancelMechanism(r,token){
   if(!r.mechanism||r.mechanism.token!==token)return false;
   delete r.mechanism;return true
 }
 function answerMechanism(r,id,token,text){
   const pending=r.mechanism;
   if(!pending||pending.token!==token||pending.pos!==r.pos||pending.id!==id)return null;
   const point=inspectPoint(r,id);
   if(!point||point.locked||!needsAnswer(point.q,point.p))return null;
   const q=pending.question,w=rows.get(q.id);
   if(!w||typeof text!=='string'||!norm(text))return null;
   const ok=q.mode==='C'?w.accept.some(v=>norm(v)===norm(text)):q.key===text;
   delete r.mechanism;
   r.mechanismCount=(r.mechanismCount||0)+1;
   const result={id:q.id,mode:q.mode,correct:q.key,ok,loss:0,step:null};
   if(ok){
     r.stats.ok++;result.step=applyWork(r,point)
   }else{
     r.stats.bad++;result.loss=mechanismLoss(r);
     r.hp=Math.max(0,Math.round((r.hp-result.loss)*1000)/1000);
     if(!r.hp)r.done=true
   }
   return result
 }
 // 工牌随最新主目标记录最低档，来回穿越已开的区域不重置。旧档里未记录的进度不补发。
 function updateBadge(r){
   const t=r?.tiles?.at(-1);
   if(t&&!t.cleared){
     const stats=buffs(r);
     if(t.badgeFloor>0)t.badgeFloor=Math.min(t.badgeFloor,stats.badge);
     if(!r.training)journey?.update?.(r,stats)
   }
 }
 function claimBadge(r,t){
   if(t.cleared||t!==r.tiles.at(-1)||!t.badgeFloor)return 0;
   const gold=Math.min(t.badgeFloor,buffs(r).badge);
   t.badgeFloor=0;
   return gold
 }
 function completeQuest(r,t){
   if(t.cleared)return 0;
   const gold=claimBadge(r,t);
   if(!r.training)journey?.complete?.(r,t,buffs(r));
   t.cleared=true;r.stats.explored=(r.stats.explored||0)+1;r.gold+=12+gold+(ascent?.gold(r)||0);
   return gold
 }
 const relicPower={
   salt:[1,2,3],badge:[1,2,3],bottle:[2,3,4],timer:[.5,.75,1],
   pen:[2,3,4],bell:[2,3,4],rain:[3,4,5],ruler:[1,1.5,2],
   fan:[5,7,9],mirror:[5,7,9],tube:[1,2,3],core:[8,10,12]
 };
 function buffs(r){
   const items=r.pack?.items,lit=r.lit;
   const equipped=k=>items?Object.hasOwn(items,k):r.relics?.includes(k);
   const active=lit?.strong&&equipped(lit.item)?seals[lit.kind]?.effect:null;
   const stats={atk:0,def:0,heal:0,charge:0,burst:0,...active,duration:(r.job==='keeper' ? .4 : 0)+(active?.duration||0)};
   // 署名：Codex（OpenAI）｜2026-12-25｜并联端点、三批遗物的战前快照、命中与补给事件。
   const tier=k=>lit?.item===k?(lit.strong?2:1):r.job==='mechanic'&&lit?.strong&&lit.parallel===k?1:0;
   for(const k in relicPower)stats[k]=equipped(k)?relicPower[k][tier(k)]:0;
   root.FogRelics?.snapshot(r,stats,equipped,tier,giftType);
   if(!r.training)journey?.snapshot?.(r,stats,equipped,tier,giftType);
   return stats
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜按全局驱雾次数加强普通怪与首领，预览和开战共用公式，倍率随战斗存档。
 // 署名：Codex（OpenAI）｜2026-12-25｜地图可预览下一次驱雾的倍率，预览不写入冒险。
 function growth(r,extra=0){
   const count=r.tiles.length-1+extra; // 零号哨站和独立试炼均不计入驱雾次数。
   return {count,hp:1+base.hpGrowth*count,damage:1+base.damageGrowth*count};
 }
 function preview(r,enemy,scale=growth(r)){
   if(deep?.is(enemy))return Math.round(deep.roster[enemy].hp*cfg.levels[r.level-1].hp);
   const health=enemy==='boss'?72:enemy==='hawks'?50:beasts[enemy]?.hp??32;
   return Math.round(health*scale.hp*cfg.levels[r.level-1].hp);
 }
 // 双生风隼是同一个地图目标，保留双血条与单隼强化。普通混战按参战数固定倍率，不在击杀时改写预告。
 const groupHp=[0,1,.82,.70], groupDamage=[0,1,.75,.60];
 const optionalChallenge=(r,m)=>!r.training&&root.FogFauna&&m.id!=null&&/^[EL]\d\d$/.test(m.kind);
 function resolveGroup(r,ids){
   const t=r.tiles[r.pos];
   if(!t||r.battle||r.done||r.hp<=0)return null;
   if(t.quest&&ids===undefined)return null;
   const field=t.field?.mobs;
   if(ids===undefined){
     if(t.cleared)return null;
     // 老存档、独立试炼和无地图调用继续接受原接口。
     if(!field){
       if(!Object.hasOwn(enemies,t.enemy)||t.polluted&&beasts[t.enemy])return null;
       if(r.training?.pair&&t.enemy==='M03')return [{kind:'M03',id:null,main:true},{kind:'moss',id:null,main:false}];
       return [{kind:t.enemy,id:null,main:true}]
     }
     ids=[field.find(m=>m.main)?.id];
   }
   if(!Array.isArray(field)||!Array.isArray(ids)||ids.length<1||ids.length>3||new Set(ids).size!==ids.length)return null;
   const group=Array.from(ids,id=>id==null?null:field.find(m=>m.id===id));
   if(group.some(m=>!m||m.dead||m.wild?.echo||!Object.hasOwn(enemies,m.kind)||(m.main&&t.cleared)))return null;
   if(group.some(m=>mainBoss(m.kind))&&group.length!==1)return null;
   if(group.filter(m=>m.main).length>1||!newGroupAllowed(group,t.polluted))return null;
   if(optionalChallenge(r,group[0])){
     const used=r.wildChallenge;
     if(!r.tiles[6]?.cleared||used&&(used.id!==group[0].id||used.kind!==group[0].kind))return null
   }
   return group;
 }
 function describeGroup(r,group,scale=growth(r)){
   const t=r.tiles[r.pos],main=group.some(m=>m.main),elite=!!t.polluted;
   const stats=buffs(r),tubeStart=Number(stats.tube>0),carried=Math.min(stats.tube,r.stored||0);
   const otherCharge=(giftType(r.pending)===2?slice.scatteredCharge:0)+Number(t.perk===1&&!t.started&&(!t.cleared||!!t.quest))+tubeStart+carried+stats.charge;
    const towerUsed=!!r.towerCharge&&otherCharge<base.baseChargeCap;
    const charge=Math.min(base.baseChargeCap,otherCharge+Number(towerUsed));
   const foes=group.map(({kind})=>({kind,hp:Math.max(1,Math.round(preview(r,kind,scale)*groupHp[group.length]*(elite?1.2:1)))}));
   if(foes[0].kind==='hawks')foes.push({...foes[0]});
    return {main,charge,foes,elite,towerUsed,tubeStart,carried}
 }
 function groupPreview(r,ids){
   const group=resolveGroup(r,ids);
   return group?describeGroup(r,group):null
 }
 const armorAward=(b,e)=>e.intent.armorAward??(e.kind==='M06'?Math.min(b.charge,2)*4:e.kind==='R01'?8:10);
 function intentLabel(b,e){
   const m=e.intent;
   const label=ruleById[e.kind]?.label?.(b,e,m);
   if(label!=null)return label;
   if(m.effect==='armor'){
     const points=armorAward(b,e);
     return '护甲 +'+(root.FogGear?.newArmor?.(b,e,points,true)??points)
   }
   if(m.effect==='heal')return '回复 '+(m.heal??6);
   if(m.effect==='siphon')return '吸能 1';
   const hit=m.damage+' 伤'+(m.buff?' · 加成 +'+m.buff:'');
   if(m.ring===1)return m.damage+'×2 / 1.5s';
   if(m.ring===2)return '余响 '+hit;
   if(m.hammers!=null)return hit+' · '+m.hammers+' 槌';
   if(m.web!=null)return hit+(b.foes[m.web].silk?' · 牵丝':' · 断丝');
   if(m.name==='验资'&&b.charge>=3)return hit+' · 自损 12';
   if(m.name==='鼓炉')return hit+(m.broken?' · 破甲':'');
   return deep?.label(b,e,hit)??hit
 }
 function releaseSilk(b,owner){
   const guarded=b.foes[owner.intent?.web];
   if(guarded){guarded.silk=0;delete guarded.silkSource}
 }
 function breakKiln(e){
   const m=e.intent;
   if(m.name==='鼓炉'&&!m.broken&&e.armor<=0){
     m.broken=true;m.damage=Math.round(8*m.scale)
   }
 }
 function intention(b,i){
   const e=b.foes[i],kind=e.kind??b.enemy,rand=rng(b.seed,'intent',i,e.turn++)();
   let move;
   const strikes={
    moss:[['滚动',9,10],['晒太阳',7,0,'heal']],crab:[['砸壳',8,18],['缩壳',6,0,'armor']],
    moth:[['振翅',8,9],['闪光',10,0,'siphon']],boss:[['横扫',9,10],['落锚',12,18]],
    // Codex（OpenAI）｜2026-12-24｜按试玩配置读取单隼强化参数。
    hawks:[['风刃',12,9],['疾风连斩',slice.hawkEnraged.seconds,slice.hawkEnraged.damage]]};
   const species=beasts[kind];
   if(species){
     const second=e.turn%2===0;
     move=ruleById[kind]?.choose?.(b,e,i)??species.moves[Number(second)];
     if(second&&kind==='M05'&&e.foiled)move=['俯冲',14,15];
     if(second&&kind==='E02'&&e.foiled)move=['角撞',12,10];
     if(second&&kind==='R02'&&e.hp===e.max){e.turn++;move=species.moves[0]}
     e.foiled=false
   }
   else if(deep?.is(kind))move=deep.choose(b,e,rand);
   else if(kind==='hawks')move=strikes.hawks[Number(b.foes.some(f=>f.hp<=0))];
   else{
     let alt=rand>=(kind==='boss'?.5:.65);
     if(kind==='moss'&&e.hp===e.max||kind==='moth'&&!b.charge||e.intent?.effect)alt=false;
     if(kind==='boss'&&e.hp<=e.max/2&&!e.enraged){alt=true;e.enraged=true}
     move=strikes[kind][Number(alt)];
   }
   const [name,baseDuration,dmg,effect]=move;
   // 递砖和领唱只强化下一次新起手的伤招，先加基础值，再应用组队及难度倍率。
   const buff=dmg>0&&e.nextBuff?Math.min(20-dmg,e.nextBuff):0;
   if(buff)delete e.nextBuff;
   const duration=Math.max(.5,baseDuration*(b.mutation===0?.8:1)-(ascent?.advance(b,i,e.turn)||0));
   const boss=mainBoss(kind);
   // 旧存档没有倍率快照，沿用当时的普通怪区块倍率和固定首领强度，保留已经预告的招式。
   const power=deep?.is(kind)?1:b.growth?.damage??(boss?1:1+base.damageGrowth*b.step);
   const mult=cfg.levels[b.level-1].damage*(boss?power:power*groupDamage[b.foes.length]);
   e.left=duration;
   if(i&&e.turn===1){
     const previous=b.foes[i-1],prior=previous.intent;
     const last=previous.left+(prior.ring===1?((prior.repeatCount??2)-1)*(prior.gap??1.5):0);
     e.left=boss?duration+5:Math.max(duration+4*i,last+3)
   }
   const m=e.intent={name,duration:e.left,damage:Math.round((dmg+buff)*mult),effect};
   if(buff)m.buff=buff;
   if(b.deep)deep.decorate(b,e,m,i,mult);
   if(ruleById[kind]){
     m.scale=mult;
     ruleById[kind].intent?.(b,e,m,i);
     return
   }
   if(!species||e.turn%2===0)return;
   if(kind==='M01'){m.hammers=2;m.scale=mult}
   if(kind==='M02'||kind==='E02')m.ring=1;
   if(kind==='M03'){
     const other=b.foes.findIndex(f=>f!==e&&f.hp>0);
     m.web=other<0?i:other;
     const guarded=b.foes[m.web];
     guarded.silk=12;guarded.silkSource=i
   }
   if(kind==='M08'){e.armor=root.FogGear?.newArmor?.(b,e,12)??12;m.scale=mult}
 }
 function begin(r,ids){
   const group=resolveGroup(r,ids);if(!group)return false;
   const tile=r.tiles[r.pos],elite=!!tile.polluted;
    const scale=growth(r),{main,charge,foes,towerUsed}=describeGroup(r,group,scale),enemy=group[0].kind;
   const seed=r.seed+'-'+r.pos+(group[0].id==null?'':'|'+JSON.stringify(group.map(m=>m.id)));
   const deck=deal(group.map(m=>m.kind),seed,r.level,r.band??1),mutation=elite?tile.polluted.kind:null;
   if(!r.training)root.FogGear?.ensure?.(r);
   updateBadge(r);
   const b={seed,level:r.level,step:r.pos,growth:scale,enemy,main,elite,mutation,deck,order:deck.slice(),n:0,ok:0,wrong:[],errors:{},streak:0,boost:false,charge,
     gift:r.pending,shield:0,guard:0,raised:false,healed:false,stats:buffs(r),target:0,elapsed:0,
     gear:r.training?{}:(root.FogGear?.forKit?.(r.gear?.slots,r.station?.kit)??{...r.gear?.slots}),attackBase:r.atk,counts:{pen:0,bell:0,rain:0,mirror:0,fan:0,core:0},
     coreReady:false,mirrorReady:false,heat:0,timerUsed:false,rulerUsed:false,
     foes:foes.map(({kind,hp},i)=>({kind,mobId:(group[i]??group[0]).id,hp,max:hp,armor:0,turn:0,jamTurn:0,mutated:false})),over:null};
   b.strongSeal=!!r.lit?.strong;
   if(r.ascent)b.ascent=r.ascent.level;
   if(!r.training)books?.begin(r,b);
   root.FogArts?.begin(r,b);
   deep?.start(r,b);
   b.foes.forEach((_,i)=>intention(b,i));nextQ(b);
   // 署名：Codex（OpenAI）｜2026-12-25｜按本战穿戴快照处理地方装备的开场、主副击、防护、治疗和读条。
   root.FogGear?.opening?.(r,b);
   root.FogForge?.opening(r,b);
   if(b.ascent)ascent?.opening(b);
    root.FogRelics?.begin(r,b,tile);
    emit('begin',r,b,tile);
    battleRules(b)?.check?.(r,b);
    if(b.deep)deep.check(r,b);
    if(optionalChallenge(r,group[0]))r.wildChallenge={id:group[0].id,kind:enemy};
    if(towerUsed)r.towerCharge=0;
    r.battle=b;r.stored=0;r.pending=null;r.tiles[r.pos].started=true;return true
 }
 function end(r){
   const b=r.battle;
   if(b.over)return;
   battleRules(b)?.check?.(r,b);
   if(b.ascent)ascent?.check(b);
   if(b.deep)deep.check(r,b);
   if(!r.training)tactics?.checkKills?.(r,b);
   for(const e of b.foes)if(e.hp<=0){releaseSilk(b,e);if(e.silk){e.silk=0;delete e.silkSource}}
   if(r.hp<=0){b.over='lose';r.done=true}
   else if(b.foes.every(e=>e.hp<=0)){
     const t=r.tiles[b.step],main=b.main!==false;
     const ids=new Set(b.foes.map(e=>e.mobId).filter(id=>id!=null));
     b.over='win';b.loot=0;r.stored=Math.min(b.charge,b.stats.tube||0);
     const hpBeforeBottle=r.hp;
     b.bottleHeal=b.charge>r.stored?Math.min(r.maxHp-r.hp,b.stats.bottle||0):0;
     r.hp+=b.bottleHeal;
     root.FogRelics?.victory(r,b,t);
     emit('victory',r,b,t,hpBeforeBottle);
     b.victoryHeal=r.hp-hpBeforeBottle;
     const dropped=[];
     let optional=0;
     for(const m of t.field?.mobs||[]){
       // 旧版读入的进行中战斗没有地图实体编号，胜利时仅移除该区块守卫。
       if(m.dead||!(ids.has(m.id)||(!ids.size&&main&&m.main)))continue;
       m.dead=true;dropped.push(m.id);
       if(!m.main)optional++;
     }
     const allDead=(t.field?.mobs||[]).every(m=>m.dead);
     if(t.polluted&&allDead&&!t.polluted.rewarded){
       t.polluted.rewarded=true;r.stats.polluted=(r.stats.polluted||0)+1;b.loot+=20;b.pollutionReward=true;
     }
     const guardComplete=!t.cleared&&!t.quest&&(!t.polluted?main:allDead);
     if(guardComplete){
       if(!r.training)journey?.complete?.(r,t,b.stats);
       b.badgeGold=claimBadge(r,t);b.loot+=b.badgeGold;
       t.cleared=true;r.stats.kills++;
       b.loot+=(b.step%6===0?30:12)+(ascent?.gold(r)||0);
       if(b.step===limit(r))r.done=true;
       else if(sailing(r)&&b.step>0&&b.step%6===0&&main){
         b.gateHeal=Math.min(r.maxHp-r.hp,r.maxHp*.25);r.hp+=b.gateHeal
       }
     }
     r.stats.optional=(r.stats.optional||0)+optional;
     b.loot+=6*optional;r.gold+=b.loot;
     if(!r.training)root.FogGear?.reward?.(r,b,t,dropped,!!b.pollutionReward);
     if(!r.training)root.FogLearn?.victory?.(r,b,t);
   }
   else if(b.foes[b.target].hp<=0)b.target=b.foes.findIndex(f=>f.hp>0)
 }
 function answer(r,text){
   const b=r.battle;
   if(!b||b.over)return null;
   const q=b.q,w=rows.get(q.id);
   const ok=q.mode==='C'?w.accept.map(norm).includes(norm(text)):text===q.key;
   const full=b.charge>=base.baseChargeCap; // Codex（OpenAI）｜2026-12-24｜充能前已满才提示溢出。
   let loss=0,prevented=0,echo=0,delay=0;b.n++;
   if(r.job==='scribe'&&!b.inkUsed){
     b.inkChain=ok?(b.inkChain||0)+1:0;
     if(ok&&(b.inkChain>=3||q.mode==='C'))b.inkReady=true;
   }
   if(ok){
     b.ok++;r.stats.ok++;b.charge=Math.min(base.baseChargeCap,b.charge+1);
     b.wrong=b.wrong.filter(x=>x!==q.id);
     if(++b.streak>=2&&b.stats.pen&&(!b.counts||b.counts.pen<2))b.boost=true;
     if(q.mode==='C'&&b.stats.timer&&!b.timerUsed&&b.foes[b.target].intent.ring!==2){b.timerUsed=true;delay+=b.stats.timer}
     if(b.ok>=4&&b.stats.ruler&&!b.rulerUsed&&b.foes[b.target].intent.ring!==2){b.rulerUsed=true;delay+=b.stats.ruler}
     if(delay){
       const foe=b.foes[b.target],m=foe.intent;
       delay=Math.min(3-(m.relicDelay||0),delay);
       m.relicDelay=(m.relicDelay||0)+delay;
       foe.left+=delay;m.duration+=delay
     }
   }else{
     r.stats.bad++;b.streak=0;
     if(b.ascent)ascent?.miss(b);
     if(!b.wrong.includes(q.id))b.wrong.push(q.id);
     b.errors[q.id]=(b.errors[q.id]||0)+1;
     loss=r.maxHp*cfg.levels[r.level-1].wrongPercent/100;
     if(!b.rainUsed&&b.stats.rain){
       // 老战斗的快照没有 counts，保留当时的一次性比例减伤。
       if(b.counts){b.rainUsed=++b.counts.rain>=2;prevented=Math.min(loss,b.stats.rain)}
       else{b.rainUsed=true;prevented=loss*b.stats.rain/3}
       loss-=prevented;
     }
     r.hp=Math.max(0,Math.round((r.hp-loss)*1000)/1000);
     if(b.mutation===2&&r.hp>0){echo=1.5;for(const e of b.foes)if(e.hp>0)e.left=Math.max(.05,e.left-echo)}
   }
   if(ok&&b.station)delay+=books?.answer(r,b,q)||0;
   root.FogRelics?.answer(b,ok,q.mode,full);
   emit('answer',r,b,ok,q.mode,full,loss);
   battleRules(b)?.answer?.(r,b,ok,full);
   const lightAid=root.FogArts?.answer(b,ok,q.mode);if(lightAid)r.hp=Math.min(r.maxHp,r.hp+lightAid);
   end(r);if(!b.over)nextQ(b);return {ok,loss,prevented,echo,delay,id:q.id,mode:q.mode,overflow:ok&&full};
 }
  // 署名：Codex（OpenAI）｜2026-12-25｜试炼场可比较三种盾和两种攻击，冒险继续使用原技能组。
  // 试炼场保留原来的对照组。额外手册仅限已学习的正式冒险。
  const shields={
    basic:{name:'基础盾',cost:1,power:base.shield,seconds:base.shieldSeconds},
    echo:{name:'回声盾',cost:2,power:24,seconds:2.5},
    thin:{name:'薄壳',cost:1,power:21,seconds:1.2}
  };
  const attacks={
    overload:{name:'过载',cost:3,perCharge:10},
    tide:{name:'潮汐',cost:3,multi:16,single:26}
  };
  function loadout(r){
    const choice=r.training||r.battle?.station?.kit||r.station?.kit;
    const shield=shields[choice?.shield]||shields.basic,attack=attacks[choice?.attack]||attacks.overload;
    const defense=r.learning&&!r.training&&shield===shields.basic?'防御':shield.name;
    const kit={shield,attack,names:['轻击',defense,attack.name,'急救','截频'],costs:[1,shield.cost,attack.cost,2,2],blocked:{},locked:Array(5).fill(false)};
    if(!r.training){
      books?.loadout(r,kit,choice);
      root.FogServices?.loadout?.(r,kit)
    }
    root.FogRelics?.loadout(r,kit,kit.attack===attacks.overload);
    if(!r.training){
      attacksFx?.loadout?.(r,kit,kit.attack===attacks.overload);
      tactics?.loadout?.(r,kit,kit.attack===attacks.overload)
    }
    root.FogGear?.loadout?.(r,kit);
    if(!r.training){
      if(!kit.heal)journey?.loadout?.(r,kit,kit.attack===attacks.overload);
      books?.finishLoadout(r,kit)
    }
    root.FogArts?.loadout(r,kit);
    if(r.learning&&!r.training&&!root.FogArts)for(let k=2;k<5;k++){
      kit.locked[k]=true;kit.names[k]='未领悟';kit.blocked[k]='招式尚未载入'
    }
    return kit
  }
  function strike(b,foe,amount,bypass=false,activeArmor=0,feedback=null){
    const rules=ruleById[foe.kind],hpBefore=foe.hp,armorBefore=foe.armor;
    amount=rules?.beforeStrike?.(b,foe,amount,bypass)??amount;
    if(feedback)feedback.delivered=(feedback.delivered||0)+amount;
    if(foe.silk){
      const caught=Math.min(foe.silk,amount);
      if(feedback)feedback.silk+=caught;
      foe.silk-=caught;amount-=caught;
      if(!foe.silk)delete foe.silkSource
    }
    const absorbed=bypass?0:Math.min(amount,foe.armor);foe.armor-=absorbed;
    if(feedback)feedback.armor+=absorbed;
    breakKiln(foe);
    if(activeArmor>0&&!foe.armor)rules?.breakArmor?.(b,foe);
    foe.hp=Math.max(0,foe.hp-amount+absorbed);
    rules?.afterStrike?.(b,foe,hpBefore,armorBefore);
    if(b.mutation===1&&foe.hp>0&&foe.hp<=foe.max/2&&!foe.mutated){
      const gain=root.FogGear?.newArmor?.(b,foe,12)??12;
      foe.mutated=true;foe.armor+=gain;return gain
    }
    return 0
  }
 // 技能预览是只读的。主副目标、护甲和首次效果都在扣充能前锁定。
 function sideIndex(b,strongest=false){
   let best=-1;
   const low=!strongest&&(b.gear?.a1==='JG03'||b.gear?.a2==='JG03');
   for(const [i,f] of b.foes.entries()){
     if(i!==b.target&&f.hp>0&&(best<0||(low?f.hp<b.foes[best].hp:f.hp>b.foes[best].hp)))best=i
   }
   return best
 }
 const accessory=(slots,id)=>slots.a1===id||slots.a2===id;
 function skillPreview(r){
   const b=r.battle;
   const stats=b?.stats||buffs(r);
   const gear=b?(b.gear||{}):(r.training?{}:root.FogGear?.forKit?.(r.gear?.slots,r.station?.kit)??r.gear?.slots??{});
   const {weapon,armor}=gear,kit=loadout(r),{shield,attack}=kit;
   const foe=b?.foes[b.target],first=!b?.raised;
   const gift=giftType(b?b.gift:r.pending),counts=b?.counts;
   const basic=shield===shields.basic;
   const bell=(!b||counts)?(basic&&(counts?.bell||0)<2?stats.bell:0):stats.bell;
   const light=(b?.attackBase??r.atk)+(stats.atk||0)+(gift===0?slice.straightAtk:0)
     +(b?.boost?stats.pen:0)+(b?.mirrorReady?stats.mirror:0)+(b?.coreReady?stats.core:0)
     +(weapon==='maul'?1:weapon==='lamp'||weapon==='hooks'?-1:weapon==='sprout'&&!foe?.lightHit?3:0);
   const block=shield.power+bell+(stats.def||0)+(gift===1?slice.bendShield:0)
     +(basic?((armor==='shell'?5:armor==='vine'?2:0)+(first&&accessory(gear,'nut')?4:0)-(first&&weapon==='maul'?2:0)):0);
   const seconds=shield.seconds+(stats.duration||0)+(basic?(armor==='shell'?-1.5:armor==='veil'?1.2:0):0);
   const live=b?b.foes.filter(e=>e.hp>0).length:1;
   const used=attack===attacks.overload?(kit.overloadUse??b?.charge??attack.cost):kit.costs[2];
   const fan=b?.lastSkill===0&&counts?.fan<2?stats.fan:0;
   const overload=attack!==attacks.overload?(live===1?attack.single:attack.multi):
     attack.perCharge*used+(stats.burst||0)+fan+(weapon==='lamp'?5:0)
       +(foe?.intent?.name==='聚光'&&!foe.intent.refracted?(used===3?10:used===4?5:0):0)
       +(used===5&&accessory(gear,'weight')?6:0)+(used===3&&(!b||b.charge===3)&&accessory(gear,'valve')?7:0);
   const preview={light,shield:block,seconds:Math.round(seconds*1000)/1000,
     heal:18+(stats.heal||0)+(accessory(gear,'herb')?6:0),overload,
     jam:accessory(gear,'fork')?4:2.5,sideLight:live>1&&weapon==='hooks'?4:0,
     sideOverload:live>1&&attack===attacks.overload&&accessory(gear,'prism')?6:0,
     strip:accessory(gear,'claw')?Math.min(6,foe?.armor||0):0};
   if(!r.training)books?.preview(r,preview,kit,stats,basic);
   root.FogGear?.preview?.(r,preview,used,kit,stats);
   root.FogForge?.preview(r,preview);
   root.FogRelics?.preview(r,preview,kit,stats,basic,attack===attacks.overload);
   if(b?.inkReady){preview.light+=5;if(attack===attacks.overload)preview.overload+=5}
   if(b)battleRules(b)?.preview?.(r,b,preview,used,kit);
   // 斩杀修正必须最后计算，依据实际丝幕、护甲和其它全部加成。
   if(!r.training){
     const ordinary=attack===attacks.overload;
     tactics?.preview?.(r,preview,kit,stats,basic,ordinary);
     journey?.preview?.(r,preview,kit,stats,basic,ordinary);
   }
   root.FogArts?.preview(r,preview,kit,used);
   if(b?.deep)deep.preview(b,preview);
   if(!r.training)attacksFx?.preview?.(r,preview,kit,stats,basic,attack===attacks.overload);
   if(b)battleRules(b)?.finishPreview?.(r,b,preview);
   if(!r.training)books?.finish(r,preview,kit);
   if(r.ascent)ascent?.preview(r,preview);
   if(kit.blocked[3]&&gear.armor==='DX10')preview.heal=0;
   if(r.learning&&!r.training){
     preview.locked=kit.locked;
     if(kit.locked[2])preview.overload=preview.sideOverload=preview.stripOverload=0;
     if(kit.locked[3])preview.heal=0;
     if(kit.locked[4])preview.jam=0
   }
   // 法术独占实际栏位，不能同时预告被替换的过载、急救或截频。
   if(kit.spells?.[2])preview.overload=preview.sideOverload=preview.stripOverload=0;
   if(kit.spells?.[3])preview.heal=0;
   if(kit.spells?.[4])preview.jam=0;
   preview.spellPlans={};
   if(b&&!b.over)for(const [key,spell] of Object.entries(kit.spells||{})){
     if(kit.blocked[key]||kit.locked[key])continue;
     preview.spellPlans[key]=bindPlan(b,root.FogSpells.planCast(r,+key,spell,battleRules(b)))
   }
   return preview
 }
 // 轻击先消耗之前准备好的标记，再将本招实际花费记入下一轮蓄热。
 function spendHeat(b,used){
   if(!b.stats.core||b.coreReady||b.counts.core>=2)return;
   b.heat+=used;
   if(b.heat>=4){b.heat=0;b.coreReady=true}
 }
 // Codex（OpenAI）｜2026-12-24｜过载消耗当前全部充能。后续版本已允许连续施放。
 // 对外槽位 1–5，内部 k 从零起。引用当前战斗的序号，不执行来自界面的缓存效果。
 const plannedFor=new WeakMap(),casting=new WeakSet();
 function bindPlan(b,p){
   const {castId,slot,skillId,actionId,target}=p;
   plannedFor.set(p,{b,castId,slot,skillId,actionId,target});
   return p
 }
 function planCast(r,slot,target=r?.battle?.target){
   const b=r?.battle,k=slot-1;
   if(!b||b.over||!Number.isInteger(slot)||slot<1||slot>5||!Number.isInteger(target)||!(b.foes[target]?.hp>0))return null;
   const view=b.target===target?r:{...r,battle:{...b,target}};
   const kit=loadout(view);
   if(kit.locked[k]||kit.blocked[k])return null;
   const spell=kit.spells?.[k];
   if(spell)return bindPlan(b,root.FogSpells.planCast(view,k,spell,battleRules(b)));
   if((k===1&&b.guard>0)||(k===3&&(b.healed||r.hp===r.maxHp))||
      (k===4&&(b.foes[target].intent.ring===2||b.foes[target].jamTurn===b.foes[target].turn)))return null;
   const p=skillPreview(view);
   if(k===3&&p.healWait)return null;
   const spent=k===2&&kit.attack===attacks.overload?(kit.overloadUse??b.charge):kit.costs[k];
   return bindPlan(b,{castId:(b.castSerial||0)+1,slot,actionId:k,skillId:b.arts?.ids[k]||kit.names[k],target,spent,
     counterType:k===0?'light':k===2&&kit.attack!==attacks.tide?'heavy':'none',tags:[['attack','shield','attack','heal','delay'][k]],
     effects:p,procs:p.procs?.[k]||[]})
 }
 function commitCast(r,request){
   const b=r?.battle,ticket=plannedFor.get(request);
   if(!b||b.over||ticket?.b!==b||ticket.castId!==(b.castSerial||0)+1)return null;
   for(const key of ['castId','slot','skillId','actionId','target'])if(ticket[key]!==request[key])return null;
   const move=executeCast(r,ticket.slot-1,ticket);
   if(move)plannedFor.delete(request);
   return move
 }
 function skill(r,k){return executeCast(r,k)}
 // 仅保留原始选择。扣费前重读当前状态，拒绝重入，未成功时还原光标。
 function executeCast(r,k,ticket){
   const b=r?.battle;
   if(!b||b.over||casting.has(b)||!Number.isInteger(k)||k<0||k>4)return null;
   const target=ticket?.target??b.target;
   if(!Number.isInteger(target)||!(b.foes[target]?.hp>0))return null;
   const old=b.target;
   let move;
   casting.add(b);
   try{
     b.target=target;
     move=applySkill(r,b,k,ticket);
     return move
   }finally{
     if(!move)b.target=old;
     casting.delete(b)
   }
 }
 function applySkill(r,b,k,ticket){
   const kit=loadout(r),{shield,attack,costs}=kit,price=costs[k];
   if(kit.locked[k]||kit.blocked[k]||price===undefined||b.charge<price)return null;
   if(ticket&&(ticket.skillId!==(b.arts?.ids[k]||kit.names[k])||ticket.actionId!==(kit.spells?.[k]?k+3:k)))return null;
   if(kit.spells?.[k]){
     const rules=battleRules(b),spell=kit.spells[k];
     const move=root.FogSpells.cast(r,k,spell,strike,rules,undefined,emit);
     if(move){spendHeat(b,price);end(r)}
     return move
   }
   if((k===1&&b.guard>0)||(k===3&&(b.healed||r.hp===r.maxHp)))return null;
   const target=b.target,foe=b.foes[target];
   if(k===4&&(foe.intent.ring===2||foe.jamTurn===foe.turn))return null;
   const used=k===2&&attack===attacks.overload?(kit.overloadUse??b.charge):price;
   const preview=skillPreview(r),last=b.lastSkill,rules=battleRules(b),startArmor=foe.armor;
   if(k===3&&preview.healWait)return null;
   const sideAmount=k===0?preview.sideLight:k===2?preview.sideOverload:0;
   const sideTarget=sideAmount?sideIndex(b,k===2&&kit.variant==='fork'):-1;
   emit('beforeCast',r,b,k,target,preview,used);
   rules?.beforeCast?.(r,b,k,target,preview,used);
   const castState=root.FogGear?.beforeCast?.(r,k,preview);
   if(b.station)books?.beforeCast(r,b,k,preview);
   b.lastSkill=k;b.charge-=used;let amount=0,mutationArmor=0,stripped=0;
   if(k===4){
     stripped=Math.min(foe.armor,kit.jamCap??Infinity);foe.armor-=stripped;amount=preview.jam;foe.left+=amount;foe.intent.duration+=amount;foe.jamTurn=foe.turn;
     breakKiln(foe);
     if(startArmor>0&&!foe.armor)rules?.breakArmor?.(b,foe);
    }else if(k===2&&attack===attacks.tide){
      const live=b.foes.filter(e=>e.hp>0);
       amount=preview.overload;
      for(const e of live)mutationArmor+=strike(b,e,e===foe?amount:preview.tideOther??amount);
    }else if(k===0||k===2){
     amount=k===2?preview.overload:preview.light;
     if(b.inkReady){b.inkReady=false;b.inkUsed=true}
     if(k===2&&attack===attacks.overload&&foe.intent.name==='聚光')foe.intent.refracted=true;
     if(k===0){
       if(foe.intent.hammers>0){
         const m=foe.intent;
         m.damage=Math.round((6+6*--m.hammers)*m.scale)
       }
       if(foe.kind==='M03')releaseSilk(b,foe);
       foe.lightHit=true;
       if(giftType(b.gift)===0)b.gift=null;
       if(b.boost){b.streak=0;b.boost=false;if(b.counts)b.counts.pen++}
       if(b.mirrorReady){b.mirrorReady=false;b.counts.mirror++}
       if(b.coreReady){b.coreReady=false;b.counts.core++}
     }else if(last===0&&b.stats.fan&&b.counts.fan<2)b.counts.fan++;
     stripped=k===2?(preview.stripOverload??preview.strip):preview.strip;foe.armor-=stripped;
     if(k===0&&preview.mirrorStrip)b.deep.mirrorSpent=true;
     emit('beforeHit',r,b,k,target,preview,used);
     const preHit={hp:foe.hp,armor:(k===2&&preview.bypass?0:foe.armor)+(foe.silk||0)};
     mutationArmor=strike(b,foe,amount,k===2&&preview.bypass,startArmor);
     if(k===0&&b.station)books?.light(r,b,preview,preHit.hp>foe.hp);
     if(sideTarget>=0)mutationArmor+=strike(b,b.foes[sideTarget],sideAmount);
     root.FogRelics?.hit(r,b,k,target,preHit,amount,used);
     emit('hit',r,b,k,target,preHit,amount,preview,used,strike);
   }else if(k===1){
     b.shield=amount=preview.shield;b.guard=preview.seconds;
     if(b.stats.bell&&shield===shields.basic&&b.counts?.bell<2)b.counts.bell++;
     b.refundReady=shield===shields.echo;
     b.mirrorShield=!!b.stats.mirror&&b.counts.mirror<2;
     if(giftType(b.gift)===1)b.gift=null;
     if(!b.raised)r.hp=Math.min(r.maxHp,r.hp+b.stats.salt);
     b.raised=true;
   }else{
     b.healed=true;amount=Math.min(preview.heal,r.maxHp-r.hp);r.hp+=amount;
     root.FogRelics?.aid(b,preview.heal-amount);
   }
   if(b.station)books?.cast(b,k,preview);
   root.FogRelics?.cast(r,b,k,target,stripped,shield===shields.basic,strike,used);
   const paidCharge=b.charge;
   root.FogGear?.afterCast?.(r,k,preview,castState,used,amount,strike);
   emit('cast',r,b,k,target,preview,used,stripped,strike);
   rules?.afterCast?.(r,b,k,target,preview,used);
   const oldBarrier=b.magic?.barrier||0;
   const artNote=root.FogArts?.cast(r,b,k,target,preview,used,amount);
   const gained=(b.magic?.barrier||0)-oldBarrier;
   if(gained>0)rules?.barrierGained?.(b,gained);
   b.castSerial=(b.castSerial||0)+1;
   if(b.charge>paidCharge)emit('changeCharge',r,b,paidCharge);
   spendHeat(b,used);
   const jamDamage=k===4?(preview.jamDamage||0)+(preview.jamExtra||0):0;
   end(r);return {k,castId:b.castSerial,slot:k+1,actionId:k,spent:used,amount,target,mutationArmor,stripped,sideTarget,sideAmount,jamDamage,...(artNote?{artNote}:{})};
 }
 function tick(r,dt){
   const b=r.battle,events=[];
   if(!b||b.over||!(dt>0))return events;
   const rules=battleRules(b);
   while(dt>1e-8&&!b.over){
     const alive=b.foes.filter(e=>e.hp>0);
     const delta=Math.min(dt,...alive.map(e=>e.left),b.guard>0?b.guard:Infinity,root.FogSpells?.next(b)??Infinity);
     dt-=delta;b.elapsed+=delta;
     if(b.arts?.reflect&&b.guard<=delta+1e-8)delete b.arts.reflect;
     if(b.guard>0&&(b.guard-=delta)<=1e-8){root.FogGear?.expire?.(b);root.FogRelics?.expire(r,b);b.shield=0;b.guard=0}
     for(const e of alive)e.left-=delta;
     if(root.FogSpells?.advance(r,b,delta,strike,events)){end(r);if(b.over)break}
     for(const [i,e] of b.foes.entries()){
       if(e.hp<=0||e.left>1e-8||b.over)continue;
       rules?.beforeMove?.(r,b,e,e.intent,i);
       e.armor=0;
       const m=e.intent;let guardAbsorb=0,barrierAbsorb=0,blocked=0,loss=0,refunded=0,prevented=0;
       const eventState=root.FogGear?.beforeMove?.(b,e);
       const guardLeft=b.guard,priorCharge=b.charge,shieldBefore=b.shield;
       if(m.effect==='heal'){
         const patient=b.foes[m.healTarget??i];
         if(patient?.hp>0){
           const gain=Math.min(patient.max-patient.hp,m.heal??6);
           patient.hp+=gain;
           if(m.healTarget!=null)m.healed=gain
         }
       }
       else if(m.effect==='armor')e.armor=root.FogGear?.newArmor?.(b,e,armorAward(b,e))??armorAward(b,e);
       else if(m.effect==='siphon')b.charge=Math.max(0,b.charge-1);
       else if(m.effect!=='special'){
         if(m.sail)b.deep.sailSpent=true;
         guardAbsorb=Math.min(m.damage,b.shield);b.shield-=guardAbsorb;if(!b.shield)b.guard=0;
         barrierAbsorb=root.FogSpells?.protect(b,m.damage-guardAbsorb)||0;
         blocked=guardAbsorb+barrierAbsorb;
         const uncovered=m.damage-blocked;
         // 大衣减伤不能冒充全挡，先检查这一击是否由护盾独自抵消。
         if(b.mirrorShield&&guardAbsorb>0&&guardAbsorb===m.damage){b.mirrorReady=true;b.mirrorShield=false}
         if(b.gear?.armor==='plate'&&r.hp<=r.maxHp/2)prevented=Math.min(4,uncovered);
         if(m.lamp)prevented+=deep.protect(b,m,uncovered-prevented);
         prevented+=root.FogGear?.protect?.(b,e,m,uncovered-prevented,guardAbsorb)||0;
         prevented+=root.FogRelics?.protect(b,i,guardAbsorb,uncovered-prevented)||0;
         if(!r.training){
           prevented+=attacksFx?.protect?.(r,b,i,guardAbsorb,uncovered-prevented)||0;
           prevented+=tactics?.protect?.(r,b,i,guardAbsorb,uncovered-prevented)||0;
           prevented+=attacksFx?.protectTrim?.(r,b,i,guardAbsorb,uncovered-prevented)||0
         }
         if(m.damage>0)prevented+=root.FogArts?.protect(b,uncovered-prevented)||0;
         prevented+=root.FogGear?.survive?.(r,uncovered-prevented)||0;
         const beforeHP=r.hp;
         loss=uncovered-prevented;r.hp=Math.max(0,r.hp-loss);
         if(!r.training)tactics?.injury?.(r,b,beforeHP);
         root.FogRelics?.injury(r,b,beforeHP);
          if(b.refundReady&&guardAbsorb>0&&guardAbsorb===m.damage){
            b.refundReady=false;
            if(b.charge<base.baseChargeCap){b.charge++;refunded=1}
          }
       }
       let note=rules?.afterMove?.(r,b,e,m,i,blocked,loss,strike)||'';
       const artEvent=root.FogArts?.afterMove(r,b,i,m,guardAbsorb,loss,strike);if(artEvent)note=[note,artEvent].filter(Boolean).join(' · ');
       const gearNote=root.FogGear?.afterMove?.(r,e,m,eventState,guardAbsorb,strike);
       if(m.web!=null)releaseSilk(b,e);
       if(m.effect==='armor'&&!note)note='护甲 +'+e.armor;
       if(m.name==='掠过'&&m.damage>0&&blocked===m.damage){e.foiled=true;note='俯冲延后 3 秒'}
       if(m.name==='验资'&&b.charge>=3&&r.hp>0){
         e.hp=Math.max(0,e.hp-12);note='守财蜥自损 12'
       }
       if(b.charge>priorCharge)emit('changeCharge',r,b,priorCharge);
       const more=m.ring!=null&&m.ring<(m.repeatCount??2);
       emit('afterMove',r,b,i,m,guardAbsorb,loss,strike,more&&e.hp>0&&r.hp>0,guardLeft);
       const repeat=more&&e.hp>0&&r.hp>0;
       if(repeat){
         const gap=m.gap??1.5,full=m.damage>0&&blocked===m.damage;
         e.intent={...m,ring:m.ring+1,duration:gap,firstBlocked:m.firstBlocked??full,allBlocked:(m.allBlocked??true)&&full};
         e.left=gap;e.jamTurn=e.turn;note=gap+' 秒后余响'
       }else if(m.ring===2&&e.kind==='E02'&&m.firstBlocked&&m.damage>0&&blocked===m.damage){
         e.foiled=true;note='角撞减弱'
       }
       if(b.station&&guardAbsorb>0)books?.blocked(b,shieldBefore,guardAbsorb,guardLeft);
       if(gearNote)note=note?note+' · '+gearNote:gearNote;
       events.push({i,move:m,guardAbsorb,barrierAbsorb,blocked,loss,refunded,prevented,note});end(r);
       if(!b.over&&e.hp>0&&!repeat){intention(b,i);root.FogArts?.intention(b,i)}
     }
   }
   return events
 }
 function crystals(r){const k=r.stats.kills+(r.stats.explored||0);return Math.floor((8*k+20*Math.floor(k/6)+8*(r.stats.polluted||0)+6*(r.stats.elites||0))*cfg.levels[r.level-1].reward)}
  return {cfg,rows,enemies,beasts,intentLabel,mutations,gifts,giftDesc,giftType,sealDesc,norm,stamp,glow,start,limit,frontier,atEdge,choices,expand,work,needsAnswer,mechanismQuestion,mechanismLoss,answerMechanism,cancelMechanism,supply,buffs,updateBadge,growth,preview,groupPreview,begin,answer,skill,planCast,commitCast,skillPreview,tick,crystals,deal,makeQ,mix,shields,attacks,loadout};
}
root.createGame=createGame;
})(typeof window==='undefined'?globalThis:window);
