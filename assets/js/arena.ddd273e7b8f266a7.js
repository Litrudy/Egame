// 署名：Antigravity（Google DeepMind）｜2026-12-27｜三方合并 v0.16.0 新版战斗舞台与技能分支法术受击/灼烧召唤反馈。
// 署名：Codex（OpenAI）｜2026-12-26｜灼烧与召唤命中只播放敌方受击和色环，避免重复播放施法。
// 署名：Codex（OpenAI）｜2026-12-26｜施法沿用动作与受击，独立绘制法术弹道。
/* 署名：Codex（OpenAI）｜2026-12-24｜绘制独立战斗舞台、勘探员、五类敌人及战斗动作。 */
/* 署名：Codex（OpenAI）｜2026-12-24｜为两到三个混合敌人安排独立站位、锁定标记与命中特效。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜八地战场、按实际技能和命中结果分层绘制特效、领主登场与战斗收尾。 */
/* 署名：Codex（OpenAI）｜2026-12-26｜战斗复用椭圆路径与限量光晕贴图，牵丝改用双层描边。 */
(() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, {sin, cos, abs} = Math;
  const ink = '#281e35', line = '#413553';
  const smooth = p => p * p * (3 - 2 * p);
  const clamp = v => Math.max(0, Math.min(1, v));
  const pathCache = new Map();
  // 署名：Codex（OpenAI）｜2026-12-26｜战斗模型层失活时改画肖像，离场后缩小可复用的离屏缓冲。
  // 该层是 FogActors 私有的单例。只在首次同步创建期间监听 Three r180 的 observe 通知，
  // 不替换 DOM / WebGL 原型，也不依赖异步计时；没有通知接口时沿用 Three 的内置恢复。
  let layer;
  function prepareLayer(t,state){
    if(layer===undefined){
      layer=null;
      const bus=window.__THREE_DEVTOOLS__;
      if(typeof EventTarget!=='function'||(bus&&!bus.addEventListener))return FogActors.prepare(t,state);
      const observer=bus||new EventTarget();
      const capture=e=>{
        const gl=e.detail;
        if(!gl?.isWebGLRenderer||!gl.domElement||!window.FogClimate?.watchGL)return;
        layer={gl,watch:FogClimate.watchGL(gl),parked:false}
      };
      const temporary=!('__THREE_DEVTOOLS__' in window)&&Object.isExtensible(window);
      if(temporary)window.__THREE_DEVTOOLS__=observer;
      observer.addEventListener('observe',capture);
      try{FogActors.prepare(t,state)}
      finally{
        observer.removeEventListener('observe',capture);
        if(temporary&&window.__THREE_DEVTOOLS__===observer)delete window.__THREE_DEVTOOLS__
      }
      return
    }
    if(layer?.watch.lost)return;
    if(layer?.parked){
      layer.gl.setSize(layer.w,layer.h,false);layer.parked=false
    }
    FogActors.prepare(t,state)
  }
  function paintLayer(c,id,i){
    if(!layer?.watch.lost)return FogActors.paint(c,id,i);
    const w=i?178:206;
    return !!FogActors.portrait?.(c,id,0,-w*.55,w)
  }
  function park(){
    if(!layer||layer.parked||layer.watch.lost)return;
    const {gl}=layer;
    layer.w=gl.domElement.width;layer.h=gl.domElement.height;layer.parked=true;
    gl.renderLists.dispose();gl.setSize(1,1,false)
  }

  window.createArena = function createArena(canvas) {
    const output = canvas.getContext('2d', {alpha: false});
    const plate = document.createElement('canvas');
    const halos = new Map();
    let disc;
    let c = output, W = 1200, s = 1, lastBiome = -1, building = false;
    const events = [];
    const withPose = (x, y, a, sx, sy, paint) => {
      c.save();
      c.translate(x,y);
      if (a) c.rotate(a);
      if (sx!==1 || sy!==1) c.scale(sx,sy);
      paint();
      c.restore();
    };
    function drawShape(p, fill, width=0, stroke=ink) {
      if (fill) { c.fillStyle = fill; c.fill(p); }
      if (width) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
    }
    function path(d, fill, width=0, stroke=ink) {
      let p = building ? null : pathCache.get(d);
      if (!p) {
        p = new Path2D(d);
        if (!building && pathCache.size<380) pathCache.set(d,p);
      }
      drawShape(p,fill,width,stroke);
    }
    function oval(x,y,rx,ry,fill,width=0,stroke=ink,angle=0) {
      if(!(rx>0&&ry>0))return;
      // 非等比缩放会把描边也压扁。仅此类轮廓直接用当前路径，保持线宽不变。
      if(width&&rx!==ry){
        c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);
        if(fill){c.fillStyle=fill;c.fill()}
        c.strokeStyle=stroke;c.lineWidth=width;c.stroke();
        return
      }
      // 粒子与投影共用单位圆，坐标、旋转及动画中的连续半径都不进入缓存。
      if(!disc){disc=new Path2D();disc.ellipse(0,0,1,1,0,0,TAU)}
      c.save();c.translate(x,y);
      if(angle)c.rotate(angle);
      c.scale(rx,ry);drawShape(disc,fill,width/rx,stroke);c.restore();
    }
    function rect(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(x,y,w,h);
    }
    function grad(a,b,y1,y2) {
      const g=c.createLinearGradient(0,y1,0,y2);
      g.addColorStop(0,a);g.addColorStop(1,b);
      return g;
    }
    function glow(x,y,r,from,to='rgba(255,158,55,0)') {
      if(!(r>0))return;
      // 仅按色对烘焙。最多保留 24 张 128² 贴图，满额后复用最早的画布。
      const key=from+'|'+to;
      let tile=halos.get(key);
      if(!tile){
        if(halos.size>=24){
          const first=halos.keys().next().value;
          tile=halos.get(first);halos.delete(first);
        }else{
          tile=document.createElement('canvas');tile.width=tile.height=128;
        }
        const brush=tile.getContext('2d');
        const g=brush.createRadialGradient(64,64,0,64,64,64);
        g.addColorStop(0,from);g.addColorStop(1,to);
        brush.clearRect(0,0,128,128);brush.fillStyle=g;brush.fillRect(0,0,128,128);
        halos.set(key,tile);
      }
      c.drawImage(tile,x-r,y-r,2*r,2*r);
    }
    const tones=['#c9ef96','#a3f9ff','#ffd38a','#ffda87','#ffeb98','#96e3ef','#a4fcff','#ffb15c'];
    // 远景一次烘焙。立面符号沿用听雨钟楼、晒盐双闸、龙窑、灯廊、风站、吊装场、采光井和泵房。
    function backdrop(biome,colors,rnd) {
      const [sky,haze,deep,wood,leaf,tip,earth,soil]=colors,mid=W/2,light=tones[biome];
      const water=biome===1||biome===3||biome===5;
      const hot=biome===2||biome===7;
      const glass=biome===6;
      function shard(x,y,k,rot){
        withPose(x,y,rot,k,k,()=>{
          path('M-28 0 L-32 -103 L-9 -155 L24 -119 L31 0Z',leaf,4,deep);
          path('M-9 -154 L-9 -93 L-32 -103Z',light);
          path('M-9 -154 L24 -119 L-9 -93Z',tip);
          path('M-9 -93 L24 -119 L31 0 H-1Z',wood);
          path('M-9 -93 L-2 -8 M-23 -85 L-20 -49',null,3,light+'aa')
        })
      }
      function flue(x,y,k){
        withPose(x,y,0,k,k,()=>{
          path('M-38 0 L-24 -169 L-30 -175 L-30 -193 L30 -193 L30 -175 L24 -169 L41 0Z',wood,4,deep);
          path('M-23 -165 L-13 -165 L-21 -22 L-35 -18Z',leaf);
          path('M-26 -177 H25 M-24 -134 H26 M-27 -99 H23 M-32 -44 H29',null,5,deep);
          rect(-27,-191,52,6,light);
          for(let j=0;j<5;j++)oval(8*j,-204-15*j,17+6*j,19+4*j,deep+'5e')
        })
      }
      function timber(x,y,w,h){
        rect(x-3,y-3,w+6,h+6,deep);rect(x,y,w,h,wood);
        rect(x,y,w,Math.min(h,4),leaf);
        if(w<35)rect(x+2,y+4,3,h-4,leaf);
        if(w>16&&h>16)for(const i of [7,h-7])oval(x+7,y+i,2,2,deep)
      }
      glow(mid-65,150,215,light+'90',light+'00');
      if(!glass&&!hot)oval(mid-65,133,52,52,light+'98');
      for(let j=0;j<2;j++){
        for(let x=-55;x<W+80;x+=72+rnd()*138){
          const y=154+rnd()*80+j*60;
          withPose(x,y,0,.8+rnd(),.65+rnd(),()=>{
            path('M-132 155 L-114 32 L-72 22 L-67 4 L-15 -9 L-8 -46 L22 -53 L31 -15 L71 -4 L91 39 L147 41 L181 170 Z',j?wood+'a9':deep+'65');
            if(biome===4){
              path('M-35 0 L-29 -75 L-13 -103 L3 -77 L10 0Z',deep+'9c');
              for(let i=0;i<4;i++)withPose(-13,-71,i*PI/2+x,1,1,()=>path('M-2 0 L-3 -54 L16 -58 L8 -17 L2 -15 V0Z',deep+'aa'))
            }
          })
        }
        rect(0,0,W,300,grad(haze+'00',haze+(j?'7a':'ce'),55,260))
      }
      if(water){
        rect(0,223,W,115,grad(leaf,deep,221,327));
        for(let i=0;i<W/12;i++)rect(rnd()*W,224+rnd()*84,7+rnd()*72,1+rnd()*3,light+'4b');
        for(const sign of [-1,1])withPose(mid,0,0,sign,1,()=>{
          if(biome===3){
            path('M-8 73 Q157 151 348 41 T778 79',null,6,deep);
            for(let i=0;i<4;i++){
              const x=92+i*148;
              timber(x,114,21,178);timber(x-12,110,45,10);
              path('M20 193 Q127 211 247 190 T681 195',null,5,wood)
            }
          }else if(biome===5){
            path('M26 101 L240 63 L322 78 L322 95 L239 81 L26 119Z',wood,4,deep);
            path('M142 225 L218 84 L293 219 M41 96 L211 23 L312 79 M214 27 L228 68 M242 69 L232 23 H210 M177 175 H258',null,7,deep);
            timber(194,78,65,48);
            rect(202,92,46,18,leaf);rect(234,92,4,18,wood);
            rect(38,120,5,78,deep);
            path('M41 192 V211 Q43 228 26 216',null,5,deep);
            oval(41,111,9,9,leaf,4,deep);
            for(let i=0;i<4;i++)path('M'+(56+32*i)+' '+(98-6*i)+' l16 12 l16 -17',null,3,deep);
            for(let i=0;i<5;i++)timber(150+i*70,213-i%2*8,48,44);
            timber(110,253,552,22);timber(156,275,25,50);timber(364,273,25,49)
          }else{
            timber(13,112,32,174);timber(180,99,29,187);timber(0,105,222,19);
            for(let i=0;i<5;i++)timber(50,131+i*12,124,9);
            path('M61 131 L91 47 L136 45 L167 132 M54 84 L174 84',null,9,deep);
            oval(112,99,28,28,wood,6,deep);
            oval(112,99,14,14,leaf,4,deep);
            path('M56 198 Q83 211 89 194 L124 205 L158 196 L171 233 L40 233 Z',light+'9c');
            for(let i=0;i<8;i++)rect(58+14*i,192+rnd()*18,4,12+rnd()*17,light+'66');
            path('M-13 261 L19 235 L56 264 L103 248 L138 255 L156 217 L209 244 L234 215 L280 256 L335 237 L349 281 L-8 280Z',tip,4,wood)
          }
        })
      }else if(hot){
        for(const sign of [-1,1])withPose(mid,0,0,sign,1,()=>{
          flue(250,268,.94);flue(333,273,1.3);flue(523,274,.78);
          if(biome===7){
            path('M88 249 V96 Q88 77 107 77 H342 V228 H585 V155',null,36,deep);
            path('M88 249 V96 Q88 77 107 77 H342 V228 H585 V155',null,22,leaf);
            for(let i=0;i<3;i++)timber(133+i*88,55,18,44);
            for(let i=0;i<3;i++)rect(187+i*90,123,10,118,light)
          }
          path('M-4 296 V135 L41 88 L103 93 L116 148 L149 151 L175 177 L230 207 L237 293Z',wood,5,deep);
          if(biome===2){
            path('M6 155 L48 108 L94 113 M18 160 L56 123 L104 129 M137 187 L162 202 L154 224 L132 219Z',null,6,leaf);
            for(let j=0;j<4;j++)withPose(0,288,.17+j*.33,1,1,()=>path('M-15 -129 H13 L11 -101 H-13Z',leaf,3,deep))
          }
          path('M-3 278 L-3 188 Q113 147 123 260 L121 287Z',deep,7,leaf);
          path('M-3 280 L-3 200 Q98 180 104 268 L102 284Z',grad('#9e4043','#ffbc5c',185,282));
          for(let i=0;i<3;i++)rect(15+i*28,186+i*14,9,97-i*12,deep);
          for(let i=0;i<4;i++)timber(129+i*54,245+i%2*8,49,51);
          glow(44,252,142,'#ff934454')
        });
        if(biome===7){
          oval(mid,153,88,88,wood,10,deep);
          oval(mid,153,73,73,ink,6,leaf);
          oval(mid,153,61,61,'#e7c49a',3,deep);
          for(let i=0;i<13;i++)withPose(mid,153,-PI*.72+i*PI*.12,1,1,()=>rect(-2,-55,4,i%2?8:14,i>=10?'#ce3c20':deep));
          path('M'+mid+' 153 l-12 32 6 3 12 -31Z',deep);
          oval(mid,153,11,11,wood,3,deep)
        }
      }else if(glass){
        rect(0,0,W,300,grad('#231d47a6','#53458b54',40,292));
        for(let x=0;x<W+40;x+=34+rnd()*60){
          shard(x,0,.32+rnd()*.45,PI+.26-rnd()*.44);
          shard(x,298,.37+rnd(),-.42+rnd()*.84)
        }
        withPose(mid,202,0,1,1,()=>{
          glow(0,-22,183,'#79e3ffbb','#9cf5ff00');
          path('M-44 -230 L54 -230 L139 91 L-112 91Z','#a2ffff40');
          path('M0 -126 L74 11 L-74 11 Z','#584587',6,deep);
          path('M0 -101 L53 -1 L-53 -1 Z','#377291',4,light);
          path('M0 -85 L0 -19 L-43 -8 Z','#91fffc');
          path('M0 -85 L0 -19 L43 -8 Z','#b2b9ff')
        })
      }else{
        for(const sign of [-1,1])withPose(mid,0,0,sign,1,()=>{
          path('M-320 317 L-215 209 Q-84 153 67 240 L366 258 L725 214 L783 367Z',leaf,3,wood);
          path('M-120 320 L-80 127 L12 52 L104 124 L134 309Z',earth,4,deep);
          path('M-132 126 L4 29 L136 126 L110 137 H-97Z',wood,6,deep);
          timber(-1,136,12,133);timber(68,133,13,147);
          timber(14,184,43,39);rect(22,193,28,21,light);
          for(let i=0;i<9;i++)timber(128+i*73,225-i%2*6,10,66);
          timber(114,238,711,9)
        })
      }
      rect(0,177,W,133,grad(haze+'00',haze+'6a',177,310));
      for(const sign of [-1,1])withPose(mid,0,0,sign,1,()=>{
        const edge=mid;
        if(glass){shard(edge-39,333,1.6,.27);shard(edge-96,351,.9,-.27)}
        else if(hot){flue(edge-11,342,1.83);timber(edge-96,228,124,101)}
        else{
          for(let i=0;i<17;i++)withPose(edge-rnd()*164,325+rnd()*23,rnd()-.4,.36+rnd(),.3+rnd()*.6,()=>{
            path('M-29 0 L-49 -54 L-18 -33 L-16 -80 L1 -32 L21 -60 L22 -38 L52 -64 L29 -20 L49 0Z',i%3?wood:leaf,3,deep);
            if(biome===4||biome===3)path('M0 -32 L0 -98 M0 -113 V-82',null,5,tip)
          })
        }
      })
    }
    function bake(biome) {
      const colors=[
        ['#34325a','#9e96c4','#323d60','#366367','#678c70','#adc963','#887079','#5e4c65'],
        ['#265375','#b8d9e3','#345474','#367879','#62a8a4','#b2ce7f','#c29a82','#866476'],
        ['#673f66','#e5a391','#5b3b5b','#894b51','#b85f50','#efa555','#ac7166','#764656'],
        ['#2d295b','#a897d1','#373059','#4f4882','#8867a0','#cd9ada','#736280','#413e67'],
        ['#465d82','#eed19c','#355664','#567561','#8a9851','#d8c460','#ad8f66','#6c5551'],
        ['#243754','#92a4be','#2c3658','#38566c','#5c8293','#adc078','#827583','#48445c'],
        ['#211940','#967fd3','#312657','#4567a6','#69bdc7','#d2f5ff','#877eae','#554371'],
        ['#341a39','#db7852','#392036','#673942','#a35940','#ffc166','#98604b','#493141']
      ][biome] || ['#34325a','#9e96c4','#323d60','#366367','#678c70','#adc963','#887079','#5e4c65'];
      const [sky,haze,deep,pine,leaf,tip,earth,soil]=colors;
      const mid=W/2;
      let seed=81643;
      function rnd(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
      building=true;
      plate.width=canvas.width; plate.height=canvas.height;
      c=plate.getContext('2d');
      c.setTransform(s,0,0,s,0,0);
      c.lineJoin='round'; c.lineCap='round';
      rect(0,0,W,400,grad(sky,haze,0,235));
      // Treelines and distant towers separated by layers of valley mist.
      function fir(x,y,k,a,b,outline) {
        withPose(x,y,0,k,k,()=>{
          path('M-13 0 L-7 -230 L8 -210 L18 0Z',deep);
          for(let j=0;j<4;j++) withPose(j%2?3:-2,-44-j*54,0,1-j*.135,1,()=>{
            path('M-79 0 L-68 -16 Q-33 -47 -16 -100 L0 -145 L20 -92 Q32 -50 70 -15 L82 0 L45 -8 L53 4 L20 -2 L6 12 L-15 1 L-45 7 L-42 -7Z',a,outline,deep);
            path('M-74 -5 Q-28 -44 -13 -103 L0 -138 L20 -79 L14 -55 L37 -23 L11 -35 L14 -18 L-10 -31 L-36 -19 L-30 -33Z',b);
          });
        });
      }
      let bush;
      if(biome===0){
      c.globalAlpha=.42;
      for(let x=-30;x<W+70;x+=48+rnd()*24)fir(x,260,.5+rnd()*.5,deep,deep,0);
      for(let x=mid-400;x<mid+425;x+=102){
        const y=20+rnd()*90;
        rect(x,y,62,220,deep);
        for(let i=0;i<4;i++)rect(x-2+i*18,y-14,12,15,deep);
        for(let i=0;i<3;i++)rect(x+15+i*14,y+30,5,22,sky);
      }
      c.globalAlpha=1;
      rect(0,0,W,290,grad(haze+'00',haze,40,235));
      for(let x=-10;x<W+60;x+=76+rnd()*55){
        if (Math.abs(x-mid)<260) continue;
        fir(x,298,.64+rnd()*.59,deep,pine,3);
      }
      rect(0,0,W,300,grad(haze+'00',haze+'af',80,298));
      // The stone gate, including offset seams, voussoirs and iron portcullis.
      withPose(mid,0,0,1,1,()=>{
        path('M-313 302 L-304 70 L-141 74 L-143 42 L-109 40 L-108 64 L-78 61 L-77 34 L-39 32 L-36 57 L-13 55 L-14 28 L22 29 L25 57 L53 59 L55 35 L95 40 L96 67 L121 68 L122 43 L157 45 L160 73 L310 66 L304 302Z',grad('#676088','#9782a0',20,300),5,line);
        for(let i=0;i<7;i++){
          const y=94+i*32;
          for(let j=-3;j<3;j++){
            const x=79*j+(i%2)*36;
            path(`M${x} ${y}l72 -1 4 4 -2 24 -69 1 -5 -6Z`,rnd()>.5?'#c6b3be24':'#41345525',2,'#54466399');
            path(`M${x+6} ${y+3}l60 -1`,null,2,'#e6c7c427');
          }
        }
        path('M-110 293 L-108 188 A108 108 0 0 1 108 188 L111 293 Z',grad('#28213f','#534866',105,285),8,line);
        c.save();
        c.clip(new Path2D('M-108 293 L-108 188 A108 108 0 0 1 108 188 L108 293Z'));
        for(let j=-4;j<=4;j++){
          const x=j*24;
          path(`M${x-6} 82h12v177l-6 19 -6 -19Z`,'#514363',4,'#292542');
          rect(x-4,90,3,166,'#887595');
        }
        for(const y of [163,225]){
          path(`M-110 ${y}h220v12h-220Z`,'#6c5673',4,'#31273f');
          for(let x=-96;x<=96;x+=24)oval(x,y+6,3,3,'#bea28f',1.3,line);
        }
        c.restore();
        for(let i=-5;i<=5;i++){
          withPose(0,190,i*PI/11,1,1,()=>{
            path('M-19 -137 L17 -137 L20 -132 L15 -105 L-14 -105 L-20 -129Z',i===0?'#cfada3':i%2?'#ac93a5':'#94819e',3.5,line);
            path('M-13 -131 L14 -132 L8 -126 L-15 -123Z','#e7c0b37d');
            path('M-15 -111 L16 -117 L15 -106 L-14 -106Z','#6b5b80');
          });
        }
        path('M0 44 L23 67 L16 91 L0 103 L-16 91 L-23 67Z','#796080',4,line);
        path('M0 54 L11 72 L0 92 L-11 72Z','#f0c584',3,line);
        path('M0 61 L5 72 L0 83 L-5 72Z','#fffac0');
        for (const side of [-1,1]) withPose(0,0,0,side,1,()=>{
          for(let j=0;j<4;j++)path(`M106 ${189+29*j}l37 1 -1 27 -36 1Z`,j%2?'#917993':'#ae95a5',3,line);
          path('M147 294 L154 73 L246 76 L265 300Z',grad('#706785','#96809a',60,295),5,line);
          path('M219 84 L246 77 L264 299 L225 298Z','#534867');
          for(let i=0;i<6;i++){
            const y=92+34*i;
            path(`M151 ${y}l102 1m${i%2?-25:-65} 0v33`,null,2.5,'#554962');
            path(`M157 ${y+3}h56`,null,2.4,'#b9a3ae');
          }
          path('M135 51 L135 16 L166 14 L167 36 L189 35 L187 12 L214 13 L220 34 L242 35 L241 17 L267 19 L268 66 L251 90 L150 89Z','#877992',4,line);
          path('M137 64 L266 62 L253 87 L150 86Z','#514462');
          path('M146 58 L152 48 L175 42 L200 49 L210 47 L232 58 L218 61 L216 74 L204 72 L198 61 L178 61 L175 87 L163 98 L162 66Z',leaf,2.6,deep);
          path('M152 52 L174 44 L200 51 L183 52 L168 58 L165 75 L161 56Z',tip);
          path('M160 299 L169 211 L212 211 L227 301Z','#625875',4,line);
          path('M163 297 L174 216 L192 216 L194 297Z','#92839e');
          path('M167 146 L213 146 L208 173 L201 180 L198 206 L182 206 L179 180 L172 173Z','#473044',5,ink);
          path('M173 153 H207 L202 169 L180 169Z','#ad684c');
          rect(180,184,20,6,'#dfa05d');
          glow(190,144,96,'#ff945b9e');
        });
        path('M-130 298 L-117 279 L104 278 L129 299Z','#655573',4,line);
        path('M-125 289 L116 288 L126 295 L-127 295Z','#ab91a5');
      });
      // Low clouds, roots, mushrooms and lichens.
      bush=function(x,y,k,a,b) {
        withPose(x,y,0,k,k,()=>{
          path('M-76 0 Q-90 -28 -61 -29 Q-58 -47 -33 -42 Q-8 -73 11 -43 Q30 -51 38 -34 Q58 -41 61 -23 Q88 -22 79 1Z',a,3,deep);
          path('M-61 -21 Q-58 -45 -32 -37 Q-15 -66 7 -43 L-9 -38 L-10 -28 L-31 -32 L-39 -22 L-46 -28Z',b);
        });
      }
      for(let x=0;x<W;x+=88+rnd()*50){
        if (abs(x-mid)>255) bush(x,290,.7+rnd()*1.7,haze,haze+'7f');
      }
      for(let x=0;x<W;x+=75+rnd()*40){
        if(abs(x-mid)>137)bush(x,307,.47+rnd()*.75,pine,leaf);
      }
      for(const side of [-1,1]) withPose(side===1?0:W,0,0,side,1,()=>{
        path('M-10 -40 L112 -20 L86 66 L137 31 L197 -6 L225 -5 L179 50 L78 116 L71 198 L98 273 L154 318 L-20 328Z','#503c54',7,ink);
        path('M69 -8 L110 -8 L73 77 L61 124 L49 185 L49 88Z','#785367');
        path('M41 126 L63 220 L103 300 L68 280 L60 256 L53 282 L27 277Z','#382d4d');
        fir(2,261,1.32,deep,pine,4);
        bush(49,315,1.44,pine,leaf);
        bush(128,317,.69,leaf,tip);
      });
      }else backdrop(biome,colors,rnd);
      path(`M0 321 L${mid-220} 298 L${mid-110} 284 L${mid+132} 285 L${mid+314} 301 L${W} 316 V410 H0Z`,grad(earth,soil,296,400));
      if(biome===1||biome===3||biome===5||biome===7){
        for(const y of [312,349,395]){
          rect(0,y,W,3,deep+'83');rect(0,y+3,W,2,tip+'60');
          for(let x=(y%7)*21;x<W;x+=211){
            rect(x,y-25,3,25,deep+'88');oval(x+11,y-9,3,2,deep+'b9')
          }
        }
      }
      for(let i=0;i<W/7;i++){
        const y=294+rnd()*108, x=rnd()*W;
        if (abs(x-mid)>(y-282)*13) continue;
        const k=(y-264)/118*(.28+rnd());
        withPose(x,y,rnd()*.09-.045,k*(rnd()>.5?1:-1),k,()=>{
          path('M-31 0 L-14 -6 L22 -5 L34 -1 L17 4 L-25 3Z',rnd()>.4?'#ffcb9e42':'#33264840');
        });
      }
      if(biome===0)for(const side of [-1,1])withPose(side===1?0:W,0,0,side,1,()=>{
        path('M0 326 L52 286 L124 294 L160 310 L127 327 L74 324 L0 353Z',leaf,3,deep);
        for(let i=0;i<14;i++){
          const x=rnd()*154, y=302+rnd()*26;
          withPose(x,y,rnd()*.7-.3,.5+rnd(),.5+rnd(),()=>{
            path('M-10 0 L-15 -18 L-3 -9 L2 -27 L6 -11 L15 -17 L8 -1Z',i%2?pine:leaf,2,deep);
          });
        }
        for(let i=0;i<5;i++)withPose(70+rnd()*89,308+rnd()*14,rnd()*.68-.34,.45+rnd()*.68,.45+rnd()*.68,()=>{
          path('M-4 0 L-3 -20 L3 -20 L6 0Z','#ddbe9a',3,ink);
          path('M-16 -16 C-15 -40 11 -41 16 -18 Q5 -14 -16 -16Z','#ee7843',3,ink);
          oval(-5,-28,5,2,'#ffc064',0,ink,-.42);
        });
        bush(44,426,1.8,deep,pine);
        bush(178,440,1.35,pine,leaf);
      });
      rect(0,0,W,400,grad('#1d192f92','#20193500',0,123));
      rect(0,0,W,400,grad('#21132900','#25172c50',339,401));
      c=output;
      building=false;
    }

    // Articulated characters share a near-black outer contour and warm rim light.
    function hero(t, strike, hurt) {
      const breath = sin(t*3.35)*2.4;
      const wind = sin(t*5)*.045;
      function boot(front) {
        withPose(front?28:-38,-13,front?.03:-.14,1,1,()=>{
          path('M-17 -38 L14 -37 L13 -17 L20 -12 L25 -4 L24 9 L15 12 L-17 11 L-19 2 L-15 -11Z','#493249',5);
          path('M-16 -25 L11 -27 L10 -13 L19 -10 L22 2 L-16 2Z','#82503b',3.5);
          path('M-12 -23 L6 -24 L1 -18 L-6 -16 L-10 -3 L-15 -2Z','#c47a42');
          path('M-16 -25 L-16 -31 L15 -31 L14 -24 L-16 -22Z','#bc824c',3);
        });
      }
      boot(false); boot(true);
      withPose(strike*16-hurt*9, breath + hurt*3, strike*.068-hurt*.04,1,1,()=>{
        withPose(-31,-101,wind,1,1,()=>{
          path('M13 7 Q-25 -19 -48 -6 Q-85 6 -112 -17 Q-97 5 -87 8 L-104 22 C-57 33 -57 -3 10 26Z','#348c91',4.5);
          path('M-15 3 Q-59 20 -84 15 Q-74 9 -83 2 Q-63 8 -46 0Z','#5ecbb2');
          path('M3 19 Q-49 2 -73 34 L-53 31 L-59 48 Q-30 22 10 30Z','#167083',4);
        });
        path('M-12 -69 L-15 -40 L21 -33 L51 -45 L39 -69Z','#5c3941',5);
        path('M-45 -103 Q-76 -104 -80 -81 L-83 -48 L-75 -38 L-42 -40 L-32 -75Z','#995335',5);
        path('M-72 -82 Q-88 -81 -90 -62 L-91 -50 Q-81 -41 -67 -48 L-60 -79Z','#ba773d',4);
        path('M-87 -70 L-66 -66 L-65 -61 L-88 -63Z','#f6b550',2);
        path('M-40 -109 Q0 -126 32 -100 L39 -67 Q42 -58 56 -34 Q-1 -17 -58 -37 Q-47 -65 -40 -109Z','#f19a27',5.5);
        path('M2 -105 L32 -101 L36 -65 L52 -36 L18 -31 L3 -55Z','#ffde62');
        path('M-43 -82 Q-39 -50 -55 -39 L-11 -30 L-16 -39 L1 -38 L-15 -51 L-24 -88Z','#bb5729');
        path('M-40 -39 L-32 -52 L-26 -36Z M-12 -34 L-5 -46 L4 -32Z M20 -31 L27 -45 L36 -34Z',ink);
        path('M-36 -100 Q-12 -86 5 -54 L17 -57 Q-1 -92 -29 -108Z','#87402e',3);
        path('M-19 -86 L-7 -93 L-1 -80 L-12 -75Z','#ffce61',3);
        path('M-44 -109 Q-16 -118 27 -108 L43 -92 Q21 -96 -5 -85 Q-35 -90 -49 -95Z','#23808c',4.5);
        path('M-38 -101 L-13 -98 L31 -103 L2 -95 L-12 -92Z','#6fd6b5');
        path('M-50 -105 Q-54 -88 -27 -80 L-19 -86 L-21 -93Z','#ffc634',4);
        withPose(-1,-139+breath*.32,wind*.28 - strike*.09,1,1,()=>{
          path('M-49 -29 Q-24 -55 24 -48 Q57 -42 56 -9 L54 18 Q55 28 40 34 Q17 43 -9 38 L-35 27 L-53 16Z','#f6b37d',5);
          path('M-11 -9 L16 -20 L53 -13 L51 16 Q49 28 41 31 Q21 38 6 33 L-6 23Z','#ffd4a0');
          path('M-42 22 L-60 25 L-59 11 L-83 14 L-70 -5 L-87 -9 L-61 -26 L-73 -34 L-50 -40 L-61 -53 L-32 -51 L-45 -72 L-15 -65 L-20 -81 Q12 -77 22 -61 L31 -76 L43 -54 L56 -62 L58 -46 Q70 -44 74 -25 L63 -30 L73 -8 L48 -16 L43 -3 L23 -18 L21 -8 L-1 -13 L-18 2 L-20 -7 L-33 10 L-36 26Z','#472d3e',5.5);
          path('M-73 -11 L-50 -26 L-60 -30 L-36 -38 L-48 -46 L-18 -42 L-30 -63 L-9 -57 L-14 -74 Q16 -68 22 -50 L32 -63 L39 -42 L51 -53 L50 -39 L62 -32 L34 -39 L15 -52 L18 -42 L-8 -50 L-4 -41 L-19 -38Z','#7d4646');
          path('M-58 7 L-44 -9 L-54 -9 L-23 -27 L-24 -19 L-2 -22 L-17 0 L-22 -8 L-36 8 L-37 25Z','#281f36');
          path('M-22 15 Q-32 -4 -43 4 Q-53 12 -42 22 Q-35 30 -24 27','#f3a26e',4);
          path('M-40 12 Q-34 9 -32 18',null,3,'#bc6354');
          if (hurt>.24 || (t%3.85)<.096) {
            path('M12 6 L24 12 L14 17 M53 7 L44 13 L51 18',null,4.4);
          } else {
            oval(21,11,3.8,9,ink);
            oval(47,11,3.5,8,ink);
            path('M8 -3 L26 5 M54 0 L43 5',null,4.5);
            oval(22,8,1.15,2,'#fff0d9');oval(48,8,1.1,2,'#fff0d9');
          }
          path('M7 19 L0 23 M12 21 L7 24',null,2.2,'#e88f6e');
          path('M31 25 L39 24',null,2.6);
        });
        // Blade pivots at the hand; gleam rides the bevel when the arm lifts.
        withPose(46,-62,wind + strike*.52 - hurt*.13,1,1,()=>{
          path('M-18 15 L-9 22 L29 -18 L15 -29Z','#7a4141',4);
          path('M11 -18 L15 -38 L71 -87 L103 -91 L94 -58 L39 -9 L23 -9Z','#e9dedb',5.4);
          path('M26 -19 L94 -83 L90 -60 L38 -12Z','#978ba3');
          path('M19 -37 L73 -84 L94 -86 L58 -65 L21 -29Z','#fff9d8');
          path('M27 -19 L82 -70',null,2,'#bcaabc');
          path('M7 -44 L17 -42 L23 -32 L43 -12 L51 -10 L55 2 L40 4 L4 -31Z','#c77933',4.6);
          path('M11 -39 L43 -6 L49 -7 L50 -3 L41 -1 L8 -31Z','#ffdb6b');
          path('M17 -25 L26 -30 L36 -20 L30 -10 L20 -12Z','#50cdb0',3.4);
        });
        path('M-11 -86 Q-22 -68 -11 -55 L13 -48 L23 -75 L9 -84Z','#f7ac27',4);
        path('M-6 -80 Q-13 -72 -9 -63 L3 -66 L9 -77Z','#ffdf65');
        path('M14 -78 L30 -75 L23 -47 L8 -50Z','#5a3839',4);
        path('M22 -71 Q29 -89 43 -81 L48 -77 Q58 -79 63 -68 L63 -58 L56 -52 L44 -44 L25 -48Z','#99583c',4.8);
        path('M30 -71 Q32 -80 43 -76 L49 -70 L56 -69 L48 -66 L39 -69Z','#d98e47');
        path('M58 -64 L54 -59 L56 -54 M41 -47 L44 -55',null,2.8);
      });
    }

    function angryEyes(x,y,k,glint) {
      withPose(x,y,0,k,k,()=>{
        for (const dir of [-1,1])withPose(0,0,0,dir,1,()=>{
          path('M3 -1 Q21 -3 42 -19 Q43 10 25 15 Q8 18 3 -1Z',glint,5);
          oval(15,3,3.2,7.8,ink);
          path('M0 -3 Q29 -11 45 -25',null,5.5);
        });
      });
    }
    function crab(t,attack,fort) {
      const wiggle=sin(t*3.55), hop=wiggle*3-attack*9;
      for(const dir of [1,-1])withPose(11,0,0,dir,1,()=>{
        for(let i=0;i<3;i++)withPose(33-i*21,-6,.042*sin(i+t*4),1-i*.11,1,()=>{
          path('M21 -43 Q55 -64 80 -42 Q95 -27 99 7 L79 -13 L66 -25 L47 -13Z','#923842',4.8);
          path('M55 -48 Q79 -49 85 -27 L69 -38 L60 -35Z','#e86545');
          path('M63 -23 L68 -36 L81 -18',null,3.5);
        });
      });
      withPose(5,hop,wiggle*.023,1,1,()=>{
        withPose(50,-55,-wiggle*.11,1,1,()=>{
          path('M-8 -8 Q17 -45 49 -32 L70 9 Q49 23 21 6Z','#ba3e39',4);
          path('M39 -47 Q77 -68 98 -47 L64 -40 L75 -27 L56 -12 L100 -21 Q77 17 44 4 L30 -16Z','#d04933',5);
          path('M40 -43 Q68 -59 85 -49 L59 -44 L47 -30Z','#ff8560');
        });
        path('M-70 -49 Q-84 -95 -30 -122 Q53 -153 78 -81 L79 -43 Q35 -10 -25 -24Z','#b8423f',5);
        if(fort)withPose(11,-102,.31+wiggle*.025,1,1,()=>{
          path('M-62 42 L-56 -45 L-76 -49 L-76 -98 L-42 -105 L-36 -78 L-17 -81 L-17 -107 L15 -105 L17 -79 L35 -80 L40 -102 L75 -96 L76 -53 L59 -45 L63 38Z','#70627c',6);
          path('M-68 -93 L-45 -98 L-41 -85 L-60 -85 L-62 -61 L-69 -59Z M-11 -101 L10 -100 L10 -91 L-11 -92Z M45 -96 L69 -92 L68 -82 L46 -84Z','#a597a2');
          path('M-56 -43 L58 -47 L59 -36 L-52 -29 L-57 24Z','#4b425d');
          path('M17 -48 L20 -78 L34 -77 L32 -63 L72 -68 L73 -52 L55 -41 L56 28 L27 30Z','#514862');
          path('M-72 -53 L-18 -48 L0 -62 L14 -49 L57 -50 M-55 -17 L4 -20 L11 -8 M-25 -45 L-22 -22 M-48 9 L-21 7 L-13 20 L-6 9 L30 7 M-2 -11 L-2 8',null,4);
          path('M-65 -43 Q-62 -63 -39 -61 L-29 -51 L-8 -48 L-4 -35 L-21 -31 L-25 -13 L-37 -11 L-43 -39 L-56 -23 L-68 -15Z','#839139',3.5);
          path('M-60 -45 L-47 -55 L-33 -51 L-25 -43 L-43 -46 L-58 -33Z','#cad657');
          oval(45,-10,27,31,'#553341',5);
          oval(45,-11,22,26,'#d99141',3);
          oval(45,-11,16,20,'#543a46',3);
          path('M46 -32 L46 10 M28 -12 H63',null,6,'#e0a34e');
          oval(45,-11,7,8,'#ac6331',3);
        });
        else {
          path('M-77 -70 Q-82 -120 -37 -137 Q14 -153 44 -132 L73 -92 L41 -71Z','#de6648',5);
          path('M-68 -86 Q-72 -123 -32 -135 L-41 -122 L-17 -125 L-20 -117 L-51 -105Z','#ffaf64');
          path('M19 -128 L36 -121 L49 -101 L24 -104Z','#b74b43');
          path('M-15 -112 L-6 -130 L12 -111 L0 -99Z','#fee2a2',3.2);
        }
        path('M-79 -70 L-61 -85 Q-27 -105 7 -96 L49 -91 L64 -73 L47 -46 L29 -27 L6 -31 L-5 -18 L-17 -34 L-28 -23 L-36 -33 L-43 -23 L-56 -40 L-73 -44Z','#e64a35',5);
        path('M-70 -76 L-52 -86 L-35 -89 L-44 -82 L-26 -79 L-39 -69Z','#ff9162');
        path('M-56 -47 Q-33 -59 -16 -54 L6 -43 L39 -50 L26 -31 L6 -35 L-6 -25 L-19 -42 L-28 -29 L-36 -41 L-46 -33Z','#ab3342');
        angryEyes(-23,-69,1.17,'#ffc746');
        path('M-45 -47 Q-29 -54 -14 -46 L-2 -39 M-27 -49 L-28 -38',null,3.6);
        withPose(-43,-39+wiggle*3,-.14-attack*.4,1,1,()=>{
          path('M6 -8 Q-23 22 -65 0 L-86 -28 L-71 -51 L-46 -25 L-7 -30Z','#973345',5);
          path('M-26 -23 L-48 -18 L-72 -35 L-70 -46 L-45 -27Z','#ee6244');
          withPose(-88,-53,-.17+wiggle*.07+attack*.62,1,1,()=>{
            path('M15 -5 Q37 33 8 56 Q-30 66 -59 30 L-25 33 L-21 19 L-3 21 L-2 -12Z','#ce3c36',5);
            path('M-48 37 Q-15 61 11 39 L11 50 Q-19 63 -48 37Z','#893142');
            withPose(7,5,-wiggle*.06-attack*.32,1,1,()=>{
              path('M-65 15 Q-88 -22 -52 -64 Q-26 -93 12 -79 Q64 -61 55 -19 Q51 6 28 24 L18 6 L6 14 L4 -6 L-17 -1 L-25 -20 Q-53 -15 -65 15Z','#d94a38',5.8);
              path('M-64 -27 Q-41 -70 -6 -74 L12 -69 L-18 -57 L-20 -49 L-48 -39 L-51 -26Z','#ff875c');
              path('M-65 6 Q-53 -35 -13 -37 L-6 -16 L12 -20 L15 0 L23 -9 L30 11 Q51 -9 51 -37 Q59 -6 29 19 L18 3 L9 11 L5 -9 L-16 -5 L-23 -24 Q-53 -21 -65 6Z','#a93643');
            });
          });
        });
      });
    }

    function moss(t,attack) {
      const pulse=sin(t*3.6), bounce=sin(t*5.3);
      for(const dir of [-1,1])withPose(0,0,0,dir,1,()=>{
        path('M26 -30 Q72 -27 66 -2 Q52 5 27 -3 L12 -20Z','#3d5651',5);
        path('M30 -19 Q45 -29 56 -15 L46 -13 L42 -7Z','#729d54');
        path('M3 -53 Q42 -90 88 -69 L110 -79 Q117 -54 108 -42 L120 -46 Q116 -8 78 -14 L36 -16Z','#477651',5);
        path('M54 -57 L89 -52 L103 -65 L96 -39 L83 -26 L91 -44Z','#aedc5a');
      });
      withPose(0,-66+pulse*4,-.05+pulse*.033+attack*.24,1-pulse*.03,1+pulse*.055,()=>{
        path('M-83 -9 Q-101 -38 -67 -48 Q-65 -74 -33 -73 Q-4 -98 21 -78 Q61 -87 68 -57 Q97 -46 88 -18 Q110 13 80 27 Q83 52 52 53 Q27 77 3 59 Q-27 71 -47 52 Q-83 57 -76 31 Q-103 18 -83 -9Z','#49784a',5.5);
        path('M-66 -48 Q-64 -69 -34 -69 Q-5 -93 24 -74 Q62 -80 63 -51 Q88 -43 84 -23 L69 -27 L67 -13 L45 -12 L30 -22 L14 -17 L-2 -31 L-25 -16 L-50 -24 L-67 -9 L-81 -12 Q-92 -39 -66 -48Z','#95bc48');
        path('M-51 -45 Q-53 -65 -30 -62 Q-7 -83 21 -70 Q30 -75 43 -68 L19 -57 L-7 -60 L-16 -46 L-28 -52 L-43 -38Z','#cce459');
        path('M-66 -21 Q-57 -37 -37 -29 L-16 -17 L0 -24 Q40 -43 50 -15 Q64 25 25 37 Q-15 54 -52 26 Q-76 14 -66 -21Z','#243b40',4);
        angryEyes(-11,-1,1.07,'#e2f87b');
        path('M-27 25 Q-10 16 6 25',null,3.4,'#79b27c');
        path('M-73 3 L-59 18 L-61 31 L-47 26 L-30 36 L-6 43 L-23 52 L-38 43 L-46 48 L-54 37 L-70 39Z','#7cae43');
        path('M49 7 L63 13 L70 1 L67 -10 L80 -4 L86 16 L66 19 L57 36 L38 35Z','#87ad40');
        withPose(10,-62,wandering(t),1,1,()=>{
          path('M0 8 Q-2 -14 -10 -25 M-3 -9 L15 -25',null,8);
          path('M0 8 Q-2 -14 -10 -25 M-3 -9 L15 -25',null,3,'#a9c953');
          path('M-6 -17 Q-2 -50 -48 -51 Q-49 -13 -6 -17Z','#afd348',4.2);
          path('M-43 -47 L-19 -39 L-21 -35 L-8 -23 L-24 -30 L-22 -25Z','#538647');
          path('M6 -18 Q8 -53 58 -43 Q46 -9 6 -18Z','#6eaf49',4.2);
          path('M12 -25 Q23 -43 48 -41 L33 -38 L35 -32 L24 -33Z','#cce553');
        });
        withPose(51,-53,.22+bounce*.09,1,1,()=>{
          path('M-5 3 L-9 -23 L5 -23 L9 -3Z','#ffda99',3.5);
          path('M-24 -21 C-24 -31 -12 -46 4 -44 Q19 -43 26 -23 L25 -17 Q-5 -12 -24 -21Z','#ed6541',4);
          path('M-20 -23 Q-14 -44 5 -40 L-6 -34 L-9 -26Z','#ffaf57');
          oval(2,-30,4,3.5,'#fff2b1');oval(14,-24,2.7,2.7,'#fff2b1');
        });
        for(let i=0;i<5;i++){
          const x=[-65,28,-43,73,44][i], y=[-37,-52,37,7,-20][i];
          oval(x,y,4,4,'#ebe392',2,'#617539');
        }
      });
    }
    function wandering(t){ return sin(t*3.8)*.087; }
    function moth(t,attack) {
      const flap=sin(t*10), sway=sin(t*3.3);
      withPose(0,-110+9*sway,.1+attack*.15,1,1,()=>{
        glow(0,2,135,'#f7b85859');
        for(const dir of [-1,1])withPose(0,0,0,dir,1,()=>{
          withPose(10,12,-.21*flap,.93+.1*flap,1,()=>{
            path('M16 -4 Q81 -23 94 19 Q102 53 55 56 L58 75 L44 67 L30 81 Q15 48 16 -4Z','#845398',5);
            path('M25 4 Q65 -15 83 9 Q84 35 52 44 L36 41 L30 55Z','#d28aba');
            path('M34 11 Q66 3 69 23 L49 34 L40 25Z','#fee499',4,line);
          });
          withPose(13,-10,.15*flap,.91+.15*flap,1,()=>{
            path('M10 -23 Q37 -88 120 -87 L112 -61 L124 -67 Q128 -26 98 -5 L109 -2 Q85 26 44 18 L8 0Z','#654582',5.5);
            path('M18 -18 Q47 -77 111 -81 L102 -54 L111 -57 Q105 -15 77 -8 L90 -5 Q69 7 37 5Z','#d089bc');
            path('M18 -17 Q36 -58 98 -73 L80 -56 L63 -52 L54 -34Z','#ffbe99');
            path('M35 -17 L60 -46 L87 -45 L85 -19 L64 -6 L38 -8Z','#62487d',3.6);
            path('M48 -16 L63 -38 L80 -39 L79 -24 L63 -13Z','#fce68b');
            path('M64 -26 L71 -32 L74 -25 L66 -20Z','#fffbe4');
            oval(81,4,4,3,'#ffdea1');
          });
          path('M4 -38 Q16 -89 41 -86 Q56 -81 40 -71',null,5);
          oval(40,-73,6,6,'#fbe995',3.5);
        });
        path('M-38 -4 Q-39 -39 -10 -42 Q22 -51 36 -22 L34 13 L25 51 L10 73 L-12 69 L-29 50Z','#59365e',5);
        path('M-24 45 Q-29 34 -17 17 L12 17 Q36 39 14 60 L-5 65Z','#ffb343',3);
        path('M-12 31 L-5 22 L3 35 L13 38 L4 44 L-3 58 L-11 46 L-17 40Z','#fff9bc');
        glow(-3,42,55,'#ffcb5ba8');
        path('M-39 -18 Q-56 -51 -28 -54 L-36 -66 L-13 -60 L3 -73 L18 -58 L41 -60 L34 -49 Q52 -36 39 -9 L25 8 L42 13 L26 23 L24 33 L0 21 L-19 31 L-28 20 L-43 31 L-40 12 L-50 2Z','#f7d7b1',4.6);
        path('M-34 -28 Q-20 -47 -8 -37 L0 -29 Q25 -47 34 -25 Q35 0 1 10 Q-37 4 -34 -28Z','#402945',4);
        angryEyes(-3,-16,.71,'#ffe884');
      });
    }
    function hawk(t,attack,empowered,i) {
      const flap=sin(t*6.5), sway=sin(t*3.3);
      const light=empowered?'#ffd065':i?'#a6ebf5':'#dfcbff';
      const plumage=empowered?'#e2743c':i?'#538fb0':'#8874b3';
      const shade=empowered?'#ae4046':i?'#24658a':'#5d497f';
      withPose(0,-100+sway*8,-attack*.15,1,1,()=>{
        if(empowered)glow(0,0,125,'#ff9b55a3');
        withPose(-19,-8,.33*flap,1,1,()=>{
          path('M14 28 Q-52 35 -103 -41 L-84 -33 L-97 -62 L-71 -50 L-84 -89 Q-22 -51 14 -13Z',shade,5);
          path('M-74 -77 Q-33 -56 -2 -16 L-32 -25 L-44 -45 L-52 -38Z',plumage);
        });
        path('M-19 30 Q-16 51 19 65 L64 88 L62 68 L88 74 L77 54 L104 56 L46 17Z',shade,5);
        path('M53 31 L93 51 L62 46 L75 63 L42 42Z',light);
        for(const dx of [-42,-10]) withPose(dx,42,.15,1,1,()=>{
          path('M4 -19 L14 -4 L22 13 L-4 17 L-13 24 L-12 12 L-26 23 Q-27 1 -2 2 L-8 -10Z','#eda545',4);
        });
        path('M-46 -29 Q-71 4 -44 37 L-20 47 L-6 60 L8 50 L18 55 L27 43 Q63 21 52 -6 L26 -45Z',plumage,5.5);
        path('M-42 -14 Q-63 30 -27 42 L-16 35 L-3 49 L2 33 L17 37 L27 3Z','#ffe1bb',3);
        path('M-41 9 L-30 21 L-26 15 L-14 26 L-6 16',null,4,'#bd886a');
        withPose(28,3,.3*flap-.12,1,1,()=>{
          path('M-19 1 Q-23 -30 11 -47 Q68 -76 85 -105 L86 -71 L104 -83 L97 -49 L110 -54 Q101 -7 52 16 L70 17 Q41 42 12 33Z',shade,5.6);
          path('M-13 3 Q-23 -23 17 -44 L46 -54 L40 -38 L61 -47 Q47 -18 30 -13 L39 -9 L13 4 L6 19Z',plumage);
          path('M0 -23 L24 -43 L28 -37 L58 -62 L61 -55 L80 -89 L78 -62 L61 -42 L51 -47 L30 -24 L22 -29Z',light);
        });
        path('M-69 -29 Q-61 -70 -24 -67 L31 -86 L15 -65 L43 -71 L26 -46 L38 -41 L14 -22 L25 -10 L2 -4 L-3 9 L-27 0 L-42 10 L-48 -9Z',light,5);
        path('M-63 -41 L-35 -63 L-3 -60 L14 -73 L3 -54 L24 -60 L4 -39 L14 -30 L-20 -29Z',plumage);
        path('M-62 -32 L-33 -22 L-5 -32 Q-21 -7 -43 -11Z','#ffb341',4);
        oval(-41,-20,3.6,7,ink);
        path('M-57 -22 Q-85 -23 -80 3 L-67 -5 L-50 -7Z','#ffc544',4);
      });
    }

    function fire(t,x) {
      const f=sin(t*12+x)*.5+sin(t*21+x)*.27+cos(t*7)*.23;
      glow(x,129,68+f*9,'#ff9b36cd');
      withPose(x,151,f*.082,1,1+f*.14,()=>{
        path('M-13 -1 Q-24 -15 -11 -35 Q-11 -25 -7 -23 Q-16 -40 4 -55 Q-1 -38 10 -28 L14 -41 Q26 -15 14 -1Z','#ff8735',2,'#b35134');
        path('M-8 -2 Q-15 -13 -8 -23 L-5 -16 Q1 -19 1 -36 Q18 -19 9 -2Z','#ffe165');
        path('M-3 -1 Q-7 -9 3 -20 L6 -1Z','#fffbc3');
      });
      path(`M${x-20} 149h40`,null,4,ink);
      for(let i=0;i<7;i++){
        const v=(t*(.49+.048*i)+i*.193)%1;
        oval(x+sin(v*8+i*58)*16,143-v*69,1.6*(1-v),3.2*(1-v),'#ffe289',0,ink,.56);
      }
    }
    function guard(t,x,y,k,flash) {
      withPose(x,y,-.08,k,k,()=>{
        c.globalCompositeOperation='lighter';
        glow(0,0,119,'#32baa264','#45e0ce00');
        const sh='M0 -92 Q31 -71 62 -77 L65 -14 Q67 53 0 93 Q-68 53 -65 -14 L-62 -77 Q-30 -71 0 -92Z';
        path(sh,'#3ddcd028',8+flash*6,'#44e6da78');
        path(sh,'#6bffdc18',3,'#aefffa');
        withPose(0,0,0,.88,.88,()=>path(sh,null,2,'#c3fffa'));
        path('M0 -80 L52 -63 L53 0 Q54 46 0 76Z','#5ad3c723');
        path('M0 -48 L9 -14 L30 -3 L9 8 L0 37 L-9 8 L-30 -3 L-9 -14Z','#9bfce869',2,'#97ffef');
        path('M0 -21 L6 -4 L0 15 L-6 -4Z','#feffed');
        for (let i=0;i<9;i++) {
          const phase=(t*.68+i*.43)%1;
          oval(67*cos(i*3.7),72-phase*146,1.6,3.4,'#d3ffff99');
        }
      });
    }
    function impact(x,y,p,color,k) {
      withPose(x,y,0,k,k,()=>{
        c.globalCompositeOperation='lighter';
        c.globalAlpha=1-p;
        glow(0,0,94*(1-p),color+'c3',color+'00');
        for(let i=0;i<14;i++){
          const a=i*TAU/14 + i*.34, r=(.16 + 1.1*p - .27*p*p)*(68+51*abs(cos(i*5)));
          withPose(cos(a)*r,sin(a)*r+22*p*p,a,(1-p)*(.35+abs(sin(i*5))),1,()=>{
            path('M-29 0 L3 -3 L17 0 L0 3Z',i%4?color:'#fff7cc');
          });
        }
      });
    }
    function streak(t,p,from,to,y,skill,k,arrivalY=y) {
      const dir=Math.sign(to-from);
      const color=skill?'#51ffe4':dir>0?'#ffd67c':'#ff7458';
      const end=smooth(clamp(p*2.8)),start=smooth(clamp((p-.18)*3.2));
      const dx=to-from,dy=arrivalY-y,len=Math.hypot(dx,dy)*(end-start);
      if(p<.54 && len>1){
        withPose(from+dx*start,y+dy*start,Math.atan2(dy*dir,dx*dir),len*dir/100,k,()=>{
          c.globalCompositeOperation='lighter';
          path('M-1 0 Q47 12 93 -8 L106 -17 L100 0 L89 12 Q64 26 -1 0Z',color+'c6');
          path('M20 8 L80 5 L99 -5 L91 6 L71 12Z','#fff8c8');
          path('M-2 -13 L40 -15 L59 -11 L35 -9Z',color+'78');
        });
      }
      if(p>.2){
        const q=clamp((p-.2)/.80);
        impact(to,arrivalY,q,color,k);
        withPose(to,arrivalY,q*.65-.37,k*dir,k,()=>{
          c.globalCompositeOperation='lighter';c.globalAlpha=1-q;
          path('M-92 82 Q15 20 66 -113 Q55 8 -92 82Z',color);
          path('M-70 71 Q30 3 60 -88 Q48 2 -70 71Z','#fffee3');
          if(skill)path('M-88 -87 Q-1 -27 74 79 Q-28 -2 -88 -87Z','#97ffea');
        });
      }
    }
    // 大气、地标的运动部件和动态照明。所有动态仅使用舞台时间，不消耗游戏随机数。
    function atmosphere(t,biome){
      const mid=W/2,tone=tones[biome];
      if(biome===4)withPose(mid,133,t*.31,1,1,()=>{
        for(let i=0;i<4;i++)withPose(0,0,i*PI/2,1,1,()=>{
          path('M-5 0 V-123 H4 V0Z','#774d42',3,ink);
          path('M6 -123 L40 -111 L25 -39 L6 -31Z','#f8d591',3,'#6d4944');
          path('M6 -115 L36 -104 L31 -84 L6 -91Z','#c56045');
          path('M7 -69 L27 -64 M7 -51 L21 -48',null,2,'#c09667')
        });
        oval(0,0,19,19,'#7a4e42',4,ink);oval(0,0,11,11,'#ffd283',2,ink)
      });
      if(biome===0)withPose(mid,113,.12*sin(2.4*t),1,1,()=>{
        path('M0 -10 V26',null,6,'#422d36');
        oval(0,84,10,10,'#ffcf66',4,ink);
        path('M-44 80 L-32 65 L-26 35 Q-2 -4 26 35 L32 65 L44 80Z','#c5854b',4,ink);
        path('M-28 66 L-21 35 Q-17 28 -6 25 L-13 66Z','#f4ce70');
        path('M-34 68 H34 M-26 40 H26',null,4,'#7d4b46')
      });
      const moon=clamp(window.FogArt?.light?.()||0);
      if(moon)rect(0,0,W,400,'rgba(23,29,83,'+moon*.45+')');
      if(biome===0){fire(t,mid-190);fire(t+.33,mid+190)}
      if(biome===2||biome===7)glow(mid,242,137+sin(8*t)*6,'#ff7e365e');
      if(biome===7)withPose(mid,153,.84+.04*sin(t*4)+.11*sin(t*.8),1,1,()=>{
        path('M0 -56 L5 8 H-5Z','#c33d28',2,ink);oval(0,0,6,6,'#ffc57b',3,ink)
      });
      if(biome===3)for(const side of [-1,1])for(let i=0;i<4;i++){
        withPose(mid+side*(66+143*i),[97,96,41,3][i],sin(t*1.5+side+i)*.14,.82,.82,()=>{
          path('M0 -3 V77',null,3,ink);
          glow(0,58,89,'#ffa55596');
          path('M-14 33 L-23 43 V73 L-13 81 H13 L23 73 V43 L14 33Z','#ff8d58',3,ink);
          path('M-12 37 L-16 47 V69 L-11 77 H11 L16 69 V47 L12 37Z','#ffe190');
          path('M-15 33 H15 M-15 81 H15 M0 85 V98',null,5,ink)
        })
      }
      if(biome===6)glow(mid,175,106+sin(2*t)*10,'#a5ffffa3','#76fcff00');
      for(let i=0;i<30;i++){
        const p=(i*.681+t*(.056+.019*sin(i*4)))%1,x=(W*i*.2823+sin(p*TAU+i)*28+45)%W,y=320-p*230;
        c.globalAlpha=(.6+.36*sin(i*87+2*t))*sin(PI*p);
        if(i%3===0)glow(x,y,9,tone+'91',tone+'00');
        oval(x,y,biome===1?3.1:1.6,biome===7?3.5:1.6,tone)
      }
      c.globalAlpha=1
    }
    function pulse(x,y,p,k,color,heal=false){
      if(p<0||p>=1)return;
      withPose(x,y,0,k,k,()=>{
        c.globalAlpha=sin(PI*Math.sqrt(p));
        glow(0,-82,141,color+'68',color+'00');
        for(let i=0;i<2;i++)oval(0,-10-i*125*p,72+p*31,14,color+'21',3.1,color);
        for(let i=0;i<10;i++){
          const a=i*2.4,k=.5+.46*abs(cos(3.7*i));
          withPose(84*sin(a+p),-19-p*(124+76*cos(a)),0,k,k,()=>{
            path(heal?'M-4 -14 H4 V-4 H14 V4 H4 V14 H-4 V4 H-14 V-4 H-4Z':'M-8 0 L0 -17 L8 0 L0 17Z','#fffce6',2,color)
          })
        }
      })
    }
    function castFx(kind,p,x,y,k){
      if(p<0||p>=1)return;
      withPose(x,y,0,k,k,()=>{
        c.globalAlpha=sin(PI*Math.sqrt(p));
        if(kind==='jam'){
          for(let i=0;i<3;i++)oval(0,0,59+i*18+p*18,59+i*18+p*18,'#7ce7ff13',2,'#9fedfc');
          for(let i=0;i<4;i++)withPose(0,0,PI*i/2-.72*(1-p),1,1,()=>{
            path('M-18 -92 L0 -62 L18 -92 L0 -83Z','#f8f6ed',2,'#152758')
          });
          withPose(0,0,-3*p,1,1,()=>path('M0 -42 V0 L28 12',null,7,'#e0f7ff'))
        }else if(kind==='tide'){
          withPose(0,85,0,1.05,.34+sin(PI*p)*.8,()=>{
            path('M-128 0 Q-93 -18 -78 -89 Q-50 -199 54 -167 Q-48 -123 23 -70 Q92 -27 116 -8Z','#1398bfc4',4,'#7ffff7');
            path('M-100 -20 Q-73 -49 -60 -93 Q-32 -151 8 -153 Q-59 -76 51 -35 Q-24 -50 -43 -81 Q-56 -46 -100 -20Z','#b5faf7')
          });
          for(let i=0;i<12;i++)oval(sin(5*i)*(88+26*p),79-(p-p*p*.6)*(230+158*cos(i)),3,7,'#c7ffff',0,ink,i)
        }else{
          glow(0,0,130,'#74effb8b','#78faff00');
          for(let i=0;i<3;i++)withPose(0,0,(i-1)*.39,1,1,()=>{
            path('M15 -330 L-28 -124 L-1 -100 L-28 -41 L-6 -49 L-16 73 L35 -81 L8 -71 L30 -135 L2 -148Z','#66cafa',3,'#074c8b');
            path('M15 -299 L-15 -127 L7 -105 L-15 -55 L6 -64 L-10 49 L24 -76 L2 -67 L22 -133 L-9 -142Z','#f4ffff')
          })
        }
      })
    }
    function fragments(x,y,p,k,color){
      if(p<=0||p>=1)return;
      withPose(x,y,0,k,k,()=>{
        c.globalAlpha=1-p;
        oval(0,0,57+p*105,9+p*20,color+'24',3,color);
        for(let i=0;i<20;i++){
          const a=i*2.4,r=35+130*p*(.52+sin(i*1.7)*.46),size=(1.3-p)*(.57+.49*sin(i+.42));
          withPose(r*cos(a),-43+49*sin(a)-321*p*(.74+.3*cos(i*4))+138*p*p,a+4*p,size,size,()=>{
            path('M-8 0 L0 -15 L8 0 L0 15Z',i%4?color:'#fff8ce',2,'#fffdf2')
          })
        }
      })
    }
    function seal(x,y,k,t,color){
      withPose(x,y,.18*t,k,k,()=>{
        oval(0,0,123,123,color+'17',3,color+'ce');
        oval(0,0,102,102,null,2,color+'a8');
        for(let i=0;i<12;i++)withPose(0,0,i*PI/6,1,i%3?.91:1,()=>{
          path('M-8 -116 L0 -145 L8 -116 L0 -98Z',i%3?color:'#fff4c2',2,ink)
        })
      })
    }
    function title(p,show,color){
      const x=.376*W, y=W<625?252:213,k=Math.min(1,W/844);
      withPose(x-(1-smooth(clamp(p*3)))*66*k,y,0,k,k,()=>{
        c.globalAlpha=smooth(clamp(p*4))*smooth(clamp((1-p)*4));
        const wash=c.createLinearGradient(-340,0,240,0);
        for(const [at,tone] of [[0,'#16132400'],[.33,'#161324e8'],[.73,'#161324ea'],[1,'#16132400']])wash.addColorStop(at,tone);
        rect(-340,-82,580,164,wash);
        c.textAlign='center';c.textBaseline='middle';
        c.font='bold 19px "Microsoft YaHei", sans-serif';
        c.fillStyle=color;c.fillText(show.caption,0,-43);
        c.font='bold 51px "STKaiti","KaiTi","Microsoft YaHei", serif';
        c.fillStyle='#fff4d3';c.fillText(show.name,0,13,326);
        for(let side of [-1,1])withPose(0,0,0,side,1,()=>{
          path('M74 -46 H157 L175 -49 L158 -43 H74Z M0 57 H169 L184 59 H0Z',color);
          path('M126 58 L136 52 L146 58 L136 64Z',color)
        })
      })
    }
    const reduced=()=>window.FogArt?.reduced?.()??window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
    let cinema=null,prior=[],deaths=[];
    // 署名：Codex（OpenAI）｜2026-12-25｜深海首领在无 WebGL 时的矢量剪影与独立动画。
    function depthPortrait(kind,t,a,f){
      const brass='#efa746',gold='#ffe5a0',teal='#6bfff3',steel='#534661';
      if(kind==='furnaceLord'){
        for(const d of [-1,1])withPose(d*48,-117,0,d,1,()=>{
          rect(-27,21,55,81,steel);path('M-31 78H29L40 111H-39Z',ink,4);
          path('M-28 -51L-18 -119H19L21 -61Z',steel,4);
          oval(0,-119,22,8,'#ff6c17',5,brass);
          for(let j=0;j<4;j++){
            const rise=(t*1.5+j/4)%1;
            oval(9*sin(j+t*3),-119-rise*54,5*(1-rise),8*(1-rise),gold)
          }
          withPose(34,-43,.18+d*a,1,1,()=>{
            path('M-26 -15H26V87H-26Z',steel,5);
            oval(0,0,42,33,'#b1422d',5);
            path('M-36 39H36L48 107H-48Z','#49506a',5);
            rect(-41,72,82,10,'#ff8023')
          })
        });
        path('M-55 -178H58L79 -51H-74Z',steel,6);
        oval(0,-191,57,46,ink,5);oval(0,-212,62,29,'#af412e',5);rect(-63,-202,126,7,brass);
        path('M-42 -188L-11 -176L-11 -166L-37 -173Z M42 -188L11 -176L11 -166L37 -173Z',gold);
        glow(0,-102,83,'#ff7a32ac','#ff322000');
        oval(0,-102,43,43,'#fe641c',5,brass);
        path('M-22 -137V-67 M22 -137V-67',null,6);
        path('M0 -133L10 -102L0 -71L-10 -102Z',gold)
      }else if(kind==='clockmaker'){
        withPose(0,-137+.065*100*sin(t*2),0,1,1,()=>{
          oval(0,0,107,107,'#12234477',7,brass);
          for(let j=0;j<12;j++)withPose(0,0,j*PI/6+t*.2,1,1,()=>rect(-4,-116,8,19,gold));
          withPose(0,44,sin(t*3)*.66,1,1,()=>{rect(-2,0,4,71,brass);oval(0,69,13,16,teal,4)});
          path('M-40 -44L-95 55L0 36L96 55L42 -44Z','#21627d',6);
          oval(0,-64,42,42,ink,4);path('M-34 -92L-39 -126H36L32 -92Z','#584073',5);rect(-55,-95,110,8,brass);
          for(const d of [-1,1])oval(17*d,-62,9,13,teal,3,brass);
          oval(0,8,47,47,ink,6,gold);
          withPose(0,8,t*.8,1,1,()=>rect(-3,-42,6,46,teal));
          withPose(0,8,t*.23,1,1,()=>rect(-5,-32,10,34,'#ff6a35'));
          oval(0,8,6,6,gold)
        })
      }else{
        withPose(0,-96+8*sin(t*2),-.04+.12*a,1,1,()=>{
          withPose(75,-17,.27*sin(t*3),1,1,()=>path('M-34 11Q44 10 74 -48Q40 -41 14 -79Q61 -81 78 -67Q89 -95 123 -93Q123 -58 95 -42Q78 32 -27 47Z','#277794',5));
          oval(-15,0,119,78,'#28769b',6);
          path('M-132 5Q-55 17 61 0Q65 66 -8 75Q-101 77 -132 5Z','#f9dcaf',5);
          oval(-69,-18,17,17,ink);oval(-75,-22,8,8,gold);
          for(let j=0;j<4;j++)oval(j*23-30,-32-j*4,4,5,teal);
          withPose(22,9,.28*sin(t*3),1,1,()=>path('M0 -5Q44 4 61 63Q-5 53 -18 5Z','#376190',5));
          oval(8,-73,44,9,'#3fbbad',4);
          path('M-10 -75L-4 -126H18L26 -75Z',gold,4);
          rect(-5,-126,25,16,'#ff913a');path('M-18 -128L9 -149L33 -128Z','#ed6148',3);
          glow(8,-114,46,'#ffdd7999','#ffdd7900');
          for(let j=0;j<5;j++){
            const v=(t+j*.2)%1;oval(-52-58*v,-75-222*v*(1-v),6,7,teal)
          }
        })
      }
    }
    function begin(b,name,fresh=true){
      events.length=0;deaths=[];prior=b.foes.map(f=>f.hp>0);cinema=null;
      const gate=b.enemy==='boss',end=b.enemy==='hawks',sea=window.FogDeep?.roster[b.enemy];
      if(!fresh||b.over||reduced()||!(gate||end||sea||/^L0[1-8]$/.test(b.enemy)))return 0;
      const caption=gate?'第一道闸':end?'第二道闸':sea?.caption||'群系领主';
      cinema={kind:'intro',name:name||b.enemy,caption,time:performance.now()*.001,ms:1700};
      return cinema.ms
    }
    function finish(over){
      if(reduced()){skip();return 0}
      cinema={kind:over==='win'?'win':'lose',time:performance.now()*.001,ms:1250};
      return cinema.ms
    }
    function skip(){
      cinema=null;events.length=0;deaths=[]
    }
    function hit(kind,index=0,data={}){
      const ix=Number(index)||0;
      const targets=kind==='tide'?prior.flatMap((alive,i)=>alive?[i]:[]):[ix];
      if(data.sideTarget>=0&&data.sideAmount&&!targets.includes(data.sideTarget))targets.push(data.sideTarget);
      const effect=data.move?.effect;
      if(kind==='hurt'&&data.loss===0)kind='absorb';
      events.push({kind,spell:!!data.spell,index:ix,targets:targets.length?targets:[ix],effect,patient:data.move?.healTarget??ix,
        loss:data.loss,blocked:data.blocked,time:performance.now()*.001});
      if(events.length>20)events.shift()
    }
    // 署名：Codex（OpenAI）｜2026-12-25｜沿用战斗舞台和打击特效，合成实际角色、怪物与牵丝。
    function draw(t,state) {
      const width=canvas.clientWidth, height=canvas.clientHeight;
      if(!width || !height)return;
      const dpr=Math.min(2,window.devicePixelRatio||1,2800/width,1300/height);
      const cw=Math.max(1,Math.round(width*dpr)), ch=Math.max(1,Math.round(height*dpr));
      const biome=tones[state.biome]?state.biome:0;
      if(canvas.width!==cw || canvas.height!==ch || lastBiome!==biome) {
        canvas.width=cw; canvas.height=ch;
        s=ch/400; W=cw/s;
        bake(biome);lastBiome=biome;
      }
      const dual=state.enemy==='hawks',living=state.live||[true,true,true];
      const kinds=state.kinds?.length?state.kinds:(dual?['hawks','hawks']:[state.enemy]);
      const count=kinds.length,party=!dual&&count>1;
      const quiet=reduced(),tone=tones[biome];
      const progress=cinema?clamp((t-cinema.time)*1000/cinema.ms):0;
      const intro=cinema?.kind==='intro'&&progress<1,win=cinema?.kind==='win',loss=cinema?.kind==='lose';
      const rise=intro?1-smooth(clamp(progress*3.5)):0;
      const salute=win?smooth(clamp((progress-.25)*2.4)):0;
      const fall=loss?smooth(clamp((progress-.15)*1.8)):0;
      // 以显示过的存活状态检测击杀，包含反伤与同时击杀。接续存档时从当前存活状态开始。
      const dying=kinds.map((_,i)=>{
        if(living[i])deaths[i]=null;
        else if(prior[i]&&!quiet)deaths[i]=t;
        prior[i]=!!living[i];
        return living[i]?0:deaths[i]==null?1:clamp((t-deaths[i]-.12)/.76)
      });
      const rage=dual&&living.filter(Boolean).length===1;
      const k=Math.min(1.06,W/(party?1050:875)),feet=354;
      const X=W*(party?.19:.258);
      const gap=Math.min(W*.106,136);
      // 阵亡时保留空位，其他目标的锁定标记、血条序号和弹道不会发生错位。
      const enemyX=i=>party?W*(count===3?.473+i*.205:.567+i*.266):W*.739+(dual?(i===1?gap:-gap):0);
      const groundY=i=>feet+(party?(i===1?-23:0):dual?(i?-5:1):-2);
      const enemySize=i=>{
        if(dual)return (rage?1.05:.86)*Math.min(k,W/1020);
        if(!party)return k*(window.FogDeep?.is(state.enemy)?1.12:1);
        const body=kinds[i]==='crab'?356:280;
        const spacing=W*(count===3?.207:.253);
        return Math.min(k*(count===3?.8:.9),spacing/body)
      };
      let strike=0, injury=0, flash=0,cast=0;
      const enemyStrike=Array(count).fill(0),enemyHurt=Array(count).fill(0);
      for(let i=events.length-1;i>=0;i--) {
        const e=events[i], dt=t-e.time, ix=e.index;
        const duration=quiet?.28:e.kind==='heal'||e.kind==='tide'?.72:.56;
        if(dt>duration || dt<-.2 || ix>=count){events.splice(i,1); continue;}
        const p=e.p=clamp(dt/duration);
        if(quiet)continue;
        const jab=sin(PI*clamp(p*1.39))**2;
        const knock=sin(PI*clamp((p-.23)*1.95));
        if(e.kind==='attack'||e.kind==='skill'||e.kind==='tide'){
          strike=Math.max(strike,jab);
          for(const j of e.targets)if(j<count)enemyHurt[j]=Math.max(enemyHurt[j],knock)
        }
        if(e.kind==='burn'||e.kind==='summon')for(const j of e.targets)if(j<count)enemyHurt[j]=Math.max(enemyHurt[j],knock);
        if(['shield','heal','jam'].includes(e.kind))cast=Math.max(cast,jab);
        if(e.kind==='enemy'){
          enemyStrike[ix]=Math.max(enemyStrike[ix]||0,jab);
          if(e.loss>0||(e.loss==null&&!state.shield&&!e.effect))injury=Math.max(injury,knock);
          if(e.blocked>0)flash=Math.max(flash,knock)
        }
        if(e.kind==='hurt') injury=Math.max(injury,sin(PI*clamp(p*1.62)));
        if(e.kind==='shield')flash=Math.max(flash,1-p);
      }
      c.setTransform(1,0,0,1,0,0);
      c.drawImage(plate,0,0);
      c.setTransform(s,0,0,s,0,0);
      c.lineJoin='round';c.lineCap='round';
      atmosphere(quiet?0:t,biome);
      if(intro){
        const a=smooth(clamp((1-progress)*4));
        c.save();c.globalAlpha=a;
        rect(0,0,W,400,'#120f2bb0');
        glow(W*.73,feet-106*k,260*k,tone+'a1',tone+'00');
        seal(W*.73,feet-117*k,k*(1.03+.34*rise),progress*6,tone);
        c.restore()
      }
      if(salute){
        c.save();c.globalAlpha=salute;
        glow(X,feet-97*k,235*k,'#ffbd5387');seal(X,feet-107*k,k,progress*3,'#ffdf9b');
        c.restore()
      }
      const hx=X+k*(strike*52-injury*19);
      oval(hx,feet,95*k,11*k,'#2e1f3766');
      oval(hx,feet,68*k,7*k,'#21142774');
      const motion=[strike||injury||cast||fall||salute?{strike,hurt:injury,cast,fall,salute}:null,
        ...kinds.map((_,i)=>enemyStrike[i]||enemyHurt[i]||rise||dying[i]&&dying[i]<1?
          {strike:enemyStrike[i],hurt:enemyHurt[i],rise,fall:dying[i]}:null)];
      prepareLayer(t,{...state,motion});
      const hop=win?Math.max(0,sin(clamp((progress-.28)*2)*PI))*35:0;
      withPose(hx,feet-k*(strike*6+hop),-injury*.08-strike*.075+fall*.096,k,k,()=>{
        if(!paintLayer(c,state.job||'scout',0))hero(t,strike+salute*.56,injury+fall*.64)
      });
      const spider=kinds.indexOf('M03');
      if(spider>=0&&living[spider]){
        state.foes?.forEach((f,i)=>{
          if(!f.silk||i===spider||!living[i])return;
          c.save();
          c.beginPath();c.moveTo(enemyX(spider),groundY(spider)-80*k);
          c.quadraticCurveTo((enemyX(spider)+enemyX(i))/2,feet-20*k+6*sin(t*3),enemyX(i),groundY(i)-100*k);
          c.strokeStyle='#46ebdb56';c.lineWidth=7;c.stroke();
          c.strokeStyle='#a3fff0';c.lineWidth=2.6;c.stroke();c.restore()
        })
      }
      if((state.shield||flash>.01)&&!fall)guard(t,hx+98*k,feet-92*k,k*(1+flash*.1),flash);
      for(let i=0;i<count;i++) {
        const death=dying[i];
        if(death>=1)continue;
        const a=enemyStrike[i], hit=enemyHurt[i];
        const size=enemySize(i),ground=groundY(i);
        const x=enemyX(i)+size*(hit*23-a*49+death*39+(dual?(i?1:-1)*rise*210:0));
        const flicker=t+i*1.56;
        c.save();c.globalAlpha=1-smooth(clamp((death-.21)*1.88));
        oval(x,ground,size*(dual?78:123),13*size,'#2c193554');
        oval(x,ground,size*(dual?59:87),8*size,'#29193057');
        if(party&&living[i]&&state.target===i)oval(x,ground,size*115,16*size,'#ffc65735',Math.max(1.6,3*size),'#ffdf83');
        const lift=rise*(dual?224:state.enemy==='boss'?325:84)+hit*9+4*a+sin(death*PI)*29;
        withPose(x,ground-size*lift,hit*.07+death*.46+(dual?rise*.36:0),size,size,()=>{
          if(paintLayer(c,kinds[i],i+1))return;
          if(window.FogDeep?.is(kinds[i])){depthPortrait(kinds[i],quiet?0:flicker,a,state.foes?.[i]);return}
          switch(kinds[i]||state.enemy) {
            case 'boss': withPose(6,0,0,1.04,1.04,()=>crab(flicker,a,true));break;
            case 'crab': withPose(7,0,0,.95,.95,()=>crab(flicker,a,false));break;
            case 'moth':moth(flicker,a);break;
            case 'hawks':hawk(flicker,a,rage,i);break;
            default:moss(flicker,a);break;
          }
        });
        c.restore();
        if(death)fragments(x,ground,death,size,tone);
        if(intro)fragments(x,ground,clamp((progress-.23)*2.8),size,tone);
        if(count>1 && living[i]&&state.target===i&&!intro) {
          withPose(x,ground+9+sin(t*6)*2,0,1,1,()=>{
            path('M-20 9 L0 -3 L20 9 L0 5Z','#ffdc7c',2.8);
            path('M-9 13 L0 9 L9 13 L0 18Z','#fff4a3',2.5);
          });
        }
      }
      if(intro)title(progress,cinema,tone);
      if(win)fragments(hx,feet,clamp((progress-.25)*1.45),k,'#ffe998');
      if(loss){
        rect(0,0,W,400,'rgba(30,23,58,'+fall*.32+')');
        rect(0,400-fall*198,W,202,grad('#332e5200','#190e28ce',400-fall*198,400));
        fragments(hx,feet,clamp((progress-.26)*1.45),k,'#9dcade')
      }
      for(const e of events)for(const j of e.targets){
        if(e.spell)continue;
        if(j>=count)continue;
        const x=enemyX(j),y=feet-95*k,size=enemySize(j),p=e.p;
        const iy=groundY(j)-(kinds[j]==='moth'?117:94)*size;
        if(quiet){
          const self=['heal','hurt','shield','absorb'].includes(e.kind)||e.kind==='enemy'&&!e.effect;
          c.save();c.globalAlpha=1-p;
          oval(self?hx:x,self?feet:groundY(j),105*(self?k:size),16,'#ffeec735',3,
            e.kind==='heal'?'#63ffab':e.kind==='hurt'||e.loss?'#ff9385':'#ffdf95');
          c.restore();continue
        }
        switch(e.kind){
          case 'attack':
          case 'tide':
          case 'skill':
            streak(t,p,X+88*k,x,y,e.kind!=='attack',size,iy);
            if(e.kind!=='attack')castFx(e.kind,(p-.16)*1.2,x,iy,size);
            break;
          case 'enemy':
            if(e.effect==='heal'&&e.patient<count)pulse(enemyX(e.patient),groundY(e.patient),p,enemySize(e.patient),'#84ffc3',true);
            else if(e.effect==='armor'||e.effect==='special')pulse(x,groundY(j),p,size,e.effect==='armor'?'#ffce71':tone);
            else if(e.effect==='siphon')streak(t,p,hx,x,y,true,size,iy);
            else streak(t,p,x-32*size,e.blocked?hx+110*k:hx,iy,false,k,y);
            break;
          case 'burn':case 'summon':pulse(x,iy,p,size,e.kind==='burn'?'#ff9645':'#8ce4fc');break;
          case 'jam':castFx('jam',p,x,iy,size);break;
          case 'absorb':pulse(hx,feet,p,k,'#99edff');break;
          case 'heal':pulse(hx,feet,p,k,'#84ffc3',true);break;
          case 'shield':pulse(hx,feet,p,k,'#6beaff');break;
          case 'hurt':impact(hx,y,p,'#ff6360',k);break;
        }
      }
      if(injury>.01) {
        c.globalAlpha=injury*.25;
        const g=c.createLinearGradient(0,0,W,0);
        g.addColorStop(0,'#ff3943');g.addColorStop(.33,'#ff394300');
        g.addColorStop(.8,'#ff394300');g.addColorStop(1,'#ff3943');
        rect(0,0,W,400,g);c.globalAlpha=1;
      }
    }
    return {draw,hit,begin,finish,skip,park};
  };
})();

// 署名：Codex（OpenAI）｜2026-12-27｜接入既有法术的自由栏显示与反馈。
// 署名：Codex（OpenAI）｜2026-12-26｜十系独立法术图标、投射轨迹、群攻、召唤及护身演出。特效只读取施放快照。
(function(root){
 'use strict';
 const styles={
   // 光色、轮廓色、中心高光、图标。统一留出两像素边距。
   fire:['#ff973c','#dc3927','#fff4a5','M12 2C14 7 6 8 9 13Q12 12 13 9C19 12 19 17 14 21Q22 19 20 11C19 8 16 5 12 2ZM9 21Q2 19 4 12L7 8Q6 12 9 13M9 21Q8 18 12 15Q14 18 12 21Z'],
   ice:['#94f4ff','#338ed5','#e9feff','M12 2V22M3.3 7L20.7 17M3.3 17L20.7 7M9 4L12 7L15 4M9 20L12 17L15 20M4 11L7.7 9.5L7.3 5.5M16.7 18.5L16.3 14.5L20 13M4 13L7.7 14.5L7.3 18.5M16.7 5.5L16.3 9.5L20 11'],
   storm:['#cfafff','#7756ea','#fffac5','M13 2L5 13H11L9 22L20 9H13L16 2ZM3 8L6 4M19 19L22 15'],
   stone:['#ffcb84','#b65e38','#fff7cb','M2 18L7 6L14 3L20 9L22 18L15 21L7 20ZM7 6L10 12L20 9M10 12L7 20M15 21L14 16L17 13'],
   tide:['#64ddfc','#236cd2','#e1ffff','M2 16C5 15 8 4 14 4Q20 4 21 11C17 6 11 10 15 14Q17 16 22 14M3 20Q7 17 11 19T21 19M7 15Q9 12 11 12'],
   leaf:['#91eb88','#339066','#edffd5','M6 18Q1 12 8 7Q14 5 21 3Q21 20 9 19M3 22L17 8M10 15V10M13 12H17'],
   light:['#ffe28a','#e2902a','#fffce9','M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5ZM5 5L7 7M17 17L19 19M19 5L17 7M7 17L5 19'],
   shadow:['#d1acff','#753eae','#f6e5ff','M13 2A10 10 0 1 0 22 15A8 8 0 0 1 13 2ZM18 3L19 6L22 7L19 8L18 11L17 8L14 7L17 6Z'],
   steel:['#c0deff','#68809c','#ffffff','M3 21L8 16M4 12L12 20M7 14L17 3L22 2L21 7L10 17M12 12L18 6M2 19L5 22'],
   time:['#97ffdd','#189b9f','#fff6c2','M4 3H20M4 21H20M6 3C6 9 9 10 12 12C15 14 18 15 18 21M18 3C18 9 15 10 12 12C9 14 6 15 6 21M7 7H17M8 20L12 17L16 20']
 };
 const marks={
   aid:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
   shield:'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM12 6V18M8 10L12 6L16 10',
   summon:'M3 4L9 7H15L21 4L19 14L12 21L5 14ZM7 11L10 12M17 11L14 12M11 15H13L12 16Z'
 };
 const palette=s=>styles[s?.element]||styles.light;
 function icon(s){
   const [edge,base,,glyph]=palette(s),f=s?.fx||{};
   const path=f.summon?marks.summon:f.heal||f.regen?marks.aid:f.shield||f.ward?marks.shield:glyph;
   return '<svg class="spellIcon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" stroke="'+edge+'" fill="'+base+'" fill-opacity=".22"><path d="'+path+'"/></svg>'
 }
 const tau=Math.PI*2,{sin,cos}=Math,unit=t=>Math.min(1,Math.max(0,t));
 let layer,ctx,frameId=0;
 const queue=[];
 function line(points,w,color,fill=false){
   ctx.beginPath();ctx.moveTo(...points[0]);
   for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
   if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
   else{ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()}
 }
 function circle(x,y,r,color,w=0,aspect=1){
   ctx.beginPath();ctx.ellipse(x,y,r,r*aspect,0,0,tau);
   if(w){ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()}
   else{ctx.fillStyle=color;ctx.fill()}
 }
 function glow(x,y,r,c){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,c+'ca');g.addColorStop(.4,c+'78');g.addColorStop(1,c+'00');
   circle(x,y,r,g)
 }
 function at(x,y,k,angle,fn){
   ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(angle);
   fn();ctx.restore()
 }
 function shard(x,y,size,angle,edge,core){
   at(x,y,size,angle,()=>{
     line([[-1,0],[0,-.37],[1,0],[0,.37]],0,edge,true);
     line([[-.8,0],[0,-.25],[.9,0]],0,core,true)
   })
 }
 function ring(x,y,r,p,colors,n){
   const [edge,,core]=colors;
   circle(x,y,r,edge,2.5);
   circle(x,y,r*.89,edge+'ab',1.4);
   for(let i=0;i<n;i++){
     const a=p+tau*i/n;
     shard(x+r*cos(a),y+r*sin(a),r*.145,a,edge,core)
   }
 }
 function impact(p,colors,kind){
   const [edge,base,core]=colors,q=1-(1-p)**3;
   ctx.globalAlpha*=1-p;
   glow(0,0,70+45*q,edge);
   circle(0,0,22+78*q,edge,4-3*p);
   for(let i=0;i<12;i++){
     const a=i*2.4,r=15+(53+17*sin(i*1.3))*q;
     const x=cos(a)*r,y=sin(a)*r+(kind==='fire'?-56*p:35*p*p);
     if(kind==='fire'){
       circle(x,y,11-7*p,i%2?edge:base);circle(x,y,6-4*p,core)
     }else shard(x,y,16-10*p,a,edge,core)
   }
   circle(0,0,26*(1-p),core)
 }
 // 抛物线的切向决定箭尖朝向。拖尾与弹头共用同一条轨迹。
 function projectile(from,to,p,k,kind,colors){
   const [edge,base,core]=colors,dx=to.x-from.x,dy=to.y-from.y;
   const arc=(kind==='fire'?55:kind==='ice'?13:kind==='arrow'?28:36)*k;
   const point=t=>[from.x+dx*t,from.y+dy*t-4*arc*t*(1-t)];
   const [x,y]=point(p);
   for(let i=13;i>0;i--){
     const t=p-.018*i;
     if(t<=0)continue;
     line([point(t),point(t+.018)],k*(15-i)*1.8,base+'9a');
     line([point(t),point(t+.018)],k*(15-i),edge);
   }
   at(x,y,k,Math.atan2(dy-4*arc*(1-2*p),dx),()=>{
     glow(0,0,63,edge);
     if(kind==='arrow'){
       line([[-51,0],[10,0]],5,edge);
       line([[-51,0],[10,0]],2,core);
       line([[-59,-9],[-45,-9],[-35,0],[-45,9],[-59,9],[-49,0]],0,edge,true);
       line([[30,0],[3,13],[10,0],[3,-13]],0,core,true)
     }else if(kind==='ice'){
       shard(-4,0,52,0,edge,core);
       for(const sign of [-1,1])shard(-23,11*sign,21,-sign*.45,base,edge)
     }else if(kind==='fire'){
       for(let i=0;i<8;i++){
         const u=1-i/9;
         circle(-12*i,11*sin(i+10*p),20*u,base);
         circle(-11*i,9*sin(i+10*p),14*u,edge)
       }
       circle(0,0,24,edge);circle(3,-2,17,core);circle(7,-5,7,'#fff')
     }else if(kind==='shadow'){
       circle(0,0,21,'#271935');circle(0,0,21,edge,3);ring(0,0,28,p*3,colors,5)
     }else if(kind==='leaf'){
       for(let i=0;i<3;i++)shard(-11*i,(i-1)*15,24,(1-i)*.48,edge,core)
     }else{circle(0,0,18,edge);circle(3,-2,11,core)}
   })
 }
 function bolt(from,to,p,k,colors){
   const [edge,base,core]=colors,pts=[];
   const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)||1;
   for(let i=0;i<=14;i++){
     const t=i/14,jitter=(sin(8.1*i+p)*18+sin(4*i)*14)*k*sin(t*Math.PI);
     pts.push([from.x+dx*t+jitter*dy/d,from.y+dy*t-jitter*dx/d])
   }
   ctx.save();ctx.globalAlpha*=1-p;
   for(const [n,c] of [[23,base+'58'],[10,edge],[4,core]])line(pts,n*k,c);
   for(const i of [4,8]){
     const [x,y]=pts[i],a=i===4?-1:1;
     line([[x,y],[x+a*41*k,y+16*k],[x+a*29*k,y+27*k],[x+a*64*k,y+53*k]],2*k,edge)
   }
   ctx.restore()
 }
 function strike(from,to,t,k,s){
   const name=s.name||'',colors=palette(s),[edge,base,core]=colors;
   const kind=/陨石|流星/.test(name)?'meteor':/斩|剑舞|风刃|飞刃/.test(name)?'steel':
     /箭雨|暴风雪|松针雨|雪崩|墨雨/.test(name)?'rain':/龙卷|漩涡/.test(name)?'vortex':
     /射线|虹光炮|龙息/.test(name)?'beam':/穿林箭|破雾箭|火焰箭|鱼叉/.test(name)?'arrow':
     /重锚|舷炮/.test(name)?'shot':s.element;
   const p=unit((t-.34)/.66),q=unit(t/.34);
   if(kind==='meteor'){
     if(q<1){
       const start={x:to.x-158*k,y:-28*k};
       projectile(start,to,q,k*1.38,'fire',colors);
       if(name.includes('陨石')){
         const x=start.x+(to.x-start.x)*q,y=start.y+(to.y-start.y)*q-304*k*q*(1-q);
         at(x,y,k,q*3,()=>{
           line([[0,-26],[24,-13],[27,12],[9,28],[-22,16],[-25,-6]],0,base,true);
           line([[-15,-7],[2,-2],[-4,9],[18,6]],3,core)
         })
       }
     }
   }else if(kind==='rain'){
     at(to.x,to.y,k,0,()=>{
       ctx.globalAlpha*=1-p;
       for(let i=0;i<15;i++){
         const u=unit(t*1.8-i*.046);
         if(u>0&&u<1)shard(89*sin(i*17)+90*(u-1),300*u-235,25,1.28,edge,core)
       }
     })
   }else if(kind==='vortex'){
     at(to.x,to.y,k,0,()=>{
       ctx.globalAlpha*=sin(Math.PI*t);
       for(let i=0;i<8;i++){
         const r=33+i*10,y=78-i*26;
         ctx.beginPath();ctx.ellipse(0,y,r,18,-.18,t*11+i*.5,t*11+i*.5+4.7);
         ctx.strokeStyle=i%2?edge:core;ctx.lineWidth=4;ctx.stroke();
         circle(0,y,r,base+'58',0,.22)
       }
     })
   }else if(kind==='beam'){
     const ray=[[from.x,from.y],[from.x+(to.x-from.x)*q,from.y+(to.y-from.y)*q]];
     ctx.save();ctx.globalAlpha*=1-p;
     for(const [w,c] of [[38,base+'5d'],[19,edge],[8,core]])line(ray,k*w,c);
     ctx.restore()
   }else if(kind==='storm'){
     if(t>.18&&t<.74)bolt(from,to,(t-.18)/.56,k,colors)
   }else if(kind==='time'){
     at(to.x,to.y,k,0,()=>{
       ctx.globalAlpha*=sin(Math.PI*t);
       ring(0,0,78-12*p,t*.8,colors,12);
       line([[0,-48],[0,0],[29*cos(-4*q),29*sin(-4*q)]],5,core)
     })
   }else if(kind==='steel'){
     at(to.x,to.y,k,-.66,()=>{
       ctx.globalAlpha*=sin(Math.PI*t);
       const start=-128+221*p,end=-125+252*q;
       for(const [n,c] of [[29,base],[17,edge],[7,core]]){
         ctx.beginPath();ctx.moveTo(start,20);ctx.quadraticCurveTo((start+end)*.5,-58,end,0);
         ctx.strokeStyle=c;ctx.lineWidth=n;ctx.stroke()
       }
     })
   }else if(kind==='stone'){
     at(to.x,to.y,k,0,()=>{
       ctx.globalAlpha*=1-p;
       circle(0,88,114*q,edge,4,.23);
       for(let i=-1;i<=1;i++){
         const y=88-q*(176-40*Math.abs(i)),x=i*50;
         line([[x-27,88],[x-24,y+31],[x+i*17,y],[x+23,y+20],[x+25,88]],0,base,true);
         line([[x-27,88],[x-24,y+31],[x+i*17,y],[x-7,y+47]],0,edge,true);
         line([[x-24,y+31],[x+i*17,y],[x+23,y+20]],3,core)
       }
     })
   }else if(kind==='tide'){
     at(from.x+(to.x-from.x)*q,from.y+(to.y-from.y)*q,k,0,()=>{
       ctx.globalAlpha*=1-p;
       for(let i=0;i<3;i++){
         ctx.beginPath();ctx.moveTo(-118,85);
         ctx.bezierCurveTo(-38,54,-59,-108,70,-49);
         ctx.bezierCurveTo(4,-53,-16,53,97,85);
         ctx.fillStyle=[base,edge,core][i];ctx.fill();ctx.translate(6,9);ctx.scale(.87,.9)
       }
     })
   }else if(t<.34){
     projectile(from,to,q,k,kind,colors)
   }
   if(t>=.34&&kind!=='time')at(to.x,to.y,k,0,()=>impact(p,colors,kind))
 }
 function support(p,s){
   const colors=palette(s),[edge,base,core]=colors,f=s.fx||{};
   ctx.globalAlpha*=sin(Math.PI*p);
   glow(0,0,112,edge);
   circle(0,93,112,edge,3,.17);
   if(f.heal||f.regen){
     for(let i=0;i<7;i++){
       const x=sin(i*2.33)*71,y=91-195*((p+i/7)%1);
       line([[x-7,y],[x+7,y]],4,core);line([[x,y-7],[x,y+7]],4,core)
     }
     ring(0,0,65+21*p,p,colors,6)
   }
   if(f.shield||f.ward){
     const pts=[[48,-48],[90,-68],[132,-48],[126,12],[90,52],[54,12],[48,-48]];
     line(pts,0,base+'bc',true);line(pts,5,edge);line([[90,-46],[90,25]],5,core);
     line([[72,-23],[90,-46],[108,-23]],4,core);
     if(s.element==='leaf')for(const [x,y] of pts.slice(1,6))shard(x,y,19,Math.atan2(y,x-90),edge,core)
   }
   if(f.summon)at(91,-40-26*p,.84,0,()=>{
     ring(0,0,63,p*1.2,colors,8);
     if(s.name==='召唤巨鲸'){
       ctx.beginPath();ctx.moveTo(-42,8);
       ctx.bezierCurveTo(15,-72,78,-11,29,20);
       ctx.bezierCurveTo(-5,36,-29,14,-42,8);
       ctx.fillStyle=base;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke();
       line([[-31,5],[-57,-17],[-53,6],[-56,29]],0,edge,true);
       line([[-8,20],[-23,40],[10,22]],0,edge,true);
       circle(26,-3,5,core);return
     }
     if(s.name==='幽灵船'){
       line([[-50,12],[50,12],[27,31],[-29,31]],0,base,true);
       line([[-50,12],[50,12],[27,31],[-29,31],[-50,12]],3,edge);
       line([[2,12],[2,-48]],4,core);
       line([[7,-42],[7,6],[42,6]],0,edge,true);
       line([[-5,-31],[-5,6],[-36,6]],0,core,true);return
     }
     const face=[[-43,-47],[-14,-25],[14,-25],[43,-47],[33,9],[0,43],[-33,9],[-43,-47]];
     line(face,0,base,true);line(face,3,edge);
     for(const sign of [-1,1])shard(15*sign,0,10,-sign*.45,core,core);
     shard(0,16,6,1.57,core,edge)
   })
 }
 // 与 arena.js 的 400 高逻辑舞台一致。双隼有独立间距，死亡保留原索引。
 function paint(event,t,W,quiet){
   const {s,targets,n,dual,kinds}=event,f=s.fx||{};
   const party=!dual&&n>1,k=Math.min(1.06,W/(party?1050:875)),X=W*(party?.19:.258);
   const hero={x:X+80*k,y:354-95*k};
   function center(i){
     const gap=Math.min(W*.106,136);
     const x=party?W*(n===3?.473+i*.205:.567+i*.266):W*.739+(dual?(i===1?gap:-gap):0);
     const ground=354+(party?(i===1?-23:0):dual?(i?-5:1):-2);
     const size=dual?.86*Math.min(k,W/1020):!party?k:
       Math.min(k*(n===3?.8:.9),W*(n===3?.207:.253)/(kinds[i]==='crab'?356:280));
     return {x,y:ground-(kinds[i]==='moth'?117:94)*size,size}
   }
   const self=f.shield||f.ward||f.heal||f.regen||f.summon;
   const attack=f.hit||f.burn||f.strip||f.delay||f.splash||f.slow||f.all;
   if(quiet){
     const edge=palette(s)[0];
     ctx.globalAlpha=1-t;
     if(self)circle(X,350,95*k,edge,3,.18);
     if(attack)for(const i of targets)circle(center(i).x,350,88*center(i).size,edge,3,.18);
     ctx.globalAlpha=1;return
   }
   if(self)at(X,hero.y,k,0,()=>support(t,s));
   if(!attack)return;
   const repeat=Math.max(1,Math.min(4,f.hits||1));
   const span=1-.105*(repeat-1)-.065*(targets.length-1);
   for(const [j,index] of targets.entries()){
     const dest=center(index);
     for(let h=0;h<(j?1:repeat);h++){
       const p=(t-j*.065-h*.105)/span;
       if(p<=0||p>=1)continue;
       const to={x:dest.x,y:dest.y+sin(h*3.8)*dest.size*28};
       const from=s.element==='storm'?(j&&s.name?.includes('连锁')?center(targets[j-1]):{x:to.x+22*k,y:0}):hero;
       strike(from,to,p,dest.size*(h?.72:1),s)
     }
   }
 }
 function clear(){
   queue.length=0;
   if(frameId)root.cancelAnimationFrame(frameId);
   frameId=0;
   if(layer){layer.hidden=true;layer.width=1;layer.height=1}
 }
 function draw(now){
   frameId=0;
   const modal=document.getElementById('modal');
   if(document.hidden||!layer.isConnected||document.getElementById('combat')?.hidden||modal&&!modal.hidden)return clear();
   const width=layer.clientWidth,height=layer.clientHeight;
   if(!width||!height)return clear();
   const ratio=Math.min(root.devicePixelRatio||1,2,2400/width,1200/height);
   const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   const scale=h/400, W=w/scale;
   ctx.setTransform(scale,0,0,scale,0,0);
   ctx.clearRect(0,0,W,400);ctx.lineJoin='round';ctx.lineCap='round';
   const quiet=root.FogArt?.reduced?.()??root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
   for(let i=0;i<queue.length;){
     const e=queue[i],p=unit((now-e.start)/(quiet?220:e.duration));
     if(p>=1){queue.splice(i,1);continue}
     paint(e,p,W,quiet);i++
   }
   if(queue.length)frameId=root.requestAnimationFrame(draw);
   else clear()
 }
 function play(s,targetIndex,foeCount,foes=[],enemy){
   if(!s?.fx||!root.document||!root.requestAnimationFrame)return;
   const arena=document.getElementById('arena');
   if(!arena?.parentElement||document.hidden)return;
   if(!layer?.isConnected){
     layer=document.createElement('canvas');layer.id='spellOverlay';
     layer.setAttribute('aria-hidden','true');layer.style.pointerEvents='none';
     ctx=layer.getContext('2d');if(!ctx)return;
     arena.after(layer)
   }
   const n=Math.max(1,Math.min(3,foeCount||1));
   const targets=[targetIndex>=0&&targetIndex<n?targetIndex:0],f=s.fx;
   if(f.splash||f.all||f.slow)for(let i=0;i<n;i++){
     if(!targets.includes(i)&&(foes[i]?.hp??1)>0)targets.push(i)
   }
   const kinds=foes.map(e=>e.kind);
   layer.hidden=false;
   queue.push({s,targets,n,kinds,dual:enemy==='hawks'||kinds[0]==='hawks',start:performance.now(),
     duration:f.hits>1||targets.length>1||f.summon?750:590});
   if(queue.length>5)queue.shift();
   if(!frameId)frameId=root.requestAnimationFrame(draw)
 }
 root.FogSpellFX=Object.freeze({icon,play,clear});
})(typeof window==='undefined'?globalThis:window);
