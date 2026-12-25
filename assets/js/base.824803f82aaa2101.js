// 署名：Codex（OpenAI）｜2026-12-25｜零号哨站。可步行的手绘场地、实时勘探员、门光与火星、键鼠及触屏交互。
// 署名：Codex（OpenAI）｜2026-12-25｜篝火换人后即时切换哨站角色与动作。
window.createOutpost=function({icon,visit,keys,enabled,job}){
  const $=id=>document.getElementById(id),land=$('grounds'),frame=$('scoutFrame'),canvas=$('scout');
  const backdrop=$('outpost').cloneNode(false);
  backdrop.id='outpostBackdrop';backdrop.alt='';land.before(backdrop);
  const sites=[
    ['portal','雾境之门','gate',800,345,805,295,570,35,1030,365],
    ['forge','锻造工坊','sword',472,431,331,355,119,120,522,410],
    ['trial','试炼场','shield',1185,439,1302,359,1092,192,1521,433],
    ['fire','营地篝火','star',538,638,322,570,40,474,516,750],
    ['library','探险书屋','book',1090,650,1326,580,1150,465,1550,769]
  ].map(([id,title,symbol,x,y,tx,ty,x1,y1,x2,y2])=>({id,title,symbol,x,y,tx,ty,x1,y1,x2,y2}));
  const pos={x:800,y:736};
  const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.46);
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const tip=$('walkTip'),nearest=()=>sites.find(o=>dist(pos,o)<111);
  let path=[],goal=null,hover=null,angle=Math.PI,face=angle,lastNear,elapsed=0,moving=false;
  function signs(hasRun){
    sites[0].title=hasRun?'继续冒险':'进入雾区';
    $('sites').innerHTML=sites.map(o=>'<button class="station" data-act="station:'+o.id+'" aria-label="'+o.title+'" style="left:'+o.tx/16+'%;top:'+o.ty/9+'%"><kbd>E</kbd>'+icon(o.symbol)+'<span>'+o.title+'</span></button>').join('');
    $('touchSites').innerHTML=sites.map(o=>'<button class="action" data-act="station:'+o.id+'">'+icon(o.symbol)+o.title+'</button>').join('');
    for(const o of sites)o.label=land.querySelector('[data-act="station:'+o.id+'"]');
    lastNear=undefined;feedback(true)
  }
  function feedback(force=false){
    const near=nearest();
    if(!force&&near===lastNear)return;
    lastNear=near;
    for(const o of sites){
      const focus=o===near;
      o.label.classList.toggle('closeBy',focus);
      o.label.classList.toggle('destination',goal===o);
      if(focus)o.label.setAttribute('aria-keyshortcuts','E');else o.label.removeAttribute('aria-keyshortcuts')
    }
    tip.innerHTML=goal?'正在前往'+goal.title+'　·　方向键可接管':near?'<kbd>E</kbd> '+near.title:'<kbd>WASD</kbd> 移动　 <kbd>E</kbd> 互动　 <span>点击设施自动前往</span>'
  }
  // 地面向下收窄，给篝火、座椅、书桌和木栅栏留出阻挡区域。
  const bounds=y=>[
    316+clamp(428-y,0,40)*5+clamp((y-532)*1.85,0,220)+Math.max(y-728,0)*.64,
    1254-clamp(433-y,0,52)*4-clamp((y-484)*.73,0,140)-Math.max(y-720,0)*1.4
  ];
  function constrain(x,y){
    y=clamp(y,345,820);
    if(y<397&&Math.abs(x-800)>165)y=397;
    const [lo,hi]=bounds(y);
    return {x:clamp(x,lo,hi),y}
  }
  function clearLine(a,b){
    for(let k=1;k<24;k++){
      const x=a.x+(b.x-a.x)*k/24,y=a.y+(b.y-a.y)*k/24;
      const c=constrain(x,y);
      if(Math.abs(c.x-x)+Math.abs(c.y-y)>1)return false
    }return true
  }
  function cancel(){path=[];goal=null;feedback(true)}
  function arrive(o){
    cancel();keys.clear();face=Math.atan2(o.tx-pos.x,(o.ty-pos.y)*1.46);angle=face;visit(o.id)
  }
  function move(to,o){
    if(!enabled())return;
    if(o&&nearest()===o){arrive(o);return}
    goal=o||null;path=clearLine(pos,to)?[to]:[{x:800,y:480},to];feedback(true)
  }
  function go(id){
    const o=sites.find(o=>o.id===id);if(o)move(o,o)
  }
  function interact(){const o=nearest();if(o)arrive(o)}
  function locate(e){
    const rect=land.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*1600,y=(e.clientY-rect.top)/rect.height*900;
    return {x,y,site:sites.find(o=>x>=o.x1&&x<=o.x2&&y>=o.y1&&y<=o.y2)}
  }
  land.addEventListener('pointermove',e=>{
    if(!enabled())return;
    const s=locate(e).site;
    if(s!==hover){hover?.label.classList.remove('hovered');hover=s;s?.label.classList.add('hovered');land.style.cursor=s?'pointer':'crosshair'}
  });
  land.addEventListener('pointerleave',()=>{hover?.label.classList.remove('hovered');hover=null});
  land.addEventListener('pointerdown',e=>{
    if(!enabled()||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
    const {x,y,site}=locate(e);
    if(site)go(site.id);else move(constrain(x,y))
  });
  // 独立透明画布只渲染角色附近的画幅，避免全屏 WebGL 重绘。
  function model(){
    const T=window.THREE,gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    gl.setSize(300,300,false);gl.setClearColor(0,0);
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,46);
    let unit;
    const sun=new T.DirectionalLight(0xffebce,2.25),rim=new T.DirectionalLight(0x8bdfff,1.45);
    sun.position.set(-4,7,3);rim.position.set(2,4,-5);
    scene.add(sun,rim,new T.HemisphereLight(0xfff6ee,0x9f84b5,1.5));
    camera.position.set(0,7.6,12);camera.lookAt(0,1.18,0);
    let weight=0;
    return dt=>{
      weight+=(Number(moving)-weight)*Math.min(1,dt*16);
      const id=job();
      if(unit?.id!==id){
        if(unit)scene.remove(unit.body);
        unit=FogActors.actor(id,true,2.53);scene.add(unit.body);canvas.dataset.actor=id
      }
      unit.step(dt*(1+weight*.3),weight);unit.body.rotation.y=angle;
      gl.render(scene,camera)
    }
  }
  function simple(){
    const alt=document.createElement('canvas');alt.id='scout';canvas.replaceWith(alt);
    alt.width=alt.height=300;
    const c=alt.getContext('2d');
    function oval(x,y,w,h,col){
      c.fillStyle=col;c.strokeStyle='#341e33';c.lineWidth=3.5;
      c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();c.stroke()
    }
    return ()=>{
      c.clearRect(0,0,300,300);c.save();
      const step=moving?Math.sin(elapsed*14)*9:0,front=Math.cos(angle)>0,side=Math.sin(angle);
      c.translate(150,200-Math.abs(step)*.45);
      if(FogActors.portrait(c,job(),0,-50,167)){c.restore();return}
      for(const s of [-1,1])oval(17*s,13+s*step,13,14,'#8a472b');
      oval(0,-16,38,36,'#ffb523');oval(0,-40,47,17,'#178b90');
      if(!front){oval(-side*12,-12,25,24,'#97542a');oval(-side*12,-9,5,6,'#ffd669')}
      oval(0,-81,55,48,'#4c3040');
      if(front){oval(side*17,-66,41,29,'#ffcc8b');for(const s of [-1,1])oval(side*25+s*16,-67,3,6,'#311833')}
      for(let i=-2;i<=2;i++)oval(i*20,-110+Math.abs(i)*6,16,18,'#4c3040');
      c.restore()
    }
  }
  let draw;
  try{
    draw=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})?model():simple()
  }catch(e){console.warn('哨站使用兼容角色',e);draw=simple()}
  const fx=$('motes'),c=fx.getContext('2d');fx.width=1600;fx.height=900;
  const tau=Math.PI*2;
  function halo(x,y,r,tint){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function atmosphere(){
    const t=elapsed;c.clearRect(0,0,1600,900);
    c.globalCompositeOperation='lighter';
    halo(807,288,134+18*Math.sin(t*2),'#22edff46');halo(346,667,89+7*Math.cos(t*7),'#ff761078');
    for(let n=0;n<60;n++){
      const flame=n<19,a=flame?(t*.45+n*.618)%1:(t*.16+n*.618)%1;
      const x=flame?345+Math.sin(n*42)*22+a*17*Math.sin(t*2+n):805+Math.cos(a*tau+n)*((n*71)%153);
      const y=flame?673-a*111:319-a*249;
      c.globalAlpha=Math.sin(a*Math.PI)*.94;
      c.fillStyle=flame?'#ffd076':'#93fff2';c.beginPath();c.arc(x,y,1+n%3*.64,0,tau);c.fill()
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    if(path.length){
      const p=path.at(-1);
      c.strokeStyle='#fff8b0';c.lineWidth=4;c.beginPath();c.ellipse(p.x,p.y,20+3*Math.sin(t*6),11,0,0,tau);c.stroke()
    }
  }
  function frameTick(dt){
    dt=clamp(dt,0,.15);elapsed+=dt;
    const key=(a,b)=>Number(keys.has(a)||keys.has(b));
    const dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),dy=key('KeyS','ArrowDown')-key('KeyW','ArrowUp');
    const old={...pos},speed=430*dt;
    if(dx||dy){
      if(path.length)cancel();
      const length=Math.hypot(dx,dy);Object.assign(pos,constrain(pos.x+speed*dx/length,pos.y+speed*dy/length/1.46));
    }else if(path.length){
      const to=path[0],d=dist(to,pos),p=Math.min(1,speed/Math.max(.0001,d));
      pos.x+=(to.x-pos.x)*p;pos.y+=(to.y-pos.y)*p;
      if(d<=speed+.1)path.shift()
    }
    moving=dist(pos,old)>.001;
    if(moving)face=Math.atan2(pos.x-old.x,1.46*(pos.y-old.y));
    if(!path.length&&goal)arrive(goal);
    angle+=Math.atan2(Math.sin(face-angle),Math.cos(face-angle))*Math.min(1,dt*16);
    frame.style.left=pos.x/16+'%';frame.style.top=pos.y/9+'%';
    frame.style.setProperty('--unit',.90+(pos.y-345)/3600);
    feedback();atmosphere();draw(dt)
  }
  return {go,interact,cancel,signs,tick:frameTick}
};
