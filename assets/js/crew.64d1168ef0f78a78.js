// 署名：Codex（OpenAI）｜2026-12-25｜八人名册、跨局招募、支路改道、开战先读与分局遗物池。
(function(root){
'use strict';
const jobs={
 scout:{name:'岑野',title:'勘探员',ability:'多备一手',desc:'出发时多带 1 张换货券。'},
 keeper:{name:'阿烛',title:'守灯员',ability:'长明',desc:'每次举盾多持续 0.4 秒。'},
 collector:{name:'栗子',title:'收藏家',ability:'开箱巧手',desc:'每幕首个符合条件的宝箱多看 1 件遗物。初始金币 −6。'},
 ranger:{name:'岚枝',title:'探路员',ability:'改道',desc:'每幕可更换一张非首领路线卡，保留任务类型。',goal:'从旧区另开支路，完成新区域的主任务。'},
 scribe:{name:'墨禾',title:'抄写员',ability:'落笔',desc:'每战首次拼对或连对 3 题，下次轻击或过载对主目标伤害 +5。',goal:'在冒险中答对 12 个不同单词。'},
 mechanic:{name:'铜豆',title:'修械工',ability:'并联',desc:'直印或弯印可再强化一端至散印档。生命上限 −6。',goal:'带着点亮的直印或弯印赢一战。'},
 watcher:{name:'望舒',title:'观察员',ability:'先读',desc:'迎战前预习前两个单词和释义。生命上限 −5。',goal:'在两个不同群系领到隐藏补给。'},
 purser:{name:'满仓',title:'验货员',ability:'整箱签收',desc:'每幕一次，花 14 金同时领取普通箱的遗物和装备。',goal:'在冒险中击败双生风隼。'}
};
function init(profile){
 const p=profile.crew??={};
 p.members??=[];p.words??=[];p.zones??=[];
 if(!available(profile,profile.job))profile.job='scout';
 if(profile.run&&!profile.run.training)track(profile,profile.run);
 return p
}
function available(profile,id){
 return Object.hasOwn(jobs,id)&&(!jobs[id].goal||profile.crew?.members?.includes(id))
}
function track(profile,r,word='',secret=false){
 if(!r||r.training)return [];
 const p=profile.crew,added=[];
 const add=id=>{
  if(!available(profile,id)){
   p.members.push(id);(r.joined??=[]).push(id);added.push(jobs[id].name);
  }
 };
 if(word&&p.words.length<12){
  // 署名：Codex（OpenAI）｜2026-12-26｜英法同形词分别计入抄写员招募，保留已有英文记录。
  const lemma=word.trim().toLowerCase().normalize('NFC');
  const key=r.band>=5&&r.band<=8?'fr:'+lemma:lemma;
  if(lemma&&!p.words.includes(key))p.words.push(key)
 }
 if(p.words.length>=12)add('scribe');
 if(secret){
  const i=r.tiles[r.pos].biome;
  if(!p.zones.includes(i))p.zones.push(i)
 }
 if(p.zones.length>=2)add('watcher');
 if(r.tiles.some((t,i)=>t.cleared&&Number.isInteger(t.from)&&t.from>=0&&t.from<i-1))add('ranger');
 if(r.battle?.over==='win'){
  if(r.battle.strongSeal)add('mechanic');
  if(r.pos===12&&r.battle.enemy==='hawks')add('purser')
 }
 return added
}
function progress(p,id){
 const c=p.crew;
 return id==='scribe'?'　'+c.words.length+'/12':id==='watcher'?'　'+c.zones.length+'/2':''
}
const act=r=>Math.ceil(r.tiles.length/6);
function canDivert(r){
 return r.job==='ranger'&&!r.battle&&!r.done&&r.tiles.length%6!==0&&!r.diverted?.[act(r)]&&r.tiles.at(-1).cleared
}
function divert(r,G,index){
 if(!canDivert(r)||![0,1,2].includes(index))return false;
 const taken=G.choices(r).map(t=>t.biome),remaining=(r.sea&&r.tiles.length>12?root.FogSea.zone(r,r.tiles.length).pool:G.cfg.biomes.map((_,i)=>i)).filter(i=>!taken.includes(i));
 const n=r.tiles.length;
 r.diversion={n,index,biome:G.mix(remaining,r.seed,n,'ranger')[0]};
 (r.diverted??={})[act(r)]=true;return true
}
function peek(r,G,ids,opening){
 if(r.job!=='watcher'||r.training||!ids?.length)return [];
 if(opening)return opening.deck.slice(0,2).map(id=>G.rows.get(id));
 const mobs=r.tiles[r.pos].field.mobs;
 const group=ids.map(id=>mobs.find(m=>m.id===id));
 if(group.some(m=>!m||m.dead))return [];
 return G.deal(group.map(m=>m.kind),r.seed+'-'+r.pos+'|'+JSON.stringify(ids),r.level,r.band??1).slice(0,2).map(id=>G.rows.get(id))
}
// 署名：Codex（OpenAI）｜2026-12-25｜百物远征按种子抽取两条构筑，六档各两件，兼顾开局独立小物、核心和改造互斥。
function pool(r,G){
 // 旧局保留已获得的物品，按档补足，保证重开箱和读档不改变候选名单。
 if(r.relicPool?.length&&r.relicPool.every(id=>root.RELICS[id]))return r.relicPool;
 // 署名：Codex（OpenAI）｜2026-12-25｜新冒险按已通关档位构建候选池，旧局沿用已有名单。
 const catalog=root.RELICS,keys=Object.keys(catalog).filter(id=>!root.FogAscent||root.FogAscent.allowed(r,id));
 const picks=[...new Set(r.relics.filter(k=>catalog[k]))],fresh=!picks.length;
 const families=new Set(keys.map(id=>catalog[id].family));
 families.delete('通用衔接');
 const [a,b]=G.mix([...families],r.seed,'routes');
 const first=G.mix([a,b],r.seed,'core')[0],opening=[];
 const starters=['salt','wax','rivet','ember','r043','r049','r055','r061','r067','r073','r079','r109','r115'];
 const preferred=[null,null,a,b,a,b,first];
 for(let tier=1;tier<=6;tier++){
  const ids=G.mix(keys.filter(id=>catalog[id].tier===tier),r.seed,'manifest',tier);
  const allowed=id=>!picks.includes(id)&&!catalog[id].excludes.some(k=>picks.includes(k));
  const fits=id=>tier===1?starters.includes(id):catalog[id].family===preferred[tier];
  let count=picks.filter(k=>catalog[k].tier===tier).length;
  while(count<2){
   // 每档首件照顾构筑，第二件从剩余全档随机选。跨档互斥时允许首件换方向。
   const id=(!count&&ids.find(k=>allowed(k)&&fits(k)))||ids.find(allowed);
   if(!id)break;
   if(fresh&&!count&&(tier<=3||tier===6))opening.push(id);
   picks.push(id);count++
  }
 }
 if(fresh)r.relicOpening=opening;
 return r.relicPool=picks
}
// 入场箱、前两个区和第三区依次优先出现独立小物、两个方向的起手、九格核心。
// 换货券仍在整个未领取池中重抽，旧存档沿用原有顺序。
function offers(r,G,roll=0){
 const missing=pool(r,G).filter(id=>!r.relics.includes(id));
 const shuffled=G.mix(missing,r.seed,r.pos,'relic',roll);
 const preferred=!roll&&r.relicOpening?.[r.pos];
 if(preferred&&shuffled.includes(preferred)){
  shuffled.splice(shuffled.indexOf(preferred),1);shuffled.unshift(preferred)
 }
 return shuffled
}
root.FogCrew={jobs,init,available,track,progress,divert,canDivert,peek,pool,offers};
})(window);
