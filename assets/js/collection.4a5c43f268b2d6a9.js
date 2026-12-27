// 署名：Antigravity（Google DeepMind）｜2026-12-27｜新增局内快捷播音按钮、在线录音失败剔除与会话熔断、过滤正常打断报错。
// 署名：Codex（OpenAI）｜2026-12-25｜按英美口音选择词典录音。缺录音时只选匹配口音的系统声音，并提供剑桥发音页。
// 署名：Codex（OpenAI）｜2026-12-26｜合并 DELF 的系统法语朗读与慢读，按词条语种隔离词典查询和录音缓存。
(function(root){
'use strict';
let seq=0,audio=null,utter=null,last='',lookup=null,remoteFails=0;
const cache=new Map(),langs={uk:'en-GB',us:'en-US'};
const label=a=>a==='uk'?'英式':'美式';
function url(w){return 'https://dictionary.cambridge.org/pronunciation/english/'+encodeURIComponent(w.lemma.toLowerCase().replace(/\s+/g,'-'))}
function recordings(rows){
 const result={};
 if(!Array.isArray(rows))return result;
 for(const row of rows)for(const p of row.phonetics||[]){
  if(!p.audio)continue;
  let u;try{u=new URL(p.audio,'https://api.dictionaryapi.dev/')}catch{continue}
  if(u.protocol!=='https:'||!['api.dictionaryapi.dev','ssl.gstatic.com','upload.wikimedia.org'].includes(u.hostname))continue;
  const hit=u.pathname.match(/(?:^|[-_/])(uk|gb|us)(?:[-_.]|$)/i);
  if(hit)result[hit[1].toLowerCase()==='us'?'us':'uk']??=u.href
 }
 return result
}
// 署名：Codex（OpenAI）｜2026-12-25｜以实际发音的起止事件控制游戏混音，继续使用原有发音来源和回退。
function stop(){
 if(last)root.FogArt?.voice?.(false);
 seq++;lookup?.abort();lookup=null;
 if(audio){audio.pause();audio.removeAttribute('src');audio=null}
 if(utter){root.speechSynthesis?.cancel();utter=null}
 if(last)status(last,'');last=''
}
function status(id,msg){
 for(const n of root.document?.querySelectorAll?.('[data-voice-note]')||[])if(n.dataset.voiceNote===id)n.textContent=msg
}
async function system(w,a,n){
 if(n!==seq)return;
 const fr=w.lang==='fr',synth=root.speechSynthesis,lang=fr?'fr-FR':langs[a];
 const fallback=()=>{if(n===seq){root.FogArt?.voice?.(false);status(w.id,fr?'法语语音不可用，请检查系统语音包':label(a)+'语音不可用，请点「词典」')}};
 if(!synth||!root.SpeechSynthesisUtterance){fallback();return}
 let all=synth.getVoices();
 if(!all.length){
  await new Promise(resolve=>{
   const ready=()=>{clearTimeout(timer);synth.removeEventListener?.('voiceschanged',ready);resolve()};
   const timer=setTimeout(ready,650);synth.addEventListener?.('voiceschanged',ready)
  });
  if(n!==seq)return;
  all=synth.getVoices()
 }
 const exact=v=>v.lang.replace('_','-').toLowerCase()===lang.toLowerCase();
 const voices=all.filter(v=>fr?/^fr(?:[-_]|$)/i.test(v.lang):exact(v));
 const v=voices.find(v=>v.localService&&exact(v))||voices.find(v=>v.localService)||voices.find(exact)||voices[0];
 if(!v){fallback();return}
 const u=utter=new root.SpeechSynthesisUtterance(fr&&w.gender!=='mf'&&w.display?w.display:w.lemma);
 u.lang=v.lang.replace('_','-');u.voice=v;u.rate=fr?(a==='slow'?.65:.93):.89;
 u.onstart=()=>{if(n===seq)root.FogArt?.voice?.(true)};
 u.onend=()=>{if(n===seq)root.FogArt?.voice?.(false)};
 u.onerror=ev=>{
  if(ev?.error==='canceled'||ev?.error==='interrupted'){if(n===seq)root.FogArt?.voice?.(false);return}
  fallback()
 };
 status(w.id,fr?(a==='slow'?'法语 · 慢速':'法语 · 常速'):label(a)+' · 系统合成');try{synth.speak(u)}catch{fallback()}
}
async function speak(w,a){
 if(!w?.lemma)return;
 if(w.lang==='fr'){
  if(!['fr','slow','uk','us'].includes(a))return;
  stop();last=w.id;
  return system(w,a==='us'?'slow':a,seq)
 }
 if(!langs[a])return;
 stop();const n=seq,k=w.lemma.toLowerCase();last=w.id;
 const fallback=()=>system(w,a,n);
 root.speechSynthesis?.getVoices();
 let rec=cache.get(k);
 if(!rec&&remoteFails<2&&root.navigator?.onLine!==false&&root.fetch){
  const controller=lookup=new AbortController(),timer=setTimeout(()=>controller.abort(),2100);
  status(w.id,'正在查找'+label(a)+'录音…');
  try{
   const res=await root.fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(k),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(res.ok){rec=recordings(await res.json());cache.set(k,rec);remoteFails=0}
   else if(res.status===404){cache.set(k,{});remoteFails=0}
   else if(seq===n)remoteFails++
  }catch{if(seq===n)remoteFails++}finally{clearTimeout(timer);if(lookup===controller)lookup=null}
 }
 if(n!==seq)return;
 if(!rec?.[a]||!root.Audio)return fallback();
 let timer,failed=false;
 const media=audio=new Audio();
 const fail=()=>{if(failed||seq!==n)return;failed=true;clearTimeout(timer);media.pause();root.FogArt?.voice?.(false);if(rec)delete rec[a];remoteFails++;fallback()};
 media.onplaying=()=>{clearTimeout(timer);if(seq!==n||failed)media.pause();else{remoteFails=0;root.FogArt?.voice?.(true);status(w.id,label(a)+' · 词典录音')}};
 media.onended=()=>{if(seq===n&&!failed)root.FogArt?.voice?.(false)};
 media.onerror=fail;media.src=rec[a];timer=setTimeout(fail,3200);
 try{await media.play()}catch{fail()}
}
function quickButton(w,a){
 if(!w)return '';
 const fr=w.lang==='fr',mode=fr?(['fr','slow'].includes(a)?a:'fr'):(['uk','us'].includes(a)?a:'us');
 const desc=fr?(mode==='slow'?'法语慢读':'法语朗读'):label(mode)+'发音';
 return '<button type="button" class="voiceQuick" data-act="voice:'+mode+':'+w.id+'" title="'+desc+'" aria-label="'+desc+' '+w.lemma+'"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 8h4l4-4v12l-4-4H2zM13 7q3 3 0 6M16 4q6 6 0 12"/></svg></button>'
}
function buttons(w){
 if(!w)return '';
 const fr=w.lang==='fr';
 const btn=(a,name)=>{
  const desc=fr?'法语'+name:name+'发音';
  const help=fr?'使用系统法语语音':'优先使用在线词典，失败时尝试系统语音';
  return '<button type="button" data-act="voice:'+a+':'+w.id+'" title="'+desc+' · '+help+'" aria-label="'+desc+' '+w.lemma+'"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h4l4-4v12l-4-4H2zM13 7q3 3 0 6M16 4q6 6 0 12"/></svg>'+name+'</button>'
 };
 const controls=fr?btn('fr','朗读')+btn('slow','慢读'):btn('uk','英')+btn('us','美')+'<a href="'+url(w)+'" target="_blank" rel="noopener noreferrer" title="在剑桥词典打开英美发音页">词典 ↗</a>';
 return '<span class="voiceTools">'+controls+'<small aria-live="polite" data-voice-note="'+w.id+'"></small></span>'
}
root.FogVoice={speak,buttons,quickButton,stop,recordings};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜同步两面夹击的群攻、分击与溅射计数说明。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.12.0 整合全景试算名册，保留原稿来源，按主程序存档核算实际支出。
(function(root){
'use strict';
// 署名：Codex（OpenAI）｜2026-12-25｜八设施永久节点、出发服务及四类免费档案。与游戏存档隔离。
// 署名：Codex（OpenAI）｜2026-12-25｜补充三敌组合限制、旧港换路条件和委托出发目标。
const houses=[
 ['剑术馆','战技','双刃旗挂在整备台，训练木桩多出一道可更换的刀痕。','#ffb283','sword'],
 ['守灯所','守备','门前的玻璃灯亮起，灯架上逐渐挂满大小不同的盾。','#93dcff','shield'],
 ['驿站','远行','邮袋堆上马车，系好路标的驿卒在支路招手。','#88d9ba','sign'],
 ['旧物柜','遗物','抽屉依次拉开，柜顶展示最近点亮的遗物轮廓。','#d1b2ff','box'],
 ['测绘室','地图','桌面铺开群系手绘图，墙上别着最近一次远征的路线。','#efd28a','map'],
 ['探险书屋','词汇','书架按群系分层，每收齐一组实物词卡就添一本图册。','#94e3e8','book'],
 ['猎人营地','遭遇','训练桩旁挂起手绘怪物足迹和上次遇见的招式牌。','#ffaaa0','eye'],
 ['流动商行','交易','空货架陆续摆上样品，出发前可查看这次预约的商单。','#d1db90','bag']
];
const table=[
[
['潮汐','整备台','学会后替换 F3。花 3 能，对多目标各打 16，单体打 26。与过载一样不可连续使用。'],
['短剑打磨','出发','每级轻击 +1。裸装 8 → 9 → 10，汲取也受益。'],
['汲取','整备台','替换 F1，轻击伤害 −2，实际伤到生命回 1，每战至多回 5。'],
['退潮刃','巡游工匠','开放武器图纸。轻击或汲取刚好用尽充能时，主目标伤害 +4。'],
['早班教练','第 1 格完成后','提前使用第 3 格的学习机会。可先拿一种战技，代价是还没见到后两箱的装备。没有学就保留原台。'],
['留白手册','第 3 格整备台','可带走尚未使用的手册，到第 6 格首领门外才决定学什么。期间不能使用这次学习机会。'],
['试刀木桩','首个普通守卫战前','用该守卫的生命、护甲和自己当前装备试演三次出招。木桩不出题，不消耗资源，也不泄露实际首招。'],
['换招契约','第 6 格胜利后','可忘掉第 3 格学会的手册，从解锁清单另学一本。已遗忘的技能可在第 9 格重新学习。'],
['分潮式','整备台','增列 F3 分潮。耗 3 能，主目标 21、另一名最高血敌人 10。单敌不补副击。与潮汐和过载互斥。'],
['穿甲式','整备台','增列 F3 贯穿。耗 3 能，单体打 23，此击忽略护甲，不清甲。放弃过载的高充能爆发。'],
['双刃练习','整备台','增列 F1 双切。花 1 能，将轻击总伤害按主目标六成向上取整、余量给次目标。无次目标时余量损失。'],
['背水式','整备台','增列 F1 背水。轻击 +3，命中后自己扣 2 生命，扣后会归零时禁用。每战限强化两次，此后恢复普通轻击。']
],
[
['回声盾','整备台','替换 F2，2 能，24 盾持续 2.5 秒。每面盾首次完整挡住伤害返 1 能。'],
['医疗舱','出发','每级最大生命 +5 并满血出发。100 → 115，机关答错依旧扣最大生命的 4%。'],
['薄壳','整备台','替换 F2，1 能，21 盾持续 1.2 秒。潮壳甲等基础盾专属词条不作用于薄壳。'],
['空壳衣','巡游工匠','开放防具图纸。有伤害的敌招将盾打空后，下次轻击 +6，不叠层，每战最多两次。'],
['应急绷带','首次休息','可放弃一处尚未使用的野外营火，将原本 12 点回复打包成一份战外可用的 9 点绷带。'],
['备用灯油','第 6 格门外','可用一张换货券换一份战外回复 12 的灯油。只在第一幕领取，当局结束失效。'],
['矮墙盾','整备台','增列 F2 矮墙。耗 1 能，10 盾持续 5 秒。适合长拼写，面对重击需要另想办法。'],
['分段盾','整备台','增列 F2 双层盾。耗 2 能，3 秒内前两次有伤敌招各挡至多 13。未用容量不流入第二层。'],
['缓释急救','整备台','增列 F4 缓释。耗 2 能，立即回 10，之后两次答对各回 6。每战一次，离战未触发部分作废。'],
['微量急救','整备台','增列 F4 小瓶。每战两次，每次 1 能回 8。消耗原急救栏，不能搭配基础急救。'],
['换盾支架','第 6 格门外','若本局已学一面替代盾，可用另一面已解锁盾永久换掉它。只改本局 F2，不多占一次学习。'],
['护送伤员','第 2 格主线后','护送伤员到第 5 格。期间不能用金币补血，可随时放弃。成功后可回 18 生命或领 1 券。']
],
[
['岔路货栈','每幕首次完成支路','从早于上一格的旧区开出普通新格并完成主线，任选 12 金或 1 张换货券。'],
['补给线','出发','每级初始金币 +6，最多 +18。收藏家仍少带 6 金。'],
['外文货签','岔路货栈','领完补给可读一张英文货签，认对货箱额外得 6 金。独立可选委托，可跳过，错了给释义。'],
['雾中眼','巡游工匠','开放饰品图纸。接战锁定后显示题池旧错词数，首次答对其中一词延后当前敌招 1.5 秒。'],
['邮差接力','首座岔路货栈','可不取货栈补给，把信送回起始营地领 18 金。交信前可回原货栈取消。'],
['两岸联运','第二座岔路货栈','第一幕寄存该幕货栈补给。第二幕再次开支路可取寄存物并多领 1 券，未到达可在原处取回本金。'],
['直路车队','第 3 格完成后','若前三格由前一格连续开出且形成直线，可选接一辆车。送抵第 5 格且期间没有快行，取 12 金。'],
['回环路牌','形成第一处闭环','新开普通格同时邻接两个已通旧区，完成其主线后，可在原侧或另一侧各领 6 金。每侧限一次。'],
['轻装信使','第一次驱雾前','封存 10 金。接连完成两个非首领探索任务再开封可得 16 金，提前开封只退还本金。'],
['寻访向导','第一次到达指定群系','完成本局指定群系的非首领任务后，地图标出一处未用现场补给的种类。无补给时下个普通格再查一次。'],
['拆单邮票','第一座岔路货栈','可将 12 金换成 7 金和半张券。第二幕再选一次相同方案才能凑出 1 券，单半张无效。'],
['封缄快件','第 1 格至第 5 格','选择一封有英文收件线索的信。第 5 格前送到对应的营火、补给车或晶塔，取 1 券。若目标未出现，可在第 5 格交给临时驿卒。']
],
[
['旧物柜','首箱','可将第一件遗物候选换成盐扣或褪色工牌。保留普通装备和钱袋，整箱仍取一项。'],
['遗物工坊','出发','每级换货券 +1，最多 +3。勘探员自带的 1 张另外计算。'],
['精密抽屉','首箱','旧物柜允许指定雨水瓶或报时器，均占 2 格。仍只能领取一件。'],
['双语书签','巡游工匠','开放两格遗物图纸。每战两种互译各对一次，回复 2 / 3 / 4 点生命。只在装入时生效。'],
['小件寄存','首个普通箱','暂存一件未选的 1–2 格遗物。下一个普通箱可用它替换原第一候选，到期清空，不能多领。'],
['大件寻访','出发定档','指定 6 格或 9 格。第 4 格箱第一件遗物优先展示当局池该档未得物。若已齐则按原规则。'],
['轮廓抄本','每幕第一张换货券','消耗前可先看新候选的轮廓和格数，不展示名字。取消后不能通过开关面板换预览。'],
['异形换签','首次重抽','可要求新候选与上一件占格数不同。找不到合适物品时不扣券，可改用普通重抽。'],
['端点寄送','首个直印或弯印','下一个未开普通箱可指定当局池中一件未收集的 1 格遗物替换第一候选。已齐则自动取消。'],
['角位打样','首个弯印','在下一个普通箱比较至多两件未持有的当局遗物。只列能在当前布局直接点亮弯印中心的物品，仍占原遗物位。'],
['备用箱互换','第 6 格门外','可交回一件未装入的遗物，换当局池同档未拥有的一件。原件重新可抽，现有摆放不改。'],
['压箱合同','首箱','可标记当局池一件 3 格或 4 格遗物，留到第 7 格必定作为候选。此前可正常抽到，若已领取则解除标记。']
],
[
['地形沙盘','驱雾预览','在同一张小地图上预演不同墙口生成的第三格印记方向。只读几何，不更改已给出的候选。'],
['旧路图针','地图','可给两处尚未领取的可见补给加个人标记。离开区块后保留，实际领取时自动清掉。'],
['测绘委托','哨站地图桌','开放自选调查。出发前标一处目标群系，出现时在候选卡和地图上提示。标记本身不改变抽取。'],
['浮雕沙盘','回营','保存最近三条完整路线，比较哪一格改变了路线印。可将一条路线制成桌面沙盘，下次出发时作参考。'],
['潮线追踪','前三次驱雾','指定一个群系。若前两次候选均未出现，第 3 格把一张探索卡改成目标群系。已有目标时保留原三张。'],
['逆向踏查','第 7 格驱雾','可将第一幕完成过的一种群系带到第二幕首张探索卡。只改一张，不重复已有群系。'],
['风向旗','首次驱雾','允许交换当轮一个守卫和一个探索槽的任务类型，群系保留，任务和对应敌人重算。确认前可撤销。'],
['轮值日','第 4 格驱雾','为一张探索卡增加自愿护送目标。主线后在本区完成一次巡逻战得 10 金。无巡逻时改为回起点交信。'],
['雾核探针','第 1–5 格','首次检测到污染时，提前显示当前墙口的污染类型。第一幕无污染时改为标记第 5 格一处现场补给。'],
['相邻调查','第 5 格驱雾前','可在已开格中任选一处，查看它各个未开方向本次会产生的污染和印记。必须亲自到达边缘才可驱散。'],
['拓片修复','第 3、6 格印记','把其中一次的下一战临时奖励封存到首领门外。只存一份，启用时替换当前临时奖励，保留印记方向。'],
['散印回收','首次得到散印','可放弃本次散印赠送的下一战 1 能，换 1 张换货券。散印本身仍可摆放，重复印记原奖励照发。']
],
[
['标本书架','回营','开启实物词卡展示墙。回看本局词语出现的位置与场景，复习、错词和学习记录从新档就免费可用。'],
['朗读角','书屋','可按同一主题排列三张词卡，连成一条图文短句。玩家可揭示双语释义，不提供自动发音或战斗提示。'],
['通信桌','回营','开放跨局通信。一封短笺把上次实物词放进新语境，读完得到回信插画。只用已审校文本，可跳过。'],
['故事装订','书屋','选三张已有实物卡和一封回信装成图册，书架展示封面和实际取得的地点。不要求词库换级。'],
['港口分拣','首个普通区主线后','邮差提供一单按英文标签分类的货物，例为 fragile、dry、cold。正确多得 6 金。'],
['临时译员','第 2、5 格','先读一条英文送货说明，在第 5 格选择收件人。答对取 1 券，答错显示原文和图示。'],
['图中寻物','第一幕首次进新区','从本区可见物中标定一个英文目标，例如 lantern。找到后选对应图标得 6 金，不代开机关。'],
['换境重逢','第 7 格','将本局实物词换一条已审校语境再认一次，答对可领 1 券。没有交集时现场发示例卡。'],
['双向账单','第 3 格完成后','读一张英文账单，再选对应英文回执。两步答对得 10 金，只对一步得 4 金。'],
['拼字招牌','第 6 格门外','给营地招牌补一个英语单词，可看中文或用首字母提示。独立首答成功得 1 券，使用提示只记练习。'],
['口袋词签','首箱领取后','把刚收下的物品做成图文卡。下一区按英文说明识别用途，首答正确得 6 金。缺物品译文时用钱袋示例。'],
['回信改写','第 9 格后','读一封来自上一幕的便条，选择同义改写。正确可在回营图册烫金并领 8 金。']
],
[
['足迹板','营地','陈列亲自见过的怪物活动痕迹和遭遇地点。已有怪物、普通试炼和图鉴查看不设解锁门槛。'],
['战斗沙漏','回营','保留上次战斗的招式时间线，可对照举盾、命中、延误与过期。回放不计战绩。'],
['组合演练','试炼场','通过足迹板挑两种已见普通怪组成练习阵容。沿用合并词池与独立血条，无掉落。'],
['旧战重演','试炼场','用上次首领战的初始快照练习同一招式序列，沿用试炼场技能搭配。不触碰正式战斗进度。'],
['独行标记','一场巡逻战前','指定一只非主线巡逻怪单独接战，本场不引来支援。其余怪留在原地，污染区仍需清场。'],
['合围哨','一场非首领战前','可额外邀请一只邻近巡逻怪，合计不超过三敌。仅限允许的怪物组合。沿用携装标记，不复制战果或污染收益。'],
['擒首悬赏','首个守卫战','接受悬赏后，在有支援的战斗中先击败守卫再获胜，额外得 10 金。若没有支援，机会顺延。'],
['清场委托','首个有两只巡逻的普通区','选择清理该区全部巡逻怪，返 1 券。可分开打，按实体去重，完成主线仍可直接离开。'],
['招式采样','首次遭遇一种普通怪','可等它完成一次攻击再获胜，回营留招式拓片并得 6 金。提前击败则顺延到下一物种。'],
['无伤记录','首个普通守卫','选择连续两场守卫战都不受敌招伤害，成功返 1 券。错题照常扣血，主动放弃不另罚。'],
['拆甲笔记','首次面对护甲','用截频主动清空有甲目标并赢下战斗，领 8 金。未生成护甲时第 9 格可改接一次截频延时任务。'],
['两面夹击','一场多目标战','在多目标战中命中每名敌人至少一次并获胜，得 10 金。群攻、分击和溅射也算，同一敌人只记一次。']
],
[
['巡商路引','第 5、11 格','在入口开放小摊。每幕可花 12 金购一张换货券或跳过。原有背包花 14 金补血独立保留。'],
['回购台','巡商小摊','可卖一件未穿戴的普通装备得 8 金。每幕一次，保留本局取得记录，卖出后不得重新掉落。'],
['易货秤','巡商小摊','增加用 1 券换 9 金的选择。和买券共享本幕一笔交易，不能原地循环获利。'],
['特约样品','巡商小摊','可用 24 金选购一件本局尚未取得的普通样品。只展示一件，沿用最初 12 件常规装备池，不碰首领和地区专精。'],
['跨幕寄售','第一幕巡商','寄存一件未穿戴普通装备。到第二幕巡商可取回，或交给商人换 15 金。替代该幕回购。'],
['急件箱','首个普通区','可先借一张换货券，下一次主任务奖励扣 10 金。在第一个主任务完成前决定，弃局不转嫁债务。'],
['散钱袋','首次选择旧钱袋','可将原来的 20 金改领 9 金和 1 券，整箱仍取一项。'],
['定金订单','首次选择旧钱袋','可把钱袋寄给第一幕巡商，换一张价值 25 金的单次商店抵扣凭证。不找零，不可折现。'],
['行军药箱','巡商小摊','增加一种便携药。花 16 金，战外主动用一次回 22。和其他购买共用本幕一笔交易。'],
['修补摊','巡商小摊','可付 12 金保养一件已穿防具，下场首次举盾多 4 盾。开战前换下则不生效，保养次数不退。'],
['工匠预订','第 4 格巡游工匠','可以先付 6 金保留某张已解锁图纸，在第 6 格门外再付 12 金取货。占第一幕打造名额，取消退定金。'],
['拆件抵价','首次见巡游工匠','可上交一件未穿戴普通装备抵 10 金。仍花 8 金打造，原物锁定取得记录。没有可用图纸时出发前提示。']
]
];
const regions=[
 ['雨杉林','听雨钟楼','按记录敲准音序并领走隐藏补给','从旧区岔出一条路，完成雨杉林主线','branch','树枝'],
 ['盐潮滩','双闸晒盐场','打开双闸，领取沉船补给','走西闸路线完成潮标后再开东闸','anchor','锚'],
 ['赤陶坡','双口龙窑','走东壁并取得隐藏补给','在另一局完成西壁安全路线','brick','砖'],
 ['灯芯泽','四盏引灯廊','满足灯阵的隐藏条件并领取补给','一次完成灯阵并保留至少一张换货券','lantern','提灯'],
 ['风车原','双帆引风站','先通北风，再转东风领隐藏补给','从风车原的东边驱雾并完成新格主线','wind','风'],
 ['旧港','双轨吊装场','按照货运单找到正确仓库并实际领货','把旧港作为开新支路的旧区，完成新格主线','crate','货箱'],
 ['晶辉洞','三棱采光井','完成主光序，再反转并领取密室补给','在晶辉洞完成主线后点亮一枚直印或弯印','mirror','镜子'],
 ['灰烬炉','余压泵房','压力达标后冷却，领走密室补给','先领隐藏补给再去挑战任一首领并获胜','valve','阀门']
];
const crew=[
 ['勘探员','岑野','用换货券改选并拿走新候选','同一局在两幕分别用券并收下不同遗物'],
 ['守灯员','阿烛','完整挡住一次有伤害的敌招','用基础盾或替代盾完整挡住一次首领重击'],
 ['收藏家','栗子','在展开额外遗物候选的箱中拿取遗物','同一局两幕都取走额外候选栏里的遗物'],
 ['探路员','岚枝','用改道后的路线完成一次主线','同局两次改道，分别完成守卫与探索任务'],
 ['抄写员','墨禾','用落笔强化一次攻击并获胜','同局分别通过连对和拼写触发落笔并命中'],
 ['修械工','铜豆','带着接通端点的强印获胜','同一局用两端不同遗物的并联方案各赢一战'],
 ['观察员','望舒','预习后独立答对前两词','在三种不同群系里分别首答答对预习的两个词'],
 ['验货员','满仓','使用一次整箱签收','一局两幕都完成整箱签收并击败双生风隼']
];
const arcs=[
 ['邮路复通','回起点向另一边开雾，并完成这个新格','在旧港取得正确货仓的隐藏补给，再从旧港开支路并完成','一局内完成两条从不同旧区开出的支路并击败铁闸蟹','货栈长桌'],
 ['引水入林','在雨杉林完成一次探索主线','开启盐潮滩的沉船补给后再回到起始营地','同一局在两种群系拿到隐藏补给，且拿到首领胜利','双闸喷泉'],
 ['灯塔重燃','在灯芯泽解开联动灯阵','在晶辉洞完成反光序并领到奖励','以点亮的直印或弯印击败双生风隼','旋转灯塔'],
 ['最后的信','获得任意两本群系词册','一局内完成两种群系的探索主线并通过第一幕','选同一队员，从开局到双生风隼胜利，使用过的预约服务不超过一项','归航旗']
];
const goals=[
 ['群系陈列',regions.flatMap(([zone,model,secret,route])=>[
   [zone+' · 踏勘','完成该群系的一次非首领主任务',model+'底座'],
   [zone+' · 秘密',secret,model+'主体'],
   [zone+' · 重访',route,model+'灯光']
 ])],
 ['队员名册',crew.flatMap(([job,name,one,two])=>[
   [name+' · 首行','用'+job+'完成任意三个普通格，可跨局','专属行李牌'],
   [name+' · 拿手',one,'专属篝火动作'],
   [name+' · 远行',two,'队员纪念插画']
 ])],
 ['群系词册',regions.map(([zone,model,secret,route,en,zh])=>[zone+' · '+en,'在该群系独立首答答对 5 个不同义项。换一种题型，在另一次冒险或到期复习中再答对其中 2 个。示例词 '+en+'（'+zh+'）仅示意。',zone+'图文词册'])],
 ['跨局远征',arcs.flatMap(([title,a,b,c,prize])=>[a,b,c].map((task,i)=>[title+' · 第'+(i+1)+'章',task+'。同一系列按章完成，每次回营最多推进一章。',i===2?prize:['线路草图','制作材料'][i]]))]
];
const prior=[0,1,1,3,1,5,1,7,3,9,4,11];
const cost=[16,24,32,64,24,48,24,48,24,48,24,48];
const oldPrices=[[85,175],[60,120,200],[50,100,180],[80,160,240]];
const legacy=[['tide','blade','drain','ebb'],['echo','infirmary','thin','husk'],['depot','supply','label','lens'],['locker','workshop','drawer','leaf']];
const code=(h,i)=>'ABCDEFGH'[h]+String(i+1).padStart(2,'0');
const nodes=table.flatMap((group,h)=>group.map(([name,where,effect],i)=>({
 id:code(h,i),name,where,effect,h,i,service:i>=4,parent:prior[i]?code(h,prior[i]-1):null,legacy:legacy[h]?.[i]||null,
 prices:i===1&&h<4?oldPrices[h]:[cost[i]]
})));
const dict=Object.fromEntries(nodes.map(n=>[n.id,n]));
function pathFor(id,r){
 const n=dict[id];
 if(!n||r[id]>=n.prices.length)return [];
 return [...(n.parent&&!r[n.parent]?pathFor(n.parent,r):[]),id]
}
const priceFor=(ids,r)=>ids.reduce((s,id)=>s+dict[id].prices[r[id]||0],0);
const routes=[
 ['稳过铁闸蟹',['B05','A05'],'先在第 1 格完成后学习回声盾，途中把不用的营火打包。等落锚还剩 2 秒再举盾。',['B01']],
 ['旧港送信',['E05','F05'],'指定旧港，优先走探索卡。若只见守卫卡也可选。先出港完成下一格，再回到旧港另开一条支路。',['C01','C03']],
 ['争取强印',['D09','E05'],'指定想去的群系，提前规划第三格印记，再寻找能放下的单格端点。',['D03']],
 ['集火与分击',['G06','A09'],'第 3 格学分潮，再用合围哨引来额外巡逻怪，比较集中攻击和分击清场。',[]],
 ['轻装经商',['C09','H07'],'把起始钱袋换成金币和券，封存 10 金后连做两次探索任务。',['C02']],
 ['换境识词',['F08','E06'],'选一处有实物词的群系，第二幕返回该主题，尝试在另一句里认出同一义项。',[]]
];

root.FogStationData={houses,regions,crew,arcs,goals,nodes,dict,code,pathFor,priceFor,routes};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜法术战报读取实际效果，按现行研习接口预览读灯带来的掉率。
// 署名：Codex（OpenAI）｜2026-12-27｜书屋每日目标赠新局换货券，按点灯和冒险进度展示设施与预约。
// 署名：Codex（OpenAI）｜2026-12-26｜法语冒险接入八类书屋委托、八组群系词卡与回信，按本局用书切换提示。
// 署名：Codex（OpenAI）｜2026-12-25｜灯树新增技能传承分支，永久扩充新冒险的技能书池，累计晶砂开销。
// 署名：Codex（OpenAI）｜2026-12-25｜零号哨站八处设施的永久解锁、预约、远征档案和书屋事件。
(function(root){
'use strict';
const {houses,regions,crew,goals,nodes,dict,code,pathFor,priceFor,routes}=root.FogStationData;
const icons=['sword','shield','gate','chest','compass','book','trace','bag'];
const jobs=['scout','keeper','collector','ranger','scribe','mechanic','watcher','purser'];

const clone=obj=>JSON.parse(JSON.stringify(obj));
const uniq=(xs,x)=>{if(!xs.includes(x))xs.push(x)};
const paidRank=n=>n.h<4&&n.i===1;
const scrollPrices=Object.freeze([40,90,150]);
const tierOf=p=>Number.isInteger(p.scrollTier)&&p.scrollTier>=0&&p.scrollTier<=scrollPrices.length?p.scrollTier:0;
const scrollCost=p=>scrollPrices.slice(0,tierOf(p)).reduce((sum,cost)=>sum+cost,0);
const pickOK=(id,ranks)=>dict[id]?.service&&ranks[id]&&(!['H11','H12'].includes(id)||[0,1,2,3].some(h=>ranks[code(h,3)]));
const plan=(p,ranks)=>{
 const picks=[];
 for(const id of Array.isArray(p.picks)?p.picks:[]){
  if(picks.length>=2)break;
  if(pickOK(id,ranks)&&!picks.some(k=>dict[k].h===dict[id].h))picks.push(id)
 }
 return {picks,target:Number.isInteger(p.target)&&regions[p.target]?p.target:5,size:p.size===9?9:6}
};
function init(profile){
 const upgrades=profile.upgrades??={},p=profile.station??={};
 // 只在第一次迁移时辨认旧档，避免新档保存回营后被当成旧档。
 if(!profile.onboarding||typeof profile.onboarding!=='object'||Array.isArray(profile.onboarding)){
  const r=profile.run;
  profile.onboarding={stationLegacy:!!(r&&!r.training&&!r.induction)||Object.keys(profile.ledger||{}).length>0}
 }
 p.ranks??={};p.gifts??={};p.records??={};
 p.scrollTier=tierOf(p);
 for(const n of nodes){
  const legacy=paidRank(n),i=n.id;
  const level=legacy?upgrades[n.legacy]:(p.ranks[i]??p.ranks[n.legacy]);
  const rank=Math.min(n.prices.length,Math.max(0,Math.floor(Number(level)||0)));
  if(rank)p.ranks[i]=rank;else delete p.ranks[i];
  if(legacy){
   upgrades[n.legacy]=rank;
   // 旧版的四条独立升级线已付费。相应的首个设施免扣晶砂。
   if(rank&&!p.ranks[n.parent])p.ranks[n.parent]=p.gifts[n.parent]=1
  }
 }
 Object.assign(p,plan(p,p.ranks));
 p.presets=Array.from({length:3},(_,i)=>p.presets?.[i]?plan(p.presets[i],p.ranks):null);
 p.used??={};p.traces??={};p.words??={};p.cards??={};p.paths??=[];p.members??={};
 return p
}
const current=p=>p.station?.records&&p.onboarding?p.station:init(p);
// 只影响入口和陈列，不改节点、购买路径、价格和冒险快照。
function visibility(profile,expanded=false){
 const p=current(profile),o=profile.onboarding;
 const all=expanded||o.showAll===true,lit=nodes.some(n=>p.ranks[n.id]);
 const services=all||o.stationLegacy===true||!!(o.settled&&o.boss6)||nodes.some(n=>n.service&&p.ranks[n.id]);
 const facilities=all||lit?houses.length:4;
 return {facilities,perHouse:facilities===4||!services?4:12,services}
}
// 与书屋相同的本地自然日和单册新词口径。预览只读，发券和领取日随新局一起保存。
function dailyGift(profile,now=new Date()){
 const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
 const last=profile.station?.studyGiftDay,s=profile.study,logs=s?.logs?.[day];
 const claimed=Number.isSafeInteger(last)&&last>=day;
 let ready=false;
 if(!claimed&&logs&&[5,10,20,30,50].includes(s.goal)){
  for(let band=1;band<(root.FogWordBooks?.length??9);band++){
   const n=logs[band]?.fresh;
   if(Number.isSafeInteger(n)&&n>=s.goal){ready=true;break}
  }
 }
 return {day,ready,claimed}
}
const spent=profile=>{
 const p=current(profile);
 return nodes.reduce((s,n)=>s+(paidRank(n)||p.gifts[n.id]?0:n.prices.slice(0,p.ranks[n.id]||0).reduce((a,b)=>a+b,0)),scrollCost(p))
};
const balance=profile=>{
 const p=current(profile);
 const extra=nodes.reduce((s,n)=>s+(paidRank(n)?n.prices.slice(0,p.ranks[n.id]||0).reduce((a,b)=>a+b,0):0),0);
 return Math.max(0,Object.values(profile.ledger||{}).reduce((sum,x)=>sum+(Number(x)||0),0)-spent(profile)-extra)
};
function unlockScroll(profile,tier){
 const p=current(profile);
 if(tier!==tierOf(p)+1||tier>scrollPrices.length||balance(profile)<scrollPrices[tier-1])return false;
 p.scrollTier=tier;
 return true
}
function buy(profile,id){
 const p=current(profile),n=dict[id];
 if(!n?.prices)return false;
 const path=pathFor(id,p.ranks);
 if(!path.length||priceFor(path,p.ranks)>balance(profile))return false;
 for(const k of path){
  const next=p.ranks[k]=(p.ranks[k]||0)+1;
  if(paidRank(dict[k]))profile.upgrades[dict[k].legacy]=next
 }
 return true
}
function reserve(profile,id){
 const p=current(profile);
 if(!pickOK(id,p.ranks))return false;
 if(p.picks.includes(id)){p.picks=p.picks.filter(k=>k!==id);return true}
 const picks=p.picks.filter(k=>dict[k].h!==dict[id].h);
 if(picks.length>1)return false;
 p.picks=[...picks,id];return true
}
function start(profile,r){
 if(!r||r.training||r.station)return;
 const p=current(profile);
 r.station={...plan(p,p.ranks),ranks:{...p.ranks},kit:{},used:{},log:{},sandbox:p.sandbox?clone(p.sandbox):null};
 if(r.induction||r.ascent?.trial||r.done||r.battle||r.pos!==0||r.tiles?.length>1)return;
 const gift=dailyGift(profile);
 if(gift.ready){
  r.rerolls=(r.rerolls??0)+1;
  p.studyGiftDay=gift.day
 }
}
function has(r,id){
 const s=r?.station,n=dict[id];
 return !!(s&&n&&(n.service?s.picks?.includes(id):s.ranks?.[id]))
}
function used(r,id){
 if(!r?.training&&has(r,id)&&dict[id].service)(r.station.used??={})[id]=true
}
const official=r=>r?.station&&!r.training;
const unlock=(p,i)=>{if(!p.records[i])p.records[i]=true};
const note=(s,i)=>{s.log.flags??={};s.log.flags[i]=true};
const role=(r,n)=>24+jobs.indexOf(r.job)*3+n;
const mark=(profile,r,n)=>{if(jobs.includes(r.job))unlock(current(profile),role(r,n))};
const count=(obj)=>Object.keys(obj||{}).length;
const ordinary=i=>i>0&&i%6!==0;
const boss=b=>b&&['boss','hawks','furnaceLord','clockmaker','whale'].includes(b.enemy);
function begin(profile,r){
 if(!official(r)||!r.battle)return;
 const b=r.battle,p=current(profile),s=r.station,l=s.log;
 const biome=r.tiles[r.pos].biome;
 for(const e of b.foes)uniq(p.traces[e.kind]??=[],biome);
 if(boss(b)&&has(r,'G04'))p.replay={...clone(b),initialHp:r.hp,initialMaxHp:r.maxHp,band:r.band};
 if(has(r,'G02'))p.timeline={name:b.enemy,biome,events:[]};
 l.preview=true;l.inkSource='';l.inkPending='';l.inkHit='';l.shieldEnd=0;
 if(has(r,'G02'))stamp(profile,r,'开战')
}
function stamp(profile,r,text,time=r.battle?.elapsed){
 const p=current(profile);
 if(!has(r,'G02')||!p.timeline||!Number.isFinite(time))return;
 const e=p.timeline.events;
 if(e.length>=64)e.shift();
 e.push([Math.round(time*10)/10,text])
}
function shieldTime(profile,r){
 const l=r.station.log,b=r.battle;
 if(b?.guard>0){l.shieldEnd=b.elapsed+b.guard;return}
 if(l.shieldEnd&&b&&b.elapsed>=l.shieldEnd-.001){
  stamp(profile,r,'护盾到期',l.shieldEnd);l.shieldEnd=0
 }
}
function tick(profile,r,changes){
 if(!official(r))return;
 shieldTime(profile,r);
 for(const {move,blocked,loss} of changes){
  if(r.job==='keeper'&&blocked>0&&blocked>=move.damage){
   mark(profile,r,1);
   if(boss(r.battle)&&(move.name==='落锚'||r.battle.enemy==='hawks'&&r.battle.foes.some(e=>e.hp<=0)))mark(profile,r,2)
  }
  if(!r.battle.guard)r.station.log.shieldEnd=0;
  stamp(profile,r,move.name+(blocked?' · 格挡 '+blocked:'')+(loss?' · 受伤 '+loss:''))
 }
}
function cast(profile,r,k,move,name){
 if(!official(r)||!move||!r.battle)return;
 const b=r.battle,l=r.station.log;
 shieldTime(profile,r);
 if(!b.guard)l.shieldEnd=0;
 const effect=move.spell?move.note:k===4?'延时 '+move.amount+' 秒':move.amount;
 stamp(profile,r,(name||'技能')+' · '+effect);
 if(!move.spell&&(k===0||k===2)&&b.inkUsed&&l.inkPending){
  l.inkHit=l.inkPending;l.inkPending='';
  const hits=l.inkMethods??=[];uniq(hits,l.inkHit);
  if(r.job==='scribe'&&hits.length>=2)mark(profile,r,2)
 }
}
function loot(r,id){
 if(!official(r))return;
 const t=r.tiles[r.pos],l=r.station.log,act=Math.max(1,Math.ceil(r.pos/6));
 if(!t?.offer||!t.offer.includes(id))return;
 if(!r.pos&&has(r,'F11'))(r.station.libraryJob??={}).pocket=root.RELICS?.[id]?'relic':root.FogGear?.items[id]?'gear':'purse';
 if(!root.RELICS?.[id])return;
 if(r.job==='scout'&&t.reroll>0){
  const a=l.rerolls??={};
  (a[act]??=[]).push(id);note(r.station,role(r,1));
  if(a[1]&&a[2]&&a[1].some(x=>a[2].some(y=>x!==y)))note(r.station,role(r,2))
 }
 if(r.job==='collector'&&t.offer.length===4){
  note(r.station,role(r,1));
  if(t.offer[1]===id){
   (l.extra??={})[act]=true;
   if(l.extra[1]&&l.extra[2])note(r.station,role(r,2))
  }
 }
}
const progress=words=>[count(words),Object.values(words||{}).filter(x=>x.again).length];
function checkWords(p,z){
 if(p.records[48+z])return;
 const [a,b]=progress(p.words[z]);if(a>=5&&b>=2)unlock(p,48+z)
}
function review(profile,id,mode){
 const p=current(profile);
 for(const z of Object.keys(p.words)){
  const rec=p.words[z][id];
  if(!rec||rec.mode===mode||rec.again)continue;
  rec.again=true;checkWords(p,+z)
 }
}
function answer(profile,r,ans){
 if(!official(r)||!ans?.id)return;
 const b=r.battle,s=r.station,p=current(profile),l=s.log,z=r.tiles[r.pos]?.biome;
 if(b){
  if(r.job==='watcher'&&b.n<=2){
   if(!ans.ok)l.preview=false;
   if(b.n===2&&l.preview){
    mark(profile,r,1);
    uniq(l.previewZones??=[],z);
    if(l.previewZones.length>=3)mark(profile,r,2)
   }
  }
  if(r.job==='scribe'&&ans.ok&&b.inkReady&&!l.inkPending)l.inkPending=ans.mode==='C'?'spell':'chain'
 }
 if(!r.pos||!regions[z])return;
 const key=z+'-'+ans.id;
 if((l.answered??={})[key])return;
 l.answered[key]=true;
 if(!ans.ok||p.records[48+z])return;
 const words=p.words[z]??={},prior=words[ans.id];
 if(prior){
  if(prior.seed!==r.seed&&prior.mode!==ans.mode)prior.again=true
 }else words[ans.id]={seed:r.seed,mode:ans.mode};
 if(count(words)>=5)checkWords(p,z)
}

const englishCards=[
 ['branch','树枝','A tiny bell hangs from the branch.','小铃铛挂在树枝上。','The bird landed on a low branch.','鸟落在了一根低矮的树枝上。'],
 ['anchor','锚','We dropped the anchor before sunset.','我们在日落前抛了锚。','Pull up the anchor and set sail.','起锚，出发。'],
 ['brick','砖','One red brick was loose.','有一块红砖松了。','I found a key under a brick.','我在砖下找到了一把钥匙。'],
 ['lantern','提灯','A paper lantern lit the path.','一盏纸灯照亮了小路。','The keeper raised her lantern.','守灯员举起了提灯。'],
 ['wind','风','The wind turned the sails.','风吹动了帆。','A cold wind blew through the trees.','一阵冷风穿过树林。'],
 ['crate','货箱','The crate was marked with a blue seal.','货箱上有一枚蓝色封条。','We loaded the last crate onto the ship.','我们把最后一个货箱装上了船。'],
 ['mirror','镜子','The mirror caught the light.','镜子映出了亮光。','A silver mirror hung beside the door.','门旁挂着一面银镜。'],
 ['valve','阀门','Turn the valve to stop the steam.','转动阀门，截断蒸汽。','The mechanic replaced a broken valve.','修械工换了一个损坏的阀门。']
];
// 词卡按群系编号共用收集状态和译文。切换语言时重新读取卡面，不改动已领取的奖励。
const frenchCards=[
 ['branche','Une clochette est suspendue à la branche.','L’oiseau s’est posé sur une branche basse.'],
 ['ancre','Nous avons jeté l’ancre avant le coucher du soleil.','Levons l’ancre et partons.'],
 ['brique','Une brique rouge bougeait.','J’ai trouvé une clé sous une brique.'],
 ['lanterne','Une lanterne en papier éclairait le chemin.','La gardienne a levé sa lanterne.'],
 ['vent','Le vent faisait tourner les voiles.','Un vent froid traversait les arbres.'],
 ['caisse','La caisse portait un sceau bleu.','Nous avons chargé la dernière caisse sur le bateau.'],
 ['miroir','Le miroir reflétait la lumière.','Un miroir argenté était accroché près de la porte.'],
 ['vanne','Tournez la vanne pour couper la vapeur.','Le mécanicien a remplacé une vanne cassée.']
].map(([word,first,reply],i)=>{
 const [,zh,,meaning,,translation]=englishCards[i];
 return [word,zh,first,meaning,reply,translation]
});
const fieldCards=band=>band>=5?frenchCards:englishCards;
function success(t){
 const q=t.quest;
 return !!q?.secret&&(q.type!=='cargo'||!!q.points?.some(p=>p.kind==='warehouse'&&p.side===q.safe&&p.done))
}
function track(profile,r){
 if(!official(r)||!r.tiles?.length)return;
 const p=current(profile),s=r.station,l=s.log??={},b=r.battle;
 if(l.settled)return;
 if(b)shieldTime(profile,r);
 for(const id of Object.keys(s.used||{}))if(s.used[id]&&dict[id]?.service)p.used[id]=true;
 for(const i of Object.keys(l.flags||{}))unlock(p,+i);
 const cleared=[],branches=[],secrets=new Set(),explored=new Set();
 const win=b?.over==='win',crab=!!r.tiles[6]?.cleared,hawks=!!r.tiles[12]?.cleared;
 if(!r.induction&&!r.ascent?.trial){
  if(crab)profile.onboarding.boss6=true;
  if(r.done)profile.onboarding.settled=true
 }
 if(win&&r.job==='mechanic'&&b.strongSeal&&r.lit?.parallel){
  mark(profile,r,1);uniq(l.endpoints??=[],r.lit.parallel);
  if(l.endpoints.length>=2)mark(profile,r,2)
 }
 if(win&&r.job==='scribe'&&b.inkUsed)mark(profile,r,1);
 if(r.job==='purser'&&r.signed&&(r.signed[1]||r.signed[2])){
  mark(profile,r,1);if(r.signed[1]&&r.signed[2]&&hawks)mark(profile,r,2)
 }
 if(b?.over&&l.lastBattle!==b.seed){
  stamp(profile,r,win?'胜利':'败退');l.lastBattle=b.seed
 }
 for(let i=1;i<r.tiles.length;i++){
  if(!ordinary(i))continue;
  const t=r.tiles[i],z=t.biome,q=t.quest,from=r.tiles[t.from],branch=from&&t.from<i-1;
  if(success(t)){
   unlock(p,3*z+1);secrets.add(z);
   if(z===1&&r.pos===0)l.backFromTide=true;
   if(z===7&&win&&boss(b)&&l.furnaceBeforeBoss)unlock(p,23);
   if(z===7&&!b?.over)l.furnaceBeforeBoss=true;
   if(z===2)p.eastSeed??=r.seed;
   if(z===5)(l.cargoSecretAt??={})[i]??=r.tiles.length
  }
  if(!t.cleared)continue;
  cleared.push(i);unlock(p,3*z);
  if(q)explored.add(z);
  if(has(r,'F01')&&regions[z]){
   p.cards[z]??={seed:r.seed,step:i,zone:z};
   if(has(r,'F03')&&p.cards[z].seed!==r.seed)p.letters??={};
   if(p.letters&&has(r,'F03')&&p.cards[z].seed!==r.seed)p.letters[z]=true
  }
  if(branch){
   branches.push(t.from);
   if(z===0)unlock(p,2);
   if(t.from>0&&from.biome===5){
    unlock(p,17);if(l.cargoSecretAt?.[t.from]<=i)l.cargoBranch=true
   }
  }
  if(from?.biome===4&&t.x===from.x+1&&t.y===from.y)unlock(p,14);
  if(z===1&&q?.gates?.west){
   if(!q.gates.east)(l.west??={})[i]=true;
   else if(l.west?.[i])unlock(p,5)
  }
  if(z===2&&q?.route==='west'&&p.eastSeed&&p.eastSeed!==r.seed)unlock(p,8);
  if(z===3&&q?.type==='lantern'&&!l.lantern?.[i]){
   (l.lantern??={})[i]=true;
   if(r.rerolls>0)unlock(p,11)
  }
  if(z===6){
   (l.beforeSeal??={})[i]??=JSON.stringify(r.lit||null);
   if(r.pos===i&&r.lit?.strong&&JSON.stringify(r.lit)!==l.beforeSeal[i])unlock(p,20)
  }
  if(r.job==='ranger'&&r.diversion?.n===i&&r.diversion.biome===z){
   mark(profile,r,1);uniq(l.diverts??=[],q?'quest':'guard');if(l.diverts.length===2)mark(profile,r,2)
  }
 }
 if(jobs.includes(r.job)){
  const prev=l.steps||0;
  if(cleared.length>prev){
   l.steps=cleared.length;
   const n=p.members[r.job]=Math.min(3,(p.members[r.job]||0)+cleared.length-prev);
   if(n===3)mark(profile,r,0)
  }
 }
 if(!r.done)return;
 l.settled=true;
 if(has(r,'E04')&&cleared.length){
  const tiles=r.tiles.map(({x,y,biome,kind,from,cleared})=>({x,y,biome,kind,from,cleared}));
  p.paths=[{seed:r.seed,tiles},...p.paths.filter(v=>v.seed!==r.seed)].slice(0,3)
 }
 const arcs=[
  [branches.includes(0),l.cargoBranch,new Set(branches).size>=2&&crab],
  [explored.has(0),l.backFromTide,secrets.size>=2&&crab],
  [explored.has(3),secrets.has(6),hawks&&b?.strongSeal],
  [regions.filter((_,i)=>p.records[48+i]).length>=2,explored.size>=2&&crab,hawks&&Object.values(s.used||{}).filter(Boolean).length<=1]
 ];
 p.chapterSeeds??={};
 arcs.forEach((conditions,series)=>{
  const base=56+series*3,k=conditions.findIndex((_,i)=>!p.records[base+i]);
  if(k>=0&&conditions[k]&&p.chapterSeeds[series]!==r.seed){
   unlock(p,base+k);p.chapterSeeds[series]=r.seed
  }
 })
}

const names=['设施灯树','出发预约','冒险档案','陈列室','技能传承'];

const safe=s=>String(s??'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'})[c]);
const pad=n=>String(n).padStart(2,'0');
const allRecords=goals.flatMap(([_,v])=>v);
function createStation(opts){
 const {profile,G,btn,main,icon,save,close,view,dialog,toast,crystalBalance}=opts;
 const p=init(profile);
 const currentBand=()=>opts.run?.()?.band??profile.expeditionBand??1;
 const instructions=(id,band=currentBand())=>{
  const text=dict[id].effect;
  return band>=5?text.replaceAll('英文','法文').replaceAll('英语','法语').replace('fragile、dry、cold','fragile、sec、froid').replace('lantern','lanterne'):text
 };
 let back=close,tab=0,selected='A01',archive=0,focus=0,room=0,statue=0,album=[],pair=[],reveal=false;
 let scrollView=Math.min(p.scrollTier+1,scrollPrices.length),expanded=false;
 const display=()=>visibility(profile,expanded);
 const funds=()=>crystalBalance?crystalBalance():balance(profile);
 const commit=()=>{save();opts.tools?.()};
 const b=(s,action,cls='lampKey',disabled=false)=>btn(s,action,cls,disabled?'disabled':'');
 const chip=(s,action,on=false)=>btn(s,action,'lampChip','aria-pressed="'+!!on+'"');
 const row=(label,value)=>'<div class="lampRow"><span>'+label+'</span><b>'+value+'</b></div>';
 const quick=(list=p.picks)=>list.length?list.map(id=>dict[id].name).join(' ＋ '):'未预约';
 function summary(){
  const gift=dailyGift(profile);
  if(!display().services)return gift.ready?'今日已打卡 · 换货券 +1':gift.claimed?'今日换货券已领':'书屋新词达标可领 1 张换货券';
  const extra=gift.ready?' · 今日打卡，换货券 +1':gift.claimed?' · 今日券已领':'';
  return quick()+(p.picks.some(id=>['C10','E05'].includes(id))?' · '+regions[p.target][0]:'')+(p.picks.includes('D06')?' · '+p.size+' 格':'')+extra
 }
 function open(callback=close,index=0){
  back=typeof callback==='function'?callback:close;tab=Number.isInteger(index)&&names[index]?index:0;
  expanded=false;
  paint()
 }
 function paint(){
  const {services,facilities,perHouse}=display(),n=dict[selected];
  if(!n||n.h>=facilities||n.i>=perHouse)selected='A01';
  if(!services&&tab===1)tab=0;
  const nav=names.map((n,i)=>i===1&&!services?'':chip(n+(i===1?' '+p.picks.length+'/2':''),'stTab:'+i,i===tab)).join('');
  const head='<div class="lampTop"><div class="lampTabs">'+nav+'</div><b class="lampWallet">'+icon('diamond')+' '+funds()+' 晶砂</b></div>';
  const book=services?b('预约服务','stTab:1','lampKey',tab===1):'';
  const footer='<div class="lampFoot"><span>下一局　<b>'+summary()+'</b></span>'+book+b('完成','close','action primary')+'</div>';
  dialog('station','ZERO OUTPOST　 /　'+count(p.ranks)+' 盏灯　·　'+count(p.records)+' 份档案','哨站建设',
   head+[tree,booking,archives,gallery,inherit][tab]()+footer,back,true)
 }
 function inherit(){
  const tier=p.scrollTier,n=scrollView,price=scrollPrices[n-1],missing=price-funds();
  const steps=scrollPrices.map((cost,i)=>chip(
   '<b>第 '+(i+1)+' 阶</b><small>'+(i<tier?'已点亮':cost+' 晶砂')+'</small>',
   'stScroll:'+(i+1),n===i+1)).join('');
  const rates=root.FogLearn.ratesFor(profile),preview=root.FogLearn.ratesFor(n);
  const odds=v=>Math.round(v*100)+'%';
  const state=n<=tier?'已永久点亮':n>tier+1?'请先点亮第 '+(n-1)+' 阶':missing>0?'还差 '+missing+' 晶砂':'点亮 · '+price+' 晶砂';
  return '<section class="lampBox lampScroll"><div class="lampRow"><b>'+icon('book')+' 读灯　'+tier+' / 3 阶</b><span>地方技能书　'+root.FogArts.list.length+' 种</span></div>'+
   '<p>所有地方技能书从第一局起就有机会获得。每点亮一阶，普通怪掉书率提高 2 个百分点，后续宝箱附书率提高 5 个百分点。</p>'+
   '<div class="lampSteps">'+steps+'</div>'+
   row('当前 · 普通怪 / 后续宝箱',odds(rates.monster)+' / '+odds(rates.chest))+
   row('第 '+n+' 阶 · 普通怪 / 后续宝箱',odds(preview.monster)+' / '+odds(preview.chest))+
   '<p>首箱附赠《火球术》。精英和首领战仍可三选一。按 L 研习，按 K 换招。</p>'+
   '<div class="lampUnlock"><small>下一局起永久生效，不占预约名额。</small>'+
   b(state,'stBuyScroll:'+n,'action primary',n!==tier+1||missing>0)+'</div></section>'
 }
 function info(id){
  const n=dict[id],level=p.ranks[id]||0,path=pathFor(id,p.ranks),price=priceFor(path,p.ranks),booked=p.picks.includes(id);
  const dep=path.length>1?'<p class="lampHint">一起点亮　'+path.map(k=>dict[k].name).join(' → ')+'</p>':'';
  const count=n.prices.length>1?'　'+level+' / '+n.prices.length:'';
  const label=level?'已点亮':'未点亮';
  const same=p.picks.find(k=>dict[k].h===n.h),noRoom=!same&&p.picks.length>=2;
  const book=!pickOK(id,p.ranks)?'<small>先解锁任意一张工匠图纸。</small>':
   b(booked?'取消预约':same?'改约 · '+n.name:noRoom?'请先取消一项服务':'预约 · '+n.name,'stPick:'+id,'action'+(booked?'':' primary'),noRoom);
  const change=path.length?b((level?'升级':'点亮')+' · '+price+' 晶砂','stBuy:'+id,'action primary',funds()<price)+(funds()<price?'<small>还差 '+(price-funds())+' 晶砂，完成新区后结算可获得。</small>':''):
   n.service?book:'<b class="accent">'+icon('check')+' 已常驻，开启新冒险后生效</b>';
  return '<aside class="lampInfo"><small>'+id+'　·　'+(n.service?'出发服务':'永久设施')+'　·　'+label+count+'</small><h3>'+n.name+'</h3><div class="lampTime">'+icon('compass')+n.where+'</div><p>'+instructions(id)+'</p>'+dep+
   (n.service&&level&&same&&!booked?'<small>同时取消「'+dict[same].name+'」。</small>':'')+
   '<div class="lampBuy">'+change+'</div>'+
   (id==='D06'||id==='C10'||id==='E05'||id==='E03'?'<small>到「出发预约」设置目标。</small>':'')+'</aside>'
 }
 function tree(){
  const {facilities,perHouse}=display(),first=facilities===4;
  const h=dict[selected].h,facility=houses[h],active=p.ranks[code(h,0)];
  const menu=houses.slice(0,facilities).map(([name,_,__,color],i)=>{
   const n=nodes.filter(x=>x.h===i&&p.ranks[x.id]).length;
   return btn(icon(icons[i])+'<b>'+name+'</b><small>'+n+'/'+perHouse+'</small>','stHouse:'+i,'lampHouse','style="--lamp:'+color+'" aria-pressed="'+(h===i)+'"')
  }).join('');
  const node=i=>{
   const id=code(h,i),n=dict[id],level=p.ranks[id]||0,lit=level>0,pick=p.picks.includes(id);
   const status=pick?'已预约':level===n.prices.length?'已点亮':level?'Lv.'+level:n.prices[0]+' 砂';
   const title=icon(pick?'star':lit?'check':n.service?'compass':'diamond')+'<span>'+n.name+'<small>'+status+'</small></span>';
   return btn(title,'stNode:'+id,'lampNode lampN'+i+(n.service?' service':'')+(lit?' lit':'')+(pick?' booked':''),'aria-pressed="'+(id===selected)+'"')
  };
  const paths='<div class="lampTree">'+Array.from({length:perHouse},(_,i)=>node(i)).join('')+'</div>';
  const text=active?facility[2]:'点亮第一盏灯，开启'+facility[0]+'。';
  const details='<div class="lampScene">'+icon(icons[h])+'<div><b>'+facility[0]+(p.picks.some(id=>dict[id].h===h)?'　·　已预约':'')+'</b><p>'+text+'</p></div></div>';
  const hint=first?'任选一座设施点亮首灯，展开另外四座设施。':'击败第 6 格首领并结算回营后，展示随行服务与预约。';
  const legend=perHouse===4?'<p class="lampHint">'+hint+'</p>'+b('查看完整灯树','stExpand'):
   '<div class="lampLegend"><span>'+icon('diamond')+' 方框常驻</span><span>'+icon('compass')+' 圆框须预约</span><span>按任意节点查看前置</span></div>';
  return '<div class="lampHouses"'+(first?' style="grid-template-columns:repeat(4,minmax(0,1fr))"':'')+'>'+menu+'</div><div class="lampPair" style="--lamp:'+facility[3]+'"><section>'+details+paths+legend+'</section>'+info(selected)+'</div>'
 }
 function booking(){
  const slots=[0,1].map((_,i)=>{
   const id=p.picks[i],h=dict[id]?.h;
   return id?'<div class="lampSlot" style="--lamp:'+houses[h][3]+'">'+icon(icons[h])+'<div><b>'+dict[id].name+'</b><small>'+houses[h][0]+' · '+dict[id].where+'</small></div>'+b('取消','stPick:'+id)+'</div>':
    '<div class="lampSlot vacant">'+icon('plus')+'预约位 '+(i+1)+' · 可留空</div>'
  }).join('');
  const presets=p.presets.map((s,i)=>'<div class="lampPreset"><div><strong>配置 '+(i+1)+'</strong><small>'+(s?quick(s.picks)+' · '+regions[s.target][0]+' · '+s.size+' 格':'尚未保存')+'</small></div>'+b(s?'覆盖':'保存','stWrite:'+i)+b('使用','stLoad:'+i,'lampKey',!s)+'</div>').join('');
  const target=p.ranks.E03||p.picks.some(k=>['C10','E05'].includes(k));
  const zone=target?'<h4>委托目标</h4><div class="lampPickGrid">'+regions.map(([name],i)=>chip(name,'stTarget:'+i,p.target===i)).join('')+'</div>':'';
  const size=p.picks.includes('D06')?'<h4>大件寻访</h4><div class="lampTabs">'+[6,9].map(n=>chip(n+' 格','stSize:'+n,n===p.size)).join('')+'</div>':'';
  const groups=houses.map(([title],i)=>{
   const choices=nodes.filter(n=>n.h===i&&n.service&&p.ranks[n.id]);
   return choices.length?'<div class="lampServiceLine"><b>'+title+'</b><div class="lampTabs">'+choices.map(n=>chip(n.name,'stPick:'+n.id,p.picks.includes(n.id))).join('')+'</div></div>':''
  }).join('');
  const recipes=routes.map(([label,ids,tip,extra],i)=>{
   const need=[...new Set([...ids,...extra].flatMap(k=>p.ranks[k]?[]:pathFor(k,p.ranks)))],price=priceFor(need,p.ranks);
   return b('<span><b>'+label+'</b><small>'+quick(ids)+'</small></span><strong>'+(price?'还需 '+price+' 砂':'可预约')+icon('arrow')+'</strong>','stRoute:'+i,'lampRecipe')
  }).join('');
  return '<p class="lampHint">只影响下一局，最多选两处设施。同设施改选会替换旧预约，启用免费。</p><div class="lampSlots">'+slots+'</div>'+
   '<div class="lampPair"><section class="lampBox"><h4>已解锁服务</h4><div class="lampServiceList">'+(groups||'<p>先在设施灯树点亮圆框节点。下方搭配可查看完整解锁路径。</p>')+'</div>'+
    '<h4>推荐搭配</h4><div class="lampRecipes">'+recipes+'</div></section><aside class="lampBox">'+zone+size+'<h4>我的配置</h4>'+presets+'</aside></div>'
 }
 function routeInfo(i){
  const [label,ids,tip,extra]=routes[i],need=[...new Set([...ids,...extra].flatMap(k=>p.ranks[k]?[]:pathFor(k,p.ranks)))];
  const price=priceFor(need,p.ranks);
  let details=ids.map(id=>'<p><b class="gold">'+dict[id].name+'</b>　'+instructions(id)+'</p>').join('');
  const note=price?'<div class="note">还需点亮　'+need.map(k=>dict[k].name).join('、')+'<p>共需 '+price+' 晶砂，当前可用 '+funds()+'。</p></div>':'';
  dialog('stationRoute','出发预约　 /　推荐搭配',label,'<p>'+tip+'</p><div class="note">'+details+'</div>'+note+'<small>确认后替换下一局的两项预约。'+(i===1?'委托目标同步设为旧港。':'')+'</small><div class="actions">'+b('返回','close','action')+
    b(price?'全部点亮并预约':'确认预约','stApply:'+i,'action primary',price>funds())+'</div>',paint)
 }
 function useRoute(i){
  const [label,ids,tip,extra]=routes[i],need=[...new Set([...ids,...extra].flatMap(k=>p.ranks[k]?[]:pathFor(k,p.ranks)))];
  if(priceFor(need,p.ranks)>funds())return;
  for(const k of need)if(!buy(profile,k))return;
  p.picks=ids.slice();if(i===1)p.target=5;
  commit();paint();toast('已预约 · '+label)
 }

 function archives(){
  const record=k=>{
   const entry=allRecords[k],i=k-48;
   if(currentBand()<5||i<0||i>=frenchCards.length)return entry;
   return entry.map(text=>text.replace(englishCards[i][0],frenchCards[i][0]))
  };
  let base=0;
  const tabs=goals.map(([name,list],i)=>{
   const start=base;base+=list.length;
   return chip(name+'　'+list.filter((x,j)=>p.records[start+j]).length+'/'+list.length,'stGroup:'+i,i===archive)
  }).join('');
  base=[0,24,48,56][archive];
  const cards=goals[archive][1].map((_,i)=>{
   const k=base+i,done=p.records[k],[name]=record(k);
   return chip(icon(done?'check':archive===1?'sword':archive===2?'book':'compass')+' '+name,'stGoal:'+k,k===focus)
  }).join('');
  const [title,desc,prize]=record(focus);
  let progressNote='';
  if(archive===1&&focus%3===0){
   const job=jobs[(focus-24)/3];
   progressNote='完成普通格　'+(p.members[job]||0)+' / 3'
  }
  if(archive===2){
   const [a,b]=progress(p.words[focus-48]);
   progressNote='独立首答　'+a+'/5　·　换题型再认　'+b+'/2'
  }
  const done=p.records[focus];
  const status=done?'已收录':archive===3&&(focus-56)%3&&!p.records[focus-1]?'需先完成上一章':'尚未完成';
  const pic=archive===1?root.FogPortraits?.[jobs[Math.floor((focus-24)/3)]]:null;
  return '<div class="lampTabs lampGroups">'+tabs+'</div><div class="lampPair"><section class="lampGoalGrid">'+cards+'</section>'+
    '<aside class="lampInfo"><small>NO. '+pad(focus+1)+'　·　'+status+'</small>'+(pic?'<img class="face" src="'+pic+'" alt="">':'')+'<h3>'+title+'</h3><p>'+desc+'</p><p class="lampHint">'+progressNote+'</p><div class="lampBuy">'+row(done?'已陈列':'陈列品',prize)+'<small>档案由正式冒险自动记载，无须晶砂。</small></div></aside></div>'
 }
 const sceneNames=['路线沙盘','标本书架','猎人营地'];
 function gallery(){
  const tabs=sceneNames.map((v,i)=>chip(v,'stRoom:'+i,i===room)).join('');
  const content=[mapRoom,library,hunters][room]();
  return '<div class="lampTabs lampGroups">'+tabs+'</div><div class="lampGallery">'+content+'</div>'
 }
 function locked(key){return '<p class="lampHint">'+icon('diamond')+' 在'+houses[dict[key].h][0]+'点亮「'+dict[key].name+'」后开放。</p>'}
 function mapRoom(){
  if(!p.ranks.E04)return locked('E04');
  if(!p.paths.length)return '<p>点亮浮雕沙盘后完成一次远征结算，可在这里比较最近三条路线。</p>';
  const paths=p.paths.map(({tiles},i)=>{
   const minX=Math.min(...tiles.map(t=>t.x)),minY=Math.min(...tiles.map(t=>t.y));
   const cols=Math.max(...tiles.map(t=>t.x))-minX+1,rows=Math.max(...tiles.map(t=>t.y))-minY+1;
   const rank=tiles.slice(1).filter(t=>t.cleared).length;
   const map=tiles.map((t,n)=>{
    const sign=t.kind==null?'':icon(['straight','bend','scatter','vert','sw','nw','ne'][t.kind]);
    return '<b style="grid-column:'+(t.x-minX+1)+';grid-row:'+(t.y-minY+1)+'" title="'+(n?regions[t.biome][0]:'起点')+'" class="'+(t.cleared?'lit':'')+'">'+(sign||n)+'</b>'
   }).join('');
   const seals=tiles.map((t,n)=>t.kind==null?'':n+' 格 '+icon(['straight','bend','scatter','vert','sw','nw','ne'][t.kind])).filter(Boolean);
   return '<section class="lampBox">'+row(i===0?'最近一次':i+' 局前','完成 '+rank+' 格')+'<div class="lampRouteGrid" style="--lx:'+cols+';--ly:'+rows+'">'+map+'</div><p>'+seals.join('　')+'</p>'+
    b(p.sandboxSeed===p.paths[i].seed?'撤下沙盘':'制成沙盘','stMap:'+i,'action')+'</section>'
  }).join('');
  return '<div class="lampRoutePanels">'+paths+'</div><small>数字表示到访顺序，图标标出每三格得到的印记。撤下或更换只会影响新冒险。</small>'
 }
 const art=z=>icon(['leaf','tide','diamond','bell','trace','chest','star','bolt'][z]);
 function library(){
  if(!p.ranks.F01)return locked('F01');
  const ids=Object.keys(p.cards).map(Number);
  if(!ids.length)return '<p>点亮书架后完成一个非首领区域，带回该群系的第一张词卡。</p>';
  if(!ids.includes(statue))statue=ids[0];
  const objects=fieldCards(currentBand()),cardName=z=>objects[z][0];
  const [en,zh,first,meaning,note,translation]=objects[statue];
  const cards=ids.map(i=>chip(art(i)+' '+cardName(i),'stCard:'+i,i===statue)).join('');
  const line=([en,zh,first,meaning])=>'<p>'+first+(reveal?'<br><small>'+meaning+'</small>':'')+'</p>';
  const hasLetter=p.letters?.[statue],replied=p.replies?.[statue];
  const letter=!p.ranks.F03?locked('F03'):!hasLetter?'<small>下次在'+regions[statue][0]+'完成主线后，会收到这张卡的回信。</small>':
    '<div class="note"><b class="gold">一封回信</b><p>'+note+'</p>'+(replied?'<p class="accent">'+art(statue)+' '+translation+'</p>':b('拆开回信','stRead:'+statue))+'</div>';
  const order=album.map(z=>cardName(z)).join(' · ');
  const replies=album.filter(z=>p.replies?.[z]);
  const paper=!p.ranks.F02?locked('F02'):
   '<h4>朗读角　'+album.length+' / 3</h4><small>选中三张已收录的卡片，按顺序朗读远征日记。</small><p class="lampHint">'+(order||'从左边选择一张词卡。')+'</p>'+
   b(album.includes(statue)?'从日记移除':'加入日记','stInclude:'+statue,'lampKey',!album.includes(statue)&&album.length>=3)+album.map(i=>line(objects[i])).join('')+
   (!p.ranks.F04?locked('F04'):b('连同回信装订','stBind','action primary',album.length<3||!replies.length))+
   (p.ranks.F04&&!replies.length?'<p><small>选入至少一张读过回信的卡片。</small></p>':'');
  const cover=p.album?'<div class="note"><b class="gold">'+icon('book')+(p.gilded?' 烫金 · ':' ')+p.album.ids.map(i=>regions[i][0]).join(' · ')+'</b><p>'+p.album.ids.map(i=>cardName(i)+' · 第 '+p.cards[i].step+' 格').join('　')+'</p><small>'+objects[p.album.reply][4]+'</small></div>':'';
  return '<div class="lampPair"><section class="lampBox"><div class="lampTabs">'+cards+'</div><h3>'+art(statue)+' '+en+(reveal?' · '+zh:'')+'</h3><small>'+regions[statue][0]+'　第 '+p.cards[statue].step+' 格</small>'+
   line(objects[statue])+b(reveal?'收起释义':'显示双语','stTranslate')+letter+'</section><section class="lampBox">'+paper+cover+'</section></div>'
 }
 function hunters(){
  if(!p.ranks.G01)return locked('G01');
  const traces=Object.entries(p.traces),allowed=['moss','crab','moth'];
  const footprints=traces.map(([id,zones])=>'<div>'+icon('trace')+' <b>'+safe(G.enemies[id])+'</b><small>'+zones.map(i=>regions[i]?.[0]).join('、')+'</small></div>').join('');
  const duo=!p.ranks.G03?locked('G03'):'<h4>组合演练</h4><p>在已见过的共通怪中任选两种。</p><div class="lampTabs">'+allowed.filter(id=>p.traces[id]).map(id=>chip(safe(G.enemies[id]),'stPair:'+id,pair.includes(id))).join('')+'</div>'+b('进入演练','stTrain:pair','action',pair.length!==2||!opts.train);
  const last=p.timeline;
  const time=!p.ranks.G02?locked('G02'):!last?'<p>完成一次交战以记录时间线。</p>':'<h4>战斗沙漏 · '+safe(G.enemies[last.name])+'</h4><div class="lampTimeline">'+last.events.map(([sec,action])=>row(sec+'s',safe(action))).join('')+'</div>';
  const replay=!p.ranks.G04?locked('G04'):p.replay?b('重演 · '+safe(G.enemies[p.replay.enemy]),'stTrain:boss','action',!opts.train):'<p>下一场主线首领战会自动留下开场记录。</p>';
  return '<div class="lampPair"><section class="lampBox"><h4>足迹板　'+traces.length+' 种</h4><div class="lampPrints">'+(footprints||'<p>正式迎战后会在这里记下物种和群系。</p>')+'</div>'+duo+'</section><section class="lampBox">'+time+replay+'</section></div>'
 }

 // 书屋任务只使用单独编写的短句，不解析或跳过机关。答案与奖品在同一次存档中提交。
 const mission=r=>r?.station?.picks.find(k=>/^F(0[5-9]|1[0-2])$/.test(k));
 const stage=(r,i)=>!!r.tiles[i]?.cleared;
 function assignment(r){
  if(!official(r)||r.battle||r.done)return null;
  const id=mission(r),q=r.station.libraryJob||{};
  if(!id||q.done)return null;
  const turn=r.tiles.length-1;
  const next=({
   F05:stage(r,1),F06:q.read?turn>=5:turn>=2,F07:r.pos>0,F08:turn>=7,
   F09:stage(r,3),F10:turn>=6&&!stage(r,6),F11:r.tiles[0].chest&&r.pos>0,F12:stage(r,9)
  })[id];
  if(!next)return null;
  const z=q.zone??r.tiles[7]?.biome??r.tiles[1]?.biome??0;
  const objects=fieldCards(r.band),object=objects[z];
  const fr=r.band>=5,pick=(en,french)=>fr?french:en;
  const query=(text,options,correct,explain)=>({id,text,options,correct,explain});
  switch(id){
   case 'F05':return query(pick('FRAGILE · Handle with care.','FRAGILE · Manipuler avec précaution.'),['保持干燥','轻拿轻放','冷藏运输'],1,'fragile 表示易碎，需轻拿轻放。');
   case 'F06':return q.read?query(pick('Which delivery was requested?','À qui faut-il livrer le colis ?'),['送给修械工','送给守灯员','送给厨师'],1,pick('The lighthouse keeper 是灯塔守护人。','Le gardien du phare 指守灯员。')):{id,read:true,text:pick('Take this parcel to the lighthouse keeper, not the cook.','Livrez ce colis au gardien du phare, pas au cuisinier.')};
   case 'F07':{
    const t=r.tiles[r.pos],site=t.field?.site;
    if(!t.chest)return query(pick('Find the chest.','Trouvez le coffre.'),['gate','compass','chest'],2,pick('chest 在这里指宝箱。','coffre 在这里指宝箱。'));
    if(site&&!site.used){
     const [word,iconName,note]={camp:[pick('campfire','le feu de camp'),'heart','营火'],cart:[pick('supply cart','le chariot de ravitaillement'),'bag','补给车'],tower:[pick('crystal tower','la tour de cristal'),'bolt','晶塔']}[site.kind]||[];
     if(word)return query(pick('Find the ','Trouvez ')+word+'.',['gate',iconName,'sword'],1,word+' 在这里指'+note+'。')
    }
    return query(pick('Find the gate.','Trouvez le portail.'),['gate','compass','chest'],0,pick('gate 在这里指返回哨站的传送门。','portail 在这里指返回哨站的传送门。'))
   }
   case 'F08':{
    const seen=r.tiles.slice(1,6).some(t=>t.biome===z&&t.cleared);
    const hint=seen?'第一幕 · '+regions[z][0]:'示例卡 · '+object[2];
    return query(hint+'<br>'+object[4].replace(new RegExp('\\b'+object[0]+'\\b','i'),'<b class="gold">$&</b>'),[object[1],objects[(z+1)%8][1],objects[(z+3)%8][1]],0,object[4]+'　'+object[5])
   }
   case 'F09':return q.first!=null?query(pick('The order was for two dry bags. Choose the matching receipt.','Commande de deux sacs étanches. Choisissez le reçu correspondant.'),pick(['One bag received.','Two dry bags received.','Two crates returned.'],['Un sac reçu.','Deux sacs étanches reçus.','Deux caisses rendues.']),1,pick('Two dry bags received. 已收两只防水袋。','Deux sacs étanches reçus. 已收两只防水袋。')):
    query(pick('Order · 2 dry bags, 5 coins each.','Commande · 2 sacs étanches à 5 pièces chacun.'),pick(['5 coins','15 coins','10 coins'],['5 pièces','15 pièces','10 pièces']),2,'两只防水袋，每只 5 金，共计 10 金。');
   case 'F10':{
    const correct=pick('lantern','lanterne');
    return {id,spell:true,text:'点亮夜路的提灯',correct,explain:correct+' · 提灯',language:pick('英文','法文')}
   }
   case 'F11':return q.pocket==='relic'?query(pick('Place the relic in your bag.','Mettez la relique dans votre sac.'),['装入背包','存入银行','出售装备'],0,pick('relic 是遗物，装入背包生效。','relique 是遗物，装入背包生效。')):
    q.pocket==='gear'?query(pick('Wear the new equipment.','Portez le nouvel équipement.'),['穿戴装备','卖掉遗物','抄写货签'],0,pick('equipment 指装备。','équipement 指装备。')):
    query(pick('Use the purse to carry coins.','Utilisez la bourse pour transporter les pièces.'),['提灯','钱袋','阀门'],1,pick('purse 在这里指钱袋。','bourse 在这里指钱袋。'));
   case 'F12':return query(pick('Please send the letter before dark.','Veuillez envoyer la lettre avant la nuit.'),pick(['Burn the letter.','Post it after midnight.','Mail it before nightfall.'],['Brûlez la lettre.','Postez-la après minuit.','Envoyez-la avant la tombée de la nuit.']),2,pick('before dark 和 before nightfall 都表示天黑前。','avant la nuit 和 avant la tombée de la nuit 都表示天黑前。'))
  }
 }
 function studyReady(r){return !!assignment(r)}
 function studyTasks(r){
  const id=mission(r);if(!id||!official(r))return '';
  const q=r.station.libraryJob||{};
  const entry=assignment(r),label=q.done?q.report:q.read?'第 5 格 · 指认收件人':q.first!=null?'第二步 · 核对回执':dict[id].where;
  return '<div class="lampMission"><div><b>'+icon('book')+' '+dict[id].name+'</b><small>'+safe(label)+'</small></div>'+
    b(q.done?'已结案':entry?'打开委托':'待触发','stJob','lampKey',!entry)+'</div>'
 }
 const serviceBack=()=>opts.services?opts.services():close();
 function showTask(r){
  const task=assignment(r);if(!task)return;
  const {id,text,options,read,spell}=task,q=r.station.libraryJob??={};
  if(id==='F08')q.zone??=r.tiles[7].biome;
  let body='';
  if(read)body=main('收好便笺','stReadNote:'+id);
  else if(spell)body='<form id="lampSpell"><input id="lampInput" type="text" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="'+task.language+'招牌" placeholder="输入'+task.language+'单词"><button type="submit" class="action primary">提交</button></form>'+
    (q.hint?'<p class="gold">首字母 '+task.correct[0]+' · 共 '+task.correct.length+' 个字母。本次仅练习。</p>':b('查看提示 · 放弃奖励','stHint:'+id));
  else {
   const ids=G.mix([0,1,2],r.seed,id,Number(q.first!=null),'letter');
   body='<div class="lampAnswers">'+ids.map(i=>b(id==='F07'?icon(options[i]):options[i],'stReply:'+id+':'+i,'action')).join('')+'</div>'
  }
  dialog('stationJob','探险书屋　 /　随行委托',dict[id].name,'<p>'+instructions(id,r.band)+'</p><div class="note"><h3>'+text+'</h3></div>'+body+
    '<div class="actions">'+b('稍后处理','close','action')+'</div><small>委托不扣生命，也不代替机关答题。</small>',serviceBack);
  if(spell&&typeof document!=='undefined'){
   const form=document.getElementById('lampSpell'),input=document.getElementById('lampInput');
   if(form&&input){input.focus({preventScroll:true});form.onsubmit=e=>{e.preventDefault();const s=input.value.trim();if(s&&view()==='stationJob')respond(r,id,s.toLowerCase())}}
  }
 }
 function respond(r,id,value){
  const task=assignment(r);
  if(!task||task.id!==id||task.read||(!task.spell&&(!Number.isInteger(value)||value<0||value>=3)))return;
  const q=r.station.libraryJob??={},ok=value===task.correct,more=id==='F09'&&q.first==null;
  used(r,id);
  let gold=0,ticket=0;
  if(more)q.first=ok;
  else {
   if(id==='F09')gold=q.first&&ok?10:q.first||ok?4:0;
   else if(ok&&!q.hint){
    if(['F06','F08','F10'].includes(id))ticket=1;
    else gold=id==='F12'?8:6
   }
   q.done=true;r.gold+=gold;r.rerolls+=ticket;
   q.report=gold?'金币 +'+gold:ticket?'换货券 +1':q.hint?'已练习':'已查看释义';
   if(id==='F12'&&ok)p.gilded=true
  }
  save();opts.hud?.();
  dialog('stationNote','探险书屋　 /　'+dict[id].name,ok?'辨认正确':'再看一眼','<p>'+task.explain+'</p><div class="note">'+(more?'账单已核对，再选一张回执。':q.report)+'</div><div class="actions">'+main(more?'看回执':'收好记录',more?'stJob':'close')+'</div>',serviceBack)
 }
 function act(action,v,z){
  if(!/^st[A-Z]/.test(action))return false;
  const panel=view(),r=opts.run?.();
  if(['stJob','stReply','stHint','stReadNote'].includes(action)){
   if(!assignment(r))return true;
   const q=r.station.libraryJob??={};
   if(action==='stJob')showTask(r);
   else if(panel==='stationJob'&&mission(r)===v){
    if(action==='stReadNote'&&v==='F06'&&!q.read){q.read=true;used(r,v);save();serviceBack();toast('已收好便笺，到第 5 格交信。')}
    if(action==='stHint'&&v==='F10'){q.hint=true;save();showTask(r)}
    if(action==='stReply'&&!assignment(r).spell)respond(r,v,+z)
   }
   return true
  }
  const {services,facilities,perHouse}=display();
  if(panel==='stationRoute'&&action==='stApply'&&routes[+v]&&services){useRoute(+v);return true}
  if(panel!=='station')return false;
  if(!services&&['stPick','stSize','stTarget','stWrite','stLoad','stRoute'].includes(action))return true;
  let msg='',write=false;
  switch(action){
   case 'stExpand':if(tab===0)expanded=true;break;
   case 'stTab':if(names[+v])tab=+v;break;
   case 'stScroll':if(tab===4&&scrollPrices[+v-1])scrollView=+v;break;
   case 'stBuyScroll':
    if(tab!==4||scrollView!==+v||!unlockScroll(profile,+v))return true;
    write=true;msg='读灯已点亮第 '+p.scrollTier+' 阶。下一局起，普通怪和宝箱更容易掉书。';
    scrollView=Math.min(p.scrollTier+1,scrollPrices.length);break;
   case 'stHouse':if(houses[+v]&&+v<facilities)selected=code(+v,0);break;
   case 'stNode':if(dict[v]?.h<facilities&&dict[v].i<perHouse)selected=v;break;
   case 'stBuy':
    if(v!==selected||!buy(profile,v)){toast('可用晶砂不足或已经点满。');return true}
    write=true;msg=dict[v].name+'已点亮'+(facilities===4?'，另四座设施已展开。':dict[v].service?'，预约后生效。':'。');break;
   case 'stPick':
    if(!reserve(profile,v)){toast(!pickOK(v,p.ranks)?'请先解锁服务及所需工匠图纸。':'请先取消一个预约。');return true}
    write=true;msg=(p.picks.includes(v)?'已预约 · ':'已取消 · ')+dict[v].name;break;
   case 'stSize':if([6,9].includes(+v)){p.size=+v;write=true}break;
   case 'stTarget':if(regions[+v]){p.target=+v;write=true}break;
   case 'stWrite':if([0,1,2].includes(+v)){p.presets[+v]=plan(p,p.ranks);write=true;msg='已保存配置 '+(+v+1)}break;
   case 'stLoad':if(p.presets[+v]){Object.assign(p,plan(p.presets[+v],p.ranks));write=true;msg='已套用配置 '+(+v+1)}break;
   case 'stRoute':if(routes[+v])routeInfo(+v);return true;
   case 'stGroup':if(goals[+v]){archive=+v;focus=[0,24,48,56][archive]}break;
   case 'stGoal':if(allRecords[+v])focus=+v;break;
   case 'stRoom':if(sceneNames[+v])room=+v;break;
   case 'stMap':if(p.ranks.E04&&p.paths[+v]){
    const selected=p.paths[+v];
    if(p.sandboxSeed===selected.seed){delete p.sandbox;delete p.sandboxSeed}
    else {p.sandbox=clone(selected.tiles);p.sandboxSeed=selected.seed}
    write=true
   }break;
   case 'stCard':if(p.cards[+v])statue=+v;break;
   case 'stTranslate':reveal=!reveal;break;
   case 'stRead':if(p.letters?.[+v]){(p.replies??={})[+v]=true;write=true}break;
   case 'stInclude':
    if(p.ranks.F02&&p.cards[+v]){
     if(album.includes(+v))album=album.filter(i=>i!==+v);else if(album.length<3)album.push(+v)
    }break;
   case 'stBind':if(p.ranks.F04&&album.length===3&&album.some(z=>p.replies?.[z])){
    p.album={ids:album.slice(),reply:album.find(z=>p.replies[z])};write=true;msg='图册已陈列'
   }break;
   case 'stPair':
    if(p.traces[v]&&['moss','crab','moth'].includes(v)){
     if(pair.includes(v))pair=pair.filter(k=>k!==v);else pair=[...pair.slice(-1),v]
    }break;
   case 'stTrain':
    if(!opts.train)return true;
    if(v==='boss'&&p.ranks.G04&&p.replay)opts.train([p.replay.enemy],p.replay.seed,p.replay.level,p.replay.band,clone(p.replay));
    else if(v==='pair'&&pair.length===2&&p.ranks.G03)opts.train(pair.slice(),undefined,1,profile.trialBand||1);
    return true;
   default:return false
  }
  if(write)commit();
  paint();if(msg)toast(msg);
  return true
 }
 return {open,act,summary,studyTasks,studyReady}
}
root.FogStation={houses,regions,nodes,goals,dict,init,visibility,dailyGift,buy,spent,balance,scrollPrices,unlockScroll,reserve,start,has,used,track,begin,loot,answer,cast,tick,review};
root.createStation=createStation;
})(window);

// 署名：Antigravity（Google DeepMind）｜2026-12-27｜自动发音偏好默认开启（英语美式、法语常速），并向局内与设置暴露统一读写接口。
// 署名：Codex（OpenAI）｜2026-12-25｜探险书屋每日计划、分组记词、跨日复习、难词熟词与真实答题记录。
// 署名：Codex（OpenAI）｜2026-12-26｜接入四册 DELF 法语，按语种切换书架、巩固题型、自动发音与法语重音输入。
(function(root){
'use strict';
// 署名：Codex（OpenAI）｜2026-12-25｜书屋统一管理每日词书、新冒险用书与巩固题型，按书保存学习进度。
const gaps=[1,3,7,14,30],goals=[5,10,20,30,50],voices=['off','uk','us'];
// 下标沿用词条和存档里的 band 编号。新增词书时只追加，避免改变已存编号。
const grades=root.FogWordBooks=Object.freeze(['旧版','初中','高中','四六级','雅思','DELF A1','DELF A2','DELF B1','DELF B2']);
const inBand=b=>Number.isInteger(b)&&b>0&&b<grades.length;
const frBand=b=>grades[b]?.startsWith('DELF ');
const frVoices=['off','fr','slow'];
const frLevels=['基础入门','生活沟通','独立交流','讨论与论证'];
const accents='éèêàâçîïôùûœëü';
root.FogFrench=Object.freeze({
 pos(w){
  if(w.pos==='n')return ({m:'阳性名词',f:'阴性名词',mf:'阴阳通用名词'}[w.gender]||'名词')+(w.plural?' · 复数':'');
  return ({v:'动词',adj:'形容词',adv:'副词',expr:'表达'}[w.pos]||w.pos)
 },
 keys(){
  return '<div class="frAccents" lang="fr" role="group" aria-label="法语特殊字母">'+[...accents].map(c=>'<button type="button" class="frAccent" data-fr-accent="'+c+'">'+c+'</button>').join('')+'</div>'
 },
 bind(input,container){
  if(!input)return;
  for(const key of container?.querySelectorAll?.('[data-fr-accent]')||[]){
   key.onmousedown=e=>e.preventDefault();
   key.onclick=()=>{
    if(input.maxLength>=0&&input.value.length-(input.selectionEnd-input.selectionStart)>=input.maxLength)return;
    input.setRangeText(key.dataset.frAccent,input.selectionStart,input.selectionEnd,'end');
    input.focus({preventScroll:true});input.dispatchEvent(new Event('input',{bubbles:true}))
   }
  }
 }
});
const formats={
 mixed:{name:'轮换',detail:'按记忆情况轮换题型',sample:'A B C'},
 A:{name:'英选中',detail:'看英文，选中文释义',sample:'Aa → 中'},
 B:{name:'中选英',detail:'看中文，选英文单词',sample:'中 → Aa'},
 C:{name:'拼写',detail:'根据提示拼出单词',sample:'a _ _'}
};
const styles=Object.keys(formats);
const frenchFormats={...formats,
 A:{name:'法选中',detail:'看法语，选中文释义',sample:'Fr → 中'},
 B:{name:'中选法',detail:'看中文，选法语表达',sample:'中 → Fr'},
 C:{name:'拼写',detail:'保留重音，不加冠词',sample:'é _ _'}
};
const formatFor=band=>frBand(band)?frenchFormats:formats;
const dayNumber=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
const prettyDay=d=>{const t=new Date(d*86400000);return (1+t.getUTCMonth())+' 月 '+t.getUTCDate()+' 日'};
const blank=()=>({fresh:0,due:0,tries:0,firstOK:0});
function plan(profile,G,clock=()=>new Date()){
 const day=()=>dayNumber(clock());
 const first=inBand(profile.expeditionBand)?profile.expeditionBand:1;
 const state=profile.study??={band:first,goal:10,style:'mixed',auto:'us',autoFr:'fr',cards:{},groups:{},logs:{}};
 if(!inBand(state.band))state.band=first;
 // 旧档中两本书不同，保留原先的独立指定。跟随模式不接触进行中的 run.band。
 if(typeof state.followBook!=='boolean'||!inBand(profile.expeditionBand))
  state.followBook=!inBand(profile.expeditionBand)||profile.expeditionBand===state.band;
 if(state.followBook)profile.expeditionBand=state.band;
 if(!goals.includes(state.goal))state.goal=10;
 if(!styles.includes(state.style))state.style='mixed';
 if(!voices.includes(state.auto))state.auto='us';
 if(!frVoices.includes(state.autoFr))state.autoFr='fr';
 const cards=state.cards??={},groups=state.groups??={},logs=state.logs??={};
 const sets=grades.map(()=>[]);
 for(const w of G.rows.values())if(inBand(w.band))sets[w.band].push(w);
 function progress(band){
  const rows=sets[band];
  const studied=rows.filter(w=>cards[w.id]?.lastPass!=null||cards[w.id]?.known).length;
  return {studied,total:rows.length}
 }
 const wordBand=id=>G.rows.get(id)?.band||1;
 const memo=id=>cards[id]??={};
 const batch=()=>groups[state.band];
 const lookup=id=>G.rows.get(id);
 const local=id=>G.rows.has(id)&&wordBand(id)===state.band;
 // 旧版未分级词保留原编号，放入初中复习；永不混入新词池或冒险抽题。
 if(!state.imported){
  for(const [id,entry] of Object.entries(profile.journal||{})){
   if(!G.rows.has(id)||cards[id])continue;
   const worst=['A','B','C'].sort((a,b)=>(entry.by?.[b]||0)-(entry.by?.[a]||0))[0];
   cards[id]={due:day()+(entry.reviewed?1:0),step:0,mode:worst,origin:'journal'}
  }
  state.imported=true
 }
 for(const [band,g] of Object.entries(groups)){
  if(!g?.items?.length||g.items.some(t=>!lookup(t.id)))delete groups[band]
 }
 function historyEntry(id,mode,ok,source){
  const m=memo(id);
  if(!['A','B','C'].includes(mode))mode='A';
  const entry=(m.forms??={})[mode]??={right:0,wrong:0};
  entry[ok?'right':'wrong']++;
  if(!ok){
   m.step=0;m.missed=day();m.mode=mode;m.due=day();m.known=false;
   m.origin??=source
  }
 }
 function record(id,ok,mode){
  if(!G.rows.has(id))return;
  // 冒险与普通复习不会代替独立复测，答错则恢复排期。
  if(!ok||cards[id])historyEntry(id,mode,ok,'adventure')
 }
 function logsFor(d){
  const log=logs[d]??={};
  return log[state.band]??=blank()
 }
 function list(filter){
  const d=day();
  return Object.keys(cards).filter(id=>{
   if(!local(id))return false;
   const m=cards[id];
   if(filter==='known')return m.known;
   if(filter==='hard')return m.hard&&!m.known;
   if(filter==='due')return !m.known&&m.due!=null&&m.due<=d;
   return true
  }).sort((a,b)=>(cards[a].due??Infinity)-(cards[b].due??Infinity)||Number(!!cards[b].hard)-Number(!!cards[a].hard)||lookup(a).lemma.localeCompare(lookup(b).lemma,frBand(state.band)?'fr':'en'))
 }
 function daily(d){
  return logs[d]?.[state.band]||blank()
 }
 function stats(){
  const band=state.band,d=day(),s=daily(d),{total,studied}=progress(band);
  const available=sets[band].filter(w=>!cards[w.id]?.known&&cards[w.id]?.due==null).length;
  const days=Object.keys(logs).map(Number).filter(n=>daily(n).tries>0);
  const seen=new Set(days);
  let end=seen.has(d)?d:d-1,streak=0;
  while(seen.has(end-streak))streak++;
  return {band,goal:state.goal,newToday:s.fresh,reviewToday:s.due,due:list('due').length,known:list('known').length,
    hard:list('hard').length,total,days:days.length,streak,pending:!!batch(),available,studied,
    attempts:s.tries,firstOK:s.firstOK,day:d,week:Array.from({length:7},(_,i)=>daily(d-6+i))}
 }
 function update(kind,value){
  if(kind==='band'&&inBand(value)){
   state.band=value;
   if(state.followBook)profile.expeditionBand=value
  }
  if(kind==='expedition'&&(value==='follow'||inBand(value))){
   state.followBook=value==='follow';
   profile.expeditionBand=state.followBook?state.band:value
  }
  if(kind==='goal'&&goals.includes(value))state.goal=value;
  if(kind==='auto'){
   if(frBand(state.band)){if(frVoices.includes(value))state.autoFr=value}
   else if(voices.includes(value))state.auto=value
  }
  if(kind==='autoEn'&&voices.includes(value))state.auto=value;
  if(kind==='autoFr'&&frVoices.includes(value))state.autoFr=value;
  if(kind==='style'&&styles.includes(value))state.style=value
 }
 function mark(id,field){
  if(!local(id))return;
  const m=memo(id);
  if(field==='hard'&&!m.known)m.hard=!m.hard;
  if(field==='known'){
   m.known=!m.known;
   if(m.known){m.hard=false;delete m.due}
   else{m.due=day();m.step=0;delete m.lastPass}
  }
 }
 function begin(kind='plan'){
  if(batch())return batch();
  const d=day();
  let type=kind==='hard'?'hard':'due';
  let ids=list(type).slice(0,5);
  if(type==='due'&&!ids.length){
   const fresh=sets[state.band].filter(w=>!cards[w.id]?.known&&cards[w.id]?.due==null);
   const limit=state.goal-daily(d).fresh;
   const size=limit>0?Math.min(5,limit):5;
   // 先从带例句的单词入手，同一批内穿插抽词，避免按字母顺序连续出现。
   const pick=G.mix(fresh,d,state.band,daily(d).fresh,'study');
   ids=pick.filter(w=>w.example).concat(pick.filter(w=>!w.example)).slice(0,size).map(w=>w.id);
   type='fresh'
  }
  if(!ids.length)return null;
  const items=ids.map(id=>({id,tries:0}));
  return groups[state.band]={created:d,type,style:state.style,items,queue:type==='fresh'?[]:items.map((_,i)=>i),index:0,phase:type==='fresh'?'show':'ask',
   firstOK:0,tried:0,finished:0}
 }
 function current(){
  const g=batch();
  if(!g)return null;
  return g.items[g.phase==='show'||g.phase==='back'?g.index:g.queue[0]]
 }
 function rate(value){
  const g=batch();
  if(g?.phase!=='show'||!['yes','maybe','no'].includes(value))return;
  const t=current();t.rating=value;
  if(value==='no')memo(t.id).hard=true;
  g.phase='back'
 }
 function queueAll(g){
  g.queue=g.items.map((v,i)=>i).filter(i=>!g.items[i].done);
  g.phase='ask'
 }
 function question(){
  const g=batch();
  if(g?.phase!=='ask')return null;
  if(!g.queue.length)queueAll(g);
  const t=current();
  if(!t)return null;
  if(t.question)return t.question;
  const m=cards[t.id]||{};
  const mode=g.style!=='mixed'?g.style:m.mode||(t.rating==='yes'?'B':['A','B','C'][(m.round||0)%3]);
  return t.question=G.makeQ(lookup(t.id),1,['study',g.created,t.id,t.tries,m.round||0].join('|'),mode)
 }
 function hint(){
  if(question()?.mode==='C')current().hint=true
 }
 function answer(value){
  const q=question();
  if(!q||value!==null&&(!String(value).trim()||q.mode!=='C'&&!q.options.includes(value)))return false;
  const g=batch(),t=current(),m=memo(t.id),w=lookup(t.id),d=day();
  const ok=value!==null&&(q.mode==='C'?w.accept.map(G.norm).includes(G.norm(value)):value===q.key);
  const log=logsFor(d);
  const first=!t.tries;
  const independent=first&&!t.hint&&m.missed!==d&&m.lastPass!==d&&m.assisted!==d;
  const eligible=g.type==='due'&&independent&&m.due<=d;
  if(first){
   g.tried++;log.tries++;
   if(ok&&!t.hint){g.firstOK++;log.firstOK++}
  }
  historyEntry(t.id,q.mode,ok,'study');
  t.tries++;g.phase='checked';t.ok=ok;t.input=value===null?'':String(value).trim().slice(0,48);
  if(!ok)return true;
  if(t.hint)m.assisted=d;
  // 只有按期首答才可拉长间隔。提前加练维持原日程，同日纠正只到明天。
  if(g.type!=='hard'||m.due==null||m.due<=d){
   const repeated=eligible&&m.lastPass!=null&&m.lastPass<d;
   m.step=repeated?Math.min(gaps.length-1,(m.step||0)+1):0;
   m.due=d+gaps[m.step];
   m.lastPass=d;
   m.round=(m.round||0)+1;
   m.mode=t.hint||!first?q.mode:({A:'B',B:'C',C:'A'}[q.mode]);
   if(m.countedDay!==d){
    log[g.type==='fresh'?'fresh':'due']++;
    m.countedDay=d
   }
  }
  if(profile.journal?.[t.id])profile.journal[t.id].reviewed=true;
  if(eligible)root.FogStation?.review?.(profile,t.id,q.mode);
  return true
 }
 function advance(choice){
  const g=batch(),t=current();
  if(!t)return null;
  if(g.phase==='back'){
   if(choice==='known'){mark(t.id,'known');t.done='known';g.finished++}
   g.index++;
   if(g.index<g.items.length){g.phase='show';return null}
   queueAll(g)
  }else if(g.phase==='checked'){
   const idx=g.queue.shift();
   if(t.ok){t.done='pass';g.finished++}
   else if(choice==='later'){
    t.done='later';g.finished++;memo(t.id).due=day()+1
   }else{
    g.queue.splice(Math.min(2,g.queue.length),0,idx);
    delete t.question;delete t.hint;delete t.input
   }
   g.phase='ask'
  }else return null;
  if(g.queue.length)return null;
  delete groups[state.band];
  return g
 }
 return {state,day,stats,progress,daily,list,begin,rate,current,advance,question,answer,hint,record,update,mark,batch,lookup}
}
root.createStudyPlan=plan;

// 面板仅使用游戏原有的 dialog / dispatch。不会启动战斗计时器、消耗生命或重置冒险进度。
function createStudy({profile,G,dialog,btn,main,icon,save,close,view,book,toast}){
 const p=plan(profile,G),s=p.state;
 const single=id=>typeof document==='undefined'?null:document.getElementById(id);
 const enc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const audio=w=>root.FogVoice?.buttons?.(w)||'';
 const lang=w=>w.lang==='fr'?'fr':'en';
 const term=w=>'<b lang="'+lang(w)+'">'+enc(w.display||w.lemma)+'</b>';
 const pos=w=>enc(w.lang==='fr'?root.FogFrench.pos(w):w.pos+'.');
 const autoVoice=()=>frBand(s.band)?s.autoFr:s.auto;
 const reviewWhen=m=>{
  if(m?.known)return '已标熟';
  if(m?.due==null)return '待学习';
  const diff=m.due-p.day();
  return diff<=0?'待复习':diff===1?'明天复习':diff+' 天后复习'
 };
 const total=(items,filter)=>items.filter(filter).length;
 let exit=close,screen='plan',tab='due',page=0;
 function open(){
  if(view()!=='study')exit=view()==='book'?book:close;
  dashboard()
 }
 function panel(title,content,back=dashboard,kicker='OUTPOST  /  DAILY WORDS'){
  dialog('study',kicker,title,'<div class="studyBody">'+content+'</div>',back,true)
 }
 const picker=(title,action,items,current)=>'<div class="studyRow"><b>'+title+'</b><div class="studyPicks">'+items.map(([v,label])=>btn(label,action+':'+v,'studyPick','aria-pressed="'+(current===v)+'"')).join('')+'</div></div>';
 function goText(a){
  const g=p.batch();
  if(g)return '继续本组 · '+g.finished+' / '+g.items.length;
  if(a.due)return '先复习 '+Math.min(5,a.due)+' 词';
  if(!a.available)return '查看本级记录';
  const n=Math.min(5,a.available,a.goal-a.newToday>0?a.goal-a.newToday:5);
  return (a.newToday>=a.goal?'再学 ':'开始学习 ')+n+' 词'
 }
 function choices(){
  const tile=(type,title,label,act)=>btn(icon(type)+'<span><small>'+title+'</small><b>'+label+'</b></span>'+icon('arrow'),act,'studySetting');
  return '<div class="studySettings">'+tile('book','切换词书',grades[s.band]+'词汇','studyShelf:daily')+
   tile('compass','巩固题型',formatFor(s.band)[s.style].name,'studyFormats')+'</div>'
 }
 function selectBook(target,language){
  const adventure=target==='expedition';
  screen=adventure?'expedition':'daily';
  const active=adventure?(s.followBook?'follow':profile.expeditionBand):s.band;
  const tab=(v,title)=>btn(title,'studyShelf:'+v,'studyPick','aria-pressed="'+(v===screen)+'"');
  const tabs='<div class="bookTargets" role="group" aria-label="词书用途">'+tab('daily','每日背词')+tab('expedition','新冒险')+'</div>';
  const french=language?language==='fr':frBand(adventure?profile.expeditionBand:s.band);
  const languageTab=(id,title)=>btn(title,'studyLanguage:'+id,'studyLanguage','aria-pressed="'+(french===(id==='fr'))+'"');
  const languages='<div class="studyLanguages" role="group" aria-label="选择语种">'+languageTab('en','英语')+languageTab('fr','法语 · DELF')+'</div>';
  const note=adventure?'仅影响新冒险的战斗、机关和技能研习。旧局沿用原书。':
    s.followBook?'新冒险跟随每日词书。每本书的学习进度分别保存。':
    '新冒险已单独指定「'+grades[profile.expeditionBand]+'词汇」。切换每日词书不会改变冒险用书。';
  const follow=adventure?btn(icon('book')+'<span>跟随每日背词</span><b>'+grades[s.band]+'词汇</b>'+(s.followBook?' ✓':''),
    'studyChoose:follow','studyFollow','aria-pressed="'+s.followBook+'"'):'';
  const rows=grades.slice(1).map((title,i)=>{
   const id=i+1;
   if(frBand(id)!==french)return '';
   const {studied,total}=p.progress(id),selected=id===active;
   const pct=total?Math.round(studied/total*100):0;
   const amount=total.toLocaleString('zh-CN');
   const code=french?title.slice(-2):String(id).padStart(2,'0');
   return btn('<span class="studyCover" aria-hidden="true">'+icon('book')+'<i>'+code+'</i></span>'+
    '<span class="studyTitle"><b>'+(french?title:title+'词汇')+'</b>'+(french?'<small>'+frLevels[id-5]+'</small>':'')+'<small>已学 '+studied+' / '+amount+' 词</small>'+
    '<span class="studyProgress"><i style="width:'+pct+'%"></i></span></span>'+
    '<span class="studyCheck" aria-hidden="true">'+(selected?'✓':'')+'</span>',
    'studyChoose:'+id,'studyVolume','aria-pressed="'+selected+'"')
  }).join('');
  panel('选择词书',tabs+'<p class="studyTip">'+note+'</p>'+follow+languages+
   '<div class="studyVolumes">'+rows+'</div><div class="actions">'+btn('返回学习计划','studyHome')+'</div>',dashboard,'探险书屋　/　我的词书')
 }
 function selectFormat(){
  screen='formats';
  const items=styles.map(k=>{
   const f=formatFor(s.band)[k],selected=s.style===k;
   return btn('<span class="formatSample">'+f.sample+'</span><span class="studyTitle"><b>'+f.name+'</b><small>'+f.detail+'</small></span>'+
    '<span class="studyCheck" aria-hidden="true">'+(selected?'✓':'')+'</span>','studyStyle:'+k,'studyFormat','aria-pressed="'+selected+'"')
  }).join('');
  panel('巩固题型','<p class="studyTip">从下一组背词开始生效。冒险中的题型比例仍由难度决定。</p>'+
   '<div class="studyVolumes">'+items+'</div><div class="actions">'+btn('返回学习计划','studyHome')+'</div>',dashboard,'探险书屋　/　每日背词')
 }
 function dashboard(){
  screen='plan';
  const a=p.stats(),weekdays='日一二三四五六',last=new Date(a.day*86400000).getUTCDay();
  const peak=Math.max(1,...a.week.map(l=>l.fresh+l.due));
  const bars=a.week.map((l,i)=>{
   const n=l.fresh+l.due;
   return '<div title="'+prettyDay(a.day-6+i)+'，新学 '+l.fresh+' 词，复习 '+l.due+' 词"><b>'+n+'</b>'+
    '<div><span style="height:'+100*l.due/peak+'%"></span><span style="height:'+100*l.fresh/peak+'%"></span></div>'+
    '<small>'+(i===6?'今':weekdays[(last+1+i)%7])+'</small></div>'
  }).join('');
  const count=(k,t,n)=>btn('<span>'+t+'</span><strong>'+n+'</strong>'+icon('arrow'),'studyList:'+k,'studyCount');
  const progress=Math.min(100,a.newToday/a.goal*100);
  const summary='<div class="studyToday"><section class="studyQuota"><div class="studyRing" style="--done:'+progress+'%"><div><b>'+a.newToday+'<small> / '+a.goal+'</small></b><span>今日新词</span></div></div>'+
   '<div class="studyNumbers"><b>已复习 <em>'+a.reviewToday+'</em> 词</b><b>连续学习 <em>'+a.streak+'</em> 天</b><small>已学或标熟 '+a.studied+' / '+a.total+'</small></div></section>'+
   '<section class="studyChart"><div class="studyTop"><b>近七天</b><small><i></i>新词　<i></i>复习</small></div><div class="studyBars">'+bars+'</div></section></div>';
  panel('每日背词',choices()+summary+
   '<div class="studyCounts">'+count('due','待复习',a.due)+count('hard','难词',a.hard)+count('known','熟词',a.known)+'</div>'+
   '<div class="studyOptions">'+
   picker('每日新词','studyGoal',goals.map(n=>[n,n+' 词']),a.goal)+
   picker('自动发音','studyAuto',frBand(s.band)?[['off','关闭'],['fr','法语常速'],['slow','法语慢速']]:[['off','关闭'],['uk','英式'],['us','美式']],autoVoice())+'</div>'+
   '<p class="studyTip">'+(a.pending?'本组已保存，仍用原题型。切换词书后可随时回来继续。':a.due?'先练到期词，再学新词。冒险错词也会在这里出现。':a.newToday>=a.goal?'今天的新词目标已达成，可继续加练。':'每组最多 5 词。先回想词义，再看释义和例句，最后做题巩固。')+'</p>'+
   '<div class="actions">'+btn(icon('book')+'错词图鉴','studyBook')+main(icon('play')+goText(a),'studyGo')+'</div>'+
   '<small class="studyInfo">按本地日期统计。按期独立答对后，间隔从 1 天逐步延长到 3、7、14、30 天。释义待审校。</small>',
   exit,prettyDay(a.day)+'　/　新冒险 · '+(s.followBook?'跟随每日词书':grades[profile.expeditionBand]+'词汇'))
 }
 function listPage(filter,n=0){
  tab=filter;screen='list';
  const title={hard:'难词',known:'熟词',due:'待复习',all:'学习记录'}[filter];
  const ids=p.list(filter),size=8,pages=Math.max(1,Math.ceil(ids.length/size));
  page=Math.min(pages-1,Math.max(0,n));
  const rows=ids.slice(page*size,(page+1)*size).map(id=>{
   const w=p.lookup(id),m=s.cards[id];
   const detail=Object.entries(m.forms||{}).map(([mode,v])=>formatFor(s.band)[mode]?.name+' '+v.right+' / '+(v.right+v.wrong)).join('　');
   return '<article><div>'+term(w)+'　'+pos(w)+' '+enc(w.zh)+
    '<small>'+reviewWhen(m)+(detail?'　·　答对 '+detail:'')+'</small></div>'+
    '<div class="studyListOps">'+audio(w)+(m.known?btn('恢复复习','studyRestore:'+id,'studyPick'):m.hard?btn('移出难词','studyUnstar:'+id,'studyPick'):'')+'</div></article>'
  }).join('');
  const empty={hard:'在单词卡上点星标，就能在这里单独练习。',known:'在看完释义后，可以把确定不需要复习的词标为熟词。',due:'今天没有到期词。',all:'本级暂无学习记录。'}[filter];
  const train=filter==='hard'&&ids.length&&!p.batch()?main('练习 '+Math.min(5,ids.length)+' 个难词','studyHard'):filter==='due'&&ids.length?main(goText(p.stats()),'studyGo'):'';
  panel(title+' · '+ids.length,'<div class="studyShelf">'+(rows||'<p>'+empty+'</p>')+'</div>'+
    (pages>1?'<div class="wordPages">'+btn('上一页','studyPage:'+(page-1),'mBtn',page===0?'disabled':'')+'<span>'+ (page+1)+' / '+pages+'</span>'+btn('下一页','studyPage:'+(page+1),'mBtn',page===pages-1?'disabled':'')+'</div>':'')+
    '<div class="actions">'+btn('返回计划','studyHome')+train+'</div>',dashboard,'探险书屋　 /　'+grades[s.band])
 }
 function meaning(w,show){
  const aliases=(w.accept||[]).filter(v=>G.norm(v)!==G.norm(w.lemma));
  return '<div class="studyTerm">'+term(w)+'<div>'+audio(w)+'</div></div>'+
   (show?'<p class="studyDefinition">'+pos(w)+'　'+enc(w.zh)+'</p>'+
   (w.theme?'<small>'+enc(w.theme)+'</small>':'')+
   (aliases.length?'<small>也可拼作 '+aliases.map(enc).join(' / ')+'</small>':'')+
   (w.example?'<blockquote lang="'+lang(w)+'">'+enc(w.example)+'</blockquote>'+(w.exampleZh?'<small>'+enc(w.exampleZh)+'</small>':''):''):'<p class="studyMeaning">回想一下这个词的中文意思</p>')
 }
 function spell(w,t){
  const lengths=[...new Set(w.accept.map(x=>x.length))].join(' / ');
  const french=w.lang==='fr';
  return '<div class="studySpell">'+(w.cloze?'<blockquote lang="'+lang(w)+'">'+enc(w.cloze)+'</blockquote>':'')+
   '<form id="studyForm" class="form"><input id="studyInput" type="text" name="word" lang="'+lang(w)+'" aria-label="拼写单词" placeholder="'+(french?'只写词头，保留重音':'输入完整单词')+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="text" maxlength="48" required value="'+enc(t.draft)+'">'+
   '<button class="action primary" type="submit">核对</button></form>'+
   (french?root.FogFrench.keys():'')+
   (t.hint?'<small>首字母 '+enc(w.lemma[0])+'　·　'+lengths+' 个字母　·　提示后明天再测</small>':btn('看提示','studyHint','studyLink'))+'</div>'
 }
 function task(){
  const g=p.batch();if(!g){dashboard();return}
  screen='task';
  const q=g.phase==='ask'?p.question():null,t=p.current(),w=p.lookup(t.id),mark=s.cards[t.id]?.hard;
  const reveal=g.phase==='back',check=g.phase==='checked',learn=g.phase==='show'||reveal;
  const title=learn?'学习新词':g.type==='fresh'?'组内巩固':g.type==='hard'?'难词加练':'到期复习';
  const index=learn?g.index+1:g.finished+(check&&t.ok?1:0);
  let content='',actions='',after='';
  if(learn){
   content=meaning(w,reveal);
   if(!reveal){
    after='选择「不认识」会自动加入难词。';
    actions=['认识','模糊','不认识'].map((name,i)=>btn(name,'studyRate:'+['yes','maybe','no'][i],'action studyRate'+i)).join('')
   }else{
    actions=btn('标为熟词','studyKnown')+main(g.index+1<g.items.length?'下一个词':'进入巩固','studyNext');
    after='标为熟词后将跳过巩固和自动复习，可在熟词页恢复。'
   }
  }else if(check){
   content='<div class="studyVerdict '+(t.ok?'accent':'red')+'">'+(t.ok?icon('check')+' 回答正确':icon('retry')+' 再记一次')+'</div>'+
    meaning(w,true)+(!t.ok&&t.input?'<p class="studyMistake">刚才的回答　'+enc(t.input)+'</p>':'');
   const left=g.queue.length===1;
   if(!t.ok&&t.tries>=2)actions+=btn('明天再练','studyLater');
   actions+=main(t.ok&&left?'本组小结':!t.ok&&left?'立即再试':'继续','studyNext');
   after=t.ok?reviewWhen(s.cards[t.id]):left?'看清释义后，重新独立作答。':'这个词已放回本组，稍后再试。'
  }else if(q){
   const prompts=w.lang==='fr'?{A:'选出正确的中文意思',B:'选出对应的法语表达',C:'拼写法语词头，不加冠词，保留重音'}:{A:'选出正确的中文意思',B:'选出对应的英文单词',C:'根据词义拼写英文'};
   content='<small>'+prompts[q.mode]+'</small>'+
    '<div class="studyPrompt '+(q.mode==='A'?'english':'')+'"><span lang="'+(q.mode==='A'?lang(w):'zh')+'">'+enc(q.stem)+'</span> <small>'+pos(w)+'</small></div>'+
    (q.mode==='A'?audio(w):'');
   actions=q.mode==='C'?spell(w,t):'<div class="mechOpts">'+q.options.map((x,i)=>btn('<kbd>'+(i+1)+'</kbd>'+enc(x),'studyPick:'+i)).join('')+'</div>';
   after=btn('想不起来，查看答案','studyPass','studyLink')
  }
  const trail='<div class="studySegments">'+g.items.map((m,i)=>'<i class="'+(m===t?'now':m.done||learn&&i<g.index?'seen':'')+'"></i>').join('')+'</div>';
  panel(title,trail+'<div class="studyTop">'+btn(icon('return')+' 返回计划','studyHome','studyLink')+
   btn(icon('star')+(mark?'已加入难词':'加入难词'),'studyStar','studyLink studyBookmark','aria-pressed="'+!!mark+'"')+'</div>'+
   '<section class="studyCard">'+content+'</section>'+
   '<div class="'+(q?'studyAnswer':'actions studyFooter')+'">'+actions+'</div><div class="studyAfter">'+after+'</div>',
   dashboard,grades[s.band]+'　 /　'+(learn?'浏览 ':'已完成 ')+index+' / '+g.items.length+(t.tries&&!check?'　·　重试':''));
  const input=single('studyInput'),form=single('studyForm');
  if(q?.mode==='C'&&form&&input){
   form.onsubmit=e=>{e.preventDefault();if(screen==='task'&&p.current()===t&&g.phase==='ask')checkAnswer(input.value)};
   input.oninput=()=>{t.draft=input.value;save()};
   if(w.lang==='fr')root.FogFrench.bind(input,single('panel'));
   input.focus()
  }
  save();
  if((g.phase==='show'||check&&t.question.mode!=='A'||q?.mode==='A')&&autoVoice()!=='off')root.FogVoice?.speak?.(w,autoVoice())
 }
 function summary(group){
  screen='summary';
  const passed=total(group.items,t=>t.done==='pass'),skipped=total(group.items,t=>t.done==='known'),later=total(group.items,t=>t.done==='later');
  const a=p.stats();
  const rows=group.items.map(t=>{
   const w=p.lookup(t.id);
   return '<article><div>'+term(w)+'　'+enc(w.zh)+'<small>'+reviewWhen(s.cards[t.id])+(t.tries>1?'　·　重试 '+(t.tries-1)+' 次':'')+'</small></div>'+audio(w)+'</article>'
  }).join('');
  const line=['本组通过 '+passed+' 词',group.tried?'无提示首答正确 '+group.firstOK+' / '+group.tried:'',skipped?'标熟 '+skipped+' 词':'',later?'明天重试 '+later+' 词':''].filter(Boolean).join('　·　');
  panel('本组小结','<p class="studyTip">'+line+'</p><div class="studyShelf">'+rows+'</div>'+
   '<div class="actions">'+btn('返回计划','studyHome')+main(goText(a),'studyGo')+'</div>',dashboard,
   grades[s.band]+'　 /　今日新词 '+a.newToday+' / '+a.goal+'　·　已复习 '+a.reviewToday)
 }
 function checkAnswer(value){
  const t=p.current();
  if(p.answer(value)){delete t.draft;task()}
 }
 function advance(choice){
  const result=p.advance(choice);
  save();if(result)summary(result);else task()
 }
 function act(k,v){
  if(k==='study'){open();return true}
  if(view()!=='study'||!k.startsWith('study'))return false;
  if(k==='studyHome')dashboard();
  else if(k==='studyShelf')selectBook(v);
  else if(k==='studyLanguage'&&(screen==='daily'||screen==='expedition'))selectBook(screen,v);
  else if(k==='studyFormats')selectFormat();
  else if(k==='studyChoose'&&(screen==='daily'||screen==='expedition')){
   const value=v==='follow'?'follow':+v;
   p.update(screen==='daily'?'band':'expedition',value);save();dashboard()
  }else if(k==='studyStyle'&&screen==='formats'){
   p.update('style',v);save();dashboard()
  }
  else if(k==='studyBook')book();
  else if(k==='studyList'&&['hard','due','known','all'].includes(v))listPage(v);
  else if(k==='studyPage')listPage(tab,+v);
  else if(k==='studyUnstar'||k==='studyRestore'){
   p.mark(v,k==='studyRestore'?'known':'hard');save();listPage(tab,page)
  }else if(k==='studyGo'||k==='studyHard'){
   if(p.begin(k==='studyHard'?'hard':'plan'))task();else listPage('all')
  }else if(screen==='plan'){
   const map={studyGoal:'goal',studyAuto:'auto'};
   if(map[k]){p.update(map[k],k==='studyGoal'?+v:v);save();dashboard()}
  }else if(screen==='task'&&p.batch()){
   const t=p.current(),phase=p.batch().phase;
   if(k==='studyStar'){p.mark(t.id,'hard');save();const el=single('panel')?.querySelector?.('.studyBookmark');
    if(el){const marked=!!s.cards[t.id]?.hard;el.setAttribute('aria-pressed',String(marked));el.innerHTML=icon('star')+(marked?'已加入难词':'加入难词')}
   }else if(k==='studyRate'&&phase==='show'){p.rate(v);task()}
   else if(k==='studyKnown'&&phase==='back')advance('known');
   else if(k==='studyLater'&&phase==='checked'&&!t.ok&&t.tries>=2)advance('later');
   else if(k==='studyNext'&&(phase==='back'||phase==='checked'))advance();
   else if(k==='studyHint'&&phase==='ask'){p.hint();task()}
   else if(k==='studyPass'&&phase==='ask')checkAnswer(null);
   else if(k==='studyPick'&&phase==='ask')checkAnswer(t.question?.options?.[+v])
  }
  return true
 }
 if(typeof document!=='undefined')document.addEventListener('keydown',event=>{
  if(view()!=='study'||screen!=='task'||event.repeat||event.altKey||event.ctrlKey||event.metaKey||
    event.target?.tagName==='INPUT'||!p.batch())return;
  const g=p.batch(),t=p.current();
  if(g.phase==='ask'&&t.question?.options&&/^[1-4]$/.test(event.key)){
    event.preventDefault();act('studyPick',String(+event.key-1))
  }
 });
 function autoFor(w){
  return w?.lang==='fr'?s.autoFr:s.auto
 }
 function voiceFor(w){
  const mode=autoFor(w);
  return mode&&mode!=='off'?mode:(w?.lang==='fr'?'fr':'us')
 }
 function setAuto(kind,value){
  p.update(kind==='fr'?'autoFr':'autoEn',value)
 }
 function voicePrefs(){
  return {en:s.auto,fr:s.autoFr}
 }
 return {open,act,record:p.record,stats:p.stats,autoFor,voiceFor,setAuto,voicePrefs}
}
root.createStudy=createStudy;
})(typeof window==='undefined'?globalThis:window);

// 署名：Codex（OpenAI）｜2026-12-27｜法术按实际命中敌人记录两面夹击，F5 施法不计作截频。
// 署名：Codex（OpenAI）｜2026-12-25｜冻结本局哨站服务，结算委托，编排出发目标、印记回收、手册和工匠装备。
// 署名：Codex（OpenAI）｜2026-12-27｜两面夹击按实际受击实例核对主击、分击、潮汐与溅射，排除敌招造成的减员。
(function(root){
'use strict';
const has=(r,id)=>root.FogStation.has(r,id),used=(r,id)=>root.FogStation.used(r,id);
const manuals={
 A01:['attack','tide'],A03:['light','drain'],A09:['attack','fork'],A10:['attack','pierce'],A11:['light','split'],A12:['light','last'],
 B01:['shield','echo'],B03:['shield','thin'],B07:['shield','wall'],B08:['shield','double'],B09:['heal','slow'],B10:['heal','mini']
};
const prints={A04:'weapon',B04:'armor',C04:'accessory',D04:'relic'};
function craftData(){
 const station=root.FogStationData,gear=root.FogGear,defs=root.RELICS;
 if(!station||!gear||!defs)return;
 const shape='<svg viewBox="0 0 48 48" fill="none" stroke="#ffde95" stroke-width="2.6"><circle cx="24" cy="24" r="20" fill="#43344a"/><path d="M15 10h18v28l-9-7-9 7z" fill="#308783"/><path d="M19 17h10m-10 6h8"/></svg>';
 for(const [id,slot] of Object.entries(prints)){
  const {name,effect}=station.dict[id],data={id,name,slot,desc:effect,source:'巡游工匠',family:'工匠图纸'};
  if(slot==='relic')Object.defineProperty(defs,id,{value:{...data,tag:'双向互译',shape:'##',tier:2,size:2,number:'工匠',power:[2,3,4],values:['2 点','3 点','4 点'],color:'#83dfc1',excludes:[],noLine:false}});
  else Object.defineProperty(gear.items,id,{value:data})
 }
 const old=root.relicArt,art=root.gearArt;
 root.relicArt=id=>id==='D04'?shape:old?.(id);
 root.gearArt=id=>({A04:'maul',B04:'shell',C04:'prism'})[id]?art?.(({A04:'maul',B04:'shell',C04:'prism'})[id]):art?.(id)
}
craftData();
function init(r,p){
 Object.assign(r.station,{kit:{},learned:{},used:{},clears:{},craft:{},pins:[],parcels:{},visits:{},oldErrors:Object.keys(p.journal||{}),shop:{},cleared:0,firstStamp:null})
}
const adj=(t,c)=>Math.abs(t.x-c.x)+Math.abs(t.y-c.y)===1;
const patrol=m=>!m.main&&!m.wild?.echo;
function sync(r){
 const s=r?.station;if(!s||r.training||r.done)return;
 if(!r.battle){
  for(const id of ['A04','B04','C04'])s.craft[id]=Object.values(r.gear?.slots||{}).includes(id);
  s.craft.D04=r.pack?.items?.D04?(r.lit?.item==='D04'?(r.lit.strong?4:3):r.lit?.parallel==='D04'?3:2):0
 }
 const tiles=r.tiles;
 s.pins=s.pins.filter(i=>!tiles[i]?.field?.site?.used);
 for(let i=1;i<tiles.length;i++){
  const t=tiles[i],a=Math.ceil(i/6),mobs=t.field?.mobs||[];
  if(has(r,'G08')&&!s.hunt&&mobs.filter(patrol).length>=2&&i%6)s.hunt=i;
  if(!t.cleared||s.clears[i])continue;
  s.clears[i]=true;s.cleared=Math.max(i,s.cleared);
  if(s.loan){r.gold=Math.max(0,r.gold-10);s.loan=false}
  if(! (i%6))continue;
  if(has(r,'C01')&&t.from<i-1&&!s.parcels[a])s.parcels[a]={index:i};
  if(s.sealed&&t.quest)s.journey=(s.journey||0)+1;
  if(has(r,'C08')&&!s.loop){
   const near=tiles.slice(0,i).map((c,j)=>c.cleared&&adj(t,c)?j:-1).filter(j=>j>=0);
   if(near.length>=2)s.loop=near.slice(0,2)
  }
  if(has(r,'C10')&&t.biome===s.target)s.guide=true;
  if(s.guide&&!s.marked){
   const p=tiles.findIndex(c=>c.field?.site&&!c.field.site.used);
   if(p>=0){s.marked=p;used(r,'C10')}
  }
 }
 if(s.cleared>=5&&s.escort==='active')s.escort='arrived';
 if(s.cleared>=5&&s.patient==='active')s.patient='arrived'
}
function routes(r,cards,cfg){
 const s=r.station,n=r.tiles.length;
 if(!s||!cards||n%6===0||r.training)return;
 const types=['echo','tide','fracture','lantern','wind','cargo','prism','furnace'];
 const force=k=>{
  if(!Number.isInteger(k)||!types[k]||cards.some(c=>c.biome===k))return;
  const other=r.diversion?.n===n&&r.diversion.index===1?2:1;
  Object.assign(cards[other],{biome:k,task:types[k],enemy:['moss','crab','crab','moth','moss','moth','moth','crab'][k],perk:[0,1,2,1,0,2,1,0][k]})
 };
 if(has(r,'E05')&&n===3&&!s.spotted)force(s.target);
 if(has(r,'E06')&&n===7)force(s.returnZone);
 if(has(r,'E07')&&n===1&&[1,2].includes(s.flip)){cards[0].task=types[cards[0].biome];cards[s.flip].task='guard'}
}
function expanded(r,cards){
 const n=r.tiles.length-1,t=r.tiles[n],s=r.station;if(!s)return;
 if(n<=3&&cards.some(c=>c.biome===s.target)){
  if(n===3&&!s.spotted)used(r,'E05');s.spotted=true
 }
 if(n===1&&s.flip)used(r,'E07');
 if(n===7&&s.returnZone!=null)used(r,'E06');
 if(n===4&&has(r,'E08')&&s.watchRoute===t.biome&&t.quest){s.watch=4;used(r,'E08')}
 if(t.kind!=null){
  if(s.firstStamp===null&&t.kind!==2)s.firstStamp=n;
  if(s.bend==null&&(t.kind===1||t.kind>=4))s.bend=n
 }
}
function getParty(r,ids,G,mode){
 const s=r.station;if(!s||!ids?.length||r.pos%6===0)return ids;
 const mobs=r.tiles[r.pos].field.mobs,m=mobs.find(e=>e.id===ids[0]);if(!m)return ids;
 if(mode==='alone'&&has(r,'G05')&&!s.used.G05&&!m.main)return [ids[0]];
 if(mode==='plus'&&has(r,'G06')&&!s.used.G06&&ids.length<3){
  const d=x=>Math.hypot(m.x-x.x,m.z-x.z);
  const extra=mobs.filter(x=>!x.dead&&!x.passive&&!x.main&&!ids.includes(x.id)&&d(x)<=16&&G.groupPreview(r,[...ids,x.id])).sort((x,y)=>d(x)-d(y))[0];
  if(extra)return [...ids,extra.id]
 }
 return ids
}
function begin(r,mode){
 const s=r.station,b=r.battle;if(!s||r.training)return;
 if(mode==='alone')used(r,'G05');if(mode==='plus')used(r,'G06');
 const main=b.foes.findIndex(f=>r.tiles[r.pos].field.mobs.some(m=>m.id===f.mobId&&m.main));
 const samples=[];
 s.sampled??=[];
 b.foes.forEach(({kind},i)=>{
  if(!/^(M\d\d|moss|crab|moth)$/.test(kind)||s.sampled.includes(kind))return;
  samples.push(i)
 });
 for(const i of samples)if(!s.sampled.includes(b.foes[i].kind))s.sampled.push(b.foes[i].kind);
 if(b.foes.some(f=>f.armor>0))s.hadArmor=true;
 b.contract={main,seen:[],life:false,cast:false,first:null,samples};
 if(b.step%6&&main>=0)s.metGuard=true
}
function order(b){
 const c=b?.contract;if(!c||c.first!==null)return;
 const d=b.foes.findIndex(e=>e.hp<=0);if(d>=0)c.first=d
}
function tick(r,changes){
 const c=r.battle?.contract;if(!c)return;
 if(changes.some(m=>m.loss>0))c.life=true;
 if(changes.some(e=>c.samples?.includes(e.i)&&(e.move?.damage||0)>0))c.cast=true;
 if(r.battle.foes.some(f=>f.armor>0))r.station.hadArmor=true;
 order(r.battle)
}
function cast(r,k,move){
 const b=r.battle,c=b.contract;if(!c)return;
 if(move.spell){
  for(const i of move.hitTargets)if(!c.seen.includes(i))c.seen.push(i)
 }else if(k===0||k===2){
  // 引擎只单列一名副目标。优先用本次攻击的完整受击名单，兼容没有战技钩子的调用。
  const tide=k===2&&(b.station?.kit||r.station.kit)?.attack==='tide';
  b.foes.forEach((_,i)=>{
   const side=c.sideHits?.includes(i)??(i===move.sideTarget&&move.sideAmount>0||tide&&move.amount>0&&i!==c.first);
   const hit=i===move.target?move.amount>0:side;
   if(hit&&!c.seen.includes(i))c.seen.push(i)
  })
  delete c.sideHits
 }
 if(move.stripped>0||b.foes.some(f=>f.armor>0))r.station.hadArmor=true;
 if(!move.spell&&k===4&&((move.stripped>0&&!b.foes[move.target]?.armor)||(!r.station.hadArmor&&r.pos>=9&&move.amount>0)))c.jam=true;
 order(b)
}
function afterBattle(r){
 const s=r.station,b=r.battle,c=b?.contract;if(!c||b.over!=='win'||c.done||!(r.pos%6))return;
 c.done=true;const gifts=[];
 function pay(id,ok,gold){
  if(!ok||!has(r,id)||s.used[id])return;
  if(gold)r.gold+=gold;else r.rerolls++;
  used(r,id);gifts.push(root.FogStationData.dict[id].name+(gold?' +'+gold+' 金':' +1 券'))
 }
 pay('G07',c.main>=0&&b.foes.length>1&&c.first===c.main,10);
 pay('G09',c.cast,6);
 if(c.main>=0&&has(r,'G10'))s.clean=c.life?0:(s.clean||0)+1;
 pay('G10',s.clean>=2,0);pay('G11',c.jam,8);
 pay('G12',b.foes.length>1&&b.foes.every((_,i)=>c.seen.includes(i)),10);
 if(s.watch===r.pos&&c.main<0&&r.tiles[r.pos].cleared&&!s.watched){s.watched=true;r.gold+=10;gifts.push('轮值日 +10 金')}
 if(gifts.length)b.stationNote=gifts.join('　·　')
}
root.FogServices={has,used,manuals,prints,init,sync,routes,expanded,getParty,begin,cast,tick,afterBattle,patrol};
})(window);

// 署名：Codex（OpenAI）｜2026-12-25｜旧物柜首箱换件、寄存与预订、形状预览、弯印打样、备用互换和钱袋改领。
(function(root){
'use strict';
const relic=id=>root.RELICS[id];
const station=(r,id)=>!r.training&&root.FogStation?.has(r,id);
const used=(r,id)=>root.FogStation?.used(r,id);
const valid=(r,id)=>!!relic(id)&&!r.relics.includes(id)&&(!root.FogAscent||root.FogAscent.allowed(r,id));
const ordinary=r=>r.pos>0&&r.pos%6!==0;
const act=r=>Math.max(1,Math.ceil(r.pos/6));
const open=r=>r&&!r.training&&!r.done&&!r.battle&&r.tiles[r.pos]&&!r.tiles[r.pos].chest;
const ledger=r=>r.station.locker??={};
function replaceable(r,pool,id,second){
 // 首箱不在这里扩池。确认领取时，替换同档的未领件，保留收藏家第二候选。
 if(!valid(r,id)||id===second)return null;
 if(pool.includes(id))return id;
 return pool.find(k=>valid(r,k)&&k!==second&&relic(k).tier===relic(id).tier&&
    !relic(id).excludes.some(other=>pool.includes(other)&&k!==other))||null
}
function corner(r,P,id){
 const kind=r.tiles[r.station.bend]?.kind;
 if(![1,4,5,6].includes(kind)||!r.stamps.includes(kind)||!r.pack||relic(id).excludes.some(k=>r.pack.items[k]))return null;
 const board=Array(P.width*P.height).fill(null);
 for(const [k,pose] of Object.entries(r.pack.items)){
  for(const i of P.cells(k,pose)||[])board[i]=k
 }
 const centers=new Map();
 for(let at=0;at<board.length;at++){
  const seal={kind,at,rot:0},sites=P.cells('seal',seal);
  if(!sites||board[at])continue;
  const [a,b]=sites.slice(1).map(i=>board[i]);
  if(a&&b&&a!==b)centers.set(at,seal)
 }
 if(!centers.size)return null;
 for(let at=0;at<board.length;at++)for(let rot=0;rot<4;rot++){
  const pose={at,rot},cells=P.cells(id,pose);
  if(!cells||cells.some(x=>board[x]))continue;
  const center=cells.find(x=>centers.has(x));
  if(center!=null)return {seal:centers.get(center),pose}
 }
 return null
}
function offers(r,G,P){
 const t=r.tiles[r.pos],roll=t.reroll||0,s=r.station,l=s?.locker||{};
 const order=root.FogCrew.offers(r,G,roll).filter(k=>valid(r,k));
 const size=r.job==='collector'&&!r.extraChest?.[act(r)]&&order.length>1?2:1;
 const choices=order.length?order.slice(0,size):['heart'];
 const meta={order,size,choices,options:[],holds:[],reserve:[],messages:[],poses:{}};
 if(!s||r.training||!order.length)return meta;
 let priority;
 if(!roll&&r.pos===4&&station(r,'D06')){
  priority=order.find(k=>relic(k).size===s.size);
  if(priority)meta.messages.push('大件寻访 · '+s.size+' 格优先')
 }
 if(!roll&&r.pos===7&&station(r,'D12')&&order.includes(l.reserved)){
  priority=l.reserved;meta.messages.push('压箱合同 · 已送到')
 }
 if(priority){
  if(choices[1]===priority)choices[1]=choices[0];
  choices[0]=priority
 }
 const second=choices[1];
 if(r.pos===0){
  if(station(r,'D01')&&!roll){
   const options=['salt','badge',...(station(r,'D03')?['bottle','timer']:[])];
   for(const id of options){
    const replace=replaceable(r,r.relicPool,id,second);
    if(replace&&id!==choices[0])meta.options.push({id,replace})
   }
   meta.title='首箱指定'
  }
  if(station(r,'D12')&&!r.tiles[7]?.chest)meta.reserve=order.filter(k=>[3,4].includes(relic(k).size))
 }
 if(ordinary(r)){
  if(station(r,'D05')){
   if(!l.ordinary)meta.holds=choices.filter(k=>relic(k)?.size<=2);
   if(l.held&&order.includes(l.held)){
    meta.title='取回寄存';
    if(!choices.includes(l.held))meta.options.push({id:l.held});
    meta.messages.push('寄存的'+relic(l.held).name+'仅保留到本次领取')
   }
  }
  if(s.firstStamp!=null&&!l.endDone&&station(r,'D09')){
   meta.title='端点寄送';
   meta.options=order.filter(id=>relic(id).size===1&&!choices.includes(id)).map(id=>({id}));
   if(!meta.options.length)meta.messages.push(choices.some(k=>relic(k)?.size===1)?'端点已在候选中':'单格遗物已收齐')
  }
  if(s.bend!=null&&!l.cornerDone&&station(r,'D10')){
   meta.title='角位打样';
   for(const id of order){
    if(id===second)continue;
    const place=corner(r,P,id);
    if(place){meta.options.push({id});meta.poses[id]=place}
    if(meta.options.length===2)break
   }
   meta.messages.push(meta.options.length?'选中打样并领取后，自动摆入弯印中心':'暂无可用角位，调整背包后可再看')
  }
 }
 meta.selected=meta.options.find(o=>o.id===t.lockerPick);
 if(meta.selected)choices[0]=meta.selected.id;
 return meta
}
function toggle(r,G,P,field,id){
 if(!open(r))return false;
 const m=offers(r,G,P),t=r.tiles[r.pos];
 const choices={lockerPick:m.options.map(x=>x.id),lockerHold:m.holds,lockerReserve:m.reserve};
 if(!choices[field]?.includes(id))return false;
 if(t[field]===id)delete t[field];else t[field]=id;
 return true
}
function nextRoll(r,G,different=false){
 if(!open(r)||!r.rerolls)return null;
 const t=r.tiles[r.pos],was=t.offer?.filter(k=>relic(k))||[];
 if(!was.length||different&&(!station(r,'D08')||r.station.locker?.rerolled))return null;
 const allowed=id=>valid(r,id)&&!was.includes(id)&&(!different||relic(id).size!==relic(was[0]).size);
 if(!r.relicPool.some(allowed))return null;
 for(let i=1;i<=100;i++){
  const n=(t.reroll||0)+i;
  const ids=root.FogCrew.offers(r,G,n).filter(id=>valid(r,id)).slice(0,was.length);
  if(different?allowed(ids[0]):ids.some(allowed))return {n,ids}
 }
 return null
}
function peek(r,G){
 return station(r,'D07')&&!r.spentTickets?.[act(r)]?nextRoll(r,G):null
}
function roll(r,G,different=false){
 const next=nextRoll(r,G,different);
 if(!next)return false;
 const t=r.tiles[r.pos];
 if(station(r,'D07')&&!r.spentTickets?.[act(r)])used(r,'D07');
 if(different)used(r,'D08');
 if(station(r,'D08'))ledger(r).rerolled=true;
 delete t.lockerPick;delete t.lockerHold;
 t.reroll=next.n;r.rerolls--;root.FogRelics.ticket(r,G.buffs(r));return true
}
function pairs(r){
 if(!open(r)||r.pos!==6||!station(r,'D11')||r.station.used?.D11||!r.pack)return [];
 const pool=r.relicPool||[],out=[];
 for(const from of r.relics){
  if(!pool.includes(from)||r.pack.items[from])continue;
  for(const to of pool)if(valid(r,to)&&relic(to).tier===relic(from).tier)out.push([from,to])
 }
 return out
}
function swap(r,P,from,to){
 if(!pairs(r).some(([a,b])=>from===a&&to===b))return false;
 r.relics[r.relics.indexOf(from)]=to;
 // 已手动收起的备用件换入后仍在备用栏，不能挤占空位或移动印记。
 r.pack.known=r.relics.slice();P.ensure(r);used(r,'D11');return true
}
function payout(r){
 if(!open(r)||r.station?.locker?.coin)return '';
 return station(r,'H07')?'H07':station(r,'H08')?'H08':''
}
function coin(r,variant=''){
 const service=payout(r);
 if(!open(r)||!r.tiles[r.pos].offer?.includes('coin')||variant&&variant!==service)return false;
 if(service)ledger(r).coin=true;
 if(variant==='H07'){r.gold+=9;r.rerolls++}
 else if(variant==='H08')r.station.voucher=25;
 else r.gold+=20;
 if(variant)used(r,variant);
 return true
}
function confirm(r,P,m,id){
 if(!r.station||r.training)return;
 const s=r.station,t=r.tiles[r.pos],l=ledger(r);
 if(m.selected?.id===id&&m.selected.replace&&m.selected.replace!==id){
  const i=r.relicPool.indexOf(m.selected.replace);
  if(i>=0)r.relicPool[i]=id
 }
 if(r.pos===0&&m.reserve.includes(t.lockerReserve)&&t.lockerReserve!==id){
  l.reserved=t.lockerReserve;used(r,'D12')
 }
 if(l.reserved===id||r.pos===7)delete l.reserved;
 if(r.pos===4&&!t.reroll&&m.choices[0]&&relic(m.choices[0])?.size===s.size)used(r,'D06');
 if(ordinary(r)){
  if(station(r,'D05')){
   if(!l.ordinary&&t.lockerHold!==id&&m.holds.includes(t.lockerHold)){
    l.held=t.lockerHold;used(r,'D05')
   }else delete l.held;
   l.ordinary=true
  }
  if(station(r,'D09')&&s.firstStamp!=null&&!l.endDone){
   if(m.selected)used(r,'D09');
   l.endDone=true
  }
  if(station(r,'D10')&&s.bend!=null&&!l.cornerDone){
   const layout=m.poses[id];
   if(m.selected?.id===id&&layout){
    P.ensure(r);
    P.tryMove(r,id,layout.pose,true);
    P.tryMove(r,'seal',layout.seal,true);
    used(r,'D10')
   }
   l.cornerDone=true
  }
 }
 if(l.held===id)delete l.held;
 delete t.lockerPick;delete t.lockerHold;delete t.lockerReserve
}
root.FogLocker={offers,toggle,nextRoll,peek,roll,pairs,swap,payout,coin,confirm,corner};
})(window);

// 署名：Codex（OpenAI）｜2026-12-27｜接入既有法术的自由栏显示与反馈。
// 署名：Codex（OpenAI）｜2026-12-26｜宝箱领书页显示法术图标、自由装配栏位及充能费用。
// 署名：Codex（OpenAI）｜2026-12-25｜设置中的双页图鉴、独立装备栏、箱位和战利品交互。
// 署名：Codex（OpenAI）｜2026-12-25｜动态图鉴、分局遗物和区域装备、换领与验货员双取。
(function(root){
'use strict';
root.createCollection=function({run,profile,G,P,icon,btn,main,dialog,close,pause,help,tools,save,sound,toast,hud,explore,result,view}){
 const A=root.FogGear,items=A.items,relics=root.RELICS;
 const marks=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ'],labels={weapon:'武器',armor:'防具',accessory:'饰品',a1:'饰品一',a2:'饰品二'};
 const slots=['weapon','armor','a1','a2'],blank={weapon:'随身短刃',armor:'勘探服',a1:'空位',a2:'空位'};
 const gearIcon=s=>icon(s==='weapon'?'sword':s==='armor'?'shield':'diamond');
 const drawing=id=>relics[id]?relicArt(id):gearArt(id);
 const name=id=>relics[id]?.name||items[id]?.name||({coin:'旧钱袋',heart:'血晶',bandage:'绷带'})[id];
 const color=id=>relics[id]?.color||({moss:'#acdc90',crab:'#ffa47c',moth:'#b59bff',boss:'#ffdb84'})[items[id]?.family]||'#e2c48e';
 const tint=id=>'style="--tint:'+color(id)+'"';
 const tileArt=id=>'<i class="objectArt" '+tint(id)+'>'+drawing(id)+'</i>';
 function shape(o){
   const rows=o.shape.split('/');
   return '<span class="poly" aria-label="占 '+o.size+' 格" style="--cols:'+rows[0].length+';--tint:'+o.color+'">'+rows.join('').split('').map(c=>'<i class="'+(c==='#'?'filled':'')+'"></i>').join('')+'</span>'
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜遗物按名称、编号、效果、方向与格数检索，显示互斥、真实宝箱候选及逐件战后回复。
 let returnTo=close,tab='relic',filter='all',selected='salt',family='',query='';
 // 署名：Codex（OpenAI）｜2026-12-25｜设置加入八地怪物图鉴，沿用进入设置时的返回位置。
 // 署名：Codex（OpenAI）｜2026-12-25｜接入混音、昼夜与减弱动态效果，保留暂停入口。
 function settings(){
   if(view()!=='saveHub'&&view()!=='settings'&&view()!=='codex'&&view()!=='help'&&view()!=='bestiary'&&view()!=='artSettings'&&view()!=='portPreview'&&view()!=='market')returnTo=view()==='pause'?pause:close;
   dialog('settings','OUTPOST  /  SYSTEM','设置',`
    <div class="optionsList">
    ${btn(icon('archive')+'<span><b>存档管理</b><small>导出、导入与恢复 · 网页版和离线版通用</small></span>'+icon('arrow'),'saveHub','action entryIndex')}
    ${btn(icon('book')+'<span><b>图鉴</b><small>遗物 '+Object.keys(relics).length+' 件　·　装备 '+Object.keys(items).length+' 件</small></span>'+icon('arrow'),'codex','action entryIndex')}
    ${btn(icon('boss')+'<span><b>怪物图鉴</b><small>八地异闻　·　观察 '+Object.keys(profile.wildLog||{}).length+' / 72 种</small></span>'+icon('arrow'),'wildGuide','action entryIndex')}
    ${btn(icon(profile.sound?'sound':'mute')+'<span><b>声音与画面</b><small>混音、昼夜、天气与动态效果</small></span><strong>'+ (profile.sound?'已开启':'已关闭')+'</strong>','artSettings','action')}
    ${btn(icon('compass')+'<span><b>冒险指南</b><small>操作、战斗与群系任务</small></span>'+icon('arrow'),'help','action')}
    ${!run()?btn(icon('coin')+'<span><b>商队试逛</b><small>11 家店 · 300 金试用，不计入冒险</small></span>'+icon('arrow'),'tradeDemo','action entryIndex')+btn(icon('map')+'<span><b>世界分区与关栈</b><small>路线预览 · 独立体验失铃关栈</small></span>'+icon('arrow'),'portPreview:map','action entryIndex'):''}
    </div><div class="actions">${main('返回','close')}</div>`,returnTo)
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜图鉴逐件列明首胜条件，隐藏已出售和寄存的装备。
 function detail(o,itemsPage){
   const need=root.FogAscent?.need(o.id)||0;
   const sub=itemsPage?labels[o.slot]+'　·　'+(o.category||(o.family==='boss'?'首领专属':'常规装备')):o.number+' · 强度 '+marks[o.tier]+' · '+o.size+' 格';
   const zones=itemsPage&&o.biome==null?A.favored.flatMap((v,i)=>v.includes(o.id)?[G.cfg.biomes[i]]:[]):[];
   const current=run()||profile.run,held=current&&!current.done&&!current.training;
   const state=held?(itemsPage?Object.values(current.gear?.slots||{}).includes(o.id)?'已穿戴':current.gear?.owned?.includes(o.id)?'装备栏':'本局未获得':current.pack?.items?.[o.id]?'已装入':current.relics.includes(o.id)?'备用':'本局未获得'):'';
   return `<section class="inspect" ${tint(o.id)}><div class="inspectHead">${tileArt(o.id)}
    <div><small>${sub}</small><h3>${o.name}</h3>${need?'<small class="gold">'+((profile.ascent?.cleared||0)>=need?'已解锁 · ':'需首胜 ')+'难度 '+need+'</small>':''}${state?'<span>'+state+'</span>':''}</div>
    ${itemsPage?'':shape(o)}</div>
    ${itemsPage?'':'<small class="indexFamily">'+o.family+'</small>'}
    <p>${o.desc}</p>
    ${o.conflict?'<p class="indexConflict">'+o.conflict+'</p>':''}
    ${itemsPage?`<div class="valueRows"><div><span>来源</span><b>${o.source}${o.family==='boss'?' · 第 6 格三选一':'、普通宝箱'}</b></div>
     ${zones.length?'<div><span>宝箱偏好</span><b>'+zones.join(' / ')+'</b></div>':''}</div><p class="footnote">${o.family==='boss'?'每局只能获得一件铁闸蟹专属装备。':o.trade||'在冒险中打开装备栏即可穿戴。装备不占遗物格。'}</p>`:
     `<div class="valueRows">${o.tag?'<small>'+o.tag+'</small>':''}${o.values.map((v,i)=>'<div><span>'+['未点亮','散印 / 并联','直印 / 弯印'][i]+'</span><b>'+v+'</b></div>').join('')}</div>
     <p class="footnote">${o.noLine?'可以作为直印端点或弯印中心，无法作为直印中心。':'遗物可按 R 旋转。直印与弯印要覆盖三件不同的遗物，强化中心一件。'}</p>`}</section>`
 }
 function codex(pick,reset=false){
   if(reset){tab=pick||'relic';filter='all';selected=null;family='';query=''}
   const equipment=tab==='gear',all=Object.values(equipment?items:relics);
   const filters=equipment?[['all','全部'],['weapon','武器'],['armor','防具'],['accessory','饰品'],...G.cfg.biomes.map((z,i)=>['zone'+i,z]) ]:[['all','全部'],...[1,2,3,4,6,9].map((n,i)=>[String(i+1),n+' 格'])];
   const active=v=>'aria-pressed="'+v+'"';
   const tabs=btn('遗物　'+Object.keys(relics).length,'indexTab:relic','action',active(!equipment))+btn('装备　'+Object.keys(items).length,'indexTab:gear','action',active(equipment));
   const families=[...new Set(all.map(o=>o.family))];
   const search=equipment?'':`<div class="indexSearch">
    <select id="relicFamily" aria-label="筛选遗物构筑方向"><option value="">全部方向</option>${families.map(f=>'<option>'+f+'</option>').join('')}</select>
    <input type="search" id="relicFind" placeholder="名称、编号或效果" aria-label="搜索遗物名称、编号或效果" maxlength="48">
    ${btn('重置','indexTab:relic','indexChip')}</div>`;
   const html=`<div class="indexTitle">${tabs}</div><div class="indexFilters">${filters.map(([v,label])=>btn(label,'filter:'+v,'indexChip',active(v===filter))).join('')}</div>
    ${search}<div class="indexBody${equipment?' equipmentIndex':''}"><div class="indexGrid"></div>
    <div id="inspection"></div></div>
    <div class="line indexFooter"><small id="indexCount" aria-live="polite"></small>${btn(icon('return')+'返回设置','close')}</div>`;
   const panel=document.getElementById('panel');
   const top=pick==='keep'?panel.querySelector('.indexGrid')?.scrollTop||0:0;
   if(view()==='codex')panel.querySelector('.indexContent').innerHTML=html;
   else dialog('codex','FIELD GUIDE','图鉴','<div class="indexContent">'+html+'</div>',settings,true);
   const grid=panel.querySelector('.indexGrid');
   function show(){
     const term=query.trim().toLowerCase();
     const list=all.filter(o=>(filter==='all'||(equipment?o.slot:String(o.tier))===filter||(equipment&&filter==='zone'+o.biome))&&
       (!family||o.family===family)&&(!term||[o.name,o.number,o.id,o.desc,o.tag].some(v=>v?.toLowerCase().includes(term))));
     const current=list.find(o=>o.id===selected)||list[0];
     selected=current?.id;
     grid.innerHTML=list.map(o=>btn(tileArt(o.id)+'<span>'+o.name+'</span>','inspect:'+o.id,'indexCell',tint(o.id)+' '+active(o.id===selected))).join('')||
       '<p class="indexEmpty">没有匹配的遗物，试试其他格数或重置筛选。</p>';
     grid.scrollTop=0;
     panel.querySelector('#inspection').innerHTML=current?detail(current,equipment):'';
     panel.querySelector('#indexCount').textContent=list.length+' / '+all.length+' 件'
   }
   if(!equipment){
     const find=panel.querySelector('#relicFind'),select=panel.querySelector('#relicFamily');
     find.value=query;select.value=family;
     find.oninput=()=>{query=find.value;show()};
     select.onchange=()=>{family=select.value;show()}
   }
   show();grid.scrollTop=top
 }
 function destinations(o){return o.slot==='accessory'?['a1','a2']:[o.slot]}
 function gearActions(r,o,quick){
   const pos=slots.find(s=>r.gear.slots[s]===o.id);
   if(pos)return btn('卸下'+labels[pos],'wear:'+pos+':none');
   return destinations(o).map(s=>{
     const prior=r.gear.slots[s],cap=prior?'替换'+labels[s]+' · '+name(prior):o.slot==='accessory'?'戴入'+labels[s]:'立即穿戴';
     return btn(cap,(quick?'put:':'wear:')+s+':'+o.id,'action'+(!prior?' primary':''))
   }).join('')
 }
 function gear(id){
   const r=run();if(!r||r.battle||r.done||r.training)return;
   const g=A.ensure(r),worn=Object.values(g.slots).filter(Boolean),spare=g.owned.filter(i=>!worn.includes(i)&&!g.sold?.includes(i));
   const choice=items[g.owned.includes(id)&&!g.sold?.includes(id)?id:spare[0]||worn[0]];
   const equipped=slots.map(s=>{
     const v=g.slots[s];
     return btn((v?tileArt(v):'<i class="objectArt">'+gearIcon(s)+'</i>')+'<span><small>'+labels[s]+'</small><b>'+(v?name(v):blank[s])+'</b></span>',v?'gear:'+v:'blank','wearSlot',v?tint(v)+' aria-pressed="'+(v===choice?.id)+'"':'disabled')
   }).join('');
   const bag=spare.map(i=>btn(tileArt(i)+'<span>'+name(i)+' '+FogForge.label(r,i)+'</span>','gear:'+i,'indexCell',tint(i)+' aria-pressed="'+(i===choice?.id)+'"')).join('');
   const title=choice?'<div class="gearDetail" '+tint(choice.id)+'><div class="inspectHead">'+tileArt(choice.id)+'<div><small>'+labels[choice.slot]+' · '+(worn.includes(choice.id)?'已穿戴':'备用')+'</small><h3>'+choice.name+' '+FogForge.label(r,choice.id)+'</h3></div></div><p>'+choice.desc+' '+FogForge.detail(r,choice.id)+'</p><div class="gearActions">'+gearActions(r,choice,false)+'</div></div>':'<div class="gearDetail"><h3>寻找第一件装备</h3><p>起始营地的宝箱优先提供武器。留意怪物名牌上的小包，击败携装怪也能获得装备。</p></div>';
   dialog('gear','EQUIPMENT  /  '+worn.length+' OF 4','本局装备',`<div class="wearGrid">${equipped}</div>
    <div class="gearBody"><div><div class="line"><b>备用装备</b><small>${spare.length} 件</small></div><div class="indexGrid">${bag||'<p>暂无备用装备</p>'}</div></div>${title}</div>
    <div class="line indexFooter"><small>战斗外可换装 · 不占用遗物格</small>${main(icon('check')+'完成','close')}</div>`,close,true)
 }
 function received(id){
   const r=run(),o=items[id];
   if(!o||!r.gear.owned.includes(id))return;
   dialog('pickup','EQUIPMENT  /  '+labels[o.slot],'获得装备',`<div class="gearDetail" ${tint(id)}>
    <div class="inspectHead">${tileArt(id)}<div><small>${labels[o.slot]} · 已放入装备栏</small><h3>${o.name}</h3></div></div>
    <p>${o.desc}</p><div class="gearActions">${gearActions(r,o,true)}${btn('收起','close')}</div></div>`)
 }
 function wear(s,id,quick){
   const r=run();if(!r||r.battle||r.done)return;
   const previous=r.gear.slots[s];
   if(A.equip(r,s,id==='none'?null:id)){
     save();sound('open');hud();
     if(quick){close();toast('已穿戴 · '+name(id))}else gear(id==='none'?previous:id)
   }
 }
 function prize(id,mode='loot'){
   const item=items[id],obj=relics[id],type=item?labels[item.slot]:obj?'遗物 · '+obj.size+' 格':'补给';
   const desc=item?.desc|| (obj?obj.desc+' '+(obj.tag||'基础效果')+' '+obj.values[0]+'。'+(obj.conflict||''):({coin:'立即获得 20 金币。',heart:'生命上限 +8，恢复 18 生命。',bandage:'立即回复 10 生命。'})[id]);
   return btn('<small>'+type+'</small>'+(id==='coin'||id==='heart'?'<i class="objectArt">'+icon(id)+'</i>':tileArt(id))+'<b>'+name(id)+'</b>'+(obj?shape(obj):'')+'<span>'+desc+'</span>',mode+':'+id,'rewardCard',tint(id))
 }
 // 署名：Codex（OpenAI）｜2026-12-25｜接入旧物柜预览、寄存、交换、按轮廓换签及钱袋的可选兑换。
 const Locker=root.FogLocker;
 function lockerBar(r,m){
   const t=r.tiles[r.pos],buttons=(title,ids,key)=>ids.length?
    '<div class="supplySwap"><small>'+title+'</small>'+ids.map(id=>btn(name(id),'cab:'+key+':'+id,'indexChip','aria-pressed="'+(t[key]===id)+'"')).join('')+'</div>':'';
   const a=buttons(m.title,m.options.map(o=>o.id),'lockerPick');
   const b=buttons('未选时寄存至下一普通箱',m.holds,'lockerHold');
   const c=buttons('预订第 7 格候选',m.reserve,'lockerReserve');
   const d=Locker.pairs(r).length?btn('备用箱互换 · 同档一次','cabSwap','indexChip'):
    r.pos===6&&root.FogStation?.has(r,'D11')&&!r.station.used?.D11?'<small>可先将一件有同档备选的遗物收回备用栏，再来互换。</small>':'';
   return a+b+c+d+(m.messages.length?'<p class="accent">'+m.messages.join('　·　')+'</p>':'')
 }
 function lockerSwap(){
   const r=run(),pairs=Locker.pairs(r);if(!pairs.length)return;
   dialog('cabSwap','旧物柜　/　备用箱互换','选择一组互换',
    '<p>本局仅一次。交回左侧备用件，右侧物品放入备用栏，已装入的遗物和印记保持原位。仍可正常开箱。</p>'+
    '<div class="swapChoices">'+pairs.map(([from,to])=>btn(tileArt(to)+'<span><b>'+name(from)+' → '+name(to)+'</b><small>'+relics[to].size+' 格 · '+relics[to].desc+'</small></span>','cabTrade:'+from+':'+to,'action')).join('')+'</div>'+
    '<div class="actions">'+btn('返回宝箱','close')+'</div>',treasure,true)
 }
 function treasure(){
   const r=run(),t=r.tiles[r.pos];if(t.chest||r.battle)return;
   const m=Locker.offers(r,G,P),{order,size,choices}=m,act=Math.max(1,Math.ceil(r.pos/6));
   const regular=A.chest(r,t),local=A.local(r,t),alt=A.redirects(r,t,local);
   const options=[...new Set([regular==='bandage'&&local?null:regular,local,...alt].filter(Boolean))];
   const equipment=options.includes(t.browse)?t.browse:options[0];
   const item=id=>items[id]?.name||'绷带';
   t.offer=[...choices,equipment,'coin'];
   const coin=Locker.payout(r),different=r.rerolls&&root.FogStation?.has(r,'D08')&&!r.station.used?.D08&&!r.station.locker?.rerolled;
   const exchange=coin?'<div class="supplySwap">'+btn(coin==='H07'?'改领钱袋 · 9 金和 1 券':'改领钱袋 · 25 金巡商抵扣凭证','cabCoin:'+coin,'indexChip')+'<small>替代 20 金，仍只领一项</small></div>':'';
   const preview=Locker.peek(r,G),canRoll=r.rerolls&&order.length>size;
   const feat=r.job==='purser'&&!r.signed?.[act]&&items[equipment];
   const browse=local?'<div class="supplySwap">'+options.slice(0,options.indexOf(local)+1).map(id=>btn((id===local?'当地 · ':'常规 · ')+item(id),'browseItem:'+id,'indexChip','aria-pressed="'+(id===equipment)+'"')).join('')+
    (alt.length?btn('同部位换领','swapList','indexChip'):'')+'</div>':'';
   dialog('treasure','群系宝箱　/　第 '+r.pos+' 格','挑一件带走',`<p>${choices.length===2?'收藏家多一件遗物备选。':''}${alt.includes(equipment)?'领取所选装备将消耗本幕换领机会。':'本区宝箱只可领取一次，切换装备预览免费。'}</p>
    ${lockerBar(r,m)}${browse}<div class="prizeGrid ${choices.length===2?'four':''}">${t.offer.map(id=>prize(id)).join('')}</div>
    ${exchange}
    ${feat?'<div class="actions">'+btn('整箱签收 · '+name(choices[0])+' 和 '+item(equipment)+'　−14 金','signCrate','action primary',r.gold<14?'disabled':'')+'</div>':''}
    ${different&&canRoll?'<div class="supplySwap">'+btn('异形换签 · 换不同格数，消耗 1 券','cabRoll','indexChip')+'</div>':''}
    <div class="line">${canRoll?btn((preview?'先看轮廓':'重抽遗物')+' · 剩 '+r.rerolls+' 张券','reroll'):'<small>未领取可稍后再来</small>'}${btn('稍后再选','close')}</div>`,close,true)
 }
 function swapList(){
   const r=run(),t=r.tiles[r.pos],local=A.local(r,t);
   if(!local||t.chest||r.battle)return;
   const ids=A.redirects(r,t,local);
   dialog('swapList','当地装备　/　'+labels[items[local].slot],'同部位换领','<p>每幕一次。选中后返回宝箱预览，实际领取替换件才会消耗机会。</p><div class="swapChoices">'+ids.map(id=>btn(tileArt(id)+'<span><b>'+itemTitle(id)+'</b><small>'+items[id].desc+'</small></span>','browseItem:'+id,'action')).join('')+'</div><div class="actions">'+btn('返回宝箱','close')+'</div>',treasure,true)
 }
 function itemTitle(id){return items[id].name+' · '+items[id].category}
 function reroll(mode=''){
   const r=run(),peek=Locker.peek(r,G);
   if(peek&&mode!=='confirmed'){
    dialog('cabPeek','旧物柜　/　轮廓抄本','换货前先看轮廓',
     '<p>本幕第一张券可先预览。取消不扣券，重开不会改变这次结果。</p>'+
     '<div class="actions">'+peek.ids.map(id=>'<div class="note">'+shape({...relics[id],color:'#e3bf79'})+'　'+relics[id].size+' 格</div>').join('')+'</div>'+
     '<div class="actions">'+btn('保留原候选','close')+main('消耗 1 券重抽','cabConfirm')+'</div>',treasure);return
   }
   if(!Locker.roll(r,G,mode==='different')){toast('没有合适的新候选，未消耗换货券。');return}
   treasure();save()
 }
 function loot(id,both=false,variant=''){
   const r=run(),t=r.tiles[r.pos];
   if(t.chest||!t.offer?.includes(id)||r.battle||r.done)return;
   const manifest=Locker.offers(r,G,P);
   if(relics[id]&&!manifest.choices.includes(id)){treasure();return}
   const act=Math.max(1,Math.ceil(r.pos/6)),equipment=t.offer.at(-2);
   if(relics[id]&&r.relics.includes(id))return;
   if(both){
     if(r.job!=='purser'||r.signed?.[act]||r.gold<14||!items[equipment]||id!==t.offer[0]||!A.take(r,equipment,t))return;
     r.gold-=14;(r.signed??={})[act]=true
   }
   if(relics[id]){
     r.relics.push(id)
   }else if(id==='heart'){r.maxHp+=8;r.hp=Math.min(r.maxHp,r.hp+18)}
   else if(id==='coin'){if(!Locker.coin(r,variant))return}
   else if(!A.take(r,id))return;
   root.FogStation?.loot(r,id);
   Locker.confirm(r,P,manifest,id);
   if(t.offer.length===4)(r.extraChest??={})[Math.max(1,Math.ceil(r.pos/6))]=true;
   t.chest=true;delete t.offer;
   const [scroll]=root.FogLearn?.chest(r)||[];
   sound('open');explore();
   if(scroll){
     const a=root.FogArts.byId[scroll],back=both||items[id]?()=>received(both?equipment:id):close;
     dialog('foundBook','宝箱 · 额外收获','获得技能书',`<p>已收下 ${name(id)}${both?' 和 '+name(equipment):''}，另有一册技能书。</p>
       <div class="lCard"><small>${a.spell?root.FogSpellFX.icon(a):''}${a.zone}　/　${root.FogLearn.slotLabel(a)}</small><strong>${a.name}</strong><p>${a.desc}</p></div>
       <p>累计答对 3 个词，即可领悟。答错不扣血，按 L 可以继续。</p>
       <div class="actions">${btn('稍后研习','close')+main('开始领悟','learnRead:'+scroll)}</div>`,back);
     return
   }
   if(both){received(equipment);toast('已签收 '+name(id)+' 和 '+name(equipment))}
   else if(items[id])received(id);
   else if(relics[id]){
     const other=relics[id].excludes.find(k=>r.pack.items[k]);
     toast(name(id)+(r.pack.items[id]?' · 已装入背包':other?' · 与'+name(other)+'互斥，已收入备用栏':' · 空间不足，已收入备用栏'))
   }
   else toast(variant==='H07'?'散钱袋 · 得到 9 金和 1 张券':variant==='H08'?'定金订单 · 取得 25 金巡商抵扣凭证':'已收下 '+name(id))
 }
 function rewards(b){
   const gear=b.lootGear||[];
   // 署名：Codex（OpenAI）｜2026-12-25｜每只携装怪及净化补发各保留一份战利品，可换成当地装备。
   const r=run(),offers=gear.map((id,n)=>{
     const options=A.alternatives(r,n);
     if(!options.length)return '';
     const directed=b.localDrops[n].local;
     return '<details class="note"><summary style="cursor:pointer">'+name(id)+' · 可换领'+items[options[0]].source+'装备</summary>'+
       '<p>保留原件可直接返回。换领后只收下新装备，本幕可定向换同部位一次。</p>'+
       options.map((key,i)=>btn('<span><b>'+(i||directed?'定向换领':'换领')+' · '+name(key)+'</b>　'+items[key].desc+'</span>','exchange:'+n+':'+key,'action','style="display:block;white-space:normal;width:100%;text-align:left;margin-top:.5em"')).join('')+'</details>'
   }).join('');
   return (b.bossChoice?'<div class="line"><b class="gold">铁闸蟹专属装备 · 任选一件</b></div><div class="prizeGrid">'+A.bossIds.map(i=>prize(i,'bossPick')).join('')+'</div>':'')+
    (gear.length?'<div class="newGear">'+gear.map(i=>'<span>'+tileArt(i)+'<b>'+name(i)+'</b></span>').join('')+'</div>':'')+
    offers+
    (gear.includes('bandage')?'<p>绷带实际回复 '+Number((b.lootHeal||0).toFixed(2))+' 生命。</p>':'')+
    (b.bottleHeal?'<p>雨水瓶回复 '+Number(b.bottleHeal.toFixed(2))+' 生命。</p>':'')+
    Object.entries(b.journeyHeal||{}).filter(([,n])=>n>0).map(([id,n])=>'<p>'+name(id)+'回复 '+Number(n.toFixed(2))+' 生命。</p>').join('')+
    (b.badgeGold?'<p>褪色工牌额外获得 '+b.badgeGold+' 金。</p>':'')
 }
 function act(k,v,z){
   const m=view(),r=run();
   switch(k){
     case 'cab':if(m==='treasure'&&Locker.toggle(r,G,P,v,z)){treasure();save()}break;
     case 'cabCoin':if(m==='treasure'&&v===Locker.payout(r))loot('coin',false,v);break;
     case 'cabRoll':if(m==='treasure'&&root.FogStation?.has(r,'D08'))reroll('different');break;
     case 'cabConfirm':if(m==='cabPeek'&&Locker.peek(r,G))reroll('confirmed');break;
     case 'cabSwap':if(m==='treasure')lockerSwap();break;
     case 'cabTrade':if(m==='cabSwap'&&Locker.swap(r,P,v,z)){treasure();save();toast('已换入备用栏 · '+name(z))}break;
     case 'settings':settings();break;
     case 'codex':if(m==='settings')codex('relic',true);break;
     case 'indexTab':if(m==='codex')codex(v,true);break;
     case 'filter':if(m==='codex'){filter=v;codex()}break;
     case 'inspect':if(m==='codex'){selected=v;codex('keep')}break;
     case 'gear':if(!m||m==='gear')gear(v);break;
     case 'wear':if(m==='gear')wear(v,z,false);break;
     case 'put':if(m==='pickup')wear(v,z,true);break;
     case 'browseItem':if(m==='treasure'||m==='swapList'){r.tiles[r.pos].browse=v;treasure()}break;
     case 'swapList':if(m==='treasure')swapList();break;
     case 'signCrate':if(m==='treasure')loot(r.tiles[r.pos].offer[0],true);break;
     case 'loot':if(m==='treasure')loot(v);break;
     case 'reroll':if(m==='treasure')reroll();break;
     case 'bossPick':if(m==='result'&&A.pickBoss(r,v)){save();result()}break;
     case 'exchange':if(m==='result'&&A.exchange(r,+v,z)){save();result()}break;
     default:return false
   }
   return true
 }
 return {settings,gear,received,treasure,rewards,act}
};
})(window);
