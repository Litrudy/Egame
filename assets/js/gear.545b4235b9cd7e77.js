// 署名：Codex（OpenAI）｜2026-12-27｜扩展雨杉林、盐潮滩四件装备的触发，加入截频追击，取消藤环减疗，统一法术主攻、计次和油衣禁疗。
// 署名：Codex（OpenAI）｜2026-12-26｜击杀延迟等装备效果不能推迟第二响。
// 署名：Codex（OpenAI）｜2026-12-26｜法术主攻仅计算通用装备词条，按实际破甲与击杀消耗一次。
// 署名：Codex（OpenAI）｜2026-12-25｜改价时暂停冲突装备，零费攻击不消耗返能机会，按实际清甲量计算附伤。
// 署名：Codex（OpenAI）｜2026-12-25｜局内固定装备、来源、独立抽取和战前对比公式。仅供设计推演。
// 署名：Codex（OpenAI）｜2026-12-25｜从军械簿试算接入 15 件装备、四个穿戴位和按地图实体结算的局内掉落。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.11.2 支路精英与领主共享携装保底，和平补演不掉落，保留巡逻位原始抽取结果。
// 署名：Codex（OpenAI）｜2026-12-25｜地方改装资格、抵价换装保护与哨站替代技能兼容。
(function(root){
  'use strict';
  const families={moss:'苔团',crab:'潮壳蟹',moth:'引路蛾',boss:'铁闸蟹'};
  const slots={weapon:'weapon',armor:'armor',a1:'accessory',a2:'accessory'};
  const list=[
    ['sprout','芽节短杖','weapon','moss','对每名敌人的首次轻击伤害 +3。切回原目标不会重置。'],
    ['vine','藤编衣','armor','moss','基础盾的护盾值 +2。'],
    ['herb','止血苔包','accessory','moss','急救额外恢复 6 生命，仍限每战一次。治疗或再生法术整次额外恢复 3 生命。'],
    ['nut','木果扣','accessory','moss','每战第一次基础盾的护盾值 +4。'],
    ['maul','锚铁重杖','weapon','crab','轻击伤害 +1，每战第一次基础盾的护盾值 −2。'],
    ['shell','潮壳甲','armor','crab','基础盾的护盾值 +5，持续时间 −1.5 秒。'],
    ['claw','断钳指环','accessory','crab','轻击或过载命中前，先削去主目标最多 6 护甲。'],
    ['weight','压舱坠','accessory','crab','过载耗尽 5 点充能时，总伤害 +6。'],
    ['lamp','引路灯杖','weapon','moth','轻击伤害 −1，过载总伤害 +5。这 5 点也参与攻击法术的整次伤害缩放。'],
    ['veil','灯纱衣','armor','moth','基础盾持续时间 +1.2 秒。'],
    ['fork','长波耳坠','accessory','moth','截频将敌招延后 4 秒，每名敌人的每招仍限一次。'],
    ['prism','分光镜','accessory','moth','过载额外对另一名当前生命最高的敌人造成 6 伤害。'],
    ['hooks','双钩刃','weapon','boss','轻击伤害 −1，额外对另一名当前生命最高的敌人造成 4 伤害。'],
    ['plate','闸卫大衣','armor','boss','受击前生命不超过一半时，护盾结算后敌招伤害 −4，最低为 0。答错仍扣血。'],
    ['valve','限压阀','accessory','boss','过载恰好耗尽 3 点充能时，总伤害 +7。']
  ].map(([id,name,slot,family,desc])=>({id,name,slot,family,desc,source:families[family]}));

  const ordinary=list.filter(o=>o.family!=='boss');
  const bossIds=list.filter(o=>o.family==='boss').map(o=>o.id);
  // 署名：Codex（OpenAI）｜2026-12-25｜接入局内装备总表 96 件群系装备，保留普通与铁闸蟹装备各自的独立抽取顺序。
  const regional=[
    ["YS01","修枝刀","weapon",0,"雨杉林","常备","分散削血","主目标生命高于一半时，轻击 +2。","可先削弱多只，拖到下半血就没有加成。"],
    ["YS02","松鳞背心","armor",0,"雨杉林","常备","小招减伤","面板伤害不超过 12 的敌招，穿盾后减伤 3。每战 2 次。","适合多怪的小招，挡不住落锚。"],
    ["YS03","刺果坠","accessory",0,"雨杉林","常备","轻击追击","目标有护甲、本战实际回血过或被你截频过，轻击伤害 +4。每敌 1 次，每战最多 2 次。","对无甲敌人可先截频再轻击。法术延后不算截频。"],
    ["YS04","树脂护符","accessory",0,"雨杉林","常备","保留余盾","基础盾完整挡住一招且仍有余量时，剩余时间增加 1 秒。每盾 1 次，每战 2 次。","挡第一招就耗尽盾值时无效。"],
    ["YS05","啄木镐","weapon",0,"雨杉林","专精","连续轻击","连续三次主攻都以轻击打同一敌人，第三击 +6。结算后重计，每战 2 组。","可以穿插举盾，换人或过载会中断。"],
    ["YS06","回春树衣","armor",0,"雨杉林","专精","带盾急救","急救时若基础盾仍有效，额外回复 4 生命，当前盾延长 1 秒。每战 1 次。","先开盾再救治，需要预留充能。"],
    ["YS07","年轮指环","accessory",0,"雨杉林","专精","长战","同一敌人完成第 2 次出招后，下一次对它的主攻 +5。每敌 1 次，每战 2 次。","首领战更稳定，抢杀小怪用不上。"],
    ["YS08","寄生种荚","accessory",0,"雨杉林","专精","接力","主攻击倒敌人且仍有敌人存活时，下一次基础盾 +5。不可叠层，每战 2 次。","先杀一只后稳住阵脚，单挑没机会。"],
    ["YS09","断根斧","weapon",0,"雨杉林","改装","压低血线","轻击按命中前的目标生命计算。高于一半时 −2，半血或以下时 +5。","用过载开路，低血量时再改用轻击。"],
    ["YS10","空心树甲","armor",0,"雨杉林","改装","低耗急救","急救耗能由 2 改为 1，基础回复由 18 改为 11，次数不变。","危急时少等一道题，长战少回 7。"],
    ["YS11","倒刺藤环","accessory",0,"雨杉林","改装","格挡反击","每战首次用普通盾挡伤时反击 5。每名敌人首次实际回血时，另受实回量加 3 的伤害，最多 9。","两种反击独立计次，伤害会被敌甲吸收。"],
    ["YS12","老杉木心","accessory",0,"雨杉林","改装","耐久作战","第一次基础盾 −3，从第三次起每次 +5。第二次无修正。","要举到第三次盾才开始回本。"],
    ["YC01","蚝壳凿","weapon",1,"盐潮滩","常备","带甲增伤","主目标出手前有护甲时，轻击 +5。先看甲，再结算削甲。","可以与断钳指环并用，先截频反会失去加成。"],
    ["YC02","盐线潜衣","armor",1,"盐潮滩","常备","低能防护","充能不超过 1 点时，首次穿盾伤害减少 4。首次被吸能时保住 1 点充能。","两种保护每战各 1 次。完全挡下不消耗减伤，空能不消耗防吸能。"],
    ["YC03","潮位针","accessory",1,"盐潮滩","常备","低血急救","半血或以下时急救 +9，高于一半时 −3。按施放前生命判断。","比止血苔包更适合压到半血再救。"],
    ["YC04","浮标耳环","accessory",1,"盐潮滩","常备","保底盾量","持有恰好 1 点充能时施放基础盾，该盾 +3。每战 2 次。","刚够举盾时最划算，囤能时无效。"],
    ["YC05","回潮叉","weapon",1,"盐潮滩","专精","留一能","轻击扣费后恰好剩 1 点充能，本击 +4。每战 3 次。","在 1 点与 2 点间循环，始终留一次举盾。"],
    ["YC06","潮痕鳞衣","armor",1,"盐潮滩","专精","隔次举盾","每战第 2、第 4 次基础盾各 +6。","第一下没有额外盾值，短战容易用不上。"],
    ["YC07","螺纹腕索","accessory",1,"盐潮滩","专精","潮汐节拍","两次相邻的过载实耗不同，后一次 +5。每战 2 次。","先用 3 点，再攒到 4 或 5 点。"],
    ["YC08","晒盐耳坠","accessory",1,"盐潮滩","专精","低储备","空能时迎来伤害招，或被敌招实际吸走充能后，下次主攻 +6。不可叠层，每战 2 次。","用最后一点充能举盾，全挡也能触发。被潜衣保住的充能不算损失。"],
    ["YC09","沉潮大戟","weapon",1,"盐潮滩","改装","重击","轻击改耗 2 点充能，主目标伤害 +11。只记一次轻击。","一击打 19，其他轻击加成只能吃一份。"],
    ["YC10","海胆刺甲","armor",1,"盐潮滩","改装","破盾反刺","基础盾 −3。敌招将正值基础盾打到 0 时，对出招者反击 6。每战 2 次。","要让敌招真正打碎盾，自己也可能掉血。"],
    ["YC11","退浪沙漏","accessory",1,"盐潮滩","改装","空能防守","充能为 0 时受敌招穿盾伤害 −4，每战 2 次。本战第一次轻击 −2。","打空后有保护，留能就失去收益。"],
    ["YC12","沉锚链珠","accessory",1,"盐潮滩","改装","满能重击","5 点过载命中前额外削去主目标最多 8 护甲。3 点过载 −3。","目标无甲时不加伤，适合留到硬壳出现。"],
    ["CT01","碎砖锤","weapon",2,"赤陶坡","常备","收尾","主目标剩余生命不超过 12 时，轻击 +4。","能收掉 12 血无甲怪，有甲时须另算。"],
    ["CT02","窑瓦护胸","armor",2,"赤陶坡","常备","重招减伤","面板伤害至少 16 的敌招，穿盾后减伤 4。每战 2 次。","一群小怪往往都达不到门槛。"],
    ["CT03","陶楔戒","accessory",2,"赤陶坡","常备","先手破甲","每次用轻击打到出手前有甲的主目标，该敌人的下一次加甲量 −5。每名敌人限一次。","适合多次缩壳的敌人。只见一次甲时无效。"],
    ["CT04","碎釉吊坠","accessory",2,"赤陶坡","常备","铁壁","有护甲的敌人预告伤害招时施放基础盾，该盾 +3。每战 2 次，全场满足一只即可。","靠敌人出招前仍有甲，清甲后窗口关闭。"],
    ["CT05","裂隙钻","weapon",2,"赤陶坡","专精","截频破甲","截频清掉正值护甲后，对该目标追加等同清甲量的伤害，上限 8。每战 2 次。","先削甲就少打伤害，截频能换来时间和输出。"],
    ["CT06","裂壁工装","armor",2,"赤陶坡","专精","封住反扑","对正在预告伤害招的敌人截频并清掉至少 6 护甲，该招穿盾后减伤 7。每战 1 次。","若准备直接击杀对方，就白白浪费了防护。"],
    ["CT07","裂釉环","accessory",2,"赤陶坡","专精","精准破甲","轻击的主伤害恰好等于削甲后的正护甲，且未伤到生命时，返还 1 充能。每战 1 次。","打 8 点甲用 8 伤最合算，多一点也不返。"],
    ["CT08","赤砂印戒","accessory",2,"赤陶坡","专精","破甲追击","主攻将有甲目标打至无甲且目标存活，下次对它的主攻 +4。每敌 1 次，每战 2 次。","要让第一次破甲后仍有第二击的机会。"],
    ["CT09","空心陶炮","weapon",2,"赤陶坡","改装","绕甲","过载 −4，伤害直抵生命，主目标现有护甲保留。主动削甲仍先结算。","对厚甲可直接抢杀，没杀掉还要拆甲。"],
    ["CT10","生陶重甲","armor",2,"赤陶坡","改装","首盾","第一次基础盾 +10，此后每次基础盾 −3。","值得专门把最早的一面盾留给落锚。"],
    ["CT11","风化石坠","accessory",2,"赤陶坡","改装","脆甲","每战第一次过载对无甲主目标 +7，对有甲主目标 −4。","与断钳同带也按出手前的甲判断。"],
    ["CT12","红泥护腕","accessory",2,"赤陶坡","改装","截频取舍","截频有甲目标时，下一次轻击 +6，不叠层，每战 2 次。所有截频延后时间 −1 秒。","需要利用甲换输出，会少留一秒答题。"],
    ["DX01","挑灯剑","weapon",3,"灯芯泽","常备","打断准备","主目标正预告治疗、加甲或吸能时，轻击 +3。","辅助招也值得优先处理，纯攻击敌人不触发。"],
    ["DX02","遮焰斗篷","armor",3,"灯芯泽","常备","首招减伤","本战首个有伤害的敌招命中时若没有护盾，减伤 5。有盾照样用掉机会。","开场可以先攒能，举盾开局时收益低。"],
    ["DX03","灯芯夹","accessory",3,"灯芯泽","常备","治疗余力","急救实际回复至少 12 生命时，下一次截频对主目标额外造成 5 伤害。每战 1 次。","治疗后还需留出截频费用。"],
    ["DX04","寻火铜哨","accessory",3,"灯芯泽","常备","照亮目标","第一名完成非伤害招式的敌人，此后受到你的主攻伤害 +2，最多 3 击。","只标一名，击倒后不会转移。"],
    ["DX05","守夜短枪","weapon",3,"灯芯泽","专精","急救反击","第一次急救后，下一次轻击增加实际回复量的一半，向下取整，最多 +8。","提前急救实际回得少，反击也弱。"],
    ["DX06","守夜灯衣","armor",3,"灯芯泽","专精","余能护盾","基础盾扣费后恰剩 1 点充能，该盾 +3 且延长 1 秒。每战 2 次。","只够举盾时不生效，最好多攒一点。"],
    ["DX07","油灯耳钉","accessory",3,"灯芯泽","专精","急救提速","急救前手上至少有 4 点充能，急救后返 1 点。每战 1 次。","残血时再等两题可能来不及。"],
    ["DX08","长明灯罩","accessory",3,"灯芯泽","专精","挡后补救","若首面基础盾自然到期且未挡到伤害，下一次基础盾 +5，持续时间 +0.5 秒。","能挽回早开的盾。第一面只要挡过伤害就失去机会。"],
    ["DX09","吞灯杖","weapon",3,"灯芯泽","改装","高血过载","自身生命高于一半，过载 +8。半血或以下时改为 −5。","先急救有时比立即过载更划算。"],
    ["DX10","熄灯油衣","armor",3,"灯芯泽","改装","放弃治疗","本战禁用急救和带有治疗或再生的法术。开战后前 3 次会扣血的敌招各减伤 6。","兼有攻击和回复的法术也会禁用，纯法盾仍可使用。"],
    ["DX11","湿火柴盒","accessory",3,"灯芯泽","改装","一次救急","第一次急救实际回复不足 8 时，下一次主攻 +8。否则本战下一次主攻 −2。","提前治疗换来爆发，深度治疗则付出代价。"],
    ["DX12","萤火别针","accessory",3,"灯芯泽","改装","追光","主目标正在预告非伤害招时过载 +7，否则过载 −2。","能趁缩壳前抢杀，遇上纯攻击首领只剩负担。"],
    ["FC01","迎风刺","weapon",4,"风车原","常备","长读条","主目标当前读条剩余超过 6 秒时，轻击 +2。","截频能把目标重新推回窗口。"],
    ["FC02","风向短氅","armor",4,"风车原","常备","开场缓冲","开战时，最先出招的敌人本次读条延长 1.5 秒。","延后动作不会改变招式，可能只延后了一次缩壳。"],
    ["FC03","尾羽扣","accessory",4,"风车原","常备","追击预警","被巡逻怪主动接触开战时，最早一记已预告的伤害招延后 2 秒。每战 1 次。","主动接战没有加成，携带它会占一个饰品位。"],
    ["FC04","风哨吊牌","accessory",4,"风车原","常备","追快敌","至少两敌存活时，轻击下一位即将行动的敌人 +3。每个敌招限 1 次，每战 3 次。","优先攻击快出招的目标，未必能最快减少敌人数。"],
    ["FC05","剪风镰","weapon",4,"风车原","专精","抢在出招前","主目标伤害招剩余不超过 1.5 秒时，轻击 +5。每个敌招 1 次，每战 2 次。","抢杀失败就得立刻考虑举盾。"],
    ["FC06","逆风帆衣","armor",4,"风车原","专精","晚盾","最近的伤害招剩余不超过 1 秒时施放基础盾，该盾 +5。每战 2 次。","等到最后一秒，容易和拼写输入撞在一起。"],
    ["FC07","游标戒","accessory",4,"风车原","专精","提前截频","对剩余读条超过 5 秒的主目标截频，返 1 点充能。每战 1 次。","先交控制，后面无法再截同一招。"],
    ["FC08","停摆铜片","accessory",4,"风车原","专精","缓急转换","截频时主目标伤害招剩余不超过 2 秒，下一次过载 +5。不可叠层，每战 2 次。","截频也会花掉 2 点充能，须计划下次出手。"],
    ["FC09","逆风长弓","weapon",4,"风车原","改装","群体截频","截频改为延后全场本招尚未被截频的敌人各 1.5 秒，只清主目标护甲。","每个受影响的敌招都用掉截频机会，单体损失 1 秒。"],
    ["FC10","破风长衣","armor",4,"风车原","改装","速攻防线","敌招前 0.8 秒内施放的基础盾 +8。所有基础盾时长 −1 秒。","短而厚的防线，提早举盾会吃亏。"],
    ["FC11","顺风扳指","accessory",4,"风车原","改装","快慢两端","主目标读条剩余超过 8 秒时，过载 +6。剩余不超过 2 秒时，过载 −3。","中段无修正。等待满能也可能错过顺风。"],
    ["FC12","磨坊飞锤","accessory",4,"风车原","改装","封招交换","本战首次成功截频对主目标额外打 10，但该次截频的主目标延后时间固定为 0.5 秒。","仍能清甲，适合急需伤害时放弃延时。"],
    ["JG01","舱底短铳","weapon",5,"旧港","常备","集火","至少两敌存活时，轻击当前生命最低的敌人 +2，并列均可。","适合快速减员，打双隼要小心另一只提前强化。"],
    ["JG02","浮木救生衣","armor",5,"旧港","常备","保命","受击前生命至少 10 且敌招本会致死时，保留 1 生命。每战 1 次。","不防答错，也挡不住紧接着来的第二招。"],
    ["JG03","分舱吊牌","accessory",5,"旧港","常备","副击选敌","武器或饰品的副击改选当前生命最低的其他敌人。","适合清掉残血小怪，缺少副击来源时无效。"],
    ["JG04","领航袖扣","accessory",5,"旧港","常备","清场","本战首次从多敌变成只剩一敌时，下一次主攻 +5。","只在最后一敌上生效，开战单挑无用。"],
    ["JG05","系缆钩枪","weapon",5,"旧港","专精","拉开血差","过载额外造成其他存活敌人中最高生命与主目标生命之差的一半，向下取整，最低 0，最高 7。","打弱者收益高，双隼同步压血时几乎无用。"],
    ["JG06","隔舱水手服","armor",5,"旧港","专精","减员喘息","本战首次有敌人倒下且仍有敌人存活，所有幸存敌人的当前招式延后 1.5 秒。","只抢到一次间隔，首个击杀的时机很重要。"],
    ["JG07","靠岸缆扣","accessory",5,"旧港","专精","卸货顺序","开场前两次主攻打向不同敌人，第二击 +5。每战 1 次。","分击不计，先集火一只会失去机会。"],
    ["JG08","桅顶哨镜","accessory",5,"旧港","专精","寻获装备","带着它驱雾后，标出新区全部携装怪的位置和物种，持续到离开该区或卸下饰品。","清空后再穿无效。信息只给去向，不改变掉率。"],
    ["JG09","双舱平衡炮","weapon",5,"旧港","改装","分摊火力","至少两敌时过载对主目标 −8，另对副目标打 12。单敌时过载 −3。","总伤更高，却可能错过主目标的击杀线。"],
    ["JG10","压舱铁衣","armor",5,"旧港","改装","推迟治疗","成功急救前基础盾 +4，急救后改为 −2。","前半战更稳，越早回血付出的代价越大。"],
    ["JG11","断缆钩","accessory",5,"旧港","改装","舍主攻","存在有效副击时，主伤害 −3，合并后的副击 +6。每战 2 次。","副目标残血时可能把加成都打空。"],
    ["JG12","船长独眼罩","accessory",5,"旧港","改装","留到最后","开战至少两敌时激活。多敌阶段轻击 −1，仅余一敌后轻击 +3。","希望先减员，却必须先扛过低伤阶段。"],
    ["JH01","四棱晶杖","weapon",6,"晶辉洞","常备","四能过载","恰好实耗 4 点充能的过载 +6。","3 点触发不了，继续攒到 5 点反而只多打 4。"],
    ["JH02","雾晶护领","armor",6,"晶辉洞","常备","抑制新甲","本战首名新获得护甲的敌人，该次新甲减少 8，最低为 0。","减少护甲能保护轻击，但会使破甲装备难触发。"],
    ["JH03","棱面耳夹","accessory",6,"晶辉洞","常备","多敌蓄力","实耗 4 点的过载，每有一名其他存活敌人，主伤害 +3，最多 +6。","先处理主敌能吃满加成，清完杂兵再放就少了收益。"],
    ["JH04","对称镜扣","accessory",6,"晶辉洞","常备","精准防守","敌招面板伤害恰等于命中前的基础盾余量，返还 1 点充能。每战 1 次。","盾太厚或太薄都无法返能。"],
    ["JH05","折光细剑","weapon",6,"晶辉洞","专精","满能拆招","扣费前恰有 5 点充能时，轻击 +4。每战 3 次。","先轻击还能剩 4 点，可接四能过载。"],
    ["JH06","双面镜甲","armor",6,"晶辉洞","专精","反射","敌招恰好用尽正值基础盾且没有穿盾伤害，对出招者反击 8。每战 1 次。","精确到点才反射，多补一层盾也会错过。"],
    ["JH07","余辉项圈","accessory",6,"晶辉洞","专精","控血","轻击后主目标恰剩 1 至 3 生命，下一次对它的轻击返 1 充能。每战 1 次。","要保留补刀机会，副击提前带走目标会失效。"],
    ["JH08","六面骰坠","accessory",6,"晶辉洞","专精","多档过载","同一战内第 2 种不同实耗的过载 +4，第 3 种 +8。每种只算首次。","要打出 3、4、5 三档，短战通常发挥不全。"],
    ["JH09","倒影棱枪","weapon",6,"晶辉洞","改装","双次过载","本战第 1 次过载 −5，第 2 次过载 +14，之后无修正。","两次过载之间还需成功施放别的技能。"],
    ["JH10","分棱披风","armor",6,"晶辉洞","改装","多敌护盾","施放时至少两敌存活，基础盾 +3 且延长 0.8 秒。仅余一敌时基础盾 −2。","敌人减少后，单隼强化和薄盾会同时出现。"],
    ["JH11","单棱目镜","accessory",6,"晶辉洞","改装","聚光","过载有副击且有副目标时，取消该副击，将其最终伤害的一半向下取整加到主目标，最多 +8。","牺牲总伤换集火，不能凭空制造副击。"],
    ["JH12","缺角晶戒","accessory",6,"晶辉洞","改装","奇偶耗能","过载耗费奇数点充能时 +3，偶数点时 −5。","3、5 点都能用，4 点时要决定早放还是再等。"],
    ["HJ01","拨火钳","weapon",7,"灰烬炉","常备","低血输出","自身生命不超过一半时，轻击 +2。","及时急救可保命，却可能退出加伤区间。"],
    ["HJ02","炉工围裙","armor",7,"灰烬炉","常备","过载后防护","本战第一次过载后的下一记伤害招，穿盾后减伤 5。全挡也耗掉机会。","过载直接结束战斗时用不上。"],
    ["HJ03","冷铸垫圈","accessory",7,"灰烬炉","常备","空甲截频","首次对无甲主目标截频成功后，下一次基础盾 +4。每战 1 次。","有甲时截频更值钱，却不能提前获得盾量。"],
    ["HJ04","炭芯胸针","accessory",7,"灰烬炉","常备","实耗蓄力","本战累计实耗达到 5 点后，下一次急救多回 6。每战 1 次。","当前急救的消耗不能强化自己，过早治疗将错过。"],
    ["HJ05","铸模锤","weapon",7,"灰烬炉","专精","余盾转攻","轻击时消耗最多 5 点当前基础盾，等量增加主伤害。每面盾 1 次。","主动用尽盾值不算敌人击碎，早出手会暴露自己。"],
    ["HJ06","淬火锁衣","armor",7,"灰烬炉","专精","截频接盾","上一次成功施放的是截频，本次基础盾 +6。每战 2 次。","插入一次主攻就会中断，需要提前攒好充能。"],
    ["HJ07","炉渣指套","accessory",7,"灰烬炉","专精","熄火反击","本战第一面带余量自然到期的基础盾，使下一次轻击增加余量的一半，向下取整，最多 +5。","承担让盾自然消失的时间成本。"],
    ["HJ08","铁砧耳环","accessory",7,"灰烬炉","专精","余热回护","基础盾刚好使本战累计实耗达到 4 或 8 点时，这面盾 +6。","跳过门槛没有补发，能与实耗 2 点的重盾配合。"],
    ["HJ09","赤膛火铳","weapon",7,"灰烬炉","改装","以血换伤","过载每实耗 1 点充能，额外打 2，并自耗 1 生命。支付后不足 1 生命时禁止施放。","5 点过载打 60，同时消耗 5 生命，护盾不能代付。"],
    ["HJ10","开炉铸甲","armor",7,"灰烬炉","改装","重盾","基础盾改耗 2 点，盾值 +12，时长 +1 秒。","攒够 2 点才能防守，挡一次小招也要付全价。"],
    ["HJ11","熔蜡封印","accessory",7,"灰烬炉","改装","抢先爆发","每战第一次过载 +8，之后本战所有急救 −6。","先急救可以避开损失，先开火则会削弱救治。"],
    ["HJ12","过火铜箍","accessory",7,"灰烬炉","改装","搏命轻击","自身半血或以下且支付后能保留至少 1 生命时，轻击自动支付 3 生命，主伤害 +9。每战 1 次。","满足条件自动支付，可能使下一记敌招致命。"]
  ].map(([id,name,slot,biome,source,category,tag,desc,trade])=>({id,name,slot,biome,source,category,tag,desc,trade,family:'local'}));
  const eligible=(r,id)=>!root.FogAscent||root.FogAscent.allowed(r,id);
  const items=Object.fromEntries([...list,...regional].map(o=>[o.id,o]));
  const favored=[
    ['sprout','vine'],['shell','weight'],['maul','claw'],['veil','herb'],
    ['nut','fork'],['maul','weight'],['lamp','prism'],['shell','claw']
  ];
  function inventory(r){
    const g=r.gear??={};
    g.slots??={};
    g.owned??=[...new Set(Object.values(g.slots).filter(id=>Object.hasOwn(items,id)))];
    g.boss??=g.owned.find(id=>bossIds.includes(id))||null;
    for(const s of Object.keys(slots))g.slots[s]??=null;
    return g
  }
  // 与局内装备试算使用相同的独立序列。略去已持有项时，其余候选的排名不变。
  function unit(...parts){
    let h=2166136261;
    for(const c of JSON.stringify(['gear-v1',...parts]))h=Math.imul(h^c.charCodeAt(0),16777619);
    h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
    return (((h^(h>>>16))>>>0)+.5)/4294967296
  }
  function pick(pool,owned,key,bonus=[]){
    let best=Infinity,result='bandage';
    for(const g of pool){
      if(owned.includes(g.id))continue;
      const score=-Math.log(unit(...key,g.id))/(bonus.includes(g.id)?2:1);
      if(score<best){best=score;result=g.id}
    }
    return result
  }
  function ensure(r){
    const g=inventory(r);
    reveal(r);
    for(const [i,t] of r.tiles.entries()){
      for(const m of t.field?.mobs||[]){
        if(m.wild?.echo){m.carry=false;continue}
        if((m.kind==='E01'||m.kind==='E02'||root.FogFauna?.byId[m.kind]&&/^[EL]/.test(m.kind))&&i>0&&i%6){
          const spent=r.wildChallenge;
          m.carry=!m.wild||!!r.tiles[6]?.cleared&&(!spent||spent.id===m.id&&spent.kind===m.kind);
          continue
        }
        if(typeof m.carry==='boolean')continue;
        const regular=i>0&&i<12&&i!==6&&['moss','crab','moth'].includes(lootFamily(m));
        m.carry=regular&&unit(r.seed,i,'carry',m.id)<(m.main ? .35 : .15)
      }
    }
    return g
  }
  const familyByKind={M01:'moss',M02:'crab',M03:'moth',M04:'crab',M05:'moss',M06:'moth',M07:'moth',M08:'crab',E01:'crab',E02:'moss',R01:'moth',R02:'crab'};
  const lootFamily=m=>m.lootFamily||root.FogBeasts?.[m.kind]?.pool||familyByKind[m.kind]||m.kind;
  function missing(r,kind){
    const {owned}=inventory(r);
    const family=lootFamily(r.tiles[r.pos]?.field?.mobs?.find(m=>m.kind===kind&&!m.dead)||{kind});
    return list.filter(g=>g.family===family&&!owned.includes(g.id)).length
  }
  function chest(r,t){
    const {owned}=inventory(r),step=r.tiles.indexOf(t);
    const slot=['weapon','armor','accessory'][step];
    const pool=slot?ordinary.filter(g=>g.slot===slot&&!owned.includes(g.id)):ordinary;
    return pick(pool.length?pool:ordinary,owned,[r.seed,step,'chest'],step?favored[t.biome]:[])
  }
  // 主装备和本地装备独立抽取。先抽类别，空类别自动跳过，再按物品编号稳定排序。
  const weights={early:[6,3,1],late:[3,4,3],patrol:[5,4,1],guard:[2,5,3],purge:[1,3,6]};
  const categories=['常备','专精','改装'];
  function local(r,t,source='chest',entity=''){
    const step=r.tiles.indexOf(t);
    if(step<=0)return null;
    const {owned}=inventory(r),kind=source==='chest'?(step<6?'early':'late'):source;
    const all=regional.filter(o=>o.biome===t.biome&&!owned.includes(o.id)&&eligible(r,o.id));
    const slot=source==='chest'&&['weapon','armor','accessory'][step],priority=all.filter(o=>o.slot===slot);
    const pool=priority.length?priority:all;
    if(!pool.length)return null;
    const key=[r.seed,step,'local',source,entity];
    let category,best=Infinity;
    categories.forEach((label,i)=>{
      if(!pool.some(o=>o.category===label))return;
      const rank=-Math.log(unit(...key,'category',label))/weights[kind][i];
      if(rank<best){best=rank;category=label}
    });
    return pick(pool.filter(o=>o.category===category),owned,key)
  }
  const actOf=(r,t)=>Math.max(1,Math.ceil(r.tiles.indexOf(t)/6));
  function redirects(r,t,id){
    const g=inventory(r),o=items[id];
    if(!o||r.tiles.indexOf(t)<=0||o.biome!==t.biome||g.redirected?.[actOf(r,t)])return [];
    return regional.filter(x=>x.biome===o.biome&&x.slot===o.slot&&x.id!==id&&!g.owned.includes(x.id)&&eligible(r,x.id)).map(x=>x.id)
  }
  function markScout(r,step){
    if(['a1','a2'].some(k=>r.gear?.slots?.[k]==='JG08'))inventory(r).sight={step}
  }
  function reveal(r){
    const g=r.gear,scope=g?.sight;
    if(!scope)return false;
    if(!['a1','a2'].some(k=>g.slots[k]==='JG08')||scope.entered&&scope.step!==r.pos){delete g.sight;return false}
    if(scope.step===r.pos)scope.entered=true;
    return !!scope.entered
  }
  function acquire(r,g,id){
    if(id==='bandage'){
      r.hp=Math.min(r.maxHp,r.hp+10);return true
    }
    if(!Object.hasOwn(items,id)||g.owned.includes(id)||!eligible(r,id))return false;
    g.owned.push(id);return true
  }
  function take(r,id,t=r.tiles[r.pos]){
    if(r.done||r.training||r.battle||bossIds.includes(id))return false;
    const g=inventory(r),switched=items[id]?.family==='local'&&t?.offer?.includes(id)&&redirects(r,t,local(r,t)).includes(id);
    const taken=acquire(r,g,id);
    if(taken&&switched)(g.redirected??={})[actOf(r,t)]=true;
    return taken
  }
  function equip(r,slot,id){
    if(r.done||r.training||r.battle||!Object.hasOwn(slots,slot))return false;
    const g=inventory(r);
    if(id!==null){
      if(g.sold?.includes(id))return false;
      if(!g.owned.includes(id)||items[id]?.slot!==slots[slot])return false;
      if(Object.entries(g.slots).some(([s,other])=>s!==slot&&other===id))return false
    }
    if(slot==='armor'&&g.slots[slot]!==id&&r.station)delete r.station.repair;
    g.slots[slot]=id;reveal(r);return true
  }
  function reward(r,b,t,ids,purified){
    if(r.training||b.over!=='win'||b.lootGear||r.battle&&r.battle!==b)return false;
    const step=r.tiles.indexOf(t);
    if(step<0)return false;
    const g=ensure(r),mobIds=new Set(ids),mobs=t.field?.mobs||[],hp=r.hp;
    b.lootGear=[];b.bossChoice=false;b.localDrops={};
    const grant=(item,source,entity)=>{
      const candidate=local(r,t,source,entity),id=item==='bandage'&&candidate?candidate:item;
      const n=b.lootGear.length;
      if(!acquire(r,g,id))return;
      b.lootGear.push(id);
      if(candidate)b.localDrops[n]={source,entity,id,local:id===candidate}
    };
    // 遍历原有地图序列，按实体发一次。即使收齐后改发绷带，仍保留原携装标记。
    for(const m of mobs){
      if(!mobIds.has(m.id)||!m.dead||m.gearPaid||m.wild?.echo)continue;
      m.gearPaid=true;
      if(m.carry){
        grant(pick(ordinary.filter(o=>o.family===lootFamily(m)),g.owned,[r.seed,step,'mob',m.id]),m.main?'guard':'patrol',m.id)
      }
    }
    if(purified&&t.polluted&&!t.gearPurified&&mobs.length&&mobs.every(m=>m.dead)){
      t.gearPurified=true;
      if(!mobs.some(m=>m.carry))grant(pick(ordinary,g.owned,[r.seed,step,'purge'],favored[t.biome]),'purge','')
    }
    if(step===6&&b.enemy==='boss'&&b.main!==false&&!g.boss&&!t.gearChoiceOffered){
      t.gearChoiceOffered=true;b.bossChoice=true
    }
    b.lootHeal=r.hp-hp;
    return true
  }
  // 已将普通面默认放入装备栏。停留在战果页时可逐只换领本地面，从不同时发两件。
  function alternatives(r,n){
    const b=r.battle,d=b?.localDrops?.[n];
    if(!d||b.over!=='win'||b.lootGear[n]!==d.id)return [];
    const t=r.tiles[b.step],candidate=d.local?d.id:local(r,t,d.source,d.entity);
    return candidate?[...(d.local?[]:[candidate]),...redirects(r,t,candidate)]:[]
  }
  function exchange(r,n,id){
    if(!alternatives(r,n).includes(id))return false;
    const b=r.battle,t=r.tiles[b.step],g=inventory(r),d=b.localDrops[n],from=g.owned.indexOf(d.id);
    if(from<0||g.owned.includes(id)||Object.values(g.slots).includes(d.id))return false;
    if(d.local||id!==local(r,t,d.source,d.entity))(g.redirected??={})[actOf(r,t)]=true;
    g.owned[from]=id;b.lootGear[n]=id;delete b.localDrops[n];return true
  }
  function pickBoss(r,id){
    const b=r.battle;
    if(r.training||r.done||!b?.bossChoice||b.over!=='win'||b.step!==6||!bossIds.includes(id))return false;
    const g=inventory(r);
    if(g.boss||!acquire(r,g,id))return false;
    g.boss=id;b.bossChoice=false;b.lootGear.push(id);
    return true
  }
  // 所有装备状态只记在战斗快照上。预览只读，判定后的次数在施放或命中时扣除。
  const active=g=>g&&[g.weapon,g.armor,g.a1,g.a2].some(id=>items[id]?.family==='local');
  const has=(g,id)=>g?.weapon===id||g?.armor===id||g?.a1===id||g?.a2===id;
  // 保留原装备栏，战前只暂停明确绑定基础技能的配件。实际战斗和切换技能后的预览共用同一套筛选。
  const basicOnly=new Set('YS04 YS06 YS08 YS12 YC04 YC06 YC10 CT04 CT10 DX06 DX08 FC06 FC10 JG10 JH04 JH06 JH10 HJ03 HJ05 HJ06 HJ07 HJ08 HJ10'.split(' '));
  const overloadOnly=new Set('YC07 YC12 CT09 CT11 DX09 DX12 FC08 FC11 JG05 JG09 JH01 JH03 JH08 JH09 JH11 JH12 HJ02 HJ09 HJ11'.split(' '));
  function forKit(slots,kit){
    const result={...slots};
    if(kit)for(const [slot,id] of Object.entries(result)){
      if((kit.shield&&kit.shield!=='basic'&&basicOnly.has(id))||
         (kit.attack&&kit.attack!=='overload'&&overloadOnly.has(id))||
         (kit.heal&&kit.heal!=='basic'&&id==='YS10'))result[slot]=null
    }
    return result
  }
  const worn=r=>r.training?{}:r.battle?.gear||forKit(r.gear?.slots,r.station?.kit);
  const alive=b=>b.foes.filter(e=>e.hp>0);
  const first=foes=>foes.reduce((best,e)=>!best||e.left<best.left?e:best,null);
  const ready=(s,id,cap=1)=>(s[id]||0)<cap;
  const count=(s,id)=>s[id]=(s[id]||0)+1;
  function delay(e,sec){
    if(e&&e.intent.ring!==2){e.left+=sec;e.intent.duration+=sec}
  }
  function opening(r,b){
    const ambushed=!!r.ambushed;delete r.ambushed;
    if(!active(b.gear))return;
    const s=b.gearFx??={};
    const earliest=first(b.foes),attack=first(b.foes.filter(e=>e.intent.damage));
    if(has(b.gear,'FC02'))delay(earliest,1.5);
    if(has(b.gear,'FC03')&&ambushed)delay(attack,2)
  }
  function loadout(r,kit){
    const g=worn(r),b=r.battle;
    if(!active(g))return kit;
    // 通常先组装装备再装入招式。已组装的栏位优先，否则读取本战锁定的招式。
    const spellAt=k=>{
      const art=root.FogArts?.byId?.[b?.arts?.ids?.[k]];
      return kit.spells?.[k]??(art?.spell?art:null)
    };
    if(g.weapon==='YC09'&&!kit.lightRepriced)kit.costs[0]=2;
    if(g.armor==='HJ10')kit.costs[1]=2;
    if(g.armor==='YS10'&&!spellAt(3)&&!b?.stats?.medkit&&!b?.stats?.r072&&!b?.stats?.r078)kit.costs[3]=1;
    if(g.armor==='DX10'){
      for(let k=2;k<=4;k++){
        const spell=spellAt(k);
        if(spell?.fx?.heal||spell?.fx?.regen)kit.blocked[k]='油衣禁用治疗';
        else if(k===3&&!spell)kit.blocked[k]='油衣禁用急救'
      }
    }
    if(g.weapon==='HJ09'&&b&&!spellAt(2)&&r.hp-(kit.overloadUse??b.charge)<1)kit.blocked[2]='自耗后须留 1 生命';
    return kit
  }
  // 轻击、过载与法术直击共用主攻加值。只有表中四件在主攻时计次，其余只耗标。
  const mainLimits={YS07:2,CT08:2,DX04:3,JG07:1};
  function mainBonuses(b,target,add){
    const e=b?.foes[target],s=b?.gearFx||{};
    if(!e)return;
    const grant=(id,value)=>{
      if(has(b.gear,id)&&(!mainLimits[id]||ready(s,id,mainLimits[id])))add(id,'main',value)
    };
    if(e.rings)grant('YS07',5);
    if(s.siphoned)grant('YC08',6);
    if(e.sand)grant('CT08',4);
    if(s.marked===target)grant('DX04',2);
    if(s.match)grant('DX11',s.match);
    if(s.one)grant('JG04',5);
    if(s.main===1&&s.previous!==target)grant('JG07',5)
  }
  function preview(r,p,used,kit,stats){
    const g=worn(r);
    if(!active(g))return;
    const b=r.battle,s=b?.gearFx||{},foes=b?alive(b):[],live=foes.length,f=b?.foes[b.target],m=f?.intent;
    const energy=b?.charge??0,full=f?f.hp>f.max/2:true,half=r.hp<=r.maxHp/2,arm=f?.armor||0;
    const t=first(foes),hit=first(foes.filter(e=>e.intent.damage));
    const shieldN=(s.shields||0)+1,aidN=(s.aids||0)+1;
    const on=id=>has(g,id),can=(id,limit)=>on(id)&&ready(s,id,limit);
    const proc=p.procs=[[],[],[],[],[]];
    const onUse=(k,id)=>{proc[k].push(id);return true};
    mainBonuses(b,b?.target,(id,effect,n)=>{
      p.light+=n;p.overload+=n;
      if(mainLimits[id]){onUse(0,id);onUse(2,id)}
    });
    if(on('YS01')&&full)p.light+=2;
    if(can('YS03',2)&&(f?.resprout||arm>0&&!f.resproutUsed)&&onUse(0,'YS03'))p.light+=4;
    if(can('YS05',2)&&s.chain===2&&s.previous===b?.target&&onUse(0,'YS05'))p.light+=6;
    if(on('YS08')&&s.seed)p.shield+=5;
    if(on('YS09'))p.light+=full?-2:5;
    if(on('YS12'))p.shield+=shieldN===1?-3:shieldN>=3?5:0;
    if(on('YC01')&&arm)p.light+=5;
    if(can('YC04',2)&&energy===1&&onUse(1,'YC04'))p.shield+=3;
    if(can('YC05',3)&&energy-kit.costs[0]===1&&onUse(0,'YC05'))p.light+=4;
    if(on('YC06')&&(shieldN===2||shieldN===4))p.shield+=6;
    if(can('YC07',2)&&s.lastCost&&used!==s.lastCost&&onUse(2,'YC07'))p.overload+=5;
    if(on('YC09')&&!kit.lightRepriced)p.light+=11;
    if(on('YC10'))p.shield-=3;
    if(on('YC11')&&!s.lights)p.light-=2;
    if(on('YC12')){
      if(used===5)p.stripOverload=Math.min(arm,p.strip+8);
      if(used===3)p.overload-=3
    }
    if(on('CT01')&&f?.hp<=12)p.light+=4;
    if(can('CT04',2)&&foes.some(e=>e.armor>0&&e.intent.damage>0)&&onUse(1,'CT04'))p.shield+=3;
    if(can('CT05',2)&&arm&&onUse(4,'CT05'))p.jamExtra=Math.min(arm,kit.jamCap??Infinity,8);
    if(on('CT09')){p.overload-=4;p.bypass=true}
    if(on('CT10'))p.shield+=shieldN===1?10:-3;
    if(on('CT11')&&!s.bursts)p.overload+=arm?-4:7;
    if(on('CT12')){if(s.clay)p.light+=6;p.jam-=1}
    if(on('DX01')&&['siphon','heal','armor'].includes(m?.effect))p.light+=3;
    if(on('DX03')&&s.wick)p.jamExtra=(p.jamExtra||0)+5;
    if(on('DX05')&&s.night)p.light+=s.night;
    if(can('DX06',2)&&energy-kit.costs[1]===1&&onUse(1,'DX06')){p.shield+=3;p.seconds++}
    if(on('DX08')&&s.shade){p.shield+=5;p.seconds+=.5}
    if(on('DX09'))p.overload+=half?-5:8;
    if(on('DX12'))p.overload+=m&&!m.damage?7:-2;
    if(on('FC01')&&f?.left>6)p.light+=2;
    if(can('FC04',3)&&live>1&&f===t&&f.windTurn!==f.turn&&onUse(0,'FC04'))p.light+=3;
    if(can('FC05',2)&&m?.damage&&f.left<=1.5&&f.sickleTurn!==f.turn&&onUse(0,'FC05'))p.light+=5;
    if(can('FC06',2)&&hit?.left<=1&&onUse(1,'FC06'))p.shield+=5;
    if(on('FC08')&&s.pause)p.overload+=5;
    if(on('FC09'))p.jam-=1;
    if(on('FC10')){p.seconds-=1;if(t?.left<=.8)p.shield+=8}
    if(on('FC11')&&f)p.overload+=f.left>8?6:f.left<=2?-3:0;
    if(on('FC12')&&!s.jams){p.jam=.5;p.jamExtra=(p.jamExtra||0)+10}
    if(on('JG01')&&live>1&&foes.every(e=>e.hp>=f.hp))p.light+=2;
    if(on('JG05')&&live>1)p.overload+=Math.min(7,Math.floor((Math.max(...foes.map(e=>e.hp))-f.hp)/2));
    if(on('JG09')){p.overload-=live>1?8:3;if(live>1)p.sideOverload+=12}
    if(on('JG10'))p.shield+=s.aids?-2:4;
    if(can('JG11',2)){
      if(p.sideLight){p.light-=3;p.sideLight+=6;onUse(0,'JG11')}
      if(p.sideOverload){p.overload-=3;p.sideOverload+=6;onUse(2,'JG11')}
    }
    if(on('JG12')&&b?.foes.length>1)p.light+=live>1?-1:3;
    if(on('JH01')&&used===4)p.overload+=6;
    if(on('JH03')&&used===4&&live>1)p.overload+=Math.min(6,3*(live-1));
    if(can('JH05',3)&&energy===5&&onUse(0,'JH05'))p.light+=4;
    if(on('JH08')&&!s.costs?.includes(used))p.overload+=(s.costs?.length||0)*4;
    if(on('JH09'))p.overload+=!s.bursts?-5:s.bursts===1?14:0;
    if(on('JH10')){p.shield+=live>1?3:-2;if(live>1)p.seconds+=.8}
    if(on('JH11')&&p.sideOverload){p.overload+=Math.min(8,Math.floor(p.sideOverload/2));p.sideOverload=0}
    if(on('JH12'))p.overload+=used%2?3:-5;
    if(on('HJ01')&&half)p.light+=2;
    if(on('HJ03')&&s.cool)p.shield+=4;
    if(on('HJ05')&&b?.guard>0&&!s.hammer){p.hammer=Math.min(5,b.shield);p.light+=p.hammer}
    if(can('HJ06',2)&&b?.lastSkill===4&&onUse(1,'HJ06'))p.shield+=6;
    if(on('HJ07')&&s.cinder)p.light+=s.cinder;
    if(on('HJ08')&&[4,8].includes((s.spent||0)+kit.costs[1]))p.shield+=6;
    if(on('HJ09')){p.overload+=2*used;p.lifeOverload=used}
    if(on('HJ10')){p.shield+=12;p.seconds++}
    if(on('HJ11')&&!s.bursts)p.overload+=8;
    if(can('HJ12')&&half&&r.hp>=4&&onUse(0,'HJ12')){p.light+=9;p.lifeLight=3}
    if(aidN===1){
      if(on('YS06')&&b?.guard>0)p.heal+=4;
      if(on('YS10')&&!stats?.medkit&&!stats?.r072&&!stats?.r078)p.heal-=7;
      if(on('YC03'))p.heal+=half?9:-3;
      if(on('HJ04')&&s.spent>=5)p.heal+=6;
      if(on('HJ11')&&s.bursts)p.heal-=6
    }
    if(on('DX10'))p.heal=0;
    for(const key of ['light','shield','overload','heal'])p[key]=Math.max(0,p[key]);
    p.seconds=Math.round(p.seconds*1000)/1000
  }
  function beforeCast(r,k,p){
    const b=r.battle;
    if(!active(b.gear)||k>=5)return;
    const s=b.gearFx??={},e=b.foes[b.target];
    const locked={target:b.target,hp:e.hp,armor:e.armor,energy:b.charge,left:e.left,damage:e.intent.damage,live:alive(b).length};
    for(const id of p.procs[k])count(s,id);
    if(k===0){
      if(has(b.gear,'CT03')&&e.armor>0&&!e.wedgeUsed){e.wedgeUsed=true;e.wedge=true}
      if(p.hammer){s.hammer=true;b.shield-=p.hammer;if(!b.shield)b.guard=0}
    }
    const life=k===0?(p.lifeLight||0)-(p.last?2:0):k===2?p.lifeOverload:0;
    if(life)r.hp=Math.round((r.hp-life)*1000)/1000;
    return locked
  }
  function reduced(b,prior){
    const g=b.gear,s=b.gearFx,foes=alive(b);
    if(foes.length&&foes.length<prior){
      if(foes.length===1&&has(g,'JG04'))s.one=true;
      if(g.armor==='JG06'&&!s.JG06){s.JG06=true;for(const f of foes)delay(f,1.5)}
    }
  }
  function afterMain(b,target,armor){
    const g=b.gear,s=b.gearFx,e=b.foes[target];
    e.rings=false;e.sand=false;s.match=0;s.siphoned=false;s.one=false;
    if(has(g,'YS08')&&!e.hp&&alive(b).length&&!s.seed&&ready(s,'YS08',2)){s.seed=true;count(s,'YS08')}
    if(has(g,'CT08')&&armor>0&&!e.armor&&e.hp>0&&!e.sandUsed){e.sandUsed=true;e.sand=true}
    s.previous=target;count(s,'main')
  }
  function markFruit(g,e){
    if(has(g,'YS03')&&e.hp>0&&!e.resproutUsed)e.resprout=e.resproutUsed=true
  }
  function afterCast(r,k,p,lock,used,amount,strike){
    if(!lock||k>=5)return;
    const b=r.battle,s=b.gearFx,g=b.gear,e=b.foes[lock.target],on=id=>has(g,id);
    let refund=0;
    if(k===0||k===2){
      if(k===0){
        if(p.procs[0].includes('YS03')){e.resproutUsed=true;e.resprout=false}
        s.chain=s.previous===lock.target?(s.chain||0)+1:1;
        if(s.chain===3)s.chain=0;
        if(used>0&&on('CT07')&&!s.CT07&&amount>0&&amount===lock.armor-p.strip&&lock.hp===e.hp&&!e.armor){s.CT07=true;refund++}
        if(p.procs[0].includes('FC04'))e.windTurn=e.turn;
        if(p.procs[0].includes('FC05'))e.sickleTurn=e.turn;
        if(on('JH07')&&!s.JH07){
          if(e.afterglow&&used>0){s.JH07=true;refund++}
          else if(e.hp>0&&e.hp<=3)e.afterglow=true
        }
        s.night=0;s.cinder=0;s.clay=false;count(s,'lights')
      }else{
        s.chain=0;s.pause=false;s.lastCost=used;
        s.costs??=[];if(!s.costs.includes(used))s.costs.push(used);
        if(!s.bursts&&on('HJ02'))s.apron=true;
        count(s,'bursts')
      }
      afterMain(b,lock.target,lock.armor)
    }else if(k===1){
      count(s,'shields');
      s.hammer=false;s.seed=false;s.cool=false;s.shade=false;s.touched=false;s.resin=false
    }else if(k===3){
      if(!s.aids){
        if(on('YS06')&&b.guard>0)b.guard++;
        if(on('DX03')&&amount>=12)s.wick=true;
        if(on('DX05'))s.night=Math.min(8,Math.floor(amount/2));
        if(on('DX07')&&lock.energy>=4)refund++;
        if(on('DX11'))s.match=amount<8?8:-2
      }
      count(s,'aids')
    }else{
      count(s,'jams');
      markFruit(g,e);
      if(on('FC09'))for(const f of b.foes){
        if(f!==e&&f.hp>0&&f.jamTurn!==f.turn){delay(f,1.5);f.jamTurn=f.turn}
      }
      if(on('CT06')&&lock.damage>0&&lock.armor>=6&&!s.CT06){s.CT06=true;e.intent.grout=true}
      if(on('CT12')&&lock.armor>0&&!s.clay&&ready(s,'CT12',2)){s.clay=true;count(s,'CT12')}
      if(on('FC07')&&lock.left>5&&!s.FC07){s.FC07=true;refund++}
      if(on('FC08')&&lock.damage>0&&lock.left<=2&&!s.pause&&ready(s,'FC08',2)){s.pause=true;count(s,'FC08')}
      if(on('HJ03')&&lock.armor===0&&!s.HJ03){s.HJ03=true;s.cool=true}
      if(p.jamExtra&&e.hp>0)strike(b,e,p.jamExtra);
      s.wick=false
    }
    s.spent=(s.spent||0)+used;
    b.charge=Math.min(5,b.charge+Math.min(used,refund));
    reduced(b,lock.live)
  }
  function expire(b){
    const s=b.gearFx;
    if(!s)return;
    if(has(b.gear,'DX08')&&s.shields===1&&!s.touched)s.shade=true;
    if(has(b.gear,'HJ07')&&b.shield&&!s.HJ07){s.HJ07=true;s.cinder=Math.min(5,Math.floor(b.shield/2))}
  }
  function newArmor(b,e,amount,readOnly=false){
    if(!amount)return 0;
    if(has(b.gear,'JH02')&&!b.gearFx?.JH02){
      amount=Math.max(0,amount-8);
      if(!readOnly)(b.gearFx??={}).JH02=true
    }
    if(e.wedge){
      amount=Math.max(0,amount-5);
      if(!readOnly)e.wedge=false
    }
    return amount
  }
  function beforeMove(b,e){
    if(!active(b.gear))return;
    b.gearFx??={};
    return {hp:e.hp,energy:b.charge,shield:b.shield,live:alive(b).length}
  }
  function protect(b,e,m,loss,blocked){
    if(!m.damage||!active(b.gear))return 0;
    const g=b.gear,s=b.gearFx;
    let tanked=0;
    const lessen=(id,limit,value,key=id)=>{
      if(loss>tanked&&has(g,id)&&ready(s,key,limit)){
        tanked+=Math.min(value,loss-tanked);count(s,key)
      }
    };
    if(m.damage<=12)lessen('YS02',2,3);
    if(b.charge<=1)lessen('YC02',1,4,'YC02Guard');
    if(m.damage>=16)lessen('CT02',2,4);
    if(m.grout){tanked+=Math.min(7,loss-tanked);delete m.grout}
    if(!s.danger&&!blocked)lessen('DX02',1,5);
    s.danger=true;
    lessen('DX10',3,6);
    if(s.apron){s.apron=false;lessen('HJ02',1,5)}
    if(b.charge===0)lessen('YC11',2,4);
    return tanked
  }
  function survive(r,loss){
    const b=r.battle;
    if(b.gear?.armor!=='JG02'||r.hp<10||loss<r.hp||b.gearFx.JG02)return 0;
    b.gearFx.JG02=true;
    return loss-r.hp+1
  }
  function afterMove(r,e,m,lock,blocked,strike){
    if(!lock)return;
    const b=r.battle,s=b.gearFx,g=b.gear,on=id=>has(g,id);
    const notes=[];
    if(m.ring!==1&&count(e,'resolvedMoves')===2&&on('YS07'))e.rings=true;
    if(!m.damage&&on('DX04')&&s.marked==null)s.marked=b.foes.indexOf(e);
    // 署名：Codex（OpenAI）｜2026-12-25｜补枝与补棱按实际获治疗对象触发刺果坠和倒刺藤环，满血或落空不触发。
    const patient=m.healTarget==null?e:b.foes[m.healTarget];
    const restored=m.healed??(m.effect==='heal'&&patient===e?e.hp-lock.hp:0);
    if(restored>0&&patient?.hp>0){
      markFruit(g,patient);
      if(on('YS11')&&!patient.thorn){
        patient.thorn=true;
        const amount=Math.min(9,restored+3);strike(b,patient,amount);notes.push('藤环反伤 '+amount)
      }
    }
    if(m.effect==='siphon'&&b.charge<lock.energy&&on('YC02')&&!s.YC02){
      s.YC02=true;b.charge++;notes.push('潜衣保住 1 充能')
    }
    const drained=m.effect==='siphon'&&b.charge<lock.energy;
    if((drained||lock.energy===0&&m.damage>0)&&r.hp>0&&on('YC08')&&!s.siphoned&&ready(s,'YC08',2)){
      count(s,'YC08');s.siphoned=true;notes.push('耳坠下次主攻 +6')
    }
    if(blocked>0){
      s.touched=true;
      if(blocked===m.damage&&lock.shield>blocked&&on('YS04')&&!s.resin&&ready(s,'YS04',2)){
        b.guard++;s.resin=true;count(s,'YS04')
      }
      const broken=lock.shield===blocked,exact=broken&&blocked===m.damage;
      if(exact&&on('JH04')&&!s.JH04){s.JH04=true;if(b.charge<5){b.charge++;notes.push('镜扣返能 1')}}
      if(r.hp>0&&broken&&on('YC10')&&ready(s,'YC10',2)){count(s,'YC10');strike(b,e,6);notes.push('刺甲反击 6')}
      if(r.hp>0&&exact&&on('JH06')&&!s.JH06){s.JH06=true;strike(b,e,8);notes.push('镜甲反击 8')}
      if(r.hp>0&&e.hp>0&&on('YS11')&&!s.YS11){s.YS11=true;strike(b,e,5);notes.push('藤环格挡反击 5')}
    }
    reduced(b,lock.live);
    return notes.join(' · ')
  }
  // 法术模块负责灯杖、苔包与强化的整次缩放。这里只向主目标首段提供一次加值。
  const spellMain=p=>p.counterType==='light'||p.counterType==='heavy';
  function spellPlan(b,p,add){
    if(active(b.gear)&&spellMain(p))mainBonuses(b,p.target,add)
  }
  function spellCommit(b,p,before){
    if(!active(b.gear))return;
    const s=b.gearFx??={};
    if(s.lastSpellId!=null&&p.castId<=s.lastSpellId)return;
    s.lastSpellId=p.castId;
    if(spellMain(p)){
      for(const id of Object.keys(mainLimits)){
        if(has(b.gear,id)&&p.procs.some(x=>x.source===id&&x.effect==='main'))count(s,id)
      }
      s.chain=0;
      afterMain(b,p.target,before.armor)
    }
    s.spent=(s.spent||0)+p.spent;
    reduced(b,before.live)
  }
  function spellTick(b,prior){
    if(active(b.gear)&&b.gearFx)reduced(b,prior)
  }
  root.FogGear={spellPlan,spellCommit,spellTick,items,forKit,bossIds,favored,ensure,missing,chest,local,redirects,take,equip,reward,pickBoss,alternatives,exchange,markScout,reveal,
    loadout,preview,opening,newArmor,beforeCast,afterCast,expire,beforeMove,protect,survive,afterMove};
})(window);
