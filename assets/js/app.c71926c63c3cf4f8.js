
// 署名：Codex（OpenAI）｜2026-12-27｜按来源校验、迁移并复验三路存档，统一 0.17.0 导出及本机选档。
// 署名：Codex（OpenAI）｜2026-12-26｜回放中的奖励也先验编号，避免无效历史记录进入迁移。
// 署名：Codex（OpenAI）｜2026-12-26｜校验旧卷编号、战斗快照、法盾分层及分段跳伤，迁移后按现役名册复验。
// 署名：Codex（OpenAI）｜2026-12-26｜兼容原版导出，校验三个自由栏、书架容量和法术状态。
// 署名：Codex（OpenAI）｜2026-12-25｜离线版与网页版共用的完整存档文件、损坏检测及导入前校验。
(function(root){
'use strict';
const format='fogbound-save',version=1,gameVersion='0.17.0',maxBytes=8*1024*1024;
const keyId='fogbound-v170';
const sources=[
 {key:keyId,format,gameVersion,label:'v0.17.0'},
 {key:'fogbound-v150-beacon',format,gameVersion:'0.16.0',label:'主线 v0.16.0'},
 {key:'fogbound-v160-spells',format,gameVersion:'0.16.0-skills',label:'技能版 v0.16.0'},
 {key:'fogbound-delf-fr-v1',format:'fogbound-delf-fr-save',gameVersion:'0.15.2',label:'独立 DELF v0.15.2'}
];
const [current,,skills,delf]=sources;
const history=['0.13.0','0.14.0','0.15.0','0.15.1','0.15.2','0.15.3'];
const map=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const list=(x,max=65536)=>Array.isArray(x)&&x.length<=max;
const int=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const has=(obj,id)=>typeof id==='string'&&Object.hasOwn(obj,id);
const strings=a=>list(a)&&a.every(x=>typeof x==='string');
const grade=x=>int(x,1,root.FogWordBooks.length-1),zone=x=>int(x,0,7),stamp=x=>int(x,0,6);
const fail=msg=>{throw new Error(msg)};
const check=(ok,area)=>{if(!ok)fail('存档中的'+area+'数据不完整或与当前版本不兼容。')};
const size=s=>{
 if(typeof s!=='string'||!s.length)fail('没有可读取的存档内容。');
 if(s.length>maxBytes)fail('存档超过 8 MiB。');
 if(s.length>maxBytes/3){
   let total=0;
   for(const c of s){
     const n=c.codePointAt(0);
     total+=n<128?1:n<2048?2:n<65536?3:4;
     if(total>maxBytes)fail('存档超过 8 MiB。')
   }
 }
};
// 此校验值只检测意外改动。无论文件由谁生成，都必须再次检查字段和结构。
function checksum({format,version,gameVersion,exportedAt,profile}){
 const s=JSON.stringify([format,version,gameVersion,exportedAt,profile]);
 let h=2166136261;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 return (h>>>0).toString(16).padStart(8,'0')
}
const reserved=new Set(['prototype',...Object.getOwnPropertyNames(Object.prototype)]);
const unsafe=/[<>"\u0000-\u0008\u000b\u000c\u000e-\u001f]/;
const battleSeed=/^[a-zA-Z0-9._-]+\|\["[a-zA-Z0-9_-]+"(?:,"[a-zA-Z0-9_-]+")*\]$/;
// 地图、题目和战报含有直接渲染的文字。只有书屋的两个转义输入框可保存自由文本。
function inspect(p){
 const inputs=new WeakSet();
 if(map(p?.study?.groups))for(const g of Object.values(p.study.groups)){
   if(list(g?.items,5))for(const t of g.items)if(map(t))inputs.add(t)
 }
 function visit(x,depth,key,container){
   if(depth>40)fail('存档层级过多，无法读取。');
   if(typeof x==='string'){
     if(inputs.has(container)&&(key==='draft'||key==='input'))return check(x.length<=48,'拼写');
     if(x.length>8192||unsafe.test(x)&&!((key==='seed'||key==='lastBattle')&&battleSeed.test(x)))
       fail('存档含有不能显示的文字或标记。');
   }else if(typeof x==='number')check(Number.isFinite(x),'数值');
   else if(Array.isArray(x)){
     check(list(x),'列表');
     for(const v of x)visit(v,depth+1,'',x)
   }else if(map(x)){
     for(const k of Object.keys(x)){
       if(reserved.has(k)||unsafe.test(k)||k.length>512)fail('存档含有不受支持的字段。');
       visit(x[k],depth+1,k,x)
     }
   }
 }
 visit(p,0)
}
let wordIds;
function word(id){
 if(!wordIds)wordIds=new Set([...(root.gameData?.words||[]),...(root.gameData?.legacyWords||[])].map(w=>w.id));
 return typeof id==='string'&&wordIds.has(id)
}
const enemy=id=>['moss','crab','moth','boss','hawks'].includes(id)||has(root.FogBeasts,id)||has(root.FogDeep.roster,id);
const member=id=>has(root.FogCrew.jobs,id);
const gear=id=>has(root.FogGear.items,id);
const relic=id=>has(root.RELICS,id);
function question(q){
 check(map(q)&&word(q.id)&&['A','B','C'].includes(q.mode)&&typeof q.stem==='string'&&typeof q.key==='string'&&q.key.length>0,'题目');
 if(q.mode!=='C')check(strings(q.options)&&q.options.length===4&&q.options.includes(q.key),'选项')
}
const bookKey=k=>String(+k)===k&&grade(+k);
function study(s){
 check(map(s)&&grade(s.band)&&map(s.cards)&&map(s.logs)&&map(s.groups),'学习计划');
 if(s.auto!=null)check(['off','uk','us'].includes(s.auto),'英语发音');
 if(s.autoFr!=null)check(['off','fr','slow'].includes(s.autoFr),'法语发音');
 for(const [id,m] of Object.entries(s.cards)){
   check(word(id)&&map(m)&&(m.due==null||Number.isSafeInteger(m.due)),'复习卡');
   if(m.forms!=null)check(map(m.forms)&&Object.values(m.forms).every(x=>map(x)&&int(x.right)&&int(x.wrong)),'练习统计')
 }
 for(const log of Object.values(s.logs))check(map(log)&&Object.entries(log).every(([k,v])=>bookKey(k)&&map(v)),'学习记录');
 for(const [band,g] of Object.entries(s.groups)){
   check(bookKey(band)&&map(g)&&list(g.items,5)&&g.items.length&&list(g.queue,5)&&
     g.queue.every(i=>int(i,0,g.items.length-1))&&['show','back','ask','checked'].includes(g.phase),'学习分组');
   for(const t of g.items){
     check(map(t)&&word(t.id)&&int(t.tries),'学习词条');
     if(t.question){question(t.question);check(t.question.id===t.id,'学习题目')}
   }
   if(g.phase==='show'||g.phase==='back')check(int(g.index,0,g.items.length-1),'学习位置');
   else check(g.queue.length&&(g.phase!=='checked'||g.items[g.queue[0]].question),'复测位置')
 }
}
const resolve=id=>root.FogSpells?.resolveId(id)??id;
function skill(id,source){
 if(typeof id!=='string')return;
 const art=root.FogArts.byId[source===skills?resolve(id):id];
 if(!art?.spell||source===skills||source===current)return art
}
const validSlot=(id,k,source)=>{
 const art=skill(id,source);
 return !!art&&(art.spell?k>=2:art.slot===k+1)
};
const equipped=(ids,source)=>list(ids,5)&&ids.length===5&&ids.every((id,k)=>
 id==null||ids.indexOf(id)===k&&validSlot(id,k,source));
function magic(m,b,source){
 check(map(m)&&map(m.uses)&&Object.entries(m.uses).every(([id,n])=>skill(id,source)?.spell&&int(n))&&
   int(m.barrier,0,40)&&num(m.ttl,0,4)&&(m.barrier>0)===(m.ttl>0)&&
   (!has(m,'raised')||typeof m.raised==='boolean'),'法术状态');
 if(source!==skills||has(m,'layers')){
   const a=m.layers;
   check(list(a,40)&&a.every((l,i)=>map(l)&&int(l.hp,1,40)&&num(l.left,0,4)&&l.left>0&&
     (!i||l.left>=a[i-1].left))&&a.reduce((sum,l)=>sum+l.hp,0)===m.barrier&&
     m.ttl===(a[0]?.left??0)&&(!m.barrier||source===skills||m.raised===true),'法盾分层')
 }
 check(list(m.queue,512)&&m.queue.every(q=>map(q)&&['burn','regen','summon'].includes(q.kind)&&
   int(q.i,0,b.foes.length-1)&&int(q.times,1,3)&&q.interval===(q.kind==='summon'?2:1)&&
   num(q.left,0,q.interval)&&q.left>0&&
   (has(q,'parts')?list(q.parts,3)&&q.parts.length===q.times&&q.parts[0]===q.n&&
     q.parts.every(n=>int(n,0,1000)):int(q.n,1,1000))),'法术队列')
}
function battle(b,source){
 check(map(b)&&int(b.level,1,10)&&enemy(b.enemy)&&typeof b.seed==='string'&&
   list(b.foes,3)&&int(b.target,0,b.foes.length-1)&&int(b.n)&&int(b.ok)&&map(b.stats)&&
   num(b.elapsed,0,1e9)&&int(b.charge,0,5)&&[null,'win','lose'].includes(b.over),'战斗');
 // 旧战使用原来的倍率和读条，校验范围但不按新版公式重算。
 if(b.growth!=null){
   const g=b.growth;
   check(map(g)&&(g.count==null||int(g.count))&&[g.hp,g.damage].every(x=>x==null||Number.isFinite(x)&&x>0),'战斗倍率')
 }
 for(const f of b.foes)check(map(f)&&enemy(f.kind??b.enemy)&&Number.isFinite(f.hp)&&num(f.max,1,1e6)&&
   num(f.left,-.001,1e7)&&map(f.intent)&&typeof f.intent.name==='string'&&num(f.intent.duration,.001,1e7)&&
   (f.intent.damage==null||num(f.intent.damage,0,1e7)),'敌人');
 if(b.arts!=null)check(map(b.arts)&&equipped(b.arts.ids,source)&&list(b.arts.counts,5)&&
   b.arts.counts.length===5&&b.arts.counts.every(n=>int(n))&&map(b.arts.bank),'本战招式');
 if(b.lessonDrops!=null)check(list(b.lessonDrops,255)&&b.lessonDrops.every(id=>skill(id,source)),'本战书卷');
 if(b.band!=null)check(grade(b.band),'战斗词书');
 if(b.magic!=null){
   check(source===skills||source===current,'法术来源');
   magic(b.magic,b,source)
 }
 check(list(b.deck,25)&&b.deck.length===25&&b.deck.every(word)&&list(b.order,25)&&b.order.length===25&&
   b.order.every(id=>b.deck.includes(id))&&list(b.wrong,25)&&b.wrong.every(word)&&map(b.errors)&&Object.keys(b.errors).every(word),'战斗词库');
 question(b.q);
 if(b.enemy==='clockmaker')check(list(b.deep?.queue,8)&&b.deep.queue.length>0,'钟匠招式');
 if(b.enemy==='whale')check(map(b.deep),'雾海回放')
}
function station(s,source){
 check(map(s),'哨站');
 for(const k of ['ranks','gifts','records','used','words','cards','members','traces'])if(s[k]!=null)check(map(s[k]),'哨站');
 if(s.traces)check(Object.values(s.traces).every(a=>list(a)&&a.every(zone)),'观察记录');
 if(s.words)check(Object.values(s.words).every(row=>map(row)&&Object.values(row).every(map)),'哨站词条');
 if(s.cards)check(Object.entries(s.cards).every(([i,c])=>zone(+i)&&map(c)),'哨站卡片');
 if(s.album)check(list(s.album.ids,3)&&s.album.ids.every(i=>zone(i)&&s.cards?.[i]),'集册');
 if(s.paths)check(list(s.paths,3)&&s.paths.every(p=>list(p?.tiles,31)&&p.tiles.every(map)),'哨站路线');
 if(s.timeline)check(list(s.timeline.events,64)&&s.timeline.events.every(row=>list(row)&&row.length>=2),'战斗记录');
 if(s.replay)battle(s.replay,source)
}
const spot=x=>map(x)&&num(x.x,-4096,4096)&&num(x.z,-4096,4096);
function tile(t){
 check(map(t)&&int(t.x,-30,30)&&int(t.y,-30,30)&&zone(t.biome)&&typeof t.cleared==='boolean'&&enemy(t.enemy),'地图区块');
 if(t.interior!=null)check(map(t.interior)&&int(t.interior.at,0,4),'室内位置');
 if(t.quest!=null){
   const q=t.quest;
   check(['search','signal','trace','echo','tide','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type)&&
     list(q.points,64)&&q.points.every(p=>spot(p)&&typeof p.id==='string'),'区块任务')
 }
 if(t.field!=null){
   const f=t.field;
   check(spot(f.gate)&&spot(f.chest)&&list(f.blocks,2048)&&f.blocks.every(spot)&&list(f.mobs,64)&&
     f.mobs.every(m=>spot(m)&&typeof m.id==='string'&&enemy(m.kind)),'地图场景');
   if(f.door)check(spot(f.door),'建筑入口')
   if(f.merchant)check(spot(f.merchant)&&zone(f.merchant.biome)&&has(root.FogTraders.types,f.merchant.type),'商人')
 }
}
const route=a=>list(a,5)&&a[0]===0&&a.every((id,i)=>root.FogSea.paths[i].includes(id));
function voyage(s){
 check(map(s)&&route(s.route)&&map(s.boons)&&map(s.closed)&&map(s.wins)&&map(s.questions),'航线');
 for(const q of Object.values(s.questions))question(q);
 if(s.tales)check(list(s.tales,5)&&s.tales.every((v,i)=>v==null||map(v)&&v.zone===s.route[i]&&int(v.at,1,3)&&
   (v.pick===null||int(v.pick,0,4))),'沿途事件');
 if(s.port)check(map(s.port)&&['dock','house','cellar','room','shell','keeper'].includes(s.port.loc)&&
   list(s.port.seq,3)&&s.port.seq.every(i=>int(i,0,2)),'失铃关栈')
}
// 署名：Codex（OpenAI）｜2026-12-25｜保留旧局规则，校验书架、领悟进度、三选一与终幕传承。
function lessons(r,source){
 const s=r.learning;
 const max=Object.keys(root.FogArts.byId).length+(source===skills?Object.keys(root.FogSpells?.aliases||{}).length:0);
 const ids=a=>list(a,max)&&new Set(a).size===a.length&&a.every(id=>skill(id,source));
 const sourceName=v=>typeof v==='string'&&v.length>0&&v.length<=80;
 const place=v=>int(v,0,r.tiles.length-1);
 check(map(s)&&int(s.serial)&&int(s.tier,0,3)&&map(s.records)&&map(s.offers)&&ids(s.known)&&ids(s.books),'技能书架');
 const all=[...s.known,...s.books],waiting=new Set();
 check(ids(all)&&all.length===Object.keys(s.records).length,'已学招式');
 for(const id of all){
   const x=s.records[id],known=s.known.includes(id);
   check(map(x)&&sourceName(x.source)&&place(x.step)&&int(x.miss)&&list(x.done,3)&&x.done.every(word)&&
     new Set(x.done).size===x.done.length&&(x.done.length===3)===known&&(x.last==null||word(x.last)),'领悟记录');
   if(x.q!=null){
     question(x.q);
     check(!known&&!x.done.includes(x.q.id)&&x.last!==x.q.id&&int(x.token,1,s.serial),'待答词题')
   }else check(x.token==null,'领悟题号')
 }
 for(const [k,o] of Object.entries(s.offers)){
   check(/^[a-zA-Z0-9_-]{1,96}$/.test(k)&&map(o)&&o.key===k&&place(o.step)&&sourceName(o.source)&&ids(o.ids)&&int(o.ids.length,1,3)&&
     (o.bequest==null||typeof o.bequest==='boolean')&&(!o.bequest||o.ids.every(id=>skill(id,source).boss==='whale')),'技能书奖励');
   if(o.chosen!=null)check(o.ids.includes(o.chosen)&&(o.bequest||all.includes(o.chosen)),'已选书卷');
   else{
     check(o.ids.length>1,'待选书卷');
     if(!o.bequest)for(const id of o.ids){
       check(!all.includes(id)&&!waiting.has(id),'候选书卷');waiting.add(id)
     }
   }
 }
 check(equipped(r.arts,source)&&r.arts.every(id=>id==null||s.known.includes(id)),'招式装配');
 const b=r.battle;
 if(b?.lessonKey!=null)check(has(s.offers,b.lessonKey)&&b.over==='win'&&s.offers[b.lessonKey].step===b.step,'战后选书');
 if(b?.lessonDrops!=null)check(ids(b.lessonDrops)&&b.lessonDrops.every(id=>all.includes(id)),'战后书卷')
}
function run(r,source){
 check(map(r)&&!r.training&&typeof r.seed==='string'&&r.seed.length>0&&int(r.level,1,10)&&
   (r.band==null||grade(r.band))&&(r.job==null||member(r.job))&&num(r.maxHp,1,1e6)&&num(r.hp,0,r.maxHp)&&
   num(r.gold,0,1e12)&&Number.isFinite(r.atk)&&int(r.rerolls)&&typeof r.done==='boolean'&&
   map(r.stats)&&int(r.stats.ok)&&int(r.stats.bad)&&int(r.stats.kills),'远征');
 check(list(r.tiles,31)&&int(r.pos,0,r.tiles.length-1),'地图位置');
 r.tiles.forEach(tile);
 if(r.learning!=null)lessons(r,source);
 if(r.hero!=null)check(spot(r.hero),'角色坐标');
 check(list(r.relics,256)&&r.relics.every(relic)&&list(r.stamps,7)&&r.stamps.every(stamp),'遗物或印记');
 if(r.relicPool!=null)check(list(r.relicPool,256)&&r.relicPool.every(relic),'本局遗物池');
 if(r.arts)check(list(r.arts,5)&&r.arts.every(id=>id==null||skill(id,source)),'招式');
 if(r.gear)check(map(r.gear.slots)&&Object.values(r.gear.slots).every(id=>id==null||gear(id))&&list(r.gear.owned,512)&&r.gear.owned.every(gear),'装备');
 if(r.station)check(map(r.station)&&map(r.station.ranks)&&list(r.station.picks,2)&&map(r.station.log)&&map(r.station.used),'随行服务');
 if(r.trade!=null){
   const t=r.trade;
   check(map(t)&&(!t.log||list(t.log)&&t.log.every(map))&&
     (!t.books||list(t.books)&&t.books.every(id=>skill(id,source)))&&
     (!t.shops||map(t.shops)&&Object.values(t.shops).every(s=>map(s)&&map(s.goods)&&map(s.sold))),'商路')
 }
 if(r.sea!=null)voyage(r.sea);
 if(r.mechanism){
   check(!r.battle&&r.mechanism.pos===r.pos&&int(r.mechanism.token)&&typeof r.mechanism.id==='string','机关');
   question(r.mechanism.question)
 }
 if(r.battle!=null){battle(r.battle,source);check(r.battle.step===r.pos,'战斗位置')}
}
function validPhrases(p){
 if(root.FogDialogue?.validatePhrases)return root.FogDialogue.validatePhrases(p)===true;
 // core 不依赖对白模块。只允许偏好、表达编号和三种布尔进度，不收录原文。
 return map(p)&&Object.keys(p).every(k=>k==='mode'||k==='states')&&
   ['bilingual','en','zh'].includes(p.mode)&&map(p.states)&&
   Object.entries(p.states).every(([id,s])=>/^EX[1-4]-[0-9]{4}$/.test(id)&&map(s)&&
     Object.keys(s).length>0&&Object.entries(s).every(([k,v])=>['heard','spoken','revisited'].includes(k)&&v===true))
}
function validate(p,source=current){
 check(map(p)&&map(p.journal)&&map(p.ledger)&&Object.hasOwn(p,'run'),'玩家');
 for(const field of ['expeditionBand','trialBand'])if(p[field]!=null)check(grade(p[field]),'词书');
 if(has(p,'phrases'))check(validPhrases(p.phrases),'表达记录');
 for(const entry of Object.values(p.journal))check(map(entry)&&int(entry.count)&&(entry.by==null||map(entry.by)),'错词');
 check(Object.values(p.ledger).every(n=>int(n)),'晶砂');
 if(p.job!=null)check(member(p.job),'队员');
 if(p.crew!=null)check(map(p.crew)&&list(p.crew.members,8)&&p.crew.members.every(member)&&strings(p.crew.words)&&
   list(p.crew.zones,8)&&p.crew.zones.every(zone),'名册');
 for(const k of ['art','upgrades','wildLog','ascent'])if(p[k]!=null)check(map(p[k]),'哨站设置');
 if(p.ascent)check(int(p.ascent.cleared,0,10),'难度');
 if(p.seaRoutes)check(map(p.seaRoutes)&&Object.values(p.seaRoutes).every(route),'已完成航线');
 if(p.station!=null)station(p.station,source);
 if(p.station?.scrollTier!=null)check(int(p.station.scrollTier,0,3),'技能传承');
 if(p.nextLesson!=null)check(p.nextLesson==='choose'||typeof p.nextLesson==='string'&&/^X5-[123]$/.test(p.nextLesson),'吞雾鲸传承');
 if(p.study!=null)study(p.study);
 if(p.run!==null)run(p.run,source)
}
// 同名合并后，优先保留当前战斗中的位置，其次保留现役编号原本的位置。
const uniqueIds=ids=>[...new Set(ids.map(resolve))];
function migrateSlots(ids,preferred){
 const output=ids.map(()=>null);
 for(const id of uniqueIds(ids.filter(Boolean))){
   const indices=ids.flatMap((old,i)=>old&&resolve(old)===id?[i]:[]);
   const k=indices.find(i=>preferred?.[i]===id)??indices.find(i=>ids[i]===id)??indices[0];
   output[k]=id
 }
 return output
}
function migrateBattle(b){
 if(!b)return;
 // 费用和主攻类型可能已改变，先用原槽位还原敌人的取样，再处理退役编号。
 root.FogSpecialMoves?.normalizeSamples?.(b);
 if(b.arts)b.arts.ids=migrateSlots(b.arts.ids);
 if(b.lessonDrops)b.lessonDrops=uniqueIds(b.lessonDrops);
 if(!b.magic)return;
 const m=root.FogSpells.normalize(b.magic);
 if(m.barrier)m.raised=true;
 const uses={};
 for(const [old,n] of Object.entries(m.uses)){
   const id=resolve(old);
   uses[id]=(uses[id]||0)+n
 }
 m.uses=uses
}
function migrateLessons(s){
 // 已学优先。多本待学书同名时保留答题进度最高的一份，平局优先保留当前题。
 const records={},known=uniqueIds(s.known);
 const learned=new Set(known),books=uniqueIds(s.books).filter(id=>!learned.has(id));
 for(const old of [...s.known,...s.books]){
   const id=resolve(old),x=s.records[old],prev=records[id];
   if(!prev||x.done.length>prev.done.length||
      x.done.length===prev.done.length&&(x.token||0)>(prev.token||0))records[id]=x
 }
 Object.assign(s,{known,books,records});
 const owned=new Set([...known,...books]),reserved=new Map();
 function claim(o,id){
   o.ids=[id];o.chosen=id;
   if(!owned.has(id)){
     owned.add(id);books.push(id);
     records[id]={source:o.source,step:o.step,done:[],miss:0}
   }
   reserved.delete(id)
 }
 // 只剩一本时沿用单卷直接入书架规则。全部重复时保留原奖励键，不重复发奖。
 for(const o of Object.values(s.offers)){
   o.ids=uniqueIds(o.ids);
   if(o.chosen!=null){o.chosen=resolve(o.chosen);continue}
   if(o.bequest)continue;
   const free=o.ids.filter(id=>!owned.has(id)&&!reserved.has(id));
   if(free.length>1){
     o.ids=free;
     for(const id of free)reserved.set(id,o)
   }else if(free.length===1)claim(o,free[0]);
   else{
     const id=o.ids.find(id=>owned.has(id))||o.ids[0],earlier=reserved.get(id);
     if(earlier){
       earlier.ids=earlier.ids.filter(other=>other!==id);
       if(earlier.ids.length===1)claim(earlier,earlier.ids[0])
     }
     claim(o,id)
   }
 }
}
function upgrade(profile,source){
 inspect(profile);
 validate(profile,source);
 const p=JSON.parse(JSON.stringify(profile));
 if(source===delf)importDelf(p);
 if(source===skills){
   const r=p.run;
   migrateBattle(p.station?.replay);
   if(r){
     migrateBattle(r.battle);
     if(r.arts)r.arts=migrateSlots(r.arts,r.battle?.arts?.ids);
     if(r.learning)migrateLessons(r.learning);
     if(r.trade?.books)r.trade.books=uniqueIds(r.trade.books)
   }
 }
 // 普通旧局按需创建空法术状态。此处不进入开局、施法、发书或结算路径。
 inspect(p);
 validate(p);
 size(JSON.stringify(p));
 return p
}
// 保留技能分支已使用的原位接口。先在独立副本完成全部校验。
function migrateSkills(profile){
 return Object.assign(profile,upgrade(profile,skills))
}
function stringify(profile){
 // 技能分支也会直接传入尚未迁移的原始快照。现役快照不重排、不改写。
 const snapshot=decode(JSON.stringify(profile));
 inspect(snapshot);
 const oldId=id=>has(root.FogSpells?.aliases||{},id);
 const oldSkill=Object.keys(snapshot?.run?.learning?.records||{}).some(oldId)||
   [snapshot?.run?.battle,snapshot?.station?.replay].some(b=>b&&(
     b.magic&&!has(b.magic,'layers')||Array.isArray(b.arts?.ids)&&b.arts.ids.some(oldId)));
 const file={format,version,gameVersion,exportedAt:new Date().toISOString(),profile:oldSkill?upgrade(snapshot,skills):snapshot};
 if(!oldSkill)validate(snapshot);
 file.checksum=checksum(file);
 const text=JSON.stringify(file);
 size(text);
 return text
}
// 署名：Codex（OpenAI）｜2026-12-26｜导入旧 DELF 独立游戏存档时转换分册编号，保留稳定词条 ID，沿用原有确认与备份。
function importDelf(p){
 const convert=n=>{check(int(n,1,4),'DELF 词书');return n+4};
 const moveBooks=obj=>Object.fromEntries(Object.entries(obj).map(([n,v])=>[convert(+n),v]));
 const s=p.study;
 p.expeditionBand=convert(p.expeditionBand??1);
 p.trialBand=convert(p.trialBand??1);
 if(p.run)p.run.band=convert(p.run.band??1);
 if(p.run?.battle?.band!=null)p.run.battle.band=convert(p.run.battle.band);
 if(p.station?.replay)p.station.replay.band=convert(p.station.replay.band??1);
 if(s){
   s.band=convert(s.band);
   s.autoFr=s.auto==='uk'?'fr':s.auto==='us'?'slow':'off';s.auto='off';
   s.groups=moveBooks(s.groups);
   for(const day of Object.keys(s.logs))s.logs[day]=moveBooks(s.logs[day])
 }
}
function decode(text){
 size(text);
 try{return JSON.parse(text.replace(/^\uFEFF/,''))}catch{fail('无法解析 JSON，请选择完整的游戏存档文件。')}
}
function parse(text){
 const f=decode(text);
 if(!map(f)||![format,delf.format].includes(f.format))fail('请选择由《逃出迷雾禁区》导出的存档。');
 if(Object.keys(f).some(k=>!['format','version','gameVersion','exportedAt','profile','checksum'].includes(k)))fail('存档含有不受支持的字段。');
 let source=sources.find(s=>s.format===f.format&&s.gameVersion===f.gameVersion);
 if(!source&&f.format===format&&history.includes(f.gameVersion))source={label:'主线 v'+f.gameVersion};
 if(f.version!==version||!source)fail('存档版本不兼容，请检查游戏版本和存档格式。');
 if(typeof f.exportedAt!=='string'||!Number.isFinite(Date.parse(f.exportedAt))||
   new Date(f.exportedAt).toISOString()!==f.exportedAt)fail('存档时间无效。');
 // 先核对原文件，不能对迁移后的副本计算旧校验值。
 inspect(f.profile);
 if(checksum(f)!==f.checksum)fail('存档校验失败，文件可能已损坏或被改动。');
 return {profile:upgrade(f.profile,source),exportedAt:f.exportedAt,gameVersion:f.gameVersion,format:f.format,label:source.label}
}
// 本机键保存未封包的 JSON。按来源键识别，绝不凭词书编号或词条前缀推断版本。
function parseLocal(key,raw){
 const source=sources.find(s=>s.key===key);
 check(source,'本机来源');
 return {key,label:source.label,profile:upgrade(decode(raw),source)}
}
function readLocal(storage){
 const raw=storage.getItem(keyId),choices=[],invalid=[];
 if(raw!==null){
   try{return {raw,...parseLocal(keyId,raw),choices,invalid,blocked:false}}
   catch{invalid.push(keyId)}
 }
 for(const source of sources.slice(1)){
   const text=storage.getItem(source.key);
   if(text===null)continue;
   try{choices.push({...parseLocal(source.key,text),raw:text})}
   catch{invalid.push(source.key)}
 }
 if(raw===null&&choices.length===1){
   const {profile,key,label}=choices[0];
   return {raw,profile,key,label,choices:[],invalid,blocked:false}
 }
 return {raw,choices,invalid,blocked:raw!==null||choices.length>1}
}
root.FogSaveCodec=Object.freeze({keyId,gameVersion,stringify,parse,maxBytes,migrateSkills,readLocal,parseLocal});
})(window);

// 署名：Codex（OpenAI）｜2026-12-25｜八地微气候、雾色、天光和随身灯。时钟只随探索推进。
(() => {
  'use strict';
  // 署名：Codex（OpenAI）｜2026-12-26｜跟随 Three 重建上下文，按可见面积限制天气粒子，保留实例坐标。
  // Three 自己恢复 GPU 状态。业务层只切换兼容画面，避免重建场景或重复注册事件。
  function watchGL(gl,canvas=gl.domElement,changed){
    let lost=!!gl.getContext?.()?.isContextLost?.();
    function set(value){
      if(value===lost)return;
      lost=value;
      if(canvas?.dataset){
        if(value)canvas.dataset.glLost='true';else delete canvas.dataset.glLost
      }
      changed?.(lost)
    }
    function lose(e){e.preventDefault();set(true)}
    function restore(){set(false)}
    canvas?.addEventListener?.('webglcontextlost',lose);
    canvas?.addEventListener?.('webglcontextrestored',restore);
    return {get lost(){return lost},dispose(){
      canvas?.removeEventListener?.('webglcontextlost',lose);
      canvas?.removeEventListener?.('webglcontextrestored',restore)
    }}
  }
  const names=['杉林细雨','带盐海风','红砂','泽畔流萤','麦芒飞絮','港口斜雨','漂浮晶屑','炉心余烬'];
  const tint=[0xb3dccc,0xb6e3e4,0xeab497,0x87bcc3,0xffdfab,0x9eb6cb,0xb1a9e3,0xde957a];
  const motes=[0xc7f5ff,0xe0ffff,0xffbb71,0x9aff9d,0xffeb87,0xbddeff,0x92fcff,0xff9b38];
  const sat=n=>Math.max(0,Math.min(1,n)), tau=Math.PI*2;
  function sky(hour,index,weather=true){
    const h=((hour%24)+24)%24,altitude=Math.cos((h-12)*tau/24);
    const night=sat(.45-altitude*1.6),dusk=Math.max(0,1-Math.abs(altitude)*3.2);
    const strength=weather?.5+.45*Math.cos(h*.86+index*5.1):0;
    return {hour:h,night,dusk,weather:strength,biome:index,
      name:weather?names[index]:'平静',time:h<5?'深夜':h<8?'晨曦':h<16.5?'白昼':h<19.5?'黄昏':'夜幕'};
  }
  // 渲染器只持有自己的材质和缓冲区。图鉴与主地图不会共享动态值。
  function atmosphere({T,scene,mat,sheer,glowTex,light,display}){
    const vector=new T.Vector3(),skyColor=new T.Color(),cool=new T.Color(0x455182),sunset=new T.Color(0xff996d);
    const lights=scene.children.filter(o=>o.isLight);
    const uniforms={skyTint:{value:new T.Color()},sunPhase:{value:0},wanderer:{value:vector},cloud:{value:0},darkness:{value:0}};
    function shade(material){
      material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying vec3 fieldPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #ifdef USE_INSTANCING
            fieldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
          #else
            fieldPos=(modelMatrix*vec4(transformed,1.0)).xyz;
          #endif
          #include <project_vertex>`);
        shader.fragmentShader=`varying vec3 fieldPos;
          uniform vec3 skyTint,wanderer;
          uniform float sunPhase,cloud,darkness;
          `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 st=fieldPos.xz;
          float bands=sin(dot(st,vec2(.39,.21))+sunPhase+sin(st.y*.52-sunPhase*.46))
                    +cos(dot(st,vec2(.14,-.57))-sunPhase*.77);
          float passing=1.0-cloud*smoothstep(-.35,1.3,bands);
          vec3 delta=fieldPos-wanderer;
          float lamp=darkness*max(0.,1.-dot(delta,delta)*.056);
          vec3 warm=vec3(.93,.53,.18)*lamp*lamp;
          diffuseColor.rgb*=skyTint*passing+warm;
          diffuseColor.rgb+=warm*.045;
          `);
      };
      return material;
    }
    shade(mat);shade(sheer);
    const lamp=light(scene,0,1.3,0,0xffbb55,3,.19);
    // 署名：Codex（OpenAI）｜2026-12-25｜天气以固定世界坐标运动。只把视口外的粒子移到下一个周期。
    // 阵列按原先的最大天气量预分配，缩小窗口时减少实际更新和绘制的数量。
    const density=display?.62:3.15;
    const mx=Math.ceil(190*density),pos=new Float32Array(mx*6),rain=new T.BufferGeometry();
    rain.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    const lines=new T.LineSegments(rain,new T.LineBasicMaterial({transparent:true,depthWrite:false,opacity:.3}));
    lines.frustumCulled=false;scene.add(lines);
    const sparks=new T.BufferGeometry(),dots=new Float32Array(mx*3);
    sparks.setAttribute('position',new T.BufferAttribute(dots,3).setUsage(T.DynamicDrawUsage));
    const glints=new T.Points(sparks,new T.PointsMaterial({transparent:true,depthWrite:false,map:glowTex,blending:T.AdditiveBlending}));
    glints.frustumCulled=false;scene.add(glints);
    const frac=x=>x-Math.floor(x);
    const driftByBiome=[2.2,4.2,3,.24,1.84,4.6,.18,.64];
    const seeds=Array.from({length:mx},(_,i)=>[frac(i*.618034),frac(i*.414214),frac(i*.738573),frac(i*.23077)]);
    function wrap(p,center,period){
      return p+period*Math.round((center-p)/period)
    }
    function update(env,t,x,z,w,d,reduced,scale=1,centerX=0,groundZ=0,tilt=0){
      const {night:n,dusk:r,weather:v,biome:k}=env;
      skyColor.setHex(tint[k]).lerp(cool,n*.9).lerp(sunset,r*.46);
      scene.background?.copy(skyColor);scene.fog.color.copy(skyColor);
      scene.fog.near=(display?42:36)-v*2.4;scene.fog.far=(display?57:50)-v*3.1;
      uniforms.skyTint.value.setRGB(1-n*.71+r*.23,1-n*.57-r*.065,1-n*.28-r*.19);
      uniforms.sunPhase.value=reduced?0:t*.18;uniforms.cloud.value=(.10+v*.13)*(1-n*.74);
      uniforms.darkness.value=n;vector.set(x,1.17,z);
      lamp.visible=n>.08;lamp.position.set(x,1.14,z+.22);lamp.material.opacity=n*.23;
      for(const l of lights){
        if(l.isHemisphereLight)l.intensity=1.72-n*.48;
        else if(l.isDirectionalLight&&l.position.z>0){
          l.position.x=-5*Math.sin(env.hour*tau/24);
          l.intensity=2.15-n*.92;l.color.setHex(0xffefd9).lerp(sunset,r*.47).lerp(cool,n*.47)
        }
      }
      const shower=k===0||k===5,wind=k===1||k===2||k===4;
      lines.visible=!!v&&(shower||wind)&&!reduced;glints.visible=!!v&&!shower&&!reduced;
      if(!lines.visible&&!glints.visible)return;
      const coverage=display?1:Math.min(1,w*d/(40*44));
      const count=Math.ceil(coverage*density*(shower?190:wind?72:91)*(.42+.58*v));
      const drift=driftByBiome[k];
      const gust=t*drift+.35*Math.sin(t*.81);
      const spanX=Math.max(8,w),spanZ=Math.max(8,d),height=display?7:9;
      for(let i=0;i<count;i++){
        const [a,b,c,q]=seeds[i],j=i*3,h=i*6;
        const y=height*frac(b+t*(shower?-1.55-q*.48:k===7?.22+q*.11:k===6?.065:k===3?.023:-.072));
        const wx=spanX*(a-.5)+gust*(.7+q*.5)+.38*Math.sin(t+20*b);
        const wz=spanZ*(c-.5)+.42*Math.sin(t*.79+a*71);
        const u=wrap(wx,centerX,spanX);
        // 正交相机斜向俯视，高处的粒子要在与其高度对应的屏幕中心两侧回卷。
        const f=display?wz:wrap(wz,groundZ+y*tilt,spanZ);
        dots[j]=pos[h]=u;dots[j+1]=pos[h+1]=y;dots[j+2]=pos[h+2]=f;
        const length=shower?.35+.25*q:.22+.46*q;
        pos[h+3]=u-length*(shower?drift*.064:1);pos[h+4]=y+length*(shower?1:.11);pos[h+5]=f-.05;
      }
      if(lines.visible){
        lines.material.color.setHex(motes[k]);lines.material.opacity=(shower?.44:.27)*(.5+.5*v);
        rain.setDrawRange(0,shower?count*2:Math.floor(count/4)*2);rain.attributes.position.needsUpdate=true;
      }
      if(glints.visible){
        glints.material.color.setHex(motes[k]);glints.material.opacity=.68+v*.31;
        glints.material.size=(wind?10:k===3?18:14)*scale;
        sparks.setDrawRange(0,count);sparks.attributes.position.needsUpdate=true;
      }
    }
    function dispose(){
      for(const o of [lines,glints,lamp]){if(!o.isSprite)o.geometry.dispose();o.material.dispose();scene.remove(o)}
    }
    return {shade,update,dispose};
  }
  window.FogClimate={sky,names,tint,atmosphere,watchGL};
})();

// 署名：Codex（OpenAI）｜2026-12-25｜八地原创乐谱、哨站与战斗配乐、环境声和交互音效。
// 署名：Codex（OpenAI）｜2026-12-26｜按声部回收场景总线，静音停调度与卷积，处理手机解锁和预排音符撤销。
// 以音频时钟排短队列，画面掉帧不改变节拍。调度参考 github.com/cwilso/metronome。
(() => {
  'use strict';
  const major=[0,2,4,5,7,9,11], minor=[0,2,3,5,7,8,10], dorian=[0,2,3,5,7,9,10],
        mixolydian=[0,2,4,5,7,9,10], phrygian=[0,1,3,5,7,8,10], lydian=[0,2,4,6,7,9,11];
  // 每格一枚八分音符，1 为主音，8 为高八度，a、b 为高音 3、4。- 延音，. 休止。
  // 和声每小节一个级数。分解和弦数字为相对低音的音阶步数。鼓谱 D / t / s / x 是低鼓、木鼓、边击和沙锤。
  function tune(title,bpm,base,scale,lead,pick,chords,arp,drum,a,b) {
    const melody=(a+' '+b).split(' '), beats=arp.length;
    return {title,bpm,base,scale,lead,pick,chords,arp,drum,melody,beats};
  }
  const lands=[
    // 雨杉林 · 三声屋檐钟，第二遍改由木管回应。
    tune('檐水三叠',74,62,dorian,'bell','wood','16451341'+'36541751','.4.92.','......',
      '1-25-- 6-5-3. 4--2-1 2---.. ..358- 7-5-3. 4-6-2- 1---..',
      '5--7-8 9-86-- 4-6-8- 7---5. 3-25-8 7-42-- 5--3-2 1-----'),
    // 盐潮滩 · 长浪起落，短促的指弹落在后半拍。
    tune('盐花退潮时',82,60,mixolydian,'flute','lyre','17541451'+'64157451','0.47.429','....x...',
      '5--.3-12 4--2--.4 5---7-5. 6--4--.. 3-5-8--9 8--6-45. 2--5-72- 1-----..',
      '6---8-98 6--4--.2 3-5-3-12 5---..54 2-4-7--9 8--64--. 5-27-5-2 1-------'),
    // 赤陶坡 · 陶鼓的 3+3+2 重音与拨弦短句。
    tune('双窑拾火',96,57,phrygian,'lute','wood','12175121'+'46214321','0.40.24.','D..t..s.',
      '1-2.5-3. 4--2.42. 1-35-8.. 7--4-2.. 5.75-2.. 3--1.35. 4.64-2.. 1---....',
      '4--.68-6 3.6-8--. 9-86.42. 8---5--. 6.48-6.. 5--3.5-7 6.4-2-42 1-----..'),
    // 灯芯泽 · 五拍一盏，纸灯之间留出长呼吸。
    tune('纸灯绕过苇丛',62,57,minor,'reed','glass','16453721'+'46153471','.4..9..2..','..........',
      '3---.5-2-- 1----.3-6- 4---6--4.. 2----..... .57--3---. 4--2-7---- 6-4--2--.. 1-------..',
      '6--.8-6--4 3--6-8---- 5---.3--12 2----.5-7- 8-7--5-3-- 4---6--8.. 7--42--4-2 1---------'),
    // 风车原 · 轻快三拍，弱起长笛。
    tune('迎风踏过麦浪',106,65,major,'flute','lute','14516351'+'42164351','0.4.2.','t...x.',
      '.1253- 4-68-. 7-5-29 8--5.. .3686- 5-37-. 2-57-9 8---..',
      '6--486 4-24-. 5-38-a 8--6.. 4-68-6 5-37-5 2-57-2 1-----'),
    // 旧港 · 交错的岸吊与铜轨，末拍有摇摆。
    tune('铜轨夜班船',86,58,dorian,'reed','felt','14517141'+'63457151','0..4.24.','t..x.s..',
      '1--.25-3 4..6-4-1 2--57-5. 3----... 4-27--.2 3--58-5. 6.4-1-2. 1----...',
      '6--.83-6 7-5-3--5 4..68-6. 5----..7 9-7.42-7 8--53--. 2--.5-72 1-------'),
    // 晶辉洞 · 交替八度与长余音。
    tune('折光井的倒影',66,61,lydian,'glass','bell','12531651'+'36215251','0..9.4','......',
      '1-5-9. a--9.. 7-5-2- 3---.. 5-8-a. 8--6.. 5-29-7 8---..',
      'a-75-- 6-38-- 9--b-9 8---.. 7-5-9. 6--4-2 5--7-2 1-----'),
    // 灰烬炉 · 循环 7/8，余压阀的金属回声。
    tune('阀下七步',92,55,minor,'horn','lute','17165421'+'46715671','0.4.2.4','D.t.s..',
      '1--2.5- 4.2-7.. 8--5.3- 6---... 5.7-2-5 4--6.4- 2.4-6-2 1----..',
      '4--6.8- 6.3-8.. 7--4.2- 3---... 5-7.9-7 8--6.3- 4.2-7-2 1------')
  ];
  const rooms={
    home:tune('零号哨站的灯',76,62,major,'felt','lyre','15641351'+'46152451','0.4.729.','........',
      '1-2-5--3 2--.5-7- 8--65-3. 4-----.. 3--58-9- 7-5-3--- 2--.5-72 1-----..',
      '6--.4-68 a--8-6-3 5--3-125 2-----.. 4-2-6--9 8--64--. 5-7-9-72 8-------'),
    battle:tune('雾中短兵',126,59,dorian,'lute','bow','14716541'+'63457151','0.44.274','D.xsD.tx',
      '1.25-3.5 6-4.1.46 7.4-2.42 3--5.8.. 6-86-3.6 5-7.2.75 4.68-6.4 5---3-2.',
      '6--3.68. 7.57-a.7 8-68-4.6 5---2.57 9.74-2.7 8-53-1.3 2.57-9.7 8---.531'),
    boss:tune('封锁线以北',138,56,phrygian,'horn','bow','11217421'+'62415721','040.2474','DtxsD.ts',
      '1--1.2.5 3--5.8.. 9-8-64-2 1---.135 7--4.2.7 6--4.8.. 9-64-2.4 1---5-31',
      '6--6.8.3 4--6.9.. 8-64-6.4 5---.358 7--5.2.5 4--2.7.. 9-86-4.2 1---.251')
  };
  const zone=i=>Number.isInteger(i)&&lands[i]?i:0;
  const lookup=(mode,i)=>mode==='field'?lands[zone(i)]:Object.hasOwn(rooms,mode)?rooms[mode]:null;
  const clamp=(v,old)=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):old;
  const hz=n=>440*2**((n-69)/12);
  const pitch=({base,scale},step)=>hz(base+scale[((step%7)+7)%7]+12*Math.floor(step/7));
  // 各音色依次为起音、保持比例、释音、基频与泛音配比。短音单独叠加拨动或敲击的瞬态。
  const timbres={
    felt:[.009,.38,.44,1,.38,.12,.06,.024],
    lyre:[.005,.18,.38,1,.35,.24,.13,.08,.02],
    lute:[.006,.21,.2,1,.69,.31,.12,.035,.085,.04],
    wood:[.004,.08,.12,1,.03,.05,.41,.07],
    bell:[.008,.32,.88,1,.22,.09,.04,.018],
    glass:[.022,.6,1.18,1,.08,.025],
    horn:[.072,.78,.3,1,.77,.51,.26,.14,.07,.04],
    reed:[.046,.73,.23,1,.04,.43,.046,.13,.02,.06],
    flute:[.064,.8,.24,1,.23,.06,.025],
    bow:[.052,.76,.19,1,.53,.36,.17,.14,.11,.04,.04,.02],
    air:[.44,.81,.64,1,.24,.12,.057],
    bass:[.033,.66,.22,1,.57,.19,.11],
    ping:[.007,.19,.11,1,.2,.07],
    sine:[.005,.12,.06,1]
  };

  window.createFogScore=function createFogScore(){
    const levels={enabled:true,music:.65,ambience:.6,effects:.8};
    let ctx,noise,channels,master,clock=null,current=null,mode='home',biome=0,weather=1,night=0;
    let disposed=false,activated=false,listening=false,room,wet,connected=false,stages=0;
    const waves={},voices=new Set(),lastHit=new Map();
    const hidden=()=>!!document.hidden;
    const background=()=>levels.music>0||levels.ambience>0;
    const audible=()=>levels.enabled&&(background()||levels.effects>0);
    const active=()=>!disposed&&audible()&&!hidden()&&!!ctx;
    let seed=947;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function gain(to,value){
      const node=ctx.createGain(); node.gain.value=value; node.connect(to); return node;
    }
    function ease(param,value,decay=.035){
      const now=ctx.currentTime;
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value,now,decay);
    }
    function init(){
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-16;limiter.knee.value=8;limiter.ratio.value=6;
      limiter.attack.value=.004;limiter.release.value=.21;
      limiter.connect(ctx.destination);
      master=gain(limiter,.88);
      channels={music:gain(master,levels.music),ambience:gain(master,levels.ambience),effects:gain(master,levels.effects)};
      for(const [name,shape] of Object.entries(timbres)){
        const imag=Float32Array.from([0,...shape.slice(3)]);
        waves[name]=ctx.createPeriodicWave(new Float32Array(imag.length),imag);
      }
      // 同一份短噪声缓冲供所有雨、浪和打击音色切片。双声道短脉冲只用于音乐。
      const rate=ctx.sampleRate;
      noise=ctx.createBuffer(1,Math.round(rate*3),rate);
      const samples=noise.getChannelData(0);
      for(let j=0;j<samples.length;j++)samples[j]=random()*2-1;
    }
    // 只在首次播放配乐时生成脉冲。保留干声线路，关闭配乐时让卷积完全退出音频图。
    function reverb(on){
      if(on===connected)return;
      if(!on){
        channels.music.disconnect(room);room.disconnect();connected=false;
        return;
      }
      if(!room){
        const rate=ctx.sampleRate,air=ctx.createBuffer(2,Math.round(rate*1.32),rate);
        room=ctx.createConvolver();wet=gain(master,.26);
        for(let side=0;side<2;side++){
          const data=air.getChannelData(side);let prev=0;
          for(let j=Math.round(.019*rate);j<data.length;j++){
            prev=.68*prev+.32*(random()*2-1);
            data[j]=prev*(1-j/data.length)**3;
          }
        }
        room.buffer=air;
      }
      channels.music.connect(room);room.connect(wet);connected=true;
    }
    function suspend(){
      if(ctx?.state==='running')ctx.suspend().then(()=>{
        // 在 suspend 完成前又返回前台或取消静音。
        if(active())unlock();
      }).catch(()=>{});
    }
    function sleepIfMuted(){
      if(!disposed&&!audible()&&!voices.size)suspend();
    }
    function disconnectStage(stage){
      stage.bus.disconnect();stage.air.disconnect();stage.intro.disconnect();
      stage.bus=stage.air=stage.intro=null;
      // 结算静默时等所有交叉淡出的场景都结束，再撤下共享混响。
      if(--stages===0)reverb(false);
    }
    function shorten(voice,deadline){
      if(voice.end<=deadline)return;
      voice.end=Math.max(voice.start,deadline);
      voice.source.stop(voice.end);
    }
    function route(bus,source,pan,start,end,nodes=[]){
      const amp=ctx.createGain();
      let tail=source;
      for(const node of [...nodes,amp]){tail.connect(node);tail=node}
      if(pan&&ctx.createStereoPanner){
        const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
        tail.connect(stereo);tail=stereo;
      }
      tail.connect(bus);
      // 总线在切场时淡出，旧发声器最迟在淡出结束时回收。
      const stage=bus===channels.effects?null:current;
      if(stage)stage.pending++;
      // 远期音符由包络决定发声时刻。音源至多预排 70ms，80ms 静音窗口内即可安全撤下。
      const voice={source,bus,stage,end,start:Math.min(start,ctx.currentTime+.07)};
      voices.add(voice);
      source.onended=()=>{
        if(!voices.delete(voice))return;
        source.onended=null;source.disconnect();
        for(const node of nodes)node.disconnect();
        amp.disconnect();if(tail!==amp)tail.disconnect();
        if(stage&&--stage.pending===0&&stage.retired)disconnectStage(stage);
        sleepIfMuted();
      };
      amp.gain.value=0;
      amp.gain.setValueAtTime(.00001,start);
      source.start(voice.start);source.stop(end);
      return amp.gain;
    }
    function tone(bus,name,t,f,dur,level,pan=0,slide=0){
      const [attack,sustain,release]=timbres[name],rise=Math.min(dur*.55,attack);
      const o=ctx.createOscillator();o.setPeriodicWave(waves[name]);
      o.frequency.setValueAtTime(f,t);
      if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
      else if(attack>=.04&&dur>.23){
        // 连音的吹奏、弓弦与铜管稍微偏离平均律音高。
        o.detune.setValueAtTime(-8,t);
        for(let at=rise;at<dur;at+=.12)o.detune.linearRampToValueAtTime(4*Math.sin(25*at)+2*random()-1,t+at);
      }
      const a=route(bus,o,pan,t,t+dur+release+.012);
      a.linearRampToValueAtTime(level,t+rise);
      a.exponentialRampToValueAtTime(level*sustain,t+dur);
      a.exponentialRampToValueAtTime(.00001,t+dur+release);
      if(name==='glass'||name==='bell'||name==='lute')
        tone(bus,'sine',t,f*(name==='bell'?2.714:name==='glass'?3.006:2.01),Math.min(.49,dur*.69),level*.18,pan);
    }
    function hiss(bus,t,freq,dur,level,pan=0,rise=.006,q=.7){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      src.buffer=noise;src.loop=true;src.playbackRate.value=.89+.23*random();
      filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;
      const a=route(bus,src,pan,t,t+dur+.009,[filter]);
      a.linearRampToValueAtTime(level,t+rise);
      if(rise>.1)a.linearRampToValueAtTime(.00001,t+dur);
      else a.exponentialRampToValueAtTime(.00001,t+dur);
    }
    function drum(bus,kind,t,v){
      if(kind==='D'){
        tone(bus,'bass',t,134,.15,.118*v,0,49);
        hiss(bus,t,490,.16,.08*v);
      }else if(kind==='t')tone(bus,'wood',t,209,.115,.077*v,-.24,128);
      else if(kind==='s'){
        hiss(bus,t,1630,.19,.08*v,.21);
        tone(bus,'wood',t,367,.082,.036*v,.21,200);
      }else if(kind==='x')hiss(bus,t,5300,.08,.032*v,-.34);
    }
    function music(stage,t){
      const {song,bus,index}=stage,{beats,lead,pick,arp,drum:pattern,melody,chords}=song;
      const bar=Math.floor(index/beats)%32,step=index%beats,phrase=bar%16;
      const pulse=30/song.bpm,root=+chords[phrase]-1,low=root>3?root-7:root;
      const line=melody[phrase],note=line[step],response=bar>=16;
      const fast=mode==='battle'||mode==='boss',v=fast?1.03:1-night*.17;
      if(step===0){
        // 分散和弦始终落在中低声部。夜间移去部分高音，保留轮廓。
        tone(bus,'bass',t,pitch(song,low-14),pulse*beats*(fast ? .4 : .78),.084*v);
        for(const offset of [0,2,4]){
          const n=root+offset;
          tone(bus,fast?'bow':'air',t+offset*.011,pitch(song,n>=7?n-14:n-7),pulse*beats*.88,
            (fast ? .025 : .036)*v*(offset===4?1-night*.42:1),(offset-2)*.23);
        }
      }else if(fast&&(step===4||step===6))
        tone(bus,'bass',t,pitch(song,low-14+(step===6?4:0)),pulse*1.2,.08);

      if(note&&note!=='.'&&note!=='-'&&(!response||bar<24||fast||phrase%2===1)){
        let hold=1;
        while(line[step+hold]==='-')hold++;
        const degree=parseInt(note,16)-1,voice=response?(fast?'bow':lead==='flute'?'felt':'flute'):lead;
        const length=pulse*(hold-(fast ? .21 : .13));
        tone(bus,voice,t,pitch(song,degree),length,.086*v*(step===0?1:.91),response?-.11:.11);
        if(voice==='flute')hiss(bus,t,1880,Math.min(.22,length),.012,.11,.029,1.2);
        if(response&&hold>=3)
          tone(bus,lead,t+pulse*.53,pitch(song,degree-7),length*.8,.032*v,.42);
      }
      if(arp[step]!=='.'&&(fast||night<.62||step%2===1||step===0)){
        const n=pitch(song,low+Number(arp[step])-7);
        tone(bus,pick,t+.008,n,pulse*(fast ? .76 : 1.5),.054*v*(.86+.15*random()),step%3===0?-.42:.3);
      }
      if(fast||(night<.78&&bar<28))drum(bus,pattern[step],t,fast ? .93 : .51);
      if(fast&&step===beats-1&&bar%4===3)drum(bus,'t',t+pulse*.5,.68);
    }

    // 八地环境。底层风浪交叠，近处细节独立于拍号，天气只改变风雨层，夜虫与昼鸟随光线交替。
    const winds=[[920,4600],[275,1490],[365,2130],[250,2400],[440,1360],[530,3640],[190,740],[116,530]];
    function scenery(stage,t){
      const {air,turn}=stage,home=mode==='home',id=home?0:biome;
      const bed=home ? .49 : mode==='field'?1:.36;
      const [low,high]=winds[id],pan=(turn%2?1:-1)*(.3+random()*.38);
      const intensity=bed*(home ? .38 : .2+.8*weather);
      hiss(air,t,low*(.8+random()*.39),4.9,.105*intensity,pan,2.3,1.12);
      const rain=!home&&(id===0||id===5);
      if(!rain||weather>0)hiss(air,t+.2,high,4.57,rain ? .047*weather*bed : .022*intensity,-pan,1.97,1.1);
      const tick=t+.13+random()*.78;
      if(home||id===7){
        for(let k=0;k<3;k++)hiss(air,tick+k*.26*random(),930+random()*3400,.043+random()*.08,.046*bed,pan);
      }else if(id===1)hiss(air,tick,840,3.4,.128*intensity,-pan,1.1,.59);
      else if(id===2&&turn%4===2){
        tone(air,'wood',tick,282,.12,.027*bed,pan);
        tone(air,'wood',tick+.184,418,.14,.014*bed,pan);
      }else if(id===5&&turn%5===1){
        tone(air,'horn',tick,103.82,1.2,.025*bed,pan);
        tone(air,'air',tick+.06,155.56,1.41,.024*bed,pan);
      }else if(id===6){
        const f=[554.37,830.61,1108.73,622.25][turn%4];
        tone(air,'glass',tick,f,.41,.017*intensity,pan);
        tone(air,'bell',tick+.207,f,.28,.006*intensity,-pan);
      }
      if(rain&&weather>0){
        for(let k=0;k<5;k++)hiss(air,tick+.36*k+random()*.13,1500+random()*3800,.079,.023*weather*bed,random()*1.5-.75);
      }
      if((id===0||id===3||id===4)&&turn%3===1){
        if(night<.62&&id!==3){
          const f=1210+random()*390;
          tone(air,'sine',tick,f,.14,.011*bed,pan,f*1.36);
          tone(air,'sine',tick+.16,f*1.41,.16,.01*bed,pan,f*.95);
        }else for(let k=0;k<5;k++)
          tone(air,'sine',tick+k*.098,2650,.06,.008*bed*(.52+night*.48),pan,3030);
      }
    }

    function fx(name='tap'){
      if(!active()||levels.effects===0)return;
      const t=ctx.currentTime+.008;
      if(t-(lastHit.get(name)??-1)<.052)return;
      const intro=name==='boss'||name==='gate';
      const out=(intro&&current?.intro)||channels.effects;
      const hit=(voice,f,dur,v,delay=0,pan=0,slide=0)=>tone(out,voice,t+delay,f,dur,v,pan,slide);
      const whoosh=(f,d,v,delay=0,pan=0,rise=.006)=>hiss(out,t+delay,f,d,v,pan,rise);
      const chime=(notes,spacing,delay=0,v=.101)=>notes.forEach((n,i)=>hit('bell',hz(n),.29,v,delay+i*spacing,(i%2?1:-1)*.16));
      switch(name){
        case 'tap':hit('wood',524,.057,.057,0,0,392);break;
        case 'open':chime([62,69,76],.077,0,.075);break;
        case 'good':hit('ping',587,.12,.087);hit('ping',880,.16,.072,.084);break;
        case 'bad':hit('wood',310,.15,.106,0,0,224);hit('bass',174,.15,.087,.082,0,130);break;
        case 'skill':
          whoosh(1250,.37,.153,0,-.25,.095);hit('sine',212,.24,.127,0,-.31,806);
          hit('glass',907,.3,.057,.157,.25);hit('bass',146,.22,.134,.196,0,51);break;
        case 'hit':
          whoosh(1820,.168,.19,0,-.24,.042);hit('wood',342,.105,.14,.041,.22,158);
          hit('bass',156,.18,.145,.049,0,59);break;
        case 'shield':
          whoosh(820,.18,.11);hit('bell',506,.23,.11);hit('glass',756,.36,.085,.04,-.21);
          hit('wood',185,.086,.12,0,0,142);break;
        case 'enemy':
          whoosh(712,.41,.174,0,.36,.119);hit('bow',214,.252,.105,0,.25,78);break;
        case 'hurt':
          whoosh(410,.297,.205);hit('bass',197,.29,.177,0,0,49);hit('wood',216,.157,.104,.046);break;
        case 'chest':
          // 锁扣、木盖、光柱，最后分两侧落下细小的金属声。
          hit('wood',247,.117,.15);hit('bell',1102,.06,.053,.058,-.28);
          whoosh(590,.277,.138,.072,0,.074);hit('lute',142,.204,.102,.091,0,231);
          chime([62,69,73,78,81],.083,.21);
          hit('glass',1108,.33,.051,.61,-.44);hit('glass',1318,.24,.04,.738,.46);break;
        case 'win':
          chime([62,64,69,73,74],.103);
          [146.83,220,369.99].forEach((f,i)=>hit('horn',f,.61,.063,.39+i*.018));
          hit('glass',880,.47,.066,.587);break;
        case 'death':
          whoosh(420,.51,.126);
          [62,57,53,50].forEach((n,i)=>hit('felt',hz(n),.58,.131,i*.182));
          hit('air',73.42,1.16,.127,.12);break;
        case 'gate':
        case 'boss':{
          const boom=name==='gate' ? .46 : .13;
          if(name==='gate'){
            for(let i=0;i<6;i++){
              hit('wood',i%2?546:792,.074,.094,i*.063,(i%2?1:-1)*.27);
              whoosh(2780,.095,.127,i*.063);
            }
            hit('bow',259,.39,.085,0,.18,103);hit('bell',279,.47,.12,boom,-.22);
          }
          whoosh(658,.85,.216,0,0,boom);
          hit('bass',182,.52,.209,boom,0,39);
          [51.913,103.826,155.56].forEach((f,i)=>hit('horn',f,.77,.088,boom+.026*i,(i-1)*.28));
          hit('wood',108,.17,.164,boom+.425,0,54);break;
        }
        default:return;
      }
      lastHit.set(name,t);
    }
    function halt(){
      if(clock!==null){clearInterval(clock);clock=null}
    }
    function fade(stage){
      if(!stage||stage.retired)return;
      stage.retired=true;
      if(!stage.pending){disconnectStage(stage);return}
      for(const bus of [stage.bus,stage.air,stage.intro])ease(bus.gain,0,.075);
      const until=ctx.currentTime+.42;
      // 由最后一个 ended 断开三条总线。后台暂停音频时钟，不用墙钟提前截掉尾音。
      for(const v of voices)if(v.stage===stage)shorten(v,until);
    }
    function schedule(){
      if(!active()||!current||!background()||ctx.state!=='running')return;
      const s=current,now=ctx.currentTime,step=30/s.song.bpm;
      // 长帧之后跨过错过的音符，不在恢复时补打一串鼓。
      if(s.next<now-.04){
        const skipped=Math.ceil((now-s.next)/step);
        s.index+=skipped;s.next+=step*skipped;
      }
      while(s.next<now+.21){
        const swing=mode==='field'&&biome===5&&s.index%2 ? .12*step : 0;
        if(levels.music>0)music(s,Math.max(now+.004,s.next+swing));
        s.index++;s.next+=step;
      }
      if(s.wind<now+.21){
        s.wind=Math.max(now+.006,s.wind);
        if(levels.ambience>0)scenery(s,s.wind);
        s.turn++;s.wind+=2.05+random()*.26;
      }
    }
    function start(){
      if(!active()||ctx.state!=='running')return;
      const song=lookup(mode,biome);
      if(!song)return;
      reverb(levels.music>0);
      if(!background()||clock!==null)return;
      if(!current){
        const next=ctx.currentTime+.028;
        current={song,next,index:0,wind:next,turn:0,pending:0,retired:false,
          bus:gain(channels.music,.07),air:gain(channels.ambience,0),intro:gain(channels.effects,1)};
        stages++;
        ease(current.bus.gain,1,mode==='field' ? .26 : .14);
        ease(current.air.gain,1,.37);
      }
      schedule();
      clock=setInterval(schedule,58);
    }
    function scene(nextMode,i=0,climate={}){
      night=clamp(climate.night,night);weather=clamp(climate.weather,weather);
      const next=lookup(nextMode,i)?nextMode:'silent';
      if(next===mode&&(zone(i)===biome||next==='home'||next==='silent'))return;
      halt();fade(current);current=null;
      mode=next;biome=zone(i);
      start();
    }
    function listen(on){
      if(listening===on||on&&disposed)return;
      listening=on;
      for(const name of gestures){
        if(on)document.addEventListener(name,unlock,true);
        else document.removeEventListener(name,unlock,true);
      }
    }
    function audioState(){
      if(!ctx||disposed)return;
      if(ctx.state==='running'){
        listen(false);
        if(hidden())suspend();else if(audible())start();else sleepIfMuted();
      }else{
        halt();
        if(active())listen(true);
      }
    }
    function unlock(){
      if(disposed)return;
      activated=true;
      if(!audible()||hidden())return;
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        try{ctx=new Audio();init();ctx.onstatechange=audioState}
        catch{ctx?.close().catch(()=>{});ctx=null;return}
      }
      if(ctx.state!=='running')ctx.resume().then(audioState,()=>{if(active())listen(true)});
      if(ctx.state==='running')audioState();
    }
    function set(changes={}){
      if(disposed)return;
      const before=levels.enabled,wasAudible=audible();
      if(typeof changes.enabled==='boolean')levels.enabled=changes.enabled;
      for(const key of ['music','ambience','effects']){
        const v=clamp(changes[key],levels[key]);
        if(v===levels[key])continue;
        if(ctx)ease(channels[key].gain,v,.02);
        if(!levels[key]&&current&&key==='ambience')current.wind=ctx.currentTime+.01;
        levels[key]=v;
      }
      if(!ctx){
        // 首次交互发生在静音状态时，等本次控件事件完成后再尝试解锁。
        if(activated&&!wasAudible&&audible())Promise.resolve().then(unlock);
        return;
      }
      if(levels.enabled!==before)ease(master.gain,levels.enabled ? .88 : 0,.012);
      if(!levels.enabled||!levels.music)reverb(false);
      if(!background())halt();
      if(!audible()){
        halt();fade(current);current=null;
        const deadline=ctx.currentTime+.08;
        for(const v of voices)shorten(v,deadline);
        sleepIfMuted();return;
      }
      // 仅音效模式仍可即时响应按键，不再保留音乐和环境声的排程。
      if(!background()&&current){
        const deadline=ctx.currentTime+.08;
        for(const v of voices)if(v.stage&&v.bus!==v.stage.intro)shorten(v,deadline);
      }
      if(!wasAudible)unlock();else start();
    }
    function visibility(){
      if(hidden()){
        halt();suspend();
      }else if(activated)unlock();
    }
    function dispose(){
      if(disposed)return;
      disposed=true;halt();listen(false);
      document.removeEventListener('visibilitychange',visibility);
      if(ctx){
        ctx.onstatechange=null;
        for(const voice of voices)voice.source.onended();
        if(current)disconnectStage(current);
        reverb(false);ctx.close().catch(()=>{});
        for(const name of Object.keys(waves))delete waves[name];
      }
      lastHit.clear();current=ctx=channels=master=room=wet=noise=null;
    }
    const gestures=['pointerdown','keydown','touchend','click'];
    listen(true);
    document.addEventListener('visibilitychange',visibility);
    return {scene,fx,set,unlock,dispose,track:(mode,i=0)=>lookup(mode,i)?.title||'静音'};
  };
})();

/* 署名：Antigravity（Google DeepMind）｜2026-12-27｜三方合并 v0.17.0-core 主程序：集成技能法术战斗与反馈、三路存档启动接线及局内默认开启自动发音。 */
// 署名：Codex（OpenAI）｜2026-12-26｜本机旧卷迁移失败时保留原档，战斗栏展示同一施放预览与反制类型。
// 署名：Codex（OpenAI）｜2026-12-26｜定时伤害按事件呈现，避免同帧连续音效，实战与手册显示分段盾。
// 署名：Codex（OpenAI）｜2026-12-26｜清晰标明试炼场当前搭配并记录法术栏位。
// 署名：Codex（OpenAI）｜2026-12-26｜战斗栏、战报和法术反馈，区分持续效果与敌人出招。
// 署名：Codex（OpenAI）｜2026-12-26｜独立技能版存档、入场预览与玩法说明。
/* Codex（OpenAI）｜2026-12-24｜双幕离线冒险、试炼、图鉴、恢复与触屏输入。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜独立预览存档，接通三类探索任务、路线预览、五件遗物和战斗反馈。 */
(()=>{
'use strict';
const $=id=>document.getElementById(id), data=window.gameData,G=createGame(data.rules,data.words,data.legacyWords), levels=G.cfg.levels;
// 署名：Codex（OpenAI）｜2026-12-25｜设置图鉴、四槽装备、重构遗物、战斗反馈与旧进度迁移。
const paths={
 archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 upload:'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
 settings:'M10 2h4l.6 2.4 1.8.8L19 4l2 3-1.2 2.1.7 1.6L23 11v3l-2.5.4-.8 1.7 1.1 2.2-2.6 2.5-2.1-1.2-1.7.7L14 23h-4l-.5-2.7-1.6-.7-2.1 1.2-2.6-2.5L4.3 16l-.7-1.6L1 14v-3l2.5-.4.7-1.6L3 7l2-3 2.5 1.2 1.9-.8zM16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0z',
 sword:'M4 20l5-5M4 12l8 8M8 12L17 3l5-1-1 5-9 9M2 19l3 3',
 shield:'M12 2L3 6v6q1 6 9 10 8-4 9-10V6zM12 5v13',
 star:'M12 1l2.5 8L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-3z',
 diamond:'M12 1l10 11-10 11L2 12zM12 6v12',
 play:'M7 4l13 8-13 8z',pause:'M8 5v14M16 5v14',
 sound:'M11 4L5 9H2v6h3l6 5zM15 8q4 4 0 8M18 4q8 8 0 16',
 mute:'M11 4L5 9H2v6h3l6 5zM15 9l6 6m0-6l-6 6',
 close:'M5 5l14 14M19 5L5 19', arrow:'M3 12h17M14 5l7 7-7 7',
 book:'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15M5 8l4 1M5 12l4 1',
 compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zm-5-4l-2.5 5.5L8 16l2.5-5.5zM12 1v2m0 18v2M1 12h2m18 0h2',
 coin:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 6l4 6-4 6-4-6z',
 heart:'M12 21L3 12C-3 3 8 0 12 7c4-7 15-4 9 5z',
 plus:'M8 3h8v5h5v8h-5v5H8v-5H3V8h5z',
 retry:'M4 4v6h6M4 10a8.5 8.5 0 1 1 .5 6',
 map:'M2 5l7-3 7 3 6-3v17l-6 3-7-3-7 3zm7-3v17m7-14v17',
 chest:'M2 10V7q0-3 4-3h12q4 0 4 3v3zm0 0v10h20V10M10 10v4h4v-4M6 4v6m12-6v6',
 gate:'M3 21V9a9 7 0 0 1 18 0v12H3m5 0V10a4 4 0 1 1 8 0v11M2 21h20M12 6V2',
 bag:'M4 9q0-4 4-4h8q4 0 4 4v12H4zM9 5V2h6v3M4 11h16m-12 4h8v6',
 boss:'M3 6l4 4 5-6 5 6 4-4-3 11H6zM6 20h12',
 check:'M4 12l5 5L20 6',return:'M20 12H4m7-7l-7 7 7 7',
 bolt:'M14 1L4 14h7l-1 9 10-13h-7z',
 vert:'M12 2v20M8 4h8M8 12h8M8 20h8',sw:'M3 6h14v14M3 3v6m11 11h6',nw:'M3 18h14V4M3 15v6m11-17h6',ne:'M21 18H7V4m14 11v6M4 4h6',
 straight:'M3 12h18M3 8v8m9-8v8m9-8v8',bend:'M21 6H7v14M21 3v6M4 20h6',
 scatter:'M3 3h5v5H3zm13 5h5v5h-5zM6 16h5v5H6z',
 leaf:'M4 19Q-1 7 21 3q-1 20-15 15m-4 4 13-12',
 bell:'M5 15l2-3V8a5 5 0 1 1 10 0v4l2 3v2H5zM10 20q2 3 4 0M12 1v2',
 pen:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4M4 16l4 4',
 search:'M4 6h4l2-3h4l2 3h4v12h-4l-2 3h-4l-2-3H4zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 signal:'M3 12a9 9 0 1 0 9-9M3 4v8h8M12 7l3 9-3-2-3 2z',
 trace:'M4 16q1-4 5-4t5 4q0 3-5 2t-5-2ZM3 8l1 2m3-5v3m4-4v3m4 0-1 2m6 6-1 3m-3 3 1-1',
 tide:'M2 15q3-3 6 0t6 0 6 0M2 19q3-3 6 0t6 0 6 0M12 2v9m-4-4 4 4 4-4',
};
function icon(n){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]||paths.star}"/></svg>`}
document.querySelectorAll('[data-ico]').forEach(el=>el.innerHTML=icon(el.dataset.ico));
const fmt=x=>Number(x.toFixed(3)),pad=n=>('0'+n).slice(-2),names=G.gifts,symbols=['straight','bend','scatter','vert','sw','nw','ne'];
const relicNames=Object.fromEntries(Object.getOwnPropertyNames(window.RELICS).map(k=>[k,window.RELICS[k].name])),A=window.FogGear;
// 署名：Codex（OpenAI）｜2026-12-25｜新地图独立存档，增加野外支路、现场补给与充能预览。
// 署名：Codex（OpenAI）｜2026-12-25｜百物远征独立存档、旧局兼容、动态技能费用与战果反馈。
// 署名：Codex（OpenAI）｜2026-12-25｜独立继承百物远征，接通按群系试炼、支路观察与生物图鉴。
// 署名：Codex（OpenAI）｜2026-12-25｜哨站灯火独立存档、分级通关、词卡与哨站委托事件。
// 署名：Codex（OpenAI）｜2026-12-25｜集成八地声景、试炼氛围、演出控制与独立存档。
// 署名：Codex（OpenAI）｜2026-12-25｜合并商路、招式、声景、分区推演，优先继承哨站灯火，旧版与分支存档只读。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 新局研习、战斗栏、战利品与旧存档继承。
// 署名：Codex（OpenAI）｜2026-12-25｜雾灯初航独立练习、操作提示与实战，保留正式冒险。
// 署名：Codex（OpenAI）｜2026-12-27｜在队员和哨站初始化前选定统一档，待选或异常时暂停写入。
const keys=new Set(),keyId=window.FogSaveCodec.keyId;
const training={shield:'basic',attack:'overload'};
let trialSeed='',equipped;
const siteInfo={camp:['heart','营火 · 休息',1.65],cart:['bag','补给车 · 搜索',1.95],tower:['bolt','晶塔 · 充能',2.65]};
// 署名：Codex（OpenAI）｜2026-12-25｜可步行基地、出发专长、装备工坊与旧版印记迁移。
// 署名：Codex（OpenAI）｜2026-12-25｜队员招募、分级出发、群系怪物和战斗特性反馈。
const Crew=window.FogCrew,jobs=Crew.jobs;
const portrait=id=>FogPortraits[id]?'<img class="face" src="'+FogPortraits[id]+'" alt="">':'';
const campTracks={
 blade:{name:'短剑打磨',icon:'sword',costs:[85,175],effect:n=>'新冒险轻击伤害 +'+n},
 infirmary:{name:'医疗舱',icon:'heart',costs:[60,120,200],effect:n=>n?'新冒险生命上限 +'+n*5:'新冒险生命上限 +0'},
 supply:{name:'补给线',icon:'coin',costs:[50,100,180],effect:n=>n?'新冒险初始金币 +'+n*6:'新冒险初始金币 +0'},
 workshop:{name:'遗物工坊',icon:'bag',costs:[80,160,240],effect:n=>n?'新冒险初始换货券 +'+n:'新冒险初始换货券 +0'}
};
const tasks={
 search:{name:'回收齿轮',label:'取下齿轮',brief:'找到两座齿轮架',hint:'靠近齿轮架按 E 收集'},
 signal:{name:'校准镜台',label:'旋转镜台',brief:'对准两座镜台',hint:'按 E 顺时针旋转，对准青色晶石'},
 trace:{name:'追踪足迹',label:'查看足迹',brief:'依次调查三处足迹',hint:'按 E 查看石碑，追踪下一处足迹'},
 tide:{name:'潮汐航线',label:'调查潮汐',brief:'开通水闸，抵达对岸潮标',hint:'先查看潮汐标尺，再选择西闸安全长路或东闸巡逻捷径'},
 echo:{name:'三重回声',label:'回应共鸣树',brief:'按音序唤醒林心回声',hint:'先读回声记录，按低中高音提示回应'},
 fracture:{name:'赤陶裂壁',label:'选择破壁路线',brief:'坍塌一侧裂壁，打开通道',hint:'西壁安全，东壁有秘密但会惊动巡逻'},
 lantern:{name:'联动灯阵',label:'切换灯火',brief:'让四盏联动灯全部点亮',hint:'每次会切换自身和下一座灯'},
 wind:{name:'风向航线',label:'调整风车',brief:'让双风车形成北向风道',hint:'北风开通主线并加速，主线后可试东风'},
 cargo:{name:'旧港装船',label:'推动货箱',brief:'推箱装船并按货运单搜仓',hint:'每只货箱推三次，货运单标出安全仓库'},
 prism:{name:'三色晶阵',label:'旋转晶柱',brief:'按线索调整三色光序',hint:'主线后把光序反转可开启秘密'},
 furnace:{name:'熔炉泄压',label:'切换阀门',brief:'平衡压力，开启主路与密室',hint:'主路压力为2，冷却密室压力为0'}
};
const eventIcons={echo:'leaf',fracture:'bolt',lantern:'star',wind:'signal',cargo:'bag',prism:'diamond',furnace:'gate'};
const bearings=['北','东','南','西'],perks=['恢复 10 生命','首战充能 +1','获得 12 金'];
const questText=q=>{
 if(q.type==='tide'){
   if(!q.gaugeRead)return '潮汐航线 · 调查潮汐标尺';
   if(!q.gates?.west&&!q.gates?.east)return '潮汐航线 · 选择一座潮汐闸';
   if(!q.points.find(p=>p.kind==='beacon')?.done)return '潮汐航线 · 沿露出航道抵达对岸潮标';
   return '潮汐航线已完成'
 }
 if(['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type))return biomeQuestText(q);
 return tasks[q.type].name+'　'+q.progress+' / '+q.points.length
};
const tideLabel=p=>({gauge:'查看潮汐标尺',west:'西闸 · 安全长路',east:'东闸 · 巡逻捷径',beacon:'校准对岸潮标',wreck:'搜查沉没宝箱'})[p.kind]||'调查潮汐';
function biomeQuestText(q){
 const name=tasks[q.type].name;
 if(q.type==='echo')return name+' · '+(q.clue?'按音序回应 '+q.step+' / 3':'查看回声记录');
 if(q.type==='fracture')return name+' · '+(q.route?'穿过已开启的坍塌通道':'选择西壁或东壁');
 if(q.type==='lantern')return name+' · 灯火 '+q.lit.filter(Boolean).length+' / 4　操作 '+q.moves;
 if(q.type==='wind')return name+' · 风向 '+q.dirs.map(n=>['北','东','南','西'][n]).join(' / ');
 if(q.type==='cargo')return name+' · 装船 '+q.points.filter(p=>p.kind==='crate'&&p.done).length+' / 2';
 if(q.type==='prism')return name+' · 光序 '+q.colors.map(n=>['青','金','紫'][n]).join(' / ');
 if(q.type==='furnace')return name+' · 压力 '+q.pressure+'（主路 2 / 密室 0）';
 return name
}
const assignment=t=>tasks[t.task]?.name||'击败'+G.enemies[t.enemy];
const rainText=n=>['','减免 1/3','减免 2/3','全部免伤'][n];
function growthLine(next=false){
 const g=G.growth(r,next?1:0);
 const pct=rate=>fmt((rate-1)*100)+'%';
 return `<div class="growth" data-count="${g.count}"><b>${next?'驱雾后':'驱雾 '+g.count+' 次'}</b><span>${icon('heart')}怪物生命 +${pct(g.hp)}</span><span>${icon('sword')}伤害 +${pct(g.damage)}</span></div>`
}
const seed=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
let profile={run:null,ledger:{},journal:{},sound:true},r=null,world=null,arena=null,screen='home',practice=false,modalKey='',dismiss=null,level=1,last=0,savedAt=0,storageOK=true,chosen=null,trialEnemy='boss',queueSave=0;
// 署名：Codex（OpenAI）｜2026-12-25｜两种发行版沿用原存档，导入与跨窗口写入分开保护。
let saveStart=null,diskProfile=null,saveFrozen=false,storageConflict=false,skillLoadError=false;
try{
 saveStart=window.FogSaveCodec.readLocal(localStorage);
 diskProfile=saveStart.raw;
 const previous=saveStart.blocked||saveStart.profile?null:JSON.parse(localStorage.getItem('fogbound-v140-scrolls')||localStorage.getItem('fogbound-v130-voyage')||localStorage.getItem('fogbound-v120-united')||localStorage.getItem('fogbound-v120-lights')||localStorage.getItem('fogbound-v120-soundscapes')||localStorage.getItem('fogbound-v112-caravan-v1')||localStorage.getItem('fogbound-v112-arts1')||localStorage.getItem('fogbound-v112-soundscapes')||localStorage.getItem('fogbound-v112-wilds')||localStorage.getItem('fogbound-v111-relics')||localStorage.getItem('fogbound-v110-expedition')||localStorage.getItem('fogbound-v105-mechanism')||localStorage.getItem('fogbound-v105-wordgrades')||localStorage.getItem('fogbound-v104-collection')||localStorage.getItem('fogbound-v103-outpost'));
 if(saveStart.blocked)skillLoadError=true;
 else if(saveStart.profile)profile=saveStart.profile;
 else if(previous?.journal&&previous?.ledger)profile=previous;
 else{
   const last=JSON.parse(localStorage.getItem('fogbound-v102-expedition'));
   if(last?.journal&&last?.ledger){
     profile=last;
     const run=profile.run;
     if(run){
       const seen=new Set(run.stamps||[]);
       const route=run.tiles.filter((t,i)=>i>0&&i%3===0);
       for(const t of route){
         const end=run.tiles.indexOf(t);
         t.kind=G.stamp(run.tiles.slice(end-2,end+1)).kind;
         seen.add(t.kind)
       }
       const s=run.pack?.seal;
       if(s){
         s.kind=([0,1].includes(s.kind)?[[0,3,0,3],[1,4,5,6]][s.kind][s.rot]:2)??s.kind;
         s.rot=0;seen.add(s.kind)
       }
       run.stamps=Array.from(seen);
       if(run.pending!=null&&route.length)run.pending=route.at(-1).kind
     }
   }else{
     const old=JSON.parse(localStorage.getItem('fogbound-v083-preview'));
     if(old?.journal&&old?.ledger)profile={journal:old.journal,ledger:old.ledger,upgrades:old.upgrades,sound:old.sound??true,run:null}
   }
 }
}catch{
 storageOK=false;
 skillLoadError=true
}
Crew.init(profile);
function recruit(word='',secret=false){
 if(practice||!r)return;
 const joined=Crew.track(profile,r,word,secret);
 if(joined.length)message('toast',joined.join('、')+' 已加入哨站，下次出发可选。',false,3200)
}
function joinNote(){
 return r?.joined?.length?'<p class="accent">本局新队员　'+r.joined.map(id=>jobs[id].name+' · '+jobs[id].title).join('、')+'</p>':''
}
profile.upgrades={blade:0,infirmary:0,supply:0,workshop:0,...profile.upgrades};
for(const [id,track] of Object.entries(campTracks))profile.upgrades[id]=Math.max(0,Math.min(track.costs.length,Math.floor(Number(profile.upgrades[id])||0)));
FogStation.init(profile);FogAscent.init(profile);
const crystalsEarned=()=>Object.values(profile.ledger).reduce((a,b)=>a+(Number(b)||0),0);
const crystalsSpent=()=>FogStation.spent(profile)+Object.entries(campTracks).reduce((sum,[id,t])=>sum+t.costs.slice(0,profile.upgrades[id]).reduce((a,b)=>a+b,0),0);
const crystalBalance=()=>Math.max(0,crystalsEarned()-crystalsSpent());
function syncProfile(){
 if(r&&!practice){seaSync(r);if(!r.battle)G.updateBadge(r);if(r.station){FogServices.sync(r);FogStation.track(profile,r)}profile.run=r}
 return profile
}
function save(){
 if(saveFrozen||skillLoadError||r?.induction)return;
 syncProfile();savedAt=performance.now();
 if(storageConflict)return;
 try{
   if(localStorage.getItem(keyId)!==diskProfile){saveChangedElsewhere();return}
   const current=JSON.stringify(profile);
   if(current!==diskProfile)localStorage.setItem(keyId,current);
   diskProfile=current;storageOK=true
 }catch{storageOK=false}
}
// 署名：Antigravity（Google DeepMind）｜2026-12-27｜开场演出结束后补播首题自动发音，并在声音与画面设置页开放英/法自动发音偏好。
// 署名：Codex（OpenAI）｜2026-12-25｜场景调度、八地巡览与混音设置，构建时放入 app.js 作用域。
const score=createFogScore(), options=profile.art??={};
for(const [key,base] of Object.entries({music:.57,ambience:.44,effects:.75})){
  if(!Number.isFinite(options[key])||options[key]<0||options[key]>1)options[key]=base;
}
options.weather??=true;
options.cycle??=true;
options.reduced??=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// 署名：Codex（OpenAI）｜2026-12-25｜读词时自动压低伴奏，播放结束、取消或失败后还原。
let reading=false,readTimer=0;
function mixVoice(on){
  clearTimeout(readTimer);reading=on;
  if(on)readTimer=setTimeout(()=>mixVoice(false),12000);
  mixer()
}
function mixer(){
  const factor=reading?.16:1;
  score.set({music:options.music*factor,ambience:options.ambience*factor,effects:options.effects,enabled:!!profile.sound});
  $('stage').classList.toggle('reduced',options.reduced)
}
mixer();
const FogArt=window.FogArt={
  voice:mixVoice,
  reduced:()=>options.reduced,
  sky:run=>FogClimate.sky(options.cycle?(run?.hour??9):12,run?.tiles[run.pos]?.biome??0,options.weather),
  light:()=>FogArt.sky(r).night
};
// 署名：Codex（OpenAI）｜2026-12-25｜第三到第五幕沿用主线首领的音乐与演出计时。
const bossScene=b=>b&&/^(?:boss|hawks|furnaceLord|clockmaker|whale|L0[1-8])$/.test(b.enemy);
// 署名：Codex（OpenAI）｜2026-12-26｜按现有切幕信号归还预览画布，缩减隐藏场景的绘图缓冲。
let lastScreen;
function music(){
  if(lastScreen!==screen){
    if(lastScreen){
      studio?.stop();
      if(gallery)endGallery();
      if(lastScreen==='home')hub?.park();
      if(lastScreen==='combat')arena?.park?.();
      if(screen!=='explore')world?.park?.(screen==='home')
    }
    lastScreen=screen
  }
  const sky=FogArt.sky(r), b=r?.battle;
  score.scene(screen==='home'?'home':screen==='explore'?'field':b?.over?'silent':bossScene(b)?'boss':'battle',sky.biome,sky);
}
let sceneAt=0;
function fieldTime(dt){
  if(options.cycle)r.hour=((r.hour??9)+dt/20)%24;
  if(!sceneAt||performance.now()-sceneAt>=420||dt===0){
    const sky=FogArt.sky(r), mark=$('weatherNow');
    if(mark)mark.textContent=sky.time+' · '+sky.name;
    sceneAt=performance.now();music()
  }
}
function sound(n='tap'){score.fx(n)}
// 暂停的是规则时钟。开箱不消耗奖励，战斗结束时已经记录真实判定。
let scenePlay=null;
function present(kind,ms){
  if(!(ms>0))return false;
  if(kind==='chest')$('toast').className='';
  keys.clear();scenePlay={kind,ms,age:0};last=performance.now();
  $('skipFilm').hidden=false;$('stage').dataset.film=kind;
  return true
}
function endFilm(){
  if(!scenePlay)return;
  const {kind}=scenePlay;scenePlay=null;
  $('skipFilm').hidden=true;delete $('stage').dataset.film;last=performance.now();
  if(kind==='chest'){world.shutChest?.();if(tutorial.active)tutorial.chest();else collection.treasure()}
  else{
    arena.skip();
    if(kind==='end')result();
    else if(!document.hidden){
      drawArena();
      if(kind==='intro'&&screen==='combat'&&!modalKey&&r?.battle&&!r.battle.over&&r.battle.q?.mode==='A')speakWord(G.rows.get(r.battle.q.id))
    }
  }
}
function filmFrame(t){
  const dt=Math.max(0,Math.min(.11,(t-last)/1000));last=t;
  scenePlay.age+=dt*1000;
  if(scenePlay.kind==='chest')world.draw(r,dt);else drawArena();
  if(scenePlay.age>=scenePlay.ms)endFilm()
}
function artSettings(){
  const ranges=[['music','配乐'],['ambience','环境声'],['effects','动作与界面']];
  const flags=[['cycle','昼夜交替','探索 8 分钟为一天，关闭后固定在正午'],
    ['weather','群系天气','随地区和时间改变粒子与环境声'],
    ['reduced','减弱动态效果','跳过登场、结算和开箱演出，关闭飘动粒子']];
  const vp=study.voicePrefs();
  const voiceRow=(lang,title,hint,opts,cur)=>`<div class="artVoice"><div><span>${title}</span><small>${hint}</small></div><div class="artVoicePicks" role="group" aria-label="${title}">${opts.map(([v,label])=>btn(label,'autoVoice:'+lang+':'+v,'studyPick','aria-pressed="'+(cur===v)+'"')).join('')}</div></div>`;
  dialog('artSettings','OUTPOST   /   STUDIO','声音与画面',`
    <div class="artOptions">
      ${btn(icon(profile.sound?'sound':'mute')+'<span>游戏声音<small>读词时自动压低配乐，自动发音偏好可单独开关</small></span><strong>'+(profile.sound?'开启':'静音')+'</strong>','master','artRow','aria-pressed="'+!!profile.sound+'"')}
      ${voiceRow('en','英语自动发音','书屋背词、战斗、机关与技能研习同步生效',[['off','关闭'],['uk','英式'],['us','美式']],vp.en)}
      ${voiceRow('fr','法语自动发音','使用设备法语语音，书屋与冒险同步生效',[['off','关闭'],['fr','常速'],['slow','慢速']],vp.fr)}
      ${ranges.map(([k,label])=>`<label class="sliderRow">${label}<input type="range" data-channel="${k}" min="0" max="100" aria-label="${label}" value="${Math.round(options[k]*100)}"><output>${Math.round(options[k]*100)}%</output></label>`).join('')}
      ${flags.map(([k,label,help])=>btn('<span>'+label+'<small>'+help+'</small></span><strong>'+(options[k]?'开启':'关闭')+'</strong>','toggleArt:'+k,'artRow','aria-pressed="'+options[k]+'"')).join('')}
    </div><div class="actions">${btn('试听音效','audition')+main('完成','close')}</div>`,collection.settings);
  for(const el of $('panel').querySelectorAll('[data-channel]')){
    el.oninput=()=>{options[el.dataset.channel]=el.valueAsNumber/100;el.nextElementSibling.value=el.value+'%';mixer()};
    el.onchange=()=>{save();if(el.dataset.channel==='effects')sound('open')}
  }
}
let gallery=null, galleryZone=0, galleryHour=12, galleryMusic='field',galleryWeather=true;
const accounts=[
 '雨水沿三道檐槽落下。林里的人靠钟声认路，第三声最轻，得等树梢安静下来。',
 '两扇闸门分管引潮和晒盐。潮水退尽时，木槽边会留下一圈发亮的白线。',
 '陶工把两座窑口朝向不同的坡面。风转向时，另一炉正好接过余火。',
 '苇丛会把一盏灯映成两盏。赶夜路的人只认高处那根穿过灯笼的绳。',
 '旧风标还在指北，两架风轮却朝相反的方向转。麦粒落进各自的布袋。',
 '两道铜轨在岸边交会。吊臂每次回转，值夜人就把货单往下折一行。',
 '地底的矿工很少抬头。井沿折下的三束光，已经把地面的时辰告诉了他们。',
 '炉火熄了，表针还在动。老师傅走之前，总会再听一遍管道里的回声。'
];
const tourIcons=['leaf','tide','bell','star','signal','gate','diamond','bolt'];
let galleryObserver;
function endGallery(){
  galleryObserver?.disconnect();galleryObserver=null;
  gallery?.dispose();gallery=null
}
function showGallery(){
  dialog('gallery','FIELD NOTES    /    08','八地巡览',`
    <nav id="tourNav" aria-label="群系">${G.cfg.biomes.map((label,i)=>btn(icon(tourIcons[i])+label,'tour:'+i,'tourTab')).join('')}</nav>
    <div class="tourSplit">
      <div id="diorama"><canvas id="exhibit" aria-label="群系三维地标，左右拖动可旋转"></canvas>
        <div id="stationNumber"></div>
        <div class="orbit">${tiny('return','turn:-1','向左旋转')+btn('复位','turn:0','resetOrbit')+tiny('arrow','turn:1','向右旋转')}</div>
      </div>
      <div id="tourNotes">
        <div id="region"></div><h3 id="building"></h3><p id="story"></p>
        <div class="skyChoices">${[6,12,18,23].map((h,i)=>btn(['晨','昼','暮','夜'][i],'time:'+h,'tourTab')).join('')}${btn('天气','weather','tourTab')}</div>
        <div class="musicTitle">${icon('sound')}<b id="tuneTitle"></b>${tiny('sound','listen','开关声音')}</div>
        <div class="musicChoices">${['field','battle','boss','home'].map((key,i)=>btn(['探索','战斗','首领','哨站'][i],'tune:'+key,'tourTab')).join('')}</div>
        ${btn('试炼场 · 挑战当地领主'+icon('arrow'),'tourFight','action primary')}
      </div>
    </div>`,()=>{
      endGallery();music();close()
    },true);
  let preview;
  try{
    const box=$('diorama'),note=document.createElement('div');
    note.className='no3D';note.hidden=true;note.textContent='正在恢复三维画面，仍可选择地区和试听音乐。';
    box.append(note);
    preview=hub.borrow($('exhibit'),lost=>{
      note.hidden=!lost;
      if(!lost)gallery?.exhibit.draw(tourSky(),0,options.reduced)
    });
    if(!preview)throw Error('未能取得哨站三维画布');
    gallery=createWorld(preview.canvas,true,preview);
    // 直接切换面板或由其他操作关闭时也要归还画布。
    if(typeof MutationObserver!=='undefined'){
      galleryObserver=new MutationObserver(()=>{if(!box.isConnected){endGallery();music()}});
      galleryObserver.observe($('panel'),{childList:true})
    }
  }
  catch(error){
    endGallery();preview?.dispose();
    console.warn('巡览无法创建三维场景',error);
    $('diorama').innerHTML='<div class="no3D">当前浏览器未能开启 WebGL 2。<br>你仍可以阅读八地笔记、试听音乐。</div>'
  }
  last=performance.now();tuneGallery();
}
function tourSky(){return FogClimate.sky(galleryHour,galleryZone,galleryWeather)}
function tuneGallery(){
  const k=galleryZone,sky=tourSky(),color='#'+FogClimate.tint[k].toString(16).padStart(6,'0');
  $('panel').style.setProperty('--weatherColor',color);
  $('building').textContent=FogLandmarks.names[k];
  $('story').textContent=accounts[k];
  $('region').textContent=G.cfg.biomes[k]+'　/　'+sky.name;
  if($('stationNumber'))$('stationNumber').textContent=pad(k+1)+'　/　08';
  $('tuneTitle').textContent=score.track(galleryMusic,k)+(profile.sound?'':' · 静音');
  const listen=$('panel').querySelector('[data-act="listen"]');
  listen.innerHTML=icon(profile.sound?'sound':'mute');
  listen.setAttribute('aria-pressed',String(!!profile.sound));
  for(const el of $('panel').querySelectorAll('.tourTab')){
    el.setAttribute('aria-pressed',String(['tour:'+k,'time:'+galleryHour,'tune:'+galleryMusic,galleryWeather?'weather':null].includes(el.dataset.act)))
  }
  score.scene(galleryMusic,k,sky);
  gallery?.exhibit.draw(sky,0,options.reduced)
}
function galleryAction(action,value){
  switch(action){
    case 'tour':galleryZone=+value;gallery?.exhibit.reset();break;
    case 'turn':if(+value)gallery?.exhibit.rotate(.48*value);else gallery?.exhibit.reset();break;
    case 'time':galleryHour=+value;break;
    case 'weather':galleryWeather=!galleryWeather;break;
    case 'tune':galleryMusic=value;break;
    case 'listen':profile.sound=!profile.sound;mixer();save();break;
    case 'tourFight':
      dismiss();
      trialZone=galleryZone;trialEnemy=wildBook.zones[trialZone].ids.L[0];trialGroup='local';
      level=1;trialSeed=seed();setup(true);return;
    default:return
  }
  tuneGallery()
}

function btn(text,act,cls='action',extra=''){return `<button class="${cls}" data-act="${act}" ${extra}>${text}</button>`}
function tiny(name,act,title){return btn(icon(name),act,'mBtn',`title="${title}" aria-label="${title}"`)}
function main(text,act){return btn(text,act,'action primary')}
function message(id,html,bad=false,ms=1950){
 const el=$(id);el.innerHTML=html;el.className='show'+(bad?' bad':'');clearTimeout(el.hideTimer);el.hideTimer=setTimeout(()=>el.className='',ms)
}
const toast=(txt)=>message('toast',txt);
const deckName=()=>r.pos===0?'起始营地':G.cfg.biomes[r.tiles[r.pos].biome];
// 署名：Codex（OpenAI）｜2026-12-24｜接入可移动内衬、路线印、试摆与 B 键，兼容原有冒险存档。
const P=createPack(G);
// 署名：Antigravity（Google DeepMind）｜2026-12-27｜接入 v0.17.0 非阻塞 Native 押运与黑市确认对白钩子（window.FogDialogue?.scene），合入账本转义修复与技能书架特性；法语局与未加载对白模块时完全保持原流程。
// 署名：Codex（OpenAI）｜2026-12-26｜商人书架显示法术及其装配位置，满栏时跳转招式录选择替换。
// 署名：Codex（OpenAI）｜2026-12-26｜转义账本格号、收支与余额，修正待学书卷的研习提示。
// 署名：Codex（OpenAI）｜2026-12-26｜货物委托的商人交付说明跟随本局语种。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 购书后可直接领悟，并从学习页返回原柜台的技能书架。
// 署名：Codex（OpenAI）｜2026-12-25｜接入 v0.12.0 柜台、随行手册换招提示与独立试逛。
// 署名：Codex（OpenAI）｜2026-12-25｜柜台、书架、交易账本、回访寻路与二次确认。嵌入冒险界面闭包。
const Traders=window.FogTraders, market=window.createMarket(G,P);
const counter=((adventure)=>{
 const sections={buy:'货架',sell:'出售与拆解',forge:'强化与附魔',recast:'遗物重铸',books:'技能书架',routes:'商路',log:'账本'};
 const captions={sell:'出售',salvage:'拆解',upgrade:'强化',enchant:'附魔',recast:'重铸',ship:'接单',deliver:'交货',stock:'购买',refresh:'换货'};
 const tints={supply:'#ffc178',rover:'#7fdfd2',black:'#e4a2ec',local:'#b6e292'};
 const marks=['leaf','tide','bolt','bell','signal','bag','diamond','gate'];
 let r,tab,remote,focus,shown,armed,notice,demo=false;
 let dlgSession=null,freightStage='',lastFreight=null,dlgChoices=[],dlgLines=[];
 const currentProfile=()=>typeof profile!=='undefined'?profile:null;
 // 试逛在本闭包内独立建局。外层冒险、队员进度和存档都不指向这个对象。
 const fair=[['supply',0,0],['rover',4,2],['black',7,4],...G.cfg.biomes.map((_,b)=>['local',b,5])];
 function booth(i){
   const [type,biome,tile]=fair[i];
   const merchant={id:'fair-'+i,type,biome,tile,x:0,z:0};
   r.tiles=Array.from({length:tile+1},()=>({biome,field:{mobs:[]},cleared:true}));
   r.tiles[tile].field.merchant=merchant;r.pos=tile;
   market.open(r);tab='buy';focus=armed=notice='';freightStage='';lastFreight=null;paint()
 }
 function sample(){
   demo=true;remote=false;r=G.start('caravan-preview',1);delete r.learning;r.hp=68;r.gold=300;r.rerolls=2;
   r.hero={x:0,z:0};A.ensure(r);const s=market.init(r);s.demo=true;s.scrap=5;
   for(const id of ['sprout','vine','JG09'])A.take(r,id,{});
   r.relics.push(r.relicPool[0],r.relicPool[3]);P.ensure(r);
   for(const id of r.relics)P.tryMove(r,id,null,true);
   booth(0)
 }
 function fairList(){
   return '<div class="mtStops mtFair">'+fair.map(([type,biome],i)=>{
     const p=Traders.profile({type,biome});
     return btn(icon(type==='local'?marks[biome]:'coin')+'<span><b>'+p.shop+'</b><small>'+
       (type==='local'?G.cfg.biomes[biome]:p.title)+' · '+p.focus+'</small></span>'+icon('arrow'),'tradeBooth:'+i,'mtStop')
   }).join('')+'</div>'
 }
 function leave(){
   if(armed){armed='';if(freightStage==='deposit')freightStage='errand';paint();return}
   if(demo){demo=false;r=null;collection.settings()}else close()
 }
 const coin=v=>'<span class="mtNum">'+icon('coin')+v+'</span>';
 const material=n=>'<span class="mtPart">'+icon('diamond')+n+'</span>';
 const count=v=>(v>0?'+':'')+v;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const art=o=>{
   if(o.gearId)return gearArt(o.gearId);
   if(o.relicId)return relicArt(o.relicId);
   if(o.bookId){
     // 署名：Codex（OpenAI）｜2026-12-26｜远海书封沿用各航区代表色。
     const b=FogManuals.books[o.bookId],color=['#6fb879','#42a6c0','#e07646','#9c76cc','#cf9744','#6491bf','#8573dc','#d35342'][b.biome]||window.FogSea?.zones[b.biome-8]?.color||'#68c7ce';
     const mark=b.spell&&typeof FogSpellFX!=='undefined'?FogSpellFX.icon(FogArts.byId[o.bookId]):icon(marks[b.biome]);
     const label=o.remove?'F'+(o.k+1):b.spell?'法术':(b.label||'F'+b.slot);
     return '<span class="mtBook" style="--cover:'+color+'">'+mark+'<small>'+label+'</small></span>'
   }
   return '<span class="mtSeal">'+icon(o.icon||'coin')+'</span>'
 };
 const amount=o=>o.pending?'<span class="gold">待领悟</span>':o.sold?'<span>已售罄</span>':
   (o.price?coin(o.price<0?'+'+(-o.price):o.price):o.scrapCost?'':o.byTicket?'1 张券':'免费')+
   (o.scrapCost?material(o.scrapCost<0?'+'+(-o.scrapCost):o.scrapCost):'')+
   (o.blood?'<span class="red">'+icon('heart')+o.blood+'</span>':'');
 const title=o=>o.tag||({enchant:'附魔',upgrade:'强化',sell:'出售装备',salvage:'拆解装备',recast:'同档重铸'})[o.kind]||'本局技能书';
 function mapList(){
   const parcel=r.trade.parcel;
   return (parcel?'<div class="mtParcel">'+icon('bag')+' 押运中 · '+parcel.name+'　送到第 '+(parcel.step+1)+' 格起的新摊位，可领 18 金。</div>':'')+
     '<div class="mtStops">'+r.tiles.map((t,i)=>{
       const m=t.field?.merchant;if(!m)return '';
       const p=Traders.profile(m),gone=Traders.gone(r,m),canDrop=parcel&&i>parcel.step&&!gone;
       const place=i?G.cfg.biomes[m.biome]:'起始营地';
       const hint=gone?'已离开':canDrop?'在此交货':i===r.pos?'走到柜台':'快行并寻路';
       return btn('<strong>'+pad(i)+'</strong><span><b>'+place+' · '+p.shop+'</b><small>'+p.title+'　'+p.focus+(m.type==='rover'&&!gone?' · 开第 '+(i+2)+' 格离开':'')+'</small></span><em>'+hint+'</em>'+icon('arrow'),'tradeTravel:'+i,'mtStop',gone?'disabled':'')
     }).join('')+'</div><p class="mtHint">点选摊位可快行并走到柜台。流浪商人停留两格，固定商人一直营业。回访保留之前的价格和库存。</p>'
 }
 function ledger(){
   const log=r.trade.log,tot=log.reduce((s,o)=>{s[o.change>0?0:1]+=Math.abs(o.change);return s},[0,0]);
   return '<div class="mtLedger"><div class="line"><b>交易收入 '+tot[0]+' 金　支出 '+tot[1]+' 金</b><small>仅记录商人处收支</small></div>'+
     (log.map(entry=>'<div class="mtEntry"><small>第 '+esc(entry.tile)+' 格</small><span><b>'+esc(entry.name)+'</b><small>'+esc(entry.shop)+(entry.info?' · '+esc(entry.info):'')+'</small></span><b class="'+(entry.change>0?'accent':'gold')+'">'+esc(count(entry.change))+' 金</b><small>余 '+esc(entry.balance)+'</small></div>').join('')||'<p class="mtEmpty">还没有交易记录。</p>')+'</div>'
 }
 function enter(atShop=false){
   demo=false;r=adventure();
   if(screen!=='explore'||!r||r.battle||r.mechanism||r.done||practice)return;
   const m=atShop&&market.open(r);
   if(atShop&&!m){toast('走到摊位旁再交易。');return}
   market.init(r);remote=!m;focus=armed=notice='';tab=m?'buy':'routes';
   freightStage='';lastFreight=null;
   dlgSession=window.FogDialogue?.beginSession?.(currentProfile())||null;
   save();paint()
 }
 function reopen(){
   if(demo||screen!=='explore'||r!==adventure()||!r||r.battle||r.mechanism||r.done||practice)return;
   const id=shown.find(o=>o.ref===focus)?.bookId;
   tab='books';armed=notice='';freightStage='';lastFreight=null;
   focus=market.offers(r,remote).find(o=>o.section==='books'&&o.bookId===id)?.ref||'';
   paint()
 }
 function offerButton(o){
   const i=shown.indexOf(o);
   return btn('<i class="mtArt">'+art(o)+'</i><span><small>'+title(o)+'</small><b>'+o.name+'</b><strong>'+amount(o)+'</strong></span>',
     'tradePick:'+i,'mtWare'+(o.sold?' out':''),'aria-pressed="'+(focus===o.ref)+'"')
 }
 function freightDialogue(o,m){
   if(demo||!m||r.band>=5||!window.FogDialogue?.scene)return '';
   const prof=Traders.profile(m);
   const merchantSnap={id:m.id,tile:m.tile,type:m.type,biome:m.biome,away:!!m.away,who:prof.who,shop:prof.shop,title:prof.title};
   const parcel=r.trade?.parcel||null;
   let snap=null;
   if(lastFreight){
     snap={
       ...lastFreight,
       stage:freightStage||lastFreight.stage,
       stock:shown.find(x=>x.kind==='stock'&&x.bonus?.heal&&!x.sold&&!x.disabled&&!x.blood)||null,
       band:r.band,profile:currentProfile()
     };
   }else if(o.kind==='ship'){
     snap={
       step:r.tiles.length-1,from:merchantSnap,ship:o,
       gold:r.gold,hp:r.hp,maxHp:r.maxHp,
       stage:armed===o.ref?'deposit':(freightStage||'errand'),
       band:r.band,profile:currentProfile()
     };
   }else if(o.kind==='deliver'&&parcel){
     snap={
       step:parcel.step,parcel:{...parcel},to:merchantSnap,deliver:o,
       gold:r.gold,hp:r.hp,maxHp:r.maxHp,
       stage:freightStage||'arrive',
       band:r.band,profile:currentProfile()
     };
   }else if(o.blood>0){
     snap={to:merchantSnap,bloodCost:o.blood,stage:'blood',band:r.band,profile:currentProfile()};
   }
   if(!snap)return '';
   const dlg=window.FogDialogue.scene('freight',snap);
   if(!dlg)return '';
   const p=currentProfile();
   if(dlg.exprIds?.length&&window.FogDialogue.mark?.(p,dlg.exprIds,'heard',dlgSession,r.band))save();
   const lineIdx=dlg.en?dlgLines.push(dlg.en)-1:-1;
   const speakBtn=lineIdx>=0?btn(icon('sound'),'tradeSay:'+lineIdx,'fogDlgSpeak','title="朗读英语" aria-label="朗读英语"'):'';
   const rows=(dlg.choices||[]).map(c=>{
     const idx=dlgChoices.push({choice:c,offer:o})-1;
     return btn('<b lang="en">'+esc(c.en)+'</b>'+(dlg.showZh&&c.zh?'<small>'+esc(c.zh)+'</small>':''),'tradeDlg:'+idx,'fogDlgChoice')
   }).join('');
   return '<div class="fogDlg mtDlg" data-dlg="freight"><div class="fogDlgHead"><span class="fogDlgWho">'+esc(dlg.speaker)+(dlg.role?'<small>'+esc(dlg.role)+'</small>':'')+'</span>'+speakBtn+'</div>'+
     (dlg.en?'<p class="fogDlgEn" lang="en">'+esc(dlg.en)+'</p>':'')+
     (dlg.showZh&&dlg.zh?'<p class="fogDlgZh">'+esc(dlg.zh)+'</p>':'')+
     (dlg.detail?'<p class="fogDlgNote">'+esc(dlg.detail)+'</p>':'')+
     (rows?'<div class="fogDlgRows">'+rows+'</div>':'')+'</div>';
 }
 function describe(o,m){
   const i=shown.indexOf(o),book=o.bookId&&FogManuals.books[o.bookId],relic=o.relicId&&window.RELICS[o.relicId];
   const detail=o.gearId&&FogForge.detail(r,o.gearId);
   const isArmed=armed===o.ref;
   let extra='',comparison='',action=captions[o.kind]||(o.remove?'卸下技能书':'装备技能书');
   const pending=book&&r.learning?.books.includes(o.bookId);
   if(pending){
     comparison='已收入待学书卷。现在可以开始领悟，也可稍后按 L 研习。'
   }else if(book&&r.learning&&o.section==='buy'){
     comparison=o.disabled&&FogManuals.owned(r,o.bookId)?'按 K 查看本局招式与书卷。':
       '购书后累计答对 3 题即可领悟。'+(book.spell?'可装入 F3、F4 或 F5，优先填入空栏。':'可装入 '+(book.label||'F'+book.slot)+'。当前招式会保留。')
   }else if(book&&o.section==='buy'){
     const k=book.slot-1;
     const slot=['light','shield','attack','heal','jam'][k],value=r.station?.kit?.[slot];
     const source=value&&Object.entries(window.FogServices?.manuals||{}).find(([,a])=>a[0]===slot&&a[1]===value)?.[0];
     const old=FogManuals.current(r,k)?.name||(source&&window.FogStation?.dict?.[source]?.name)||FogArts.base[k];
     comparison='购买即装入 F'+book.slot+'，替换「'+old+'」。'+(demo?'已购书可随时在书架换回。':source?'原手册可在「随行」重新装入。':'已学招式可按 K 免费更换。')
   }
   if(relic){
     const used=Object.keys(r.pack.items).reduce((n,id)=>n+window.RELICS[id].size,0);
     const cells=relic.shape.split('/');
     extra='<div class="mtShape"><span class="poly" style="--cols:'+cells[0].length+';--tint:'+relic.color+'">'+cells.join('').split('').map(c=>'<i class="'+(c==='#'?'filled':'')+'"></i>').join('')+'</span><small>需要 '+relic.size+' 格 · 空余 '+(25-used)+' / 25</small></div>';
     comparison=(relic.conflict||'')+' 点亮后 '+relic.values[1]+'，强印 '+relic.values[2]+'。'
   }
   if(o.gearId&&o.kind==='stock'){
     const gear=A.items[o.gearId];
     const worn=Object.values(r.gear.slots).filter(id=>id&&A.items[id].slot===gear.slot);
     comparison='同部位已穿戴　'+(worn.map(id=>A.items[id].name).join('、')||'无')
   }
   if(detail)comparison+=' 当前改造　'+detail;
   if(o.bonus?.heal&&!o.sold){
     const cap=r.maxHp+(o.bonus.max||0),after=Math.min(cap,r.hp+o.bonus.heal);
     comparison='生命 '+fmt(r.hp)+' / '+r.maxHp+' → '+fmt(after)+' / '+cap+'，实际回复 '+fmt(after-r.hp)+'。'
   }
   const price=(o.base>o.price?'<s>'+o.base+'</s>':'')+amount(o);
   const resources=o.section==='books'?(demo?'本局可以反复切换。':'换书会卸下同栏招式或随行手册。'):
     [o.price?'金币 '+r.gold+' → '+(r.gold-o.price):'',o.blood?'生命 '+fmt(r.hp)+' → '+fmt(r.hp-o.blood):'',
      o.scrapCost?'工料 '+r.trade.scrap+' → '+(r.trade.scrap-o.scrapCost):'',o.byTicket?'换货券 '+r.rerolls+' → '+(r.rerolls-1):''].filter(Boolean).join('　');
   const footer=o.choose?btn(icon('book')+' 选择替换 · K','tradePay:'+i,'action primary mtStudy'):
     pending?btn(icon('book')+' 开始领悟','learnRead:'+o.bookId,'action primary mtStudy'):
     isArmed?'<div class="mtConfirm">'+btn('取消','tradeBack','action')+btn('确认'+action,'tradePay:'+i,'action primary')+'</div>':
     btn('<span>'+(o.disabled||action)+'</span><strong>'+price+'</strong>','tradePay:'+i,'action primary mtPay',o.disabled?'disabled':'');
   const dlgCard=freightDialogue(o,m);
   return '<article class="mtReceipt"><div class="mtHead"><i class="mtArt">'+art(o)+'</i><div><small>'+title(o)+'</small><h3>'+o.name+'</h3></div></div>'+
     '<div class="mtDesc"><p>'+o.desc+'</p>'+extra+(comparison?'<p class="mtCompare">'+comparison+'</p>':'')+
     (o.blood?'<p class="mtWarn">黑市契约会扣除 12 点当前生命，护盾无法抵消。</p>':'')+
     (o.kind==='ship'?'<p class="mtCompare">'+(r.band>=5?'Livrez au prochain nouvel étal.':'Deliver to the next new stall.')+'　送至下一处新摊位。</p>':'')+
     dlgCard+'</div>'+
     '<div class="mtTotal"><small>'+(isArmed?'确认后立即生效　':'')+(o.disabled?'':resources)+'</small>'+footer+'</div></article>'
 }
 function goods(m){
   const items=shown.filter(o=>o.section===tab);
   if(!items.length){
     const msg={books:r.learning?'本局购入的技能书会放在这里。答题领悟后可免费装卸，也可按 K 查看其他书卷。':demo?'在商人处购买技能书后，可以在这里免费装上或卸下。':'书架仅展示本局购入的技能书。未到访群系的招式可提前购买，按 K 也能搭配所有已学招式。',sell:'还没有可出售或拆解的普通装备。先从宝箱或怪物处拿一件装备。',forge:'还没有可强化的装备。普通装备和首领装备可在此强化，工匠图纸物品除外。',recast:'先从宝箱或摊位获得遗物。重铸只接受本局名册里的备用遗物，不会动用已寄存或预订的遗物。'};
     return '<div class="mtEmpty">'+icon(({books:'book',forge:'sword',recast:'diamond'})[tab]||'bag')+'<p>'+(msg[tab]||'暂无可选商品。')+'</p></div>'
   }
   const rerolls=shown.filter(o=>o.section==='refresh');
   const selected=items.find(o=>o.ref===focus)||rerolls.find(o=>o.ref===focus)||items[0];
   focus=selected.ref;
   let below='';
   if(tab==='buy'){
     below='<div class="mtRefresh"><small>换货 '+r.trade.shops[m.id].roll+' / 2</small>'+
       (rerolls.map(o=>btn(icon('retry')+(o.byTicket?'用 1 张券':o.price+' 金换货'),'tradePick:'+shown.indexOf(o),'mtSmall',o.disabled?'disabled':'')).join('')||'<small>无法继续刷新</small>')+'</div>'
   }else if(tab!=='books'&&!demo){
     below='<div class="mtRefresh"><small>'+({forge:'效果随装备生效，同名附魔不叠加。',recast:'仅重铸备用栏里的遗物。',sell:'先卸下装备，再决定出售或拆解。'})[tab]+'</small>'+
       btn(tab==='recast'?'打开背包':'管理装备',tab==='recast'?'bag':'gear','mtSmall')+'</div>'
   }
   return '<div class="mtBody"><section class="mtShelf"><div class="mtItems">'+items.map(offerButton).join('')+'</div>'+below+'</section>'+describe(selected,m)+'</div>'
 }
 function paint(){
   const m=remote?null:Traders.nearby(r);
   if(!m&&!remote){close();return}
   const p=m&&Traders.profile(m),parcel=r.trade.parcel;
   const el=$('panel'),scroll=el.querySelector('.mtItems')?.scrollTop||0;
   dlgChoices=[];dlgLines=[];
   shown=market.offers(r,remote);
   const nav=Object.entries(sections).filter(([id])=>!remote||['books','routes','log'].includes(id)).map(([id,name])=>
       btn((demo&&id==='routes'?'换摊':r.learning&&id==='books'?'已购技能书':name)+(id==='books'&&r.trade.books?.length?' '+r.trade.books.length:''),'tradeTab:'+id,'mtTab','aria-pressed="'+(tab===id)+'"')).join('');
   const balances='<div class="mtWallet">'+coin(r.gold)+material(r.trade.scrap+' 工料')+'<span>'+icon('retry')+r.rerolls+' 券</span><span>'+icon('heart')+fmt(r.hp)+' / '+r.maxHp+'</span></div>';
   const head=(demo?'试逛 · 不保存　':'')+(m?(p.title+'　/　'+p.who+'　·　'+p.focus):'行囊　/　本局交易');
   const speech=m?(m.type==='rover'?'开出第 '+(m.tile+2)+' 格后离开。'+p.line:p.line):parcel?'押送「'+parcel.name+'」中，去新摊位交货。':'查看商人位置、切换已学技能或核对本局收支。';
   const content=tab==='log'?ledger():tab==='routes'?(demo?fairList():mapList()):goods(m);
   const intro=demo?'点「换摊」可试逛 11 家店。退出会重置全部试用品。':speech;
   dialog('market',head,m?p.shop:'雾路商队','<div class="mtBar">'+balances+'<span class="mtSpeech" role="status">'+esc(notice||intro)+'</span></div>'+
     '<nav class="mtNav">'+nav+'</nav>'+content,leave,true);
   el.style.setProperty('--market',m?tints[m.type]:'#ffcb77');
   if(el.querySelector('.mtItems'))el.querySelector('.mtItems').scrollTop=scroll
 }
 function act(action,v){
   if(!action.startsWith('trade'))return false;
   if(action==='tradeDemo'&&screen==='home'&&modalKey==='settings'){sample();return true}
   if(!demo)r=adventure();
   if((!demo&&screen!=='explore')||!r||r.done||r.battle||r.training||r.mechanism)return true;
   if(!demo&&action==='tradeGuide'&&(!modalKey||modalKey==='map')){F.stop(r);enter(!!Traders.nearby(r));return true}
   if(modalKey!=='market')return true;
   if(demo&&action==='tradeBooth'&&fair[+v]){booth(+v);return true}
   if(!demo&&action==='tradeTravel'){
     const i=+v,m=r.tiles[i]?.field?.merchant;
     if(!m||Traders.gone(r,m))return true;
     if(i!==r.pos){if(!F.travel(r,i))return true;explore();if(modalKey)return true}
     close();go('merchant');return true
   }
   if(action==='tradeSay'){
     if(dlgLines[+v])window.FogDialogue?.speak?.(dlgLines[+v]);
     return true
   }
   if(action==='tradeDlg'){
     const entry=dlgChoices[+v];
     if(!entry)return true;
     const {choice,offer}=entry;
     if(choice.exprIds?.length&&window.FogDialogue?.mark?.(currentProfile(),choice.exprIds,'spoken',dlgSession,r.band))save();
     freightStage=choice.next||'';
     if(choice.gameAct==='arm'&&offer?.kind==='ship'&&!offer.disabled)armed=offer.ref;
     else if(choice.next==='skip'){armed='';lastFreight=null}
     else if(choice.next==='browse')lastFreight=null;
     paint();return true
   }
   const o=shown[+v];
   notice='';
   if(action==='tradeTab'&&Object.hasOwn(sections,v)){tab=v;focus=armed='';freightStage='';lastFreight=null}
   else if(action==='tradePick'&&o){focus=o.ref;armed='';freightStage='';lastFreight=null}
   else if(action==='tradeBack'){armed='';if(freightStage==='deposit')freightStage='errand'}
   else if(action==='tradePay'&&o&&o.ref===focus&&!o.disabled){
     if(o.choose){showArts('field',o.bookId);return true}
     if((o.blood||o.kind==='ship'||['sell','salvage','recast','enchant'].includes(o.kind))&&armed!==o.ref){
       armed=o.ref;if(o.kind==='ship')freightStage='deposit'
     }else{
       const m=remote?null:Traders.nearby(r),prof=m&&Traders.profile(m);
       const prevParcel=r.trade?.parcel?{...r.trade.parcel}:null;
       const record=market.transact(r,o.ref,remote);
       if(record){
         sound('open');if(!demo){hud();save()}
         notice=record.name+'　'+(record.change?count(record.change)+' 金　':'')+record.info;
         if(!demo&&!storageOK)notice+=' · 未能写入本机存档';
         if(!demo&&m&&o.kind==='ship'){
           lastFreight={stage:'packed',step:r.tiles.length-1,from:{id:m.id,tile:m.tile,type:m.type,biome:m.biome,who:prof.who,shop:prof.shop,title:prof.title},ship:o};
           freightStage='packed';
         }else if(!demo&&m&&o.kind==='deliver'&&prevParcel){
           lastFreight={stage:'paid',step:prevParcel.step,parcel:prevParcel,to:{id:m.id,tile:m.tile,type:m.type,biome:m.biome,who:prof.who,shop:prof.shop,title:prof.title},deliver:o};
           freightStage='paid';
         }else{freightStage='';lastFreight=null}
       }else notice='报价已变动，请重新选择。';
       focus=market.offers(r,remote).find(next=>next.id===o.id)?.ref||'';armed=''
     }
   }else return true;
   paint();return true
 }
 return {enter,act,reopen}
})(()=>r);

let editor=null;
const collection=createCollection({run:()=>r,profile,G,P,icon,btn,main,dialog,close,pause,help,tools,save,sound,toast,hud,explore,result,view:()=>modalKey});
// 署名：Codex（OpenAI）｜2026-12-27｜手册与自由栏互换时只清目标栏，保留主线自动发音。
// 署名：Antigravity（Google DeepMind）｜2026-12-27｜新增局内自动发音与快捷播音按钮辅助函数，与书屋自动发音偏好联动。
// 署名：Codex（OpenAI）｜2026-12-26｜法语冒险使用法语货签和快件投递线索。
// 署名：Codex（OpenAI）｜2026-12-25｜灯树与仪式、书屋、出发面板及远征中的服务窗口。嵌入 app.js，与主程序共用存档和弹窗。
const V=FogServices,ST=FogStation,has=(id)=>ST.has(r,id),used=id=>ST.used(r,id);
const sharedUI={profile,G,btn,icon,main,close,dialog,toast,save,view:()=>modalKey,run:()=>r};
const study=createStudy({...sharedUI,book});
function speakWord(w){
 if(!w)return;
 const mode=study.autoFor(w);
 if(mode&&mode!=='off')FogVoice.speak(w,mode)
}
function quickVoice(w){
 return w?FogVoice.quickButton(w,study.voiceFor(w)):''
}
const station=createStation({...sharedUI,tools,hud,crystalBalance,services,train:practiceRecord});
let encMode='',crewTrial=null,orderList=[],contractSerial=0;
function learnAnswer(ans){
 if(tutorial.active||!ans?.id)return;
 study.record(ans.id,ans.ok,ans.mode);
 if(!practice&&r.station)ST.answer(profile,r,ans)
}
function practiceRecord(ids,recordSeed,n,band,snapshot){
 if(screen!=='home'||!ids?.length)return;
 level=Math.min(+n||1,FogAscent.max(profile));trialBand=gradeOf(band||trialBand);
 trialSeed=recordSeed||seed();trialEnemy=ids[0];crewTrial={ids,snapshot};start(true)
}
function replay(record){
 const t=r.tiles[0],{ids,snapshot}=record;
 if(snapshot){
  const b=JSON.parse(JSON.stringify(snapshot));b.step=0;r.battle=b;
  r.hp=b.initialHp||100;r.maxHp=b.initialMaxHp||100;
  b.gear={};b.gearFx={};delete b.station;delete b.forge;delete b.arts;FogArts.begin(r,b);b.stats=G.buffs(r);b.relicFx={};b.gift=null;
  combat();return
 }
 t.field={mobs:ids.map((kind,i)=>({kind,id:'record-'+i,main:i===0,dead:false}))};
 startBattle(t.field.mobs.map(m=>m.id))
}
function ascentInfo(trial){
 const d=FogAscent.details(level),won=profile.ascent.cleared>=level;
 return '<div class="climb"><div><b>'+d.title+'　·　'+(won?'已通关':'第 '+level+' 档')+'</b>　'+d.risk+
  '<small>'+(trial?'试炼不发放奖励。':d.reward+'　·　'+(won?'已解锁 ':'首胜解锁 ')+d.unlock)+'</small></div>'+
  btn('进阶表','climb','indexChip')+'</div>'
}
function ascentTable(){
 const trial=modalKey==='trial',top=FogAscent.max(profile);
 dialog('climb','EXPEDITION　/　01 — 10','难度进阶',
 '<p>在正式冒险中击败第 12 格的双生风隼，开放下一档。新规则逐档叠加。首胜装备与遗物从下次出发起有机会出现，试炼不计首胜。</p><div class="climbList">'+levels.map((_,i)=>{
   const n=i+1,d=FogAscent.details(n);
   return '<section class="'+(n===level?'current':n>top?'future':'')+'"><b>'+pad(n)+'　'+d.title+'</b><div>'+d.risk+'<small>'+d.reward+'　·　'+d.unlock+'</small></div><em>'+(n<=profile.ascent.cleared?'已通关':n===top?'可挑战':'待解锁')+'</em></section>'
 }).join('')+'</div><div class="actions">'+main('返回出发准备','close')+'</div>',()=>setup(trial),true)
}
function serviceButton(name,fn,enabled=true,important=false){
 const i=orderList.push(fn)-1;
 return btn(name,'contract:'+contractSerial+':'+i,'action'+(important?' primary':''),enabled?'':'disabled')
}
function voyageAct(a,v,z){
 switch(a){
  case 'stationTree':{
   const startScreen=modalKey==='new',back=startScreen?()=>setup(false):modalKey==='camp'?camp:close;
   station.open(back,startScreen?1:0);break
  }
  case 'climb':ascentTable();break;
  case 'services':services();break;
  case 'contract':{
   if(modalKey!=='services'||+v!==contractSerial||!orderList[z]||r.battle||r.done)return true;
   const fn=orderList[z];orderList=[];const message=fn();
   P.ensure(r);save();hud();positionMarks();
   if(modalKey==='services')services();
   if(typeof message==='string')toast(message);break
  }
  case 'fogPlan':if(modalKey==='fog'&&chosen&&r.station){
   const s=r.station;
   if(v==='reverse'&&has('E06'))s.returnZone=+z;
   if(v==='flip'&&has('E07'))s.flip=+z;
   if(v==='watch'&&has('E08'))s.watchRoute=+z;
   openFog(chosen.i,true)
  }break;
  case 'partyMode':if(modalKey==='encounter')encounter(partyIds[0],r.ambushed,v);break;
  case 'dummy':if(modalKey==='encounter')dummy();break;
  case 'carryFire':if(modalKey==='firePack'){
    const site=r.tiles[r.pos].field.site;
    if(site?.kind==='camp'&&!site.used&&has('B05')&&!r.station.used.B05){
     site.used=true;r.station.bandage=true;used('B05');close();hud();save();toast('应急绷带已装入「随行」')
    }
   }break;
  case 'restNow':if(modalKey==='firePack'){close();arrive('site',false,true)}break;
  default:return false
 }
 return true
}
function fogTools(){
 const s=r.station,n=r.tiles.length;if(!s||n%6===0)return '';
 let html='';
 if(has('E03'))html+='<small>调查目标　'+G.cfg.biomes[s.target]+'</small>';
 if(has('E06')&&n===7)html+='<div>逆向踏查 '+[...new Set(r.tiles.slice(1,7).map(t=>t.biome))].map(k=>chip(G.cfg.biomes[k],'fogPlan:reverse:'+k,s.returnZone===k)).join('')+'</div>';
 if(has('E07')&&n===1)html+='<div>风向旗 '+['原任务','交换一、二','交换一、三'].map((x,i)=>chip(x,'fogPlan:flip:'+i,(s.flip||0)===i)).join('')+'</div>';
 if(has('E08')&&n===4)html+='<div>轮值日 · 探索后加战 '+G.choices(r).slice(1).map(o=>chip(G.cfg.biomes[o.biome],'fogPlan:watch:'+o.biome,s.watchRoute===o.biome)).join('')+'</div>';
 if(has('E09')&&n<=5&&chosen&&!s.probed){
   const result=probe(chosen);
   if(result){html+='<b class="accent">雾核探针 · '+result+'</b>';s.probeN=n}
   else html+='<small>雾核探针 · 该方向未发现污染</small>'
 }
 return html?'<div class="fogTools">'+html+'</div>':''
}
function probe(cell){
 const shadow=structuredClone(r);shadow.hero.x=cell.x*72-cell.dx*37;shadow.hero.z=cell.y*72-cell.dz*37;
 if(!G.expand(shadow,cell.x,cell.y,G.choices(shadow)[0].biome))return '';
 const p=shadow.tiles.at(-1).polluted;return p?G.mutations[p.kind].name:''
}
function mapNotes(){
 const s=r.station;if(!s)return '';
 const html=[];
 if(has('E01')&&hasCore())html.push('沙盘　'+fogEdges().map(c=>c.name+' '+(c.kind!=null?names[c.kind]:'未成印')).join('　'));
 if(s.sandbox?.length)html.push('旧路线　'+s.sandbox.slice(1).map(t=>G.cfg.biomes[t.biome]).join(' › '));
 for(const i of new Set([...s.pins,s.marked])){
   const site=r.tiles[i]?.field?.site;
   if(site&&!site.used)html.push('◆ 第 '+i+' 格　'+siteInfo[site.kind][1])
 }
 return html.map(h=>'<p class="accent">'+h+'</p>').join('')
}
function encounterExtras(id,info){
 if(!r.station||r.pos%6===0)return '';
 const more=[],base=F.party(r,id);
 if(has('A07')&&!r.station.metGuard&&info.main)more.push(btn('木桩试招','dummy','indexChip'));
 if(encMode)more.push(btn('按原编组','partyMode:normal','indexChip'));
 for(const mode of ['alone','plus']){
  if(mode!==encMode&&V.getParty(r,base,G,mode).length!==base.length)more.push(btn(mode==='alone'?'独行标记':'合围哨','partyMode:'+mode,'indexChip'))
 }
 return more.length?'<div class="indexFilters">'+more.join('')+'</div>':''
}
function dummy(){
 const id=partyIds[0],ambush=r.ambushed,mode=encMode,copy=structuredClone(r);
 if(!G.begin(copy,partyIds))return;
 used('A07');save();const b=copy.battle;
 b.charge=5;let left=3,report='可试三次出招，每次试招前补满充能。';
 function display(){
  const kit=G.loadout(copy);
  dialog('dummy','SPARRING','试刀木桩','<p>木桩不会反击，正式战斗的生命、充能和题目均不受影响。</p><div class="note">'+b.foes.map(f=>G.enemies[f.kind]+'　'+f.hp+' / '+f.max+'　甲 '+(f.armor||0)).join('<br>')+'</div><p>'+report+'</p><div class="actions">'+kit.names.map((name,i)=>'<button type="button" class="action" data-dummy="'+i+'" '+(!left||b.over?'disabled':'')+'>'+name+'</button>').join('')+'</div><div class="actions">'+main('返回迎战','close')+'</div>',()=>encounter(id,ambush,mode));
  $('panel').querySelectorAll('[data-dummy]').forEach(el=>el.onclick=()=>{
    b.charge=5;const k=+el.dataset.dummy,m=G.skill(copy,k);
    if(m){left--;report=kit.names[k]+' · '+fmt(m.amount)+'　剩余 '+left+' 次'}else report='当前状态不能施放此技能。';
    display()
  })
 }
 display()
}
function services(){
 if(!r?.station||r.battle||r.done||practice||screen!=='explore')return;
 const s=r.station,t=r.tiles[r.pos],pos=r.pos,n=r.tiles.length-1;
 V.sync(r);orderList=[];contractSerial++;
 const panels=[],offer=serviceButton;
 function group(title,body){if(body)panels.push('<section class="taskGroup"><h3>'+title+'</h3>'+body+'</section>')}
 const done=i=>!!r.tiles[i]?.cleared,before=i=>pos===i&&!done(i);
 const canHeal=r.hp<r.maxHp,heal=amt=>{r.hp=Math.min(r.maxHp,r.hp+amt)};
 const text=x=>'<p>'+x+'</p>',row=x=>x?'<div class="voyageRow">'+x+'</div>':'';
 const note=(id)=>ST.dict[id]?.effect||'';
 const pick=(id)=>ST.dict[id]?.name||id;
 const credit=(id,fn)=>()=>{used(id);return fn()};

 let cards='';
 for(const [id,desc] of Object.entries(V.manuals)){
  const [slot,kind]=desc;if(!has(id)&&!s.learned[id])continue;
  if(s.learned[id]){
   const active=s.kit[slot]===kind;
   cards+=offer(pick(id)+(active?' · 已装入':' · 装入'),()=>{if(active)delete s.kit[slot];else{FogArts.clearSlot(r,slot);s.kit[slot]=kind}},true,active)
  }
 }
 if(cards)group('已学手册 · 再点一次卸下',row(cards));
 const early=has('A05')&&done(1)&&n<3;
 const at3=pos===3&&done(3),at6=before(6),at9=pos===9&&done(9);
 const renew=pos===6&&done(6)&&has('A08')&&!s.used.A08&&s.lesson3;
 const change=at6&&has('B11')&&!s.used.B11&&Object.keys(s.learned).find(id=>V.manuals[id][0]==='shield');
 const ticket=(early||at3&&!s.deferred||at6&&s.deferred)&&!s.lesson3?'lesson3':at9&&!s.lesson9?'lesson9':null;
 if(ticket||renew||change){
  let books='';
  for(const [id,[slot,kind]] of Object.entries(V.manuals)){
   if(!has(id)||s.learned[id]||!ticket&&!renew&&slot!=='shield')continue;
   books+=offer('<span><b>'+pick(id)+'</b><small>'+note(id)+'</small></span>',()=>{
    const old=renew?s.lesson3:!ticket&&change;
    if(old){
     const [a,k]=V.manuals[old];if(s.kit[a]===k)delete s.kit[a];delete s.learned[old];
     used(renew?'A08':'B11');s.lesson3=id
    }else s[ticket]=id;
    FogArts.clearSlot(r,slot);s.kit[slot]=kind;s.learned[id]=true;used(id);if(early)used('A05');
    return '已学习并装入 '+pick(id)
   })
  }
  if(at3&&ticket&&has('A06'))books+=offer('延至第 6 格门前',credit('A06',()=>{s.deferred=true}));
  if(books)group(renew?'换招契约 · 替换第 3 格所学':!ticket?'换盾支架':'整备台 · 任选一本',text('选中手册即学会并装入对应栏位。原有招式会卸下，专属改造暂停。已学招式可按 K 换回。')+row(books))
 }
 let aid='';
 for(const [key,label,hp] of [['bandage','应急绷带',9],['oil','灯油',12],['med','行军药箱',22]]){
  if(s[key])aid+=offer(label+' · 回 '+hp,()=>{heal(hp);delete s[key]},canHeal)
 }
 if(at6&&has('B06')&&!s.used.B06)aid+=offer('1 券换灯油',credit('B06',()=>{r.rerolls--;s.oil=true}),r.rerolls>0);
 if(has('B12')){
  if(pos===2&&done(2)&&!s.patient)aid+=offer('护送到第 5 格 · 途中不能买治疗',credit('B12',()=>{s.patient='active'}));
  if(s.patient==='active')aid+=offer('停止护送',()=>{s.patient='cancel'});
  if(s.patient==='arrived')aid+=offer('护送 · 回复 18',()=>{heal(18);s.patient='paid'},canHeal)+offer('护送 · 领 1 券',()=>{r.rerolls++;s.patient='paid'})
 }
 group('守灯所',row(aid));
 const act=Math.max(1,Math.ceil(pos/6)),site=t.field?.site,first=s.parcels[1],parcel=s.parcels[act];
 let post='';
 if(has('C09')&&!n&&!s.sealed&&!s.used.C09)post+=offer('封存 10 金 · 连做两个探索任务',credit('C09',()=>{r.gold-=10;s.sealed=true}),r.gold>=10);
 if(s.sealed)post+=offer((s.journey>=2?'送达 · 领 16 金':'取回本金 10 金')+'（'+(s.journey||0)+'/2）',()=>{r.gold+=s.journey>=2?16:10;s.sealed=false});
 if(has('C07')&&done(3)&&pos===3&&!s.escort&&Math.abs(r.tiles[3].x-r.tiles[0].x)+Math.abs(r.tiles[3].y-r.tiles[0].y)===3&&r.tiles.slice(1,4).every((c,i)=>c.from===i)&&(t.x===r.tiles[0].x||t.y===r.tiles[0].y))post+=offer('接车 · 至第 5 格前不可快行',credit('C07',()=>{s.escort='active'}));
 if(s.escort==='arrived')post+=offer('车队抵达 · 领 12 金',()=>{s.escort='paid';r.gold+=12});
 if(s.loop?.includes(pos)&&!s.visits[pos])post+=offer('回环路牌 · 取 6 金',credit('C08',()=>{r.gold+=6;s.visits[pos]=true}));
 if(has('C12')&&pos>=1&&!s.used.C12){
  if(!s.letter&&n<=5)for(const [key,en,fr] of [['camp','campfire','au feu de camp'],['cart','supply cart','au chariot de ravitaillement'],['tower','crystal tower','à la tour de cristal']])
   post+=offer(r.band>=5?'Livrez '+fr:'Deliver to the '+en,()=>{s.letter=key});
  else if(s.letter&&(site?.kind===s.letter||pos===5))post+=offer('交付快件 · 领 1 券',credit('C12',()=>{r.rerolls++;s.letter=null}))
 }
 if(first?.courier&&pos===0)post+=offer('交信 · 领 18 金',()=>{first.courier=false;first.paid=true;r.gold+=18});
 if(parcel?.index===pos&&!parcel.paid){
  if(parcel.courier)post+=offer('取回邮差委托',()=>{parcel.courier=false});
  else if(parcel.stored)post+=offer('收回寄存补给',()=>{parcel.stored=false});
  else{
   const take=(gold,coupon)=>{r.gold+=gold;r.rerolls+=coupon;parcel.paid=true};
   post+=offer('岔路货栈 · 领 12 金',()=>take(12,0))+offer('岔路货栈 · 领 1 券',()=>take(0,1));
   if(act===1&&has('C05'))post+=offer('送信回起点换 18 金',credit('C05',()=>{first.courier=true}));
   if(act===1&&has('C06'))post+=offer('寄存至第二幕货栈',credit('C06',()=>{first.stored=true}));
   if(has('C11'))post+=offer('7 金和半张券',credit('C11',()=>{s.half=(s.half||0)+1;take(7,s.half===2?1:0)}))
  }
 }
 if(parcel?.index===pos&&act===2&&first?.stored)post+=offer('跨幕寄存 · 12 金与 1 券',()=>{r.gold+=12;r.rerolls++;first.paid=true;first.stored=false});
 if(parcel?.index===pos&&parcel.paid&&has('C03')&&!parcel.tag){
  const question=act===1?['Fragile','易碎品','冷藏品']:[r.band>=5?'Tenir au sec':'Keep dry','冷藏品','保持干燥'];
  post+=question.slice(1).map((v,i)=>offer(question[0]+' · '+v,()=>{parcel.tag=true;if(i===act-1){r.gold+=6;return '货签正确 · 金币 +6'}return question[0]+' · '+question[act]})).join('')
 }
 group('驿站',row(post)+(s.letter?text('送达地点 · '+siteInfo[s.letter][1]+'，第 5 格也可转交临时驿卒。'):'')+(s.escort==='active'?text('正在护送车队。快行将中断委托。'):''));
 let mapOps='';
 if(has('E02')&&site&&!site.used){
  const pinned=s.pins.includes(pos);
  mapOps+=offer(pinned?'移除补给图针':'记录补给图针 · '+s.pins.length+'/2',()=>{s.pins=pinned?s.pins.filter(i=>i!==pos):s.pins.concat(pos)},pinned||s.pins.length<2)
 }
 if(has('E10')&&!s.used.E10&&n===4&&hasCore()){
  r.tiles.forEach((c,i)=>{mapOps+=offer('调查第 '+i+' 格各侧',credit('E10',()=>{
   const savePos=r.pos;r.pos=i;
   try{s.scan='第 '+i+' 格　'+fogEdges().map(edge=>edge.name+'侧 '+(probe(edge)||'无污染')+' · '+(edge.kind==null?'不成印':names[edge.kind])).join('　')}finally{r.pos=savePos}
  }))})
 }
 if(has('E11')&&!s.used.E11&&[3,6].includes(n)&&r.pending!=null)mapOps+=offer('暂存 '+names[r.pending],credit('E11',()=>{s.gift=r.pending;r.pending=null}));
 if(s.gift!=null&&(at6||before(12)))mapOps+=offer('启用封存奖励 · 覆盖当前',()=>{r.pending=s.gift;s.gift=null});
 if(has('E12')&&!s.used.E12&&r.pending===2)mapOps+=offer('散印下一战充能换 1 券',credit('E12',()=>{r.pending=null;r.rerolls++}));
 if(s.watch&&done(s.watch)&&!s.watched&&!r.tiles[s.watch].field.mobs.some(m=>V.patrol(m)&&!m.dead&&!m.passive)&&!pos)mapOps+=offer('轮值日交信 · 10 金',()=>{r.gold+=10;s.watched=true});
 group('测绘室',row(mapOps)+(s.scan?text(s.scan):'')+mapNotes());
 if(has('G08')&&s.hunt&&!s.used.G08){
  const left=r.tiles[s.hunt].field.mobs.filter(m=>V.patrol(m)&&!m.dead).length;
  group('清场委托',text('第 '+s.hunt+' 格 · 剩余 '+left+' 只巡逻怪')+row(offer('清场完成 · 领 1 券',credit('G08',()=>{r.rerolls++}),left===0)))
 }
 group('探险书屋',station.studyTasks(r));
 const g=A.ensure(r),worn=Object.values(g.slots),stock=Object.values(A.items).filter(o=>['moss','crab','moth'].includes(o.family)),spare=stock.filter(o=>g.owned.includes(o.id)&&!worn.includes(o.id)&&!g.sold?.includes(o.id));
 const sell=id=>{(g.sold??=[]).push(id)};
 const remove=id=>{g.sold=(g.sold||[]).filter(k=>k!==id)};
 const shop=s.shop[act]??={};
 let stall='';
 if(has('H06')&&pos===1&&!done(1)&&!s.used.H06)stall+=offer('预支 1 券 · 下格主线扣 10 金',credit('H06',()=>{r.rerolls++;s.loan=true}));
 if(has('H01')&&pos%6===5){
  const purchase=(what,cost,effect,id)=>{
   const price=Math.max(0,cost-(s.voucher||0));
   if(!shop.deal)stall+=offer(what+' · '+price+' 金',()=>{
    r.gold-=price;shop.deal=true;delete s.voucher;effect();if(id)used(id)
   },r.gold>=price)
  };
  purchase('换货券',12,()=>r.rerolls++);
  if(has('H03')&&!shop.deal)stall+=offer('用 1 券换 9 金',()=>{r.rerolls--;r.gold+=9;shop.deal=true},r.rerolls>0);
  if(has('H04')){
   const sample=G.mix(stock.filter(o=>!g.owned.includes(o.id)),r.seed,'sample',act)[0];
   if(sample)purchase(sample.name,24,()=>g.owned.push(sample.id))
  }
  if(has('H09'))purchase('行军药箱',16,()=>{s.med=true},'H09');
  if(has('H10')&&g.slots.armor)purchase('保养 · '+A.items[g.slots.armor].name,12,()=>{s.repair=g.slots.armor},'H10');
  if(!shop.recycle&&has('H02'))for(const o of spare){
   stall+=offer('卖 '+o.name+' · +8 金',()=>{sell(o.id);FogForge.discard(r,o.id);r.gold+=8;shop.recycle=true});
   if(has('H05')&&act===1)stall+=offer('寄存 '+o.name,credit('H05',()=>{sell(o.id);s.deposit=o.id;shop.recycle=true}))
  }
  if(act===2&&s.deposit&&!shop.recycle){
   stall+=offer('取回 '+A.items[s.deposit].name,()=>{remove(s.deposit);delete s.deposit;shop.recycle=true})+
   offer('寄售 · 领 15 金',()=>{FogForge.discard(r,s.deposit);r.gold+=15;delete s.deposit;shop.recycle=true})
  }
  if(shop.deal)stall+=text('本幕交易已完成。')
 }
 group('流动商行 · 每幕一笔买卖',row(stall));
 let craft='';
 const give=id=>{if(id==='D04')r.relics.push(id);else g.owned.push(id);shop.forged=true;return '已制作 '+pick(id)+' · 到'+(id==='D04'?'背包':'装备栏')+'装入'};
 if(!shop.forged&&pos%6===4&&!s.booking)for(const id of Object.keys(V.prints)){
  if(!has(id)||g.owned.includes(id)||r.relics.includes(id))continue;
  craft+=offer('<span><b>'+pick(id)+' · 18 金</b><small>'+note(id)+'</small></span>',()=>{r.gold-=18;return give(id)},r.gold>=18);
  if(has('H11')&&pos===4)craft+=offer('预订 '+pick(id)+' · 6 金',credit('H11',()=>{r.gold-=6;s.booking=id}),r.gold>=6);
  if(has('H12')&&!s.used.H12)for(const o of spare)craft+=offer('拆 '+o.name+' 加 8 金 → '+pick(id),credit('H12',()=>{sell(o.id);FogForge.discard(r,o.id);r.gold-=8;return give(id)}),r.gold>=8)
 }
 if(s.booking&&act===1){
  if(at6)craft+=offer('付 12 金取 '+pick(s.booking),()=>{const k=s.booking;delete s.booking;r.gold-=12;return give(k)},r.gold>=12);
  craft+=offer('取消预订 · 退 6 金',()=>{delete s.booking;r.gold+=6})
 }
 group('巡游工匠 · 每幕一件',row(craft));
 const plan=s.picks.map(id=>'<div><b>'+pick(id)+'</b>　'+(s.used[id]?'已使用':ST.dict[id].where)+'<small>'+note(id)+'</small></div>').join('');
 const guide=['手册 · 第 3、9 格完成后','工匠 · 第 4、10 格','巡商 · 第 5、11 格'];
 dialog('services','EXPEDITION　/　'+deckName()+'　/　'+pad(pos),'随行服务',
  '<div class="voyageBar"><span>'+icon('coin')+r.gold+' 金　·　'+r.rerolls+' 券</span><span>'+fmt(r.hp)+' / '+r.maxHp+' 生命</span></div>'+
  (plan?'<div class="servicePlan">'+plan+'</div>':'')+panels.join('')+
  (!panels.length?'<div class="note">本区暂无可办事项。'+(Object.keys(s.ranks).length?'抵达对应地点后可在这里使用已解锁的服务。':'回到哨站后，用晶砂点亮灯树。')+'</div>':'')+
  '<p class="voyageHint">'+guide.join('　／　')+'</p><div class="actions">'+main('返回探索','close')+'</div>',close,true)

}

// 署名：Codex（OpenAI）｜2026-12-25｜设置中的分区图与失铃关栈推演，切页保留现场，退出时释放。
function portPreview(which){
 if(modalKey!=='settings'||!window.FogPreviewPages)return;
 const names={map:'世界分区',port:'失铃关栈'};
 dialog('portPreview','OUTPOST','独立推演',
  '<div class="portBar">'+
  '<span class="portNotice">'+icon('compass')+'独立推演<span>不写入存档，退出后重置</span></span>'+
  '<div class="portTabs" role="group" aria-label="切换推演">'+
  Object.entries(names).map(([key,name])=>'<button type="button" data-preview="'+key+'">'+name+'</button>').join('')+
  '</div><button class="portExit" type="button" data-act="close">返回设置'+icon('close')+'</button></div>'+
  '<div class="portPages"></div>',collection.settings,true);
 const panel=$('panel'),deck=panel.querySelector('.portPages');
 const tabs=panel.querySelectorAll('button[data-preview]');
 const frames=new Map();
 function select(key){
  if(!Object.hasOwn(names,key))return;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.preview===key));
  for(const [name,frame] of frames)frame.hidden=name!==key;
  if(!frames.has(key)){
   const frame=document.createElement('iframe');
   frame.title=names[key]+' · 独立推演';
   frame.setAttribute('sandbox','allow-scripts');
   frame.referrerPolicy='no-referrer';
   frame.addEventListener('load',()=>{
    if(frame.isConnected&&!frame.hidden)frame.focus({preventScroll:true})
   },{once:true});
   // 署名：Codex（OpenAI）｜2026-12-25｜网页推演按需打开同站静态页，沿用离线推演的沙盒权限。
   if(window.FogPages)frame.src=window.FogPreviewPages[key];
   else frame.srcdoc=window.FogPreviewPages[key];
   frames.set(key,frame);deck.appendChild(frame)
  }else frames.get(key).focus({preventScroll:true})
 }
 for(const tab of tabs)tab.addEventListener('click',()=>select(tab.dataset.preview));
 select(which==='port'?'port':'map')
}
window.addEventListener('message',event=>{
 if(modalKey!=='portPreview'||event.data!=='fog-port-preview:exit')return;
 const page=$('panel').querySelector('.portPages iframe:not([hidden])');
 if(page&&event.source===page.contentWindow)dismiss?.()
});

// 署名：Codex（OpenAI）｜2026-12-27｜三路旧档预览选一，确认前复验并保护本机进度与备份。
// 署名：Codex（OpenAI）｜2026-12-26｜区分独立技能版导出文件并标明旧存档的导入方向。
// 署名：Codex（OpenAI）｜2026-12-25｜哨站与暂停菜单共用的存档预览、下载、恢复和跨窗口写入保护。
const codec=window.FogSaveCodec,saveBackupKey=codec.keyId+'-before-import',saveReceiptKey=codec.keyId+'-receipt';
// 总装在 Crew.init 之前读取 saveStart，待选择期间由启动入口暂停自动保存。
const localChoices=typeof saveStart==='undefined'?[]:saveStart?.choices||[];
const damagedSave=typeof saveStart!=='undefined'&&saveStart?.invalid.includes(codec.keyId);
let importDraft=null,saveView=0;
const saveConflictText='另一窗口已更新本机进度，当前窗口已停止写入。可先导出此窗口的进度，再刷新页面。';
function saveChangedElsewhere(){
 if(storageConflict||saveFrozen)return;
 storageConflict=true;storageOK=false;
 message('toast',saveConflictText,true,7000);
 if(modalKey==='saveHub'||modalKey==='saveCompare')openSaveHub()
}
window.addEventListener('storage',e=>{
 if(e.key!==keyId&&e.key!==null)return;
 try{if(localStorage.getItem(keyId)!==diskProfile)saveChangedElsewhere()}catch{storageOK=false}
});
function showSaveReceipt(){
 if(localChoices.length||damagedSave){openSaveHub();return}
 if(typeof saveStart!=='undefined'&&saveStart?.profile&&saveStart.raw===null){
   save();
   if(storageOK)message('toast','已继承'+saveStart.label+'，旧版存档已保留。',false,4700);
   return
 }
 try{
   const receipt=sessionStorage.getItem(saveReceiptKey);
   if(!receipt)return;
   sessionStorage.removeItem(saveReceiptKey);
   message('toast',(receipt==='restore'?'已恢复上次备份':'存档已导入')+(profile.run&&!profile.run.done?'，前往雾境之门继续冒险。':'，已返回零号哨站。'),false,4700)
 }catch{}
}
function saveDate(stamp){
 const d=new Date(stamp);
 return isNaN(d.getTime())?'':d.toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
}
function saveSummary(p,label){
 const run=p.run,hero=jobs[run?.job||p.job],name=hero?.name||jobs.scout.name;
 const deck=run?.pos?G.cfg.biomes[run.tiles[run.pos].biome]:'起始营地';
 const voyage=!run?'尚未出发':canSailOld(run)?'双隼胜局 · 可续航':run.done?'冒险已结算':(run.battle?'战斗中':'探索中');
 const sub=run?'难度 '+Number(run.level)+'　·　'+(grades[run.band]||'初中')+'词库　·　'+deck+(run.pos?' '+Number(run.pos)+' 格':''):'从雾境之门开始新的冒险';
 const progress=run?'<span>已开 '+(run.tiles.length-1)+' 格　·　生命 '+fmt(Number(run.hp))+' / '+Number(run.maxHp)+'　·　'+Number(run.gold)+' 金</span>':'';
 const books=run?.learning?'<span>已学 '+run.learning.known.length+' 招　·　待学 '+run.learning.books.length+' 册'+(p.nextLesson?'　·　有传承':'')+'</span>':run&&!run.done?'<span>旧版冒险 · 沿用原招式规则</span>':'';
 const count=o=>Object.keys(o||{}).length;
 const total=Object.values(p.ledger||{}).reduce((n,v)=>n+(Number(v)||0),0);
 const stat=(title,n)=>'<div><b>'+n+'</b><small>'+title+'</small></div>';
 return '<article class="saveCard"><small>'+label+'</small><div class="saveTitle">'+
  portrait(hero?run?.job||p.job:'scout')+'<div><b>'+name+' · '+voyage+'</b><span>'+sub+'</span>'+progress+books+'</div></div>'+
  '<div class="saveStats">'+stat('累计晶砂',total)+stat('灯树节点',count(p.station?.ranks))+stat('单词记录',count(p.study?.cards))+stat('错词',count(p.journal))+'</div></article>'
}
function saveNotice(text,bad=false){
 const node=$('saveNote');if(!node)return;
 node.classList.toggle('bad',bad);node.textContent=text
}
function readBackup(){
 try{return localStorage.getItem(saveBackupKey)}catch{return null}
}
function openSaveHub(){
 ++saveView;importDraft=null;
 const backup=readBackup(),kind=window.FogPages?'网页版':'离线版';
 const tile=(iconName,title,note,action,disabled=false)=>btn(icon(iconName)+'<span><b>'+title+'</b><small>'+note+'</small></span>',action,'action saveTile',disabled?'disabled':'');
 const localCards=localChoices.map((item,i)=>saveSummary(item.profile,item.label)+
   btn('预览并继承 '+item.label,'savePick'+i,'action saveUndo',storageConflict?'disabled':'')).join('');
 dialog('saveHub','OUTPOST　/　'+kind+'　v'+codec.gameVersion,localCards?'选择本机旧档':'存档管理',
   (damagedSave?'<p class="saveWarn">本机新档无法读取，已暂停自动存档。确认替换前会另存损坏的原文。</p>':'')+
   (localCards?'<p class="saveWarn">只继承所选进度，保留全部旧档。选择前暂停自动存档。</p>'+localCards:saveSummary(profile,'本机进度'))+
   '<div class="saveTools">'+tile('download','导出存档','下载 JSON 文件','saveExport')+
   tile('upload','导入存档','先预览，再决定是否替换','saveImport',storageConflict)+'</div>'+
   '<input id="saveFile" type="file" accept=".json,application/json" aria-label="选择游戏存档" hidden>'+
   (backup?btn(icon('retry')+'恢复上次导入前的进度'+icon('arrow'),'saveRestore','action saveUndo',storageConflict?'disabled':''):'')+
   '<p class="saveTip">可导入主线、独立技能版与独立 DELF 存档。文件包含正式冒险、哨站养成、背词记录和设置。试炼对战不保存。</p>'+
   '<div role="status" aria-live="polite" id="saveNote"></div>'+
   '<div class="actions">'+main('返回设置','close')+'</div>',()=>{++saveView;importDraft=null;collection.settings()});
 if(storageConflict)saveNotice(saveConflictText,true);
 else if(localCards||damagedSave)saveNotice('可在设置 → 存档管理重新选择。选择前的临时进度不会自动保存。',true);
 else if(!storageOK)saveNotice('浏览器未能保存本机进度，请先导出文件。',true);
 else saveNotice('进度保存在此浏览器中，两端不会自动同步。');
 const input=$('saveFile');
 input.onchange=()=>{const file=input.files?.[0];input.value='';if(file)readSaveFile(file)}
}
function exportSave(){
 let href;
 try{
   const json=codec.stringify(syncProfile());
   codec.parse(json);
   const day=new Date(),two=n=>String(n).padStart(2,'0');
   const filename='Fogbound-v'+codec.gameVersion+'-'+day.getFullYear()+two(day.getMonth()+1)+two(day.getDate())+'-'+two(day.getHours())+two(day.getMinutes())+two(day.getSeconds())+'.json';
   const link=document.createElement('a');
   href=URL.createObjectURL(new Blob([json],{type:'application/json;charset=utf-8'}));
   link.download=filename;link.href=href;link.hidden=true;document.body.appendChild(link);
   try{link.click()}finally{link.remove()}
   saveNotice('已请求下载 '+filename+'。请妥善保存此文件。')
 }catch(err){
   saveNotice('导出失败，本机进度未改变。'+(err?.message||'请检查浏览器下载权限。'),true)
 }finally{if(href)setTimeout(()=>URL.revokeObjectURL(href),30000)}
}
async function readSaveFile(file){
 if(storageConflict)return;
 const ticket=++saveView;
 if(file.size>codec.maxBytes){saveNotice('文件过大，请选择游戏导出的 JSON 存档。',true);return}
 saveNotice('正在检查存档…');
 let text;
 try{text=await file.text()}catch{if(ticket===saveView)saveNotice('无法读取文件，请重新选择。',true);return}
 if(ticket===saveView&&modalKey==='saveHub')previewSave(text,false)
}
// 在独立副本上走一遍关键初始化，预览不触碰当前局，也不重抽或重建导入的原始数据。
function checkSavePlayability(p){
 const copy=structuredClone(p);
 Crew.init(copy);FogStation.init(copy);FogAscent.init(copy);
 const studyCopy=createStudyPlan(copy,G);
 studyCopy.stats();
 const run=copy.run;if(!run||run.done)return;
 Sea.init(run);seaSync(run);A.ensure(run);
 if(run.battle){G.loadout(run);G.skillPreview(run)}
 else{P.ensure(run);F.ensure(run);G.updateBadge(run)}
}
function previewSave(text,restore,local=null){
 if(storageConflict)return;
 ++saveView;importDraft=null;
 let data;
 try{data=local?codec.parseLocal(local.key,text):codec.parse(text)}
 catch(err){saveNotice((err?.message||'存档内容无法识别。')+' 本机进度未改变。',true);return}
 try{checkSavePlayability(data.profile)}
 catch{saveNotice('存档中有无法恢复的游戏数据。本机进度未改变。',true);return}
 const label=local?data.label:(restore?'备份':'文件')+' · '+data.label+' · '+saveDate(data.exportedAt);
 const action=restore?'恢复':local?'继承':'导入';
 importDraft={text,restore,local,raw:diskProfile};
 dialog('saveCompare','SAVE　/　'+(restore?'RESTORE':'IMPORT'),action+'这份存档？',
  '<div class="saveCompare">'+saveSummary(profile,damagedSave||localChoices.length?'临时进度':'当前 · 本机进度')+saveSummary(data.profile,label)+'</div>'+
  '<p class="saveWarn">确认后将整体载入所选进度，返回哨站。各版本进度不会合并。'+
   (damagedSave?'损坏的新档原文会单独留存。':localChoices.length?'各旧档保持原样。':'只保留最近一次替换前的备份。')+'</p>'+
  '<div role="status" aria-live="polite" id="saveNote"></div>'+
  '<div class="actions">'+btn('取消','close')+main('确认'+action,'saveApply')+'</div>',openSaveHub,true)
}
function applySave(){
 if(!importDraft||saveFrozen||storageConflict)return;
 const {text,restore,local,raw}=importDraft;
 const backupKey=damagedSave?codec.keyId+'-unreadable':saveBackupKey;
 let previous,backed=false;
 try{
   if(localStorage.getItem(codec.keyId)!==diskProfile){saveChangedElsewhere();return}
   if(raw!==diskProfile||(restore&&readBackup()!==text)||(local&&localStorage.getItem(local.key)!==text)){
     saveNotice('预览后存档已变化，请刷新页面后重新选择。',true);return
   }
   const data=local?codec.parseLocal(local.key,text):codec.parse(text);
   const payload=JSON.stringify(data.profile);
   // 待选旧档仍在原键，不能把临时空档写成备份。损坏原文另存，不覆盖可恢复的备份。
   if(damagedSave||!localChoices.length){
     const before=damagedSave?diskProfile:codec.stringify(syncProfile());
     if(!damagedSave)codec.parse(before);
     previous=localStorage.getItem(backupKey);
     localStorage.setItem(backupKey,before);backed=true
   }
   localStorage.setItem(codec.keyId,payload);
   diskProfile=payload
 }catch(err){
   if(backed)try{
     if(previous==null)localStorage.removeItem(backupKey);else localStorage.setItem(backupKey,previous)
   }catch{}
   saveNotice(err?.name==='QuotaExceededError'?'浏览器空间不足，无法同时保存备份和新进度。本机进度未替换。':'无法完成备份或写入，请先导出当前进度并检查浏览器存储权限。本机进度未替换。',true);
   return
 }
 saveFrozen=true;clearTimeout(queueSave);importDraft=null;
 try{sessionStorage.setItem(saveReceiptKey,restore?'restore':'import')}catch{}
 dialog('saveReload','SAVE','进度已写入','<p>正在返回零号哨站。如果页面没有自动更新，请刷新页面。</p>',null);
 location.reload()
}
function saveAction(action){
 if(/^savePick[0-2]$/.test(action)){
   const item=localChoices[Number(action.at(-1))];
   if(modalKey==='saveHub'&&item)previewSave(item.raw,false,item);
   return true
 }
 switch(action){
  case 'saveHub':if(modalKey==='settings')openSaveHub();break;
  case 'saveExport':if(modalKey==='saveHub')exportSave();break;
  case 'saveImport':if(modalKey==='saveHub'&&!storageConflict)$('saveFile').click();break;
  case 'saveRestore':if(modalKey==='saveHub')previewSave(readBackup(),true);break;
  case 'saveApply':if(modalKey==='saveCompare')applySave();break;
  default:return false
 }
 return true
}

// 署名：Codex（OpenAI）｜2026-12-25｜正式航线、幕间选择、地表入场、机关答题、跨区手记与双幕胜局续航。
const Sea=window.FogSea;
let seaPaper=null,seaChartURL='',seaConfirm=null;
function seaSync(run){
 if(!run?.sea||run.training)return;
 Sea.sync(run);storySync(run)
}
function seaArchive(){
 const list=Object.values(profile.seaRoutes||{}).filter(a=>Array.isArray(a)&&a.length===5&&a.every((id,i)=>Sea.paths[i].includes(id)));
 if(!list.length)return '';
 return '<details class="seaArchive"><summary>哨站海图　·　已归航 '+list.length+' / 8 条路线</summary>'+list.map(seaTrack).join('')+'</details>'
}
function seaReward(run){
 return Math.max(0,G.crystals(run)-(run.sea?.credited||0))
}
function canSailOld(run){
 return !!(run?.done&&!run.sea&&!run.training&&run.hp>0&&run.tiles?.length===13&&run.pos===12&&run.battle?.over==='win'&&run.battle.enemy==='hawks'&&run.battle.main&&run.tiles.every(t=>t.cleared))
}
function seaLegacy(){
 if(!canSailOld(profile.run))return;
 practice=false;r=profile.run;level=r.level;r.band??=1;
 r.done=false;r.battle=null;Sea.init(r);r.sea.credited=profile.ledger[r.seed]||0;
 r.hp=Math.min(r.maxHp,r.hp+r.maxHp*.25);F.ensure(r);F.retreat(r);explore();
 if(!modalKey)seaChart()
}
function seaMapImage(){
 // 署名：Codex（OpenAI）｜2026-12-25｜网页版从分区推演和正式航程共用的场景图读取海图。
 if(window.FogPages)return window.FogPages.map;
 if(!seaChartURL){
  const data=window.FogPreviewPages.map.match(/data:image\/png;base64,[a-zA-Z0-9+/=]+/)?.[0];
  if(data){
   const bytes=atob(data.slice(data.indexOf(',')+1)),arr=new Uint8Array(bytes.length);
   for(let i=0;i<bytes.length;i++)arr[i]=bytes.charCodeAt(i);
   seaChartURL=URL.createObjectURL(new Blob([arr],{type:'image/png'}))
  }
 }
 return seaChartURL
}
function seaScene(z){
 const left=(z.x-50)*1.52+50,top=(z.y-50)*1.32+50;
 return '<span class="seaPainting" style="--hue:'+z.color+';background-image:url('+seaMapImage()+');background-position:'+Math.max(0,Math.min(100,left))+'% '+Math.max(0,Math.min(100,top))+'%"><small>'+z.land+'</small><strong>'+z.name+'</strong></span>'
}
const seaGates=['铁闸蟹','双生风隼','熔炉守卫','逆时钟匠','吞雾鲸'];
const seaPlace=window.FogRooms.areas.map(a=>a.name[0]);
function seaTrack(route){
 return '<div class="seaTrack">'+Sea.numbers.map((n,j)=>{
  const z=Sea.zones[route[j]];
  return '<div class="'+(z?'reached':'')+'"><small>第'+n+'幕</small><b>'+(z?.name||'雾中')+'</b></div>'
 }).join('')+'</div>'
}
function seaChart(){
 const a=Sea.gate(r);if(a<1)return;
 F.stop(r);chosen=null;
 const cards=Sea.paths[a].map(k=>{
  const z=Sea.zones[k];
  return btn(seaScene(z)+'<span class="seaCaption"><b>'+(k===r.sea.route[a]?'已标记 · ':'')+z.tip+'</b><small>'+(a===1?'沿用八地群系 · 第 7 格可进入分区地标':z.pool.map(n=>G.cfg.biomes[n]).join(' · '))+'</small><em>前往'+z.name+' '+icon('arrow')+'</em></span>','sailTo:'+k,'seaCard')
 }).join('');
 dialog('seaChart','SEA CHART　/　'+pad(a*6+1)+' – '+pad(a*6+6),'第'+Sea.numbers[a]+'幕 · '+(a===4?'驶向鲸眠雾海':'选择下一个世界'),
 seaTrack(r.sea.route)+'<div class="seaCards">'+cards+'</div>'+
 '<p>第 '+(a*6+6)+' 格守关者　<b class="gold">'+seaGates[a]+'</b>。保留生命、背包与词库。先标记航向，再到任一已开区块的空边驱雾。开出第一格前可以改选。</p>'+
 '<div class="actions">'+btn('先回地图','close')+(a===2?btn((r.sea.credited?'结束本局 · 补领 ':'结束本局 · 结算 ')+seaReward(r)+' 晶砂','seaReturn','action'):'')+'</div>',close,true)
}
function seaWaiting(){
 const a=Sea.gate(r);
 return a>=1&&!Sea.paths[a].includes(r.sea.route[a])
}
function seaLink(){
 if(!r?.sea)return '';
 const a=Sea.gate(r);
 return '<div class="seaNav">'+(a>=1?main(icon('compass')+(seaWaiting()?'选择航向':'更换航向'),'seaChart'):'')+btn(icon('book')+'航海手记 · J','seaLog','action')+'</div>'
}
function seaDoorText(i){
 const t=r.tiles[i];if(!t?.field?.door)return '';
 const story=storyInfo(r,i),open=Sea.options(r,i);
 return (open.length?'◆ ':'')+seaPlace[t.biome]+(story?' · 纸签':'')
}
function seaTrip(i){
 if(!Sea.ready(r)||!r.tiles[i]?.field?.door)return;
 if(i!==r.pos){
  if(!F.travel(r,i))return;
  if(r.station?.escort==='active')r.station.escort='failed';
  explore();if(modalKey)return
 }
 close();go('door')
}
function seaLog(){
 if(!Sea.ready(r))return;
 F.stop(r);seaSync(r);
 const entries=r.tiles.map((t,i)=>{
  if(!t.field?.door)return '';
  const z=Sea.zone(r,i),notes=[roomBadge(t).replace(seaPlace[t.biome]+' · ',''),storyInfo(r,i)];
  if(i===7&&z.id===1)notes.push(r.tiles[9]?.cleared?'失铃关栈 · 已退潮':'失铃关栈');
  const first=Sea.options(r,i)[0];if(first)notes.push('◆ '+(first.id==='medicine'?'药车':first.id==='patrol'?'巡逻队':z.land+'可用'));
  return btn('<span><b>'+pad(i)+'　'+seaPlace[t.biome]+'</b><small>'+[z.name,...notes].filter(Boolean).join(' · ')+'</small></span>'+icon('arrow'),'seaTrip:'+i,'action seaStop')
 }).filter(Boolean).reverse().join('');
 const stage=Sea.step(r.tiles.length-1),base=6*stage,active=Sea.zone(r,base+1);
 const stops=[1,2,3,4,5].map(n=>n+base).filter(i=>r.tiles[i]?.field?.door);
 const paper=stops.find(i=>window.FogTales.view(r,i)?.allowed),work=stops.find(i=>Sea.options(r,i).length);
 const lead=work?btn(icon('compass')+'第 '+work+' 格 · '+active.land,'seaTrip:'+work,'indexChip'):'';
 const extra=paper?btn(icon('book')+'第 '+paper+' 格 · 纸签待选','seaTrip:'+paper,'indexChip'):'';
 const a=Sea.gate(r),marks=r.sea.route.map((k,j)=>r.tiles[6*j+1]?'<b style="left:'+Sea.zones[k].x+'%;top:'+Sea.zones[k].y+'%">'+(j+1)+'</b>':'').join('');
 dialog('seaLog','VOYAGE　/　'+pad(r.tiles.length-1)+' OF 30','航海手记',seaTrack(r.sea.route)+
 (lead||extra?'<div class="seaNav">'+extra+lead+'</div>':'')+
 '<div class="seaSpread"><div><div class="seaChartMap" style="background-image:url('+seaMapImage()+')">'+marks+'</div>'+
 (a>=1?main('选择第'+Sea.numbers[a]+'幕航向','seaChart'):'')+
 '<p>点场所可快行到门前。◆ 标出可用的机关或补给。每幕第四个主任务完成时，纸签上的故事会收尾。</p></div><div class="seaStops">'+(entries||'<p>在雾墙边开出第一个区块后，这里会出现可探索的建筑。</p>')+'</div></div>'+
 storyReport(r)+'<div class="actions">'+main('继续探索','close')+'</div>',close,true)
}
function seaNotice(){
 const a=Sea.step(r.pos),z=Sea.zone(r),n=r.pos,s=r.sea;
 if(z.id===7){
   const word=Sea.memories[s.route[Math.min(n-24,3)]]?.[0];
   return n<=27?'一件旧物从雾中出现 · '+word+'。第 28 格可唤醒其中一件。':s.boons[5]?'已带上「'+Sea.memories[s.boons[5]][0]+'」，进入终战前可换。':'选一件航行中见过的旧物。仅一件生效。'
 }
 if(s.wins[a+1])return '本站已完成 · '+(s.receipts?.[a+1]||z.land);
 if(s.closed[a+1])return '首领已离开，建筑和纸签仍可探索。';
 const condition=['第 3 格完成后，回第 1 格找海灯。','第 9 格完成后，在第 7 或 11 格操作绞盘。','第 9 格完成后，在第 7 或 11 格架帆。','完成第 15 格，前往第 15–17 格站台扳道。','完成第 15 格，到第 15–17 格重叠两幅拓片。','完成第 21 格，在第 21–23 格给船挂灯。','完成第 21 格，在第 21 格给表盘上弦。新开第 22 格后只能调整首领招式。'];
 return condition[z.id]
}
function seaDoor(){
 if(!Sea.ready(r))return;
 const t=r.tiles[r.pos],d=t?.field?.door;
 if(!d||Math.hypot(d.x-r.hero.x,d.z-r.hero.z)>2.4001)return;
 F.stop(r);seaSync(r);
 const z=Sea.zone(r),name=storyInfo(r,r.pos),port=r.pos===7&&z.id===1;
 const link=(act,symbol,title,info)=>btn(icon(symbol)+'<span><b>'+title+'</b><small>'+info+'</small></span>'+icon('arrow'),act,'action seaStop');
 const opts=Sea.options(r);
 dialog('seaDoor','LANDING　/　'+pad(r.pos)+'　·　'+G.cfg.biomes[t.biome],z.name+' · '+seaPlace[t.biome],
 '<div class="seaLanding">'+seaScene(z)+'<div><b>'+z.tip+'</b><p>'+seaNotice()+'</p></div></div>'+
 '<div class="seaDoors">'+
 link('insideRooms','gate','进入'+seaPlace[t.biome],roomBadge(t)||'探索室内与邻近建筑')+
 (port?link('insidePort','bell','失铃关栈',r.tiles[9]?.cleared?'潮退了 · 桥下拱门已经露出水面':'高水位 · 先进账房找线索'):'')+
 (name?link('insideStory','book','纸签 · '+name,'查看沿途见闻与人物选择'):'')+
 (opts.length?link('seaWorks','diamond',z.land+' · '+(opts[0].id==='medicine'?'药车':opts[0].id==='patrol'?'巡逻队':z.id===7?'选择回忆':'可用'),opts.map(o=>o.name).join(' / ')):'')+
 '</div><div class="actions">'+btn('航海手记','seaLog')+main('回到地表','close')+'</div>',close,true);
 save()
}
function seaWorks(){
 const z=Sea.zone(r),opts=Sea.options(r);if(!opts.length){seaDoor();return}
 const plans=['medicine','patrol'].includes(opts[0].id)||z.id===0||z.id===7;
 const preview=z.id===4?'<div class="seaRubbing"><b>岩壁刻痕　Ⅱ　Ⅰ　Ⅲ</b><span>水中倒影　'+(r.sea.rubbing?'Ⅱ　Ⅰ　Ⅲ':'Ⅲ　Ⅰ　Ⅱ')+'</span>'+btn(r.sea.rubbing?'已重合 · 翻回':'翻转水中拓片','seaFlip','indexChip')+'</div>':z.id===6&&r.pos===21?'<p>原定顺序　22 巡逻　→　23 药车　｜　首领　长针　→　短针</p>':'';
 dialog('seaWorks','CROSSROADS　/　'+z.name,z.land,preview+
 (z.id===4&&!r.sea.rubbing?'<p>在水中看到了相反的刻度。先试着把两张拓片重叠。</p>':
 '<div class="seaDoors">'+opts.map(o=>btn('<span><b>'+o.name+'</b><small>'+o.detail+'</small></span>'+icon('arrow'),'seaPick:'+o.id,'action seaStop',o.id==='medicine'&&r.hp>=r.maxHp?'disabled':'')).join('')+'</div>')+
 '<p>'+(plans?(opts[0].id==='patrol'?'前往巡逻队无需操作机关。':z.id===7?'第 29 格仍能换，进入终战后锁定。':'领取补给不需要答题。'):'只能选一个去向。确认后答对一题才会操作，取消不消耗机会。')+'</p>'+
 '<div class="actions">'+btn('回到入口','close')+'</div>',seaDoor)
}
function seaPick(id){
 const o=Sea.options(r).find(x=>x.id===id);if(!o)return;
 if(id==='patrol'){close();go(o.value);return}
 const a=Sea.step(r.pos)+1,idx=r.pos;
 function execute(){
   if(idx!==r.pos||!Sea.take(r,id)){seaDoor();return}
   if(id==='crystal')P.ensure(r);
   if(id!=='medicine')(r.sea.receipts??={})[a]=o.name;
   sound('open');hud();save();
   dialog('seaReceived',Sea.zone(r).name,'已记录 · '+o.name,'<p>'+o.detail+'</p><div class="actions">'+main('回到入口','close')+'</div>',seaDoor)
 }
 if(id==='medicine'||id==='cache'||a===5){execute();return}
 seaConfirm=()=>sideQuiz('landmark_'+a,execute,seaWorks);
 dialog('seaConfirm','CROSSROADS',o.name,'<p>'+o.detail+'</p><p>这一幕只能使用一次机关，成功后其余选择将关闭。</p><div class="actions">'+btn('返回比较','close')+main('确认并答题','seaOperate')+'</div>',seaWorks)
}
function sideQuiz(id,onSuccess,back){
 if(!Sea.ready(r))return;
 const s=r.sea,key=r.pos+'_'+id,prior=s.questions[key];
 const q=prior||G.mechanismQuestion({...r,seed:r.seed+'|side|'+key});
 if(!q){toast('题库尚未就绪');return}
 s.questions[key]=q;
 const token=s.quizToken=(s.quizToken||0)+1;
 seaPaper={id,key,token,question:q,onSuccess,back,pos:r.pos};
 mechanismPrompt(seaPaper)
}
function sideAnswer(token,text){
 const pending=seaPaper;
 if(!pending||pending.token!==token||pending.pos!==r.pos||!Sea.ready(r)||modalKey!=='mechanism'||!G.norm(text))return;
 const q=pending.question,w=G.rows.get(q.id),ok=q.mode==='C'?w.accept.some(a=>G.norm(a)===G.norm(text)):text===q.key;
 seaPaper=null;delete r.sea.questions[pending.key];r.mechanismCount=(r.mechanismCount||0)+1;
 const ans={id:q.id,correct:q.key,mode:q.mode,ok,loss:ok?0:G.mechanismLoss(r)};
 close();learnAnswer(ans);
 if(ok){r.stats.ok++;recruit(w.lemma);sound('good');pending.onSuccess();save();return}
 r.stats.bad++;r.hp=Math.max(0,Math.round((r.hp-ans.loss)*1000)/1000);
 rememberMistake(ans);sound('bad');hud();
 if(!r.hp){r.done=true;settle()}else save();
 showMechanismError(ans,text,pending)
}
function seaActions(action,v,z){
 if(action==='oldSail'&&screen==='home'&&modalKey==='portal'){seaLegacy();return true}
 if(!r?.sea||practice)return false;
 if(action==='takeHarbor'&&modalKey==='result'&&r.battle?.over==='win'&&r.battle.step===12&&!r.done){
  r.done=true;settle();home();return true
 }
 if(screen!=='explore'||r.done||r.battle)return false;
 if(roomAction(action,v,z)||storyAction(action,v,z))return true;
 switch(action){
 case 'seaChart':seaChart();break;
 case 'seaReturn':retire();break;
 case 'seaLog':seaLog();break;
 case 'seaTrip':if(['seaLog','map'].includes(modalKey))seaTrip(+v);break;
 case 'sailTo':
  if(modalKey==='seaChart'&&Sea.choose(r,+v)){
    save();close();hud();sound('open');toast('航向 '+Sea.zones[+v].name+' · 到任意雾墙边按 E 开路')
  }break;
 case 'insideRooms':if(modalKey==='seaDoor')enterRooms();break;
 case 'insideStory':if(modalKey==='seaDoor')enterStory();break;
 case 'insidePort':if(modalKey==='seaDoor'&&r.pos===7&&Sea.zone(r).id===1)enterPort();break;
 case 'seaWorks':if(modalKey==='seaDoor')seaWorks();break;
 case 'seaFlip':if(modalKey==='seaWorks'){r.sea.rubbing=!r.sea.rubbing;save();seaWorks()}break;
 case 'seaPick':if(modalKey==='seaWorks')seaPick(v);break;
 case 'seaOperate':if(modalKey==='seaConfirm')seaConfirm?.();break;
 case 'seaRetry':if(modalKey==='mistake'&&sideRetry)sideRetry();break;
 default:return false
 }
 return true
}
let sideRetry=null;

// 署名：Antigravity（Google DeepMind）｜2026-12-27｜接入 v0.17.0 非阻塞 Native 对白钩子（window.FogDialogue?.scene），覆盖八地导师请教与旧港开餐回访；法语局与未加载对白模块时完全保持原流程，只读预取赠书不重复抽书。
// 署名：Codex（OpenAI）｜2026-12-26｜远程查看航海手记时，按建筑所在格判断是否仍有可领取的法术。
// 署名：Codex（OpenAI）｜2026-12-25｜在主楼入口请教导师，在邻屋取证后打开卷轴，支持就地研习。
// 署名：Codex（OpenAI）｜2026-12-25｜十六处室内的点选探索、手绘场景、路线图、任务记录和旧地回访。
// 此模块在主程序作用域展开。图中标记和行动按钮使用同一份可达路径。
function roomBadge(t){
 const badge=window.FogRooms.badge(t),s=t?.interior;
 if(!badge||!r?.learning||!window.FogLearn?.pool)return badge;
 if(!s?.mentor&&window.FogLearn.pool(r,t.biome).length)return badge+' · 导师赠书';
 if(!s?.scroll&&window.FogLearn.pool(r,8+t.district,r.tiles.indexOf(t)).length)return badge+' · 邻屋卷轴';
 return badge
}
function enterRooms(){return roomVisits.open()}
function roomAction(action,v,z){return roomVisits.act(action,v,z)}
const roomVisits=(()=>{
'use strict';
const Rooms=window.FogRooms;
let ticket=0,shown=[],journal=false,dlgSession=null,mentorStage='',mealStage='',dlgChoices=[],dlgLines=[];
const dlgEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currentProfile=()=>typeof profile!=='undefined'?profile:null;
function paintScene(t,s,a){
 const n=t.biome,side=s.at>=2,low=s.at===1||s.at===3,rare=s.at===4;
 const [ink,mint,gold]=a.ink,lit=s.end?gold:mint,wood='#603f31',night='#11212e',metal='#bd8a58';
 const g=(x,y,q,k=1,angle=0)=>'<g transform="translate('+x+' '+y+') scale('+k+') rotate('+angle+')">'+q+'</g>';
 const rect=(x,y,w,h,c,rx=2,line='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+c+'" stroke="'+line+'"/>';
 const circ=(x,y,d,c,line='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+d+'" fill="'+c+'" stroke="'+line+'"/>';
 const path=(d,c,line='none',w=3)=>'<path d="'+d+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
 const rep=(len,gen)=>Array.from({length:len},(_,i)=>gen(i)).join('');
 const ray=(d,c,w=3)=>path(d,'none',c,w);
 const star=(x,y,d,c)=>g(x,y,path('M0 -10L3 -3L9 0L3 3L0 10L-3 3L-9 0L-3 -3Z',c),d/10);
 const wheel=(x,y,r,c)=>g(x,y,circ(0,0,37,night,c)+circ(0,0,30,'none',c)+rep(6,i=>g(0,0,rect(-2,-29,4,30,c),1,i*60))+circ(0,0,8,metal,night),r/37);
 const rope=(x,y)=>ray('M'+x+' 0V'+y,metal,3);
 const pot=(x,y,k=1,alive=true)=>g(x,y,rep(5,i=>g(0,0,path('M0 0Q-21 -27 0 -43Q19 -23 0 0Z',alive?['#50af7b','#96d774','#46baa2'][i%3]:'#95886c',night,1),1,i*32-64))+path('M-22 -4H22L16 27H-16Z','#c97548',night)+rect(-24,-7,48,9,'#f5ae64',3,night),k);
 const book=(x,y,c=gold,k=1)=>g(x,y,rect(-27,-17,54,36,c,3,night)+path('M-26 -15L0 4L26 -15','none',wood)+circ(0,2,6,'#bf5b42'),k);
 const lamp=(x,y,k=1,c=gold)=>g(x,y,circ(0,0,69,'url(#riGlow)')+path('M-14 -21L0 -34L14 -21L18 0L12 23H-12L-18 0Z',c,night)+rect(-16,-24,32,7,wood)+rect(-13,18,26,6,wood)+ray('M0 -16V12','#fff9cf',5)+ray('M0 24V40',metal,4),k);
 const gem=(x,y,k,c,ang=0)=>g(x,y,path('M-23 -26L-7 -74L14 -96L27 -49L18 3H-15Z',c,night)+path('M-23 -26L7 -45L14 -96L-7 -74Z','#ffffff74')+path('M7 -45L18 3L-15 3Z','#0e253f5c')+ray('M-20 -24L6 -44L23 -49','#ffffff85',2),k,ang);
 const crate=(x,y,c,k=1)=>g(x,y,rect(-39,-38,78,76,c,4,night)+rect(-32,-31,64,62,'#0a132837',2,wood)+ray('M-34 33L34 -33M-34 -33L34 33','#edbe70',7)+rect(-12,-9,24,19,night,3,metal)+circ(0,0,4,gold),k);
 const pipe=(d,c=metal)=>ray(d,night,23)+ray(d,c,16)+ray(d,'#fff2bc88',3);
 const banner=(x,y,k,ang,c)=>g(x,y,path('M-15 -60H15L20 45L0 60L-20 45Z',c,night)+star(0,4,11,gold)+rect(-21,-57,42,5,metal),k,ang);
 const face=(x,y,c,k=1,missing=0)=>g(x,y,path('M-32 -30Q0 -46 32 -30L25 12L7 34H-7L-25 12Z',c,night)+ray('M-20 -13L-9 -9M9 -9L20 -13M-12 9Q0 20 12 9',night,5)+star(0,-23,5,gold)+(missing?rect(missing===1?-34:0,-39,34,74,ink,1):''),k);
 const shipWindow=(x,y,k)=>g(x,y,circ(0,0,54,night,metal)+circ(0,0,44,'url(#riSky)',gold)+ray('M-36 14Q-20 5 0 14T36 14M-27 25Q-5 17 25 24','#f6fbfa',3)+rep(8,i=>g(0,0,circ(0,-49,2,gold),1,45*i)),k);
 const gauge=(x,y,r,tilt)=>g(x,y,circ(0,0,41,metal,night)+circ(0,0,34,'#fce5b5',night)+rep(11,i=>g(0,0,rect(-1,-30,2,7,i>7?'#bd433e':wood),1,i*22-110))+g(0,0,path('M-4 8L0 -26L4 8Z','#b0412a'),1,tilt)+circ(0,0,6,night),r/41);
 const curtain=()=>[0,1].map(i=>'<g transform="translate('+(i?720:0)+' 0) scale('+(i?-1:1)+' 1)">'+path('M140 52H353Q256 140 206 168Q272 211 262 290H132Z','#973f46',night)+ray('M175 58L174 162L159 284M245 63Q230 108 200 164Q218 215 224 278','#d36b55',9)+ray('M142 157L208 168',gold,7)+'</g>').join('');
 const shelf=()=>rect(190,246,340,15,'#ce8555',4,night)+rect(201,261,318,45,wood,2,night)+rep(7,i=>rect(206+i*44,264,37,37,'#794734',3,'#3c3135'))+rect(220,295,19,24,night)+rect(481,295,19,24,night);
 const mist=(count,c)=>rep(count,i=>circ(174+(i*97)%388,64+(i*67)%181,(i%4)+1,c));
 const doors=rep(2,i=>g(i?635:85,0,rect(-51,118,102,179,'#745038',40,night)+rect(-44,126,88,164,'#192730',35,'#d39a5c')+rect(-43,188,85,103,night)+rect(-50,282,100,11,metal)+rect(-60,293,120,11,'#684633')+star(0,151,10,lit)));
 const frame=rect(0,0,720,400,ink)+rect(0,0,720,400,'url(#riDepth)')+
   rep(6,i=>ray('M0 '+(i*39+65)+'H720','#081e293d',3)+rep(8,j=>ray('M'+(j*100-(i%2)*50)+' '+(i*39+65)+'v39','#081e293d',3)))+
   path('M130 281V98L209 33H511L590 98V281Z','#101c2773',night,9)+
   (!low||rare?'<g clip-path="url(#riWindow)">'+rect(185,52,350,228,'url(#riSky)')+circ(426,104,40,'#ffe7afba')+path('M174 224L238 112L282 172L339 93L399 182L477 146L538 99V281H174Z',ink)+path('M174 264L240 181L298 228L370 143L416 219L545 159V280H165Z','#142c3e8c')+ray('M332 50V264M388 50V264M168 153H548',night,7)+'</g>':pipe('M170 91H257V174H491V85H550',ink)+pipe('M170 122H225V210H515V123H550'))+
   path('M0 279H720V400H0Z','url(#riFloor)',night)+rep(12,i=>ray('M'+(i*64)+' 279L'+(i*95-162)+' 400','#12162275',3))+rep(4,i=>ray('M0 '+(289+25*i+i*i*3)+'H720','#180e1e59',2))+
   doors+rep(2,i=>g(i?564:156,0,rect(-13,34,26,266,'#684939',4,night)+rect(-7,36,6,252,'#ab7247')+rect(-21,246,42,47,night,5,metal)+rect(-24,59,48,14,metal,4,night)))+
   path('M0 0H720V53L628 35H92L0 53Z','#111c2b')+ray('M0 53L92 35H628L720 53',metal,6)+
   rect(0,0,720,21,'#0b1521')+rope(82,86)+lamp(82,80,.8)+rope(638,86)+lamp(638,80,.8)+mist(22,'#ffffff62');
 let art='';
 const hold=s.gate,done=s.b;
 if(!side)switch(n){
  case 0:art=rep(3,i=>g(246+i*114,0,rope(0,136-i*16)+g(0,160-i*14,circ(0,41,11,'#e19541',night)+path('M-50 33Q-32 21 -32 -13Q-25 -51 0 -51Q25 -51 32 -13Q32 21 50 33Z',i===1?'#d89850':'#b87b45',night)+ray('M-29 -14Q0 -5 29 -14M-44 23Q0 36 44 23',gold,5)+star(0,2,12,gold),1-i*.1)))+pot(254,270,.9)+pot(512,293,1.25)+pipe('M184 263H353V208H412V247H531','#729487');break;
  case 1:art=rep(2,i=>g(254+i*212,0,pipe('M0 34V116')+rect(-66,151,132,129,'#563e32',4,night)+rep(6,j=>rect(-59+j*20,155,17,121,'#9c714f',1,night))+wheel(0,147,i?53:62,i?mint:gold)))+ray('M100 266Q144 255 206 271T314 271T455 272T573 267T650 275',mint,8)+crate(504,279,'#b0814f',.68);break;
  case 2:art=rep(2,i=>g(264+i*185,0,path('M-88 278V166Q-81 88 0 87Q81 88 88 166V278Z','#ba6245',night)+path('M-68 278V176Q-64 107 0 107Q64 107 68 176V278Z',night,'#ffd278',4)+path('M-59 254Q-52 197 -34 187L-25 209Q-2 177 -2 146Q29 183 39 221L51 186L60 249Z','#ff7244')+path('M-34 253L-14 214L1 224L13 197L39 253Z',gold)+rect(-90,258,180,23,'#eb9958',3,night)))+face(360,106,'#ffce8c',.88);break;
  case 3:art=rep(4,i=>g(218+i*94,0,rope(0,143+(i%2)*25)+lamp(0,146+(i%2)*25,1.6,(t.quest?.lit?.[i]??(i!==0))?gold:'#8c8996')))+rep(6,i=>ray('M'+(206+55*i)+' 272l34 -5','#b7e8ff',3))+book(344,294,gold,1.2);break;
  case 4:art=rep(2,i=>g(265+189*i,171,rect(-16,0,32,120,wood,2,night)+circ(0,0,65,'none',metal)+rep(4,j=>g(0,0,path('M0 0L7 -77L40 -64L23 -14Z',i?'#83d9d4':'#ffdf94',night),1,(j*90)+22*i))+circ(0,0,16,metal,night)))+banner(355,230,.77,21,'#af5750');break;
  case 5:art=ray('M183 69L356 22L530 72M244 46V173M474 55V127',gold,5)+wheel(249,59,24,metal)+wheel(474,65,24,metal)+crate(474,164,'#92724e')+crate(257,208,'#508d84')+crate(356,248,'#b6773e')+ray('M169 291H531M193 301H567',metal,6);break;
  case 6:art=rep(3,i=>ray('M'+(244+i*113)+' 243L360 55', [mint,gold,'#ba87f1'][i],6)+gem(244+i*113,259,1.25,[mint,gold,'#9c6df0'][i]))+star(360,66,22,gold)+wheel(478,283,31,metal);break;
  case 7:art=rep(3,i=>g(225+134*i,0,pipe('M0 35V276',i===1?'#a14e35':'#557878')+gauge(0,133,46,[23,-33,58][i])+wheel(0,230,44,i===1?gold:'#db7043')))+mist(12,'#f9d6a7a0');break
 }else switch(n){
  case 0:art=ray('M184 247V108L360 42L535 108V242M178 143H542','#aa8052',12)+shelf()+rep(3,i=>pot(258+i*100,212,i===1&&!hold?.88:1.35,i!==1||hold))+wheel(238,298,31,metal)+wheel(476,298,31,metal)+rep(4,i=>ray('M'+(195+i*98)+' 70v32',mint,3));break;
  case 1:art=rep(6,i=>g(193+60*i,0,ray('M0 274Q60 205 22 102Q10 70 30 52','#fff1c4',16)))+path('M150 220H560L590 280H130Z','#2e889eb3')+g(354,185,path('M0 9Q-128 63 -137 -35Q-48 -16 0 -51Q48 -16 137 -35Q128 63 0 9Z','#598dab',night)+ray('M0 10Q-12 86 64 75','#427183',6)+circ(-17,-31,4,'white')+circ(17,-31,4,'white'),.92,hold?7:-12)+(!hold?rep(5,i=>ray('M'+(208+i*48)+' 210l69 66M'+(258+i*48)+' 210l-69 66',metal,3)):'');break;
  case 2:art=curtain()+rep(3,i=>g(245+115*i,0,rope(0,169)+face(0,173,i===1?gold:'#f2ae7a',1.42,hold?0:(i%2)+1)))+rep(5,i=>circ(221+i*68,287,19,night));break;
  case 3:art=shipWindow(356,103,.97)+shelf()+rep(3,i=>g(250+i*110,0,rect(-48,162,96,81,'#7c4b35',4,night)+rect(-35,180,70,21,night,7,metal)+(i===2&&!hold?book(-8,207,mint,.86):circ(0,221,6,gold))))+book(402,291,gold,.91);break;
  case 4:art=g(353,206,shelf().replace(/x="([0-9]+)"/g,(m,x)=>'x="'+(x-353)+'"').replace(/y="([0-9]+)"/g,(m,y)=>'y="'+(y-206)+'"')+g(hold?-80:88,-27,rect(-40,-50,80,77,'#d0a46d',6,night)+rect(-45,-56,90,12,wood,3,night)+rect(-45,19,90,12,wood,3,night)+rep(5,i=>ray('M-36 '+(-37+i*11)+'H37',mint,6)))+g(0,-104,path('M-121 -64Q-83 -51 -47 -62Q0 19 121 -55L106 13Q20 54 -128 -3Z','#fff0bd',metal)),1,hold?0:7);break;
  case 5:art=rep(3,i=>shipWindow(254+108*i,121,.88))+shelf()+rep(3,i=>g(251+102*i,220,rect(-24,-30,48,30,'#f5debd',9,night)+circ(0,-28,19,night,metal)+rect(-32,-5,64,8,gold)))+book(438,271,mint,.67);break;
  case 6:art=circ(360,193,141,'#141e3e',metal)+circ(360,193,119,'none','#7975c9')+g(360,193,rep(3,i=>g(0,0,'<ellipse rx="133" ry="'+(28+i*17)+'" fill="none" stroke="#ecbd75" stroke-width="2"/>',1,55*i))+star(0,0,34,gold),1,hold?20:-16)+rep(12,i=>star(223+(i*81)%265,71+(i*53)%182,4+i%6,mint))+rect(310,264,100,27,metal,9,night);break;
  case 7:art=rep(3,i=>g(253+i*108,219,rect(-50,-37,100,95,'#9c5d42',10,night)+rect(-51,-44,102,34,['#bfcce0','#60bdb1','#e17248'][i],17,'#efd093')+rect(-22,0,44,44,'#5e3e31',5,metal)+star(0,23,12,['#cfedff',mint,'#ee995b'][i])+rep(i===2?3:i===1?1:0,j=>ray('M'+(-18+j*16)+' -60q-21 -30 0 -57t-2 -43','#fffae480',6))))+pipe('M197 45H516V116');break
 }
 if(low){
  const open=s.at===1?s.cut:s.broken||!a.barrier;
  art+=path('M155 258H564L535 304H182Z','#102432',metal)+rep(4,i=>ray('M310 '+(265+i*10)+'h90',open?metal:'#bb6f47',7));
  if(!open)art+=g(356,247,rect(-55,-20,110,40,wood,4,gold)+ray('M-30 -20L-12 -7L-18 2L0 20',night,4)+rect(-6,-7,14,17,gold));
  else art+=book(353,246,done?mint:gold,.8)
 }
 if(rare){
  // 从门内望向异常地形。收录纪念物后光点随之消失。
  switch(n){
   case 0:art=path('M166 27Q289 91 527 36L516 77Q331 137 206 97Z',wood,night)+circ(340,85,33,wood,metal)+circ(340,99,18,night)+rep(5,i=>pot(232+i*65,272,.7+.15*(i%3)))+rep(12,i=>g(225+i*24,134+(41*i)%84,path('M0 11Q-15 -7 0 -9Q15 -7 0 11Z','#b6fffc',ink)));break;
   case 1:art=rect(171,211,376,78,'#c5eee4')+rep(12,i=>g(215+i*26,207,ray('M0 0Q26 -49 4 -113','#ffefc7',9)+ray('M0 11Q26 47 4 65','#42677a',7)))+ray('M516 218Q530 248 505 273','#42677a',7);break;
   case 2:art=curtain()+face(355,155,gold,2.1)+path('M178 298L238 207Q355 274 470 207L545 298Z','#b96d44',night)+rep(7,i=>rect(255+i*30,233-(i-3)**2*3,25,25,i===4?night:'#f2dcaf',6,wood));break;
   case 3:art=path('M181 207Q247 191 313 207T441 207T541 207V292H181Z','#368698')+rep(10,i=>g(i<5?186+i*17:481+i%5*16,267,ray('M0 0Q-23 -42 1 -121','#acc879',5)+rect(-6,-130,12,42,metal,5),1,6*(i%4)-11))+shipWindow(351,137,1.27)+rep(3,i=>book(285+i*68,242+i%2*14,gold,.7));break;
   case 4:art=rep(24,i=>g(201+i*14,276,ray('M0 0V-81',gold,5)+rep(3,j=>g(0,-49-j*15,path('M0 0L-15 -13L0 -10L15 -13Z',gold))),1,Math.abs(i-12)>4?-30:0))+g(355,127,path('M0 -61L61 -7L0 69L-61 -7Z','#de664e',night)+ray('M0 -60V69Q5 88 42 95M-61 -7H61',gold,5),1,18);break;
   case 5:art=path('M149 268L293 176L411 171L553 246V302H149Z','#699559',night)+rep(3,i=>g(229+125*i,244-i%2*48,rect(-23,-48,46,97,wood,10,night)+rect(-33,-53,66,19,metal,5,night)+ray('M-21 11H21',mint,6)))+ray('M230 210Q344 263 471 210',gold,7);break;
   case 6:art=path('M348 247L162 297H216L371 254L493 305H565L372 236Z','#1b143b')+gem(353,251,1.7,mint)+gem(333,252,1,gold,-26)+gem(372,252,.89,mint,27);break;
   case 7:art=path('M160 229L334 163L550 202V298H160Z','#d4dded')+rep(10,i=>g(347+Math.cos(i*.55)*102,242+Math.sin(i*.55)*37,rect(-6,-13,12,22,'#485e75',6),1,i*32))+pipe('M492 57V162H406V202')+rep(3,i=>ray('M'+(347+i*18)+' 160q-19 -15 0 -35t0 -39','#fff6e8a8',6));break
  }
  art+=mist(48,mint)+(s.token?'':circ(360,178,75,'url(#riGlow)')+star(360,178,24,gold))
 }
 if(s.end)art+=banner(545,133,.87,s.end===1?-5:5,s.end===1?'#49877b':'#b36b4e')+mist(20,gold);
 if(s.back)art+=rep(4,i=>lamp(219+i*95,68,.37,s.end===1?mint:gold));
 const explorer=g(s.at===2||rare?432:287,329,'<ellipse rx="42" ry="9" fill="#090d17a0"/>'+rect(-20,-18,15,19,wood,5,night)+rect(6,-18,15,19,wood,5,night)+path('M-25 -15L-18 -49H18L26 -15Z','#317a7e',night)+path('M-32 -47Q-39 -80 0 -91Q36 -86 32 -47Q24 -24 0 -25Q-24 -24 -32 -47Z','#255c73',night)+circ(0,-55,23,night,metal)+circ(-9,-53,3,gold)+circ(9,-53,3,gold)+star(0,-81,6,gold)+ray('M-18 -30L13 -30L24 -20','#ffb153',7)+lamp(32,-32,.33),.87);
 return '<svg class="riScene" viewBox="0 0 720 374" role="img" aria-label="'+a.locale[s.at]+'，'+(s.gate?'通道已经打开':'四处调查')+'">'+
  '<defs><linearGradient id="riSky" x2="0" y2="1"><stop stop-color="'+mint+'"/><stop offset="1" stop-color="'+ink+'"/></linearGradient>'+
  '<linearGradient id="riFloor" x2="0" y2="1"><stop stop-color="#745747"/><stop offset="1" stop-color="#231f2e"/></linearGradient>'+
  '<radialGradient id="riGlow"><stop stop-color="'+gold+'" stop-opacity=".68"/><stop offset="1" stop-color="'+gold+'" stop-opacity="0"/></radialGradient>'+
  '<radialGradient id="riDepth"><stop stop-color="'+ink+'" stop-opacity="0"/><stop offset="1" stop-color="#0c1626" stop-opacity=".7"/></radialGradient>'+
  '<clipPath id="riWindow"><path d="M200 263V139Q210 54 360 47Q510 53 520 139V263Z"/></clipPath></defs>'+frame+art+explorer+'</svg>'
}

function clue(t){
 const q=t.quest;if(!q)return t.cleared?'门外的主路已通。支线的改变会留在本地。':'门外还有守卫。地表的主线和这里的委托可以分别推进。';
 return ({
  echo:'从树皮刻痕读出地表回声的顺序。'+(q.sequence||[]).map(k=>['低','中','高'][k]).join(' → '),
  tide:'西闸接安全长堤，东闸接短桥。两边都可抵达潮标，开双闸才露出沉船。',
  fracture:'西道安全，东道有秘密，也会惊动巡逻。击破一侧后，另一边将被封住。',
  lantern:'引索会牵动本灯和下一盏，末灯独立。由左往右检查，遇见暗灯才拉绳。',
  wind:'两条布尾朝北可开通主路。主线完成后再让两条都朝东，滑翔棚就能打开。',
  cargo:'将两只货箱各推三次。交班单上的青色封条在'+(q.safe==='a'?'西仓':'东仓')+'，另一边可能有埋伏。',
  prism:'井壁光序为 '+(q.target||[]).map(k=>['青','金','紫'][k]).join(' → ')+'。主路完成后倒着再排一次。',
  furnace:'开启主路需要 2 点压力，升到 3 会惊动巡逻。锁定主路后把余压送回 0 可再检查冷库。'
 })[q.type]||'地表线索会留在原处，出门后可按地图前往主线目标。'
}
function story(t,s,a){
 if(s.ask&&s.propose)return a.ends[s.propose-1][1]+' 确认后无法再选另一条路。';
 if(s.ask)return a.talk;
 if(s.at===2&&!s.gate&&s.report)return a.meet+' '+s.report;
 if(s.report)return s.report==='hint'?clue(t):s.report;
 if(s.at===4&&!s.token)return a.rare[0];
 if(s.end)return a.ends[s.end-1][s.back?2:1]+(s.back?'':' 离开本格再来看看。');
 if(s.a&&s.b)return a.npc+'认出了你找到的两件东西。听听对方有什么请求。';
 return [a.opening,s.a?a.clue[2]:'这里能看见另一条路。'+(s.cut?'捷径已经打开。':'附近有一处可以安全拆开的旧构件。'),s.gate?a.unlock:a.meet,s.b?a.proof[2]:s.broken?'障碍已经清除，里面露出了新的线索。':a.second,s.token?a.rare[3]:a.rare[0]][s.at]
}
function trail(){
 return '<section class="riLog">'+r.tiles.map((t,i)=>{
  const s=t.interior;if(!s)return '';
  const a=Rooms.areas[t.biome];
  return '<article><small>第 '+i+' 格 · '+a.name.join(' / ')+'</small><h3>'+a.task+'</h3><div>'+
   [s.a?a.clue[1]:'主楼待查',s.b?a.proof[1]:'邻屋待查',s.token?a.rare[2]:''].filter(Boolean).join('　·　')+'</div>'+
   '<p>'+(s.end?a.ends[s.end-1][Rooms.returned(r,s)?2:1]:s.a&&s.b?'两处证物已经齐全，返回后找'+a.npc+'。':'两处证物可以按任意顺序寻找。')+'</p></article>'
 }).join('')+'</section>'
}
function exit(){close();hud();save()}
function open(){
 if(screen!=='explore'||!Rooms.enter(r))return false;
 journal=false;mentorStage='';mealStage='';
 dlgSession=window.FogDialogue?.beginSession?.(currentProfile())||null;
 save();render();return true
}
// 只读预取本格导师赠书，绝不改写原局 r 或触发多次抽书。
function previewMentorBook(s){
 if(s.mentor)return window.FogArts?.byId[s.mentor]||null;
 if(s.at!==0||!r?.learning||!window.FogLearn?.offer)return null;
 try{
  const copy=JSON.parse(JSON.stringify({
   seed:r.seed,pos:r.pos,done:r.done,training:r.training,mechanism:r.mechanism,
   arts:r.arts,station:r.station,sea:r.sea,learning:r.learning,
   tiles:r.tiles.map(x=>({biome:x.biome,district:x.district,chest:x.chest,interior:x.interior}))
  }));
  const id=Rooms.study(copy,'mentor');
  return id?window.FogArts?.byId[id]||null:null;
 }catch{
  return null;
 }
}
function renderDlgCard(kind,dlg,serial){
 if(!dlg)return '';
 const p=currentProfile();
 if(dlg.exprIds?.length&&window.FogDialogue?.mark?.(p,dlg.exprIds,'heard',dlgSession,r.band))save();
 const lineIdx=dlg.en?dlgLines.push(dlg.en)-1:-1;
 const speakBtn=lineIdx>=0?btn(icon('sound'),'roomSay:'+serial+':'+lineIdx,'fogDlgSpeak','title="朗读英语" aria-label="朗读英语"'):'';
 const rows=(dlg.choices||[]).map(c=>{
  const idx=dlgChoices.push({kind,choice:c})-1;
  return btn('<b lang="en">'+dlgEsc(c.en)+'</b>'+(dlg.showZh&&c.zh?'<small>'+dlgEsc(c.zh)+'</small>':''),'roomDlg:'+serial+':'+idx,'fogDlgChoice')
 }).join('');
 return '<div class="fogDlg" data-dlg="'+kind+'"><div class="fogDlgHead"><span class="fogDlgWho">'+dlgEsc(dlg.speaker)+(dlg.role?'<small>'+dlgEsc(dlg.role)+'</small>':'')+'</span>'+speakBtn+'</div>'+
  (dlg.en?'<p class="fogDlgEn" lang="en">'+dlgEsc(dlg.en)+'</p>':'')+
  (dlg.showZh&&dlg.zh?'<p class="fogDlgZh">'+dlgEsc(dlg.zh)+'</p>':'')+
  (dlg.detail?'<p class="fogDlgNote">'+dlgEsc(dlg.detail)+'</p>':'')+
  (rows?'<div class="fogDlgRows">'+rows+'</div>':'')+'</div>';
}
function mentorDialogue(t,s,a,serial,art,known){
 if(s.at!==0||r.band>=5||!window.FogDialogue?.scene)return '';
 const preview=art||previewMentorBook(s);
 const status=art?(known?'known':'pending'):preview?'offer':'empty';
 const snap={
  biome:t.biome,at:s.at,status,
  book:preview?{id:preview.id,name:preview.name,index:preview.index,slot:preview.slot,en:preview.en,zh:preview.zh,story:preview.story}:null,
  stage:mentorStage||undefined,npc:a.npc,place:a.name[0],locale:a.locale[0],
  band:r.band,profile:currentProfile()
 };
 return renderDlgCard('mentor',window.FogDialogue.scene('mentor',snap),serial);
}
function mealDialogue(t,s,a,serial){
 if(t.biome!==5||r.band>=5||!window.FogDialogue?.scene)return '';
 if(!((s.a&&s.b&&!s.end&&s.ask)||s.end))return '';
 const snap={
  a:!!s.a,b:!!s.b,propose:s.propose,end:s.end,back:!!s.back,
  visits:r.sea?.visits||0,departure:s.departure,npc:a.npc,
  stage:mealStage||undefined,band:r.band,profile:currentProfile()
 };
 return renderDlgCard('meal',window.FogDialogue.scene('meal',snap),serial);
}
function books(t,s,a,serial,empty){
 if(!r.learning||!window.FogLearn?.offer)return '';
 const mentor=s.at<2,kind=mentor?'mentor':'scroll',id=s[kind];
 const art=window.FogArts?.byId[id],known=id&&r.learning.known.includes(id);
 const label=mentor?'导师 · '+a.npc:'卷轴 · '+a.name[1];
 const button=(name,act)=>btn(name,act,'riAct riStudy');
 let note='',action='';
 if(art){
  note='《'+art.name+'》 · '+(window.FogLearn.slotLabel?window.FogLearn.slotLabel(art):'F'+art.slot)+(known?' · 已领悟':' · 已入包，回到地表按 L 也可研习');
  action=known?button('技能书架','learnHub'):button('立即研习','learnRead:'+art.id)
 }else if(empty===kind)note='这里暂时没有新技能书。';
 else if(mentor&&s.at!==0)note='回到'+a.locale[0]+'，向'+a.npc+'请教本地招式。';
 else if(!mentor&&s.at!==3)note='到'+a.locale[3]+(s.b?'领取分区技能书。':'，找到「'+a.proof[1]+'」后即可开卷。');
 else if(!mentor&&!s.b)note='找到「'+a.proof[1]+'」后即可开卷。';
 else{
  const zone=window.FogArts?.zones[mentor?t.biome:8+t.district];
  note=(zone||'本地')+'技能书 × 1 · 每格限领一次'+(mentor?'，优先补齐空栏':'');
  action=button(mentor?'请教导师':'打开卷轴','roomStudy:'+serial+':'+kind)
 }
 const dlg=mentor?mentorDialogue(t,s,a,serial,art,known):'';
 return '<div class="riBooks" aria-live="polite"><div><b>'+icon('book')+' '+label+'</b><small>'+note+'</small></div>'+action+'</div>'+dlg
}
function render(empty=''){
 const s=Rooms.enter(r);if(!s)return;
 const t=r.tiles[r.pos],a=Rooms.areas[t.biome],which=s.at>=2?1:0;
 const serial=++ticket;
 dlgChoices=[];dlgLines=[];
 shown=journal?[]:Rooms.actions(a,s);
 const action=(o,cls='',label='')=>btn((o.quiz?icon('book'):'')+(label||o.title),'roomUse:'+serial+':'+o.id,'riAct '+cls,
  (o.kind==='plan'&&s.plan===+o.id.slice(-1)?'aria-pressed="true" ':'')+'title="'+(o.quiz?'答一题 · ':'')+o.title+'"');
 const walk=shown.filter(o=>o.kind==='walk'),commands=shown.filter(o=>o.kind!=='walk');
 const focus=commands.find(o=>o.kind==='talk'||o.id==='decide')||commands.find(o=>o.id==='gate')||commands.find(o=>o.kind!=='plan'&&o.kind!=='decision'&&o.kind!=='change');
 const stamp='<div class="riSeal"><b>'+a.task+'</b><span>'+(s.end?(s.back?'回访':'已结局'):'证物 '+(+!!s.a+ +!!s.b)+' / 2')+'</span></div>';
 const route=walk.map(o=>action(o,'riLink',(o.target===2&&s.at===1||o.target===1&&s.at===2?'↗ '+a.shortcut+' · ':'→ ')+a.locale[o.target])).join('');
 const tabs=btn(journal?'返回房间':'沿途手记','roomLog','riLogBtn')+btn('回到地表','close','riLogBtn');
 const mealCard=journal?'':mealDialogue(t,s,a,serial);
 const scene='<div class="riMain"><div><div class="riArt">'+paintScene(t,s,a)+
  walk.slice(0,2).map((o,i)=>action(o,'riTag riTag'+i,(i?'':'‹ ')+a.locale[o.target]+(i?' ›':''))).join('')+
  (focus?action(focus,'riTag riUse','◆ '+focus.title):'')+
  '<span class="riWhere">'+a.locale[s.at]+'</span></div>'+
  '<div class="riRoute">'+route+'</div>'+books(t,s,a,serial,empty)+'</div>'+
  '<aside class="riText">'+stamp+'<div class="riEvidence">'+[s.a?a.clue[1]:a.name[0]+' · 待查',s.b?a.proof[1]:a.name[1]+' · 待查'].map((v,i)=>'<span'+((i?s.b:s.a)?' class="riFound"':'')+'>'+v+'</span>').join('')+'</div>'+
  '<p aria-live="polite">'+story(t,s,a)+'</p>'+mealCard+
  '<div class="riActs">'+commands.map(o=>action(o,(o.kind==='plan'?'riPlan':o.kind==='change'?'riChange':'riChoice')+(o===focus?' riFocus':''))).join('')+'</div>'+
  (s.rare?'<div class="riRare">'+icon('star')+(s.token?'已收录 · '+a.rare[2]:a.locale[4]+' · '+(s.at<3?'在'+a.locale[3]+'寻找异常':s.at===3?'附近有异常':'稀有景观'))+'</div>':'')+
  '</aside></div>';
 const body='<section class="riVisit" style="--riTint:'+a.ink[1]+';--riGold:'+a.ink[2]+'">'+(journal?trail():scene)+
  '<div class="riFoot"><small>'+icon('book')+' 机关答错扣最大生命 4%　·　调查、试排与移动免费</small><div>'+tabs+'</div></div></section>';
 dialog('interiors','第 '+r.pos+' 格　/　'+G.cfg.biomes[t.biome]+'　/　'+a.en[which].toUpperCase(),journal?'沿途手记':a.name[which]+'　·　'+a.locale[s.at],body,exit,true)
}
function runCommand(o){
 const run=r,t=r.tiles[r.pos],rev=ticket,at=t.interior.at;
 const apply=()=>{
  if(run!==r||r.done||r.tiles[r.pos]!==t||rev!==ticket||t.interior.at!==at)return;
  if(Rooms.perform(r,o.id,true))save();
  mealStage='';
  if(o.kind==='walk')mentorStage='';
  render()
 };
 if(o.quiz)sideQuiz('rooms_'+r.pos+'_'+o.id,apply,render);
 else apply();
}
function act(action,v,z){
 if(action!=='roomUse'&&action!=='roomLog'&&action!=='roomStudy'&&action!=='roomDlg'&&action!=='roomSay')return false;
 if(modalKey!=='interiors'||screen!=='explore'||!r?.sea||r.done)return true;
 if(action==='roomLog'){journal=!journal;render();return true}
 if(action==='roomSay'){
  if(+v===ticket&&dlgLines[+z])window.FogDialogue?.speak?.(dlgLines[+z]);
  return true
 }
 if(action==='roomDlg'){
  const entry=dlgChoices[+z];
  if(journal||+v!==ticket||!entry)return true;
  const {kind,choice}=entry;
  if(choice.exprIds?.length&&window.FogDialogue?.mark?.(currentProfile(),choice.exprIds,'spoken',dlgSession,r.band))save();
  if(kind==='mentor'){mentorStage=choice.next||'';render();return true}
  if(kind==='meal'){
   if(choice.gameAct){
    const target=shown.find(x=>x.id===choice.gameAct);
    if(target){
     if(choice.gameAct==='memory')mealStage=choice.next||'';
     const run=r,t=r.tiles[r.pos],rev=ticket,at=t.interior.at;
     const apply=()=>{
      if(run!==r||r.done||r.tiles[r.pos]!==t||rev!==ticket||t.interior.at!==at)return;
      if(Rooms.perform(r,target.id,true))save();
      if(choice.gameAct!=='memory')mealStage='';
      render()
     };
     if(target.quiz)sideQuiz('rooms_'+r.pos+'_'+target.id,apply,render);
     else apply();
     return true
    }
   }
   mealStage=choice.next||'';render();return true
  }
  return true
 }
 if(action==='roomStudy'){
  if(journal||+v!==ticket)return true;
  const id=Rooms.study(r,z);
  if(id)save();
  render(id?'':z);
  return true
 }
 const o=shown.find(x=>x.id===z);
 if(+v!==ticket||!o)return true;
 runCommand(o);
 return true
}
return {open,act};
})();

// 署名：Codex（OpenAI）｜2026-12-26｜失铃关栈在两种语言下共用答题反馈。
// 署名：Codex（OpenAI）｜2026-12-25｜沿途纸签、会变化的图景与正式冒险中的失铃关栈。原关栈图集与事件故事沿用项目作者署名。
function storySync(run){window.FogTales.sync(run)}
function storyInfo(run,index){
 const v=window.FogTales.view(run,index);
 return v?v.title+(v.s.over?' · 回访':v.after?' · 回音':v.allowed?' · 可选择':' · 线索'):''
}
function storyReport(run){return tideStories.report(run)}
function enterStory(){tideStories.enter()}
function enterPort(){tideStories.port()}
function storyAction(action,v,z){return tideStories.act(action,v,z)}
const tideStories=(()=>{
 const tales=window.FogTales;
 const palettes=[['#23615f','#97c986','#f9c871'],['#214766','#64c2c7','#f5bb69'],['#3f7291','#f0cb80','#ffc7a1'],['#4b3344','#c27049','#ffbe53'],['#233e69','#58bdc2','#a4f0ff'],['#372749','#ac5077','#ffce7f'],['#344260','#88b4b4','#ffffbb'],['#183255','#4c8eaa','#b3f3f9']];
 const worldSigns=['林','锚','帆','轮','晶','灯','针','鲸','步'];
 const smallNames=['靴底的蘑菇','寄居蟹的票','沉甸甸的袜子','空碗','迟到的问候','月光','帽檐','回声杯'];
 const notes=['手绘小路','搬家的信','幕布背面','送餐图','底片','手写菜单','道谢卡','航行乐谱'];
 const live=()=>screen==='explore'&&r?.sea&&!r.done&&!r.battle&&!r.training&&!r.mechanism&&r.hp>0;
 const exit=()=>{close();hud();save()};
 const label=n=>String(n).padStart(2,'0');
 const mark=(a,b)=>'<span class="stTag">'+a+(b?' · '+b:'')+'</span>';
 const line=(a,b)=>'<div class="stLine"><b>'+a+'</b><span>'+b+'</span></div>';
 const noteButton=(name,action,primary=false,more='')=>btn(name,action,'stButton'+(primary?' stGold':''),more);
 function report(run){
  const rows=[];
  (run?.sea?.tales||[]).forEach((s,k)=>{
   if(!s||!s.over&&!s.read&&s.pick===null)return;
   const v=tales.view(run,6*k+s.at);
   if(!v)return;
   const result=(s.chain&&v.after&&v.through===4?v.after[2]+' ':'')+v.result;
   rows.push('<div class="stReport">'+token(s.zone,s.chain,v.s.pick)+'<div><small>'+v.region+'　·　'+(s.chain?notes[s.zone]:smallNames[s.zone])+'　/　'+v.chapter+'</small><b>'+v.title+'</b><span>'+(result||v.text)+'</span></div></div>')
  });
  const p=run?.sea?.port;
  if(p&&(p.met||p.found||p.pearl||p.ledger||p.gift))rows.push('<div class="stReport">'+icon('bell')+'<div><small>沉钟港　·　第 07 格</small><b>失铃关栈'+(p.gift?' · 平安回执':'')+(p.pearl?' · 月影拓片':'')+'</b><span>'+(p.gift?endBell(p):p.found?'铃舌下的绒布绣着「槐」。再去账房找守港人。':p.ledger?'归港货签，两短一长。星先响，月回应，帆船最后靠岸。':'手铃的铃舌丢了。')+'</span></div></div>');
  return rows.length?'<section class="stReportList"><h3>沿途见闻</h3>'+rows.join('')+'</section>':''
 }
 function token(k,chain,pick){
  const body=chain?[
   '<path d="M30 8v48M10 17h33l10 7-10 7H10zM6 42l10-6h34v12H16z"/>',
   '<path d="M8 15h48v34H8zM8 15l24 20 24-20M8 49l17-19m31 19L39 30"/>',
   '<path d="M10 12h44v32H10zm5 32-6 10m40-10 6 10M25 22l14 6-14 7z"/>',
   '<path d="M8 30h48q-2 20-24 20T8 30zm15 24h18M17 11q-4 6 2 8t1 6M32 7q-5 7 1 10t0 8M44 10q-5 6 1 9t0 6"/>',
   '<path d="M6 19h12l5-7h17l6 7h12v32H6z"/><circle cx="32" cy="34" r="11"/><path d="M49 25h2"/>',
   '<path d="M7 34Q24 10 44 30l12-8v23l-12-7Q24 54 7 34zM21 24q8 10 0 20M15 32h1"/>',
   '<path d="M6 32q26-42 52 0Q45 23 32 32 19 23 6 32zM32 8v40q0 15-12 5"/>',
   '<path d="M12 47C-9 5 70-4 52 45l-14 8H24zM17 23l11 26M32 14v34M46 22l-10 27M20 54h24"/>'
  ]:[
   '<path d="M13 8h25v23q21 3 18 15H13zM13 15h25M13 51h43"/>',
   '<path d="M14 14q18-7 36 0l2 32q-20 11-40 0zM14 18q18 6 36 0M13 41q19 6 38 0M24 20l-1 30m17-30 1 30"/>',
   '<path d="M14 7h28v24l10 9q8 11-9 15L25 44q-11-5-11-16zM14 16h28m-6 36 9-15"/>',
   '<path d="M7 32h50q-2 18-25 18T7 32zM20 54h24M12 26q5-17 20-17t20 17zM28 7h8"/>',
   '<path d="M15 16l18-9 16 9v20H15zM23 38l-4 15h26l-5-15M24 23v3m16-3v3"/>'+(pick===1?'<path d="M6 43l13 2m35-3-12 3"/>':'<path d="M20 43 7 31M43 43l13-22"/>'),
   pick===1?'<circle cx="32" cy="32" r="22"/>':'<path d="M42 8A25 25 0 1 0 55 44 25 25 0 0 1 42 8z"/>',
   '<path d="m14 40 3-24q16-8 30 0l4 24m-36-8q18 5 35 0M5 40q26 7 54 0M5 40q25 22 54 0"/>',
   '<path d="M9 21h35l-4 22q-14 15-27 0zm36 4q25 0-3 13M7 54h45M14 11q5-6 10 0t10 0 10 0"/>'
  ];
  return '<svg viewBox="0 0 64 64" aria-hidden="true" class="stToken" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">'+body[k]+'</svg>'
 }
 function painting(v){
  const {zone:k,s,after}=v, [high,low,warm]=palettes[k],settled=s.over||after&&v.through===4;
  const hills=['M0 188l72-84 30 20 80-74 127 129 90-77 70 60 69-83 132 80v115H0','M0 166q134-67 278 0t180-33L700 96v180H0','M0 130l99 29 30 60h120l31-47h171l66-71 168-24v178H0','M0 120h70v28h78V91h58v25h81v80h119V92h50v45h36V72h51v50h110v130H0','M0 30l85 101L129 41l65 121 40-28 94 55 92-74 21 26 57-99 62 116 107-65v165H0','M0 130q79 73 158 0t158 0 158 0 186 0v132H0','M0 78l80 82 110-80 110 83 115-71 87 42 128-89v202H0','M0 190q65-105 250-60l152 42q62 0 116-51l120 8v116H0'];
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const silhouettes=[
   repeat(5,i=>'<path transform="translate('+(23+i*134)+' '+(191-i%2*24)+') scale('+(1+i%2*.5)+')" d="M-4 10v-28h-30l17-23h-10l18-23h-8l16-33 16 33H9l18 23H17l17 23H4v28"/>'),
   '<path d="M345 127l39 70h150l55-70q-85 13-244 0M416 129V20h6v109m-11-93-42 71h42zm17-8v81h67zM345 127l39 70 47 2z"/>',
   '<path d="M396 169 524 32l-19 117-35-21-19 32zM65 0l75 44 65-31 15-13"/>',
   '<path d="M55 143V58h40v85zm47-21V13h28v102zm420 0V47h37v99zM0 184h640v8H0z"/>',
   '<path d="M38 159 92 47l54 60-9 50zm380 19 65-136 58 91 40-59 14 92z"/>',
   repeat(5,i=>'<g transform="translate('+(52+i*122)+' '+(30+Math.sin(i*.8)*33)+')"><path d="M-13-6h26v44h-26zM0-84V58" stroke="#132537" stroke-width="4"/><ellipse cy="16" rx="17" ry="20" fill="'+warm+'"/></g>'),
   '<circle cx="421" cy="141" r="94" fill="none" stroke="#162635" stroke-width="7"/><path d="M421 59v82l64 16" stroke="#182c36" stroke-width="8" fill="none"/>'+repeat(12,i=>'<path transform="rotate('+i*30+' 421 141)" d="M418 60h6v9h-6z"/>'),
   '<path d="M14 146q130-68 276 1l113 20 76-56q-6-32 38-53l9 36q37-14 77-4-31 39-78 33l-86 94H38z"/><path d="M419 85q-41-83-85-27 61-11 85 27" fill="#aeebe0"/>'
  ];
  return '<div class="stPainting" style="--stHue:'+warm+'"><svg class="stLandscape" viewBox="0 0 620 269" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
   '<defs><linearGradient id="stTone" x2="0" y2="1"><stop stop-color="'+high+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient></defs><rect width="620" height="269" fill="url(#stTone)"/>'+
   '<circle cx="482" cy="72" r="42" fill="'+warm+'" opacity=".8"/><g fill="#ffefd4">'+repeat(42,i=>'<circle cx="'+(i*113%622)+'" cy="'+(i*i*43%152)+'" r="'+(.4+i%3*.55)+'" opacity=".5"/>')+'</g>'+
   '<path d="'+hills[k]+'" fill="#122938" opacity=".46"/><g fill="#102a32" opacity=".78">'+silhouettes[k]+'</g><path fill="#0c2029" d="M0 170q166 45 291 22T620 161v125H0z"/>'+
   '<g opacity=".66" fill="'+warm+'">'+repeat(22,i=>'<ellipse cx="'+(i*71%625)+'" cy="'+(199+i*i*23%69)+'" rx="'+(1.5+i%7)+'" ry=".9"/>')+'</g></svg>'+
   '<div class="stMedal">'+token(k,s.chain,s.pick)+'</div><div class="stCaption">'+v.chapter+'　/　'+v.region+'</div>'+
   '<div class="stRibbon">'+(settled?after?after[0]:'路过的故事':v.person)+'</div>'+
   (after&&(k===4&&s.chain&&s.pick===1||k===3&&!s.chain||k===1&&!s.chain&&s.pick===1||k===5&&!s.chain)&&settled?'<span class="stCameo">'+portrait(r.job||'scout')+'</span>':'')+'</div>'
 }
 function play(ids,offset=0){
  const modal=modalKey,seed=r.seed;
  ids.forEach((id,i)=>setTimeout(()=>{
   if(modalKey!==modal||r?.seed!==seed)return;
   const wave=$('panel').querySelectorAll('.stEcho')[i+offset];if(wave)wave.classList.add('heard');
   if(profile.sound)sound(['tap','shield','skill','hit','good','open','tap','gate','tap'][id]||'tap')
  },i*345))
 }
 function makeStory(){
  const v=tales.view(r,r.pos);if(!v)return;
  const {s,i,zone:k,k:layer,through,plot:t,after,allowed}=v;
  const intro=s.chain&&v.result&&i>=3?(after?'你选择了「'+after[0]+'」。':'当时你只是路过。'):v.text;
  const future='第 '+(layer*6+4)+' 格主任务完成后，回来看看这里有何变化。';
  let tip=s.over?after?'这里记得你的选择。':'即使没有停留，他们也继续过着自己的生活。':after?future:allowed?'任选一项，离开也可以。第 '+(layer*6+4)+' 格主任务完成前仍能决定。':'沿本幕路线继续走。线索会留在这里。';
  if(s.chain&&after&&i===4)tip='第 '+(layer*6+s.at)+' 格的旧地也有了变化。';
  const choices=allowed?v.choices.map(([name],pick)=>noteButton(name,'paperDecision:'+v.chapter+':'+pick,true)).join(''):'';
  let extra='';
  if(k===7){
   const ids=s.chain?v.notes.slice(0,through===1?1:through===2?2:3):v.notes;
   if(s.chain&&(after||s.over))ids.unshift(!after?4:s.pick===0?8:7);
   extra='<div class="stEchoes">'+ids.map((id,j)=>'<span class="stEcho" data-track="'+id+'">'+worldSigns[id]+'<small>'+tales.echoes[id]+'</small></span>').join('')+'</div>'+
    noteButton(icon('signal')+' 回听来路','paperListen:'+v.chapter)
  }
  const prior=s.chain?'<details class="stPrior"><summary>回看沿途线索</summary>'+line('第 '+(layer*6+s.at)+' 格',t[2])+(through>=(k===3?3:2)?line('第 '+(layer*6+(k===3?3:2))+' 格',t[3]):'')+(through>=3&&!v.waitTide?line('决定',t[4]):'')+'</details>':'';
  const text=s.chain&&k===3&&i===3?t[3]+intro:intro;
  dialog('seaEvent','PAPER TRAIL　/　'+v.region+'　·　'+label(r.pos),v.title,
    '<div class="stGrid"><section>'+painting(v)+extra+'</section><section class="stStory">'+mark(v.person,s.over?'回访':after?'已决定':allowed?'留个主意':'沿途线索')+
    '<p>'+text+'</p>'+(v.result?'<div class="stResult">'+v.result+'</div>':'')+prior+
    '<div class="stChoices">'+choices+'</div><small class="stTip">'+tip+'</small>'+
    noteButton('回到地表','close')+'</section></div>',exit,true)
 }
 function enter(){
  if(!live())return;
  storySync(r);const v=tales.view(r,r.pos);if(!v)return;
  v.s.read|=1<<(v.i-1);save();makeStory()
 }
 const rooms={dock:'关栈码头',house:'关栈账房',cellar:'潮下石窖',room:'铸铃密室',shell:'月贝洞',keeper:'守港人的灯下'};
 const bells=['月 · 短','帆 · 长','星 · 短'],pitches=[1,3,4];
 const endBell=p=>p.gift==='ferry'?'渡船的船头挂上了小铃。两短一长，远处的岸也应了一声。':'关栈门楣挂上了小铃。第一声响过，趴在船账上的橘猫翻了个身。';
 const sheets=[];
 function art(i){
  const n=1+Math.floor(i/4);
  // 署名：Codex（OpenAI）｜2026-12-25｜网页版按关栈所在房间复用对应场景图。
  if(window.FogPages)return window.FogPages.port[n-1];
  if(!sheets[n]){
   const src=window.FogPreviewPages?.port||'';
   const attr='id="sheet'+n+'">';
   const start=src.indexOf(attr);
   if(start<0)return '';
   const at=start+attr.length;
   const url=src.slice(at,src.indexOf('<',at)).trim();
   if(!url.startsWith('data:image/png;base64,'))return '';
   sheets[n]=url
  }
  return sheets[n]
 }
 const dockOpen=()=>live()&&r.pos===7&&r.sea.route[1]===1&&r.sea.port;
 const lowTide=()=>!!r.tiles[9]?.cleared;
 const portKey=(p,code)=>'paperPort:'+p.loc+':'+code;
 const tideHint=p=>p.gift?'平安回执已收录。回访仍能听见这只手铃。':p.found?'带铃舌去找槐婆婆。':p.opened?'打开密室旧铜匣，取回手铃的铃舌。':!lowTide()?'完成第 9 格主任务后回访，潮水才会退去。':!p.broken?'桥下拱门和账房暗门都能通往石窖。':'按船账提示排列三口钟，拉摇柄打开铜匣。';
 function portScene(p){
  const low=lowTide(),links=[];
  function add(code,name,x,y,hot=false){links.push({code,name,x,y,hot})}
  let picture,title,copy;
  switch(p.loc){
   case 'dock':
    picture=low?1:0;title=low?'退潮后的拱门':'半截桅杆';
    copy=low?'水退到乱石后，木梯底下有盏小灯。桥下的拱门正对账房暗门。':'三天没有回音了。槐婆婆仍守在码头，每有船影，她就晃晃手里的哑铃铛。';
    add('house','关栈账房',24,44,true);add('keeper','槐婆婆',50,65);
    if(low){add('cellar','桥下拱门',18,81,true);add('gauge','看潮尺',73,44)}
    else{add('gauge','看潮尺',74,53);add('wreck','桅杆',84,24)}
    if(p.gift==='ferry')add('ring','渡船手铃',80,77);
    break;
   case 'house':
    picture=2;title='木地板下的潮声';copy='羽毛笔压着一本旧船账。'+(low?'铁环落在地板上，木板下面滴水声传得很远。':'地板上的铁环跟着潮水，一起一落。');
    add('ledger','翻船账',25,55,true);add('model','瓶中船',77,30);add('hatch',low?'地板暗门 ↓':'检查暗门',76,71,low);
    if(low)add('keeper','找槐婆婆',48,40);
    if(p.gift==='house')add('ring','门楣手铃',30,18);
    add('dock','出门',22,83);
    break;
   case 'cellar':
    picture=p.broken?4:3;title=p.broken?'门后透出金光':'松脱的封板';
    copy=(p.broken?'碎木散在门边，里面传来发条声。':'拱门上有两颗钉子浮了起来，缝里透着橙色的光。')+(p.drained?' 水帘背后出现洞口。':p.rare?' 银色水纹正逆流上行。':' 旧支渠早已干涸。');
    add(p.broken?'room':'planks',p.broken?'铸铃室':'拆下封板',81,46,true);add('wheel','红阀轮',17,48,p.rare&&!p.drained);
    add('stream',p.drained?'月贝洞':'水道深处',44,40,p.drained);add('house','爬回账房',71,82);add('dock','桥下出口',23,84);
    break;
   case 'room':
    picture=5;title=p.opened?'开启的旧铜匣':'复原归港信号';
    copy=p.opened?p.found?'铃舌下的绒布绣着一个「槐」字。':'铜匣里躺着小小的黄铜铃舌。绒布上绣着「槐」。':'按顺序点选三口钟，每口一次。预排不计答题，拉摇柄才会驱动机关。';
    if(!p.opened){add('n0','月纹 · 短',26,31);add('n1','帆船 · 长',51,43);add('n2','星纹 · 短',76,27)}
    add('box',p.opened&&!p.found?'取铃舌':'旧铜匣',54,74,p.opened&&!p.found);
    add('cellar','回石窖',17,82);break;
   case 'shell':
    picture=6;title='月贝洞';copy=p.pearl?'珍珠仍留在原地。手记上多了一轮洞顶的满月。':'退去的水帘后，银贝张开了。珍珠上倒映着洞顶的一轮满月。';
    add('pearl',p.pearl?'看拓片':'拓下月影',62,50,true);add('fall','水帘',24,39);add('cellar','回石窖',27,80);break;
   case 'keeper':
    picture=7;title=p.gift?'平安回执':p.found?'第一只手铃':'槐婆婆的委托';
    copy=p.gift?endBell(p):p.found?'「以前渡船靠岸摇两下，屋里的人再应一声。你说这只手铃，先给谁？」':'「一不留神，铃舌就掉了。楼下有间铸铃室，得等潮退了才能进去。找到它，就来账房找我。」';
    if(p.gift)add('ring','听一声',54,62,true);
    add('house','去账房',22,78);add('dock','回码头',78,78);break
  }
  return {picture,title,copy,links}
 }
 function renderPort(message=''){
  const p=dockOpen();if(!p)return;
  const low=lowTide();
  if(!Object.hasOwn(rooms,p.loc)||!low&&['cellar','room','shell'].includes(p.loc)||!p.drained&&p.loc==='shell'||!p.broken&&p.loc==='room')p.loc='dock';
  const {picture,title,copy,links}=portScene(p);
  const on=(key,name,hot=false,extra='')=>noteButton(name,portKey(p,key),hot,extra);
  const points=links.map(a=>btn(a.name,portKey(p,a.code),'stPin'+(a.hot?' lit':''),'style="left:'+a.x+'%;top:'+a.y+'%"')).join('');
  let action='';
  if(p.loc==='room'&&!p.opened){
   action='<div class="stOrder">'+[0,1,2].map((_,i)=>'<span>'+(p.seq[i]!=null?bells[p.seq[i]]:i+1)+'</span>').join('')+'</div><div class="stChoices">'+
     on('reset','重新排列')+on('turn','摇柄答题',true,p.seq.length===3?'':'disabled')+'</div>'
  }else if(p.loc==='keeper'&&p.found&&!p.gift){
   action='<div class="stChoices">'+on('ferry','交给渡船',true)+on('stay','留在关栈',true)+'</div><small class="stTip">只能选一处。手铃与沉船绞盘的大钟互不影响。</small>'
  }else if(p.loc==='cellar'){
   action='<small class="stTip">带书本的操作需要答题。答错扣最大生命的 4%，通道保持原样。</small>'
  }
  const clues=[p.ledger?'船账 · 两短一长。星先响，月回应，最后一声把帆船领回港。':'',p.model?'瓶中船 · 我总是最后一个靠岸。':'',p.gift?'平安回执 · '+endBell(p):p.found?'失物 · 槐婆婆的铃舌':'',p.pearl?'月影拓片 · 一轮倒映在珍珠里的满月。':''].filter(Boolean);
  const side=mark(low?'退潮':'高水位',rooms[p.loc])+'<h3>'+title+'</h3><p>'+copy+'</p>'+(message?'<div class="stResult" role="status">'+message+'</div>':'')+action+'<small class="stTip">'+tideHint(p)+'</small>'+
    (clues.length?'<details class="stPrior" '+(p.loc==='room'&&!p.opened?'open':'')+'><summary>手记 · '+clues.length+'</summary>'+clues.map(s=>'<p>'+s+'</p>').join('')+'</details>':'')+
    noteButton('回到地表','close');
  const photo='<div class="stPhoto"><img alt="'+title+'" id="stPortPic" style="left:'+(picture%2?'-100.5%':'-.5%')+';top:'+(picture%4<2?'-.5%':'-100.5%')+'">'+points+'</div>';
  dialog('seaPort','SUNKEN QUAY　/　沉钟港　·　第 07 格','失铃关栈',
    '<div class="stGrid stPortGrid"><section>'+photo+'<div class="stRoute">'+links.map(a=>on(a.code,(['planks','wheel'].includes(a.code)&&a.hot?icon('book'):'')+a.name,a.hot)).join('')+'</div></section><section class="stStory">'+side+'</section></div>',exit,true);
  const pic=$('stPortPic'),ur=art(picture);if(pic&&ur)pic.src=ur
 }
 function port(){
  if(!live())return;
  storySync(r);
  const p=dockOpen();if(!p)return;
  p.seen=true;save();renderPort()
 }
 function quiz(key,allowed,done){
  const p=dockOpen();if(!p||!allowed(p))return;
  const seed=r.seed;
  sideQuiz('quay7-'+key,()=>{
   if(r?.seed!==seed||!dockOpen()||p!==r.sea.port||!allowed(p))return;
   const line=done(p);save();renderPort(line)
  },()=>renderPort())
 }
 function handlePort(loc,cmd){
  const p=dockOpen();if(!p||p.loc!==loc||modalKey!=='seaPort')return;
  const later=lowTide(),message=[];
  if(!portScene(p).links.some(a=>a.code===cmd)&&
      !(loc==='room'&&!p.opened&&['reset','turn'].includes(cmd))&&
      !(loc==='keeper'&&p.found&&!p.gift&&['stay','ferry'].includes(cmd)))return;
  const go=to=>{p.loc=to;if(to==='keeper')p.met=true};
  if(Object.hasOwn(rooms,cmd))go(cmd);
  else switch(cmd){
   case 'gauge':message.push(later?'水尺露出三盏航灯。退潮以后，桥下的门一直开着。':'第三盏航灯亮后退潮。完成第 9 格主任务，再从海图返回这里。');break;
   case 'wreck':message.push('大钟和货舱共用一座绞盘。它们与槐婆婆的手铃分开，退潮后可从地表地标查看。');break;
   case 'ledger':p.ledger=true;message.push('星先响，月回应，最后一声把帆船领回港。货签旁还有两道短痕和一道长痕。');break;
   case 'model':p.model=true;message.push('瓶底刻着「我总是最后一个靠岸」。');break;
   case 'hatch':if(later)go('cellar');else message.push('海水顶住了暗门。等到第 9 格主任务完成再来。');break;
   case 'planks':return quiz('plank',q=>lowTide()&&q.loc==='cellar'&&!q.broken,q=>{q.broken=true;return '拔掉松钉，封板散在脚边。右边的铸铃室可以进去了。'});
   case 'wheel':
    if(!p.rare||p.drained)message.push(p.drained?'阀轮已开，水帘背后有一条小路。':'阀轮锈死。只剩一条干涸的支渠。');
    else return quiz('wheel',q=>lowTide()&&q.loc==='cellar'&&q.rare&&!q.drained,q=>{q.drained=true;return '银色的水退去了。水道后面露出月贝洞。'});
    break;
   case 'stream':if(p.drained)go('shell');else message.push(p.rare?'有银色水纹在逆流。转动红阀轮可以引开积水。':'普通支渠早已干涸，这里没有暗洞。');break;
   case 'pearl':p.pearl=true;message.push('你用一张薄纸拓下月影，珍珠仍在贝壳里。');break;
   case 'fall':message.push('水珠顺着石壁往上爬。');play([1,4,1]);break;
   case 'n0':case 'n1':case 'n2':{
    const n=Number(cmd[1]);
    if(!p.seq.includes(n)){p.seq.push(n);play([pitches[n]])}
    else message.push('每口钟只用一次。可免费重排。');break
   }
   case 'reset':p.seq=[];break;
   case 'turn':{
    if(p.seq.length!==3)return;
    const order=p.seq.join(''),attempt=p.attempt;
    return quiz('bell-'+attempt,q=>q.loc==='room'&&!q.opened&&q.seq.join('')===order&&q.attempt===attempt,q=>{
     q.attempt++;
     if(order==='201'){q.opened=true;return '星、月、帆船。两短一长，旧铜匣的齿轮松开了。'}
     q.seq=[];return '单词答对了，钟声的先后还不对。可以重排，不额外扣血。'
    })
   }
   case 'box':if(p.opened){p.found=true;message.push('黄铜铃舌收进委托手记。绒布上的「槐」字说明了失主的名字。')}else message.push('锁孔是三道刻痕，前两道短，最后一道长。');break;
   case 'stay':case 'ferry':p.gift=cmd==='stay'?'house':'ferry';message.push('平安回执已收入海图。');play([4,1,3]);break;
   case 'ring':message.push(endBell(p));play([4,1,3]);break;
   default:return
  }
  save();renderPort(message.join(''))
 }
 function act(action,v,z){
  if(!['paperDecision','paperListen','paperPort'].includes(action))return false;
  if(!live())return true;
  if(action==='paperPort'){handlePort(v,z);return true}
  if(modalKey!=='seaEvent')return true;
  const a=tales.view(r,r.pos);if(!a||a.chapter!==v)return true;
  if(action==='paperDecision'&&tales.decide(r,r.pos,+z)){
   save();makeStory();
   if(v==='S04')play([0,3,0,4,1,0,3]);
   if(v==='S08')play([a.notes[+z]],+z)
  }else if(action==='paperListen'&&a.zone===7){
   const ids=a.s.chain?a.notes.slice(0,Math.min(3,a.through)):a.notes.slice();
   if(a.s.chain&&(a.after||a.s.over))ids.unshift(!a.after?4:a.s.pick===0?8:7);
   for(const el of $('panel').querySelectorAll('.stEcho'))el.classList.remove('heard');
   play(ids)
  }
  return true
 }
 return {enter,port,act,report}
})();

// 署名：Codex（OpenAI）｜2026-12-27｜接入既有法术的自由栏显示与反馈。
// 署名：Antigravity（Google DeepMind）｜2026-12-27｜技能研习题面与答后讲解接入自动发音偏好与快捷点读按钮。
// 署名：Codex（OpenAI）｜2026-12-26｜显示独立法术与当局掉率，研习完成后优先填空，满栏可去招式录选择替换。
// 署名：Codex（OpenAI）｜2026-12-25｜技能书架、战利品、三词研习、续答与装配。
// 署名：Codex（OpenAI）｜2026-12-26｜研习界面增加远海法术来源及本区优先规则。
const L=window.FogLearn;
let readingId=null,lessonBack=close;
function lessonBadge(){
 const n=r.learning?r.learning.books.length+L.pending(r).length:0;
 return n?'<b class="learnBadge">'+n+'</b>':''
}
function lessonPending(b){
 const o=r?.learning?.offers[b.lessonKey];
 return !!o&&!o.chosen
}
function lessonBar(n){
 return '<span class="lBar" aria-label="已答对 '+n+' 题">'+[1,2,3].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'<b>'+n+' / 3</b></span>'
}
function scrollCard(id,act,label,info=''){
 const a=FogArts.byId[id];
 const kind=a.spell?FogSpellFX.icon(a)+' '+L.slotLabel(a)+' · 法术　◆'+a.mana:
   icon(artIcons[a.slot-1])+' '+L.slotLabel(a)+' · '+FogArts.base[a.slot-1]+'　◆'+FogArts.price[a.slot-1];
 return btn('<small>'+kind+'　/　'+a.zone+'</small><strong>'+a.name+'</strong><p>'+(a.spell?a.outcome+'。':a.desc)+'</p>'+info+'<span class="lGo">'+label+icon('arrow')+'</span>',act,'lCard','style="--tint:'+inkColors[a.index]+'"')
}
function lessonChoice(o){
 return '<h3>'+o.source+' · 选一册</h3><p>'+(o.bequest?'选中的书由下一次冒险继承。开局按 L 研习。':'选中的书会放进书架。探索时按 L，累计答对 3 题领悟。')+'</p><div class="lGrid">'+o.ids.map(id=>scrollCard(id,'learnPick:'+o.key+':'+id,o.bequest?'留给下局':'收入书架')).join('')+'</div>'
}
function lessonPrize(b){
 if(!r.learning||b.bossChoice)return '';
 const o=r.learning.offers[b.lessonKey];
 if(o&&!o.chosen)return lessonChoice(o);
 const books=o?[o.chosen]:b.lessonDrops;
 if(!books?.length)return '';
 return '<p class="lReceipt">'+icon('book')+(o?.bequest?'下局传承':'获得技能书')+'　'+books.map(id=>'《'+FogArts.byId[id].name+'》').join('、')+'　·　'+(o?.bequest?'下次出发按 L 研习':r.pos===12?'继续深入后按 L 研习，回营会清空':'返回地图按 L 研习')+'</p>'
}
function learningHub(){
 if(!L.ready(r))return;
 const s=r.learning,n=s.known.length,rates=L.ratesFor(r);
 const sea=[13,19,25].map(L.seaRule);
 const books=s.books.map(id=>{
   const rec=s.records[id],done=rec.done.length;
   return scrollCard(id,'learnRead:'+id,rec.q||done?'继续领悟':'开始领悟','<small>'+rec.source+'</small>'+lessonBar(done))
 }).join('');
 dialog('learnHub','研习　/　本局已学 '+n+' 招','技能书架',
   L.pending(r).map(lessonChoice).join('')+
   '<div class="lIntro"><b>待学 '+s.books.length+' 册</b><span>答对 3 个词领悟，答错不扣血。随时可以离开。</span></div>'+
   (books?'<div class="lGrid">'+books+'</div>':'<div class="note"><h3>'+(r.tiles[0].chest?'继续寻找技能书':'去开起始营地的宝箱')+'</h3><p>'+(r.tiles[0].chest?'去建筑里找导师，或在邻屋解开机关获得藏卷。商人也会出售技能书。':'首箱额外附赠《火球术》。领取宝箱中的任意奖励即可拿到。')+'</p></div>')+
   '<p>所有技能都可独立研习。法术可装在 F3、F4 或 F5，攒够充能即可施放。</p>'+
   '<p>读灯 '+s.tier+' / 3 阶。本局普通怪每只 '+Math.round(rates.monster*100)+'% 掉书，后续宝箱 '+Math.round(rates.chest*100)+'% 附书。精英与首领三选一。</p>'+
   '<p>第三至五幕，宝箱附书时抽到远海法术的概率依次为 '+sea.map(o=>Math.round(o.chest*100)+'%').join('、')+
   '。精英三选一分别保底 '+sea.map(o=>o.elite).join('、')+' 本。书摊异乡书位 36 金。优先本区，随后补已开放航区，领完再补沿岸。</p>'+
   '<div class="actions">'+(lessonBack===close?btn('返回','close')+main('查看招式录 · K','arts:field'):main('返回','close'))+'</div>',lessonBack,true)
}
// 署名：Codex（OpenAI）｜2026-12-26｜法语研习使用词头拼写、重音输入和带冠词的双语讲解。
function lessonQuiz(id){
 const q=L.question(r,id,G);if(!q)return;
 readingId=id;
 const rec=r.learning.records[id],token=rec.token,a=FogArts.byId[id],w=G.rows.get(q.id);
 const fr=w.lang==='fr',pos=fr?FogFrench.pos(w):w.pos+'.';
 const mode={A:'选择中文释义',B:fr?'选择对应的法语':'选择对应的英文',C:fr?'拼写法语词头':'拼写英文原形'}[q.mode];
 const options=q.mode==='C'?
   '<p>'+spellingHint(w)+'</p><form class="mechForm" id="learnForm"><input id="learnInput" aria-label="'+mode+'" lang="'+(fr?'fr':'en')+'" placeholder="'+spellLengths(w)+'" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="48" required><button type="submit" class="action primary">提交</button></form>'+(fr?FogFrench.keys():''):
   '<div class="mechOpts">'+q.options.map((v,i)=>btn('<kbd>'+(i+1)+'</kbd><span>'+v+'</span>','learnAnswer:'+token+':'+i,'action','aria-keyshortcuts="'+(i+1)+'"')).join('')+'</div>';
 dialog('learnQuiz',a.zone+'　/　'+L.slotLabel(a)+'　/　'+rec.source,a.name,
   '<div class="lIntro"><b>'+mode+'</b>'+lessonBar(rec.done.length)+'</div>'+
   '<h3 class="mechWord">'+q.stem+'<small>'+pos+'</small>'+(q.mode==='A'?quickVoice(w):'')+'</h3>'+options+
   '<p>'+(r.induction?'按 1–4 或点选答案。答错会显示释义，再试一次即可。':'答错保留进度，不扣血。退出后可从本题继续。')+'</p>',lessonBack);
 if(q.mode==='A')speakWord(w);
 if(q.mode==='C'){
   $('learnForm').onsubmit=e=>{e.preventDefault();gradeScroll(token,$('learnInput').value)};
   if(fr)FogFrench.bind($('learnInput'),$('panel'));
   $('learnInput').focus()
 }
 save()
}
function gradeScroll(token,value){
 if(modalKey!=='learnQuiz')return;
 const id=readingId,ans=L.answer(r,id,token,value,G);
 if(!ans)return;
 const w=G.rows.get(ans.id),a=FogArts.byId[id],n=r.learning.records[id].done.length;
 learnAnswer(ans);
 if(ans.ok)recruit(w.lemma);else rememberMistake(ans);
 const k=ans.complete?L.emptySlot(r,a):-1;
 const auto=k>=2&&FogArts.equip(r,id,k);
 save();hud();sound(ans.complete?'open':ans.ok?'good':'bad');
 const fr=w.lang==='fr',pos=fr?FogFrench.pos(w):w.pos+'.';
 const info='<div class="lIntro"><b>'+(ans.ok?'回答正确':r.induction?'再试一次 · 练习不扣血':'已加入错题本 · 不扣血')+'</b>'+lessonBar(n)+'</div>'+
   '<div class="lWord"><strong>'+(fr?w.display:w.lemma)+'</strong>'+FogVoice.buttons(w)+'<p>'+pos+'　'+w.zh+'</p>'+
   (w.example?'<p>'+w.example+(fr&&w.exampleZh?'<br>'+w.exampleZh:'')+'</p>':'')+'</div>';
 const end=!ans.complete?'':auto?'<p class="accent">已自动装入 F'+(k+1)+'，下一场战斗就能用。</p>':
   a.spell?'<p>F3–F5 已满。可在招式录选择替换哪一招，已学招式会保留。</p>':
   '<p>F'+a.slot+' 当前为「'+G.loadout(r).names[a.slot-1]+'」，也可稍后按 K 换招。</p>';
 const actions=ans.complete?(auto?main('完成','close'):btn('保留原搭配','close')+main(a.spell?'选择替换 · K':'装入 F'+a.slot,'learnEquip:'+id)):btn('稍后继续','close')+main(ans.ok?'继续 · 第 '+(n+1)+' 题':'再试一次','learnNext:'+id);
 dialog('learnFeedback',a.zone+'　/　'+L.slotLabel(a),ans.complete?'领悟 · '+a.name:ans.ok?'记住了一个词':'再读一遍',info+(ans.complete?'<p>'+a.desc+'</p>':'')+end+'<div class="actions">'+actions+'</div>',lessonBack);
 if(ans.mode!=='A'||!ans.ok)speakWord(w)
}
function lessonAction(action,v,z){
 if(!['learnHub','learnRead','learnPick','learnNext','learnEquip','learnAnswer'].includes(action))return false;
 if(action==='learnPick'){
   if(!['result','learnHub'].includes(modalKey))return true;
   if(modalKey==='result'&&(r.battle.lessonKey!==v||r.battle.bossChoice))return true;
   if(!L.choose(r,v,z))return true;
   if(r.learning.offers[v].bequest)profile.nextLesson=z;
   save();
   if(modalKey==='result')result();else{hud();learningHub()}
   return true
 }
 if(!L.ready(r)||screen!=='explore')return true;
 if(action==='learnHub'||action==='learnRead'){
   if(modalKey==='artbook'){const where=folio.where;lessonBack=()=>showArts(where)}
   else if(modalKey==='market')lessonBack=()=>counter.reopen();
   else if(modalKey==='interiors')lessonBack=()=>enterRooms();
   else if(modalKey==='learnHub')lessonBack=learningHubBack(lessonBack);
   else lessonBack=modalKey==='foundBook'?dismiss:close;
   if(r.induction){lessonBack=close;lessonQuiz(L.firstBook)}else if(action==='learnHub')learningHub();else lessonQuiz(v)
 }else if(action==='learnAnswer'&&modalKey==='learnQuiz'){
   const q=r.learning.records[readingId]?.q;
   if(q?.options)gradeScroll(+v,q.options[+z])
 }else if(modalKey==='learnFeedback'&&v===readingId){
   if(action==='learnNext')lessonQuiz(v);
   else if(action==='learnEquip'&&FogArts.byId[v].spell&&r.learning.known.includes(v))showArts('field',v);
   else if(action==='learnEquip'&&FogArts.equip(r,v)){save();hud();lessonBack();toast('已装配 '+FogArts.byId[v].name)}
 }
 return true
}
function learningHubBack(back){return ()=>{lessonBack=back;learningHub()}}

// 署名：Codex（OpenAI）｜2026-12-25｜雾灯初航。手绘零号哨站外海、启航帆船与抵岸后的灯光。
function beaconArt(lit=false){
 const id='beacon'+(beaconArt.serial=(beaconArt.serial||0)+1)+'-';
 const paint=n=>'url(#'+id+n+')';
 const use=(n,x,y,s=1,attr='')=>'<use href="#'+id+n+'" transform="translate('+x+' '+y+') scale('+s+')" '+attr+'/>';
 const trees=(list,color)=>'<g fill="'+color+'">'+list.map(([x,y,s])=>use('fir',x,y,s)).join('')+'</g>';
 const flecks=(count,x,y,w,h,seed)=>{
   let paths='';
   for(let i=0;i<count;i++){
     const u=Math.sin((i+1)*seed)*.5+.5,v=(i*73%101)/101;
     paths+='M'+(x+w*u|0)+' '+(y+h*v|0)+'h'+(2+(i*17%13)*(v+.42)|0)
   }
   return paths
 };
 const bx=lit?416:215,by=lit?166:175;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 215" width="760" height="215" style="display:block;width:100%;height:auto" aria-hidden="true">
 <defs>
  <linearGradient id="${id}sky" x2="0" y2="1">
   <stop stop-color="${lit?'#284d66':'#10253c'}"/><stop offset=".43" stop-color="${lit?'#6b9998':'#32657a'}"/>
   <stop offset=".84" stop-color="${lit?'#ebbe83':'#7fb5af'}"/><stop offset="1" stop-color="#fff0be"/>
  </linearGradient>
  <linearGradient id="${id}tide" x2=".06" y2="1">
   <stop stop-color="${lit?'#c1bb8c':'#6daca7'}"/><stop offset=".18" stop-color="#45878a"/>
   <stop offset=".6" stop-color="#19516a"/><stop offset="1" stop-color="#102f46"/>
  </linearGradient>
  <linearGradient id="${id}ray" x1="1" x2="0" y2=".25">
   <stop stop-color="#fff6c5" stop-opacity=".95"/><stop offset=".24" stop-color="#ffda81" stop-opacity=".64"/>
   <stop offset="1" stop-color="#ffe69a" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${id}sail" x1="0" x2=".85" y2="1">
   <stop stop-color="#fff5cc"/><stop offset=".65" stop-color="#eec789"/><stop offset="1" stop-color="#b65d41"/>
  </linearGradient>
  <radialGradient id="${id}glow">
   <stop stop-color="#fff9ce"/><stop offset=".2" stop-color="#ffd36f" stop-opacity=".63"/>
   <stop offset="1" stop-color="#ffb647" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${id}haze">
   <stop stop-color="#fef6ca" stop-opacity=".54"/><stop offset="1" stop-color="#ffe5a4" stop-opacity="0"/>
  </radialGradient>
  <path id="${id}fir" d="M-1 0v-5l-9 1 5-5-3-1 5-5-3 1 4-6-2 1 4-12 4 12-2-1 4 6-3-1 5 6-3-1 5 6-9-1v5Z"/>
  <g id="${id}lamp"><circle r="11" fill="${paint('glow')}"/><rect x="-1.5" y="-2" width="3" height="4" fill="#fff4b1"/></g>
  <path id="${id}gull" d="M-8 0q5-1 8 2Q2-2 7-3Q2 0 0 4Q-3 1-8 0" fill="#173548"/>
  <path id="${id}star" d="M0-4 1-1 3 0 1 1 0 4-1 1-3 0-1-1Z" fill="#fff0be"/>
 </defs>
 <style>
  @keyframes ${id}bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.7px)}}
  @keyframes ${id}glint{0%,100%{opacity:.56}50%{opacity:.99}}
  @media(prefers-reduced-motion:no-preference){
   .${id}boat{animation:${id}bob 4.5s ease-in-out infinite}
   .${id}lamp{animation:${id}glint 5.5s ease-in-out infinite}
  }
 </style>
 <path fill="${paint('sky')}" d="M0 0h760v141H0z"/>
 <ellipse cx="262" cy="64" rx="194" ry="125" fill="${paint('haze')}"/>
 <circle cx="262" cy="64" r="29" fill="${lit?'#ffdf94':'#d7efcf'}"/>
 <circle cx="262" cy="64" r="33" stroke="#fff0c3" opacity=".28" fill="none"/>
 <g opacity="${lit?.25:.8}">
  ${[[129,18,.65],[355,44,.55],[403,14,.92],[516,30,.6],[683,25,.8],[199,35,.4],[49,28,.81]].map(v=>use('star',...v)).join('')}
  <path d="${flecks(47,8,2,731,56,12.21)}" stroke="#ffecc1" stroke-dasharray="1 20" opacity=".52"/>
 </g>
 <g fill="#d3e1cb" opacity=".49">
  <path d="M35 62Q72 58 90 47Q99 42 116 43Q150 27 177 46Q196 45 209 53L256 58 174 57 130 63Z"/>
  <path d="M178 82 222 75 254 75Q278 63 306 70Q329 61 346 73L406 81 296 79 278 84Z"/>
  <path d="M409 55 448 50Q462 41 478 44Q505 29 530 43L565 47 482 49Z"/>
  <path d="M578 82 644 71Q679 54 709 63L760 54V74L697 71Z"/>
 </g>
 <path fill="#487988" opacity=".55" d="M0 95 103 87 117 65 127 63 141 87 160 77 171 79 189 96 213 99 225 111 271 115 294 106 307 107 329 91 340 89 349 75 355 74 358 86 367 76 372 84 390 94 422 100 453 73 468 79 484 69 492 49 499 60 507 82 525 93 577 79 666 85 738 70 760 82V141H0Z"/>
 <path fill="#d7ebcf" opacity=".37" d="M0 112Q141 100 241 115T541 102L447 118 192 126Z"/>
 <path fill="#316275" d="M0 85 49 71 69 94 105 104 136 92 162 110 180 114 222 125 258 130 310 128 334 117 373 115 390 102 406 104 439 88 450 90 476 110 504 112 603 105 620 114 649 99 661 101 673 88 691 91 711 72 735 78 760 69V140H0Z"/>
 ${trees([[331,120,.44],[342,117,.51],[346,117,.41],[393,104,.3],[430,99,.52],[437,96,.67],[446,97,.9],[455,98,.42],[676,96,.52],[686,95,.9],[700,89,.9],[716,80,1]],'#316275')}
 <path fill="#a5c9b7" opacity=".49" d="M0 113Q122 117 203 128L361 125Q443 117 569 120L513 134 228 141 0 134Z"/>
 <path fill="${paint('tide')}" d="M0 138H760V215H0Z"/>
 <path fill="#1b4357" d="M0 42 26 55 35 76 49 72 68 108 91 115 138 116 164 124 174 126 183 138 205 142 91 148 0 145ZM760 89 736 92 721 111 696 116 679 125 641 136 652 145 760 149Z"/>
 ${trees([[12,65,1.8],[37,90,2.24],[55,97,1.06],[80,121,1.65],[94,124,1.25],[112,121,1.7],[120,122,1.4],[140,125,.85],[160,130,.59],[715,121,.97],[730,115,1.1],[749,102,2.2]],'#1b4357')}
 <path stroke="#a5e1cf" opacity=".35" fill="none" d="${flecks(123,4,142,724,66,5.1)}"/>
 <path stroke="#b1e9d7" opacity=".78" fill="none" d="M19 152h107m7-3h34m-13 4h44m121-11h41m-59 7h76m45 6h50m-131 31h41m-35 12h55m-102-6h39M109 178h48m-64 8h32m546-29h48"/>
 <path stroke="#ffe3a2" opacity=".75" d="${flecks(43,231,138,51,32,11.3)}"/>
 <path fill="#0f364a" opacity=".77" d="M466 164 525 158 624 148 709 154 681 162 638 166 664 169 582 172 572 177 521 174 545 170Z"/>
 <path stroke="#ffcd77" opacity="${lit?.92:.43}" d="${flecks(41,536,157,77,41,41.5)}"/>
 <path fill="#133344" d="M477 157 503 145 511 131 529 122 547 110 608 105 626 114 657 114 671 130 680 134 687 150 712 154 684 157 640 155 628 161 575 158 517 162Z"/>
 <path fill="#315867" d="M511 131 535 121 555 111 608 109 557 122 542 146 513 154 525 139 501 150ZM583 132 619 111 653 117 633 120 616 144 604 153 609 134 597 143 593 155 566 159Z"/>
 <path fill="#56827e" d="M508 132 540 117 547 110 605 106 624 112 656 113 643 119 597 116 569 121 539 122Z"/>
 ${trees([[536,121,.91],[546,116,1.42],[553,115,.86],[612,112,1.02],[639,118,1.7],[651,121,1.18],[660,125,.93],[672,139,.68]],'#123142')}
 <path fill="#bc8554" d="M551 111 590 111 572 116 547 119 538 126 528 127 520 136 509 139 503 147 485 153 501 143 505 136 519 132 524 125 536 123Z"/>
 <path fill="#efcc8b" d="M553 111H591L559 115 544 117Z"/>
 <g transform="translate(585 0)">
  <path fill="#172e3d" d="M-18 111-12 61H12L18 111Z"/>
  <path fill="#cc9662" d="M-16 109-11 60H7L11 110Z"/>
  <path fill="#ffe3a2" d="M-16 109-11 60H-2L-6 108Z"/>
  <path fill="#925342" d="M-12 73 10 65 11 74-13 82ZM-15 96 13 85 14 93-15 103Z"/>
  <path fill="#3a3942" d="M-3 112V99a5 5 0 0 1 10 0v13ZM-6 88v-6h3v6ZM0 73v-6h3v6Z"/>
  <path fill="#182f3f" d="M-19 56H19L12 63H-12ZM-12 55V34H12V55Z"/>
  <path fill="#ffe58c" d="M-10 39H10V53H-10Z"/>
  <path stroke="#844a37" stroke-width="1.7" d="M-5 39V53M5 39V53"/>
  <path stroke="#173043" fill="none" stroke-width="1.5" d="M-19 57V49H19V56M-14 50V56M14 50V56M0 25V8"/>
  <path fill="#e59452" d="M0 9Q10 7 21 12L0 16Z"/>
  <path fill="#142f42" d="M-17 38-8 31 0 20 9 31 17 38Z"/>
  <path fill="#5e9390" d="M-17 38-8 31 0 20-5 33Z"/><path stroke="#d8a96b" stroke-width="2" d="M-17 38H17"/>
  <path fill="#df9b61" d="M10 113V96L20 85 39 96V113Z"/><path fill="#6c5349" d="M22 94H44V112H22Z"/>
  <path fill="#142c39" d="M5 97 20 82H36L49 97H31L20 87 10 97Z"/>
  <path fill="#46716c" d="M20 82H36L46 94H31Z"/>
  ${use('lamp',17,103,.81)}${use('lamp',34,103,.84)}${use('lamp',-4,85,.6)}
 </g>
 <g stroke="#152e38" stroke-width="3" fill="none"><path d="M461 155H509M465 148V163M479 155V164M494 149V161"/></g>
 <path stroke="#f8cf84" d="M460 153H500M465 148Q480 155 494 149"/>
 ${use('lamp',465,147)}${use('lamp',494,147,.78)}${use('lamp',539,118,.68)}
 <g opacity="${lit?1:.46}">
  <path fill="${paint('ray')}" d="M585 43 46 78 175 177 585 49Z"/>
  <path fill="${paint('ray')}" opacity=".74" d="M585 44 172 112 59 165 585 48Z"/>
  <path fill="${paint('ray')}" opacity=".74" transform="translate(1170 0) scale(-1 1)" d="M585 42 237 12 199 95 585 49Z"/>
 </g>
 <g class="${id}lamp"><circle cx="585" cy="46" r="${lit?67:34}" fill="${paint('glow')}"/>${use('lamp',585,46,2.25)}</g>
 ${use('gull',320,61,.84)}${use('gull',338,50,.56)}${use('gull',343,67,.52)}${use('gull',155,82,.82)}
 <g transform="translate(${bx} ${by}) scale(${lit?.88:1})">
  <path fill="#102d42" opacity=".56" d="M-35 0 28 0 18 4 23 6-27 7-7 4Z"/>
  <path fill="#f4ce80" opacity=".55" d="M-18 8H8L3 10H-24ZM-25 12H3L-19 14ZM-14 17H0L-5 18H-12Z"/>
  <path stroke="#bde8d4" fill="none" d="M-25-2-115 3-73 5M-67 8H-92M-54 6H-33M20 2Q32 2 39-3M26 5H42"/>
  <g class="${id}boat">
   <path stroke="#152e3c" stroke-width="1.9" fill="none" d="M-4-3V-69M-36-17-2-11M16-6 38-16"/>
   <path stroke="#173748" fill="none" d="M-33-6-4-63 33-10"/>
   <path fill="#cb674b" d="M-4-68Q-15-65-26-68L-20-64-27-61-4-62Z"/>
   <path fill="${paint('sail')}" d="M-6-60Q-26-46-34-19L-7-14Q-11-32-6-60ZM0-55Q19-36 23-17L0-13Z"/>
   <path fill="#a44833" d="M-32-25-8-20V-17L-33-22ZM0-20 21-23 22-20 0-17Z"/>
   <path fill="#ffefd0" opacity=".68" d="M-8-56Q-22-42-28-29L-23-28Q-21-38-8-56ZM1-51 2-24 6-25Z"/>
   <path fill="#102739" d="M-36-13Q-8-4 35-14L24-4 12 0H-23Z"/>
   <path fill="none" stroke="#e2aa61" stroke-width="1.7" d="M-36-13Q-8-4 35-14"/>
   ${use('lamp',-26,-13,.83)}
  </g>
 </g>
 <path fill="#0a2334" d="M0 164 17 170 36 184 68 188 75 196 97 199 125 215H0ZM760 159 736 169 723 169 711 181 688 186 666 193 634 196 615 207 576 215H760Z"/>
 <path fill="#24505b" d="M15 174 41 182 64 188 76 196 48 190 39 191ZM624 202 640 194 672 190 696 182 686 189 647 199 632 199Z"/>
 ${trees([[4,185,2.8],[24,193,1.64],[57,206,.87],[720,210,1.54],[743,207,3.55],[760,207,2.12]],'#0a2334')}
 </svg>`
}

// 署名：Codex（OpenAI）｜2026-12-27｜沿用技能版初航的两费实战流程。
// 署名：Codex（OpenAI）｜2026-12-26｜初航守卫按轻击和火球直伤校准，格挡后两点充能即可施法。
// 署名：Codex（OpenAI）｜2026-12-25｜雾灯初航实战课。使用战斗原有的题目、充能、格挡和伤害计算。
// 署名：Codex（OpenAI）｜2026-12-26｜法语初航使用同一个 A1 词库生成战斗选择题和灯谜。
const beaconFrench=new Map(data.words.filter(w=>w.band===5&&w.pos==='n').map(w=>[w.lemma,w]));
const drillFight=(()=>{
 const words=['sea','wind','boat','island','light'];
 const phases=['轻击','防御','火球术'];
 let b,foe,step,turn,guardWindow,question,hinted,hp,lastPanel;

 function init(){
   b=r.battle;foe=b.foes[0];turn=foe.turn;
   b.charge=0;foe.armor=0;
   const preview=G.skillPreview(r);
   // 火球命中即结束练习，无须等待灼烧跳伤。
   foe.max=foe.hp=preview.light+15;
   foe.left=4.8;
   foe.intent={name:foe.intent.damage&&!foe.intent.effect?foe.intent.name:'试探一击',
     damage:Math.min(10,preview.shield),duration:foe.left};
   guardWindow=Math.min(2.9,preview.seconds-.1);
   lastPanel='';step=0;ask();
   $('combat').classList.add('drillDuel')
 }
 function ask(){
   const i=b.ok%words.length;
   const word=r.band===5?beaconFrench.get(['mer','vent','bateau','île','lumière'][i]):G.rows.get(words[i]+'.n.01');
   question=G.makeQ(word,1,'beacon|'+b.ok,b.ok===1||b.ok===3?'B':'A');
   b.q=question;b.input='';hinted=false
 }
 function price(){return G.loadout(r).costs[step]}
 function needsWord(){return step!==3&&b.charge<price()}
 function canAnswer(){
   if(b.over||!needsWord())return false;
   hp=r.hp;return true
 }
 function answered(ans){
   if(ans.ok)ask();
   else{
     // 同一个词立即再认一次。保留战报中的正误统计，免除本课生命损失。
     r.hp=hp;ans.loss=0;b.q=question;hinted=true
   }
 }
 function canCast(k){
   return !b.over&&step===k&&step!==3&&!needsWord()&&(step!==1||foe.left<=guardWindow)
 }
 function cast(k){
   if(b.over)return;
   if(k===1)step=3; // 等待原战斗时钟结算伤害，格挡完成后才进入下一题。
   else{step=k===0?1:0;renderQuestion()}
 }
 function delta(dt){
   if(step===3)return Math.min(dt,foe.left);
   if(step===1&&!needsWord())return Math.max(0,Math.min(dt,foe.left-1.6));
   return 0
 }
 function reveal(){
   const w=G.rows.get(question.id);
   const head=$('question').querySelector('.qmeta');
   head.lastElementChild.remove();
   head.insertAdjacentHTML('beforeend','<strong class="dfGloss">'+showTerm(w)+' · '+w.zh+'</strong>');
   $('question').querySelectorAll('.opt')[question.options.indexOf(question.key)].classList.add('dfGuide')
 }
 function prompt(){
   const text=['选对词义，获得 1 点充能','再答一题，准备举盾',
     b.charge?'火球术充能　'+b.charge+' / 2':'格挡成功！答对 2 题攒能'][step];
   const head=$('question').querySelector('.qmeta');
   head.innerHTML='<b>'+text+'</b><button class="dfHint" type="button">看提示</button>';
   if(hinted)reveal();
   else head.lastElementChild.onclick=reveal
 }
 function explain(symbol,title,desc){
   const stage=step===3?1:step;
   $('question').innerHTML='<div class="dfCue" role="status"><div class="dfGlyph">'+icon(symbol)+'</div>'+
     '<div><small>实战　0'+(stage+1)+' / 03　·　'+phases[stage]+'</small><strong>'+title+'</strong><p>'+desc+'</p></div></div>'
 }
 function render(){
   if(!b||b.over)return;
   if(step===3&&foe.turn!==turn){step=2;renderQuestion()}
   const reading=needsWord(),ready=canCast(step);
   for(let k=0;k<3;k++){
     const card=$('s'+k);
     card.disabled=!canCast(k);
     card.classList.toggle('dfGuide',!card.disabled)
   }
   $('foe0').classList.toggle('dfGuide',step===1&&!reading);
   $('vitals').classList.toggle('dfGuide',step===3);
   $('pips').classList.toggle('dfPips',reading);
   $('costline').textContent=reading?'点选答案或按 1–4，答错可以重试':step===3?'护盾生效中，等待来袭':
     ready?'点亮起的招式，或按 F'+(step+1):'留意敌人的倒计时';
   const panel=[step,b.n,ready].join('|');
   if(lastPanel===panel)return;
   lastPanel=panel;
   if(reading){prompt();return}
   if(step===0)explain('sword','按 F1 轻击','答对只会积攒充能。花 1 点出招，看看敌人的生命条。');
   else if(step===1&&!ready)explain('shield','看敌人的读条','护盾持续 3 秒。等倒计时低于 3 秒再举盾。');
   else if(step===1)explain('shield','现在按 F2 防御','读条会停下来等你。正式战斗里，记得在敌人出手前举盾。');
   else if(step===3)explain('shield','护盾已举起','观察自己的护盾值。攻击即将命中。');
   else explain('bolt','按 F3 施放火球术','花 2 点充能，立即造成 15 点伤害。正式战斗里也可以开场直接攒能放火球。')
 }
 function clear(){
   $('combat').classList.remove('drillDuel');
   $('vitals').classList.remove('dfGuide');
   b=foe=question=null
 }
 return {init,render,canCast,canAnswer,answered,cast,delta,clear}
})();

// 署名：Codex（OpenAI）｜2026-12-27｜对齐首箱书号、研习和火球施放，保留当前发音逻辑。
// 署名：Antigravity（Google DeepMind）｜2026-12-27｜点亮雾灯通关页跟随自动发音偏好朗读关键词。
// 署名：Codex（OpenAI）｜2026-12-25｜点亮雾灯。冒险与练习共用地图、书卷、战斗和词库，练习的数据仅在本关存在。
// 署名：Codex（OpenAI）｜2026-12-26｜按新冒险语种切换灯谜与首航练习，法语教程使用基础词。
const tutorial=(()=>{
 // 署名：Codex（OpenAI）｜2026-12-25｜首次到访高亮入口，单独记录已展示状态，不改冒险和教程通关记录。
 const bookId=FogLearn.firstBook,stamp=keyId+'-beacon-lit',welcomeKey=keyId+'-welcome-seen';
 const milestones=['营地宝箱','技能研习','海岸驱雾','穿过雾墙','守卫实战','点亮雾灯'];
 let active=false,completed=false,lastHint='',question=null,previousLevel=1;
 let firstVisit=!diskProfile&&!profile.run&&!Object.keys(profile.ledger).length;
 try{
   completed=localStorage.getItem(stamp)==='1';
   if(completed||localStorage.getItem(welcomeKey)==='1')firstVisit=false
 }catch{}
 function entry(){
   const c=$('firstSail');
   c.classList.toggle('firstVisit',firstVisit);
   if(firstVisit){
     firstVisit=false;
     try{localStorage.setItem(welcomeKey,'1')}catch{}
   }
   c.classList.toggle('sailed',completed);
   c.querySelector('small').textContent=completed?'重温初航':'点亮雾灯'
 }
 function link(){
   return completed?'':btn(icon('compass')+'第一次出航？　试试新手教程'+icon('arrow'),'schoolOpen','beaconLink')
 }
 function open(){
   $('firstSail').classList.remove('firstVisit');
   const back=modalKey==='new'?()=>setup(false):close;
   dialog('schoolIntro','零号哨站　/　新手教程','雾灯初航',
    '<div class="beaconArt">'+beaconArt()+'</div>'+
    '<p class="beaconStory">雾把归航的船困在了岸外。去营地找一本旧书，学会书里的招式，再到对岸点亮雾灯。</p>'+
    '<div class="beaconSteps">'+['开箱学招','驱雾过岸','迎战守卫'].map((s,i)=>'<span>'+icon(['chest','compass','shield'][i])+s+'</span>').join('')+'</div>'+
    '<p class="beaconFine">约 3–5 分钟　·　可随时退出　·　不影响正式冒险和学习记录</p>'+
    '<div class="actions">'+btn('返回','close')+main('开始教程 '+icon('arrow'),'schoolStart')+'</div>',back)
 }
 function start(){
   if(!active)previousLevel=level;
   else drillFight.clear();
   active=true;practice=true;level=1;
   lastHint='';chosen=question=null;partyIds=[];encMode='';seaPaper=seaConfirm=sideRetry=null;
   $('stage').setAttribute('data-school','true');
   const temp={run:null,ledger:{},journal:{},job:'scout'};
   Crew.init(temp);FogStation.init(temp);FogAscent.init(temp);
   r=G.start('beacon-15-'+seed(),1,frenchBand(profile.expeditionBand)?5:1);r.induction=true;r.job='scout';r.school=0;r.hour=7.3;
   Sea.init(r);FogAscent.start(temp,r);FogStation.start(temp,r);FogServices.init(r,temp);FogLearn.init(temp,r);
   explore()
 }
 function leave(portal=false){
   drillFight.clear();active=false;chosen=question=null;lastHint='';partyIds=[];readingId=null;lessonBack=close;
   $('stage').removeAttribute('data-school');$('compassMap').disabled=false;level=previousLevel;
   home();
   if(portal)visitSite('portal')
 }
 function stage(){
   if(!r.tiles[0].chest)return 0;
   if(!r.learning.known.includes(bookId))return 1;
   if(r.tiles.length===1)return 2;
   if(!r.pos)return 3;
   return r.tiles[1].cleared?5:4
 }
 function pauseDrill(){
   dialog('schoolPause','雾灯初航　/　'+pad(stage()+1)+' · 06','教程暂停',
    '<p>当前目标　<b class="gold">'+milestones[stage()]+'</b></p><p>退出后可在零号哨站从头再玩。原来的冒险和学习记录保持不变。</p>'+
    '<div class="actions">'+btn('退出教程','schoolLeave')+btn('重新开始','schoolStart')+main('继续练习','close')+'</div>')
 }
 function hud(){
   const n=stage();
   lastHint='';
   const box=$('hud').querySelector('.place'),mission=$('hud').querySelector('.mission');
   box.innerHTML='<div class="beaconTrack"><small>新手教程　/　'+pad(n+1)+' · 06</small><b>'+milestones[n]+'</b><div>'+milestones.map((s,i)=>'<i class="'+(i<n?'past':i===n?'now':'')+'"></i>').join('')+'</div></div>';
   mission.innerHTML='<em>'+icon(['chest','book','diamond','arrow','sword','bolt'][n])+'</em><span><strong></strong><small></small></span><b></b>';
   if($('tag-site'))$('tag-site').lastChild.textContent='海岸雾灯';
   $('compassMap').disabled=true;
   paint(interaction())
 }
 function allowed(id){
   if(!id)return false;
   const n=stage();
   if(n===0)return id==='chest';
   if(n===2)return /^fog[0-3]$/.test(id);
   if(n===3)return id==='cross'&&!r.tiles[1].cleared;
   if(n===4)return id==='enemy'||id===r.tiles[1].field.mobs[0].id;
   return n===5&&id==='site'
 }
 function mark(o){return allowed(o.id)}
 function paint(near){
   const n=stage(),ok=allowed(near),walking=!!r.waypoint;
   const signature=n+'|'+(ok?near:'')+'|'+walking;
   if(signature===lastHint)return;lastHint=signature;
   let title,detail,action;
   if(n===0){
     title=ok?'按 E 打开宝箱':'走到金色宝箱旁';
     detail=ok?'也可以点亮起的宝箱标记。':'用 WASD 或方向键移动，也可点地面或宝箱。'
   }else if(n===1){
     title='按 L 研习《火球术》';detail='答对 3 个词就能学会，答错可以重试。';action='研习'
   }else if(n===2){
     title=ok?'按 E 驱散'+compassSides[+near.slice(3)].name+'侧迷雾':'带上驱雾核心，走到任意一条边';
     detail=ok?'选一条航路，核心会打开脚下这侧的雾墙。':'第一次已经有核心。点「去东岸」可以自动寻路。';
     action=ok?'驱雾':'去东岸'
   }else if(n===3){
     title=ok?'往前走，穿过刚才的雾墙':'走向已打开的航路';
     detail=ok?'驱雾后还在原地。按 E 或继续走就能到对岸。':'沿已打开的边缘前进，随时可以原路返回。';
     action=ok?'过岸':'带路'
   }else if(n===4){
     title=ok?'按 E 挑战守卫':'找到'+G.enemies[r.tiles[1].enemy]+'，夺回灯火';
     detail='靠近守卫开始练习。战斗会等你读完提示。'
   }else{
     title=ok?'按 E 点亮雾灯':'火球击退了守卫';
     detail=ok?'找回书里学过的那个词。':'沿青色路标找到雾灯，为小船照亮归途。';action=ok?'点灯':'找雾灯'
   }
   const panel=$('hud').querySelector('.mission');
   panel.querySelector('strong').textContent=title;
   panel.querySelector('small').textContent=detail;
   panel.lastElementChild.textContent=walking&&!ok?'前往中':action||(ok?'互动':'带路');
   panel.classList.toggle('beaconNear',ok)
 }
 function guide(){
   if(screen!=='explore'||modalKey)return;
   const id=interaction(),n=stage();
   if(allowed(id)){arrive(id);return}
   if(n===0)go('chest');
   if(n===1)lessonAction('learnRead',bookId);
   if(n===2)openFog(1);
   if(n===3){
     const t=r.tiles[1];
     if(!t.cleared)walkToEdge();
     else F.move(r,t.field.site.x,t.field.site.z)
   }
   if(n===4)go('enemy');
   if(n===5)go('site')
 }
 function arrived(id){
   if(!allowed(id)){
     if(stage()===1)guide();
     else toast('跟随下方目标，点它就能带路。');
     return true
   }
   if(stage()===4){F.stop(r);startBattle([r.tiles[1].field.mobs[0].id]);return true}
   if(stage()===5){F.stop(r);lantern();return true}
   return false
 }
 function chest(){
   const t=r.tiles[0];if(t.chest)return;
   t.chest=true;FogLearn.chest(r);explore();sound('open');
   const a=FogArts.byId[bookId];
   dialog('foundBook','营地宝箱　/　技能书','获得《'+a.name+'》',
     '<div class="lCard"><small>'+FogSpellFX.icon(a)+' '+a.zone+'　/　'+a.cost+'</small><strong>学会后自动装入 F3</strong><p>'+a.outcome+'。</p></div>'+
     '<p>书里有 3 个词。最后一个词藏着点亮雾灯的线索。</p><div class="actions">'+btn('稍后按 L 研习','close')+main('翻开技能书','learnRead:'+bookId)+'</div>')
 }
 function routes(c){
   dialog('fog','新手教程　/　消耗 1 枚驱雾核心',c.name+'侧雾墙 · 选一条路',
    '<p>三条路都能到达雾灯。选一处你想探索的地方，留意当地的守卫和奖励。</p>'+
    '<div class="beaconRoutes">'+G.choices(r).map(t=>btn(icon(['leaf','bolt','coin'][t.perk])+'<span><b>'+G.cfg.biomes[t.biome]+'</b><small>守卫 · '+G.enemies[t.enemy]+'　/　'+perks[t.perk]+'</small></span>'+icon('arrow'),'choose:'+t.biome,'action beaconRoute')).join('')+'</div>'+
    '<p class="beaconFine">正式冒险中，清理区域或完成探索任务，可以获得下一枚核心。也可以回到旧区域，从其他边缘开路。</p>',()=>{chosen=null;close()})
 }
 function afterDuel(){
   const b=r.battle;drillFight.clear();
   if(b.over!=='win'){
     dialog('schoolPause','雾灯初航','再试一次','<div class="actions">'+btn('回哨站','schoolLeave')+main('重新练习','schoolRetry')+'</div>',null);return
   }
   r.battle=null;r.tiles[1].cleared=true;F.retreat(r);explore();sound('open')
 }
 function lantern(){
   question??=G.makeQ(r.band===5?beaconFrench.get('lampe'):G.rows.get('lamp.n.01'),1,'beacon-last','B');
   const q=question;
   dialog('schoolLight','海岸雾灯　/　补全铭牌','雾灯上的字褪色了',
     '<p>还记得技能书的最后一个词吗？选出表示「灯」的单词。</p>'+
     '<div class="beaconPlate">'+icon('bolt')+(r.band===5?' <span>____</span> DE BRUME':' FOG　<span>____</span>')+'</div>'+
     '<div class="mechOpts">'+q.options.map((s,i)=>btn('<kbd>'+(i+1)+'</kbd><span>'+s+'</span>','schoolWord:'+i)).join('')+'</div>'+
     '<p id="beaconRecall" aria-live="polite">这里答错可以重试。正式冒险中，机关答错会扣除 4% 最大生命。</p>')
 }
 function light(i){
   if(modalKey!=='schoolLight'||!question)return;
   if(question.options[i]!==question.key){
     sound('bad');$('beaconRecall').textContent=r.band===5?'再试一次。lampe 是「灯」，lampe de brume 是「雾灯」。':'再试一次。lamp 是「灯」，和 fog 连起来就是「雾灯」。';
     $('beaconRecall').className='gold';return
   }
   completed=true;r.tiles[1].field.site.lit=true;drawField(0);
   try{localStorage.setItem(stamp,'1')}catch{}
   sound('win');
   const back=profile.run&&!profile.run.done;
   dialog('schoolDone','新手教程完成　/　06 · 06','雾灯亮了，小船到家了',
     '<div class="beaconArt">'+beaconArt(true)+'</div>'+
     '<div class="beaconVocab">'+(r.band===5?'<b>une lampe</b><span>灯　·　lampe de brume　雾灯</span>':'<b>lamp</b><span>灯　·　fog lamp　雾灯</span>')+FogVoice.buttons(G.rows.get(question.id))+'</div>'+
     '<p>你在'+G.cfg.biomes[r.tiles[1].biome]+'挡下了攻击，又花 2 点充能施放了火球术。正式冒险中，攒够充能就可以直接施放，也能连续使用。</p>'+
     '<p>实战中敌人的读条会持续推进，答错会扣血。</p>'+
     '<p class="beaconFine">'+(back?'原来的冒险仍在雾境之门等你。':'正式出发后记得开首箱。按 L 研习，按 K 换招。')+' 练习中的书卷和奖励留在这里。</p>'+
     '<div class="actions">'+btn('返回哨站','schoolLeave')+main((back?'继续原冒险':'准备正式出发')+icon('arrow'),'schoolPortal')+'</div>',()=>leave());
   speakWord(G.rows.get(question.id))
 }
 function act(a,v){
   if(a==='schoolOpen'&&screen==='home'){open();return true}
   if(a==='schoolStart'&&['schoolIntro','schoolPause'].includes(modalKey)){start();return true}
   if(!active)return false;
   if(a==='schoolLeave'||a==='schoolPortal'){
     if(a==='schoolPortal'&&profile.run&&!profile.run.done){leave();resume()}
     else leave(a==='schoolPortal');
     return true
   }
   if(a==='schoolWord'){light(+v);return true}
   if(a==='schoolRetry'){r.hp=r.maxHp;r.done=false;r.battle=null;startBattle([r.tiles[1].field.mobs[0].id]);return true}
   if(a==='map'){guide();return true}
   if(a==='learnHub'&&!r.learning.books.length){guide();return true}
   return !['close','pause','guide','go','learnHub','learnRead','learnNext','learnAnswer','choose','view','target','type','pick','skill'].includes(a)
 }
 function key(e){
   if(modalKey==='schoolLight'&&/^[1-4]$/.test(e.key)){
     e.preventDefault();if(!e.repeat)light(+e.key-1);return true
   }
   if(screen!=='explore'||modalKey)return false;
   if(e.code==='KeyL'){
     e.preventDefault();if(!e.repeat){if(stage()===1)guide();else toast(stage()?'已经学会《火球术》。':'找到宝箱，先拿到技能书。')}return true
   }
   if(['KeyB','KeyM','KeyT','KeyK','KeyJ','KeyI'].includes(e.code)){
     e.preventDefault();if(!e.repeat)toast('教程只开放当前任务。正式冒险可使用全部菜单。');return true
   }
   return false
 }
 return {get active(){return active},entry,link,act,key,hud,mark,allowed,paint,guide,arrived,chest,routes,afterDuel,pause:pauseDrill}
})();

function close(){
 FogVoice.stop();editor=null;
 $('modal').hidden=true;modalKey='';dismiss=null;last=performance.now();keys.clear();$('world').style.pointerEvents='';$('panel').innerHTML='';
}
function dialog(id,kicker,title,contents,back=close,wide=false){
 // Codex（OpenAI）｜2026-12-24｜弹窗清除残留探索提示，并为小屏区分难度面板。
 FogVoice.stop();$('toast').className='';$('panel').dataset.view=id;
 keys.clear();modalKey=id;dismiss=back;$('modal').hidden=false;$('world').style.pointerEvents='none';
 $('panel').className=wide?'wide':'';
 $('panel').innerHTML=`<div class="header"><div><div class="kicker">${kicker}</div><h2>${title}</h2></div>${back?tiny('close','close','返回'):''}</div>${contents}`;
 $('panel').scrollTop=0;
}
function show(s){
 close();screen=s;music();for(const id of ['home','explore','combat'])$(id).hidden=s!==id;tools();
 $('toast').className='';$('feedback').className='';$('float').className='';
}
let hub=null;
function tools(){
 $('tools').className=screen==='combat'?'battle':'';
 if(tutorial.active){$('tools').innerHTML=tiny('pause','pause','暂停教程 · Esc');return}
 $('tools').innerHTML=(screen==='home'?btn(icon('book')+'<span>背单词</span>','study','mBtn portalTool')+btn(icon('diamond')+'<span>灯树</span>','stationTree','mBtn portalTool')+'<span class="crystalBalance">'+icon('diamond')+' '+crystalBalance()+'</span>'+btn(icon('map')+'<span>八地巡览</span>','gallery','mBtn tourBtn','aria-label="八地巡览" title="八地巡览 · 建筑与音乐"')+artButton('home')+tiny('compass','help','冒险指南'):'')+
   (screen==='explore'&&r?.station?btn(icon('compass')+'<span>随行</span>','services','mBtn portalTool','title="随行服务 · 整备与委托" aria-label="随行服务"'):'')+
   (screen!=='combat'?btn(icon('settings')+'<span>设置</span>','settings','mBtn settingsBtn','aria-label="设置" title="设置 · 图鉴"'):'')+
   (screen==='home'?'':tiny('pause','pause','暂停 · Esc'));
}
function home(){
 seaPaper=seaConfirm=sideRetry=null;r=null;practice=false;show('home');
 hub??=createOutpost({icon,keys,job:()=>profile.job,enabled:()=>screen==='home'&&!modalKey,visit:visitSite});
 tutorial.entry();hub.signs(profile.run&&!profile.run.done);hub.cancel();last=performance.now();hub.tick(0);
 if(skillLoadError)toast('已暂停自动存档，请在设置 → 存档管理中选择旧档或导入备份。');
 else if(!storageOK)toast('当前环境无法持久存档，请保持页面开启')
}
function visitSite(id){
 sound('tap');
 if(id==='portal'){
   const run=profile.run;
   if(canSailOld(run)){
     dialog('portal','SEA CHART　/　12','双生风隼之后','<p>检测到上一版第 12 格胜局。可以带原来的角色、物品及词库继续，结算只补发新增的晶砂。</p><div class="actions">'+btn('新冒险','new')+main('原队续航 · 选择第三幕','oldSail')+'</div>');return
   }
   if(!run||run.done){level=1;setup(false);return}
   dialog('portal','FOGBOUND','雾境之门',`
    <p>上次停留在${run.pos?G.cfg.biomes[run.tiles[run.pos].biome]:'起始营地'} · 难度 ${run.level}　·　${gradeName(run.band??1)}</p>
    <p>出发队员　${jobs[run.job||'scout'].title} · ${jobs[run.job||'scout'].name}</p><div class="statrow"><div><small>驱雾次数</small><b>${run.tiles.length-1} / 30</b></div><div><small>当前生命</small><b>${fmt(run.hp)}</b></div><div><small>金币</small><b>${run.gold}</b></div></div>
    <div class="actions">${btn('新冒险','new')+main(icon('play')+'继续冒险','resume')}</div>`);return
 }
 if(id==='fire')fire();
 if(id==='forge')camp();
 if(id==='trial')dispatch('trial');
 if(id==='library')study.act('study')
}
function fire(back=close,focus=profile.job){
 const j=jobs[focus],unlocked=Crew.available(profile,focus),active=focus===profile.job;
 const cards=Object.entries(jobs).map(([id,member])=>{
   const ready=Crew.available(profile,id);
   return btn(portrait(id)+'<span><b>'+member.name+'</b><small>'+member.title+'</small></span><i>'+(profile.job===id?'出发':ready?'可选':'待招募')+'</i>',
     'member:'+id,'crewCard'+(ready?'':' locked'),'aria-pressed="'+(focus===id)+'"')
 }).join('');
 dialog('fire','零号哨站　/　'+(3+profile.crew.members.length)+' 人已加入','出发名册',`
  <div class="crewCards">${cards}</div>
  <div class="crewHero">${portrait(focus)}<div><b>${j.title} · ${j.name}　<span class="accent">${j.ability}</span></b><p>${j.desc}</p>
  <small>${unlocked?active?'当前出发队员。更换队员仅对新冒险生效。':'已加入哨站，可在新冒险中出发。':'招募条件　'+j.goal+Crew.progress(profile,focus)}</small></div></div>
  <div class="actions">${btn(back===close?'返回哨站':'返回出发准备','close')+(unlocked&&!active?main('选择'+j.name+'出发','job:'+focus):active?main(back===close?'前往雾境之门':'确认队员',back===close?'portalSetup':'close'):'')}</div>`,back,true);
}
function research(){
 const dummy=G.start('lab',1);P.ensure(dummy);
 dialog('pack','','遗物研究','<div id="kit"></div>',close,true);
 $('panel').querySelector('.header').remove();
 editor=packEditor({root:$('kit'),run:dummy,G,P,icon,sound,save:()=>{},names,relicNames,fmt,refresh:()=>{},lab:true});
}
// 署名：Codex（OpenAI）｜2026-12-25｜出发、试炼独立选级，词典与错词图鉴分级检索、分页和复习。
// 署名：Codex（OpenAI）｜2026-12-25｜冒险直接使用书屋设置，试炼场仍可独立选词。
const grades=['全部',...window.FogWordBooks.slice(1)];
const gradeCounts=Array(grades.length).fill(0);
for(const w of data.words)gradeCounts[w.band]++;
const gradeOf=n=>Number.isInteger(n)&&n>0&&n<grades.length?n:1;
// 署名：Codex（OpenAI）｜2026-12-26｜英语与 DELF 共用书屋、图鉴和战斗，查词可省略重音，作答保留标准拼写。
const frenchBand=n=>n>=5&&n<grades.length;
const gradeName=n=>frenchBand(n)?grades[n]:n?n+' 级 · '+grades[n]:'原版';
const gradeTab=i=>frenchBand(i)?grades[i]:(i?i+' ':'')+grades[i];
const isFrench=w=>w?.lang==='fr';
const showTerm=w=>isFrench(w)?w.display:w.lemma;
const showPos=w=>isFrench(w)?FogFrench.pos(w):w.pos+'.';
const showExample=w=>w.example+(w.exampleZh?'　'+w.exampleZh:'');
const languageName=w=>isFrench(w)?'法语':'英文';
const quizLabel=(w,mode)=>({A:isFrench(w)?'法选中':'英选中',B:isFrench(w)?'中选法':'中选英',C:isFrench(w)?'拼写词头':'拼写原形'})[mode];
let trialBand=gradeOf(profile.trialBand);
function trialBooks(){
 return '<div class="gradeTitle"><b>试炼词书</b><span>'+gradeName(trialBand)+'　'+gradeCounts[trialBand].toLocaleString('zh-CN')+' 词</span></div>'+
   '<div class="gradeRow trialBooks">'+grades.slice(1).map((g,i)=>btn(gradeTab(i+1),'band:'+(i+1),'gradeBtn','aria-pressed="'+(i+1===trialBand)+'"')).join('')+'</div>'
}
const spellLengths=w=>[...new Set(w.accept.map(s=>s.length))].join(' / ')+' 个字母';
const spellingHint=w=>isFrench(w)?(w.cloze||'首字母 '+w.lemma[0]+'　·　'+spellLengths(w))+'　只写词头，保留重音。':w.cloze||'首字母 '+w.lemma[0]+'　·　'+spellLengths(w)+'，请输入完整单词。';
const dictionary=[...data.words].sort((a,b)=>a.lemma.localeCompare(b.lemma,'fr'));
const searchNorm=s=>G.norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae');
const searchKey=w=>searchNorm([w.lemma,w.display,w.theme,w.zh,...(w.accept||[])].join(' '));
const searchKeys=new Map(dictionary.map(w=>[w.id,searchKey(w)]));
function library(){browseWords(false)}
function book(){browseWords(true)}
function browseWords(journal){
 const all=journal?Object.keys(profile.journal).filter(id=>G.rows.has(id))
    .sort((a,b)=>Number(profile.journal[a].reviewed)-Number(profile.journal[b].reviewed)||profile.journal[b].count-profile.journal[a].count)
    .map(id=>G.rows.get(id)):dictionary;
 let band=0,page=0,results=all;
 const pageSize=24;
 dialog(journal?'book':'words','FIELD NOTES',journal?'错词图鉴':'探险词典',
   btn(icon('book')+' 每日背词','study','indexChip')+
   (journal?'<p>记录 '+all.length+' 个词　·　可用晶砂 '+crystalBalance()+'　·　历史获得 '+crystalsEarned()+'</p>':'<p>英语与 DELF 法语备考选编，释义待审校。法语查词可省略重音。</p>')+
   '<div class="gradeRow catalogGrades">'+grades.map((g,i)=>'<button type="button" class="gradeBtn" id="gradeFilter'+i+'">'+gradeTab(i)+'</button>').join('')+'</div>'+
   '<input class="vocabFind" id="findWord" type="search" placeholder="输入英语、法语、中文或法语主题" aria-label="查找词条">'+
   '<div class="list" id="allWords"></div>'+
   '<div class="wordPages"><button class="mBtn" id="prevWords">上一页</button><span id="wordCount" aria-live="polite"></span><button class="mBtn" id="nextWords">下一页</button></div>'+
   '<div class="actions" id="browserActions"></div>');
 function entry(w){
   const rec=journal?profile.journal[w.id]:null;
   const variants=(w.accept||[]).filter(s=>G.norm(s)!==G.norm(w.lemma));
   return '<div class="word"><div><b class="accent" lang="'+(isFrench(w)?'fr':'en')+'">'+showTerm(w)+'</b>　'+showPos(w)+' '+w.zh+
     '<small>'+gradeName(w.band)+(w.theme?'　·　'+w.theme:'')+(variants.length?'　·　也可拼作 '+variants.join(' / '):'')+(w.example?'　·　'+showExample(w):'')+'</small>'+
     (rec?'<small>'+quizLabel(w,'A')+' '+(rec.by?.A||0)+'　'+quizLabel(w,'B')+' '+(rec.by?.B||0)+'　拼写 '+(rec.by?.C||0)+'</small>':'')+
     '</div>'+FogVoice.buttons(w)+(rec?btn(rec.reviewed?'复习过':'练习','review:'+w.id,'mBtn'):'')+'</div>'
 }
 function draw(){
   const count=Math.max(1,Math.ceil(results.length/pageSize));
   const slice=results.slice(page*pageSize,(page+1)*pageSize);
   $('allWords').innerHTML=slice.map(entry).join('')||'<div class="note">'+
     (journal&&!all.length?'战斗和机关的错词会收录在这里。':'没有匹配的词条。')+'</div>';
   $('allWords').scrollTop=0;
   $('prevWords').disabled=page===0;$('nextWords').disabled=page+1>=count;
   $('wordCount').textContent=results.length.toLocaleString('zh-CN')+' 词　·　'+(page+1)+' / '+count+' 页';
   if(journal)reviewSet=slice.slice(0,5).map(w=>w.id);
   $('browserActions').innerHTML=journal?btn('返回','close')+btn('全部词条','words')+
       (reviewSet.length?main('练习 '+reviewSet.length+' 词','reviewFive'):''):btn('错词图鉴','book')+main('返回哨站','close')
 }
 function filter(){
   const term=searchNorm($('findWord').value);
   results=all.filter(w=>(!band||w.band===band)&&(!term||(searchKeys.get(w.id)||searchKey(w)).includes(term)));
   grades.forEach((_,i)=>$('gradeFilter'+i).setAttribute('aria-pressed',String(band===i)));
   page=0;draw()
 }
 grades.forEach((_,i)=>{$('gradeFilter'+i).onclick=()=>{band=i;filter()}});
 $('prevWords').onclick=()=>{if(page>0){page--;draw()}};
 $('nextWords').onclick=()=>{if((page+1)*pageSize<results.length){page++;draw()}};
 $('findWord').oninput=filter;filter()
}

function campOffer(id){
 const {nodes,pathFor,priceFor}=FogStationData, node=nodes.find(n=>n.legacy===id);
 const ranks=profile.station.ranks,path=pathFor(node.id,ranks);
 return {node,cost:priceFor(path,ranks),extra:priceFor(path.slice(0,-1),ranks)}
}
// 署名：Codex（OpenAI）｜2026-12-27｜营地同步灯树展示阶段、书屋每日换货券及吞雾鲸各档首胜荣誉。
// 署名：Codex（OpenAI）｜2026-12-25｜营地建设。灯树八盏悬灯对应八处设施，保留原升级价格与前置关系。
function campCanopy(active){
 const lamps=[[77,94,24],[115,51,21],[163,85,32],[203,31,24],[263,34,19],[307,81,30],[346,54,17],[384,94,23]];
 const stars=Array.from({length:82},(_,i)=>{
   const x=13+(i*83.11)%411,y=6+(i*i*17.41)%185;
   return '<circle cx="'+x+'" cy="'+y+'" r="'+(.55+i%4*.23)+'" opacity="'+(.2+i%5*.12)+'"/>'
 }).join('');
 const leaves=Array.from({length:104},(_,i)=>{
   const n=i*2.39996,r=Math.sqrt((i+.5)/104),x=232+179*r*Math.cos(n),y=76+61*r*Math.sin(n)-14*(1-r);
   return '<path d="M0 0Q7 -10 16 0Q7 8 0 0" fill="'+['#78c9b1','#519a8f','#b1d5a4','#3f9084'][i%4]+'" opacity="'+(.23+(i%5)*.078)+'" transform="translate('+x+' '+y+') rotate('+(i*53%176-88)+') scale('+(.33+(i%8)*.066)+')"/>'
 }).join('');
 const branches=[
 'M228 175 C193 141 253 125 218 82 Q192 46 203 30',
 'M218 160 Q188 123 152 123 C125 121 103 89 65 93',
 'M219 148 Q202 99 162 85 Q132 78 99 38',
 'M228 126 Q245 94 278 86 Q328 77 354 44',
 'M236 161 Q260 132 304 125 Q331 92 396 93',
 'M235 154 C224 114 288 89 261 23',
 'M159 122 Q143 91 107 89','M154 81 Q182 63 158 32',
 'M256 98 Q231 64 242 41','M309 80 Q335 87 361 69',
 'M191 56 L218 31 L233 16','M330 103 Q352 101 369 77',
 'M269 36 Q295 46 303 26','M140 104 Q113 113 86 107'
 ];
 const limbs=branches.map((d,i)=>'<path d="'+d+'" stroke-width="'+[10,5,6,6,5,7,2,2,3,2,2,2,2,2][i]+'"/>').join('');
 const visible=active.length===4?[lamps[1],lamps[2],lamps[5],lamps[6]]:lamps;
 const lanterns=visible.map(([x,y,len],i)=>{
   const lit=active[i],color=lit?'#ffda82':'#9bbeb2';
   return '<g transform="translate('+x+' '+y+')"><path d="M0 0V'+len+'" stroke="'+color+'" stroke-width="1" />'+
     '<g transform="translate(0 '+len+')">'+(lit?'<circle cy="6" r="25" fill="url(#campHalo)"/>':'')+
     '<path d="M0 -4 8 5 0 16 -8 5Z" fill="'+(lit?'#fbb959':'#183544')+'" stroke="'+color+'" stroke-width="1.4"/>'+
     '<path d="M0 0 3.4 5.6 0 11 -3.4 5.6Z" fill="'+(lit?'#fff6bc':'#517773')+'"/><circle cy="20" r="1.6" fill="'+color+'"/></g></g>'
 }).join('');
 return `<svg class="campCanopy" viewBox="0 0 434 204" aria-hidden="true" focusable="false">
 <defs>
 <radialGradient id="campHalo"><stop stop-color="#fff5a9"/><stop offset=".28" stop-color="#ffba4c" stop-opacity=".55"/><stop offset="1" stop-color="#ffbc43" stop-opacity="0"/></radialGradient>
 <radialGradient id="campMoon"><stop stop-color="#69cbaf" stop-opacity=".63"/><stop offset="1" stop-color="#287473" stop-opacity="0"/></radialGradient>
 <linearGradient id="campLimb" x2="0" y2="1"><stop stop-color="#a0bc88"/><stop offset=".5" stop-color="#6d8064"/><stop offset="1" stop-color="#3c4144"/></linearGradient>
 </defs>
 <ellipse cx="231" cy="85" rx="211" ry="157" fill="url(#campMoon)"/>
 <g fill="none" stroke="#acd4ad" opacity=".24"><circle cx="232" cy="103" r="90"/><circle cx="232" cy="103" r="96" stroke-dasharray="1 6"/><path d="M105 106 Q232 -48 359 106 Q232 252 105 106Z"/></g>
 <path fill="#1b454c" d="M22 204 111 147 173 173 215 154 254 173 320 147 358 158 431 102 434 204Z"/>
 <path fill="#0f303a" d="M0 204 116 173 145 180 188 164 254 178 294 166 347 178 434 142 434 204Z"/>
 <g fill="#ffe2a2">${stars}</g><g>${leaves}</g>
 <path d="M121 204 Q165 173 204 175 L236 157 287 178 347 204Z" fill="#213c3d"/>
 <g stroke-linecap="round" fill="none" stroke="url(#campLimb)">${limbs}</g>
 <path d="M153 193 Q218 177 211 137 L184 97 Q236 141 233 91 Q263 77 250 61 Q261 100 240 115 Q226 156 285 132 Q245 144 249 163 Q253 183 319 194 Q269 191 232 176 Q207 187 153 193" fill="#263c3d" stroke="#a29561" stroke-width="1.8"/>
 <path d="M152 190Q216 181 219 163 M237 166Q262 188 308 193 M222 137Q183 84 135 71 M238 132Q260 98 305 84 M231 131Q229 68 206 52" stroke="#ffd580" stroke-width="1.4" fill="none"/>
 ${lanterns}
 <circle cx="231" cy="145" r="36" fill="url(#campHalo)"/>
 <path d="M231 119 249 144 231 169 213 144Z" fill="#795a36" stroke="#ffdf91" stroke-width="2"/>
 <path d="M231 126 243 144 231 162 219 144Z" fill="#fff4ae"/>
 <path d="M231 128V160L243 144Z" fill="#efb348"/>
 <path d="M214 179 Q230 174 247 179 M194 185 Q231 178 268 185 M177 192 Q231 184 285 192" stroke="#bfd39e" opacity=".76" fill="none"/>
 </svg>`
}
function camp(){
 const balance=crystalBalance(),p=profile.station,{nodes,houses}=FogStationData;
 const {facilities,perHouse}=FogStation.visibility(profile);
 const active=houses.slice(0,facilities).map((_,h)=>nodes.some(n=>n.h===h&&p.ranks[n.id]));
 const lit=nodes.filter(n=>p.ranks[n.id]).length;
 const guide=facilities===4?'点亮第一盏灯，展开另外四座设施':perHouse===4?'击败第 6 格首领并结算，展开随行服务':'点亮设施，解锁随行服务和技能传承';
 const gift=FogStation.dailyGift(profile);
 const daily=gift.ready?'今日已打卡，下一次新冒险换货券 +1':gift.claimed?'今日换货券已领取':'任一词书新词达标，新冒险换货券 +1';
 const honors=FogAscent.whaleHonors(profile);
 const whale=honors.length?'吞雾鲸 · 已通关难度 '+honors.join('、')+'（'+honors.length+' / 10）':'第 30 格吞雾鲸，每档首胜额外 +'+FogAscent.whaleBonus+' 晶砂';
 const line=(name,text)=>'<div class="campSub" style="gap:.75em"><b style="flex:none">'+name+'</b><span>'+text+'</span></div>';
 const rewards=line('探险书屋',daily+(gift.ready?' · 当天有效':' · 每日限 1 张'))+(honors.length||profile.ascent?.cleared?line('终幕荣誉',whale):'');
 const tree=btn(campCanopy(active)+`<span class="campBranch">
   <strong>哨站灯树</strong>
   <span>${guide}</span>
   <span class="campProgress">设施 ${active.filter(Boolean).length} / ${facilities}<i></i>灯盏 ${lit} / ${facilities*perHouse}<i></i>传承 ${p.scrollTier} / ${FogStation.scrollPrices.length}</span>
   <b>进入灯树 ${icon('arrow')}</b></span>`,'stationTree','campFeature','aria-label="进入哨站灯树，解锁设施与出发服务"');
 const items=Object.entries(campTracks).map(([id,t])=>{
   const rank=profile.upgrades[id],max=rank>=t.costs.length,{cost,extra}=campOffer(id);
   const pips=t.costs.map((_,i)=>'<i class="'+(i<rank?'full':'')+'"></i>').join('');
   const effect=t.effect(rank).replace(/^新冒险/,'');
   const next=max?'':' → '+t.effect(rank+1).slice(t.effect(rank+1).lastIndexOf('+'));
   const disabled=max||balance<cost;
   const label=max?'已满级':'升级 '+icon('diamond')+cost;
   return `<section class="campBoost">
    <span class="campTool">${icon(t.icon)}</span>
    <div><b>${t.name}</b><span class="campRank" aria-label="已升级${rank}次">${pips}</span>
    <small>${effect}<em>${next}</em></small></div>
    <div class="campPurchase">${btn(label,'upgrade:'+id,'campBuy',`aria-label="${t.name}${max?'已满级':'升级，花费'+cost+'晶砂'}" ${disabled?'disabled':''}`)}
    ${extra?'<small>含前置 '+extra+' 晶砂</small>':''}</div></section>`
 }).join('');
 dialog('camp','零号哨站　/　OUTPOST','营地建设',tree+rewards+
  '<div class="campSub"><b>基础升级</b><span>下次出发生效</span></div>'+
  '<div class="campBoosts">'+items+'</div>'+
  '<div class="campFoot">'+btn(icon('book')+'遗物研究 · 试摆','research','campLab')+btn('返回哨站','close')+'</div>',close,true);
 $('panel').querySelector('.header .mBtn').insertAdjacentHTML('beforebegin',
   '<div class="campFunds"><b>'+icon('diamond')+' 可用晶砂　'+balance+'</b><small>累计 '+crystalsEarned()+'　·　投入 '+crystalsSpent()+'</small></div>')
}

function upgrade(id){
 const t=campTracks[id];if(!t)return;
 const rank=profile.upgrades[id];if(rank>=t.costs.length)return;
 if(!FogStation.buy(profile,campOffer(id).node.id)){toast('晶砂不足，完成冒险或净化污染区可获得更多。');return}
 save();tools();sound('open');camp();toast(t.name+'已升至 '+profile.upgrades[id]+' 级');
}
function help(){
 dialog('help','FIELD GUIDE','冒险指南',`
 <h3>哨站灯火</h3><p>从灯树点亮常驻设施，用晶砂解锁服务。出发时最多带两项，需来自不同设施。进入新区后点右上角「随行」查看手册、委托、巡商和工匠。已开始的冒险保留出发时的配置。</p>
 <p>背单词可独立使用。先练到期词再学新词。英语支持英式和美式发音。法语用设备的法语语音朗读，可选常速或慢速。</p>
 <p>新档从难度 1 开始，在正式冒险中击败双生风隼后解锁下一档。试炼不计首胜。所有词书默认开放。</p>
 <h3>01　从哨站出发</h3><p>WASD 或方向键走动，靠近后按 E。点设施和浮标也能自动走近。在哨站从北侧传送门出发，工坊可升级并试摆遗物，篝火可选专长，东侧有试炼场和书屋。</p>
 <p>在「背单词」或「探险书屋」点「切换词书」，选择英语或法语 DELF A1 至 B2。新冒险默认跟随每日背词，也可以在「新冒险」页单独指定词书。继续冒险沿用原书，试炼场可独立选书。</p>
 <p>战斗每场锁定 25 个词。冒险难度决定战斗强度和题型比例，书屋的「巩固题型」从下一组背词开始生效。错词图鉴的「全部词条」可以按词书、词头、中文或主题查词。法语查词时可省略重音，例如 ecole 可找到 une école。</p>
 <p>进入野外先开宝箱。走到任一条尚有迷雾的边，按 E 或点击驱雾浮标，从三个群系中选一个。完成最新区域任务后再次获得核心，可以走回任何旧区域，向其他方向开路。按 M 查看地图或寻路到边缘。每三次驱雾获得一枚路线印。</p>
 <p>带书本标记的机关每次操作都要答一题。答对才执行，答错固定扣最大生命的 4%，不受难度、护盾或遗物影响，生命归零会结束本局。题目出现时探索暂停，取消不扣血，重新打开仍是原题。读线索和领取补给无需答题。</p>
 <h3>02　识词充能，手动出招</h3><p>数字 1–4 选答案，拼写后按回车。法语只写词头，保留重音，例如 une école 填 école。答对得 1 点，上限 5。点技能或按 F1–F5 施放。敌招到期前 3 秒内举盾。多目标点血条或按 Tab 切换。</p>
  <p>新冒险只带 F1 轻击和 F2 防御。学会的法术可以自由放进 F3、F4、F5，三栏都装攻击法术也行。同一法术只占一栏。旧招保留对应栏位和基础能力，领悟即可独立使用。</p>
  <p>在试炼场点「搭配技能」，可替换 F2 的盾和 F3 的攻击。试试用回声盾挡下整次伤害再放潮汐。结束后点「同题换装」能用相同的题序再挑战，冒险中的技能不受影响。</p>
 <h3>03　失误与复习</h3><p>战斗中答错直接扣最大生命的 5%–9.5%，可致死，护盾无法抵挡。每战固定 25 词，第二轮先出本战仍答错的词。在错词图鉴中可以自由复习。Esc 暂停。</p>
 <h3>04　五幕远航</h3><p>第 6 格击败铁闸蟹，选择沉钟港或悬帆高原。第 12 格双生风隼倒下后，难度首胜立即记入档案，可以结算或继续深入。之后第 18、24、30 格依次挑战熔炉守卫、逆时钟匠和吞雾鲸。新幕第一格生成前可在地图改选航向。</p>
 <p>普通区有金顶入口，靠近按 E 进入室内、阅读纸签或操作世界机关。按 J 看航海手记，可以定位旧地。每幕的第三个主任务完成后记得回访，进入首领战后该幕的世界机关关闭。读图和走动免费，实际操作答错扣 4% 最大生命。每幕抽一件偶遇或人物支线，第四个主任务完成时故事收尾。建筑中的导师与藏卷可提供技能书。</p>
 <h3>05　背包与路线印</h3><p>探索时按 B 打开背包。选中遗物时，它占据的每一格都会亮起青框。拖动遗物，或选中后点空格移动。遗物可按 R 旋转。印记只能移动，方向由每组三个新开的区块决定。点亮时还会获得对应方向的加成。直印和弯印要覆盖三件不同的遗物，发光边框内的中心格得到强化。散印只需一件。工坊的「遗物研究」可试摆不同构筑。图鉴收录 120 件遗物，每局按六档各抽取两件。互斥改造可同时收藏，但同组只能装入一件。</p>
 <h3>06　探路和撤离</h3><p>滚轮和小地图下方的减号、加号可调整视野，范围 85%–120%，点百分比重置。罗盘始终朝北，黄菱形是宝箱，带圆心的金色菱形是建筑入口，红菱形是主守卫，绿箭头指向相邻区块，金色箭头指向可驱散的雾墙。走过的地形会留下记录。</p>
 <p>驱雾后停留在原地。向前走、按 E 或点「进入」浮标跨区。方向键可随时接管。靠近怪物会被追击，跑远可以甩开它。接战时附近最多两只巡逻怪会加入，点「撤离」可暂时脱身。</p>
 <p>每次成功驱雾，全图怪物和首领的生命增加 ${fmt(G.cfg.base.hpGrowth*100)}%，伤害增加 ${fmt(G.cfg.base.damageGrowth*100)}%。按驱雾次数累加，回访旧区也保留。污染强化另算，试炼场不受影响。</p>
  <p>留意主路旁的青色路标。沿小径走到尽头，靠近后按 E 或点标签。营火最多回复 12 点生命，补给车提供 1 张换货券，晶塔为下次战斗储备 1 点充能。满血时可留着营火，晶塔最多储备 1 点。发现过的地点会在罗盘上留下青星，用完后变暗。</p>
  <h3>07　选择区块任务</h3><p>普通区块可以选守卫战，也可以选探索。紫色标记是当前可操作目标，点左下角任务可自动寻路。八个群系各有独立环境事件，未污染探索区可以绕开巡逻怪。</p>
 <p>强度越高，遗物占格越大，依次占 1、2、3、4、6 或 9 格，装入 5×5 背包才生效。放不下的遗物进入备用栏。蓄能管组开局提供 1 点充能，前后两战都装入时可带入余能。遮雨布减免每战前两次答错的生命损失。新获得的路线加成会替换上一次未使用的加成，背包里已解锁的印记仍可使用。</p>
 <h3>08　截频与雾核污染</h3><p>领悟并装配后，F5「截频」消耗 2 点充能，让当前目标的招式读条增加 2.5 秒并清除其护甲；同一招只能截频一次。难度 1 没有污染；难度 2 起，普通新区开图时有 8% 基础概率受到污染，每提高一档难度增加 3%，难度 10 为 32%。</p>
 <p>污染区敌人生命 +20%，并获得迅捷、棘甲或回响规则。必须分批或同时清理本区全部怪物才能操作主任务；宝箱和钱袋不封锁。每区首次完全净化奖励 20 金和 8 点基础晶砂。首领格与试炼不生成污染。</p>
 <h3>09　营地建设</h3><p>在哨站进入工坊，可用结算晶砂升级医疗舱、补给线和遗物工坊。升级只作用于之后的新冒险，不修改当前存档。</p>
 <h3>10　盐潮滩 · 潮汐航线</h3><p>先调查岸边的潮汐标尺，再选择水闸。西闸是安全长路，东闸更近但有巡逻怪；任一水闸都能开通对岸主线。两座水闸同时开启会露出中央沉船，里面藏有额外补给。水位、机关和秘密状态会随冒险保存。</p>
 <h3>11　雨杉林与赤陶坡</h3><p>雨杉林要按记录中的低、中、高音顺序回应共鸣树，错误会重置音序，无错连通可发现空心树。赤陶坡只能在西壁安全路线和东壁宝藏路线中选择一侧，东壁爆破会惊动巡逻怪。</p>
 <h3>12　灯芯泽与风车原</h3><p>灯芯泽每座灯会切换自身与下一座灯，全亮开主路，恰好四次操作全亮可发现长明灯芯。风车原让双风车朝北开通主风道并提高本区移动速度，主线后改朝东可找到滑翔囊。</p>
 <h3>13　旧港 · 货运与仓库</h3><p>把两只货箱各推三次到装船区，再按货运单寻找带青色封条的安全仓库。货箱会真实阻挡路线；搜错仓库会惊动巡逻怪。</p>
 <h3>14　晶辉洞与灰烬炉</h3><p>晶辉洞按记录调整青、金、紫三色光序，主线后使用反向光序可开启折光密室。灰烬炉三只阀门分别改变 +2、−1、+1 压力，压力 2 开主路，主线后压力 0 开冷却密室；压力达到 3 会惊动巡逻怪。</p>
 <h3>15　装备与图鉴</h3><p>在设置中打开图鉴，查看全部遗物和装备。探索时按 I 换装，武器、防具各有一栏，饰品有两栏。战斗中不能换装。起始营地和随后两区的宝箱依次优先提供武器、防具、饰品。怪物名牌旁的小包表示携带装备。战利品自动收入装备栏。铁闸蟹战后可从三件专属装备中选一件。</p>
 <h3>16　队员与当地装备</h3><p>在篝火或出发前打开名册，选择队员或查看招募条件。新队员从下一局开始可选。新区域宝箱可查看当地装备，每幕有一次机会换领同部位的其他装备。每局从六档遗物各选两件放入普通宝箱。</p>
 <h3>雾路商队 · T</h3>
 <p>点金币旁的「商路」导航，靠近摊位按 E 交易。起始营地有补给铺，奇数格有当地摊位，第 2、8 格有流浪商人，第 4、10 格有黑市。流浪商人在两次驱雾后离开，其余店铺可以回访。</p>
 <p>选中商品再确认。每店可换货两次，依次花 8、16 金，也可用换货券。每幕可接一单押运，交 8 金押金，到新摊位交付领回 18 金。先卸下装备再出售或拆解，工料用来强化和附魔。重铸前须将遗物收进备用栏。寄存的装备无法交易。</p>
 <h3>研习 · L　/　招式 · K</h3>
 <p>营地首箱送《火球术》。普通怪基础掉书率 15%，后续宝箱基础附书率 30%。读灯每级分别增加 2 和 5 个百分点。精英和首领战胜利可三选一。也可找导师、探索邻屋或向商人购书。驱雾只开路。</p>
 <p>按 L 研习，每本累计答对 3 个不同词，答错记入错题本，保留进度且不扣血。F3–F5 空栏自动装配。按 K 可随时查看、换招。书和招式随冒险结束清空，吞雾鲸的传承留给下一局。所有地方招式和法术都能直接学，无需其他招式或灯树等级。</p>
 <p>战前可以换招。开战后锁定搭配，暂停可看详情。法术按标价扣充能，治疗法术每战每招 1 次，延迟敌人出招的法术每战每招 2 次。法盾最多叠加至 40 点，各层独立计时，先用最早到期的层。试炼可自由搭配招式。哨站设置中还可以试逛商队、体验世界分区与失铃关栈推演。</p>
 <h3>17　八地异闻</h3><p>每地有 5 种地方怪，以及游荡怪、异闻、精英和领主各 1 种。在第 2–5、7–11 格未受污染的区域，清理后再回来，在地图中点「前往观察」，或循青色路标前往补给小径。靠近书本浮标按 E，可观察和切换对象。</p>
 <p>同一处观察过游荡怪和异闻后，领主会现身。第 6 格首领倒下后，每局可任选一位精英或领主挑战。已经击败巡逻怪的位置仍可观察，不再提供战斗和奖励。去设置中的怪物图鉴可看模型、动作和应对方法。在哨站可直接从图鉴进入试炼。</p>
 <div class="actions">${main('知道了','close')}</div>`,modalKey==='settings'?collection.settings:modalKey==='pause'?pause:close)
}
// 署名：Codex（OpenAI）｜2026-12-25｜先在试炼比较两栏技能，更换装备后可重打同一组题。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 绘制首领秘技冠冕纹章。
// 署名：Codex（OpenAI）｜2026-12-25｜整合十六地招式录到 v0.12.0。
// 署名：Codex（OpenAI）｜2026-12-25｜绘制技能选择器的八群系与八世界纹章，按所在分区继承界面主色。
(function (root) {
  'use strict';
  const brass = '#ffe3a4';
  const body = (d, opacity = 0.15) =>
    `<path d="${d}" fill="currentColor" fill-opacity="${opacity}"/>`;
  const line = (d, w = 2.25, color = 'currentColor') =>
    `<path d="${d}" stroke="${color}" stroke-width="${w}"/>`;
  const gold = (d, w = 2.25) => line(d, w, brass);
  const inlay = d =>
    `<path d="${d}" stroke="${brass}" stroke-width="2" fill="${brass}" fill-opacity=".32"/>`;
  const dot = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="${brass}"/>`;
  const star = (x, y, r) =>
    `<path d="M0 -5 1.5 -1.5 5 0 1.5 1.5 0 5 -1.5 1.5 -5 0 -1.5 -1.5Z" transform="translate(${x} ${y}) scale(${r / 5})" fill="${brass}" stroke="none"/>`;
  const rotate = (angle, x, y, art) => `<g transform="rotate(${angle} ${x} ${y})">${art}</g>`;
  const waves = line('M6 48q6 5 13 0t13 0 13 0 13 0M17 56q5 3 10 0t10 0 10 0');
  const symbols = new Map([
    ['雨杉林',
      body('M32 5 19 23h6L13 37h8L9 50l15-2M40 48l15 2-12-13h8L39 23h6L32 5') +
      line('M25 23l7-3 7 3M21 37l11-5 11 5M32 32v7M11 17l-3 6M53 13l-3 6M57 24l-2 4') +
      inlay('M25 52q2-2 2-7a5 5 0 0 1 10 0q0 5 2 7Z') + dot(32,56,1.9)],
    ['盐潮滩',
      body('M6 43C21 44 20 12 42 15Q55 16 56 28C48 20 38 24 38 33Q38 43 57 42Q50 51 33 47L21 43Z') +
      line('M18 42Q27 39 29 31M33 38q2 6 9 6M7 52q6 4 13 1t13 0 13 0 11 0') +
      inlay('M10 20 17 9l7 11-7 9Z') + gold('M10 20h14',1.6) + star(48,33,4)],
    ['赤陶坡',
      body('M20 8h24v6l-4 2v5q16 7 12 20l-8 13-2 3H22l-2-3-8-13q-4-13 12-20v-5l-4-2Z') +
      line('M24 16h16M12 31h17m9 0h14M13 39h12m9 0h17M20 53h20M17 35h4m22 0h4') +
      gold('M35 19l-5 9 5 4-9 6 7 5-4 12M26 38l-4 7h-6',2.6)],
    ['灯芯泽',
      line('M21 44q-4-16-12-20m6 5-2-12m31 27q0-14 9-23M8 43q5-1 9 4 13 14 30 0 4-5 9-4M22 57h20') +
      body('M23 21h18l-2 22H25Z') + line('M26 16a6 6 0 0 1 12 0M21 21l4-5h14l4 5M24 43h16') +
      inlay('M32 26q-9 11 0 12 9-1 0-12Z') + star(51,11,3.4) + dot(13,12,1.7)],
    ['风车原',
      body('M24 36 19 56h26l-5-20') + line('M14 56h36M7 41h5M52 16h6') +
      [0,90,180,270].map(a => rotate(a,32,27,
        body('M29 24 18 17 12 10l7-5 10 16Z',0.25))).join('') +
      dot(32,27,4) + gold('M29 55v-7a3 3 0 0 1 6 0v7')],
    ['旧港',
      body('M29 18h6v28q9 0 14-9l-5-2 13-6-1 15-4-3q-7 11-20 16-13-5-20-16l-4 3-1-15 13 6-5 2q5 9 14 9Z') +
      line('M26 12a6 6 0 1 1 12 0 6 6 0 1 1-12 0M16 23h32',3) +
      gold('M26 31l12-5M26 37l12-5M26 43l12-5') + dot(16,23,2.2) + dot(48,23,2.2)],
    ['晶辉洞',
      body('M20 19 32 5l12 14-6 34-6 5-6-5Z') + body('M21 32 8 23v17l13 10M43 32l13-9v17L43 50') +
      line('M20 19l12 6 12-6M8 23l7 13 6 5M56 23l-7 13-6 5') +
      gold('M32 26v25') + star(32,17,4.5) + star(52,12,4)],
    ['灰烬炉',
      body('M8 54V31q0-18 24-18t24 18v23H45V34a13 13 0 0 0-26 0v20Z') +
      line('M6 55h52M8 44h10m28 0h10M8 34h10m28 0h10M13 20l8 7m30-7-8 7M32 13v8') +
      inlay('M32 49q-12-1-7-14l4 4q5-7 4-13 15 20-1 23Z') + gold('M21 10l-2-3m24 3 2-3M32 7V5')],
    ['雾岸前哨',
      body('M24 25h16l5 25H19ZM21 15l11-9 11 9Z') +
      line('M25 15v10m14-10v10M19 25h26M23 33l17-5M22 42l20-6M14 50h36M7 56h23m5 0h8',2.5) +
      inlay('M19 19 6 15v10l13-4ZM45 19l13-4v10l-13-4Z') + dot(32,20,2.8)],
    ['沉钟港',
      rotate(-14,32,28,
        body('M14 38q5-4 5-13a13 13 0 1 1 26 0q0 9 5 13Z') +
        line('M28 12a4 4 0 1 1 8 0M19 32h26') +
        inlay('M26 38a6 6 0 0 0 12 0Z') + gold('M26 24q0-4 4-5')) +
      waves + dot(53,15,2) + dot(57,8,1.2)],
    ['悬帆高原',
      body('M6 32 32 8l26 24-14-4-12 5-12-5Z') +
      line('M20 28 32 8l12 20M32 33v7M6 48l12-6 6 13m34-7-12-6-6 13M6 55l7-4m45 4-7-4') +
      gold('M16 28l16 19 16-19M26 47h12') + dot(32,40,2.6)],
    ['赤轨炉城',
      body('M9 22h46l-6 19H15Z') + line('M6 22h52M23 28l2 7m7-7v7m9-7-2 7M6 52h52M14 52l-3 5m39-5 3 5M32 52v5') +
      inlay('M14 20l6-8 8 2 7-8 9 9 4-1 3 6Z') +
      gold('M18 46a4 4 0 1 1 8 0 4 4 0 1 1-8 0M38 46a4 4 0 1 1 8 0 4 4 0 1 1-8 0')],
    ['晶脊矿庭',
      body('M7 49V25Q8 10 32 5q24 5 25 20v24h-7V26q0-10-18-14-18 4-18 14v23Z') +
      line('M6 49h11m30 0h11M8 23h6m36 0h6M32 5v7M16 55h32') +
      inlay('M32 17 20 32h24ZM20 37h24L32 50Z') + gold('M32 19v12M32 38v10',1.7)],
    ['长夜灯市',
      body('M6 26q11 0 26-17 15 17 26 17l-5 6H11Z') +
      line('M13 26h38M24 25l8-16 8 16M32 9V5M16 32v5m32-5v5M32 32v18M25 55h14') +
      [16,48].map(x => `<g transform="translate(${x} 37)">` +
        inlay('M-4 0h8q5 6 0 12h-8q-5-6 0-12Z') + gold('M0 1v10M0 12v5',1.6) + '</g>').join('') +
      star(51,11,4)],
    ['倒悬钟庭',
      body('M11 28a21 21 0 1 1 42 0 21 21 0 1 1-42 0Z') +
      line('M32 7v6m0 30v6M11 28h6m30 0h6M17 13l4 4m26-4-4 4M17 43l4-4m26 4-4-4M22 51l10 7 10-7') +
      gold('M32 40V28l10-6M7 9v11m50-11v11') + dot(32,28,3)],
    ['鲸眠雾海',
      body('M28 44Q30 35 17 31 7 28 5 14 22 15 32 26 42 15 59 14 57 28 47 31 34 35 36 44') +
      line('M13 21q12 3 15 10m23-10q-12 3-15 10') + waves +
      star(32,12,6) + dot(20,9,1.4) + dot(43,8,1.4)]
  ]);
  const crown = 'M9 21 21 29 32 12 43 29 55 21 48 46H16Z';
  symbols.set('首领秘技', body(crown,.25) + line(crown) +
    gold('M15 41H49M18 51H46') + star(32,31,6) + dot(32,7,2.3) + dot(7,16,2) + dot(57,16,2));
  const compass = body('M32 6 52 52 32 40 12 52Z') + gold('M32 10v29');
  root.artSeal = zone =>
    `<svg class="artSeal" viewBox="0 0 64 64" width="64" height="64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${symbols.get(zone) || compass}</svg>`;
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜卸下和重置时同步保留历史装配的法术。
// 署名：Codex（OpenAI）｜2026-12-27｜战斗招式录优先显示禁用或次数耗尽的原因。
// 署名：Codex（OpenAI）｜2026-12-27｜接入既有法术的自由栏显示与反馈。
// 署名：Codex（OpenAI）｜2026-12-26｜战斗中显示实时轻重样本、伤害与法盾层时长。
// 署名：Codex（OpenAI）｜2026-12-26｜159 条招式录寄语接入法语，按冒险和试炼选择切换，支持略去重音查找。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.14.0 招式录按单招领悟，接入待学书卷、锁定图鉴与首领秘技。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.12.0 招式录支持跨区购书、手册替换提示、预约遭遇状态恢复。
// 署名：Codex（OpenAI）｜2026-12-25｜地方招式索引、出发选修、战前搭配、试炼和战中提示。
const Arts=window.FogArts,trialArts=Array(5).fill(null),startArts=trialArts.slice();
const artIcons=['sword','shield','bolt','plus','signal'];
const inkColors=['#87e8be','#9fe4f9','#ffae8b','#ffe993','#c2ecc9','#94dff1','#d1baff','#ffa67a',
 '#b4f5db','#7bdbeb','#ffbea4','#ffaf81','#b1d1ff','#ffda88','#c9bcff','#a3f1f3','#ffe099'];
// 法语DELF/游戏/招式法语.txt 由原寄语及释义匹配至招式编号，列表排序不影响译文。
const delfArtLines=Object.freeze({
 "B1-1": "Frappez à la porte et attendez.",
 "B1-2": "Écoutez le deuxième coup de cloche.",
 "B1-3": "Le sol bourdonne sous vos pieds.",
 "B1-4": "Gardez la plaie au sec.",
 "B1-5": "Toujours pas de réponse.",
 "B1-6": "Renvoyez le colis.",
 "B1-7": "Gardez-en un peu pour l’hiver.",
 "B1-8": "Jouez ensemble quand vous serez prêts.",
 "B2-1": "Passez de l’autre côté.",
 "B2-2": "Prenez le chemin le plus long.",
 "B2-3": "Attendez la marée basse.",
 "B2-4": "Buvez à petites gorgées.",
 "B2-5": "Défaites le nœud.",
 "B2-6": "Gardez-en un grain en réserve.",
 "B2-7": "Traversez le pont maintenant !",
 "B2-8": "Ouvrez les deux écluses en même temps !",
 "B3-1": "Appuyez tant que l’argile est molle.",
 "B3-2": "Soutenez la poutre.",
 "B3-3": "Trouvez la brique creuse.",
 "B3-4": "Assemblez les morceaux.",
 "B3-5": "Je retire ce que je viens de dire.",
 "B3-6": "Arrêtez après le deuxième coup de pelle.",
 "B3-7": "Vérifiez le solde.",
 "B3-8": "Tournez la bouche d’aération vers vous.",
 "B4-1": "Coupez ce fil.",
 "B4-2": "Observez le reflet dans l’eau.",
 "B4-3": "Raccourcissez la mèche.",
 "B4-4": "Laissez une lampe pour moi.",
 "B4-5": "Faites attendre le bac !",
 "B4-6": "Apportez votre propre bouteille.",
 "B4-7": "Tirez sur le cordon de la lampe.",
 "B4-8": "Allumez les lampes dans l’ordre.",
 "B5-1": "Attendez le deuxième temps pour couper.",
 "B5-2": "Regardez les plumes de sa queue.",
 "B5-3": "Attendez la rafale.",
 "B5-4": "Orientez les deux voiles vers le nord.",
 "B5-5": "Suivez le sillage.",
 "B5-6": "Faites la couture à l’abri du vent.",
 "B5-7": "Attachez les deux manches ensemble.",
 "B5-8": "C’est l’heure de la pause !",
 "B6-1": "Cette caisse est-elle vide ?",
 "B6-2": "Recomptez la cargaison de la première cale.",
 "B6-3": "Signez ici pour accuser réception.",
 "B6-4": "Libérez la marchandise.",
 "B6-5": "Échangez les positions des deux conteneurs.",
 "B6-6": "Ne bougez pas ce bras.",
 "B6-7": "Le poste à quai est encore occupé.",
 "B6-8": "Vérifiez l’orthographe sur le document.",
 "B7-1": "Retracez le trait en sens inverse.",
 "B7-2": "Laissez une lampe allumée.",
 "B7-3": "Placez-vous derrière le reflet.",
 "B7-4": "Tenez fermement le miroir.",
 "B7-5": "Visez la fente.",
 "B7-6": "Divisez le faisceau en deux.",
 "B7-7": "Assemblez les deux pièces.",
 "B7-8": "Désactivez les reflets.",
 "B8-1": "Faites passer le charbon.",
 "B8-2": "Retirez le rivet desserré.",
 "B8-3": "Arrêtez-vous à la deuxième graduation.",
 "B8-4": "Laissez sortir le reste de la vapeur.",
 "B8-5": "Brisez le sceau.",
 "B8-6": "Ouvrez les trois vannes.",
 "B8-7": "Réchauffez-vous les mains.",
 "B8-8": "Gardons la première version.",
 "W1-1": "Regardez derrière le poteau.",
 "W1-2": "Ramenez la lampe.",
 "W1-3": "Surveillez l’ombre.",
 "W1-4": "Remplissez la lampe d’huile avant la nuit.",
 "W1-5": "Alignez les trois lampes.",
 "W1-6": "Reprenez l’ancien chemin.",
 "W1-7": "Gardez le couvercle.",
 "W1-8": "Frappez une fois, puis sifflez.",
 "W2-1": "Quelle est la profondeur de l’eau ici ?",
 "W2-2": "Enfoncez le burin !",
 "W2-3": "Restez baissé jusqu’à la fin de l’écho.",
 "W2-4": "Bloquez le treuil.",
 "W2-5": "L’écoutille est au-dessus de l’eau.",
 "W2-6": "Faites descendre la cloche.",
 "W2-7": "La trousse est restée au sec.",
 "W2-8": "Ralentissez dans le brouillard.",
 "W3-1": "Suivez la manche qui flotte.",
 "W3-2": "Attrapez celui de devant avec le crochet.",
 "W3-3": "Les deux rafales vont se rejoindre.",
 "W3-4": "Prenez appui au dernier moment.",
 "W3-5": "Ce côté vers le haut.",
 "W3-6": "Attention à l’autre panier.",
 "W3-7": "Serrez bien le nœud.",
 "W3-8": "Vol interdit au-delà de ce point.",
 "W4-1": "Reliez les wagonnets deux par deux.",
 "W4-2": "Prenez la voie latérale.",
 "W4-3": "Envoyez le wagonnet à la fonderie.",
 "W4-4": "Retournez le wagonnet vide.",
 "W4-5": "Où sont les freins ?",
 "W4-6": "Visez le joint.",
 "W4-7": "Tirez sur la corde pour appeler au secours.",
 "W4-8": "Déviez le wagonnet vers la droite.",
 "W5-1": "Suivez le contour.",
 "W5-2": "Frappez au même endroit.",
 "W5-3": "Alignez les lettres.",
 "W5-4": "Inclinez un peu le miroir.",
 "W5-5": "Maintenez la pression.",
 "W5-6": "Épelez ce mot pour moi.",
 "W5-7": "Lisez à l’envers.",
 "W5-8": "Emprisonnez la lumière à l’intérieur.",
 "W6-1": "Combien coûte la traversée ?",
 "W6-2": "Surveillez la grande aiguille.",
 "W6-3": "Déchargez d’abord la balance.",
 "W6-4": "Il ne reste qu’un bateau.",
 "W6-5": "Échangez le reste contre des outils.",
 "W6-6": "Gardez la cape de pluie et le chapeau.",
 "W6-7": "Vous avez oublié votre monnaie !",
 "W6-8": "Dernier bac de la soirée !",
 "W7-1": "Pas le temps de tourner la page.",
 "W7-2": "Deux temps d’avance.",
 "W7-3": "Remontez le mécanisme une fois de plus.",
 "W7-4": "Frappez quand le balancier s’éloigne.",
 "W7-5": "Le véhicule est arrivé en avance.",
 "W7-6": "Juste à temps !",
 "W7-7": "Attendez un tic.",
 "W7-8": "Ralentissez l’horloge qui avance.",
 "W8-1": "Essuyez le sel sur le miroir.",
 "W8-2": "Cachez-vous derrière la voile.",
 "W8-3": "Encore un véhicule !",
 "W8-4": "Sonnez la cloche du retour.",
 "W8-5": "La lampe est encore allumée.",
 "W8-6": "Indiquez le chemin du retour.",
 "W8-7": "Écoutez le bruit de la chaîne de l’ancre.",
 "W8-8": "Rendez-moi mon temps.",
 "B1-9": "Frappez, parez, frappez.",
 "B2-9": "Tirez au changement de marée.",
 "B3-9": "Quel four est le plus chaud ?",
 "B4-9": "Gardez les quatre lampes allumées.",
 "B5-9": "Inversez le sens des pales.",
 "B6-9": "Trois originaux, une seule livraison.",
 "B7-9": "Inversez l’ordre.",
 "B8-9": "Battez le fer pendant qu’il est chaud.",
 "W1-9": "Balayez encore le chemin.",
 "W2-9": "Faut-il soulever le panneau de cale ou sonner la cloche ?",
 "W3-9": "Échangez vos points de chute.",
 "W4-9": "Comptez les déclics.",
 "W5-9": "Ajoutez la moitié manquante.",
 "W6-9": "Laissez une lumière sur l’autre rive.",
 "W7-9": "Le prochain coup de cloche sera en retard.",
 "W8-9": "Qu’avez-vous rapporté ?",
 "X1-1": "La grille se referme brusquement.",
 "X1-2": "Coupez la chaîne et libérez le navire.",
 "X1-3": "Gardez la vieille carapace une nuit de plus.",
 "X2-1": "Deux ailes projettent une seule ombre.",
 "X2-2": "Repliez les ailes avant de plonger.",
 "X2-3": "Le long cri apaise le vent.",
 "X3-1": "Fermez le four pour garder la chaleur.",
 "X3-2": "Chaque étincelle alourdit le marteau.",
 "X3-3": "Le feu brûle toute la nuit.",
 "X4-1": "Frappez avant que la cloche ne sonne.",
 "X4-2": "Reculez l’horloge de quinze minutes.",
 "X4-3": "Les deux aiguilles se sont arrêtées.",
 "X5-1": "Le troisième appel réveille le port.",
 "X5-2": "L’île monte à chaque respiration.",
 "X5-3": "Ramez pendant que la baleine dort."
});
// 署名：Codex（OpenAI）｜2026-12-26｜整合地方招式、首领秘技与十系法术，按单招领悟，支持跨栏装配和三招试炼。
// 署名：Codex（OpenAI）｜2026-12-26｜图鉴仅列现役招式，调整十六地推荐，兼容无档案试炼并标注远海卷来源。
const folioArts=[...Arts.list,...Arts.bossList],folioBosses=[...new Set(Arts.bossList.map(a=>a.boss))];
const artPlaces=[
 ['林心共鸣树','荆棘护甲召来帮手。用毒藤缠绕拖住敌人，留出空隙发射穿林箭。'],
 ['双闸晒盐场','寒冰箭拖住出手最快的敌人，潮汐护盾挡住下一击，攒够充能再下暴风雪。'],
 ['东西两窑','碎甲锤敲开硬壳，陶俑卫士替你挡住回击。群敌挤在一起时再用陨石术。'],
 ['四盏联动灯','毒雾术笼住全场，圣光弹补上最后一击。受伤时留两点充能施放治疗术。'],
 ['双塔磨坊','龙卷风让整群敌人慢下来。风墙术挡住漏网的一击，连锁闪电扫过风口。'],
 ['三号装船区','重锚投掷拖住最危险的敌人。先用海员急救止血，再靠鱼叉突刺破甲。'],
 ['折光密室','寒冰屏障扛住重击，冰霜新星拖慢全场。剩下一点充能也够施放魔法飞弹。'],
 ['三阀泵房','先用火球术点燃目标。敌人多就铺开烈焰风暴，来不及躲就披上熔岩护甲。'],
 ['海灯小径','照明弹拖住敌人，破雾箭直穿铁甲。守夜祝福既能疗伤也能减轻下次攻击。'],
 ['退潮绞盘','沉钟震荡让敌群晚两秒出手。列好蟹壳阵，等幽灵船沿着旧航线开炮。'],
 ['红旗试风台','雷云术推迟群敌出招，让雷鹰召唤争取追击机会。用天雷枪对付厚甲。'],
 ['铸房道岔','蒸汽爆破拖慢全场。用瓷兽送汤回复生命，再等流星雨落下。'],
 ['镜后室','结晶术先削甲、拖延出手，再让镜像分身接连追击。水晶甲留给近身的敌人。'],
 ['浮灯渡口','墨雨术拖住领头的敌人，鬼灯游行扫过两侧。圣光术能同时疗伤和加盾。'],
 ['快慢双表','时停术借来五秒。用时光回溯补回生命，或让时轮飞刃连切四次。'],
 ['归航钟','深渊漩涡拖住最凶的敌人。归航颂歌抵御重击，海啸术留给成群的追兵。']
];
// 默认栏用于推荐。只要已领悟，三栏任意选一。
function folioCombo(group){
 const local=folioArts.filter(a=>a.spell&&a.index===group);
 return [3,4,5].map(slot=>local.find(a=>a.slot===slot)).filter(Boolean)
}
const folioSlots=a=>a.spell?[3,4,5]:[a.slot];
const folioCost=a=>a.spell?a.mana:Arts.price[a.slot-1];
const folioGlyph=a=>a.spell?window.FogSpellFX.icon(a):icon(artIcons[a.slot-1]);
const folioElement=a=>window.FogSpells.schools[a.element];
const picks=where=>where==='new'?startArts:['home','trial','kit'].includes(where)?trialArts:r.arts;
function artName(where,k){
 const ids=picks(where),art=Arts.byId[ids?.[k]];
 if(art)return art.name;
 if(ids===startArts)return k>=2?'未领悟':Arts.base[k];
 if(ids===trialArts)return k===1?G.shields[training.shield].name:k===2?G.attacks[training.attack].name:Arts.base[k];
 return G.loadout(r).names[k]
}
let initialSchool=0,folio=null;
function artButton(where){
 if(where==='home')return btn(icon('book')+'<span>招式录</span>','arts:home','mBtn artHome','title="十系法术、地方招式与首领秘技 · 自由试炼"');
 const start=where==='new',trial=picks(where)===trialArts;
 const label=start?'招式图鉴':'招式录';
 const hint=start?'轻击与防御起步 · 查看学法':trial?'试炼全开放':r.learning?
   '已领悟 '+r.learning.known.length+' · 待学 '+r.learning.books.length:Arts.available(r).size+' 地已习得';
 return btn(icon('book')+'<b>'+label+'</b><span>'+hint+'</span>'+icon('arrow'),'arts:'+where,'action artEntry')
}
function showArts(where,focusId){
 const trial=['home','trial','kit'].includes(where),start=where==='new';
 if(!trial&&!start){
   if(!r||r.training||r.battle||r.done||r.mechanism)return;
   r.arts=Arts.selected(r)
 }
 const ids=picks(where),learning=trial||start?null:r.learning;
 const pending=learning?window.FogLearn.pending(r):[];
 const first=Arts.byId[focusId]||Arts.byId[learning?.books[0]]||ids.map(id=>Arts.byId[id]).find(Boolean)||
   Arts.byId[learning?.known[0]]||Arts.byId[pending[0]?.ids[0]]||Arts.byId[window.FogLearn.firstBook];
 const back=where==='home'||where==='field'?close:where==='pause'?pause:where==='kit'?trainingPanel:
   where==='encounter'?()=>encounter(partyIds[0],r.ambushed,encMode):()=>setup(trial);
 const open=trial||start?null:Arts.available(r);
 const zone=learning?.known.includes(first?.id)?-2:learning?.books.includes(first?.id)?-3:-1;
 folio={where,trial,start,learning,pending,ids,zone,open,slot:0,q:'',type:'',element:'',cost:'',focus:first?.id,
   boss:first?.boss||folioBosses[0]};
 const subtitle=trial?'TRIAL   /   '+folioArts.length+' 招自由搭配':start?'DEPARTURE   /   出发前预览':
   learning?'FIELD NOTES   /   已领悟 '+learning.known.length+' 招':'FIELD NOTES   /   本局已习得 '+open.size+' 地';
 dialog('artbook',subtitle,'招式录','<div id="folio"></div>',back,true);
 renderArts()
}
function artSummary(){
 const b=r.battle,a=b?.arts;if(!a)return '';
 const kit=G.loadout(r),p=G.skillPreview(r);
 const lines=a.ids.map((id,k)=>{
   const s=Arts.byId[id],n=a.bank?.[Arts.bankKeys[k]],plan=p.artPlans?.[k];
   if(!s&&!n)return '';
   if(s?.spell){
     const left=window.FogSpells.remaining(b,s),cast=p.spellPlans?.[k];
     const label=cast?.counterType==='light'?'轻型':cast?.counterType==='heavy'?'重型':'不取样';
     return `<p class="abSpellLine"><b>${folioGlyph(s)} F${k+1}　${s.name} · ${folioElement(s)}　◆ ${kit.costs[k]}${left==null?'':' · 剩余 '+left+' 次'}</b><br>${kit.blocked[k]||label+' · '+(cast?.brief||s.brief)}${cast?.duration?' · '+cast.duration+' 秒':''}<br>基础效果　${s.outcome}。</p>`
   }
   return `<p><b class="${plan?.active?'accent':'gold'}">F${k+1}　${kit.names[k]}</b>${n?'　已蓄 +'+n:''}<br>${s?.desc||''}${plan?.hint?'　'+plan.hint:''}</p>`
 }).join('');
 return '<div class="note"><b>本战招式 · 已锁定</b>'+lines+
   (b.magic?.layers?.length?'法盾分层　'+b.magic.layers.map(l=>l.hp+' 点 / '+l.left.toFixed(1)+' 秒').join('，')+'　':'')+
   (a.ward?'下次穿盾减伤 '+a.ward+'　':'')+(a.regen?.length?'待回复 '+a.regen.reduce((x,y)=>x+y,0)+'　':'')+
   (a.future?'迟针待响　':'')+(a.ripple!=null?'潮绳已系　':'')+'</div>'
}
function artMeter(b,i,p,kit){
 const a=b.arts,card=$('s'+i),s=Arts.byId[a?.ids[i]],plan=p.artPlans?.[i];
 card.classList.toggle('artOn',!!plan?.active);
 card.classList.toggle('artBank',!!plan?.banked);
 if(!s&&!plan?.banked)return;
 const tag=card.querySelector('.sigil');
 if(s&&tag.dataset.art!==s.id){
   tag.dataset.art=s.id;tag.style.color=inkColors[s.index];
   tag.innerHTML=artSeal(s.zone)+'<span class="abType">'+icon(artIcons[i])+'</span>'
 }
 const title=s?['F'+(i+1),s.zone,s.name,s.desc,plan?.hint]:[kit.names[i]];
 if(plan?.banked)title.push('已蓄 +'+plan.banked);
 card.title=title.filter(Boolean).join(' · ');
 if(plan?.banked)$('skillName'+i).textContent='✦ '+kit.names[i]
}
function folioReady(f,a){
 return !!a&&!f.start&&(f.trial||Arts.learned(r,a,f.open))
}
function folioSource(f,a){
 if(a.boss){
   if(!f.learning&&!f.start)return '旧旅程可在自由试炼体验首领秘技。';
   return '击败'+G.enemies[a.boss]+'，从三本秘技中选一本'+(a.boss==='whale'?'，下次出发继承。':'。')
 }
 if(!f.learning&&!f.start)return a.index>=8?'选定航向并开出该分区第一格后，可装备当地招式。':
   a.special?'驱散此地的迷雾后学会秘传。':'驱散此地的迷雾，或在商店提前购买本招。';
 if(a.id===window.FogLearn.firstBook&&(f.start||!r.tiles[0].chest))return '打开起始营地宝箱，必得《火球术》。';
 // 署名：Codex（OpenAI）｜2026-12-26｜标明远海法术的首次供给幕，邻屋也遵循同一进度。
 if(a.spell&&a.index>=8){
   const act=a.index<13?'第三幕':a.index<15?'第四幕':'第五幕';
   return act+'起，可在'+a.zone+'邻屋寻找卷轴，或从该阶段的宝箱、精英奖励和商人的异乡书位获取。'
 }
 return a.index>=8?'在'+a.zone+'的邻屋找到证物后打开卷轴。':'在'+a.zone+'请教主楼导师、击败怪物或开启宝箱。'
}
function folioStudy(f){
 const s=f.learning;
 if(!s&&!f.start)return '';
 const rates=window.FogLearn.ratesFor(f.start?(typeof profile!=='undefined'?profile:null):r);
 const hint=f.start?'轻击、防御起步，首箱赠《火球术》。':!r.tiles[0].chest?'起始营地首箱赠《火球术》。':
   f.pending.length?'有 '+f.pending.length+' 份奖励待选。':'招式可独立研习。';
 return `<div class="abStudy">${icon('book')}<span><b>${hint}每本累计答对 3 词即可领悟。</b>
   灯树传承提高掉书率 · 普通怪 ${Math.round(rates.monster*100)}% / 后续宝箱 ${Math.round(rates.chest*100)}%</span>${f.start?'':
   btn('学习中心 · L '+icon('arrow'),'learnHub','action'+(s.books.length||f.pending.length?' primary':''))}</div>`
}
// -1 全录，-2 已领悟，-3 待学和待选；0–15 当地，16 首领。
const folioTypes={'':'所有招式',spell:'自由法术',fixed:'固定招式',worn:'已装配',area:'群攻法术',aid:'回复法术',guard:'防护法术',slow:'延迟法术',summon:'召唤法术',armor:'破甲 / 穿甲'};
function folioMatch(f,a){
 if(f.slot&&!folioSlots(a).includes(f.slot))return false;
 if(f.element&&a.element!==f.element)return false;
 if(f.cost&&parseInt(folioCost(a),10)!==+f.cost)return false;
 if(!f.type)return true;
 if(f.type==='worn')return f.ids.includes(a.id);
 if(f.type==='fixed')return !a.spell;
 if(!a.spell)return false;
 const fx=a.fx;
 return {spell:true,area:fx.all||fx.splash,aid:fx.heal||fx.regen,guard:fx.shield||fx.ward,
   slow:fx.delay||fx.slow,summon:fx.summon,armor:fx.strip||fx.pierce}[f.type]
}
function folioFilter(key,options){
 const keys=['',...Object.keys(options).filter(k=>k&&!(folio.start&&k==='worn'))];
 return `<select data-filter="${key}" aria-label="${options['']}">${keys.map(k=>
   `<option value="${k}"${k===folio[key]?' selected':''}>${options[k]}</option>`).join('')}</select>`
}
function renderArts(scrollList,searchCursor=null){
 const f=folio,{where,trial,start,learning,zone,slot,ids}=f;
 const fr=(where==='trial'||where==='kit'?(typeof trialBand!=='undefined'?trialBand:1):trial||start?(typeof profile!=='undefined'?profile?.expeditionBand:1):r.band)>=5; // 署名：Codex（OpenAI）｜2026-12-26｜无档案或试炼词书时图鉴回退英语。
 const phrase=a=>fr&&(a.fr||delfArtLines[a.id])||a.en;
 const normalize=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/’/g,"'");
 const query=normalize(f.q.trim()),boss=zone===16,world=zone>=8&&!boss,begin=world?8:0;
 const ready=a=>folioReady(f,a);
 const waiting=a=>learning?.books.includes(a.id);
 const reserved=a=>f.pending.some(o=>o.ids.includes(a.id));
 const results=folioArts.filter(a=>{
   if(zone===-2&&!ready(a)||zone===-3&&!waiting(a)&&!reserved(a))return false;
   if(zone>=0&&(boss?a.boss!==f.boss:a.index!==zone))return false;
   if(!folioMatch(f,a))return false;
   return !query||normalize([a.zone,G.enemies[a.boss],a.name,a.story,a.fr||delfArtLines[a.id],a.en,a.zh,a.desc,a.id,
     a.spell?folioElement(a)+'系 法术':'F'+a.slot+' '+Arts.base[a.slot-1]].join(' ')).includes(query)
 });
 results.sort((a,b)=>Number(!!b.spell)-Number(!!a.spell)||a.index-b.index||a.slot-b.slot);
 const s=results.find(a=>a.id===f.focus)||results[0];f.focus=s?.id;
 const chosen=s?ids.indexOf(s.id):-1,ok=ready(s);
 const group=s?.index??(zone>=0?zone:7),leader=s?.boss||f.boss,secret=group===16;
 const place=secret?'首领秘技':Arts.zones[group],tone=inkColors[group];
 const [location,tip]=secret?[G.enemies[leader],leader==='whale'?'通关后选一本秘技，留给下一次旅程。':'战胜这位首领后，可从三本秘技中挑选一本。']:artPlaces[group];
 const combo=secret?Arts.bossList.filter(a=>a.boss===leader):folioCombo(group);
 const tab=(label,act,on,cls='')=>btn(label,act,'abTab '+cls,'aria-pressed="'+!!on+'"');
 const segments=tab('全录','artGroup:-1',zone===-1)+(learning?
   tab('已领悟 '+learning.known.length,'artGroup:-2',zone===-2)+tab('待学 / 待选','artGroup:-3',zone===-3):'')+
   tab('沿岸八地','artGroup:0',zone>=0&&zone<8)+tab('远方世界','artGroup:1',world)+tab('首领秘技','artGroup:2',boss);
 const badge=items=>{
   if(trial||start)return '';
   if(items.some(waiting))return ' · 待学';
   const n=items.filter(ready).length;
   return n?' · '+n:''
 };
 const zones=zone<0?'':boss?folioBosses.map(id=>tab(artSeal('首领秘技')+G.enemies[id]+badge(Arts.bossList.filter(a=>a.boss===id)),
   'artBoss:'+id,f.boss===id,'abZone')).join(''):
   Arts.zones.slice(begin,begin+8).map((name,j)=>tab(artSeal(name)+name+badge(folioArts.filter(a=>a.zone===name)),
   'artZone:'+(begin+j),zone===begin+j,'abZone')).join('');
 const status=a=>waiting(a)?'待学':reserved(a)?'待选':!ready(a)?'':a.boss?'秘技':
   a.special?'秘传':learning&&zone!==-2?'已学':!trial&&!learning&&!f.open.has(a.zone)?'已购':'';
 const row=results.map(a=>{
   const pos=ids.indexOf(a.id),mark=pos>=0?'已装 F'+(pos+1):status(a);
   return btn(`${folioGlyph(a)}<b>${a.name}${mark?'<em>'+mark+'</em>':''}</b><small>${a.spell?folioElement(a):'F'+a.slot} · ◆${folioCost(a)}</small>`,
     'artPick:'+a.id,'abRow','aria-pressed="'+(a===s)+'"')
 }).join('');
 const names=Arts.base.map((_,k)=>artName(where,k));
 const manual=k=>!start&&!trial&&r.station?.kit?.[['light','shield','attack','heal','jam'][k]];
 function manage(a){
   if(ok){
     const preferred=slot||a.slot;
     return '<div class="abDest">'+folioSlots(a).map(n=>{
       const k=n-1,off=k===chosen,replace=ids[k]||manual(k);
       const label=off?'卸下':chosen>=0?'移至':replace?'替换':'装入';
       const detail=off?'已装配':(manual(k)?'手册 · ':'')+names[k];
       return btn(`<b>${label} F${n}</b><small>${detail}</small>`,'artEquip:'+a.id+':'+k,
         'abTo'+(off?' equipped':n===preferred?' preferred':''))
     }).join('')+'</div>'
   }
   if(waiting(a)){
     const rec=learning.records?.[a.id],n=rec?.done?.length||0;
     return main((n||rec?.miss?'继续领悟':'开始领悟')+' · '+n+'/3','learnRead:'+a.id)
   }
   if(reserved(a))return main('前往选择奖励','learnHub');
   return '<span>'+folioSource(f,a)+'</span>'
 }
 const type=s?.spell?folioElement(s)+'系 · 自由栏':secret?'秘技':s?.special?'秘传':'固定栏';
 const rule=s?`<article class="abDetail">
   <div class="abSeal">${s.spell?folioGlyph(s):artSeal(place)}<div><small>${place}　/　${location}</small><h3>${s.name}<em>${type}</em></h3></div></div>
   <div class="abKind">${s.spell?`<strong>◆ ${s.cost}</strong>　F3 / F4 / F5 任选一栏`:
     `<strong>F${s.slot} · ${Arts.base[s.slot-1]}　◆ ${folioCost(s)} 充能</strong>${s.boss?s.cost:'施放即生效'}`}</div>
   <p class="abRule">${s.boss?'<b>'+s.trigger+'</b>，':''}${s.outcome}。</p>
   <p class="abLore">${s.story}</p>
   <div class="abEn"><strong lang="${fr?'fr':'en'}">${phrase(s)}</strong><span>${s.zh}</span></div>
   <div class="abEquip">${manage(s)}</div>
  </article>`:`<article class="abDetail abEmpty"><p>${zone===-2&&!learning.known.length?'还未领悟招式。进入学习中心，选一本书开始。':
   zone===-3&&!learning.books.length&&!f.pending.length?'没有待学书卷或待选奖励。':'没有匹配的招式。试试其他词或放宽筛选。'}</p>${btn('查看全录','artClear','abSet')}</article>`;
 const slots=names.map((name,k)=>btn(`<span>F${k+1}</span><b>${name}</b>`,'artSlot:'+(k+1),'abEquipped',
   'aria-pressed="'+(slot===k+1)+'" title="筛选可装入 F'+(k+1)+' 的招式"')).join('');
 const filter=tab('全部栏位','artSlot:0',!slot)+(start?'':tab('重置招式','artReset',false));
 const warn=start?'宝箱、怪物、建筑、导师和商人都可能带来技能书。':trial?'试炼里每招都能直接试用，搭配只在试炼生效。':
   s&&ok&&folioSlots(s).some(n=>manual(n-1))?'装入时会卸下对应手册，可在随行中换回。':
   learning?'同一招只能装一栏，换栏会腾出原位。F3 至 F5 空栏时无法施放。':'驱雾可习得当地招式，购书可提前学一招。';
 const label=zone===-1?'全录':zone===-2?'已领悟':zone===-3?'待学 / 待选':boss?G.enemies[f.boss]:Arts.zones[zone];
 const setReady=s&&!secret&&combo.length===3&&combo.every(ready);
 const filters=folioFilter('type',folioTypes)+folioFilter('element',{'':'全部元素',...window.FogSpells.schools})+
   folioFilter('cost',{'':'基础充能',1:'◆ 1',2:'◆ 2',3:'◆ 3 / 3+',4:'◆ 4',5:'◆ 5'});
 $('folio').innerHTML=`${folioStudy(f)}<div class="abBar"><div>${segments}</div><label>${icon('search')}<input id="artSearch" type="search" maxlength="32" placeholder="搜名称、效果、英法短句" aria-label="搜索名称、效果、英法短句"></label></div>
 ${zones?'<div class="abZones'+(boss?' abBosses':'')+'">'+zones+'</div>':''}
 <div class="abFacets">${filters}${btn('清除筛选','artClear','abTab')}</div>
 <div class="abPage" style="--tone:${tone}"><div class="abLeft"><small aria-live="polite">${label}　·　${results.length} 招${slot?'　/　F'+slot:''}</small><div id="abRows">${row||'<small>没有符合条件的招式</small>'}</div></div>${rule}
 <aside class="abRoute">${s?`<small>${secret?'首领秘技　/　'+location:'推荐搭配　/　'+place}</small>
 <div>${combo.map(a=>btn(folioGlyph(a)+' F'+a.slot+'　'+a.name+'<small>◆'+folioCost(a)+'</small>','artJump:'+a.id,'abLink')).join('')}</div>
 <p>${tip}</p>
 ${setReady?btn('整组装入 F3–F5','artSet:'+group,'abSet','title="替换后三栏，保留 F1 和 F2"'):''}`:
 '<small>查找招式</small><p>元素只适用于法术。试试选择 F3、F4 或 F5，或切换到全录查找其他地区的招式。</p>'}
 <small class="abWarn">${warn}</small></aside></div>
 <div class="abFeet"><div class="abSlots">${slots}</div><div class="abFilter">${filter}</div></div>
 <div class="abEnd"><small>点栏位筛选 · ◆ 为基础充能，实战以技能栏为准</small>${where==='home'?main('前往试炼 '+icon('arrow'),'artTrial'):main(start?'返回出发准备':'完成搭配','close')}</div>`;
 const rows=$('abRows'),mark=rows.querySelector('[aria-pressed=true]');
 rows.scrollTop=scrollList??0;
 if(mark){
   const box=rows.getBoundingClientRect(),current=mark.getBoundingClientRect();
   if(current.top<box.top||current.bottom>box.bottom)rows.scrollTop+=current.top-box.top-(box.height-current.height)/2
 }
 const input=$('artSearch');input.value=f.q;
 if(searchCursor!==null){input.focus({preventScroll:true});input.setSelectionRange(searchCursor,searchCursor)}
 const search=()=>{if(input.isConnected){f.q=input.value;renderArts(0,input.selectionStart??f.q.length)}};
 input.oninput=e=>{if(!e.isComposing)search()};
 input.oncompositionend=search;
 $('folio').querySelectorAll('[data-filter]').forEach(node=>node.onchange=()=>{
   f[node.dataset.filter]=node.value;renderArts();
   $('folio').querySelector('[data-filter="'+node.dataset.filter+'"]').focus({preventScroll:true})
 })
}
function artAction(action,v,z){
 if(action==='arts'){showArts(v);return true}
 if(modalKey!=='artbook'||!action.startsWith('art'))return false;
 const f=folio,{ids,trial,start}=f,scroll=$('abRows').scrollTop;
 const put=(a,k=a.slot-1)=>{
   if(!folioReady(f,a)||!folioSlots(a).includes(k+1))return;
   if(!trial){Arts.equip(r,a.id,k);f.ids=r.arts;return}
   const old=ids.indexOf(a.id);
   if(old>=0)ids[old]=null;
   ids[k]=a.id;
   if(k===1)training.shield='basic';
   if(k===2)training.attack='overload'
 };
 const clear=()=>Object.assign(f,{zone:-1,slot:0,q:'',type:'',element:'',cost:'',focus:null});
 switch(action){
  case 'artClear':clear();break;
  case 'artGroup':
    if([-1,0,1,2].includes(+v)||f.learning&&[-2,-3].includes(+v)){
      f.zone=+v<0?+v:+v*8;f.focus=null
    }
    break;
  case 'artZone':if(Arts.zones[+v]){f.zone=+v;f.focus=null}break;
  case 'artBoss':if(folioBosses.includes(v)){f.zone=16;f.boss=v;f.focus=null}break;
  case 'artSlot':if(+v>=0&&+v<=5)f.slot=f.slot===+v?0:+v;break;
  case 'artJump':{
    const a=Arts.byId[v];if(!a)return true;
    clear();f.zone=a.index;if(a.boss)f.boss=a.boss;f.focus=v;break
  }
  case 'artPick':f.focus=v;break;
  case 'artReset':
    if(start)return true;
    if(trial){ids.fill(null);training.shield='basic';training.attack='overload'}
    else Arts.clearSlot(r,null);
    clear();break;
  case 'artEquip':{
    const a=Arts.byId[v],k=z==null?(ids.includes(v)?ids.indexOf(v):a?.slot-1):+z;
    if(!folioReady(f,a)||!folioSlots(a).includes(k+1))return true;
    if(ids[k]===v){if(trial)ids[k]=null;else Arts.clearSlot(r,k)}
    else put(a,k);
    break
  }
  case 'artSet':{
    const combo=folioCombo(+v);
    if(combo.length!==3||!combo.every(a=>folioReady(f,a)))return true;
    combo.forEach(a=>put(a));break
  }
  case 'artTrial':if(f.where==='home'){trialSeed=seed();setup(true)}return true;
  default:return false
 }
 if(!start&&!trial&&['artReset','artEquip','artSet'].includes(action))save();
 const stay=['artPick','artSet','artEquip'].includes(action);
 const focus=document.activeElement?.dataset.act;
 renderArts(stay?scroll:0);
 if(focus)$('folio').querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
 return true
}


function trainingPanel(){
 const shieldText={basic:'可以提前举盾',echo:'完整挡住一次攻击，返 1 点充能，每次开盾限一次',thin:'临近命中再开盾'};
 const option=(slot,id,o,desc,symbol)=>btn(icon(symbol)+'<b>'+o.name+' ◆'+o.cost+(id==='overload'?'+':'')+'</b><small>'+desc+'</small>',
   'equip:'+slot+':'+id,'loot'+(!trialArts[slot==='shield'?1:2]&&training[slot]===id?' sel':''),'aria-pressed="'+(!trialArts[slot==='shield'?1:2]&&training[slot]===id)+'"');
 dialog('trainingKit','TRAINING GROUNDS','搭配技能',`
   <p>在招式录里直接装配法术。下方的防御和攻击选项会替换对应栏位。仅在试炼场生效。</p>
   ${artButton('kit')}
   <p class="accent">${trialArts.map((id,i)=>'F'+(i+1)+' '+artName('kit',i)).join('　')}</p>
   <h3>F2　防御</h3><div class="shelf">${Object.entries(G.shields).map(([id,o])=>
     option('shield',id,o,o.power+' 盾 · '+o.seconds+' 秒<br>'+shieldText[id],id==='echo'?'retry':id==='thin'?'diamond':'shield')).join('')}</div>
   <h3>F3　攻击</h3><div class="shelf attackPair">${Object.entries(G.attacks).map(([id,o])=>
     option('attack',id,o,id==='tide'?'每个敌人受 '+o.multi+' 伤害，只剩一只时打 '+o.single:'用尽所有充能，每点对目标造成 '+o.perCharge+' 伤害',id==='tide'?'tide':'bolt')).join('')}</div>
   <p>充能足够就能连续释放。过载至少需要 3 点，默认一次消耗全部充能。法术只消耗标出的点数。</p>
   <div class="actions">${btn('恢复默认','resetKit')+main('完成搭配','close')}</div>`,()=>setup(true),true);
}
// 署名：Codex（OpenAI）｜2026-12-25｜八地怪物图鉴、独立动作预览、支路观察与正式冒险记录。由 build.py 嵌入 app.js。
const wildBook=window.FogFauna;
let wildZone=0,wildId='M09',fromTrials=false,studio;
function zoneIds(i){
 const ids=wildBook.zones[i].ids;
 return [...ids.M,...ids.R,...ids.X,...ids.E,...ids.L]
}
function chip(label,spec,on){
 return btn(label,spec,'indexChip','aria-pressed="'+on+'"')
}
function zoneBar(current,action){
 return '<div class="wildTabs">'+wildBook.zones.map((z,i)=>chip(z.zone,action+':'+i,current===i)).join('')+'</div>'
}
function recordWild(id){
 if(G.beasts[id]&&!practice)(profile.wildLog??={})[id]=true
}
function openWild(){
 fromTrials=modalKey==='trial';
 showWild(fromTrials&&G.beasts[trialEnemy]?trialEnemy:wildId)
}
function showWild(id){
 const row=wildBook.byId[id],seen=profile.wildLog||{};
 if(!row||!G.beasts[id])return;
 wildId=id;wildZone=wildBook.zones.findIndex(z=>z.zone===row.zone);
 const z=wildBook.zones[wildZone],ids=zoneIds(wildZone);
 const cards=ids.map(k=>btn(portrait(k)+'<b>'+G.enemies[k]+'</b><small>'+wildBook.byId[k].type+'</small>'+
  (seen[k]?'<i title="已观察">◆</i>':''),'species:'+k,'specimen','aria-pressed="'+(id===k)+'"')).join('');
 const back=fromTrials?()=>setup(true):collection.settings;
 const total=Object.keys(seen).length;
 dialog('bestiary','FIELD NOTES　 /　'+z.site+'　 /　已观察 '+total+' / 72','怪物图鉴',zoneBar(wildZone,'wildZone')+`
  <div class="wildSpread">
   <section><div class="wildList">${cards}</div>
    <div class="wildCaption"><b>${z.title}</b><p>${z.ecology}</p></div>
   </section>
   <section class="speciesPage">
    <div class="wildStage"><div class="wildScene">${portrait(id)}</div>
     <div class="speciesTag"><small>${id}　·　${row.type}</small><b>${row.name}</b></div>
     <span class="sighting">${seen[id]?'◆ 已观察':'未观察'}</span>
     <div class="motions" hidden>${['待机','巡逻','招式'].map((n,i)=>'<button type="button" aria-pressed="'+(!i)+'">'+n+'</button>').join('')}</div>
    </div>
    <div class="wildText"><h3>${row.role}　<small>基础生命 ${row.hp}</small></h3>
    <p>${row.a}</p><p>${row.b}</p><p class="wildCounter">${G.beasts[id].tip}</p>
    <p class="wildAside">${row.tip}</p></div>
   </section>
  </div>
  <div class="wildFoot"><small>冒险中观察或迎战即可收录。试炼不计入记录。</small>${btn('返回','close')}${screen==='home'?main(icon('sword')+' 试炼 · '+row.name,'wildTrial'):''}</div>`,back,true);
 exhibit(id)
}
// 署名：Codex（OpenAI）｜2026-12-26｜复用哨站画布，关闭、切种或观察时撤下旧角色并取消异步挂载。
function exhibit(id,initialMotion=0){
 studio?.stop();
 const panel=$('panel'),box=panel.querySelector('.wildScene'),controls=panel.querySelector('.motions');
 const T=window.THREE;
 if(!box||!T||!window.DecompressionStream||!hub?.borrow)return;
 const still=box.firstElementChild;
 let live,lease,raf=0,observer;
 const view=studio={stop(){
   if(studio!==view)return;
   studio=null;observer?.disconnect();cancelAnimationFrame(raf);
   live?.dispose?.();live?.body.removeFromParent();
   lease?.dispose();
   if(still)still.hidden=false;
   if(controls)controls.hidden=true;
   box.onpointerdown=box.onpointermove=box.onpointercancel=box.onlostpointercapture=box.onpointerup=null
 }};
 if(typeof MutationObserver!=='undefined'){
  observer=new MutationObserver(()=>{if(!box.isConnected)view.stop()});
  observer.observe(panel,{childList:true})
 }
 FogActors.preload(id,true).then(()=>{
  if(studio!==view||!box.isConnected){view.stop();return}
  const slot=document.createElement('canvas');box.append(slot);
  slot.setAttribute('aria-label',G.enemies[id]+'，左右拖动旋转');
  const fallback=lost=>{
   if(still)still.hidden=!lost;
   if(controls)controls.hidden=lost
  };
  lease=hub.borrow(slot,lost=>{
   fallback(lost);
   if(lost||!lease)return;
   // 恢复后立即补一帧。被节流的预览不等待原来的动画回调，也不启动第二条绘制循环。
   cancelAnimationFrame(raf);prev=0;frame(performance.now())
  });
  if(!lease){slot.remove();view.stop();return}
  const {gl,canvas}=lease;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,40);
  FogActors.lights(scene);camera.position.set(0,2.35,10);camera.lookAt(0,1.36,0);
  gl.setClearColor(0,0);gl.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
  live=FogActors.actor(id,true,2.75,3.5);
  scene.add(live.body);live.body.rotation.y=-.38;canvas.title='左右拖动旋转';
  fallback(lease.lost);
  let motion=initialMotion,dragX=null,prev=0,width=0,height=0;
  Array.from(controls?.children||[]).forEach((b,i)=>b.onclick=()=>{
   motion=i;
   Array.from(controls.children).forEach((n,j)=>n.setAttribute('aria-pressed',String(i===j)));
   [live.actions.Idle,live.actions.Patrol,live.actions.Skill][i]?.reset().play()
  });
  box.onpointerdown=e=>{dragX=e.clientX;box.setPointerCapture(e.pointerId)};
  box.onpointermove=e=>{if(dragX!==null){live.body.rotation.y+=(e.clientX-dragX)*.018;dragX=e.clientX}};
  box.onpointercancel=box.onlostpointercapture=box.onpointerup=()=>{dragX=null};
  function frame(t){
   if(!box.isConnected||studio!==view){view.stop();return}
   raf=requestAnimationFrame(frame);
   if(lease.lost||document.hidden||t-prev<1000/32)return;
   const w=box.clientWidth,h=box.clientHeight;
   if(!w||!h)return;
   if(width!==w||height!==h){
    width=w;height=h;gl.setSize(w,h,false);
    camera.right=Math.max(2.05,1.92*w/h);camera.left=-camera.right;
    camera.top=camera.right*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix()
   }
   live.step(Math.min((t-prev)/1000,.075),+(motion===1),+(motion===2));prev=t;
   gl.render(scene,camera)
  }
  frame(performance.now())
 }).catch(err=>{view.stop();console.warn('保留图鉴肖像',id,err)})
}
// 观察动作仅播放目击段落，不触发机关或改动它们的答案。
const wildActs={
 R01:['看货签','它抖开皱巴巴的单据，用喙圈出青色封条。去仓库前先读货运单。'],
 R02:['跟着它','它把炉灰拨到一旁，露出一根指向零的刻针。熔炉稳定后，把压力降到零。'],
 R03:['听尾珠','水珠落在杉果上。读过林间记录，尾珠就能重现那三声回响。'],
 R04:['看两座桥','它在沙上画了两道弧线。西桥靠外绕行，东桥较短，墨点标着巡逻怪。'],
 R05:['试压泥模','它压下左边的泥模，右洞口随即合上。真墙纹丝未动。'],
 R06:['看纸灯','它轻点第二盏灯，水面的第二盏和第三盏同时翻转。最后一盏只影响自己。'],
 R07:['看风向','尾袖指向风车的下风口。两座风车先朝北，开路后再试试朝东。'],
 R08:['看折光','背鳍映出三柱的轮廓。主路开启后，倒过来调一次光序。'],
 X01:['留个空白','它把叶片塞回树洞，背面正是你的敲击声谱。'],
 X02:['捞月亮','它沿着漏光游上来，叼走月亮底下那枚旧纽扣。'],
 X03:['抹平手印','泥偶很礼貌地伸出手，把你的指纹一个个按回原处。'],
 X04:['站中间','小鱼各游一边，它却从你脚下升起来给你撑灯。'],
 X05:['翻考勤牌','风停了，草球还在认真原地打滚。牌子背面写着「休息中」。'],
 X06:['复磅','它把头缩回箱子，磅单立即多出一条收货人签名。'],
 X07:['闭一只眼','倒影全消失了，只剩六个面的小兽。一睁眼，整座洞窟又闪了起来。'],
 X08:['按第一版烧','它掀开七层炉灰，第一版还热着。'],
 L01:['合奏'],L02:['把壳浇湿'],L03:['扣上裂碗'],L04:['送它走'],
 L05:['放开地锚'],L06:['卸钩'],L07:['转开遮镜板'],L08:['合上风门']
};
function watchMob(id,kind,acted=false){
 const observation=F.observe(r,id,kind);
 if(!observation)return false;
 const item=wildBook.byId[observation.kind],k=item.id;
 recordWild(k);hud();positionMarks();save();
 const action=wildActs[k],zone=wildBook.zones.find(z=>z.zone===item.zone);
 let text=observation.text;
 if(action){
  const q=r.tiles[r.pos].quest;
  const echo=k==='R03'&&q?.type==='echo'&&q.clue&&q.sequence?.length;
  const result=echo?'尾珠依次发出三个音。'+q.sequence.map(n=>['低','中','高'][n]).join('　·　'):action[1]||zone.returnScene;
  const intro=k[0]==='L'?zone.ecology:k[0]==='R'?zone.sign:item.look;
  text=(acted?result:intro)+(observation.hint?' '+observation.hint:'')
 }
 const choices=observation.options.map(o=>btn(portrait(o.kind)+'<span>'+o.text+'<small>'+wildBook.byId[o.kind].type+(o.guaranteed?' · 携装':'')+'</small></span>','watch:'+id+':'+o.kind,'action')).join('');
 dialog('watch','FIELD NOTES　 /　'+item.zone+'　 /　'+item.type,item.name,`
   <div class="watchHeader"><div class="wildScene">${portrait(k)}</div><div><b class="accent">◆ 已记入怪物图鉴</b><p>${text}</p>
   ${action?btn(icon('play')+(acted?'再看一次':action[0]),'wildAct:'+id+':'+k,'indexChip watchAct'):''}</div></div>
   ${choices?'<div class="watchChoices">'+choices+'</div>':''}
   <div class="note"><p>${item.counter}</p>
   ${observation.reason?'<p class="gold">'+observation.reason+'</p>':''}
   <small>清理后回访补给小径可调查异闻。每个位置只结算一次，精英和领主每局共用一次挑战机会。</small></div>
   <div class="actions">${btn('离开','close')+(observation.canFight?main('查看对战','challenge:'+id+':'+k):'')}</div>`);
 exhibit(k,acted?2:0);
 return true
}

let trialGroup='all',trialZone=0;
function trialList(){
 const groups={all:'常规与首领',local:'八地怪物',party:'组合战'};
 const local=trialGroup==='local',party={trio:'三怪合战',web:'缝灯蛛与苔团'};
 const ids=local?zoneIds(trialZone):trialGroup==='party'?Object.keys(party):Object.keys(G.enemies).filter(id=>!G.beasts[id]);
 if(!ids.includes(trialEnemy))trialEnemy=ids[0];
 const tabs=Object.entries(groups).map(([id,n])=>chip(n,'trialGroup:'+id,id===trialGroup)).join('');
 const cards=ids.map(id=>btn(portrait(id)+(FogPortraits[id]?'':icon(id==='boss'||id==='hawks'||window.FogDeep?.is(id)?'boss':'sword'))+
   (G.enemies[id]||party[id]),'test:'+id,'action'+(id===trialEnemy?' primary':''))).join('');
 const tip=window.FogDeep?.roster?.[trialEnemy]?.tip||G.beasts[trialEnemy]?.tip||(trialEnemy==='web'?'先打断牵丝，再切换目标。':'点血条或按 Tab 切换目标。');
 return '<div class="indexFilters trialGroups">'+tabs+btn(icon('book')+' 怪物图鉴','wildGuide','indexChip openWild')+'</div>'+
   (local?zoneBar(trialZone,'trialZone'):'')+'<div class="opponents'+(local?' nativeList':'')+'">'+cards+'</div><p class="trialTip">'+
   (local?wildBook.byId[trialEnemy].type+'　·　':'')+tip+'</p>'
}
function setup(trial){
 const max=FogAscent.max(profile);level=Math.min(level,max);
 const d=levels[level-1],l=levels.map(e=>btn(e.level+(e.level>max?'<i aria-hidden="true"></i>':''),'level:'+e.level,'level'+(level===e.level?' sel':''),e.level>max?'disabled aria-label="需通关难度 '+(e.level-1)+' 后解锁"':'')).join('');
 dialog(trial?'trial':'new',trial?'TRAINING GROUNDS':'EXPEDITION  /  01',trial?'选择试炼对手':'出发准备',`
 ${trial?trialList():tutorial.link()+seaArchive()}
 ${trial?trialBooks():''}
 <div class="gradeTitle"><b>冒险难度</b><span>第 ${level} 档 / 10</span></div>
 <div class="levels">${l}</div>
 ${ascentInfo(trial)}
 <div class="departureChoices">${artButton(trial?'trial':'new')}${!trial?btn(icon('diamond')+'<span>出发服务　'+station.summary()+'</span>'+icon('arrow'),'stationTree','action contract'):''}</div>
 <div class="note"><div class="statrow"><div><small>战斗答错扣最大生命</small><b>${d.wrongPercent}%</b></div><div><small>拼写题</small><b>${d.ABC[2]}%</b></div><div><small>敌人生命</small><b>×${d.hp.toFixed(2)}</b></div></div>
 <p>${frenchBand(trial?trialBand:profile.expeditionBand)?'法选中':'英选中'} ${d.ABC[0]}%　·　${frenchBand(trial?trialBand:profile.expeditionBand)?'中选法':'中选英'} ${d.ABC[1]}%　·　敌人伤害 ×${d.damage.toFixed(2)}</p></div>
  ${trial?btn(icon('shield')+'搭配技能 <span>F2　'+artName('trial',1)+'　 /　 F3　'+artName('trial',2)+'</span>'+icon('arrow'),'trainingKit','action kitChoice'):''}
  <p>${trial?jobs[profile.job].name+'参加试炼 · 独立选择词库，试炼不计入招募。':'初始仅有轻击和防御。开营地宝箱得《火球术》，按 L 答对 3 个词领悟，按 K 换招。五幕共 30 格，第 12 格可回营。'+(profile.nextLesson?' 本局可在研习页领取吞雾鲸传承。':'')}</p>
 ${!trial?btn(portrait(profile.job)+'<span><b>'+jobs[profile.job].title+' · '+jobs[profile.job].name+'</b><small>'+jobs[profile.job].desc+'</small></span><strong>换人 '+icon('arrow')+'</strong>','roster','action selectedMember'):''}
 ${!trial&&profile.run&&!profile.run.done?'<p><b class="red">确认出发将替换未完成的冒险。</b></p>':''}
 <div class="actions">${btn('返回','close')+main(icon('sword')+(trial?'进入试炼':'确认出发'),trial?'startTrial':'start')}</div>`)
}
function start(trial){
  if(level>FogAscent.max(profile)||!levels[level-1])return;
  practice=trial;
  r=G.start(trial?trialSeed:seed(),level,trial?trialBand:gradeOf(profile.expeditionBand));
  r.school=initialSchool;r.arts=(trial?trialArts:startArts).slice();
  if(trial){
    profile.trialBand=trialBand;save();
    r.training={...training};FogAscent.start(profile,r);r.job=profile.job;r.hp=r.maxHp=100-(r.job==='mechanic'?6:r.job==='watcher'?5:0);
   // 署名：Codex（OpenAI）｜2026-12-24｜试炼场可独立验证三种怪物同场作战。
   const t=r.tiles[0];t.cleared=false;
   const zone=wildBook.zones.findIndex(z=>z.zone===wildBook.byId[trialEnemy]?.zone);if(zone>=0)t.biome=zone;
   if(crewTrial){const record=crewTrial;crewTrial=null;replay(record);return}
   if(trialEnemy==='trio'){
     t.field={mobs:['moss','crab','moth'].map((kind,i)=>({kind,id:'trial-'+i,main:i===0,dead:false}))};
     startBattle(t.field.mobs.map(m=>m.id))
   }else{if(trialEnemy==='web')r.training.pair=true;t.enemy=trialEnemy==='web'?'M03':trialEnemy;startBattle()}
 }else{
   r.job=profile.job;r.atk+=profile.upgrades.blade;
   r.maxHp+=profile.upgrades.infirmary*5-(r.job==='mechanic'?6:r.job==='watcher'?5:0);r.hp=r.maxHp;
   Sea.init(r);FogAscent.start(profile,r);FogStation.start(profile,r);FogServices.init(r,profile);Crew.pool(r,G);FogLearn.init(profile,r);
   r.gold+=profile.upgrades.supply*6-(r.job==='collector'?6:0);
   r.rerolls+=profile.upgrades.workshop+Number(r.job==='scout');
   save();explore();toast('开营地宝箱，领取首本技能书。L 研习，K 换招，J 查建筑。')
 }
}
function resume(){
 practice=false;r=profile.run;Sea.init(r);seaSync(r);level=r.level;r.band??=1;
 if(r.battle){r.battle.gearFx??={};r.battle.relicFx??={};r.battle.strongSeal??=!!r.lit?.strong;A.ensure(r);combat();if(r.battle.over)result();else pause();return}
 explore();
 if(!modalKey&&r.mechanism){
   const pending=r.mechanism;
   if(pending.pos===r.pos&&G.work(r,pending.id)?.question)mechanismPrompt(pending);
   else{delete r.mechanism;save()}
 }
}
// 署名：Codex（OpenAI）｜2026-12-25｜暂停时检查本场装入的效果和待用进度，保持战前快照只读。
function battleRelics(){
 const b=r.battle;
 if(!b||practice)return '';
 const ids=Object.keys(r.pack?.items||{}).filter(id=>window.RELICS[id]);
 if(!ids.length)return '';
 const s=b.stats,a=b.attackFx||{},f=b.tactics||{},j=b.journeyFx||{},kit=G.loadout(r);
 const notes={
  r048:a.press===2?'下一击耗 2 点':(a.r048||0)>=2?'本战已用完':'已连对 '+(a.press||0)+' / 2',
  r054:(a.bursts||0)<2?'下一发耗 '+kit.costs[2]+' 点':'已恢复普通过载',
  r060:(a.lights||0)<4?kit.costs[0]===0?'下一击已预付':'下一击预付 2 点':'已恢复普通轻击',
  r066:b.guard>0&&f.single?'仅挡一响':'已举盾 '+(f.shields||0)+' 次',
  r071:f.offensive?'余 '+f.offensive+' 次主攻加成':f.defensive?'余 '+f.defensive+' 次减伤':'',
  r072:f.drops?'还可滴注 '+f.drops+' 次':'',
  r078:j.sealed?'胜利后可拆封':'',
  r082:f.echo?'已答对 '+Math.min(2,f.echo.answers)+' / 2':'',
  r083:kit.jamCap?'本次最多清 '+kit.jamCap+' 甲':'已恢复普通截频',
  r084:'重锤已用 '+Math.min(f.jams||0,2)+' / 2',
  r095:'已补刀 '+(a.r095||0)+' / 2',
  r096:'已补刀 '+(a.r096||0)+' / 2',
  r101:f.chant==='shield'?'下一盾强化':f.chant==='overload'?'下一发过载强化':'',
  r102:f.printed?[f.letterLight?'轻击待用':'',f.letterShield?'盾待用':''].filter(Boolean).join('、')||'本战已用完':'字模 '+(f.letters||0)/2+' / 3',
  r114:s.sameImprint?'同向，轻击与盾各一次':j.first===0?'锁定轻击':j.first===1?'锁定护盾':'先用轻击或盾决定方向',
  r119:f.watch==='shield'?'下一盾强化':f.watch==='attack'?'下一次主攻强化':'',
  r120:b.guard>0&&f.layer?'第二层待用':'已举盾 '+(f.shields||0)+' 次'
 };
 const cards=ids.map(id=>{
  const o=window.RELICS[id];
  const tier=id===r.lit?.item?(r.lit.strong?2:1):r.job==='mechanic'&&r.lit?.strong&&r.lit.parallel===id?1:0;
  const muted=['corner','bridge','spring','r109','r110','r111','r112','r113','r114'].includes(id)&&!s[id];
  const info=muted?'摆放或印记条件未满足':kit.blocked[3]&&b.gear?.armor==='DX10'&&['medkit','r072','r078','r074'].includes(id)?'油衣禁用急救':notes[id];
  return '<li><b>'+o.name+'</b>　'+o.values[tier]+(info?'　<em>'+info+'</em>':'')+'<small>'+o.desc+'</small></li>'
 }).join('');
 return '<details class="battleRelics"><summary>本场遗物　'+ids.length+' 件 · 查看效果与进度</summary><ul>'+cards+'</ul></details>'
}
function pause(){
 if(!r||r.battle?.over)return;
 if(tutorial.active){tutorial.pause();return}
 save();
 dialog('pause','PAUSED','冒险暂停',`<p>${practice?'试炼场':deckName()+'　·　第 '+r.pos+' / '+G.limit(r)+' 格'}　·　难度 ${r.level}　·　${gradeName(r.band??1)}</p>
 <div class="note"><p>生命 ${fmt(r.hp)} / ${r.maxHp}　·　答对 ${r.stats.ok} 题　·　答错 ${r.stats.bad} 题</p><p>${practice?'退出本次试炼会返回哨站画面。':storageOK?'当前进度已保存在本机。':'浏览器未允许写入存档。'}</p></div>
 ${r.battle?artSummary():artButton('pause')}${battleRelics()}
 <div class="actions">${main('继续','close')+btn(icon('settings')+'设置','settings')+btn('玩法','help')}</div>
 <div class="actions">${!practice&&!r.battle?btn('结束冒险并结算','retire'):''}${btn(practice?'退出试炼':'保存回哨站','home')}</div>`);
}
function settle(){
 recruit();
 if(!practice){
   if(!Object.hasOwn(profile.ledger,r.seed)){FogAscent.settle(profile,r);profile.ledger[r.seed]=G.crystals(r)}
   else if(r.sea?.credited)profile.ledger[r.seed]=Math.max(profile.ledger[r.seed],G.crystals(r));
   if(r.sea&&r.done&&r.battle?.over==='win'&&r.pos===30&&r.battle.enemy==='whale'){
     profile.seaRoutes??={};profile.seaRoutes[r.sea.route.join('')]=r.sea.route.slice()
   }
 }
 save()
}
function retire(){
 dialog('retire','CAMP','现在回营？',`<p>本局将结束，按进度获得 ${seaReward(r)} 晶砂。已记录的错词会留在图鉴中。</p>${joinNote()}<div class="actions">${btn('继续冒险','close')+main('确认回营','quit')}</div>`,pause)
}
// 署名：Codex（OpenAI）｜2026-12-24｜接通 54×54 连续区块、地图记忆、视野上限与群体遭遇。
const F=createField(),atlas=createAtlas($('veil'),$('mini'));
const MIN_VIEW=85,MAX_VIEW=120;
let partyIds=[],markers=[],alertCount=-1,goalKind='',mission;
const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function lens(step,write=true){
 if(!r?.hero)return;
 const n=step===0?100:Math.max(MIN_VIEW,Math.min(MAX_VIEW,Math.round(((r.hero.view||1)*100+step*5)/5)*5));
 r.hero.view=n/100;
 const buttons=$('lens').querySelectorAll('button');
 buttons[1].textContent=n+'%';buttons[0].disabled=n===MIN_VIEW;buttons[2].disabled=n===MAX_VIEW;
 if(write)save()
}
function scroll(e){
 if(scenePlay)return;
 if(screen!=='explore'||modalKey||e.ctrlKey||e.metaKey||!e.deltaY)return;
 e.preventDefault();lens(Math.sign(e.deltaY))
}
function fieldClick(e){
 if(scenePlay)return;
 if(e.button!==0||!e.isPrimary||screen!=='explore'||modalKey)return;
 const bounds=e.currentTarget.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
 const obj=markers.filter(o=>!o.el.hidden).map(o=>({o,p:world.project(o.pos.x,o.pos.z,.88)}))
   .sort((a,b)=>Math.hypot(x-a.p.x,y-a.p.y)-Math.hypot(x-b.p.x,y-b.p.y))[0];
 const reach=Math.max(17,Math.min(60,bounds.height/13));
 if(obj&&Math.hypot(x-obj.p.x,y-obj.p.y)<reach){go(obj.o.id);return}
 const to=world.unproject(x,y);
 if(!F.move(r,to.x,to.z))toast('前方道路未开启，试试地图上的相邻区域。')
}
for(const id of ['world','flatWorld'])$(id).addEventListener('pointerdown',fieldClick);
$('explore').addEventListener('wheel',scroll,{passive:false});
function explore(){
 seaSync(r);P.ensure(r);F.ensure(r);A.ensure(r);atlas.ensure(r);market.init(r);
 show('explore');partyIds=[];
 if(!world){
   try{
     const support=document.createElement('canvas');
     if(!support.getContext('webgl2')&&!support.getContext('webgl'))throw Error('当前设备未提供 WebGL');
     world=createWorld($('world'))
   }
   catch(e){
     // Codex（OpenAI）｜2026-12-24｜静态场景用光标或键盘焦点选中交互点，默认指向闸门。
     // Codex（OpenAI）｜2026-12-24｜静态探索提示只在场景内显示，不覆盖已打开的地图。
     // Codex（OpenAI）｜2026-12-24｜无 3D 支持时保留地图、鼠标移动、E 交互和追击。
     console.warn('改用俯视导航图',e);$('world').hidden=true;$('flatWorld').hidden=false;
     world=flatExpedition($('flatWorld'))
   }
 }
 lens(null,false);hud();drawField(0);save();last=performance.now();
 if(r.pack?.adjust?.length){
   const names=r.pack.adjust.map(id=>relicNames[id]).filter(Boolean);
   const confirm=()=>{delete r.pack.adjust;save();close()};
   dialog('migration','EXPEDITION','背包已升级',`<p>上次的遗物都已保留。部分物品的轮廓变大，原摆放或点亮位置需要调整。</p><div class="note">${names.join('、')}</div><p>放不下的物品保留在备用栏，装入后生效。</p><div class="actions">${btn('稍后调整','close')+main('查看背包','checkMigration')}</div>`,confirm)
 }
}
// 署名：Codex（OpenAI）｜2026-12-25｜保留群系任务和污染引导，抵达交界后由玩家决定何时进入。
// 署名：Codex（OpenAI）｜2026-12-25｜由所在区块的四条边触发驱雾。地图只导航，尚未前往的方向不消耗核心。
const atBorder=()=>!r.waypoint&&F.crossing(r);
const compassSides=[{dx:0,dz:-1,name:'北'},{dx:1,dz:0,name:'东'},{dx:0,dz:1,name:'南'},{dx:-1,dz:0,name:'西'}];
const hasCore=()=>!r.done&&!r.battle&&!seaWaiting()&&r.tiles.length<=G.limit(r)&&r.tiles.at(-1).cleared;
function fogEdges(){
 if(!hasCore())return [];
 const t=r.tiles[r.pos],cells=G.frontier(r);
 return compassSides.flatMap(({dx,dz,name},i)=>{
   const c=cells.find(a=>a.x===t.x+dx&&a.y===t.y+dz);
   return c?[{...c,dx,dz,name,i}]:[]
 })
}
function fogPosition(p,e,h){
 const size=window.FOG_SIDE;
 p.x=e.dx?(e.x-e.dx*.5)*size:h.x;
 p.z=e.dz?(e.y-e.dz*.5)*size:h.z;
 return p
}
function nearFog(){
 if(!hasCore())return '';
 let best=Infinity,key='';
 for(const {edge,pos,id} of markers){
   if(!edge||!G.atEdge(r,edge.x,edge.y))continue;
   const dist=d2(fogPosition(pos,edge,r.hero),r.hero);
   if(dist<best){best=dist;key=id}
 }
 return key
}
const interaction=()=>atBorder()?'cross':nearFog()||F.nearby(r);
function hud(){
 seaSync(r);A.reveal(r);
 const t=r.tiles[r.pos],front=r.tiles.at(-1),ready=front.cleared,q=!t.cleared&&t.quest,remaining=t.field.mobs.filter(m=>!m.dead).length,purifying=t.polluted&&remaining>0;
 const exit=atBorder(),area=G.cfg.biomes[front.biome];
 goalKind=exit?'cross':purifying?'purify':q?'quest':!t.cleared?'guard':ready?'expand':'travel';
 const msg=seaWaiting()?'选择下一幕航向':exit?area+' · '+assignment(front):purifying?G.mutations[t.polluted.kind].name+' · 剩余 '+remaining+' 只':q?questText(q):goalKind==='guard'?assignment(t):ready?'走到雾墙边驱散':'前往'+area+'边缘';
 const hint=seaWaiting()?'点这里打开分区图 · J 航海手记':exit?'向'+(exit.dx>0?'东':exit.dx<0?'西':exit.dz>0?'南':'北')+'走或按 E 进入新区':goalKind==='travel'?'到交界处停下 · 方向键可接管':purifying?'点此寻敌 · 全区净化后解锁任务':q?'点此寻路 · '+tasks[q.type].hint:r.pending!==null?'下战 '+names[r.pending]+' · '+G.giftDesc[r.pending]:!r.pos&&!t.chest?'靠近宝箱按 E　·　滚轮调视野':ready?'M 地图寻路　·　到边按 E':'点此寻路　·　方向键中止';
  const reserved=Math.min(r.stored||0,G.buffs(r).tube||0)+(r.towerCharge||0);
  $('hud').innerHTML=`<div class="hudBox place"><span class="pin">${portrait(r.job||'scout')}</span><div>${deckName()}<span id="weatherNow"></span><small>${r.sea?Sea.zone(r).name:'前哨'}　·　${r.tiles.length-1} / ${G.limit(r)}</small></div></div>
  <div class="hudBox wallet"><span class="row accent">${icon('heart')}${fmt(r.hp)}/${r.maxHp}</span><span class="row gold">${icon('coin')}${r.gold}</span>${reserved?'<span class="row accent" title="储备充能">'+icon('bolt')+reserved+'</span>':''}<button class="mtLink" data-act="tradeGuide" title="商路、技能书架与账本 · T" aria-keyshortcuts="T">商路${r.trade?.parcel?' ◆':''}</button></div>
  <button class="hudBox mission${q?' quest':''}" data-act="guide">${icon(purifying?'bolt':q?eventIcons[q.type]||q.type:ready?'diamond':goalKind==='guard'?'boss':'compass')}<span><strong>${msg}</strong><small>${hint}</small></span>${icon('arrow')}</button>
 <div class="dock">${tiny('book','book','错词图鉴')+btn(icon('bolt')+'<span>招式</span>'+lessonBadge(),'arts:field','mBtn artField','title="招式 · K　研习 · L" aria-label="地方招式" aria-keyshortcuts="K"')+btn(icon('sword')+'<span>装备</span>','gear','mBtn','title="装备 · I" aria-keyshortcuts="I" aria-label="装备"')+btn(icon('bag')+'背包','bag','mBtn','title="背包 · B" aria-keyshortcuts="B"')+btn(icon('map')+'地图','map','mBtn','title="地图 · M"')}</div>`;
 // 署名：Codex（OpenAI）｜2026-12-24｜在可互动的目标浮标中显示 E 键，保留整块浮标的触屏操作。
 markers=[];alertCount=-1;
 const taskBar=$('hud').querySelector('.mission');
 mission={active:'',title:taskBar.querySelector('strong'),detail:taskBar.querySelector('small'),msg,hint};
 function mark(id,symbol,name,style,pos,high,edge=null){
   const kind=pos.main?'enemy':id;
   markers.push({id,pos,high,kind,edge});
   return btn('<kbd class="nearby-key" aria-hidden="true">E</kbd>'+icon(symbol)+name,'go:'+kind,'mark'+style,'hidden id="tag-'+kind+'"')
 }
 const f=t.field;
 $('marks').innerHTML=(exit?mark('cross','arrow','进入'+area,' good',{x:exit.x+exit.dx*3.4,z:exit.z+exit.dz*3.4},.65):'')+
    (f.door?mark('door','gate',seaDoorText(r.pos),' seaMark',f.door,3.7):'')+
    (f.merchant&&!f.merchant.away?mark('merchant','coin',Traders.profile(f.merchant).shop,' vendor '+f.merchant.type,f.merchant,2.86):'')+
    (t.chest?'':mark('chest','chest','宝箱','',f.chest,1.4))+
    (f.site&&!f.site.used?mark('site',siteInfo[f.site.kind][0],siteInfo[f.site.kind][1],' good',f.site,f.site.beacon?4.32:siteInfo[f.site.kind][2]):'')+
   mark('gate','gate','返回哨站','',f.gate,2.95)+
    fogEdges().map(e=>mark('fog'+e.i,'diamond','前往'+e.name+'侧雾墙',' fog',fogPosition({},e,r.hero),.9,e)).join('')+
   F.objectives(t).map(p=>{
     const label=t.quest.type==='tide'?tideLabel(p):p.label||tasks[t.quest.type].label+(t.quest.type==='signal'?' · '+bearings[p.rot]+' → '+bearings[p.goal]:'');
     const symbol=t.quest.type==='tide'?(p.kind==='wreck'?'chest':p.kind==='beacon'?'gate':'tide'):eventIcons[t.quest.type]||t.quest.type;
     return mark(p.id,symbol,label+(G.needsAnswer(t.quest,p)?'<span class="mechTag" title="操作前答题">'+icon('book')+'</span>':''),' quest',p,t.quest.type==='search'?2.35:p.kind==='wreck'?1.3:1.94)
   }).join('')+
   f.mobs.filter(m=>!m.dead).map(m=>m.passive&&m.wild?mark(m.id,'book','观察 · '+G.enemies[m.kind],' good',m,2.55):mark(m.id,m.main?'boss':'sword',G.enemies[m.kind]+(m.carry?'<span class="carried" title="携带装备">'+icon('bag')+'</span>':''),' danger'+(m.main?' principal':''),m,m.kind==='boss'?3.3:2.55)).join('');
 for(const o of markers)o.el=$('tag-'+o.kind);
 if(tutorial.active)tutorial.hud();
 if(exit)$('tag-cross').querySelector('svg').style.transform='rotate('+Math.atan2(exit.dz,exit.dx)+'rad)'
}
function positionMarks(){
 const active=interaction(),h=r.hero,W=innerWidth,H=innerHeight,used=[];
 // 署名：Codex（OpenAI）｜2026-12-25｜按镜头投影避开角色和任务栏，镜台转向时也能看清人物。
  const head=world.project(h.x,h.z,2.5),feet=world.project(h.x,h.z,0);
 const space=Math.max(18,(feet.y-head.y)*.46);
 const lower=$('hud').querySelector('.mission').offsetTop;
 // 署名：Codex（OpenAI）｜2026-12-25｜三项入口合并后，按实际布局避让钱袋、地区名和窄屏菜单。
 const bars=[$('hud').querySelector('.place'),$('hud').querySelector('.wallet'),$('tools')]
  .filter(e=>e?.getBoundingClientRect).map(e=>e.getBoundingClientRect());
 const chase=r.tiles[r.pos].field.mobs.filter(m=>!m.dead&&m.state==='chase').length;
 if(chase!==alertCount){
   alertCount=chase;$('warning').hidden=chase===0;
   $('warning').textContent=chase+' 只怪物正在追击　·　拉开距离可脱身'
 }
 const focus=!tutorial.active&&active?.startsWith('fog')?active:'';
 if(tutorial.active)tutorial.paint(active);
 if(mission.active!==focus){
   mission.active=focus;
   mission.title.textContent=focus?compassSides[+focus.slice(3)].name+'侧雾墙 · 核心 × 1':mission.msg;
   mission.detail.textContent=focus?'按 E 选择群系　·　取消保留核心':mission.hint
 }
 for(const o of markers)if(o.edge){
   fogPosition(o.pos,o.edge,h);
   const inRange=G.atEdge(r,o.edge.x,o.edge.y);
   if(inRange!==o.inRange){
     o.inRange=inRange;
     o.el.lastChild.textContent=inRange?o.edge.name+'侧 · 驱散迷雾':'前往'+o.edge.name+'侧雾墙'
   }
 }
 for(const o of markers.sort((a,b)=>Number(b.id===active)-Number(a.id===active)||d2(a.pos,h)-d2(b.pos,h))){
   const {id,pos,el}=o,near=id===active,p=world.project(pos.x,pos.z,o.high);
   if(tutorial.active&&!tutorial.mark(o)){el.hidden=true;continue}
   const outside=p.x<0||p.x>W||p.y>H*.96||p.y<-.09*H;
   el.hidden=!near&&(outside||d2(pos,h)>10&&!(pos.carry&&A.reveal?.(r)));
   if(near){if(!el.hasAttribute('aria-keyshortcuts'))el.setAttribute('aria-keyshortcuts','E')}
   else el.removeAttribute('aria-keyshortcuts');
   if(el.hidden)continue;
   el.classList.toggle('hunting',pos.state==='chase');
   const w=el.offsetWidth,ht=el.offsetHeight;
   let x=Math.min(W-w*.54,Math.max(w*.54,p.x)),y=Math.max(ht+8,Math.min(H-12,p.y));
   // 避让罗盘、左上角区域名和其他浮标。
   if(x+w*.5>W-radarSize-24&&y<radarSize+60)x=W-radarSize-w*.53-24;
   const edge=bars.reduce((base,b)=>x+w/2>b.left-5&&x-w/2<b.right+5?Math.max(base,b.bottom):base,0);
   const bottom=lower-10,top=Math.min(bottom,edge+ht+8);
   y=Math.max(top,Math.min(y,bottom));
   const overlaps=v=>Math.abs(x-feet.x)<w*.5+space&&v>head.y-6&&v-ht<feet.y+space*.6;
   if(overlaps(y))y=head.y-7>=top?head.y-7:Math.min(bottom,feet.y+space*.6+ht+4);
   const busy=v=>used.some(a=>Math.abs(a.x-x)<(a.w+w)/2+5&&Math.abs(a.y-v)<Math.max(a.ht,ht)+6);
   if(busy(y)){
     const slots=[1,-1,2,-2,3,-3,4,-4].map(n=>y+n*(ht+10));
     y=slots.find(v=>v>=top&&v<=bottom&&!overlaps(v)&&!busy(v))??y
   }
   used.push({x,y,w,ht});el.style.left=x+'px';el.style.top=y+'px'
 }
}
let radarSize=0;
function drawField(dt){
 fieldTime(dt);world.draw(r,dt);
 if(atlas.draw(r,world,performance.now())){sound('open');hud();save();toast('发现遗落的钱袋　·　金币 +8')}
 radarSize=$('radar').offsetWidth;positionMarks()
}
function advance(t){
 const dt=Math.min(.1,Math.max(0,(t-last)/1000));last=t;
 const old=r.pos,following=r.hero.follow,hit=F.step(r,dt,keys);
 if(r.pos!==old){hud();save();toast('进入'+deckName()+'　·　第 '+r.pos+' 格')}
 else if(!!atBorder()!==(goalKind==='cross')){hud();save()}
 drawField(dt);
 if(hit)arrive(hit,following!==hit&&r.tiles[r.pos].field.mobs.some(m=>m.id===hit&&!m.main&&m.state==='chase'));
 if(t-savedAt>1150)save()
}
function go(v){
 if(tutorial.active&&!tutorial.allowed(v)){tutorial.guide();return}
 if(v==='cross'){crossBorder();return}
 if(v.startsWith('fog')){openFog(+v.slice(3),true);return}
 const id=v==='enemy'?r.tiles[r.pos].field.mobs.find(m=>m.main&&!m.dead)?.id:v;
 if(!id)return;
 if(F.nearby(r)===id){arrive(id);return}
 if(!F.go(r,id))toast('暂时无法抵达，请换个位置再试。')
}
function guide(){
 if(tutorial.active){tutorial.guide();return}
 if(seaWaiting()){seaChart();return}
 if(goalKind==='expand'){const id=nearFog();if(id)arrive(id);else map();return}
 if(goalKind==='cross'){crossBorder();return}
 if(goalKind==='purify'){
   const next=r.tiles[r.pos].field.mobs.filter(m=>!m.dead).sort((a,b)=>d2(a,r.hero)-d2(b,r.hero))[0];
   if(next)go(next.id);return
 }
 if(goalKind==='guard'){go('enemy');return}
 if(goalKind==='quest'){
   const tile=r.tiles[r.pos],q=tile.quest;
   if(q.type==='tide'){
     const gauge=q.points.find(p=>p.kind==='gauge'),beacon=q.points.find(p=>p.kind==='beacon');
     const target=!q.gaugeRead?gauge:(q.gates?.west||q.gates?.east)&&!beacon.done?beacon:null;
     if(target){go(target.id);return}
   }
    // 自动寻路到岔口时先让玩家选路，避免距离近的东壁被自动击破。
    const tide=q.type==='tide';
    if(tide||q.type==='fracture'&&q.clue&&!q.route){
      const path=side=>q.points.find(p=>tide?p.kind===side:p.kind==='wall'&&p.side===side);
      dialog('fork','EXPEDITION',tide?'选择一道潮闸':'选择破壁路线',`
        <p>${tide?'西闸能绕开巡逻怪。东闸有守卫，开启两闸可以搜查沉船。':'西壁通往安全路线，东壁藏有额外补给。只能击破一面墙，另一侧会坍塌。'}</p>
        <div class="actions">${['west','east'].map(side=>btn(side==='west'?'向西 · 安全路':tide?'向东 · 巡逻捷径':'向东 · 宝藏与巡逻','fork:'+path(side).id)).join('')}</div>
        <div class="actions">${btn('自己探路','close')}</div>`);return
    }
    const active=F.objectives(tile).sort((a,b)=>d2(a,r.hero)-d2(b,r.hero));
    const next=active.find(p=>p.kind==='main')||active.find(p=>p.kind==='clue')||
      active.find(p=>p.kind==='mill'&&q.dirs[p.index]!==0)||active[0];
   if(next)go(next.id);
   return
 }
 walkToEdge()
}
function crossBorder(){
 const p=atBorder();
 if(p&&F.move(r,p.x,p.z))save()
}
function walkToEdge(){
 if(!F.toEdge(r))toast('暂时无法抵达，可在地图上选择快行。');
 save()
}
function openFog(i,along=false){
 if(seaWaiting()){seaChart();return}
 const c=fogEdges().find(e=>e.i===i);
 if(!c)return;
 if(!G.atEdge(r,c.x,c.y)){
   if(F.approach(r,c.dx,c.dz,along)){save();toast('前往'+c.name+'侧雾墙　·　抵达后按 E 驱散')}
   else toast('此处没有通路，请沿边寻找其他位置。');
   return
 }
 F.stop(r);chosen=c;save();
 const kind=c.kind;
 if(tutorial.active){tutorial.routes(c);return}
 dialog('fog','FRONTIER  /  '+pad(r.tiles.length)+' OF '+G.limit(r),c.name+'侧雾墙 · '+(r.tiles.length%6?'选择群系':'首领战'),`
  <div class="line"><b class="gold">驱雾核心 × 1</b><small>选定后消耗 · 取消保留</small></div>
  ${growthLine(true)}${r.sea?'<p class="seaWhere">'+Sea.zone(r,r.tiles.length).name+'　·　第 '+r.tiles.length+' 格'+(Sea.gate(r)>0?btn('更换航向','seaChart','indexChip'):'')+'</p>':''}
  <div class="note">${kind!==null?`<b class="gold">${icon(symbols[kind])} ${names[kind]}</b>　点亮后${G.sealDesc[kind]}<p>下一战 · ${G.giftDesc[kind]}${r.pending!=null?'（替换未使用奖励）':''}${r.stamps.includes(kind)?' · 重复印记换 1 张换货券':''}</p>`:`再驱雾 ${3-((r.tiles.length-1)%3)} 次形成路线印`}</div>
  ${fogTools()}<div class="routeList">${G.choices(r).map(routeCard).join('')}</div>
  ${Crew.canDivert(r)?'<div class="detour"><small>改道 · 每幕一次，保留任务类型</small>'+G.choices(r).map((t,i)=>btn('换掉'+G.cfg.biomes[t.biome],'divert:'+i,'indexChip')).join('')+'</div>':''}`,()=>{chosen=null;close()})
}
function expandArea(biome){
 if(modalKey!=='fog'||!chosen)return;
 const shown=G.choices(r);if(!G.expand(r,chosen.x,chosen.y,biome))return;
 if(tutorial.active){chosen=null;F.stop(r);explore();sound('open');return}
 V.expanded(r,shown);seaSync(r);
 if(r.station?.probeN===r.tiles.length-1){r.station.probed=true;used('E09')}
 const t=r.tiles.at(-1),title=G.cfg.biomes[t.biome];
 chosen=null;F.stop(r);
 explore();sound('open');
 toast(title+'　·　'+(!r.learning&&!r.tiles.slice(1,-1).some(o=>o.biome===t.biome)&&t.biome!==(r.school??0)?'已掌握当地招式，按 K 查看　·　':'')+assignment(t)+'　·　'+perks[t.perk]+(t.kind!=null?'　·　'+names[t.kind]:'')+(t.polluted?'　·　污染：'+G.mutations[t.polluted.kind].name+'，清场后解锁':''))
}
function arrive(id,ambushed=false,rest=false){
 if(modalKey||screen!=='explore')return;
 if(tutorial.active&&tutorial.arrived(id))return;
 if(!id)return;
 if(id==='cross'){crossBorder();return}
 F.stop(r);save();
 if(id.startsWith('fog')){openFog(+id.slice(3),true);return}
 if(id==='gate')dialog('returnGate','OUTPOST','返回零号哨站？',`<p>保留本次探索进度。再次走进雾境之门，可以从这里继续冒险。</p><div class="actions">${btn('留在这里','close')+main('保存并返回','home')}</div>`);
  else if(id==='door')seaDoor();
  else if(id==='merchant')counter.enter(true);
  else if(id==='chest'){
    const t=r.tiles[r.pos];if(t.chest)return;
    sound('chest');
    if(!present('chest',world.openChest?.(t))){if(tutorial.active)tutorial.chest();else collection.treasure()}
  }
  else if(id==='site'){
    if(!rest&&has('B05')&&!r.station.used.B05&&r.tiles[r.pos].field?.site?.kind==='camp'){
      dialog('firePack','FIELD SUPPLY','营火休息','<p>可以当场休息，也可以把这次补给做成绷带，在「随行」中使用。</p><div class="actions">'+btn('打包 · 回复 9','carryFire')+main('原地休息','restNow')+'</div>');return
    }
    const result=G.supply(r);
    if(!result)return;
    if(result.locked){toast(result.locked);return}
    sound('open');hud();positionMarks();save();
    toast({camp:'营火休息　·　生命 +'+fmt(result.gain),cart:'补给车　·　换货券 +1',tower:'晶塔　·　下战开局充能 +1'}[result.kind])
  }
 else if(id.startsWith('q'))interactQuest(id);
 else if(ambushed||!watchMob(id))encounter(id,ambushed)
}
// 署名：Codex（OpenAI）｜2026-12-25｜键盘、点击和自动寻路共用机关答题。扣血、错词、阵亡和解谜结果一次保存。
function rememberMistake(ans){
 if(tutorial.active)return;
 const record=profile.journal[ans.id]??={count:0,reviewed:false,by:{A:0,B:0,C:0}};
 record.count++;record.by[ans.mode]++;record.reviewed=false
}
function mechanismPrompt(state){
 const {id,token,question:q}=state,task=r.tiles[r.pos].quest;
 const side=state===seaPaper,point=side?null:task.points.find(p=>p.id===id);
 const label=side?'机关操作 · '+Sea.zone(r).name:task.type==='tide'?tideLabel(point):point.label||tasks[task.type].label;
 const w=G.rows.get(q.id),spell=q.mode==='C',cost=G.mechanismLoss(r),fatal=r.hp<=cost;
 const mode={A:'选择中文释义',B:'选择对应的'+languageName(w),C:isFrench(w)?'拼写法语词头':'拼写英文原形'}[q.mode];
 const options=spell?
   `<p>${spellingHint(w)}</p><form class="mechForm" id="mechForm"><input id="mechInput" aria-label="${mode}" lang="${isFrench(w)?'fr':'en'}" placeholder="${spellLengths(w)}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off" maxlength="48" required><button type="submit" class="action primary">提交</button></form>${isFrench(w)?FogFrench.keys():''}`:
   `<div class="mechOpts">${q.options.map((s,i)=>btn('<kbd>'+(i+1)+'</kbd><span>'+s+'</span>','mech:'+token+':'+i,'action','aria-keyshortcuts="'+(i+1)+'"')).join('')}</div>`;
 dialog('mechanism','机关答题　/　'+deckName(),label,`
   <div class="mechBar"><span>${icon('book')} ${mode}</span><span>${icon('heart')} ${fmt(r.hp)} / ${r.maxHp}</span></div>
   <h3 class="mechWord">${q.stem}<small>${showPos(w)}</small>${q.mode==='A'?quickVoice(w):''}</h3>
   ${options}
   <div class="mechCost${fatal?' danger':''}"><span>答错扣最大生命的 4%</span><b>−${fmt(cost)} 生命${fatal?' · 将结束冒险':''}</b></div>
   <div class="mechFoot"><small>答对后执行一次操作。取消不扣血。</small>${btn('取消','close')}</div>`,
   ()=>{if(side){seaPaper=null;save();state.back();return}G.cancelMechanism(r,token);close();save()});
 if(q.mode==='A')speakWord(w);
 if(spell){
   const input=$('mechInput');
   if(isFrench(w))FogFrench.bind(input,$('panel'));
   $('mechForm').onsubmit=e=>{
     e.preventDefault();
     if(input.value.trim())submitMechanism(token,input.value.trim());
     else input.focus()
   };
   input.focus({preventScroll:true})
 }
 save()
}
function mechanismChoice(token,n){
 const state=seaPaper||r?.mechanism;
 if(modalKey!=='mechanism'||state?.token!==token||!state.question.options?.[n])return;
 submitMechanism(token,state.question.options[n])
}
function submitMechanism(token,text){
 if(seaPaper){sideAnswer(token,text);return}
 const state=seaPaper||r?.mechanism;
 if(modalKey!=='mechanism'||state?.token!==token)return;
 const ans=G.answerMechanism(r,state.id,token,text);
 if(!ans){G.cancelMechanism(r,token);close();save();toast('机关状态已变化，请靠近后重试。');return}
 close();
 learnAnswer(ans);if(ans.ok){recruit(G.rows.get(ans.id)?.lemma);finishQuest(state.id,ans.step);return}
 const w=G.rows.get(ans.id);
 rememberMistake(ans);
 sound('bad');hud();positionMarks();
 if(r.done)settle();else save();
 showMechanismError(ans,text,state)
}
function showMechanismError(ans,text,state){
 const w=G.rows.get(ans.id),side=!!state.onSuccess;
 sideRetry=side?()=>sideQuiz(state.id,state.onSuccess,state.back):null;
 const buttons=r.done?main('返回零号哨站','home'):btn('稍后再试','close')+main('再答一题',side?'seaRetry':'retryMechanism:'+state.id);
 dialog(r.done?'fallen':'mistake','机关答题　/　'+deckName(),r.done?'生命耗尽，冒险结束':'答错了，机关保持原状',`
  <div class="mechCost"><span>最大生命的 4%　·　−${fmt(ans.loss)} 生命</span><b>剩余 ${fmt(r.hp)} / ${r.maxHp}</b></div>
  <div class="mechNote"><div class="mechCode"><b>${showTerm(w)} · ${w.zh}</b><small>已记录错词</small></div>
   ${FogVoice.buttons(w)}
   <p class="badInput" id="givenAnswer"></p>${w.example?'<p>'+showExample(w)+'</p>':''}</div>
  ${r.done?'<p>本局结算获得 <b class="gold">'+seaReward(r)+' 晶砂</b>。可在探险书屋复习错词。</p>':''}
  <div class="actions">${buttons}</div>`,r.done?null:side?state.back:close);
 $('givenAnswer').textContent='你的答案　'+text+'　　正确答案　'+ans.correct;
 speakWord(w)
}
function interactQuest(id){
 const step=G.work(r,id);
 if(!step)return;
 if(step.locked){sound('bad');toast(step.locked);return}
 if(step.question){mechanismPrompt(step);return}
 finishQuest(id,step)
}
function finishQuest(id,step){
 const q=r.tiles[r.pos].quest;
 const p=q.points.find(point=>point.id===id);
 if(step.tide||step.refresh)F.refresh(r);
 recruit('',!!step.secret);
 hud();positionMarks();save();
 if(step.log){
   sound('open');
   const log=typeof step.log==='object'?step.log:{title:'潮汐标尺旁的旧记录',text:'“Two sluices, one drowned hull.”',note:'译码器只标出了 sluices = 水闸。西闸安全，东闸更近但有巡逻；双闸同开也许会露出某物。'};
   dialog('tideLog','SALVAGED LOG',log.title,`<p><b class="gold">${log.text}</b></p><div class="note"><p>${log.note}</p></div><div class="actions">${main('记下，继续探索','close')}</div>`);return
 }
 if(step.secret){
   sound('open');
   const tide=q.type==='tide',names={echo:'空心树补给',fracture:'东壁暗格',lantern:'长明灯芯',wind:'东风滑翔囊',cargo:'封条货仓',prism:'折光密室',furnace:'冷却密室'};
   dialog('tideSecret','HIDDEN CACHE',tide?'沉没宝箱':names[q.type]||'隐藏补给',`<p>${tide?'双闸开启后，中央浅滩完全露出。你在沉船舱室找到了勘探队藏下的补给。':'你解开了这片群系的额外环境机关，找到了隐藏补给。'}</p><div class="statrow"><div><small>金币</small><b>+${(tide?20:16)+(step.sealGold||0)}</b></div><div><small>换货券</small><b>+1</b></div></div><div class="actions">${main('收下，继续冒险','close')}</div>`);return
 }
 if(step.trap){
   sound('bad');dialog('tideTrap','WAREHOUSE AMBUSH','空仓埋伏',`<p>这间仓库没有青色封条，只有被惊动的巡逻怪。你没有获得补给，需要重新拉开距离或迎战。</p><div class="actions">${main('立刻撤离','close')}</div>`);return
 }
 if(step.complete){
   sound('win');toast(tasks[q.type].name+'完成　·　驱雾核心 +1　·　金币 +'+(12+FogAscent.gold(r)+(step.badgeGold||0))+(step.badgeGold?'（含工牌）':''));return
 }
 if(step.status){sound(step.aligned?'good':'bad');toast(step.status);return}
 if(step.tide){
   sound('open');
   const text=step.tide==='west'?'西闸开启 · 西侧石桥露出，可绕安全长路前往对岸':'东闸开启 · 东侧航道露出，附近巡逻怪仍可接战';
   toast(text+(step.both?'　·　中央水面退去，沉船舱室已可搜查':''));return
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜反馈放进任务栏，不遮挡下一枚足迹浮标。
 $('toast').className='';
 sound(step.aligned?'good':'tap');
 const hint=$('hud').querySelector('.mission small'),original=hint.textContent;
 const status=step.aligned?({search:'已收下齿轮',signal:'镜台已对准',trace:'发现下一处足迹'})[q.type]
   :'镜台朝'+bearings[p.rot]+'，按 E 继续转向'+bearings[p.goal]+'方';
 hint.textContent=status+(step.aligned?' · 点此前往下一处':'');
 hint.className='updated';
 setTimeout(()=>{if(hint.isConnected){hint.textContent=original;hint.className=''}},1900);
}
function encounter(id,ambushed=false,mode=''){ 
 encMode=mode;
 r.ambushed=ambushed;
 const t=r.tiles[r.pos];V.sync(r);partyIds=V.getParty(r,F.party(r,id),G,mode);
 const info=G.groupPreview(r,partyIds);if(!info)return;
 const mob=info.foes[0].kind,birds=mob==='hawks',polluted=t.polluted,mutation=polluted?G.mutations[polluted.kind]:null;
 const title=birds?G.enemies.hawks:info.foes.length===1?G.enemies[mob]:info.foes.length+' 只怪物迎战';
 const lineup=info.foes.map(({kind,hp},i)=>{
   const entity=t.field.mobs.find(m=>m.id===partyIds[i]),main=entity?.main;
   const label=birds?['风隼 · 岚','风隼 · 羽'][i]:G.enemies[kind];
   return `<div class="opponent"><span>${portrait(kind)||icon(main||birds?'boss':'sword')} ${label}</span><small>${entity?.carry?'携带装备 · '+(A.missing(r,kind)?'还缺 '+A.missing(r,kind)+' 种':'可领本地装备或绷带'):main||birds?'主守卫':'巡逻怪'}</small><b>${hp} HP</b></div>`
 }).join('');
 // 用独立快照推演实际开场。关闭接战页不消耗塔充能、装备效果或出题进度。
 const simulated=structuredClone(r);
 const started=G.begin(simulated,partyIds);
 const preview=G.skillPreview(started?simulated:r),opening=G.loadout(started?simulated:r);
 const peek=Crew.peek(r,G,partyIds,simulated.battle);
 const tip=window.FogDeep?.roster?.[mob]?.tip||(birds?'一只倒下后，另一只从下次出招起强化。':mob==='boss'?'半血后下一招落锚，记得留盾。':polluted?'污染区必须清理全部怪物，才能解除主任务封锁。':info.main?'击败主守卫可获得驱雾核心。':['E','L'].includes(mob[0])?'支路挑战每局一次，确认迎战后消耗机会。':'巡逻怪每只掉落 6 金，不影响驱雾进度。');
 dialog('encounter',polluted?'FOGPOLLUTION':info.main?'GUARDIAN　/　'+pad(r.pos):'PATROL　/　'+pad(r.pos),title,`
 <div class="lineup">${lineup}</div>${growthLine()}${encounterExtras(id,info)}
 <div class="note">${peek.length?'<p class="accent">先读　'+peek.map(w=>showTerm(w)+' · '+w.zh).join('　/　')+'</p>':''}
 ${[...new Set(info.foes.map(f=>G.beasts[f.kind]?.tip).filter(Boolean))].map(h=>'<p class="gold">'+h+'</p>').join('')}<p>${tip}${info.foes.length>1?'点血条或按 Tab 切换目标。':''}</p>
  <p>开局充能 ${simulated.battle?.charge??info.charge}${info.tubeStart?'（管组 1，带入 '+info.carried+'）':''}${info.towerUsed?'（含晶塔 1）':r.towerCharge?'（已满，晶塔充能保留）':''}　·　答错扣最大生命 ${levels[r.level-1].wrongPercent}%</p>
 <p>首击 ${preview.light}　·　首盾 ${preview.shield} 点 / ${fmt(preview.seconds)}s</p>
 <p class="accent">${[2,3,4].filter(k=>!opening.locked[k]).map(k=>'F'+(k+1)+' '+opening.names[k]+' ◆'+opening.costs[k]+(k===2&&!opening.spells?.[k]&&opening.attack===G.attacks.overload?'+':'')).join('　')||'空栏可在探索时按 L 研习、按 K 装配'}</p>
  ${G.buffs(r).rain?'<p>遮雨布 · 前两次答错各少扣 '+G.buffs(r).rain+' 生命</p>':''}
 ${r.lit?.strong?`<p class="accent">${names[r.lit.kind]} · ${G.sealDesc[r.lit.kind]}</p>`:''}
  ${r.pending!==null?`<b class="gold">${names[r.pending]}　·　${G.giftDesc[r.pending]}</b>`:''}</div>
 ${r.sea&&r.pos%6===0&&info.main?'<p class="gold">'+(r.sea.receipts?.[r.pos/6]?'本幕记录 · '+r.sea.receipts[r.pos/6]:'迎战后，该幕尚未使用的世界机关将关闭。')+'</p>':''}${artButton('encounter')}${polluted?`<div class="mutation"><b>${icon('bolt')}${mutation.name}</b><p>${mutation.desc}</p><small>区域污染 · 全区首次净化额外 +20 金、+8 基础晶砂</small></div>`:''}
 <div class="actions">${btn('撤离','close')+main(icon('sword')+'迎战','fight')}</div>`,
 ()=>{delete r.ambushed;F.retreat(r);partyIds=[];close();save();toast('已撤离，趁现在拉开距离。')})
}
function routeCard(t){
 const job=tasks[t.task],symbol=job?eventIcons[t.task]||t.task:t.task==='boss'?'boss':'sword';
 const goal=job?job.brief:assignment(t);
 const type=job?'探索':t.task==='boss'?'首领':'战斗';
 return btn(icon(symbol)+`<span><b>${has('E03')&&t.biome===r.station.target?'◆ ':''}${G.cfg.biomes[t.biome]}</b><em>${type} · ${goal}</em><small>${icon(['leaf','bolt','coin'][t.perk])} ${perks[t.perk]}</small>${Traders.label(r.tiles.length)?'<small class="gold">'+icon('coin')+' '+(Traders.typeAt(r.tiles.length)==='local'?Traders.profile({type:'local',biome:t.biome}).shop:Traders.label(r.tiles.length))+'</small>':''}<small class="favored">宝箱偏好 · ${A.favored[t.biome].map(id=>A.items[id].name).join('、')}</small></span>`+icon('arrow'),'choose:'+t.biome,'action route'+(job?' quest':''),'data-task="'+t.task+'"')
}
function map(){
 const sight=r.tiles[r.pos].field.mobs.find(m=>m.wild&&m.passive&&!m.dead);
 const front=r.tiles.at(-1),allowed=hasCore(),edges=fogEdges(),all=[...r.tiles,...edges];
 const xs=all.map(c=>c.x),ys=all.map(c=>c.y),minX=Math.min(...xs),minY=Math.min(...ys),cols=Math.max(...xs)-minX+1,rows=Math.max(...ys)-minY+1;
 const side=Math.min(48,(innerWidth*(innerWidth>innerHeight?.37:.78)-25)/cols-3,(innerHeight*.53)/rows-3);
 const cell=(c,idx,edge)=>btn(edge?icon(c.kind===null?'plus':symbols[c.kind]):String(idx),edge?'edge:'+c.i:'visit:'+idx,'loc '+(edge?'edge '+(G.atEdge(r,c.x,c.y)?'sel':''):r.pos===idx?'now':''),
   `style="grid-column:${c.x-minX+1};grid-row:${c.y-minY+1}" aria-label="${edge?'前往'+c.name+'侧雾墙':'快行至第 '+idx+' 格'}"`);
 const edgeButton=c=>btn(icon(c.kind===null?'compass':symbols[c.kind])+'<span><b>'+c.name+'侧 · '+(G.atEdge(r,c.x,c.y)?'驱散迷雾':'前往边缘')+'</b>'+
    (c.kind===null?'':'<small>'+names[c.kind]+' · '+G.sealDesc[c.kind]+'</small>')+'</span>'+icon('arrow'),'edge:'+c.i,'action route frontStep');
 dialog('map','MAP  /  '+pad(r.tiles.length-1)+' OF '+G.limit(r),seaWaiting()?'选择下一幕航向':allowed?'前往雾墙':'已探索的区域',`
 <div class="routes"><div><div class="mapgrid" style="--cols:${cols};--side:${Math.max(17,side)}px">${r.tiles.map((t,i)=>cell(t,i,false)).join('')+edges.map((c,i)=>cell(c,i,true)).join('')}</div>
 ${seaLink()}${growthLine(allowed)}${btn(icon('coin')+'商路 · 商人位置与书架','tradeGuide','action mtMap')}${mapNotes()}
 <p style="margin-top:.5em">点数字格快行至已知区域。${allowed?'点虚线格走到该侧边缘，抵达后按 E 驱雾。':'完成最新区块的主任务可获取驱雾核心。'}</p>
 ${sight?btn(icon('book')+'前往观察 · '+G.enemies[sight.kind],'trackWild:'+sight.id,'action trackWild'):r.tiles[r.pos].cleared&&r.tiles[r.pos].field.mobs.some(m=>m.wild)?'<p class="accent">回访本区可在补给小径观察怪物。</p>':''}</div>
 <div class="routeList">${seaWaiting()?main('打开世界分区图','seaChart'):allowed?`<div class="line"><b class="gold">第 ${r.pos} 格 · ${deckName()}</b><small>核心 × 1</small></div>
 ${edges.length?edges.map(edgeButton).join(''):'<div class="note">四周已全部探明。快行到另一个区块，寻找新的雾墙。</div>'}
 <p>可带着核心返回旧区，另开一条路。</p>`:`<b class="gold">第 ${r.tiles.length-1} 格 · ${G.cfg.biomes[front.biome]}</b>
 <div class="note"><b>${front.polluted&&front.field.mobs.some(m=>!m.dead)?G.mutations[front.polluted.kind].name+' · 清理全部怪物':front.quest?questText(front.quest):assignment(front)}</b><p>${front.polluted&&front.field.mobs.some(m=>!m.dead)?'污染区必须全区净化，主任务已封锁。':front.quest?tasks[front.quest.type].hint+'。巡逻怪可以绕开。':'打败守卫，取得驱雾核心。'}</p></div>
 <div class="actions">${r.pos===r.tiles.length-1?main('前往目标','track'):main('快行至第 '+(r.tiles.length-1)+' 格','visit:'+(r.tiles.length-1))}</div>`}</div></div>`,close,true);
}
// Codex（OpenAI）｜2026-12-24｜未结印和散印时也保留各件遗物占格。
function bag(){
 P.ensure(r);
 dialog('pack','','冒险背包','<div id="kit"></div>',close,true);
 $('panel').querySelector('.header').remove();
 editor=packEditor({root:$('kit'),run:r,G,P,icon,sound,save,names,relicNames,fmt,refresh:hud})
}
function startBattle(ids=practice?undefined:partyIds){
 try{
   if(!practice)V.sync(r);
   if(G.begin(r,ids)){
    if(!practice){
     for(const foe of r.battle.foes)recordWild(foe.kind);
     if(r.station){V.begin(r,encMode);ST.begin(profile,r)}
    }
    combat(true);save();
    if(r.battle.oldErrorCount!=null)toast('雾中眼 · 题池含 '+r.battle.oldErrorCount+' 个旧错词')
   }
   else{close();toast('目标已离开，请重新靠近。')}
 }catch(err){close();toast(err.message)}
}
function combat(fresh=false){
 show('combat');arena??=createArena($('arena'));
 if(tutorial.active)drillFight.init();
  const b=r.battle;equipped=G.loadout(r);
  $('controls').innerHTML=`<div class="energy"><span>充能　<b id="energyVal"></b> / 5</span><div class="diamonds" id="pips"></div></div>
  <div class="skills">${equipped.names.map((n,k)=>btn(`<span class="sigil">${equipped.spells?.[k]?FogSpellFX.icon(equipped.spells[k]):icon(['sword','shield',equipped.attack===G.attacks.tide?'tide':'bolt','plus','signal'][k])}</span><span><span id="skillName${k}">${n}</span> <sup>◆${equipped.costs[k]}</sup><small id="sk-${k}"></small></span>`,'skill:'+k,'skill',`id="s${k}" title="F${k+1} · ${n}"`)).join('')}</div>
 <div id="costline">答错扣最大生命 ${levels[r.level-1].wrongPercent}%　·　护盾不抵挡</div>`;
 $('combat').classList.toggle('triple',b.foes.length===3);
 $('foes').innerHTML=b.foes.map((f,i)=>btn('','target:'+i,'meter','id="foe'+i+'"')).join('');
 const intro=arena.begin?.(b,G.enemies[b.enemy],fresh);
 if(fresh&&bossScene(b))sound(b.enemy==='boss'?'gate':'boss');
 meterKey='';renderQuestion(fresh&&!(intro>0));meters();drawArena();
 if(!present('intro',intro))last=performance.now()
}
let meterKey='';
function drawArena(){
 const b=r.battle;arena.draw(performance.now()/1000,{job:r.job||'scout',foes:b.foes,charge:b.charge,enemy:b.enemy,kinds:b.foes.map(f=>f.kind||b.enemy),shield:b.guard>0,live:b.foes.map(e=>e.hp>0),target:b.target,biome:r.tiles[r.pos].biome})
}
function bar(percent,cls=''){return `<div class="bar ${cls}"><span style="width:${Math.min(100,Math.max(0,percent))}%"></span></div>`}
function meters(){
 const b=r.battle;
 const sign=[r.hp,b.n,b.arts?.triggers,FogSpells.status(b),b.charge,b.shield,b.guard.toFixed(1),b.target,...b.foes.map(f=>f.hp+'-'+f.left.toFixed(1))].join('|');
 if(meterKey===sign)return;meterKey=sign;
 $('costline').textContent=b.stats.rain&&!b.rainUsed?(b.counts?'遮雨布 · 还可减伤 '+(2-b.counts.rain)+' 次，每次 '+b.stats.rain:'遮雨布 · 首次答错'+rainText(b.stats.rain)):'答错扣最大生命 '+levels[r.level-1].wrongPercent+'%　·　护盾不抵挡';
 const status=FogSpells.status(b);
 if(status){
   $('costline').title=$('costline').textContent;
   $('costline').textContent=status;
   $('costline').classList.add('spellStatus')
 }else{
   $('costline').classList.remove('spellStatus');$('costline').title=''
 }
 $('vitals').innerHTML=`<div class="meter"><div class="vrow"><span>${jobs[r.job||'scout'].title}${b.inkReady?' · 落笔 +5':r.job==='scribe'&&!b.inkUsed?' · '+(b.inkChain||0)+'/3':''}</span><em>${fmt(r.hp)} / ${r.maxHp}</em></div>${bar(r.hp/r.maxHp*100)}<div class="vrow guard">${b.guard>0?'护盾 '+b.shield+' · '+b.guard.toFixed(1)+'s':b.gift!==null&&b.gift!==2?names[b.gift]+' · '+G.giftDesc[b.gift]:'难度 '+r.level+(b.elite?'　·　'+G.mutations[b.mutation].short+'异变':'')+(b.boost||b.mirrorReady||b.coreReady?'　·　轻击强化':b.stats.core?'　·　炉芯 '+b.heat+'/4':'')}</div></div>`;
 b.foes.forEach((f,i)=>{
   const meter=$('foe'+i),m=f.intent;
   const tag=G.intentLabel(b,f),marked=b.foes.some(other=>other.hp>0&&other.intent?.mark===i);
   const jam=m.ring===2?'':f.jamTurn===f.turn?' · 已截频':'';
   meter.className='meter'+(!f.hp?' dead':b.target===i&&b.foes.length>1?' selected':'');
   meter.innerHTML=`<div class="vrow"><span>${marked?'<b class="gold" title="被招式标记">◇ </b>':''}${b.enemy==='hawks'?['风隼 · 岚','风隼 · 羽'][i]:G.enemies[f.kind||b.enemy]}</span><em>${f.hp}${f.armor?' +'+f.armor:''}/${f.max}${f.silk?' 丝'+f.silk:''}</em></div>${bar(f.hp/f.max*100)}
   ${f.hp?`<div class="vrow tell ${f.left<=2?'fast':''}"><span>${m.name} ${tag}${jam}</span><b>${f.left.toFixed(1)}s</b></div>${bar((1-f.left/m.duration)*100,'charge')}`:'<small>已击败</small>'}`;
 });
 $('energyVal').textContent=b.charge;
 $('pips').innerHTML=Array.from({length:5},(_,i)=>`<i class="${i<b.charge?'full':''}"></i>`).join('');
 // Codex（OpenAI）｜2026-12-24｜动态显示过载伤害和剩余限制。
  equipped=G.loadout(r);
  const {attack,costs,blocked}=equipped,isTide=attack===G.attacks.tide;
  const p=G.skillPreview(r),split=n=>n?' + '+n+' 分击':'',life=n=>n?' · 耗 '+n+' 生命':'';
  const attackText=isTide?(b.foes.filter(f=>f.hp>0).length>1?'全体 '+p.overload:p.overload+' 伤害'):b.charge<costs[2]?'至少 '+costs[2]+' 点':p.overload+' 伤害'+split(p.sideOverload)+life(p.lifeOverload);
  const jamLabel=equipped.jamCap?'最多破甲 '+equipped.jamCap:'破甲';
  const skillInfo=[p.light+' 伤害'+split(p.sideLight)+life(p.lifeLight),b.guard>0?'剩 '+b.guard.toFixed(1)+'s':p.shield+' 盾 · '+fmt(p.seconds)+'s',attackText,b.healed?'已使用':p.healWait?'再答对 '+p.healWait+' 题':'恢复 '+p.heal,b.foes[b.target]?.jamTurn===b.foes[b.target]?.turn?'本招不可截频':'读条 +'+fmt(p.jam)+'s · '+jamLabel+(p.jamExtra||p.jamDamage?' +'+((p.jamExtra||0)+(p.jamDamage||0))+' 伤':'')];
  for(const i of [0,2]){
    const plan=i===2?p.attackPlan?.burst:p.attackPlan?.light;
    const strip=(i===2?p.stripOverload??p.strip:p.strip)+(plan?.strip||0);
    $('s'+i).title=['F'+(i+1)+' · '+equipped.names[i],strip?'先削 '+strip+' 甲':'',plan?.silk?'先削 '+plan.silk+' 丝幕':'',plan?.finish?relicNames[plan.finish]:'',i===2&&p.attackPlan?.dropShield?'将撤下余盾':'',i===0&&equipped.lightRepriced&&b.gear?.weapon==='YC09'?'本击暂停沉潮大戟改价和加伤':''].filter(Boolean).join(' · ')
  }
 $('s4').title=p.fold?'将撤盾并追加 '+p.fold+' 点伤害':'F5 · '+equipped.names[4];
 $('s3').title=equipped.blocked[3]||[equipped.names[3],b.stats.r072?'再答对 3 题，每次回复 '+b.stats.r072:b.stats.r078?'获胜后另回 '+b.stats.r078:''].filter(Boolean).join(' · ');
 if(p.mini)skillInfo[3]+=' · 余 '+p.mini+' 瓶';
 if(p.slow)skillInfo[3]+=' · 还可回复 '+p.slow+' 次';
 if(p.pierce)skillInfo[2]+=' · 穿甲';
 if(p.drain)skillInfo[0]+=' · 汲取';
 if(p.double)skillInfo[1]+=' · '+p.double+' 层';
 skillInfo.forEach((txt,i)=>{
   const card=$('s'+i);
   card.classList.toggle('lessonLocked',!!equipped.locked?.[i]);
   if(equipped.locked?.[i]){
     card.disabled=true;card.title='探索时按 L 研习，按 K 装配';
     card.classList.remove('artOn','artBank');
     $('skillName'+i).textContent=equipped.names[i];card.querySelector('sup').textContent='';
     $('sk-'+i).textContent='F'+(i+1)+' · '+(FogArts.slotReady(r,i)?'K 装配':'L 研习');
     return
   }
   const spell=equipped.spells?.[i];
   if(spell){
     const left=FogSpells.remaining(b,spell),plan=p.spellPlans[i];
     const type=plan?.counterType==='light'?'轻型':plan?.counterType==='heavy'?'重型':'不取样';
     const effect=plan?.brief||spell.brief;
     card.classList.remove('artOn','artBank');card.classList.add('spellCast');
     card.title='F'+(i+1)+' · '+spell.name+' · '+type+' · '+effect+(plan?.duration?' · 法盾 '+plan.duration+' 秒':'')+'　基础效果　'+spell.desc;
     card.setAttribute('aria-label',card.title);
     card.disabled=!!blocked[i]||b.charge<spell.mana||!!b.over;
     $('skillName'+i).textContent=spell.name;
     card.querySelector('sup').textContent='◆'+spell.mana+(left==null?'':' · 余'+left);
     $('sk-'+i).textContent='F'+(i+1)+' · '+(blocked[i]||effect);
     return
   }
   $('skillName'+i).textContent=equipped.names[i];artMeter(b,i,p,equipped);
   $('s'+i).querySelector('sup').textContent='◆'+(i===2&&attack===G.attacks.overload?equipped.overloadUse??(b.charge<costs[2]?costs[2]+'+':b.charge):costs[i]);
   $('sk-'+i).textContent='F'+(i+1)+' · '+(blocked?.[i]||txt);
    $('s'+i).disabled=!!blocked?.[i]||b.charge<costs[i]||(i===1&&b.guard>0)||(i===3&&(b.healed||p.healWait||r.hp===r.maxHp))||(i===4&&b.foes[b.target]?.jamTurn===b.foes[b.target]?.turn)||!!b.over;
 });
 if(tutorial.active)drillFight.render()
}
function renderQuestion(speak=true){
 const b=r.battle;if(b.over)return;
 const q=b.q,w=G.rows.get(q.id);
 const label=quizLabel(w,q.mode);
 const meta=`<div class="qmeta"><b>${label}　·　${gradeName(w.band)}</b><span>${b.n<25?'首轮':'循环 '+Math.floor(b.n/25)}　·　${pad(b.n%25+1)} / 25</span></div>`;
 if(q.mode!=='C'){
   $('question').innerHTML=meta+`<div class="stem${q.stem.length>10?' longStem':''}">${q.stem}<small>${showPos(w)}</small>${q.mode==='A'?quickVoice(w):''}</div><div class="opts">${q.options.map((s,i)=>btn(`<kbd>${i+1}</kbd> ${s}`,'pick:'+i,s.length>9?'opt longOption':'opt')).join('')}</div>`;
 }else{
   const fr=isFrench(w),keyboard=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
   if(fr)keyboard.unshift('éèêàâçîïôùûœ');
   $('question').innerHTML=meta+`<div class="spellrow"><strong>${w.zh} · ${showPos(w)}</strong><label id="typed"></label><small>${spellLengths(w)}${fr?' · 不加冠词':''}</small></div><div class="cloze">${w.cloze||(fr?'请写词头，保留重音。':'按首字母和长度提示，输入完整单词。')}</div>
   <div class="keys${fr?' frKeys':''}">${keyboard.map((row,i)=>'<div>'+[...row].map(s=>btn(s,'type:'+s,'key')).join('')+(i===keyboard.length-1?btn('⌫','type:Backspace','key wide','aria-label="退格"')+btn('提交','type:Enter','key wide enter'):'')+'</div>').join('')}</div>`;
   drawInput()
 }
 if(speak){
   FogVoice.stop();
   if(q.mode==='A'&&!scenePlay&&!(tutorial.active&&!drillFight.canAnswer()))speakWord(w)
 }
}
function drawInput(){
 const b=r.battle,k=b.q.key;
 $('typed').textContent=b.input?b.input+'_'.repeat(G.rows.get(b.q.id).accept.some(s=>G.norm(s)===b.input)?0:Math.max(k.length-b.input.length,0)):k[0]+'_'.repeat(k.length-1);
}
function spellKey(s){
 return /^[a-z]$/i.test(s)||(/^[àâçéèêëîïôùûüÿœæ]$/i.test(s)&&isFrench(G.rows.get(r.battle.q.id)))
}
function type(s){
 const b=r.battle;if(!b||b.over||b.q.mode!=='C')return;
 if(s==='Enter'){if(b.input)submit(b.input);else toast('请先输入完整单词');return}
 if(s==='Backspace')b.input=b.input.slice(0,-1);
 else if(spellKey(s)&&b.input.length<Math.max(14,...G.rows.get(b.q.id).accept.map(s=>s.length+2)))b.input+=s.toLowerCase();
 drawInput();clearTimeout(queueSave);queueSave=setTimeout(save,120)
}
function submit(value){
 if(tutorial.active&&!drillFight.canAnswer())return;
 const b=r.battle,hpBefore=r.hp,ans=G.answer(r,value);if(!ans)return;
 if(tutorial.active)drillFight.answered(ans);
 learnAnswer(ans);
 const w=G.rows.get(ans.id);
 if(!ans.ok){
   rememberMistake(ans);if(!tutorial.active)arena.hit('hurt',b.target,ans);
 }
 if(ans.ok)recruit(w.lemma);
 sound(ans.ok?'good':'bad');
 const text=(r.hp>hpBefore?'回复 '+fmt(r.hp-hpBefore)+' · ':'')+(ans.ok?(ans.overflow?'充能已满':'充能 +1'):tutorial.active?'练习不扣血':!ans.loss?'遮雨布 · 免伤':(ans.prevented?'遮雨布减伤 · ':'')+'−'+fmt(ans.loss)+' 生命')+(ans.delay?' · 敌招延后 '+fmt(ans.delay)+'s':'')+(ans.echo?' · 回响：敌招提前 1.5s':'');
 message('feedback',`<span class="${ans.ok?'accent':'red'}">${text}</span>　${showTerm(w)} · ${w.zh}`, !ans.ok,ans.ok?1050:2600);
 const nextA=!b.over&&b.q?.mode==='A'&&!(tutorial.active&&!drillFight.canAnswer());
 renderQuestion(nextA);
 if(!nextA){
   if(!b.over&&(ans.mode!=='A'||!ans.ok))speakWord(w);
   else FogVoice.stop()
 }
 meters();afterAction()
}
function use(k){
 if(tutorial.active&&!drillFight.canCast(k))return;
 const b=r.battle,castKit=G.loadout(r),spell=castKit.spells?.[k];
 const actors=spell?b.foes.map(({hp,kind})=>({hp,kind})):null;
 const move=G.skill(r,k);
 if(!move){
   toast(castKit.blocked?.[k]||(b.charge<castKit.costs[k]?'充能不足':!spell&&k===4&&b.foes[b.target]?.jamTurn===b.foes[b.target]?.turn?'这一招已经截频过':'现在无法使用'));
   return
 }
 const {amount,target}=move;meterKey='';
 if(tutorial.active)drillFight.cast(k,move);
 if(move.spell){
   if(!practice&&r.station){
     const aid=move.actionId??(k+3);
     FogStation.cast(profile,r,aid,move,spell.name);
     FogServices.cast(r,aid,move)
   }
   const heal=spell.fx.heal||spell.fx.regen;
   arena.hit(spell.fx.all||spell.fx.splash?'tide':move.attack?'skill':heal?'heal':'shield',target,move);
   FogSpellFX.play(spell,target,b.foes.length,actors,b.enemy);
   sound(move.attack?'skill':heal?'good':'shield');
   message('float',spell.name+'　'+move.note,false,1200);
   meters();afterAction();return
 }
 if(!practice&&r.station){FogStation.cast(profile,r,k,move,castKit.names[k]);FogServices.cast(r,k,move)}
 arena.hit(['attack','shield',castKit.attack===G.attacks.tide?'tide':'skill','heal','jam'][k],target,move);
 sound(['hit','shield','skill','good','shield'][k]);
 const detail=k===4?'读条 +'+fmt(amount)+'s'+(move.jamDamage?' · 附伤 '+move.jamDamage:'')+(move.stripped?' · 破甲 '+move.stripped:''):(k===1||k===3?'+':'−')+fmt(amount);
  message('float',castKit.names[k]+'　'+(k===2&&equipped.attack===G.attacks.tide&&amount===G.attacks.tide.multi?'全体 ':'')+detail+(move.sideAmount?' · 分击 '+move.sideAmount:'')+(move.artNote?' · '+move.artNote:'')+(move.mutationArmor?'　·　棘甲 +'+move.mutationArmor:''),false,1000);
 meters();afterAction()
}
function afterAction(){
 if(!r.battle.over){save();return}
 if(!practice&&r.station)FogServices.afterBattle(r);
 if(r.learning?.offers[r.battle.lessonKey]?.bequest)profile.nextLesson='choose';
 if(!practice&&r.sea)FogAscent.checkpoint(profile,r);
 recruit();if(r.done)settle();save();music();
 sound(r.battle.over==='win'?'win':'death');
 if(!present('end',arena.finish(r.battle.over)))result()
}
function stepClock(){
 if(scenePlay||screen!=='combat'||modalKey||r.battle.over)return;
 const now=performance.now(),dt=Math.max(0,(now-last)/1000);last=now;
 const changes=G.tick(r,tutorial.active?drillFight.delta(dt):dt);
 if(changes.length){
   const attacks=changes.filter(e=>!e.spellTick);
   if(attacks.length&&!practice&&r.station){FogStation.tick(profile,r,attacks);FogServices.tick(r,attacks)}
   for(const e of changes){
     if(e.spellTick){
       arena.hit(e.kind==='regen'?'heal':e.kind,e.i,e);
       continue
     }
     arena.hit('enemy',e.i,e);
     const info=e.move.effect?({heal:'恢复生命',armor:'获得护盾',siphon:'吸取充能',special:''})[e.move.effect]:(e.blocked?'格挡 '+e.blocked+'　':'')+(e.loss?'−'+fmt(e.loss)+' 生命':'');
      message('float',e.move.name+'　'+info+(e.note?' · '+e.note:'')+(e.prevented?' · 减伤 '+fmt(e.prevented):'')+(e.refunded?'回声盾返还 1 充能':''),e.loss>0,1350)
   }
   const ticks=changes.filter(e=>e.spellTick);
   if(ticks.length){
     const text=ticks.map(e=>e.note).join('　');
     if(!attacks.length)message('float',text,false,950);
     else message('toast',text,false,1000)
   }
   if(attacks.length)sound(attacks.some(x=>x.loss)?'hurt':'shield');
   else if(ticks.length)sound(ticks.some(e=>e.kind!=='regen')?'hit':'good');
   afterAction()
 }
 if(now-savedAt>600)save();
 meters()
}
function result(){
 if(tutorial.active){tutorial.afterDuel();return}
 const b=r.battle,win=b.over==='win',full=win&&r.done;
 const title=practice?(win?'试炼成功':'试炼结束'):full?'归航 · 五道闸已开启':win?(b.main===false?'巡逻怪已击败':r.pos%6===0?'穿过第'+Sea.numbers[Sea.step(r.pos)]+'道闸':'守卫已击败'):'迷雾中断了旅程';
 const ids=Object.keys(b.errors);
 const summary=`<div class="statrow"><div><small>正确</small><b>${b.ok} / ${b.n}</b></div><div><small>用时</small><b>${b.elapsed.toFixed(1)}s</b></div><div><small>${practice?'剩余生命':r.done?'本局晶砂':'获得金币'}</small><b>${practice?fmt(r.hp):r.done?seaReward(r):'+'+b.loot}</b></div></div>`;

 dialog('result',win?'VICTORY':'END OF RUN',title,summary+(b.arts?'<p class="accent">招式与法术施放 '+(b.arts.triggers||0)+' 次</p>':'')+joinNote()+collection.rewards(b)+lessonPrize(b)+
 (win&&!practice&&r.pos===12&&r.ascent?.notice?'<div class="note accent">'+r.ascent.notice+'</div>':'')+
 (b.stationNote?'<p class="stored">'+b.stationNote+'</p>':'')+
 (win&&b.punchGold?'<p class="stored">打孔钱在战斗中另给了 '+b.punchGold+' 金。</p>':'')+
 (win&&!r.done&&r.stored?'<p class="stored">蓄能管组保留了 '+r.stored+' 点充能，下战按装入档位带入。</p>':'')+
 (win&&b.pollutionReward?'<p class="stored">'+G.mutations[b.mutation].name+'已净化：区域奖励 +20 金，+8 基础晶砂已计入本局结算。</p>':'')+
 (win&&!practice&&b.gateHeal?'<p class="accent">穿过闸门，恢复 '+fmt(b.gateHeal)+' 生命。</p>':'')+
 (full&&r.sea?'<p>吞雾鲸沉入海面，归航钟响。航线已记入哨站海图。</p>'+seaTrack(r.sea.route):win&&!practice&&r.pos===12?'<p>可在这里交回战果，或带上本局全部物品继续远航。继续后，晶砂留到回营结算。</p>':'')+
 (ids.length?`<div class="note list">${ids.map(id=>{const w=G.rows.get(id);return `<div class="word"><div><b>${showTerm(w)}</b>　${w.zh}${FogVoice.buttons(w)}${w.example?'<small>'+showExample(w)+'</small>':''}</div><small>${b.wrong.includes(id)?'待复习':'已纠正'}</small></div>`}).join('')}</div>`:'<p>本场没有错词。</p>')+
  `<div class="actions">${ids.length?btn('复习本场错词','reviewBattle'):''}${practice?btn('同题换装','compareKit')+btn('换题再战','freshTrial'):''}${b.bossChoice||lessonPending(b)?'':win&&!practice&&r.sea&&r.pos===12&&!r.done?btn('结算回营 · '+seaReward(r)+' 晶砂','takeHarbor')+main('继续深入 · 选择第三幕','finish'):main(practice||r.done?'回到哨站':win&&r.pos%6===0?'下一幕 · 选择航向':'返回地图','finish')}</div>`,null,!!b.bossChoice||lessonPending(b));
}
let reviewSet=[],reviewIndex=0,reviewScore=0,reviewBack=null;
function review(ids,back){
 reviewSet=ids;reviewIndex=0;reviewScore=0;reviewBack=back;reviewPage()
}
function reviewPage(){
 if(reviewIndex>=reviewSet.length){
   dialog('reviewEnd','REVIEW','本次答对 '+reviewScore+' / '+reviewSet.length,`<p>复习不扣血，也不会强制把错词放入下一场。</p><div class="actions">${main('完成','close')}</div>`,reviewBack);return
 }
// 署名：Codex（OpenAI）｜2026-12-25｜按题型白名单复习，允许无例句词条用首字母和长度提示。
 const w=G.rows.get(reviewSet[reviewIndex]);
 const q=G.makeQ(w,1,'review|'+w.id+'|'+reviewIndex,'C');
 if(!q){reviewIndex++;reviewPage();return}
 const spell=q.mode==='C',title=spell?'写出「'+w.zh+'」的'+languageName(w):(q.mode==='A'?'选择中文释义':'选择'+languageName(w)+'词条');
 const controls=spell?'<p>'+spellingHint(w)+'</p><div class="note"><form class="form" id="reviewForm"><input aria-label="拼写单词" id="reviewInput" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="48"><button class="action primary" type="submit">核对</button></form>'+(isFrench(w)?FogFrench.keys():'')+'</div>':
   '<h3 class="mechWord">'+q.stem+'<small>'+showPos(w)+'</small>'+(q.mode==='A'?quickVoice(w):'')+'</h3><div class="mechOpts">'+q.options.map((s,i)=>'<button type="button" id="reviewChoice'+i+'" class="action">'+s+'</button>').join('')+'</div>';
 dialog('review','REVIEW  /  '+(reviewIndex+1)+' OF '+reviewSet.length,title,
    controls+'<p>'+gradeName(w.band)+'　·　不计时　·　不扣血</p>',reviewBack);
 if(q.mode==='A')speakWord(w);
 function check(ok){
   study.record(w.id,ok,q.mode);if(ok){reviewScore++;profile.journal[w.id].reviewed=true}save()
   sound(ok?'good':'bad');reviewIndex++;
   dialog('reviewResult','REVIEW',ok?'回答正确':'再记一次',
     '<div class="note"><b class="gold">'+showTerm(w)+'</b>　'+w.zh+FogVoice.buttons(w)+(w.example?'<p>'+showExample(w)+'</p>':'')+'</div><div class="actions">'+
     main(reviewIndex===reviewSet.length?'查看结果':'下一个','nextReview')+'</div>',reviewBack);
   if(q.mode!=='A'||!ok)speakWord(w)
 }
 if(spell){
   if(isFrench(w))FogFrench.bind($('reviewInput'),$('panel'));
   $('reviewInput').focus();
   $('reviewForm').onsubmit=e=>{e.preventDefault();check(w.accept.map(G.norm).includes(G.norm($('reviewInput').value)))}
 }else q.options.forEach((s,i)=>{$('reviewChoice'+i).onclick=()=>check(s===q.key)})
}

function dispatch(spec){
 if(scenePlay){if(spec==='skipFilm')endFilm();return}
 const [action,v,z]=spec.split(':');
 if(screen==='combat'&&!modalKey){if(r.battle.over)return;stepClock();if(r.battle.over)return}
 if(!['type','skill','pick','sound','nextReview','voice'].includes(action))sound('tap');
 if(modalKey==='gallery'&&action!=='close'){galleryAction(action,v);return}
 if(action==='voice'){FogVoice.speak(G.rows.get(z),v);return}
 if(tutorial.act(action,v,z))return;
 if(lessonAction(action,v,z)||saveAction(action))return;
 if(seaActions(action,v,z))return;
 if(study.act(action,v,z)||station.act(action,v,z)||voyageAct(action,v,z))return;
 if(artAction(action,v,z)||counter.act(action,v)||collection.act(action,v,z))return;
 if(action==='portPreview'&&screen==='home'&&(modalKey==='settings'||modalKey==='portPreview')){portPreview(v);return}
 switch(action){
 case 'close': if(dismiss)dismiss();break;
 case 'mech':mechanismChoice(+v,+z);break;
 case 'retryMechanism':if(modalKey==='mistake'&&!r.done){close();interactQuest(v)}break;
 case 'gallery':if(screen==='home'&&!modalKey)showGallery();break;
 case 'artSettings':artSettings();break;
 case 'audition':if(profile.sound)sound('chest');else toast('游戏声音已静音');break;
 case 'master':case 'sound':
   profile.sound=!profile.sound;mixer();save();tools();
   if(modalKey==='artSettings')artSettings();else if(modalKey==='settings')collection.settings();
   if(profile.sound){score.unlock();sound()}break;
 case 'toggleArt':
   if(modalKey!=='artSettings'||!['weather','cycle','reduced'].includes(v))break;
   options[v]=!options[v];mixer();music();save();artSettings();break;
 case 'autoVoice':
   if(modalKey!=='artSettings'||!['en','fr'].includes(v))break;
   study.setAuto(v,z);if(z==='off')FogVoice.stop();save();artSettings();break;
 case 'help':help();break;
 case 'new':level=1;setup(false);break;
  case 'trial':level=1;trialSeed=seed();setup(true);break;
  case 'trainingKit':trainingPanel();break;
  case 'compareKit':home();trainingPanel();break;
  case 'freshTrial':trialSeed=seed();start(true);break;
  case 'equip':training[v]=z;trialArts[v==='shield'?1:2]=null;trainingPanel();break;
  case 'resetKit':trialArts.fill(null);training.shield='basic';training.attack='overload';trainingPanel();break;
  case 'fork':close();go(v);break;
 case 'camp':camp();break;
  case 'station':if(screen==='home'&&!modalKey)hub.go(v);break;
  case 'roster':fire(()=>setup(false));break;
  case 'member':if(modalKey==='fire'&&jobs[v])fire(dismiss,v);break;
  case 'job':if(modalKey==='fire'&&Crew.available(profile,v)){profile.job=v;save();hub.tick(0);fire(dismiss,v)}break;
  case 'portalSetup':if(modalKey==='fire')visitSite('portal');break;
  case 'trialGroup':trialGroup=v;setup(true);break;
  case 'trialZone':trialZone=+v;setup(true);break;
  case 'wildGuide':openWild();break;
  case 'wildZone':showWild(zoneIds(+v)[0]);break;
  case 'species':showWild(v);break;
  case 'wildTrial':if(screen==='home'&&modalKey==='bestiary'){
    if(!fromTrials){trialSeed=seed();level=1}
    trialEnemy=wildId;trialZone=wildZone;trialGroup='local';setup(true)
  }break;
  case 'watch':if(modalKey==='watch')watchMob(v,z);break;
  case 'wildAct':if(modalKey==='watch')watchMob(v,z,true);break;
  case 'challenge':if(modalKey==='watch'&&F.challenge(r,v,z))encounter(v);break;
  case 'research':research();break;
  case 'words':library();break;
 case 'upgrade':upgrade(v);break;
 case 'band':if(modalKey==='trial'){trialBand=gradeOf(+v);setup(true)}break;
 case 'level':if(+v>0&&+v<=FogAscent.max(profile)&&levels[v-1]){level=+v;setup(modalKey==='trial')}break;
 case 'test':trialEnemy=v;setup(true);break;
 case 'start':start(false);break;
 case 'startTrial':start(true);break;
 case 'resume':resume();break;
 case 'pause':pause();break;
 case 'retire':retire();break;
 case 'quit':r.done=true;settle();home();break;
 case 'home':save();home();break;
 case 'go':go(v);break;
 case 'guide':guide();break;
 case 'track':close();guide();break;
 case 'trackWild':if(modalKey==='map'){close();go(v)}break;
 case 'view':lens(+v);break;
 case 'map':map();break;
 case 'edge':if(modalKey==='map'){close();openFog(+v)}break;
 case 'visit':{const from=r.pos;if(F.travel(r,+v)){if(r.station?.escort==='active'&&from!==r.pos)r.station.escort='failed';explore()}break;}
 case 'divert':if(modalKey==='fog'&&chosen&&Crew.divert(r,G,+v)){save();openFog(chosen.i)}break;
 case 'choose':expandArea(+v);break;
 case 'checkMigration':if(modalKey==='migration'){dismiss();bag()}break;
 case 'bag':bag();break;
 case 'fight':startBattle();break;
 case 'pick':if(r.battle.q.mode!=='C')submit(r.battle.q.options[+v]);break;
 case 'type':type(v);break;
 case 'target':if(r.battle.foes[+v]?.hp>0){r.battle.target=+v;meters();save()}break;
 case 'skill':use(+v);break;
 case 'finish':{
    if(r.battle.bossChoice||lessonPending(r.battle))return;
    const gearLoot=(r.battle.lootGear||[]).filter(id=>A.items[id]);
    if(practice||r.done){home();break}
   if(!r.sea&&r.pos===6&&r.battle.main!==false)r.hp=Math.min(r.maxHp,r.hp+r.maxHp*.25);
   r.battle=null;F.ensure(r);F.retreat(r);explore();
    if(!modalKey&&Sea.gate(r)>0&&seaWaiting())seaChart();
    else if(!modalKey&&gearLoot.length===1)collection.received(gearLoot[0]);
    else if(!modalKey&&gearLoot.length>1)collection.gear(gearLoot[0]);
    break;}
 case 'book':book();break;
 case 'reviewBattle':review(Object.keys(r.battle.errors),result);break;
 case 'review':review([v],book);break;
 case 'reviewFive':review(reviewSet,book);break;
 case 'nextReview':reviewPage();break;
 }
}
$('stage').addEventListener('click',e=>{
 const el=e.target.closest('button[data-act]');if(!el||el.disabled)return;
 if(modalKey&&!$('modal').contains(el))return;
 dispatch(el.dataset.act)
});
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(scenePlay){
   if(['Space','Escape','Enter','KeyE'].includes(e.code)&&!e.repeat)endFilm();
   e.preventDefault();return
 }
 if(modalKey==='gallery'&&['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();if(!e.repeat)dispatch('tour:'+((galleryZone+(e.code==='ArrowLeft'?7:1))%8));return
 }
 if(modalKey==='artbook'&&e.code!=='Escape')return;
 if(tutorial.active&&tutorial.key(e))return;
 if(screen==='explore'&&!modalKey&&e.code==='KeyL'&&FogLearn.ready(r)){e.preventDefault();if(!e.repeat)dispatch('learnHub');return}
 if(modalKey==='learnQuiz'&&/^[1-4]$/.test(e.key)){
   const rec=r.learning.records[readingId];
   if(rec?.q&&rec.q.mode!=='C'){e.preventDefault();if(!e.repeat)dispatch('learnAnswer:'+rec.token+':'+(+e.key-1));return}
 }
 if(screen==='explore'&&!modalKey&&e.code==='KeyK'){e.preventDefault();if(!e.repeat)showArts('field');return}
 if(screen==='explore'&&e.code==='KeyT'&&(!modalKey||modalKey==='market')){e.preventDefault();if(!e.repeat)dispatch(modalKey?'close':'tradeGuide');return}
 if(editor?.key(e)){e.preventDefault();return}
 if(e.code==='KeyJ'&&screen==='explore'&&r.sea&&(!modalKey||modalKey==='seaLog')){e.preventDefault();if(!e.repeat)dispatch(modalKey?'close':'seaLog');return}
 if(modalKey==='mechanism'&&(seaPaper||r.mechanism)?.question.mode!=='C'&&/^[1-4]$/.test(e.key)){
   e.preventDefault();if(!e.repeat)mechanismChoice((seaPaper||r.mechanism).token,+e.key-1);return
 }
 if(e.code==='KeyM'&&screen==='explore'&&(!modalKey||modalKey==='map')){e.preventDefault();if(!e.repeat)dispatch(modalKey?'close':'map');return}
 if(e.code==='KeyI'&&screen==='explore'&&(!modalKey||modalKey==='gear')){e.preventDefault();if(!e.repeat)dispatch(modalKey?'close':'gear');return}
 if(e.code==='KeyB'&&screen==='explore'&&(!modalKey||modalKey==='pack')){e.preventDefault();if(!e.repeat)dispatch(modalKey?'close':'bag');return}
 if(e.code==='Escape'){e.preventDefault();if(!e.repeat){if(modalKey)dismiss?.();else if(screen!=='home')dispatch('pause')}return}
 if(modalKey)return;
 if(screen==='home'){
   if(e.code==='KeyE'&&!e.repeat){e.preventDefault();hub.interact()}
   if(['ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyA','KeyS','KeyD','KeyW'].includes(e.code)){e.preventDefault();keys.add(e.code)}
   return
 }
 if(screen==='combat'){
   if(e.repeat&&e.code!=='Backspace')return;
   if(/^F[1-5]$/.test(e.code)){e.preventDefault();dispatch('skill:'+(+e.code[1]-1));return}
   if(e.code==='Tab'){e.preventDefault();const b=r.battle;
     for(let i=1;i<b.foes.length;i++){
       const target=(b.target+i)%b.foes.length;
       if(b.foes[target].hp>0){dispatch('target:'+target);break}
     }return}
   if(r.battle.q.mode==='C'&&(spellKey(e.key)||['Enter','Backspace'].includes(e.key))){e.preventDefault();dispatch('type:'+e.key);return}
   if(/^[1-4]$/.test(e.key)){e.preventDefault();dispatch('pick:'+(+e.key-1))}
 }else if(screen==='explore'){
   if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)arrive(interaction())}
   if(['Minus','Equal','Digit0'].includes(e.code)){e.preventDefault();lens(e.code==='Minus'?-1:e.code==='Equal'?1:0);return}
   if(['ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyA','KeyS','KeyD','KeyW'].includes(e.code)){e.preventDefault();keys.add(e.code)}
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function suspend(){
 FogVoice.stop();
 if(saveFrozen)return;
 if(scenePlay)endFilm();
 editor?.cancel();
 keys.clear();
 if(screen==='combat'&&!modalKey&&r&&!r.battle.over)pause();
 if(r)save()
}
window.addEventListener('pagehide',suspend);window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
function frame(t){
 if(document.hidden){last=t}
 else if(scenePlay)filmFrame(t);
 else if(modalKey==='gallery'){
   gallery?.exhibit.draw(tourSky(),Math.min(.1,Math.max(0,(t-last)/1000)),options.reduced);last=t
 }else if(!modalKey&&screen==='home'){
   hub.tick((t-last)/1000);last=t
 }else if(!modalKey&&!document.hidden&&screen==='explore'){
   advance(t)
 }else if(screen==='combat'&&!modalKey){
   stepClock();drawArena()
 }
 requestAnimationFrame(frame)
}
home();requestAnimationFrame(frame)
showSaveReceipt();
})();
