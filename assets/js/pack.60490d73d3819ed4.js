// 署名：Codex（OpenAI）｜2026-12-24｜内衬坐标、遗物与印记独立摆放、点亮判定及旧存档迁移。
// 署名：Codex（OpenAI）｜2026-12-25｜5×4 内衬、五种遗物轮廓、旧布局迁移与最少移动件数的自动点亮。
// 署名：Codex（OpenAI）｜2026-12-25｜5×5 背包，按路线取得七种固定印记，手动与自动摆放共用方向约束。
// 署名：Codex（OpenAI）｜2026-12-25｜v0.10.4 接入十二件遗物的实体轮廓、局内备用栏与旧版管组迁移。
(function (root) {
  'use strict';
  root.createPack = function createPack(G) {
    const version = 4, width = 5, height = 5, total = width * height;
    // 署名：Codex（OpenAI）｜2026-12-25｜三批遗物、互斥过载改造、修械工并联端点和四套新试摆。
    // 署名：Codex（OpenAI）｜2026-12-25｜工匠专属书签可装入，独立于 120 件普通遗物。
    const defs = root.RELICS, keys = Object.getOwnPropertyNames(defs);
    // 署名：Codex（OpenAI）｜2026-12-25｜六组改造共用互斥判定，纳入十组双方案试拼，支持工坊留空格。
    const conflict=(k,items)=>defs[k].excludes.find(id=>items[id]);
    const defaults = {bell: 10, pen: 7, salt: 6, tube: 0, rain: 13};
    // 铜铃沿用旧版的拐角锚点，其余以首个实格为锚点。空洞始终可用。
    const shapes = Object.fromEntries(keys.map(k=>{
      const occupied = [];
      defs[k].shape.split('/').forEach((line,y)=>[...line].forEach((c,x)=>{
        if(c==='#') occupied.push([x,y]);
      }));
      const [ax,ay] = occupied.splice(k==='bell'?1:0,1)[0];
      return [k,occupied.map(([x,y])=>[x-ax,y-ay])];
    }));
    // 印记的两臂指向地图上的原方位。横、右下、散沿用前三个存档编号。
    const seals = [
      [[-1,0],[1,0]], [[1,0],[0,1]], [], [[0,-1],[0,1]],
      [[-1,0],[0,1]], [[-1,0],[0,-1]], [[1,0],[0,-1]]
    ];
    const inRange = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
    const owned = (r, key) => keys.includes(key) && r.relics.includes(key);
    const unlocked = (r, kind) => inRange(kind, seals.length) && r.stamps.includes(kind);
    const pose = ({at, rot}) => ({at, rot});
    const stamp = p => ({kind: p.kind, at: p.at, rot: 0});

    // 第一个格始终是旋转锚点，印记的锚点即中心。先检查二维边界，禁止从行尾绕到下一行。
    function cells(key, p) {
      if (!p || !inRange(p.at, total) || !inRange(p.rot, 4)) return null;
      const shape = key === 'seal' ? (p.rot === 0 && inRange(p.kind, seals.length) && seals[p.kind])
        : (keys.includes(key) && shapes[key]);
      if (!shape) return null;
      const result = [p.at];
      for (let [dx, dy] of shape) {
        for (let i = 0; i < p.rot; i++) [dx, dy] = [-dy, dx];
        const x = p.at % width + dx, y = Math.floor(p.at / width) + dy;
        if (!inRange(x, width) || !inRange(y, height)) return null;
        result.push(y * width + x);
      }
      return result;
    }
    function owners(items, skip) {
      const board = Array(total).fill(null);
      for (const [k, p] of Object.entries(items)) {
        if (k !== skip) for (const at of cells(k, p)) board[at] = k;
      }
      return board;
    }
    function glow({items, seal}) {
      if (!seal) return null;
      const board = owners(items);
      const lit = G.glow(cells('seal', seal).map(at => ({
        x: at % width, y: Math.floor(at / width), item: board[at]
      })));
      return lit && {kind: seal.kind, ...lit};
    }
    function ends(pack){
      if(!pack.seal||pack.seal.kind===2)return [];
      const board=owners(pack.items);
      return cells('seal',pack.seal).slice(1).map(i=>board[i])
    }
    const group=(pack,lit)=>[lit.item,...ends(pack).sort()].join('/');
    function parallel(r,key){
      if(r.battle||r.job!=='mechanic'||!r.lit?.strong||!ends(r.pack).includes(key))return fail('请选择已点亮印记的端点');
      const pack=snapshot(r);
      pack.link={key,group:group(pack,r.lit)};
      return finish(r,pack,true)
    }

    // 一件只在印记上占一处。25 位整数既能判断实体碰撞，也能判断是否重复接触。
    const mask = footprint => footprint.reduce((bits, i) => bits | 1 << i, 0);
    function catalog(k, kind) {
      const list = [];
      const turns = k === 'seal' ? 1 : 4;
      for (let at=0; at<total; at++) for (let rot=0; rot<turns; rot++) {
        const p = {at, rot, kind}, footprint = cells(k, p);
        if (footprint) list.push({...p, bits: mask(footprint)});
      }
      return list;
    }
    const placements = Object.fromEntries(keys.map(k => [k, catalog(k)]));
    const sealPositions = seals.map((_, kind) => catalog('seal', kind));
    const same = (a, b) => a?.at === b.at && a?.rot === b.rot;
    const distance = (a, b) => Math.abs(a.at % width - b.at % width)
      + Math.abs(Math.floor(a.at / width) - Math.floor(b.at / width));

    // 先只调整印记。没有解时逐步增加允许挪动的物件数，未取得的遗物不参与排布。
    function arrange(held, items, seal, focus = null) {
      if(held.some(k=>defs[k].excludes.some(id=>held.includes(id))))return null;
      if(held.reduce((n,k)=>n+defs[k].size,0)>total)return null;
      const options = {};
      for (const k of held) {
        const pref = items[k] || {at: defaults[k]??0, rot: 0};
        const score = p => distance(pref,p)*4 + Number(pref.rot !== p.rot);
        const seen = new Set();
        options[k] = [...placements[k]].sort((a,b) => score(a)-score(b))
          .filter(p => !seen.has(p.bits) && seen.add(p.bits))
          .map(p => ({...p, cost: items[k] && !same(items[k],p) ? 1 : 0}));
      }
      const templates = focus ? [...sealPositions[focus.kind]].sort((a,b) =>
        Number(same(seal,b))-Number(same(seal,a))) : [null];
      for (let limit=0; limit<=held.length; limit++) for (const route of templates) {
        const target = route?.bits || 0, center = route ? 1 << route.at : 0;
        const order = held.map(k => {
          const list = options[k].filter(p => {
            if (p.cost > limit) return false;
            if (!route) return true;
            const overlap = p.bits & target;
            if (k === focus.item) return overlap === center;
            return !(overlap & center) && !(overlap & (overlap-1));
          });
          return {k,list};
        }).sort((a,b) => defs[b.k].size-defs[a.k].size || a.list.length-b.list.length);
        if (order.some(row => !row.list.length)) continue;
        const result = {}, miss = order.map(()=>new Map());
        function fit(i, taken, left) {
          if (i === order.length) return (taken & target) === target;
          if ((miss[i].get(taken)??-1)>=left) return false;
          const {k,list} = order[i];
          for (const p of list) {
            if (p.cost > left) break; // 不挪动的候选一定排在首位
            if (p.bits & taken) continue;
            if (fit(i+1, taken | p.bits, left-p.cost)) {
              result[k] = pose(p);
              return true;
            }
          }
          miss[i].set(taken,left);
          return false;
        }
        if (fit(0,0,limit)) {
          const layout = Object.fromEntries(held.map(k => [k, result[k]]));
          return {version, items: layout, seal: route ? stamp(route) : seal};
        }
      }
      return null;
    }
    function available(k,taken) {
      const pref = defaults[k];
      const free = p => !(p.bits & taken);
      return placements[k].find(p => p.at===pref && p.rot===0 && free(p)) ||
        placements[k].find(free);
    }
    function snapshot(r) {
      const old = r.pack, legacy = !!old && old.version!==version;
      const held = [...new Set(r.relics)].filter(k=>keys.includes(k));
      const kit = {version, known:held, items:{}, seal:null};
      if(old?.link)kit.link={...old.link};
      const items = kit.items;
      const board4 = legacy && (old.version==null || old.version<2);
      function read(k,p){
        if(!p || !inRange(p.rot,4) || !inRange(p.at,board4?12:old.version===2?20:total))return null;
        if(!board4)return {...p};
        const at=Math.floor(p.at/4)*width+p.at%4;
        if(k==='bell'){
          const rot=(p.rot+2)%4;
          return {at,rot:cells(k,{at,rot})?rot:(p.rot+1)%4}
        }
        return {...p,at};
      }
      const saved=read('seal',old?.seal);
      if(saved && unlocked(r,saved.kind) && cells('seal',saved))kit.seal=stamp(saved);
      const preferred={};
      let taken=0;
      // 新收集只使用空位。手动收起的遗物留在备用栏，读档或再拾取时不强制装回。
      for(const k of held){
        const p=read(k,old?.items?.[k]);
        if(!p||conflict(k,items))continue;
        preferred[k]=pose(p);
        const footprint=cells(k,p);
        if(!footprint || (taken&mask(footprint)))continue;
        items[k]=pose(p);
        taken|=mask(footprint);
      }
      for(const k of held){
        if(items[k] || conflict(k,items) || (!legacy && old?.known?.includes(k)))continue;
        const free=available(k,taken);
        if(free){items[k]=pose(free);taken|=free.bits}
      }
      if(legacy){
        // 两格蓄能管升级成九格，尽量保留原点亮物，再尝试只保留已装入物。
        const prev = r.lit;
        const all = held.every(k=>items[k]);
        if(prev && held.includes(prev.item) && unlocked(r,prev.kind)
          && (prev.kind===2 || held.length>=3) &&
          (!all || glow(kit)?.item!==prev.item || kit.seal?.kind!==prev.kind)){
          const restored=arrange(held,preferred,kit.seal,prev);
          if(restored)return {...kit,items:restored.items,seal:restored.seal};
        }
        if(!all){
          const restored=arrange(held,preferred,kit.seal);
          if(restored)kit.items=restored.items;
        }
        const adjust=held.filter(k=>!kit.items[k] || (prev?.item===k && glow(kit)?.item!==k));
        if(adjust.length)kit.adjust=adjust;
      }else if(old?.adjust?.length)kit.adjust=old.adjust.slice();
      return kit;
    }
    function finish(r, pack, commit) {
      const lit = glow(pack);
      if(r.job==='mechanic'&&lit?.strong&&pack.link?.group===group(pack,lit)&&ends(pack).includes(pack.link.key)){
        lit.parallel=pack.link.key;
      }else delete pack.link;
      if (commit) {r.pack = pack; r.lit = lit}
      return {ok: true, reason: '', lit};
    }
    const fail = reason => ({ok: false, reason, lit: null});
    function ensure(r) {
      finish(r, snapshot(r), true);
      return r.pack;
    }
    function tryMove(r, key, p, commit = false) {
      if (r.battle) return fail('请在战斗外调整背包');
      const pack = snapshot(r);
      if (key === 'seal') {
        if (p === null) pack.seal = null;
        else {
          if (!unlocked(r, p?.kind)) return fail('尚未获得这枚路线印');
          if (p.rot !== 0) return fail('路线印方向固定，只能移动');
          if (!cells(key, p)) return fail('印记超出背包边界');
          pack.seal = stamp(p);
        }
      } else {
        if (!owned(r, key)) return fail('尚未获得这件遗物');
        if(p===null){delete pack.items[key];return finish(r,pack,commit)}
        const other=conflict(key,pack.items);
        if(other)return fail('与'+defs[other].name+'互斥，请从备用栏选择替换');
        const footprint = cells(key, p);
        if (!footprint) return fail('遗物超出背包边界');
        const board = owners(pack.items, key);
        if (footprint.some(at => board[at])) return fail('这里已有其他遗物');
        pack.items[key] = pose(p);
      }
      return finish(r, pack, commit);
    }
    // 用户主动装入时允许整理。无法同时容纳时，现有物品、备用栏与点亮状态全部原样保留。
    function equip(r,key,commit=true,replace=null){
      if(r.battle)return fail('请在战斗外调整背包');
      if(!owned(r,key))return fail('尚未获得这件遗物');
      const pack=snapshot(r);
      if(pack.items[key])return finish(r,pack,commit);
      const other=conflict(key,pack.items);
      if(other){
        if(replace!==other)return {...fail('与'+defs[other].name+'互斥'),conflict:other};
        delete pack.items[other]
      }
      const list=Object.keys(pack.items),held=[...list,key];
      const size=held.reduce((n,k)=>n+defs[k].size,0);
      if(size>total)return fail('还差 '+(size-total)+' 格，请先收起其他遗物');
      const taken=list.reduce((n,k)=>n|mask(cells(k,pack.items[k])),0);
      const free=available(key,taken);
      if(free)pack.items[key]=pose(free);
      else{
        const lit=glow(pack);
        const solution=(lit && arrange(held,pack.items,pack.seal,lit)) || arrange(held,pack.items,pack.seal);
        if(!solution)return fail('轮廓冲突，请先收起其他遗物');
        pack.items=solution.items;pack.seal=solution.seal;
      }
      return finish(r,pack,commit)
    }
    function auto(r, kind, item, commit = true) {
      if (r.battle) return fail('请在战斗外调整背包');
      if (!unlocked(r, kind)) return fail('尚未获得这枚路线印');
      if (!owned(r, item)) return fail('尚未获得这件遗物');
      const pack = snapshot(r);
      if(!pack.items[item])return fail('请从备用栏装入这件遗物');
      if (kind !== 2 && Object.keys(pack.items).length < 3) return fail('需要三件不同的遗物');
      // 正方形任意一格沿横轴或纵轴都有同件的邻格，直印无法同时接到两件其他遗物。
      if ((kind === 0 || kind === 3) && defs[item].noLine) return fail('直印无法点亮这件遗物，请换弯印或散印');
      // 优先只挪动印记，保持已有布局。若当前布局无法点亮目标，才重排遗物。
      if (pack.seal?.kind === kind && glow(pack)?.item === item) return finish(r, pack, commit);
      for (const at of cells(item, pack.items[item])) {
        pack.seal = {kind, at, rot: 0};
        if (cells('seal', pack.seal) && glow(pack)?.item === item) return finish(r, pack, commit);
      }
      const solution = arrange(Object.keys(pack.items), pack.items, null, {kind,item});
      return solution ? finish(r, {...pack,items:solution.items,seal:solution.seal}, commit) : fail('当前轮廓无法点亮这件遗物');
    }
    // 工坊沿用提案试拼题。按占格反查转角，避免重复维护轮廓坐标。
    const presets=[
      ['跨战蓄能','TTTRR/TTTRR/TTTSF/BBHHF/BFFFF'],
      ['格挡反击','PPPRR/MMMRR/MMMSF/BBHHF/BFFFF'],
      ['连对轻击','MMMRR/MMMRR/PPPSF/BBHHF/BFFFF'],
      ['炉芯蓄热','GCCRR/CCCRR/CCCSF/WCHHF/WFFFF'],
      ['潮滩救援','箱箱箱撑蜡/箱箱箱撑撑/箱箱箱绵绵/囊囊囊盘盘/囊盘盘盘盘',12],
      ['换手连击','轮轮轮轮钉/轮轮轮钩钩/轮轮码码码/索索索索哨/哨哨哨哨哨',7],
      ['雾区测绘','机机机机机/机锤锤钳机/机锤夹钳机/鞋鞋鸢鸢鸢/鞋鞋鸢鸢鸢',10],
      ['定量过载','机机机机机/机泵泵泵机/机泵泵泵机/盐泵泵泵钉/笔笔笔瓶瓶',16,4],
      // 同一局甲、乙两套备选。中点是刻意留空的格子，不能自动回填。
      ['攒两题压字','机机机机机/机笔笔笔机/机轴轴轴机/轴轴簧簧签/轴杆杆杆杆',14,4,{签:'r097',簧:'r044',笔:'pen',杆:'r046',轴:'r047',机:'r048'}],
      ['凑齐三枚字模','架架架布布/架帽架布布/架架架刀刀/筒架筒筒刀/筒筒筒绳绳',7,0,{帽:'r043',绳:'r098',刀:'r045',布:'rain',筒:'r101',架:'r102'}],
      ['存进下一战','轮管管管瓶/轮管管管瓶/轮管管管匣/轮轮轮匣匣/杯杯杯匣珠',17,6,{珠:'r049',瓶:'bottle',杯:'r051',匣:'cashbox',轮:'fan',管:'tube'}],
      ['四点先打，三点再打','片片箱箱箱/片片箱箱箱/流表表箱箱/流表表·箱/表表簧簧簧',7,4,{流:'spill',簧:'spring',片:'r052',表:'r053',箱:'r054'}],
      ['耗能点火','桥链链链链/桥桥链链布/桥齿炉炉布/珠炉炉炉炉/珠珠炉炉炉',16,3,{齿:'r055',布:'r116',珠:'r057',桥:'bridge',链:'r059',炉:'core'}],
      ['两次轻击买一对','键键键轮爪/键键键轮爪/床床床爪爪/床床床角楔/床床床角角',12,6,{楔:'r115',轮:'r056',角:'corner',爪:'r058',键:'r083',床:'r060'}],
      ['挡一声重响','闸闸闸闸盐/闸闸闸闸锤/闸铃锤锤锤/铃铃锤锤环/索索索索环',17,4,{盐:'salt',环:'r062',铃:'bell',索:'rope',锤:'r065',闸:'r066'}],
      ['把碎盾换成五点炮','盘炮炮炮药/盘扣扣炮秤/盘盘·炮秤/盘盘·炮秤/·炮炮炮盐',1,4,{药:'r073',盐:'salt',扣:'r050',秤:'r111',盘:'winch',炮:'cannon'}],
      ['先处理伤口','秤囊囊囊结/秤囊秤帽帽/秤秤秤瓶瓶/链链瓶瓶瓶/链瓶瓶瓶瓶',13,5,{结:'r067',帽:'r068',链:'r117',囊:'pouch',秤:'r071',瓶:'r072'}],
      ['留到第二响','伞伞伞伞伞/伞镜镜镜伞/伞镜镜镜伞/托托片片绵/粉托托片绵',10,1,{粉:'r061',绵:'sponge',片:'r063',托:'r070',镜:'mirror',伞:'r120'}],
      ['连战送盾','泵泵泵册册/泵泵泵册册/泵泵泵架架/胶胶架架蜡/腕腕腕架架',13,5,{蜡:'wax',胶:'r110',腕:'r075',册:'r076',架:'r077',泵:'pump'}],
      ['急救分期','针漏漏带带/针针漏漏夹/罐窗窗漏罐/罐窗窗漏罐/罐罐罐罐罐',10,6,{夹:'ash',带:'r074',针:'r069',窗:'r112',漏:'r119',罐:'r078'}],
      ['拆甲后追击','叉叉芯芯芯/叉针芯钉芯/台针芯管台/台管管管台/台台台台台',10,6,{钉:'rivet',针:'r080',叉:'tuner',管:'r082',芯:'r113',台:'r084'}],
      ['拆旧盾再举新盾','箱箱箱杆棉/箱箱箱杆杆/箱箱箱杆轮/夹表表轮轮/夹夹轮轮轮',12,1,{棉:'r079',表:'timer',夹:'r081',杆:'r064',轮:'ratchet',箱:'medkit'}],
      ['回甲','线线线表表/线线线铃表/扣线线铃表/扣签线铃哨/哨哨哨哨哨',17,0,{签:'r085',扣:'relay',铃:'r087',表:'r088',哨:'whistle',线:'reel'}],
      ['追乙','锯锯锯垫尺/夹锯锯尺尺/夹夹锯尺梭/岔岔岔岔梭/岔岔岔岔岔',12,0,{垫:'washer',梭:'r086',夹:'r093',尺:'r100',锯:'r095',岔:'r090'}],
      ['精确与传递','机机机机机/机筒筒钱机/机盘筒筒机/盘盘盘筒钩/码码码筒钩',14,4,{钱:'r091',钩:'hook',码:'scale',盘:'r094',筒:'r089',机:'printer'}],
      ['故意多铆一截','旗旗铆铆尺/盒旗铆铆尺/盒旗铆铆尺/旗旗铆铆尺/纸纸纸铆片',17,4,{片:'r109',盒:'r092',纸:'r099',尺:'ruler',旗:'r107',铆:'r096'}],
      ['绕开巡逻做任务','册册册钳钳/册册册笔笔/册册册灯笔/鞋鞋灯灯灯/鞋鞋灯签灯',13,0,{签:'r103',钳:'ticket',笔:'r105',鞋:'shoes',灯:'homing',册:'r108'}],
      ['围合路线选印','床床床牌杆/床床床杆杆/床床床轴杆/鸢鸢鸢轴锤/鸢鸢鸢锤锤',12,1,{牌:'badge',轴:'r104',锤:'pendulum',杆:'r106',鸢:'kite',床:'r114'}]
    ];
    function preset(index){
      const legend={T:'tube',S:'salt',F:'fan',B:'bell',H:'timer',R:'rain',P:'pen',M:'mirror',G:'badge',C:'core',W:'bottle'};
      Object.assign(legend,{箱:'medkit',撑:'corner',蜡:'wax',绵:'sponge',囊:'pouch',盘:'winch',轮:'reel',钉:index===7?'ember':'rivet',钩:'hook',码:'scale',索:'rope',哨:'whistle',机:'printer',锤:'pendulum',钳:'ticket',夹:'ash',鞋:'shoes',鸢:'kite',泵:'pump',盐:'salt',笔:'pen',瓶:'bottle'});
      const symbols=presets[index][4]||legend;
      const map=[...presets[index][1].replaceAll('/','')].map(c=>c==='·'?null:symbols[c]);
      const items={};
      for(const k of new Set(map)){
        if(k===null)continue;
        const bits=mask(map.flatMap((v,i)=>v===k?[i]:[]));
        items[k]=pose(placements[k].find(p=>p.bits===bits));
      }
      return {version,known:keys.slice(),items,seal:{at:presets[index][2]??12,kind:presets[index][3]??1,rot:0}};
    }
    return {width, height, ensure, cells, tryMove, equip, auto, ends,parallel,preset, presets:presets.map(p=>p[0])};
  };
})(typeof window === 'undefined' ? globalThis : window);
