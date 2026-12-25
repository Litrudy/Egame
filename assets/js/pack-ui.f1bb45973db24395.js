/* 署名：Codex（OpenAI）｜2026-12-24｜可移动背包、分层印记、拖放预览、试摆与撤销。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜5×4 内衬支持五件异形遗物和实际轮廓预览。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜按遗物真实占格逐格高亮，联动列表、旋转、拖放预览及印记切换。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜五行内衬、七种方向图形、点亮效果与下战加成分开显示。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜v0.10.4 背包只显示本局已收集物，增加装入、收起和工坊四套试拼。 */
'use strict';
// 署名：Codex（OpenAI）｜2026-12-25｜工坊检索与模拟结印、空心轮廓、空间预览、互斥替换和跨区记录撤销。
window.packEditor=function({root,run,G,P,icon,sound,save,names,relicNames,fmt,refresh,lab=false}){
 const $=sel=>root.querySelector(sel), defs=window.RELICS, art=window.relicArt;
 // 署名：Codex（OpenAI）｜2026-12-25｜双语书签、护送期间的治疗限制。
 const keys=(lab?Object.keys(defs):Object.getOwnPropertyNames(defs)).filter(k=>lab||run.relics.includes(k));
 const {width,height}=P,count=width*height,focus=width+1;
 const sealOrder=[0,3,5,6,4,1,2],shortNames=['横向','右下','散印','纵向','左下','左上','右上'];
 const tags={bell:'前两盾',pen:'连对轻击',salt:'首盾回复',tube:'开局 +1',rain:'前两错',badge:'主线',timer:'首次拼对',bottle:'战后回复',ruler:'第四次答对',fan:'轻击后过载',mirror:'全挡反击',core:'耗四充能'};
 // 署名：Codex（OpenAI）｜2026-12-25｜三批实格轮廓与空间条件反馈、过载改造确认和修械工并联选择。
 const bonus=(k,lit)=>(lit?.parallel===k?'并联 · ':'')+(tags[k]||defs[k].tag)+' '+defs[k].values[lit?.item===k?(lit.strong?2:1):lit?.parallel===k?1:0];
 const clone=obj=>JSON.parse(JSON.stringify(obj)), row=i=>Math.floor(i/width), col=i=>i%width;
 const coord=i=>'ABCDE'[col(i)]+(row(i)+1);
 const extras={
   turn:'M5 8a8 8 0 1 1-1 7M5 3v6h6',
   undo:'M9 5l-6 6 6 6M4 11h10a7 7 0 0 1 7 7',
   lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
   move:'M12 2v20M2 12h20M9 5l3-3 3 3M19 9l3 3-3 3M5 9l-3 3 3 3M9 19l3 3 3-3',
   grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
   flask:'M8 2h8M10 2v6L4 18q-1 3 2 3h12q3 0 2-3L14 8V2M8 13h8'
 };
 const sym=k=>extras[k]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${extras[k]}"/></svg>`:icon(k);
 const button=(key,label,cls='',extra='')=>`<button type="button" class="${cls}" data-kit="${key}" ${extra}>${label}</button>`;
 // 从真实占格计算缩略图，中心用菱形区别于两臂。
 function rune(k){
   const foot=P.cells('seal',{kind:k,at:focus,rot:0});
   return `<svg viewBox="0 0 48 48" class="rune" aria-hidden="true">${foot.map((at,i)=>{
     const x=col(at)*16+1,y=row(at)*16+1;
     return `<rect x="${x}" y="${y}" width="14" height="14" rx="2.5" fill="currentColor" fill-opacity="${i?'.12':'.5'}" stroke="currentColor" stroke-width="1.8"/>${i?'':`<path d="M${x+7} ${y+2}l4 5-4 5-4-5Z" fill="currentColor"/>`}`
   }).join('')}</svg>`
 }
 const r=lab?{...run,stamps:sealOrder.slice(),relics:keys.slice(),lit:null,pack:P.preset(0)}:run;
 P.ensure(r);
 let reserve=false, mode='items', active=null, grab=0, drag=null, undo=[], notice='', timer, skipClick=false;
 const pose=key=>key==='seal'?r.pack.seal:r.pack.items[key];
 const slots=()=>{const out=Array(count).fill(null);for(const [k,p] of Object.entries(r.pack.items))for(const i of P.cells(k,p))out[i]=k;return out};
 const used=()=>Object.keys(r.pack.items).reduce((sum,k)=>sum+defs[k].size,0);
 const equipped=()=>Object.keys(r.pack.items).length;
 const lock=(el,val)=>{el.disabled=!!val};
 const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
 const grid=Array.from({length:count},(_,i)=>`<button class="pCell" type="button" data-cell="${i}"><span></span></button>`).join('');
 root.innerHTML=`<div class="pHead"><h2>${icon('bag')}<span id="pTitle">冒险背包</span></h2>
 <div id="pVitals"></div><button data-act="close" aria-label="关闭背包" class="mBtn">${icon('close')}</button></div>
 <div class="pMain">
 <div class="pLeft"><div class="pTools">
 <div class="pTabs">${button('items',sym('grid')+'遗物')+button('seals',icon('star')+'印记')}</div>
 ${button('turn',sym('turn')+'旋转<kbd>R</kbd>','pTool','title="遗物顺时针旋转 90°"')}<span id="pFixed" hidden>${sym('lock')}固定方向</span>${button('undo',sym('undo'),'pTool','title="撤销上一步" aria-label="撤销上一步"')}</div>
 <div class="pFrame"><div id="packGrid" aria-label="背包内衬，五列五行">
 ${grid}<div id="pPieces"></div><div id="pFocus" aria-hidden="true"></div><div id="pInk"></div><button aria-label="拖动印记" title="拖动印记" id="pGrip" hidden>${sym('move')}</button></div></div>
 <div class="pGuide" id="pHint" aria-live="polite"></div></div>
 <div class="pAside">
 <div class="pCaption"><b>路线印</b><div></div>
 ${lab?'<select id="pMap" aria-label="模拟最近一次地图结印"><option value="">模拟地图 · 未结印</option>'+sealOrder.map(k=>'<option value="'+k+'">模拟地图 · '+names[k]+'</option>').join('')+'</select>':''}
 ${button('remove','取下印记','pLink')}</div>
 <div class="pSeals">${sealOrder.map(i=>button('seal:'+i,rune(i)+'<span>'+shortNames[i]+'</span>'+sym('lock'),'pRune','data-kind="'+i+'" aria-label="'+names[i]+'"')).join('')}</div>
 <div class="pState" id="pState" aria-live="polite"></div>
 <div id="pWire" hidden></div>
 <div id="pSwap" hidden role="alert"></div>
 <div id="pPending" hidden></div>
 <div class="pCaption pStock">${button('worn','已装入')}${button('reserve','备用')}
 ${lab?'<input id="pFind" type="search" maxlength="48" aria-label="按名称、编号、格数或效果搜索备用遗物" placeholder="名称 / 编号" hidden>':''}
 <div></div><span id="pCount"></span></div>
 <div id="pRelics">${keys.map(k=>`<div data-row="${k}" class="pRelic">
 ${button('item:'+k,art(k)+'<span><b>'+relicNames[k]+' <em>'+defs[k].size+' 格</em></b><small></small></span>','pSelect','title="'+defs[k].desc+'"')}
 ${button('auto:'+k,icon('star')+'点亮','pAuto','title="自动整理并点亮，可撤销"')}${button('store:'+k,'收起','pStore','title="移入备用栏，效果暂停"')}${button('equip:'+k,'装入','pAuto pEquip','title="尝试整理并装入，不会移除其他遗物"')}</div>`).join('')}
 <div id="pEmpty"></div></div>
 </div></div>
 <div class="pFoot">${lab?'<select id="pExample" aria-label="切换试拼方案">'+P.presets.map((name,i)=>'<option value="'+i+'">'+(i<8?'':(Math.floor((i-8)/2)+1)+(i%2?'乙':'甲')+' · ')+name+'</option>').join('')+'<option disabled value="">自由试摆</option></select>':''}
 ${lab?button('clear','清空','action'):button('heal',run.station?.patient==='active'?'护送中 · 暂停治疗':icon('heart')+'治疗 20　'+icon('coin')+'14','action')}
 <button class="action primary" data-act="close">${icon('check')}完成</button></div>`;
 const board=$('#packGrid'), cells=[...board.querySelectorAll('.pCell')];
 const buttons=new Map([...root.querySelectorAll('[data-kit]')].map(el=>[el.dataset.kit,el])),ctrl=k=>buttons.get(k);
 const rows=new Map([...root.querySelectorAll('[data-row]')].map(el=>[el.dataset.row,el]));
 const find=$('#pFind');
 if(lab){
   find.oninput=()=>{active=null;notice='';render();$('#pRelics').scrollTop=0};
   find.onkeydown=e=>{if(e.code!=='Escape'||find.value)e.stopPropagation()};
   $('#pMap').onchange=e=>{
     if(e.currentTarget.value==='')delete r.latestStamp;
     else r.latestStamp=+e.currentTarget.value;
     render()
   }
 }
 // 拼接共边外轮廓，弯印内角保留，中心单独镶边。
 function outline(foot){
   const parts=new Map();
   for(const at of foot){
     const x=col(at)*100,y=row(at)*100;
     const c=[[x,y],[x+100,y],[x+100,y+100],[x,y+100]];
     for(let i=0;i<4;i++){
       const a=c[i].join(','),b=c[(i+1)%4].join(',');
       if(!parts.delete(b+' '+a))parts.set(a+' '+b,[a,b]);
     }
   }
   // 三色排字架的中心孔是第二条封闭路径，嵌入其中的小件始终可见。
   const edges=new Map();
   for(const [a,b] of parts.values()){
     if(!edges.has(a))edges.set(a,[]);
     edges.get(a).push(b)
   }
   let d='';
   while(edges.size){
     const start=edges.keys().next().value;
     let at=start;d+='M'+at;
     do{
       const paths=edges.get(at),next=paths.pop();
       if(!paths.length)edges.delete(at);
       at=next;
       if(at!==start)d+=' L'+at
     }while(at!==start);
     d+='Z'
   }
   return d
 }
 function ink(seal,lit,preview,invalid){
   if(!seal)return '';
   const foot=P.cells('seal',seal);if(!foot)return '';
   const d=outline(foot),cx=col(seal.at)*100+50,cy=row(seal.at)*100+50;
   const status=invalid?'bad':lit?'lit':preview?'aim':'dim';
   return `<svg data-mark="${status}" viewBox="0 0 ${width*100} ${height*100}" aria-hidden="true">
    <path d="${d}" class="pOuter"/><path d="${d}" class="pGold"/>
    <rect x="${cx-45}" y="${cy-45}" width="90" height="90" rx="9" class="pCenter"/>
    ${foot.map(i=>`<path transform="translate(${col(i)*100+50} ${row(i)*100+4})" d="M0 -5L5 0 0 5 -5 0Z" class="pStud"/>`).join('')}
    <g transform="translate(${cx} ${cy})"><path d="M-41 -26V-41H-26 M26 -41H41V-26 M41 26V41H26 M-26 41H-41V26" class="pCorners"/></g>
   </svg>`
 }
 function piece(k,p,lit,preview=false,bad=false){
   const footprint=P.cells(k,p);if(!footprint)return '';
   const x=footprint.map(col), y=footprint.map(row),left=Math.min(...x),top=Math.min(...y);
   const wide=Math.max(...x)-left+1,tall=Math.max(...y)-top+1;
   // 铃身与绳结都画在真实占格里。整体旋转的 2×2 外框保留第四格给其他遗物。
   // 不规则遗物的底板沿着真实外沿绘制，缺口不会盖住其他遗物。
   function odd(){
     const d=outline(footprint),pt=i=>[col(footprint[i])-left+.5,row(footprint[i])-top+.5];
     const middle=footprint.map((at,i)=>{
       const [x,y]=pt(i);
       const adjacent=footprint.filter(other=>Math.abs(col(at)-col(other))+Math.abs(row(at)-row(other))===1).length;
       return {i,score:adjacent*5-Math.hypot(x-wide/2,y-tall/2)}
     }).sort((a,b)=>b.score-a.score)[0].i;
     const [cx,cy]=pt(k==='fan'?0:k==='core'?3:middle),[x2,y2]=pt(k==='fan'?0:k==='core'?4:middle);
     const trim=k==='fan'?footprint.slice(1).map((_,i)=>{
       const [x,y]=pt(i+1);
       return `<path d="M${x*100} ${y*100-14}l14 14-14 14-14-14Z" stroke="var(--edge)" stroke-width="3" fill="#fff7c31e"/>`
     }).join(''):'';
     return `<svg class="pOdd" viewBox="${left*100} ${top*100} ${wide*100} ${tall*100}" aria-hidden="true">
       <path d="${d}" fill="var(--fill)" fill-rule="evenodd" stroke="var(--edge)" stroke-width="9" stroke-linejoin="round"/>
       <path d="${d}" fill="none" stroke="#1b1829" stroke-width="5" stroke-linejoin="round"/>
       <g transform="translate(${left*100} ${top*100})">${trim}</g></svg>
       <div class="pArt" style="left:${(cx+x2)/2/wide*100}%;top:${(cy+y2)/2/tall*100}%;translate:-50% -50%">${art(k)}</div>`
   }
   const body=footprint.length!==wide*tall&&k!=='bell'?odd():k==='bell'?`<div class="pBellShape">
      <svg viewBox="0 0 200 200" aria-hidden="true">
       <path class="pBellEdge" d="M13 4H87Q96 4 96 13V94Q96 104 106 104H187Q196 104 196 113V187Q196 196 187 196H13Q4 196 4 187V13Q4 4 13 4Z"/>
       <path d="M20 10H80Q90 10 90 20V96Q90 110 104 110H180Q190 110 190 120V180Q190 190 180 190H20Q10 190 10 180V20Q10 10 20 10Z" fill="none" stroke="#fff8ce" stroke-opacity=".22" stroke-width="2"/>
       <path d="M67 145C100 148 108 127 131 142S167 164 177 146" stroke="#291932" stroke-width="14" fill="none" stroke-linecap="round" />
       <path d="M67 145C100 148 108 127 131 142S167 164 177 146" stroke="#e76847" stroke-width="7" fill="none" stroke-linecap="round" />
       <path d="M121 146l17-21 17 21-17 21Z" fill="#eda553" stroke="#281b33" stroke-width="4"/>
       <path d="M131 146l7-10 7 10-7 10Z" fill="#b42a3c"/>
       <path d="M175 142l-9-14 15-8 4 16Z" fill="#ffd869" stroke="#281b33" stroke-width="3"/>
      </svg>
      <div class="pArt">${art(k)}</div></div>`:
     `<div class="pBody"></div><div class="pArt">${art(k)}</div>`;
   const badge=footprint.slice().sort((a,b)=>row(a)-row(b)||col(b)-col(a))[0];
   const star=lit?.item===k?`<div class="pShine" style="right:calc(${wide-1-col(badge)+left} * var(--cell) + .45em);top:calc(${row(badge)-top} * var(--cell) + .45em)">${icon('star')}</div>`:'';
   const color=defs[k].power?';--edge:'+defs[k].color+';--fill:color-mix(in srgb, '+defs[k].color+' 34%, #211c36)':'';
   return `<div data-piece="${k}" class="pPiece ${k} ${defs[k].power?'pNew':''} ${lit?.item===k?'lit':lit?.parallel===k?'parallel':''} ${preview?'preview':''} ${bad?'bad':''}" style="left:${left*100/width}%;top:${top*100/height}%;width:${wide*100/width}%;height:${tall*100/height}%;--rot:${p.rot*90}deg${color}">
    ${body}${star}
   </div>`
 }
 function condition(k,space,lit){
   const latest=r.latestStamp??r.tiles?.findLast(t=>t.kind!=null)?.kind;
   if((k==='printer'||k==='r114')&&latest==null)return '等待地图结印';
   if(k==='r114'&&!lit)return '需先点亮背包印';
   if(space[k]===false)return ({
     corner:'在缺角放入单格',spring:'中格侧面须留空',bridge:'贴住单格与至少六格的两件遗物',
     r109:'移到背包四角之一',r110:'两格都要贴同一件四格或更大的遗物',
     r111:'两端接不同且同面积的遗物',r112:'覆盖正中 C3',r113:'凹口中放入单格'
   })[k]||'摆放条件未满足';
   if(r.gear?.slots?.armor==='DX10'&&['pouch','medkit','r067','r069','r070','r071','r072','r074','r078','r117'].includes(k))
     return '熄灯油衣禁用急救';
   return ''
 }
 function renderBoard(test=null){
   const {key,p,res}=test||{}, invalid=res&&!res.ok;
   const lit=res?.ok?res.lit:r.lit;
   const seal=key==='seal'&&P.cells('seal',p)?p:r.pack.seal;
   const full=slots();
   // 预览和实体共用同一组占格。越界时实体留在原位，碰撞时整组预览标红。
   const selected=test?(key==='seal'?null:key):(mode==='items'?active:null);
   const projected=test&&selected?P.cells(selected,p):null;
   const footprint=selected?(projected||P.cells(selected,pose(selected))||[]):[];
   const highlight=$('#pFocus');
   highlight.classList.toggle('bad',!!projected&&!!invalid);
   highlight.innerHTML=footprint.map(i=>`<span data-glow="${i}" style="grid-area:${row(i)+1}/${col(i)+1}"></span>`).join('');
   for(let i=0;i<count;i++){
     const el=cells[i],k=full[i];
     el.dataset.owner=k||'';el.setAttribute('aria-label',coord(i)+' '+(relicNames[k]||'空格'));
     pressed(el,footprint.includes(i));
     el.classList.toggle('pInvalid',!!invalid&&i===test?.at);
   }
   board.dataset.mode=mode;board.classList.toggle('dragging',!!drag?.moving);
   $('#pPieces').innerHTML=Object.entries(r.pack.items).map(([k,pos])=>
     k===key&&projected?'':piece(k,pos,lit)).join('')+
     (projected?piece(key,p,lit,true,invalid):'');
   $('#pInk').innerHTML=ink(seal,lit,!!test,invalid&&key==='seal');
   const grip=$('#pGrip');
   grip.hidden=!seal||!!test;
   if(seal){grip.style.left=(col(seal.at)+.5)*100/width+'%';grip.style.top=(row(seal.at)+.94)*100/height+'%'}
   const state=$('#pState');
   const shown=test&&res.ok?{...r,lit,pack:{...r.pack,seal,items:projected?{...r.pack.items,[key]:p}:r.pack.items}}:r;
   const space=window.FogRelics?.spatial(shown)||{};
   state.dataset.lit=lit?'yes':'no';
   const sealText=seal?G.sealDesc[seal.kind]:'';
   state.innerHTML=lit?icon('star')+'<span><b>'+names[lit.kind]+' · '+relicNames[lit.item]+(lit.strong?'（强效）':'（弱效）')+'</b><br>'+sealText+'</span>':
     !r.stamps.length?'每驱雾三次获得一枚印记，方向由路线决定。':
     !seal?'选择路线印，拖到内衬上。方向固定，可以移动。':
     '<span>'+(seal.kind===2?'将散印放到一件遗物上。':'覆盖三件不同遗物，点亮中心那件。')+'<br><b>点亮后 · '+sealText+'</b></span>';
   if(selected&&(!test||res.ok)){
     const item=defs[selected];
     const inactive=pose(selected)&&condition(selected,space,lit);
     state.dataset.lit=!inactive&&(lit?.item===selected||lit?.parallel===selected)?'yes':'no';
     const prefix=inactive?'暂停 · '+inactive:pose(selected)?bonus(selected,lit):'备用 · '+bonus(selected,lit);
     const tree=r.gear?.slots?.armor==='YS10'&&['medkit','r072','r078'].includes(selected);
     state.innerHTML='<span><b>'+item.name+' · '+prefix+'</b>　'+item.desc.replace('下列为保留上限。','')+
       (tree?'装入时空心树甲不改急救。':item.conflict||'')+'</span>';
   }
   for(const k of keys){
     const el=rows.get(k),isWorn=!!pose(k);
     if(el.hidden)continue;
     pressed(ctrl('item:'+k),selected===k);
     el.classList.toggle('lit',lit?.item===k||lit?.parallel===k);
     const inactive=isWorn&&condition(k,space,lit);
     const map=k==='r114'&&isWorn&&!inactive?((r.latestStamp??r.tiles?.findLast(t=>t.kind!=null)?.kind)===lit.kind?'各一次 · ':'同种两次 · '):'';
     const other=!isWorn&&defs[k].excludes.find(id=>pose(id));
     el.classList.toggle('inactive',!!inactive);
     el.querySelector('small').textContent=inactive?'暂停 · '+inactive:other?'互斥 · 将换下'+relicNames[other]:
       (isWorn?map:lab?defs[k].number+' · ':'装入后 · ')+bonus(k,lit);
   }
   const hint=$('#pHint');
   hint.classList.toggle('bad',!!invalid||!!notice);
   hint.textContent=invalid?res.reason+'，松开将回到原位':test?(lit?'松开点亮'+relicNames[lit.item]:'松开确认位置'):notice||
     (mode==='seal'?(r.pack.seal?'拖动金框，或点击格子移动中心':'选择一枚路线印'):active&&pose(active)?
      '已选'+relicNames[active]+'，点空格移动或直接拖动':
      reserve?'装入后才生效，原有遗物不会被挤出':keys.length?'拖动遗物，或先点选再点空格':'开启宝箱可以获得遗物');
 }
 function render(){
   const wire=$('#pWire');
   wire.hidden=lab||r.job!=='mechanic'||!r.lit?.strong;
   wire.innerHTML=wire.hidden?'':'并联 · '+P.ends(r.pack).map(k=>button('parallel:'+k,relicNames[k],'','aria-pressed="'+(r.lit.parallel===k)+'"')).join('');
   $('#pSwap').hidden=true;
   $('#pTitle').textContent=lab?'工坊试摆':'冒险背包';
   $('#pVitals').innerHTML=lab?'<b>不影响冒险存档</b>':
     `<span>${icon('heart')}${fmt(r.hp)}/${r.maxHp}</span><span>${icon('sword')}${r.atk}</span><span>${icon('coin')}${r.gold}</span>`;
   pressed(ctrl('items'),mode==='items');pressed(ctrl('seals'),mode==='seal');
   if(!lab)lock(ctrl('heal'),run.station?.patient==='active'||r.gold<14||r.hp>=r.maxHp);
   lock(ctrl('undo'),!undo.length);
   ctrl('turn').hidden=mode==='seal';
   $('#pFixed').hidden=mode!=='seal';
   lock(ctrl('turn'),mode==='seal'||!active||!pose(active)||defs[active].size===1);
   const pending=$('#pPending');
   const next=Object.keys(r.journeyNext||{}).filter(id=>defs[id]);
   const claims=next.map(id=>relicNames[id]+(pose(id)?'':'（未装入）'));
   if(r.pending!=null)claims.unshift(names[r.pending]+' · '+G.giftDesc[r.pending]);
   pending.hidden=lab||!claims.length;
   pending.textContent=pending.hidden?'':'下战一次 · '+claims.join('、');
   const s=r.pack.seal;
   ctrl('remove').hidden=!s;
   names.forEach((name,i)=>{
     const el=ctrl('seal:'+i);lock(el,!r.stamps.includes(i));pressed(el,s?.kind===i);
     el.title=name+' · 点亮后'+G.sealDesc[i]+'\n'+(el.disabled?'按驱雾路线解锁':'点击放置或拖到格子上');
   });
   const n=equipped();
   ctrl('worn').textContent='已装入 '+n;ctrl('reserve').textContent='备用 '+(keys.length-n);
   pressed(ctrl('worn'),!reserve);pressed(ctrl('reserve'),reserve);
   $('#pCount').textContent=used()+' / 25 格';
   if(find)find.hidden=!reserve;
   const term=reserve&&find?find.value.trim().toLowerCase():'';
   let visible=0;
   for(const k of keys){
     const el=ctrl('item:'+k),a=ctrl('auto:'+k),row=rows.get(k),inBag=!!pose(k),o=defs[k];
     row.hidden=reserve===inBag||!!term&&![o.name,o.desc,o.family,o.number,k,o.size+'格'].some(s=>s.includes(term));
     if(row.hidden)continue;
     visible++;
     ctrl('store:'+k).hidden=!inBag;ctrl('equip:'+k).hidden=inBag;
     a.hidden=!inBag||!r.stamps.length||(!r.stamps.includes(2)&&n<3);
     const enabled=s?.kind===2||n>=3||!s;
     lock(a,!enabled||r.lit?.item===k);
     a.innerHTML=icon('star')+(r.lit?.item===k?'已亮':'点亮');
     el.title=o.desc+' '+bonus(k,r.lit)+' '+(o.conflict||'');
     ctrl('equip:'+k).textContent=o.excludes.some(id=>pose(id))?'替换':'装入';
   }
   const empty=$('#pEmpty');
   empty.hidden=visible>0;
   empty.textContent=term?'备用栏没有匹配的遗物，试试名称、编号或格数。':reserve?'备用栏为空。收起的遗物会保留到本局结束。':
     keys.length?'背包是空的，前往备用栏装入遗物。':'还没有遗物。打开宝箱，选择一件带上吧。';
   renderBoard();
 }
 function fail(reason){
   notice=reason;clearTimeout(timer);sound('bad');render();
   timer=setTimeout(()=>{notice='';if(root.isConnected&&!drag)renderBoard()},1750);
 }
 function complete(before,res){
   if(!res.ok){fail(res.reason);return false}
   notice='';
   if(JSON.stringify(before)!==JSON.stringify(r.pack)){
     // 同一次撤销还原工牌记录，拖动预览和撤销试摆不留卸装痕迹。
     const tile=r.tiles?.at(-1);
     undo.push({pack:before,badgeFloor:tile?.badgeFloor,chalkFloor:tile?.chalkFloor});if(undo.length>30)undo.shift();
     if(!lab)save();else $('#pExample').value='';sound(r.lit?'good':'tap');
   }
   render();return true
 }
 function change(key,p){
   const before=clone(r.pack),res=P.tryMove(r,key,p,true);
   if(res.ok){mode=key==='seal'?'seal':'items';active=key==='seal'||!p?null:key;grab=0;if(active)reserve=false}
   return complete(before,res)
 }
 function equip(kind){
   mode='seal';active=null;grab=0;
   if(kind===undefined){render();return}
   if(r.pack.seal?.kind===kind){render();return}
   const start=r.pack.seal?.at??focus;
   let best=null;
   const places=Array.from({length:count},(_,i)=>i).sort((a,b)=>dist(a,start)-dist(b,start));
   for(const at of places){
     const p={kind,at,rot:0},res=P.tryMove(r,'seal',p);
     if(!res.ok)continue;
     if(res.lit){change('seal',p);return}
     best??=p
   }
   if(best)change('seal',best)
 }
 function dist(a,b){return Math.abs(col(a)-col(b))+Math.abs(row(a)-row(b))}
 function rotate(){
   const key=mode==='items'?active:null;
   if(!key||ctrl('turn').disabled)return;
   const old=pose(key),p={...old,rot:(old.rot+1)%4};
   // 长条与凸起部件沿边旋转可移动锚点，但必须覆盖至少一格旧位置。
   const before=P.cells(key,old);
   const anchors=Array.from({length:count},(_,i)=>i)
     .sort((a,b)=>dist(a,old.at)-dist(b,old.at));
   for(const at of anchors){
     p.at=at;
     if(P.cells(key,p)?.some(i=>before.includes(i))&&P.tryMove(r,key,p).ok){change(key,p);return}
   }
   fail('没有旋转空间，先挪开相邻遗物')
 }
 function select(k,i=0){mode='items';active=k;if(k)reserve=!pose(k);grab=i;notice='';render()}
 function dropPose(key,p,idx,to){
   if(!Number.isInteger(to)||to<0||to>=count)return null;
   const src=P.cells(key,p)?.[idx];if(src===undefined)return null;
   const x=col(to)+col(p.at)-col(src),y=row(to)+row(p.at)-row(src);
   if(x<0||x>=width||y<0||y>=height)return null;
   return {...p,at:y*width+x}
 }
 function tapCell(i){
   if(mode==='seal'){
     if(!r.pack.seal){fail('先选取一枚路线印');return}
     change('seal',{...r.pack.seal,at:i});return
   }
   const k=slots()[i];
   if(k){select(k,P.cells(k,pose(k)).indexOf(i));return}
   if(active&&pose(active)){
     const p=dropPose(active,pose(active),grab,i);
     if(!p){fail('遗物超出背包边界');return}
     const idx=grab;if(change(active,p))grab=idx;
   }
 }
 function action(a,v){
   notice='';
   if(a==='items'||a==='worn'){reserve=false;select(null)}
   else if(a==='reserve'){reserve=true;select(null)}
   else if(a==='seals'){
     if(!r.stamps.length){fail('每驱雾三次可获得一枚印记');return}
     equip(r.pack.seal?.kind??r.stamps[0]);
   }else if(a==='turn')rotate();
   else if(a==='remove'){change('seal',null);select(null)}
   else if(a==='seal')equip(+v);
   else if(a==='item')select(v===active?null:v);
   else if(a==='store'){change(v,null);if(!equipped()){reserve=true;select(null)}}
   else if(a==='parallel'){
     const before=clone(r.pack);
     complete(before,P.parallel(r,v))
   }else if(a==='keep'){
     $('#pSwap').hidden=true
   }else if(a==='equip'||a==='swap'){
     const before=clone(r.pack),res=P.equip(r,v,true,a==='swap'?$('#pSwap').dataset.replaced:null);
     if(res.conflict){
       const preview=P.equip(r,v,false,res.conflict);
       if(!preview.ok){fail(preview.reason);return}
       const swap=$('#pSwap');swap.hidden=false;swap.dataset.replaced=res.conflict;
       const lost=r.lit&&r.lit.item!==preview.lit?.item?names[r.lit.kind]+'将不再点亮'+relicNames[r.lit.item]+'。':'';
       const gained=preview.lit&&preview.lit.item!==r.lit?.item?'将点亮'+relicNames[preview.lit.item]+'。':'';
       const wire=r.lit?.parallel&&r.lit.parallel!==preview.lit?.parallel?'并联将断开。':'';
       swap.innerHTML='<span>装入'+relicNames[v]+'，'+relicNames[res.conflict]+'移到备用。'+lost+gained+wire+'</span>'+button('keep','取消')+button('swap:'+v,'替换');
       return
     }
     if(res.ok){reserve=false;mode='items';active=v;grab=0}
     complete(before,res)
   }else if(a==='auto'){
     const chosen=defs[v].noLine?r.stamps.find(k=>k!==0&&k!==3):r.stamps[0];
     const kind=r.pack.seal?.kind??(equipped()<3?2:chosen??r.stamps[0]);
     const before=clone(r.pack),res=P.auto(r,kind,v);
     if(res.ok){mode='seal';active=null}
     complete(before,res)
   }else if(a==='undo'&&undo.length){
     const previous=undo.pop();
     r.pack=previous.pack;
     if(!lab && previous.badgeFloor!=null)r.tiles.at(-1).badgeFloor=previous.badgeFloor;
     if(!lab && previous.chalkFloor!=null)r.tiles.at(-1).chalkFloor=previous.chalkFloor;
     P.ensure(r);reserve=!equipped();if(!lab)save();else $('#pExample').value='';
     if(mode==='seal'&&!r.pack.seal)mode='items';
     active=null;grab=0;sound('tap');render();
   }else if(a==='clear'&&lab){
     const before=clone(r.pack);
     r.pack.items={};r.pack.seal=null;P.ensure(r);reserve=true;mode='items';active=null;
     complete(before,{ok:true})
   }else if(a==='heal'&&!lab&&run.station?.patient!=='active'&&r.hp<r.maxHp&&r.gold>=14){
     r.gold-=14;r.hp=Math.min(r.maxHp,r.hp+20);save();refresh();sound('good');render()
   }
 }
 if(lab)$('#pExample').addEventListener('change',e=>{
   const i=+e.currentTarget.value;
   const before=clone(r.pack);
   r.pack=P.preset(i);P.ensure(r);reserve=false;mode='items';active=null;grab=0;
   complete(before,{ok:true});$('#pExample').value=String(i);
 });
 function indexAt(e){
   const b=board.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*width/b.width),y=Math.floor((e.clientY-b.top)*height/b.height);
   return x<0||x>=width||y<0||y>=height?-1:y*width+x
 }
 root.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary||drag)return;
   skipClick=false;
   const src=e.target.closest('button');if(!src||src.disabled)return;
   let key,p,idx=0;
   if(src.dataset.kind!==undefined){
     key='seal';const kind=+src.dataset.kind;
     p=pose(key)?.kind===kind?pose(key):{kind,at:focus,rot:0}
   }else if(src.id==='pGrip'){key='seal';p=pose(key)}
   else if(src.dataset.cell!==undefined){
     const i=+src.dataset.cell;
     key=mode==='seal'?'seal':slots()[i];if(!key)return;
     p=pose(key);if(!p)return;
     idx=Math.max(0,P.cells(key,p).indexOf(i));
   }else if(e.pointerType!=='touch'&&src.dataset.kit?.startsWith('item:')){
     key=src.dataset.kit.split(':')[1];p=pose(key)
   }
   if(!key||!p)return;
   drag={key,p:{...p},idx,x:e.clientX,y:e.clientY,id:e.pointerId,at:null,moving:false};
   src.setPointerCapture(e.pointerId);
 });
 function plan(e){
   const at=indexAt(e),{key,p,idx}=drag,place=dropPose(key,p,idx,at);
   const res=place?P.tryMove(r,key,place):{ok:false,reason:at===-1?'拖到背包格内':'超出背包边界'};
   return {key,at,p:place,res}
 }
 root.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   if(!drag.moving&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
   drag.moving=true;
   const test=plan(e);if(drag.at===test.at)return;
   drag.at=test.at;renderBoard(test);
 });
 root.addEventListener('pointerup',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   if(!drag.moving){drag=null;return}
   const {key,p,res}=plan(e);drag=null;skipClick=true;
   if(res.ok)change(key,p);else fail(res.reason+'，已保留原位')
 });
 function cancel(){
   if(!drag)return false;
   drag=null;skipClick=true;render();return true
 }
 root.addEventListener('pointercancel',cancel);
 root.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancel()});
 root.addEventListener('click',e=>{
   if(skipClick&&e.detail){skipClick=false;e.preventDefault();e.stopPropagation();return}
   const el=e.target.closest('button');if(!el||el.disabled||el.dataset.act)return;
   notice='';
   if(el.dataset.cell!==undefined)tapCell(+el.dataset.cell);
   else if(el.id==='pGrip')equip(r.pack.seal?.kind);
   else if(el.dataset.kit)action(...el.dataset.kit.split(':'));
 });
 render();
 return {cancel,key(e){
   if(e.code==='Escape'&&drag)return cancel();
   if(e.code==='KeyR'){if(!e.repeat&&!drag)rotate();return true}
   return false
 }};
};
