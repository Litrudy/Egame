// 署名：Codex（OpenAI）｜2026-12-25｜八座群系地标、地貌细节及机关外观。原创建模，沿用探索场景的轮廓与顶点着色。
(() => {
  'use strict';
  const names=Object.freeze(['听雨钟楼','双闸晒盐场','双口龙窑','四盏引灯廊','双帆引风站','双轨吊装场','三棱采光井','余压泵房']);
  const {PI,cos,sin,abs,hypot}=Math, half=PI/2, tau=2*PI, signs=[-1,1];
  const soot=0x30293f, iron=0x47405b, slate=0x6b6a80, wood=0x814437, beam=0xb7693e,
        oak=0xdb9755, copper=0xc46934, gold=0xf6b348, sun=0xffe68a, ivory=0xfff0c5,
        jade=0x1b746e, teal=0x2c9e91, mint=0x89f9d5, red=0xd74836, rust=0x9d4239;
  const prismColors=[0x56f6e3,0xffc355,0xd497fe];
  function FogLandmarks({g,p,box,cyl,rock,bake,disc,light,mat,sheer}){
    const cone=(a,c,x,y,z,w,h,d=w,l=.02,top=0,n=8)=>cyl(a,c,x,y,z,w,h,d,l,top,n);
    const gem=(a,c,x,y,z,w,h,d=w,l=.018,rz=0,ry=0,rx=0)=>p(a,'o',c,x,y,z,w,h,d,l,rz,ry,rx);
    const stud=(a,c,x,y,z,w,d=.08,l=.01,n=10)=>cyl(a,c,x,y,z,w,d,w,l,1,n,0,0,half);
    function bar(a,c,x,y,z,u,v,w,s,l=.01){
      const dx=u-x,dy=v-y,dz=w-z,flat=hypot(dx,dz);
      box(a,c,(x+u)/2,(y+v)/2,(z+w)/2,s,hypot(flat,dy),s,l,-Math.atan2(flat,dy),-Math.atan2(dz,dx));
    }
    // 把斜撑、拱石、檐口合成一批顶点；只有活动件保留转轴。
    function arc(a,c,x,y,z,r,thickness,depth,n,from=0,to=PI,accent=c){
      const step=(to-from)/n;
      for(let i=0;i<n;i++){
        const t=from+(i+.5)*step;
        box(a,i%2?accent:c,x+r*cos(t),y+r*sin(t),z,thickness,2*r*Math.tan(step*.5)+.013,depth,.012,t);
      }
    }
    function wheel(a,c,x,y,z,r,n=8){
      const b=g(a,x,y,z); b.scale.setScalar(r);
      arc(b,c,0,0,0,.91,.18,.19,n,0,tau);
      for(let j=0;j<n/2;j++)box(b,oak,0,0,0,.12,1.87,.12,.012,j*PI/(n/2));
      stud(b,iron,0,0,.06,.56,.22,.026);stud(b,gold,0,0,.2,.32,.115,.02,6);
    }
    function eave(a,x,y,z,w,d,h,c,trim,top=.48){
      // 四棱台截面沿 X、Z 对齐，檐边包铜。
      const q=Math.SQRT2;
      cone(a,trim,x,y,z,w*q,.11,d*q,.018,1,4);
      cone(a,c,x,y+.06+h/2,z,w*q,h,d*q,.025,top,4);
      for(const s of signs)for(const k of signs){
        bar(a,trim,x+s*w*.5,y+.07,z+k*d*.5,x+s*w*top*.5,y+h+.06,z+k*d*top*.5,.072,.007);
        box(a,trim,x+s*(w*.5+.07),y+.084,z+k*d*.5,.31,.095,.1,.014,.49*s);
      }
    }
    function flag(a,x,y,z,c){
      cyl(a,wood,x,y+.52,z,.065,1.1,.065,.012,1,6);
      gem(a,gold,x,y+1.09,z,.17,.24);
      box(a,c,x+.255,y+.79,z,.48,.31,.05,.013,-.085);
      for(const s of signs)box(a,c,x+.55,y+.76+s*.097,z+s*.023,.28,.104,.04,.008,.31*s);
      box(a,ivory,x+.16,y+.8,z+.029,.074,.32,.02,0,-.085);
    }
    function bell(a,x,y,z,size){
      const b=g(a,x,y,z);b.scale.setScalar(size);
      cyl(b,wood,0,-.11,0,.08,.24,.08,.01);
      cone(b,gold,0,-.31,0,.57,.31,.57,.019,.45);
      cone(b,copper,0,-.55,0,.65,.23,.65,.019,.88);
      cone(b,gold,0,-.697,0,.85,.16,.85,.023,.75);
      cyl(b,sun,0,-.769,0,.84,.055,.84,.01);
      stud(b,sun,0,-.48,.31,.13,.04,.006,6);
      rock(b,red,0,-.84,0,.22,.26,.22,.012);
      box(b,rust,0,-1.08,0,.05,.48,.05);
      gem(b,mint,0,-1.35,0,.16,.38,.16,.012);
      return b;
    }
    function lantern(a,x,y,z,size,lit){
      const b=g(a,x,y,z);b.scale.setScalar(size);
      cyl(b,wood,0,-.12,0,.047,.28,.047,.008);
      for(const s of signs){
        const h=-.79+s*.37;
        cone(b,lit?0xff8e3c:0x6c445e,0,h,0,s>0?.67:.42,.25,s>0?.67:.42,.015,s>0?.64:1.59);
        cyl(b,wood,0,h+.141*s,0,.45,.1,.45,.018);
        cyl(b,gold,0,h+.18*s,0,.47,.058,.47,.011);
      }
      cyl(b,lit?0xffdc61:0x70576a,0,-.79,0,.675,.5,.675,.019);
      for(const s of signs)box(b,lit?red:slate,s*.21,-.79,.257,.042,.55,.045);
      box(b,lit?ivory:soot,0,-.79,.325,.147,.147,.03,.005,PI/4);
      gem(b,red,0,-1.465,0,.16,.33,.16,.012);
      cone(b,red,0,-1.67,0,.18,.27,.18,.009,.35,6);
    }
    function direction(a,x,y,z,size){
      const b=g(a,x,y,z);b.scale.setScalar(size);
      // 布标尖端沿局部 -Z，北、东、南、西通过负 Y 角标定。
      box(b,gold,0,0,-.06,.105,.112,1.17,.016);
      for(const s of signs){
        box(b,ivory,s*.133,0,-.47,.133,.134,.51,.013,0,s*.65);
        box(b,red,s*.09,0,.43,.09,.3,.37,.011,0,s*.49);
      }
      gem(b,sun,0,.09,0,.17,.25,.17,.011);
    }
    // 用当前面的颜色和图形表示档位，零档为青圆。柱子每次旋转后把新档位转向镜头。
    function prism(a,x,y,z,size){
      const b=g(a,x,y,z);b.scale.setScalar(size);
      cone(b,iron,0,0,0,.88,.66,.88,.021,1,3);
      for(let j=0;j<3;j++){
        const face=g(b,0,0,0,-j*tau/3),c=prismColors[j];
        box(face,c,0,.006,.229,.685,.55,.038,.009);
        if(j===0)stud(face,soot,0,0,.26,.27,.04,.003,12);
        else box(face,soot,0,0,.26,.22,.22,.04,.004,PI/4);
        if(j===1){
          box(face,c,0,-.128,.288,.41,.192,.026);
          box(face,soot,0,-.057,.287,.306,.055,.03);
        }
      }
      cyl(b,gold,0,.36,0,.88,.06,.88,.009,1,3);
    }
    function device(a,type,kind){
      if(!['tree','lamp','lamp-off','valve','prism','mill'].includes(kind))return false;
      disc(a,iron,.04,.025,.02,1.69,1.37);
      cone(a,slate,0,.162,0,1.1,.274,1,.02,.8);
      cyl(a,gold,0,.33,0,.92,.094,.84,.012);
      if(kind==='valve'){
        cyl(a,iron,0,.73,0,.5,.85,.5,.02);
        stud(a,copper,0,1.03,.09,.65,.55,.023);
        wheel(a,red,0,1.03,.454,.63);
      }else if(kind==='prism'){
        prism(a,0,.84,0,1.34);
        gem(a,ivory,0,1.67,0,.46,.67);
      }else if(kind==='mill'){
        cyl(a,wood,0,1,0,.17,1.36,.17,.024);
        for(const y of [.58,1.45])cyl(a,gold,0,y,0,.3,.16,.3,.012);
        // 方向由场景读取实际风车档位。
        direction(a,0,1.72,0,1.88);
      }else{
        const woodType=kind==='tree';
        for(const s of signs)box(a,wood,s*.52,1,0,.137,1.85,.178,.021);
        box(a,beam,0,1.81,0,1.46,.18,.33,.018);
        eave(a,0,1.93,0,1.6,.79,.29,woodType?jade:0x53406e,gold);
        if(woodType)bell(a,0,1.78,.09,.92);else lantern(a,0,1.8,.09,.77,kind==='lamp');
      }
      return true;
    }
    function build(index){
      if(!Number.isInteger(index)||!names[index])throw new RangeError('无效地标群系编号');
      const root=g(),ground=g(root),a=g(root),motion=[],glows=[],surfaces=[];
      root.name=names[index];root.userData.biome=index;
      function joint(x,y,z,paint,animate){
        const part=g(root,x,y,z);
        paint(part);bake(part);
        motion.push((time,q)=>animate(part,time,q));
        return part;
      }
      function glow(parent,x,y,z,col,size,intensity){
        const s=light(parent,x,y,z,col,size);
        glows.push(s);motion.push((time,q)=>{s.material.opacity=intensity(time,q)});
      }
      const floor=[0x517b5c,0xc49264,0x964535,0x385663,0xb5894b,0x705360,0x555182,0x563540][index];
      const edge=[0x83aa5e,0xf2d48e,0xd77c50,0x527879,0xe5bc57,0xa37752,0x8172a5,0x994c39][index];
      disc(ground,floor,.04,.024,0,4.21,3.11);
      disc(ground,edge,-.13,.038,.055,3.87,2.89);
      disc(ground,soot,.18,.052,-.08,2.86,1.96);
      for(let j=0;j<13;j++){
        const t=tau*j/13,r=1+.102*cos(j*41);
        rock(ground,j%3===1?floor:edge,2.12*r*cos(t),.042,1.48*r*sin(t),.26+.08*(j%4),.1+.047*(j%3),.29+.05*(j%3),.006,0,t);
      }
      // 靠近时只有建筑主体淡出。低矮地貌始终留在地面。
      function reeds(color,tip){
        for(const s of signs)for(let j=0;j<7;j++){
          const x=s*(1.34+.14*j),z=.22+.49*cos(j*12.04),h=.36+.045*(j%3);
          gem(ground,color,x,h*.46,z,.14,h,.13,.005,.23*sin(j));
          if(j%2===1)gem(ground,tip,x,h,z,.15,.28,.12,.005,.23*sin(j));
        }
      }
      function planks(){
        for(let j=-5;j<=5;j++){
          const z=j*.229;
          box(ground,j%2?beam:wood,0,.085,z,3.98+.16*cos(j),.107,.222,.008);
          for(const s of signs)box(ground,iron,s*1.73,.145,z,.064,.014,.065);
        }
      }
      function smoke(x,y,z,fire){
        for(let j=0;j<3;j++)joint(x,y,z,b=>{
          p(b,'i',fire?[0xff872b,0xffdc71,0xf35323][j]:[0xa8a2ad,0xd4c3b0,0xf4cca3][j],0,0,0,.43,.39,.39);
        },(b,t,q)=>{
          const k=(t*(fire?.72:.46)+j/3)%1;
          b.position.set(x+k*(.27+.12*sin(t*3+j)),y+k*1.31,z+.09*sin(k*6+j));
          b.rotation.z=k*2+j;
          b.scale.setScalar(sin(k*PI)*(fire?.46:.96)*(q?.pressure>=3?1.33:1));
        });
      }
      if(index===0){
        reeds(0x378262,mint);
        // 三檐下的钟按独立钟轴摆动，木牌随实际回声进度露出。
        cone(a,iron,0,.26,0,2.41,.37,1.92,.029,.83);
        cone(a,wood,0,.61,0,2.06,.42,1.66,.02,.8);
        for(const s of signs)for(const k of signs){
          const x=s*.85,z=k*.45;
          box(a,wood,x,1.76,z,.235,2.52,.25,.025);
          box(a,gold,x,1.08,z,.3,.13,.3,.015);
          bar(a,beam,x,1.77,z,x+s*.49,2.54,z,.15,.012);
          bar(a,beam,x,2.12,z,x-s*.42,2.67,z,.14,.012);
        }
        box(a,beam,0,.87,0,2.75,.23,1.57,.018);
        box(a,wood,0,2.64,0,3.25,.24,1.47,.025);
        box(a,gold,0,2.63,.76,2.91,.066,.04,.006);
        for(let j=-1;j<=1;j++){
          // 背面的三层积水盘与落水管
          const panY=1.71-.33*j;
          cone(a,wood,j*.69,panY,-.752,.575,.237,.493,.016,1.39);
          cyl(a,0x72d6cd,j*.69,panY+.127,-.752,.679,.031,.561);
          cyl(a,copper,j*.69,panY*.5+.457,-.752,.101,panY-.894,.106,.009);
          joint(j*.99,2.56,.84,b=>bell(b,0,0,0,1.03-j*.105),(b,t,q)=>{
            b.rotation.z=(q?.step===j+2?.22:.11)*sin(t*2.32+j*1.64);
          });
          joint(j*.51,.85,.9,b=>{
            box(b,red,0,-.31,0,.285,.62,.078,.014);gem(b,sun,0,-.33,.054,.165,.32,.042,.006);
          },(b,t,q)=>{b.visible=(q?.step??3)>j+1;b.rotation.z=.07*cos(3*t+j)});
        }
        for(let i=0;i<3;i++){
          const h=2.8+.635*i,w=3.77-.82*i,d=2.33-.46*i;
          box(a,wood,0,h-.15,0,w*.62,.32,d*.64,.012);
          eave(a,0,h,0,w,d,.493,[jade,teal,0x47b28a][i],i===1?oak:gold,.48);
          for(const s of signs)gem(a,mint,s*(w*.5+.06),h-.175,d*.5,.105,.427,.105,.006);
        }
        cone(a,copper,0,4.763,0,.7,.29,.7,.019,.4);
        gem(a,sun,0,5.026,0,.31,.53);
        glow(root,0,2.03,1.11,0xffc74c,2.15,t=>.29+.06*sin(t*3));
      }else if(index===1){
        // 晒池有独立的灰岩堤岸和盐晶堆，两个压闸板按东西闸状态升降。
        for(const s of signs){
          const x=.63*s,key=s<0?'west':'east';
          box(ground,0xeec989,x,.076,.59,1.24,.107,2.16,.011);
          box(ground,0x46c6c9,x,.139,.59,1.09,.041,1.99);
          for(let i=0;i<3;i++)box(ground,0xafffeb,x+.21*sin(i+s),.163,.93+i*.262,.52-i*.09,.011,.047);
          for(let i=0;i<4;i++){
            const v=(1.45+i*.21)*s,z=.68+.28*cos(i*2),h=.68-.1*i;
            cone(ground,i%2?0xc0e6e1:0xf8fff4,v,.06+h/2,z,.8,h,.73,.012,.16,6);
          }
          const board=joint(x,.34,.56,b=>{
            for(let i=0;i<4;i++)box(b,i%2?jade:teal,0,.241*i,0,1.04,.231,.184,.012);
            for(const j of signs)box(b,gold,j*.337,.37,.123,.115,.99,.09,.012);
            bar(b,wood,0,.89,0,0,1.322,0,.081);
          },(b,t,q)=>{b.position.y=q?.gates?.[key]?1.05:.34});
          board.name=key;
          box(a,0xf2e8c9,x,1.04,.21,1.04,1.86,.42,.025);
          box(a,0x305776,x,.636,.45,.99,1.05,.057);
          box(a,0x305776,x,1.36,-.039,.818,.764,.084,.012);
          for(let j=0;j<4;j++)box(a,teal,x,.999+.177*j,-.097,.823,.103,.1,.011,0,0,.318);
          box(a,wood,x,.381,-.049,1.041,.158,.107,.013);
          bar(a,wood,s*1.21,1.2,-.31,s*1.84,2.13,-.31,.144);
        }
        for(const i of [-1,0,1]){
          box(a,wood,1.237*i,1.21,.26,.206,2.35,.72,.027);
          box(a,oak,1.237*i,.325,.26,.29,.26,.82,.017);
          box(a,gold,1.237*i,1.83,.26,.3,.15,.76,.013);
        }
        box(a,0x336384,0,2.18,.016,3.6,.29,1.57,.024);
        box(a,ivory,0,2.32,.016,3.45,.07,1.55,.011);
        // 条纹篷布与中心桅杆
        for(let i=-4;i<=4;i++)for(const s of signs){
          const x=i*.405,col=i%2?0xf4f0cc:0x2a90ab;
          box(a,col,x,2.636,s*.527,.406,.092,1.204,.008,0,0,s*.452);
          if(s===1)box(a,col,x,2.253,1.067,.4,.226,.103,.008);
        }
        cyl(a,beam,0,3.33,0,.116,.85,.116,.015);
        flag(a,0,3.37,-.01,red);
        joint(-1.57,1.334,.467,b=>{
          wheel(b,copper,0,0,0,.9,10);
          for(let j=0;j<10;j++){
            const t=j*tau/10;box(b,beam,.953*cos(t),.953*sin(t),-.1,.144,.286,.59,.01,t);
          }
        },(b,t)=>{b.rotation.z=-.54*t});
        for(const s of signs)stud(a,gold,s*.631,1.832,.76,.324,.174,.013);
        bar(a,wood,-1.574,1.334,.45,-1.574,1.334,-.466,.197);
        bar(a,beam,-1.574,1.334,-.466,-1.153,.391,-.466,.165);
        glow(root,.56,.34,1.26,mint,1.94,t=>.28+.077*sin(t*3));
      }else if(index===2){
        // 砖拱、双烟道和向前探出的龙首。选择一条路线后仅该窑口继续透火。
        box(a,rust,0,.993,-.04,2.42,1.72,1.548,.033);
        for(const s of signs){
          const x=s*.62,k=s<0?'west':'east',h=s<0?1.5:1.014;
          box(a,soot,x,.647,.763,.84,.949,.085,.008);
          stud(a,soot,x,1.03,.743,.844,.12,.008,12);
          arc(a,0xdd7543,x,1.015,.829,.492,.21,.34,7,0,PI,0xf8a44d);
          for(const i of signs)for(let j=0;j<3;j++)
            box(a,j%2?0xed974f:0xba5439,x+i*.495,.308+j*.285,.831,.206,.277,.34,.014);
          box(a,wood,x,.181,.842,1.197,.152,.56,.022);
          joint(x,.234,.901,b=>{
            for(let j=-1;j<=1;j++){
              gem(b,0xff5c15,j*.21,.39,0,.375,j?.66:1.12,.214,.014,j*.21);
              gem(b,0xffcf3f,j*.189,.241,.096,.24,j?.46:.75,.174,.004,j*.29);
            }
          },(b,t,q)=>{b.scale.y=q?.route&&q.route!==k?.036:.82+.09*sin(8*t+s)+.08*sin(13*t+s)});
          glow(root,x,.642,1.03,0xff7022,2.3,(t,q)=>q?.route&&q.route!==k?0:.48+.063*sin(8*t+s));
          rock(a,0xc65730,x,1.663,0,1.64,1.63,1.85,.022);
          cone(a,0xb3472d,x,2.253+h*.5,-.241,.89,h,.86,.03,.73);
          for(let j=0;j<3;j++)cyl(a,j===2?iron:0xef8a48,x,2.41+j*h*.386,-.241,.88-j*.04,.147,.839-j*.04,.014);
          cyl(a,soot,x,2.27+h,-.241,.47,.06,.47);
          smoke(x,2.33+h,-.241,true);
          for(let j=0;j<2;j++){
            const pot=g(ground,s*(1.529+j*.431),.07,.326-j*.403);
            pot.scale.setScalar(.978-j*.318);
            rock(pot,0xf0975a,0,.379,0,.743,.852,.744,.02);
            cyl(pot,0xd16137,0,.726,0,.513,.09,.514,.014);
            cyl(pot,soot,0,.775,0,.342,.03,.342);
          }
        }
        box(a,wood,0,1.726,.897,2.964,.252,.295,.021);
        for(let i=-3;i<=3;i++)box(a,gold,i*.433,1.728,1.058,.087,.278,.055,.009,-.102*i);
        rock(a,0xca5534,0,2.27,.68,1.64,1.103,1.229,.032);
        box(a,0xef8742,0,2.15,1.242,1.009,.362,.494,.026);
        for(const s of signs){
          gem(a,gold,s*.517,2.795,.62,.333,1.02,.263,.017,-s*.585);
          gem(a,sun,s*.413,2.461,1.116,.294,.22,.201,.017,s*.298);
          stud(a,soot,s*.246,2.181,1.501,.105,.05,.006);
          cone(a,ivory,s*.38,1.899,1.289,.018,.247,.018,.007,8,6);
          box(a,wood,s*.593,.835,-.859,.885,1.078,.143,.021);
          box(a,soot,s*.593,.844,-.946,.697,.842,.065,.014);
          for(let i=0;i<4;i++)box(a,0xe77535,s*.593,.591+i*.176,-.989,.572,.079,.04,.007);
          bar(a,copper,s*.593,1.346,-.85,s*.593,1.766,-.85,.151);
          box(a,oak,s*.593,.356,-.974,.891,.125,.183,.012);
        }
      }else if(index===3){
        disc(ground,0x327683,0,.063,.053,4.52,3.201);
        reeds(0x467966,0xe6a35a);
        for(const s of signs){
          for(let j=0;j<3;j++){
            const x=(.97+.47*j)*s,z=1.262-j*.202;
            disc(ground,j%2?0x3c906a:0x71a64e,x,.083+.015*j,z,.574,.47);
            if(!j)for(let n=0;n<5;n++)gem(ground,0xffb18d,x+.109*cos(n*tau/5),.168,z+.116*sin(n*tau/5),.132,.243,.127,.003);
          }
          for(const j of signs){
            box(a,wood,s*.941,1.521,j*.387,.212,2.886,.224,.023);
            box(a,slate,s*.941,.448,j*.387,.345,.627,.345,.018);
            bar(a,oak,s*.941,2.297,j*.387,s*1.82,2.947,j*.387,.127,.013);
          }
          box(a,beam,0,.63,s*.53,2.84,.144,.139,.014);
          box(a,red,0,2.837,s*.498,3.937,.22,.23,.02);
          for(let j=0;j<3;j++){
            box(a,wood,s*(1.216+j*.37),3.061+.11*j,.06,.505,.161,1.451,.012,.294*s);
            for(const k of signs)box(a,gold,s*(1.216+j*.37),3.176+.109*j,.476*k,.54,.08,.12,.009,.294*s);
          }
          gem(a,red,s*2.18,3.469,0,.427,.753,.489,.024,-s*.396);
        }
        box(a,wood,0,.281,0,2.914,.238,1.331,.02);
        for(let j=-3;j<=3;j++)box(a,oak,j*.381,.414,0,.349,.052,1.262,.01);
        eave(a,0,3.049,0,3.134,1.979,.722,0x36567a,0xe37d47,.528);
        eave(a,0,3.82,0,1.986,1.41,.526,0x308389,gold,.236);
        gem(a,sun,0,4.563,0,.231,.483);
        for(const s of signs)bar(a,wood,s*.941,2.572,-.395,s*1.657,2.878,-.407,.098,.012);
        box(a,wood,0,2.545,-.561,1.512,.445,.109,.018);
        for(let j=0;j<4;j++)gem(a,j%2?sun:mint,(j-1.5)*.326,2.55,-.623,.162,.267,.061,.008);
        for(let i=0;i<4;i++){
          const x=(i-1.5)*1.021;
          const lamp=joint(x,2.881,.879,b=>lantern(b,0,0,0,1.015,true),(b,t)=>{
            b.rotation.z=.072*sin(t*2.17-i*.625);b.rotation.x=.051*cos(t*1.79+i);
          });
          // 以暗罩覆盖熄灭的灯芯，保留同一摆动轴心。
          const cover=g(lamp);lantern(cover,0,0,0,1.015,false);bake(cover);
          motion.push((t,q)=>{
            cover.visible=q?.lit?.[i]===false;
            lamp.children[0].visible=!cover.visible;
          });
          glow(lamp,0,-.81,.36,0xff9835,2.28,(t,q)=>q?.lit?.[i]===false?0:.474+.08*sin(3*t+i));
        }
      }else if(index===4){
        reeds(0xb28a3a,0xffdc6b);
        for(const s of signs){
          const x=.602*s,z=.288*s,h=s===1?3.498:2.676,r=s===1?1.62:1.235;
          const b=g(a,x,0,z);
          cone(b,ivory,0,h*.5,0,1.389,h,1.389,.028,.657);
          for(const y of [.306,h*.57,h-.153]){
            const w=1.413-.437*y/h;
            cyl(b,y===.306?wood:beam,0,y,0,w,.159,w,.016);
          }
          for(let j=0;j<6;j++){
            const post=g(b,0,0,0,j*PI/3);
            bar(post,wood,0,.355,.591,0,h-.104,.419,.081,.007);
          }
          box(b,wood,0,.716,.633,.47,1.052,.099,.016);
          stud(b,gold,.141,.698,.694,.081,.04,.006);
          box(b,wood,0,1.108,-.581,.458,.672,.106,.013);
          for(const k of signs)box(b,sun,.097*k,1.11,-.653,.132,.443,.052,.008);
          box(b,red,0,1.484,-.594,.682,.094,.364,.012,0,0,-.148);
          cone(b,rust,0,h+.373,0,1.625,.944,1.627,.025,.062);
          cyl(b,red,0,h-.061,0,1.642,.114,1.642,.015);
          cyl(b,iron,0,h+1.093,0,.087,.631,.087,.011);
          joint(x,h+1.332,z,b=>direction(b,0,0,0,1.191),(b,t,q)=>{
            b.rotation.y=-(q?.dirs?.[s===1?1:0]??1)*half;
          });
          joint(x+s*.532,h-.29,z+.989,b=>{
            b.scale.setScalar(r);
            for(let i=0;i<4;i++){
              const arm=g(b);arm.rotation.z=i*half;
              box(arm,wood,0,.523,0,.055,1.093,.062,.011);
              box(arm,ivory,.116,.689,0,.217,.634,.043,.012,-.086);
              box(arm,red,.143,.895,.029,.211,.085,.029,.005,-.086);
              for(let j=0;j<3;j++)box(arm,oak,.093,.445+j*.133,.036,.201,.024,.014);
            }
            stud(b,iron,0,0,0,.413,.176,.012);stud(b,gold,0,0,.112,.215,.12);
          },(b,t)=>{b.rotation.z=s===1?.418-t*.768:.189+t*.911});
          bar(b,wood,0,h-.29,.356,s*.532,h-.29,.978,.202,.013);
        }
        glow(root,.605,1.271,1.075,0xffc968,1.31,t=>.224+.041*sin(t*2.01));
      }else if(index===5){
        planks();
        // 静止的龙门双轨与独立的小车、钢索和货钩。实际货箱进度控制小车靠泊方向。
        for(const s of signs){
          const x=s*.966;
          for(const j of signs){
            box(a,iron,x,.275,j*.47,.583,.245,.529,.026);
            bar(a,j<0?0xab4939:0xe66f38,x,.331,j*.47,x*1.357,3.031,j*.255,.219,.016);
            bar(a,gold,x,.763,j*.438,x*1.53,2.908,-j*.211,.126,.01);
            box(a,soot,x*1.34,3.157,j*.387,.973,.269,.22,.02);
            box(ground,iron,x+j*.24,.178,.009,.09,.084,2.442,.008);
          }
          box(a,iron,x*1.063,1.046,0,.462,.29,1.236,.017);
          for(let j=0;j<3;j++)box(a,gold,x*1.063+.137*(j-1),1.04,.626,.081,.291,.029,.003,-.318);
          box(a,iron,0,3.664,s*.354,4.552,.152,.216,.016);
          box(a,oak,0,3.099,s*.354,4.491,.143,.206,.015);
          for(let j=0;j<12;j++)box(a,j%2?red:gold,(j-5.5)*.355,3.371,s*.363,.116,.612,.126,.009,j%2?.593:-.593);
        }
        const cab=g(a,-1.252,3.727,0);
        box(cab,0xd3673c,0,.341,0,1.104,.733,.902,.025);
        box(cab,iron,0,.377,.439,.896,.459,.137,.013);
        for(const s of signs)box(cab,0x70bdc7,s*.222,.374,.52,.367,.333,.04,.009);
        box(cab,iron,0,.371,-.464,.866,.461,.079,.021);
        for(const s of signs)box(cab,0x7091ac,s*.221,.37,-.511,.367,.331,.04,.009);
        box(cab,iron,0,.757,0,1.322,.176,1.109,.018);
        cyl(cab,iron,-.29,1.044,-.152,.166,.576,.163,.017);
        cyl(cab,slate,-.29,1.282,-.152,.226,.096,.226,.014);
        flag(a,1.802,3.683,-.252,teal);
        const trolley=joint(0,3.061,.699,b=>{
          box(b,iron,0,0,0,.684,.43,.67,.017);
          for(const s of signs)stud(b,gold,s*.185,.094,.378,.235,.126,.011,8);
          box(b,gold,0,-.21,0,.782,.105,.793,.009);
        },(b,t,q)=>{
          let dx=0;
          if(q?.type==='cargo'&&q.points){
            for(const item of q.points)if(item.kind==='crate')dx+=(item.index?1:-1)*.19*(item.pushes||0);
          }
          b.position.x=dx+.473*sin(.79*t);
        });
        joint(0,2.898,.699,b=>{
          for(const s of signs)box(b,iron,s*.14,-.5,0,.038,1,.047,.005);
        },(b,t,q)=>{b.position.x=trolley.position.x;b.scale.y=(q?.mainReady?.742:.951)+.215*cos(t*1.58)});
        joint(0,1.72,.693,b=>{
          stud(b,gold,0,0,0,.429,.241,.013,8);
          stud(b,iron,0,0,.116,.188,.102,.009);
          arc(b,iron,.132,-.291,0,.12,.081,.086,6,PI*.83,PI*2.129);
          bar(b,iron,0,-.163,0,0,-.307,0,.066);
          for(const s of signs)bar(b,soot,0,-.394,0,s*.391,-.678,0,.042,.005);
          box(b,beam,0,-1.044,0,.977,.799,.916,.021);
          for(const s of signs){
            box(b,oak,s*.398,-1.049,0,.098,.846,.99,.014);
            box(b,oak,0,-1.044+s*.339,0,.927,.095,.981,.009);
          }
          box(b,jade,0,-1.061,.484,.319,.331,.049,.009,PI/4);
          box(b,ivory,0,-1.061,.518,.153,.149,.037,.005,PI/4);
        },(b,t,q)=>{
          b.position.x=trolley.position.x;b.position.y=2.897-(q?.mainReady?.742:.951)-.215*cos(t*1.58);
          b.rotation.z=.063*cos(.79*t);
        });
        glow(root,-1.278,4.122,.532,mint,1.731,t=>.256+.065*sin(t*2.633));
      }else if(index===6){
        // 探井内外两层光环，三枚观察窗跟随实际晶柱档位。
        disc(ground,0x423961,0,.069,0,3.76,2.899);
        for(let j=0;j<10;j++){
          const t=tau*j/10;
          box(ground,prismColors[j%3],1.566*sin(t),.098,1.242*cos(t),.065,.026,.428,.004,0,t);
        }
        for(const s of signs)for(let j=0;j<4;j++){
          const h=.57+.267*(j%3),x=(1.404+.214*j)*s;
          gem(ground,[0x626ac3,0x5db6d8,0xb082da,0xc399e3][j],x,h*.382,.071*j,.409,h,.497,.015,-s*(.093+j*.146),j);
        }
        cone(a,0x3d456c,0,.407,0,2.507,.57,1.91,.025,.798);
        cyl(a,gold,0,.704,0,2.172,.133,1.672,.015);
        cyl(a,jade,0,.808,0,1.855,.139,1.472,.018);
        cyl(a,mint,0,.887,0,1.51,.052,1.184,.007);
        for(const s of signs){
          bar(a,0x544378,s*.874,.453,-.21,s*1.754,2.652,-.21,.366,.019);
          bar(a,gold,s*.99,.763,-.02,s*1.747,2.615,-.02,.085,.008);
          gem(a,0x8d82d0,s*1.681,2.16,-.176,.719,1.551,.771,.022,-s*.313);
          gem(a,ivory,s*1.842,2.66,-.151,.22,.575,.306,.01,-s*.313);
        }
        arc(a,0x65558b,0,2.64,-.25,1.794,.32,.47,12,0,PI,0x786aaa);
        arc(a,gold,0,2.64,.023,1.657,.069,.106,12);
        arc(a,copper,0,2.64,-.511,1.755,.079,.106,12);
        for(let j=1;j<8;j++){
          const u=j*PI/8,x=1.842*cos(u),y=2.64+1.842*sin(u);
          gem(a,j===4?ivory:prismColors[(j-1)%3],x,y,.046,.289,j===4?.977:.449,.281,.013,u-half);
        }
        joint(0,2.52,.142,b=>{
          gem(b,0x36dad7,0,0,0,1.227,2.101,1.227,.024);
          gem(b,0xc4fdff,0,.563,0,.681,1.444,.681,.01,0,0,.012);
          for(let j=0;j<3;j++){
            const u=tau*j/3;
            gem(b,prismColors[j],.952*cos(u),-.49+.215*j,.952*sin(u),.342,.772,.318,.011,-.235,u);
          }
        },(b,t)=>{b.position.y=2.408+.181*sin(t*2.241);b.rotation.y=.65*t});
        for(let j=0;j<3;j++){
          joint((j-1)*.757,1.048,.753,b=>prism(b,0,0,0,.825),(b,t,q)=>{b.rotation.y=(q?.colors?.[j]??j)*tau/3});
        }
        glow(root,0,2.594,.687,0x75fdf7,3.59,(t,q)=>(q?.mainReady?.724:.518)+.11*sin(t*2.241));
      }else{
        // 三根外露的管道、受压联动的仪表和红线刻度。
        for(let i=0;i<9;i++){
          const t=tau*i/9;
          rock(ground,iron,1.703*cos(t),.094,1.344*sin(t),.632,.445,.703,.016,t,t);
          box(ground,0xff8937,1.763*cos(t),.229,1.454*sin(t),.178,.068,.272,.006,.321,t);
        }
        box(a,iron,0,1.356,0,2.078,2.543,1.52,.036);
        box(a,soot,0,1.212,.734,1.721,1.873,.192,.022);
        box(a,soot,0,1.173,-.797,1.407,1.816,.165,.026);
        for(let j=0;j<6;j++){
          box(a,j<2?0xf58545:copper,0,.57+j*.232,-.888,1.205,.129,.078,.012,0,0,.357);
        }
        for(const s of signs)bar(a,oak,s*.681,.275,-.89,s*.681,2.016,-.89,.092);
        for(let j=-1;j<=1;j++){
          const x=j*.543,h=2.49+(j===0?.727:j<0?.265:.028);
          cyl(a,copper,x,h*.5,.822,.301,h,.301,.023);
          for(const y of [.42,1.475,h-.151])cyl(a,oak,x,y,.822,.412,.156,.412,.012);
          stud(a,iron,x,1.005,1.053,.415,.321,.018);
          joint(x,1.005,1.225,b=>{
            wheel(b,j===0?teal:red,0,0,0,.262);
            box(b,ivory,0,.191,.044,.064,.164,.051,.004);
          },(b,t,q)=>{b.rotation.z=q?.valves?.[j+1]?-half:0});
        }
        for(const s of signs){
          const x=1.031*s,h=s<0?4.127:3.437;
          cyl(a,iron,x,h*.536,-.372,.719,h*.914,.719,.03);
          for(let j=0;j<4;j++)cyl(a,j%2?copper:slate,x,h-.139-.439*j,-.372,.879,.196,.879,.017);
          cyl(a,soot,x,h+.013,-.372,.506,.043,.506);
          bar(a,copper,x,1.603,.069,x*1.53,1.603,.069,.386,.017);
          bar(a,copper,x*1.53,1.603,.069,x*1.53,.219,.069,.386,.017);
          for(const y of [.278,1.34])cyl(a,beam,x*1.53,y,.069,.624,.154,.617,.015);
          if(s<0)smoke(x,h+.078,-.372,false);
          else glow(root,x,h+.091,-.362,0xff682c,1.949,t=>.42+.086*cos(t*4.59));
        }
        const cy=2.921;
        stud(a,copper,0,cy,.803,2.112,.538,.025,16);
        stud(a,gold,0,cy,1.083,1.941,.155,.013,16);
        stud(a,ivory,0,cy,1.181,1.71,.098,.016,16);
        for(let j=0;j<9;j++){
          const t=2.666-j*.274;
          box(a,j>=6?red:j===4?teal:soot,.678*cos(t),cy+.678*sin(t),1.239,j%2?.135:.201,.074,.047,.004,t);
        }
        joint(0,cy,1.303,b=>{
          box(b,red,0,.232,0,.076,.875,.047,.01);
          stud(b,iron,0,0,.05,.236,.144,.011);
          stud(b,gold,0,0,.144,.121,.044,.006);
        },(b,t,q)=>{
          b.rotation.z=1.095-(q?.pressure??(2+1.374*cos(t*1.458)))*.548;
        });
        glow(root,0,.739,1.353,0xff6622,1.81,(t,q)=>q?.pressure>=3?.67+.07*cos(6*t):.217);
      }
      bake(ground);bake(a);
      root.traverse(o=>{if(o.isMesh&&o.parent!==ground)surfaces.push(o)});
      let wasCovered=false;
      function update(time,covered=false,q){
        if(covered!==wasCovered){
          wasCovered=covered;
          for(const mesh of surfaces)mesh.material=covered?sheer:mat;
          for(const sprite of glows)sprite.visible=!covered;
        }
        for(const fn of motion)fn(time,q);
      }
      update(0);return {root,update};
    }
    // 只换已有障碍物的外观；寻路半径、生成随机数和存档坐标均保持不变。
    // 署名：Codex（OpenAI）｜2026-12-25｜选址和实时遮挡共用投影范围，避免地标长期半透明。
    function blocksView(o,x,z,scale){
      return o&&abs(o.x-x)<3.02*scale&&o.z-z<.56&&z-o.z<6.52*scale;
    }
    function place(root,t,blocks,ox,oz){
      const f=t.field,water=f.tide,avoids=[f.gate,f.chest,f.site,f.merchant,f.door,...(t.quest?.points||[])].filter(o=>o&&o.kind!=='crate');
      let choice=-1,lowest=Infinity;
      for(let j=0;j<blocks.length;j++){
        const b=blocks[j],x=b.x-ox,z=b.z-oz;
        if(b.r<.75||abs(x)>30||abs(z)>30||water&&abs(z-water.z)<water.depth*.5+2.3)continue;
        // 整条移动轨留空，重新进入地块时地标不会跟着货箱换位置。
        if(t.quest?.type==='cargo'&&abs(abs(x)-6)<3.05&&abs(z)<9.8)continue;
        if(avoids.some(o=>hypot(o.x-b.x,o.z-b.z)<4.09||blocksView(o,b.x,b.z,Math.min(1,b.r+.016))))continue;
        if(f.trail?.some(o=>hypot(o.x-b.x,o.z-b.z)<2.143))continue;
        let score=hypot(x,z)-4*b.r+(z>0?2:0)+(b.r<.9?1:0);
        if(score>=lowest)continue;
        if(f.blocks.some(n=>n.kind==='tree'&&n.z>b.z&&n.z-b.z<n.r*6&&abs(n.x-b.x)<n.r*2.2))score+=4.5;
        if(score<lowest){choice=j;lowest=score}
      }
      if(choice<0)return null;
      const b=blocks[choice],model=build(t.biome),x=b.x,z=b.z,scale=Math.min(1,b.r+.016);
      // 此处仅移除场景中的克隆。其共享几何由 world 的 specimens 缓存负责释放。
      b.mesh.removeFromParent();blocks.splice(choice,1);
      root.add(model.root);model.root.position.set(x-ox,0,z-oz);model.root.scale.setScalar(scale);
      model.root.rotation.y=x>ox?-.158:.158;
      const behind=o=>blocksView(o,x,z,scale);
      function update(time,player,inView,tile){
        model.root.visible=inView(x,z,3.34,7.71);
        if(!model.root.visible)return;
        const cover=behind(player)||tile.field.mobs.some(m=>!m.dead&&behind(m))||
          behind(tile.field.chest)||behind(tile.field.gate)||behind(tile.field.site)||
          tile.quest?.points?.some(o=>behind(o)&&hypot(player.x-o.x,player.z-o.z)<10);
        model.update(time,!!cover,tile.quest);
      }
      return {root:model.root,x,z,update};
    }
    return {names,build,place,device};
  }
  FogLandmarks.names=names;
  window.FogLandmarks=FogLandmarks;
})();

// 署名：Codex（OpenAI）｜2026-12-25｜按群系绘制地表纹理、地形层与路边细节。使用独立种子，不改变游戏随机序列。
(() => {
  'use strict';
  const {sin,cos,PI,abs}=Math;
  function locations(t,spawn,paint){
    const side=window.FOG_SIDE,ox=t.x*side,oz=t.y*side;
    let seed=Math.imul(t.x+29,341873)+Math.imul(t.y-11,132897)+t.biome*24647;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(const [i,b] of t.field.blocks.entries()){
      const x=b.x-ox,z=b.z-oz,r=b.r,a=random()*PI*2;
      if(abs(x)>side*.5-3||abs(z)>side*.5-3||abs(x)<2.4||abs(z)<2.4)continue;
      if(spawn&&x<.2&&x>-12&&abs((x+2.6)*.76+(z-.3)*.66)<2.4)continue;
      const tide=t.field.tide;
      if(tide&&abs(z-tide.z)<tide.depth*.5+2.2)continue;
      paint(x,z,r,a,i)
    }
  }
  function paint(t,spawn,d,patch){
    const k=t.biome;
    d.save();d.lineCap='round';d.lineJoin='round';
    locations(t,spawn,(x,z,r,a,i)=>{
      if(i%3===2)return;
      d.save();d.translate(x,z);d.rotate(a);d.scale(r,r);
      const pool=k===1||k===3;
      if(pool){
        const salt=k===1;
        for(const [j,col] of (salt?['#c79963','#ffe6ae','#fff4cf','#66b1ae','#57a9b0']:['#4b675d','#719577','#89ab72','#387b79','#386376']).entries()){
          patch(.42,.14,2.17-j*.16,1.65-j*.135,col,9,.4)
        }
        d.rotate(-a);
        for(let n=0;n<7;n++)patch(sin(n*7.34),.76*cos(n*3.69),.21,.042,salt?'#d6f7e0':'#75b4ab',6);
        if(!salt)for(let j=0;j<4;j++)patch(cos(j*2.4)*1.2,sin(j*2.4),.28,.22,'#82ae6e',7,j)
      }else if(k===4){
        d.globalAlpha=.55;
        for(let j=-3;j<=3;j++){
          const size=2.3-.11*j*j;
          patch(j*.35,.2,.15,size,'#b87c36',8);
          patch(j*.35+.07,.2,.12,size,'#f3d453',8);
        }
      }else if(k===5){
        d.globalAlpha=.65;
        for(let j=-3;j<=3;j++){
          const length=1.96-.058*j*j;
          d.fillStyle=j%2?'#655d63':'#756866';d.fillRect(-length,j*.41,length*2,.38);
          d.fillStyle='#b19878';d.fillRect(-length,j*.41,length*2,.07);
          for(const s of [-1,1])patch(s*(length-.18),j*.41+.2,.059,.059,'#343541',6)
        }
      }else if(k===6||k===7){
        const lava=k===7;
        patch(0,0,2.23,1.87,lava?'#874039':'#65548f',8);
        for(let j=0;j<4;j++){
          d.rotate(1.57);
          d.beginPath();d.moveTo(.3,0);d.lineTo(1,.23);d.lineTo(1.4,.06);d.lineTo(1.58,.39);d.lineTo(2.28,.17);
          d.strokeStyle=lava?'#64333a':'#423e72';d.lineWidth=.19;d.stroke();
          d.strokeStyle=lava?'#ff9842':'#75c6dc';d.lineWidth=.067;d.stroke()
        }
      }else{
        d.globalAlpha=.59;
        const layers=k===0?['#629762','#508256','#4c7954']:['#aa533d','#e99a5b','#c06a45'];
        layers.forEach((col,j)=>patch(0,0,2.12-j*.22,1.66-j*.18,col,8,.13));
        for(let j=0;j<9;j++){
          d.rotate(.67);patch(1.54+.57*sin(j*11),0,.22,.059,k===0?'#cbc96c':'#ffc073',5)
        }
      }
      d.restore()
    });
    d.restore()
  }
  function build(t,spawn,{g,bake,p,box,rock,cyl}){
    const a=g(),k=t.biome;
    locations(t,spawn,(x,z,r,angle,i)=>{
      if(i%3===2)return;
      const o=g(a,x,0,z,-angle);o.scale.setScalar(Math.min(1.15,r));
      if(k===0){
        // 蕨丛与树根盘出的苔丘。
        rock(o,0x54774f,0,.07,0,2.83,.58,2.24);
        rock(o,0x86ad5d,0,.19,0,2.48,.41,2.08);
        for(let j=0;j<5;j++){
          const leaf=g(o,1.28,.07,.52,j*1.26);
          p(leaf,'o',j%2?0x6ba253:0x3b7e5d,.18,.155,0,.61,.16,.31,0,.6)
        }
      }else if(k===1){
        for(let j=-1;j<=1;j++)p(o,'o',j?0xffffff:0xd6f8f7,1.69+j*.21,.15,.68+.1*j,.32,j?.41:.72,.26,.009,j*-.43)
      }else if(k===2||k===7){
        // 厚度不等的两层风蚀岩，炉区则使用六棱玄武岩。
        const basalt=k===7,n=basalt?6:9;
        for(let j=0;j<2;j++){
          const r=2.72-j*.45;
          cyl(o,basalt?[0x603840,0x453344][j]:[0x924635,0xee9155][j],0,.09+.19*j,0,r,.23,r*.83,.012,.94,n)
        }
        for(let j=-1;j<=1;j++)cyl(o,basalt?0x583642:0xb7583d,1.16+.25*j,.12,.57-.28*j,.48,.35+.18*cos(j*3),.48,.008,.86,n);
      }else if(k===3){
        for(let j=-2;j<=2;j++){
          const h=.51+.32*cos(j*2.9);
          cyl(o,0x567b52,1.39+.1*j,h/2,.93+.09*j,.06,h,.06,0,1,5,-.08*j);
          rock(o,0xffcc82,1.39+.13*j,h,.93+.09*j,.105,.23,.105);
        }
        p(o,'i',0xffab9c,-1.2,.11,.42,.27,.21,.3);
      }else if(k===4){
        for(let j=0;j<8;j++){
          const x=.7+.21*(j%3),z=-1.18+.36*j,h=.46+.09*sin(j*4);
          p(o,'o',0xb88a3c,x,h*.51,z,.071,h*1.36,.08,0,-.29);
          p(o,'o',j%2?0xffdc70:0xffed99,x+.104,h,z,.14,.31,.14,0,-.34)
        }
      }else if(k===5){
        for(let j=-1;j<=1;j++){
          box(o,0x805343,.1,.068,1.28+j*.221,2.03,.127,.208,.009);
          for(const s of [-1,1])cyl(o,0x454054,.85*s,.14,1.28+j*.221,.073,.038,.073,0,1,6)
        }
      }else{
        for(let j=0;j<5;j++){
          const q=g(o,0,0,0,1.256*j);
          cyl(q,0x474575,.89,.11,0,.92,.29,.91,.02,.84,6);
          cyl(q,0x8b83c7,.89,.266,0,.78,.06,.76,0,1,6);
          if(j%2)p(q,'o',0x86ebea,1.34,.27,.09,.24,.66,.22,.009,-.45)
        }
      }
    });
    return bake(a)
  }
  window.FogTerrain={paint,build};
})();

// 署名：Codex（OpenAI）｜2026-12-25｜巡览使用实机的建筑、植被与天光，另做分层岩台与可旋转底座。
window.FogShowcase=function({T,gl,scene,cam,canvas,climate,landmarks,retire,g,p,rock,disc,cyl,bake,box,specimen,palettes,light}){
  const {sin,cos,PI}=Math,tau=PI*2;
  let island,model,zone=-1,width,height,angle=-.39,drag=null,elapsed=0,auto=true;
  function clear(){
    if(island)retire(island);
    island=model=null;zone=-1;
  }
  function stage(k){
    clear();zone=k;
    island=g(scene);
    const c=palettes[k],ground=g(island),ash=k===7,wet=[1,3,5].includes(k);
    // 基岩、亮矿层和顶土分开做，保留碎边，在小屏上也能读出立体厚度。
    const strata=[0x655277,0x92787d,0x984530,0x434466,0x885642,0x565372,0x614287,0x592638];
    const trim=[0x96d588,0x84e4da,0xffb368,0x71eed2,0xffdb68,0x8fc7dd,0x9af4fa,0xff9248];
    for(const [y,h,r,col,taper] of [[-.94,.68,6.6,0x423652,1.13],[-.6,.13,7.54,trim[k],1.025],[-.35,.43,7.69,strata[k],1.05],[-.09,.19,8.08,c[0],1.025]]){
      cyl(ground,col,0,y,0,r,h,r,.028,taper,12);
    }
    for(let i=0;i<36;i++){
      const a=tau*i/36,r=3.94+.115*sin(i*5);
      const x=cos(a)*r,z=sin(a)*r;
      rock(ground,strata[k],x,-.49,z,.47,.65+.4*sin(3*i),.48,.018,.14,a);
      rock(ground,i%5?c[0]:c[1],x,-.13,z,.62,.35,.55,.012,.15,a);
      if(i%4===1)p(ground,'o',trim[k],x*1.015,-.75,z*1.015,.17,.64,.17,.014,.17,a);
    }
    for(let i=0;i<11;i++){
      const z=1.17+i*.227,x=.33*sin(i*.43);
      cyl(ground,i%3===0?0xa99078:c[7],x,.032,z,.95-.018*i,.073,.32,.009,1,6,0,sin(i*2)*.13);
    }
    for(let i=0;i<115;i++){
      const a=i*2.4,r=2.26+(i*23%71)/43,x=r*cos(a),z=r*sin(a);
      if(Math.abs(x)<.69&&z>.4||x>1.45&&z>1.2&&(wet||ash))continue;
      if(i%6===0)rock(ground,i%2?c[3]:c[8],x,.1,z,.45,.36,.51,.011,.24,a);
      else if(i%3===0){
        for(let j=-1;j<=1;j++)p(ground,'o',j?c[3]:c[6],x+.083*j,.14,z,.15,.26+(i%7)*.036,.12,0,-j*.54,a);
        if(i%2)p(ground,'i',trim[k],x,.35,z,.16,.17,.16);
      }else disc(ground,i%4===1?c[2]:c[1],x,.011,z,.31,.16);
    }
    if(wet||ash){
      disc(ground,c[2],2.22,.021,1.86,2.32,1.71);
      disc(ground,ash?0xff7634:0x36868d,2.22,.043,1.86,2.17,1.52);
      for(let i=0;i<5;i++)box(ground,ash?0xffd74d:0x90e4d8,2.24+.4*sin(i*5),.063,1.38+i*.21,.51-.055*i,.021,.044);
    }
    disc(ground,0x59454e,.15,.026,-.38,4.44,2.79);
    bake(ground);
    for(const [x,z,s,variant] of [[-2.5,-1.77,.64,0],[2.6,-1.67,.49,2],[-3.09,.47,.34,1],[2.93,.32,.4,1]]){
      const mesh=specimen(k,k===6||k===7&&variant===1?'crystal':'tree',variant);
      mesh.userData.prefab=true;
      mesh.position.set(x,0,z);mesh.scale.setScalar(s);mesh.rotation.y=x;island.add(mesh)
    }
    model=landmarks.build(k);model.root.position.set(0,.076,-.28);island.add(model.root);
    const glow=light(island,0,-1.39,0,trim[k],9,.28);glow.scale.y=2.5;
    canvas.dataset.zone=k;
  }
  function pointer(e){
    if(drag?.id!==e.pointerId)return;
    angle+=(e.clientX-drag.last)*.012;drag.last=e.clientX;
  }
  canvas.onpointerdown=e=>{
    if(e.isPrimary&&e.button===0){auto=false;drag={id:e.pointerId,last:e.clientX};canvas.setPointerCapture(e.pointerId)}
  };
  canvas.onpointermove=pointer;
  canvas.onlostpointercapture=()=>drag=null;
  function rotate(delta){auto=false;angle+=delta}
  function reset(){angle=-.39;auto=true}
  function draw(env,dt,reduced){
    if(zone!==env.biome)stage(env.biome);
    if(width!==canvas.clientWidth||height!==canvas.clientHeight){
      width=canvas.clientWidth||2;height=canvas.clientHeight||2;gl.setSize(width,height,false)
    }
    if(!reduced)elapsed+=dt;
    const a=angle+(auto?.31*sin(elapsed*.36):0);
    island.rotation.y=a;
    const half=Math.max(4.6,5.05*height/width);
    cam.top=half;cam.bottom=-half;cam.right=half*width/height;cam.left=-cam.right;
    cam.position.set(0,10.65,18);cam.lookAt(0,1.48,0);cam.updateProjectionMatrix();
    model.update(elapsed,false);
    climate.update(env,elapsed,0,0,cam.right*2,11,reduced,gl.getPixelRatio());
    gl.render(scene,cam);
  }
  return {draw,rotate,reset,clear};
};

// 署名：Codex（OpenAI）｜2026-12-24｜构建探索场景、角色、地形与交互。模型均由局部几何生成。
// 署名：Codex（OpenAI）｜2026-12-24｜v0.8.2 连续区块、随行镜头、分群系地表与多目标渲染。
// 署名：Codex（OpenAI）｜2026-12-24｜浮标提示、按键和近处点按共用距离与可用性判定。
// 署名：Codex（OpenAI）｜2026-12-25｜缩小人物、宝箱及其投影，增加齿轮架、定向镜台和足迹石碑。
// 署名：Codex（OpenAI）｜2026-12-26｜竖屏警戒视距、按区块回收怪物、地表分辨率、预分配地形顶点及障碍物实例化。
// 本版将上述移动与交互逻辑迁入探索控制器，渲染器只接收世界坐标。
(() => {
  'use strict';
  // 署名：Codex（OpenAI）｜2026-12-25｜地标、浮岛陈列、动态天光、开箱粒子与时段投影。
  // 署名：Codex（OpenAI）｜2026-12-26｜巡览借用哨站渲染器，探索失活时保持导航及点按投影。
  window.createWorld = function createWorld(canvas,display=false,preview=null) {
    const T = window.THREE, V = T.Vector3, pi = Math.PI, tau = 2*pi;
    const sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, max = Math.max, min = Math.min;
    const cl = (x,a,b) => max(a,min(b,x));
    const scene = new T.Scene(), cam = new T.OrthographicCamera(-11,11,6.2,-6.2,.1,78);
    const gl = preview?.gl??new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    gl.setPixelRatio(min(1.65,window.devicePixelRatio || 1));
    const ink = 0x292239, dark = 0x41304a, bark = 0x854c40, oak = 0xb87549, honey = 0xeeb666, gold = 0xffc552;
    const palettes = [
      [0x8cbb69,0xbbcd70,0x578d60,0x256367,0x2f8776,0x53aa79,0x81c577,0xc19977,0x9895d4],
      [0xf4c879,0xffda89,0xb99b61,0x286d74,0x36886c,0x5ea669,0x9fb863,0xe6a864,0x77c8da],
      [0xd37a43,0xffb76c,0xb6533a,0x853744,0xbd4730,0xe87530,0xffba3e,0xe79654,0xf3aa83],
      [0x638d82,0xa9c882,0x3e6969,0x344974,0x385886,0x408b8a,0x6fb398,0xb38a7c,0xa6a3de],
      [0xd5b74c,0xffdb7b,0xc89743,0x4a746d,0x648765,0x98ae59,0xd8be4c,0xd19a5e,0xc0bfdd],
      [0x7e9991,0xb7b398,0x61627a,0x354465,0x42697b,0x528b8b,0x7baba2,0xb28465,0x969ccb],
      [0x7772b8,0xa9a2e0,0x514b87,0x2d3b67,0x42698c,0x6bb5bd,0x8de4d5,0xc1a3df,0xb8b4f2],
      [0xb96448,0xe58a52,0x7e3e37,0x412d3d,0x6b3f3b,0xa5553c,0xd58b50,0xedae62,0xe09575]
    ];
    const g = (parent,x=0,y=0,z=0,a=0) => {
      const o=new T.Group(); if(parent)parent.add(o);
      o.position.set(x,y,z);o.rotation.y=a;return o;
    };
    // 合并局部几何，依面朝向烘焙明暗。反向外壳与正面保存在同一缓冲区。
    const mat=new T.MeshBasicMaterial({vertexColors:true});
    const sources=new Map(), tints=new Map();
    function color(c){ if(!tints.has(c))tints.set(c,new T.Color(c));return tints.get(c); }
    function shape(type) {
      if(sources.has(type))return sources.get(type);
      let s;
      if(type==='b')s=new T.BoxGeometry();
      else if(type==='d')s=new T.DodecahedronGeometry(.5,0);
      else if(type==='i')s=new T.IcosahedronGeometry(.5,0);
      else if(type==='o')s=new T.OctahedronGeometry(.5,0);
      else if(type==='r')s=new T.IcosahedronGeometry(.5,1);
      else {
        const [a,n,b]=type.split('/').map(Number);
        s=new T.CylinderGeometry(a*.5,b*.5,1,n,1,false,pi/n);
      }
      if(s.index){const u=s.toNonIndexed();s.dispose();s=u}
      const vertices=s.attributes.position.array;
      sources.set(type,vertices);s.dispose();return vertices;
    }
    function p(parent,type,c,x,y,z,w,h,d,line=0,rz=0,ry=0,rx=0){
      const list=parent.userData.parts || (parent.userData.parts=[]);
      list.push([type,c,x,y,z,w,h,d,line,rz,ry,rx]);return parent;
    }
    const box=(a,c,...u)=>p(a,'b',c,...u), rock=(a,c,...u)=>p(a,'d',c,...u);
    function cyl(a,c,x,y,z,w,h,d=w,line=0,top=1,n=8,rz=0,ry=0,rx=0) {
      p(a,top+'/'+n+'/1',c,x,y,z,w,h,d,line,rz,ry,rx);
    }
    const m4=new T.Matrix4(), quat=new T.Quaternion(), eul=new T.Euler();
    const v0=new V(), v1=new V(), v2=new V(), n0=new V(),n1=new V(),sc=new V(),pos=new V();
    function bake(root) {
      // 散布层有数千个零件。预先算出外壳和主体所需容量，直接写入最终顶点缓冲。
      let size=0,offset=0;
      root.traverse(o=>{
        const parts=o.userData.parts;
        if(parts)for(const part of parts)size+=shape(part[0]).length*(part[8]?2:1);
      });
      const coords=new Float32Array(size),colors=new Float32Array(size);
      root.updateWorldMatrix(true,true);
      const inverse=root.matrixWorld.clone().invert();
      root.traverse(o=>{
        const parts = o.userData.parts;
        if(!parts)return;
        const base=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld);
        for(const [type,c,x,y,z,w,h,d,line,rz,ry,rx] of parts) {
          const pts=shape(type);
          quat.setFromEuler(eul.set(rx,ry,rz,'YXZ'));
          for(let s=0;s<=(line?1:0);s++){
            const L=s*line*2, col=color(s?ink:c);
            m4.compose(pos.set(x,y,z),quat,sc.set(w+L,h+L,d+L)).premultiply(base);
            for(let j=0;j<pts.length;j+=9){
              v0.fromArray(pts,j).applyMatrix4(m4);
              v1.fromArray(pts,j+(s?6:3)).applyMatrix4(m4);
              v2.fromArray(pts,j+(s?3:6)).applyMatrix4(m4);
              n0.subVectors(v1,v0).cross(n1.subVectors(v2,v0)).normalize();
              const f=-.48*n0.x+.82*n0.y+.28*n0.z;
              const k=s?1:f>.74?1.15:f>.25?.93:f>-.18?.73:f>-.55?.54:.39;
              const r=col.r*k,gn=col.g*k,bl=col.b*k+(1.15-k)*.024;
              v0.toArray(coords,offset);v1.toArray(coords,offset+3);v2.toArray(coords,offset+6);
              for(let k=0;k<3;k++){colors[offset++]=r;colors[offset++]=gn;colors[offset++]=bl}
            }
          }
        }
        delete o.userData.parts;
      });
      root.clear();
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(coords,3));
      geo.setAttribute('color',new T.BufferAttribute(colors,3));
      root.add(new T.Mesh(geo,mat));return root;
    }
    function disc(a,c,x,y,z,w,d){cyl(a,c,x,y,z,w,.019,d,0,1,12);}
    let seed=824;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=arr=>arr[Math.floor(rand()*arr.length)];
    const soft=document.createElement('canvas');soft.width=128;soft.height=128;
    const ctx=soft.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#fff');grad.addColorStop(.14,'rgba(255,255,255,.8)');
    grad.addColorStop(.4,'rgba(255,255,255,.29)');grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    const glowTex=new T.CanvasTexture(soft);
    function light(a,x,y,z,c,size,opacity=.62) {
      const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity}));
      s.scale.set(size,size,1);s.position.set(x,y,z);a.add(s);return s;
    }
    function pine(a,x,z,s,cols) {
      const tree=g(a,x,0,z,rand()*tau);
      cyl(tree,0x633d42,0,s*.32,0,.18*s,.7*s,.18*s,.043,.62,7);
      for(let j=0;j<3;j++) {
        const w=s*(.72-j*.11);
        cyl(tree,cols[j+3],0,s*(.46+.19*j),0,w,s*.45,w,.045,j===2?0:.11,9,0,j*.43);
        for(let i=0;i<6;i++){
          const t=tau*i/6+j*.43;
          p(tree,'i',cols[j+3],sin(t)*w*.33,s*(.31+j*.19),cos(t)*w*.33,.33*w,.28*s,.30*w,0,0,t,.54);
        }
      }
    }
    function bridge(a) {
      const b=g(a,-2.60,0,.30,.845);b.scale.set(1,.91,.82);
      for(const h of [-1,1]){
        box(b,bark,h*.8,-.13,0,.25,.35,4.75,.032);
        for(const j of [-1,0,1]){
          const z=j*2.15;
          cyl(b,bark,h*1.09,.22,z,.3,1.55,.3,.032,1,8);
          cyl(b,oak,h*1.09,.98,z,.32,.08,.32,.02,1,8);
          for(let k=0;k<2;k++)cyl(b,honey,h*1.09,.69+k*.10,z,.33,.09,.33,.018);
        }
        for(let i=-6;i<6;i++){
          const z=(i+.5)*2.15/6;
          const angle=cos(z*pi/1.075)*.29;
          box(b,0xd49956,h*1.09,.6+.13*cos(z*pi/1.075),z,.068,.08,.39,.015,0,0,angle);
        }
      }
      for(let i=-6;i<=6;i++) {
        const z=i*.355;
        box(b,[0xab6741,0xc78153,0xad6648][(i+6)%3],0,.025,z,2.26+rand()*.21,.16,.34,.018,0,(rand()-.5)*.025);
        for(const h of [-1,1])cyl(b,dark,h*.8,.117,z,.074,.02,.074,0,1,6);
        box(b,0xdca26c,rand()-.5,.111,z+.13,.68+rand()*.45,.007,.03);
      }
    }
    function castle(a,lamps,c) {
      const b=g(a);
      const stone=[0x8e8298,0x94829a,0x7d778f,0x786e87];
      box(b,dark,0,1.6,-.26,7.15,3.9,1.4,.065);
      box(b,0x291f3a,0,1.44,.46,3.4,2.92,.16);
      cyl(b,0x291f3a,0,1.33,.53,3.4,.13,3.4,0,1,16,0,0,pi/2);
      for (let i=0;i<11;i++) {
        const t=pi*(i+.5)/11;
        box(b,i===5?0xc1ac9b:pick(stone),2.0*cos(t),1.36+2.0*sin(t),.59,.59,i===5?.67:.53,.51,.027,t);
      }
      for(const h of [-1,1]){
        for(let j=0;j<3;j++)box(b,pick(stone),h*2,.24+j*.46,.65,.62,.44,.48,.024);
        const tower=g(b,h*2.94,0,.31);
        for(let i=0;i<6;i++)cyl(tower,pick(stone),0,.28+.616*i,0,1.89,.61,1.94,.035,1.015,9,0,(i%2)*.07);
        cyl(tower,0xafa1ae,0,3.82,0,2.2,.34,2.2,.043,1.06,9);
        for(let i=0;i<5;i++){
          const t=i*tau/5;
          box(tower,pick(stone),sin(t)*.85,4.24,cos(t)*.85,.7,.64,.51,.032,0,t);
        }
        for(let j=0;j<6;j++)rock(tower,c[0],h*-.45+rand()*.49,3.95-rand()*.35,.84,.51,.6,.42,.018);
        box(tower,dark,0,2.02,1.22,.21,.29,.87,.035);
        const z=1.62;
        box(tower,0xff9742,0,1.82,z,.53,.73,.53,.05);
        box(tower,0xfff891,0,1.82,z,.38,.57,.57);
        box(tower,0xffec7e,0,1.82,z,.56,.58,.38);
        cyl(tower,0x523447,0,2.34,z,.96,.33,.96,.03,.2,4);
        cyl(tower,0x513049,0,1.4,z,.86,.17,.86,.025,.85,4);
        for(let i=0;i<6;i++){
          const xx=h*(1.86+i*.41), height=1.23+rand()*.6;
          cyl(b,bark,xx,.41,2.57,.36,height,.36,.034,.96,7,h*-.13);
          cyl(b,honey,xx+h*.13,.62+height*.5,2.57,.34,.43,.34,.026,0,7,h*-.13);
        }
        box(b,oak,h*2.94,.69,2.82,2.7,.2,.17,.023);
        const holder=g(lamps);
        light(holder,h*2.94,2.02,z+.86,0xff8c26,3.5,.84);
      }
      p(b,'o',gold,0,3.43,.935,.39,.59,.22,.023);
    }
    function gateMesh(c){
      const gate=g(), body=g(gate),lamps=g(gate);
      castle(body,lamps,c);bake(body);
      const bars=g(gate,0,0,.68);
      for(let i=-3;i<=3;i++) {
        const x=.45*i, h=1.4+sqrt(1.63**2-x*x);
        box(bars,0x766785,x,h/2,0,.115,h,.15,.019);
        p(bars,'o',0x988ca6,x,.24,0,.24,.6,.28,.024);
      }
      for(const y of [.79,1.89])box(bars,0x77657c,0,y,.11,3.35,.16,.19,.024);
      box(bars,gold,0,1.4,.28,.82,.82,.22,.036,pi/4);
      box(bars,0x6d3c47,0,1.4,.42,.57,.57,.09,.015,pi/4);
      p(bars,'o',0xffdc83,0,1.4,.51,.3,.53,.23);
      bake(bars);
      const portal=light(gate,0,1.36,.83,0x65ffdc,4.6);
  
      gate.rotation.y=-.24;
      gate.scale.set(.54,.69,.57);
      return {gate,portal,bars};
    }
    function treasure(){
      const cache=g(null,0,.12,0,.39);
      cache.scale.setScalar(.68);
      const chestBase=g(cache);
      disc(chestBase,0x765454,.03,-.027,0,2.27,1.53);
      box(chestBase,bark,0,.49,0,1.76,.86,1.07,.04);
      for(let j=0;j<3;j++)box(chestBase,[oak,bark,oak][j],0,.27+j*.23,.54,1.68,.21,.04,.01);
      for(const x of [-.64,.64])box(chestBase,gold,x,.5,0,.18,.9,1.11,.017);
      for(const y of [.13,.92])box(chestBase,0xffc84a,0,y,0,1.92,.14,1.17,.017);
      box(chestBase,gold,0,.75,.656,.39,.43,.13,.028);
      p(chestBase,'o',ink,0,.76,.732,.17,.26,.06);
      for(let i=0;i<18;i++)cyl(chestBase,pick([gold,0xffe16d,0xffeb84]),(rand()-.5)*1.24,1+rand()*.08,(rand()-.5)*.73,.27,.096,.27,.014,1,7,rand()*.7);
      bake(chestBase);
      const lid=g(cache,0,.98,-.54);
      cyl(lid,bark,0,.02,.54,1.12,1.8,1.11,.04,1,12,pi/2);
      for(const x of [-.65,.65])cyl(lid,gold,x,.02,.54,1.22,.18,1.2,.019,1,12,pi/2);
      bake(lid);
      const treasureLight=light(cache,0,1.3,.3,0xffcb36,3.66);
  
      return {cache,lid,treasureLight};
    }
    // 署名：Codex（OpenAI）｜2026-12-25｜以轻量角色和群系怪的节点动画替换探索占位造型。
    const hero=g(scene),actor=g(hero),shadow=g(hero);
    disc(shadow,0x69516a,.13,.162,0,1.59,.91);bake(shadow);
    FogActors.lights(scene);
    let member;
    function eyes(a,x,y,z,dx,sz,slant,cornea=0xffd348) {
      for(const h of [-1,1]){
        rock(a,cornea,x+h*dx,y,z,sz,sz*1.13,sz*.65,.027);
        rock(a,ink,x+h*(dx-sz*.077),y,z+sz*.29,sz*.38,sz*.72,.082);
        box(a,ink,x+h*dx,y+sz*.328,z+sz*.254,sz*1.39,.095,.121,.009,h*slant);
      }
    }
    function createFoe(id){
      const foe=g();
      const mark=g(foe);
      disc(mark,0x6d4b56,0,.016,0,id==='boss'?3.14:2.15,1.16);bake(mark);
      const foeModel=g(foe,0,0,0,-.559);const a=foeModel;
      const model=window.FogDeep?.is(id)?FogActors.actor(id,false,3.2,4.2):window.FogModels[id]?FogActors.actor(id,false,id[0]==='E'?2.91:2.36,3.33):null;
      if(model)a.add(model.body);
      else if(id==='crab'||id==='boss'){
        const red=0xc9393a;
        rock(a,red,0,.719,0,1.77,1.01,1.53,.042);
        p(a,'i',0xfe5839,0,1.015,-.096,1.725,1.124,1.443,.048);
        rock(a,0x422135,0,.924,.603,1.42,.73,.56,.03);
        eyes(a,0,.912,.936,.242,.379,.4);
        if(id==='boss') {
          const tower=g(a,0,1.291,-.18);tower.rotation.z=-.29;
          cyl(tower,0x827794,0,.336,0,1.37,1.2,1.235,.04,1,9);
          cyl(tower,0xab95af,0,.984,0,1.61,.24,1.5,.037,1,9);
          for(let i=0;i<6;i++){
            const b=i*tau/6;box(tower,0x9488a3,sin(b)*.599,1.258,cos(b)*.573,.396,.34,.351,.03,0,b);
          }
          cyl(tower,gold,0,.537,.655,.753,.14,.75,.04,1,9,0,0,pi/2);
          cyl(tower,dark,0,.537,.749,.541,.119,.538,.02,1,8,0,0,pi/2);
          for(const s of [-1,1])box(tower,gold,0,.537,.82,.63,.071,.083,0,s*.795);
        }
        for(const h of [-1,1]){
          for(let i=0;i<3;i++){
            p(a,'o',red,(.884+i*.109)*h,.34,.406-i*.41,.486,1.036,.36,.038,h*.658);
          }
          const claw=g(a,h*1.24,h===-1?1.24:.95,.542);claw.rotation.z=h*-.49;
          rock(claw,red,0,0,0,.895,.824,.764,.048);
          p(claw,'o',0xed4933,h*.231,.46,0,.522,.955,.634,.036,h*.222);
          p(claw,'o',0xe84c37,-h*.166,.339,0,.286,.664,.48,.032,-h*.14);
        }
      }else if(id==='hawks'){
        for(const h of [-1,1]){
          const hawk=g(a,h*.84,1.31+.28*h,0,.13*h);
          rock(hawk,0x6c5d8d,0,0,0,1.17,1.041,1.09,.037);
          rock(hawk,0xffefd4,0,.281,.311,.97,.84,.78,.03);
          eyes(hawk,0,.367,.616,.181,.21,.343);
          p(hawk,'o',gold,0,.188,.773,.304,.33,.47,.022);
          for(const v of [-1,1])p(hawk,'o',0x6276af,.682*v,.23,0,.477,1.4,.377,.028,v*-.701);
        }
      }else if(id==='moth'){
        for(const v of [-1,1]){
          p(a,'r',0xa682ff,.716*v,1.67,0,1.244,1.933,.46,.05,-v*.671);
          rock(a,0x53ece5,.991*v,1.88,.203,.527,.857,.228,.031,-v*.61);
          rock(a,0x668cde,.64*v,.884,.03,.795,1.046,.532,.036,v*.61);
          box(a,ink,.207*v,2.01,.19,.071,.84,.071,0,-v*.526);
          p(a,'o',gold,.399*v,2.34,.193,.23,.33,.23);
        }
        rock(a,0x5b3866,0,1.34,.122,.924,1.443,.868,.045);
        eyes(a,0,1.6,.521,.196,.248,.12,0x7ffff4);
      }else{
        p(a,'r',0x64ba4f,0,.895,0,2.012,1.899,1.918,.051);
        p(a,'r',0xaedb49,0,1.141,-.014,2.064,1.591,1.886,.039);
        rock(a,0x304e4a,0,.978,.703,1.64,1.1,.739,.046);
        eyes(a,0,1.134,1.07,.284,.326,.39,0xffcc3c);
        for(const h of [-1,1]){
          rock(a,0x509054,.495*h,.242,.382,.637,.481,.647,.028);
          rock(a,0x8bce4d,.871*h,.738,.32,.547,.761,.57,.03,h*.73);
          p(a,'o',0x31ab58,h*.315,2.085,0,.47,1.1,.52,.027,-.899*h);
          cyl(a,0xfff4c2,h*.537,.828,1.055,.139,.21,.129,.014,0,4,pi);
        }
        for(let j=0;j<6;j++){
          const t=tau*j/6;
          rock(a,0xfff9da,.213*sin(t)-.28,1.87+.206*cos(t),.59,.298,.295,.19,.014);
        }
        rock(a,0xffad0d,-.28,1.871,.718,.34,.35,.196,.02);
      }
      if(!model)bake(a);
      // 署名：Codex（OpenAI）｜2026-12-24｜略抬蟹类视线，避免俯视时眼睛被甲壳挡住。
      if(id==='crab'||id==='boss')a.rotation.x=-.20;
      const foeAura=light(foe,0,.25,.03,0xff7247,2.53,.22);
      const alert=g(foe);
      cyl(alert,0xff5a27,0,.14,0,2.68,.02,2.68,0,1,16);
      cyl(alert,0x623944,0,.155,0,2.52,.017,2.52,0,1,16);
      bake(alert);
      foe.scale.setScalar(id==='boss'||id==='hawks'||window.FogDeep?.is(id)?1:.83);
      return {foe,foeModel,foeAura,alert,model};
    }
    // 每块地面的道路端点都收束在相同接口，纹理和装饰按世界种子重建。
    // 署名：Codex（OpenAI）｜2026-12-25｜扩展群系、雾墙和小径，缩小探险者与宝箱，加入野外补给模型。
    const side=window.FOG_SIDE,half=side/2;
    const htmlColor=n=>'#'+n.toString(16).padStart(6,'0');
    function reseed(...parts){
      seed=2166136261;
      for(const ch of parts.join('|'))seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
    }
    function atlas(t,C,spawn){
      const c=C.map(htmlColor);
      const map=document.createElement('canvas'),short=min(W,H);
      // 按短边选择纹理，旋转手机无需重烘已缓存的地块。世界坐标和随机序列保持不变。
      map.width=map.height=short<=480?768:short<=600||window.matchMedia?.('(pointer: coarse)')?.matches?1024:1536;
      const d=map.getContext('2d',{alpha:false}), k=map.width/side;
      d.scale(k,k);d.translate(half,half);
      d.fillStyle=c[0];d.fillRect(-half,-half,side,side);
      function patch(x,z,w,h,fill,n=6,ang=0){
        d.fillStyle=fill;
        d.beginPath();
        for(let i=0;i<n;i++){
          const a=ang+i*tau/n;
          d.lineTo(x+w*cos(a),z+h*sin(a));
        }
        d.closePath();d.fill();
      }
      // 分层的色块和碎石既是地貌，也是跨区移动时的视差参照物。
      for(let i=0;i<3600;i++){
        const x=rand()*side-half,z=rand()*side-half,s=rand()**2;
        d.globalAlpha=.09+rand()*.22;
        patch(x,z,.25+1.62*s,.12+1.31*s,pick([c[2],c[1],c[6]]),7,rand());
      }
      d.globalAlpha=.67;
      for(let i=0;i<3900;i++){
        const x=rand()*side-half,z=rand()*side-half,s=rand()**2;
        patch(x,z,.08+s*.21,.06+s*.19,pick([c[1],c[2],c[0]]),5,rand());
      }
      d.globalAlpha=1;
      FogTerrain.paint(t,spawn,d,patch);
      const dust=pick(['#e0b68a','#ddb589','#eac698']);
      const road=t.biome===5?'#b29085':c[7];
      const trails=[];
      for(let h=0;h<4;h++){
        const x=Math.round(sin(pi*.5*h)),z=Math.round(cos(pi*.5*h));
        const phase=rand()*pi;
        const count=Math.ceil(half*2.75);
        trails.push(Array.from({length:count+1},(_,i)=>{
          const u=i/count,v=u*half,offset=.83*sin(u*tau+phase)*sin(pi*u);
          return [x*v+z*offset,z*v-x*offset,1.44+.16*sin(u*tau*2+phase)];
        }));
      }
      const {chest,gate}=t.field;
      for(const dest of [chest,gate]){
        const dx=dest.x-side*t.x,dz=dest.z-side*t.y;
        const ox=Math.abs(dx)>Math.abs(dz)?dx*.7:0,oz=ox?0:dz*.7;
        const n=Math.ceil(Math.hypot(dx-ox,dz-oz)*2.5);
        trails.push(Array.from({length:n+1},(_,i)=>[ox+(dx-ox)*i/n,oz+(dz-oz)*i/n,.73]));
      }
      if(spawn)trails.push(Array.from({length:17},(_,i)=>[-.30*i,2.5-.27*i,1.14]));
      const branch=t.field.trail;
      if(branch?.length){
        const path=[];
        for(let i=1;i<branch.length;i++){
          const a=branch[i-1],b=branch[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*3);
          for(let j=0;j<n;j++)path.push([a.x-side*t.x+(b.x-a.x)*j/n,a.z-side*t.y+(b.z-a.z)*j/n,.48]);
        }
        trails.push(path)
      }
      for(const path of trails){
        for(const [x,z,w] of path)patch(x,z,w+rand()*.22,w+rand()*.22,road,9,rand());
      }
      for(const path of trails){
        for(const [x,z,w] of path){
          for(let n=0;n<10;n++){
            const a=rand()*tau,r=rand()*(w+.48);
            d.globalAlpha=.4+rand()*.36;
            patch(x+cos(a)*r,z+sin(a)*r,.08+rand()*.21,.06+rand()*.17,
              r>w?pick([c[2],c[0],c[1],road]):pick([dust,'#b78569',road,'#a97b62']),5,rand());
          }
        }
      }
      d.globalAlpha=1;
      for(const path of trails){
        for(let i=4;i<path.length-1;i+=3){
          const [x,z,w]=path[i],u=x+(rand()-.5)*w,v=z+(rand()-.5)*w;
          const sz=.28+rand()*.29,ang=rand()*.7;
          patch(u,v+.083,sz,sz*.83,'#966e63',6,ang);
          patch(u,v,sz,sz*.83,pick([dust,'#d5a67f','#d1aa8a']),6,ang);
        }
      }
      // 零号哨站的小溪从桥下穿过，浅滩可以直接涉水。
      if(spawn){
        const stream=[[-11.4,8.8],[-8.8,8.6],[-6,4.4],[-4.36,2.27],[-2.6,.3],[-1.10,-1.4],[-1.36,-3.2]];
        d.lineJoin='round';d.lineCap='round';
        for(const [s,col] of [[3.31,'#639260'],[2.94,'#91806e'],[2.65,'#3b7280'],[2.37,'#54acac'],[1.84,'#38999c']]){
          d.strokeStyle=col;d.lineWidth=s;d.beginPath();
          for(const [x,z] of stream)d.lineTo(x,z);d.stroke();
        }
        for(let i=1;i<stream.length;i++)for(let j=0;j<26;j++){
          const r=rand(),a=rand()*tau,[x,z]=stream[i],[u,v]=stream[i-1];
          const r2=j%3===0?1.33:rand();
          patch(x*r+u*(1-r)+cos(a)*r2,z*r+v*(1-r)+sin(a)*r2,.08+rand()*.27,j%3===0?.14:.04,
            j%3===0?pick(['#b4aa84','#928984','#6aa66f']):pick(['#8bdbca','#70bfb5']),6,rand());
        }
      }
      // 边缘渐变到统一的过渡草地，邻居晚于当前区块生成时无需重绘。
      for(let i=0;i<4;i++){
        d.save();d.rotate(pi*i/2);
        const blend=d.createLinearGradient(0,half-1.55,0,half);
        blend.addColorStop(0,'#94856300');blend.addColorStop(1,'#a9ab6c');
        d.fillStyle=blend;d.fillRect(-half,half-1.55,side,1.55);
        d.restore();
      }
      for(const b of t.field.blocks){
        const x=b.x-t.x*side,z=b.z-t.y*side,tree=b.kind==='tree';
        const w=(tree?2.1:1.29)*b.r;
        d.globalAlpha=.26;patch(x+.40*w,z-.27*w,w*1.15,w*.81,'#30274d',9,.2);
        d.globalAlpha=.21;patch(x+.19*w,z-.12*w,w*.88,w*.63,'#29223b',8);
      }
      d.globalAlpha=.31;
      patch(gate.x-side*t.x,gate.z-side*t.y,2.43,1.23,'#241d3c',9);
      patch(chest.x-side*t.x,chest.z-side*t.y,.88,.56,'#241d3c',9);
      if(t.field.site)patch(t.field.site.x-side*t.x,t.field.site.z-side*t.y,1.44,1.04,'#241d3c',9);
      const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=2;
      const plane=new T.Mesh(new T.PlaneGeometry(side,side),climate.shade(new T.MeshBasicMaterial({map:tex})));
      plane.rotation.x=-pi/2;return plane;
    }
    const sheer=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.18,depthWrite:false});
    const landmarks=window.FogLandmarks({g,p,box,cyl,rock,bake,disc,light,mat,sheer});
    const climate=FogClimate.atmosphere({T,scene,mat,sheer,light,glowTex,display});
    const specimens=new Map();
    // 任务道具按部件合并几何。纹样、方向和状态都以地图为准，不消耗布局随机数。
    function questPart(parent,name,make){
      const key='task/'+name;
      let sample=specimens.get(key);
      if(!sample){
        const shape=g();make(shape);
        sample=bake(shape).children[0];sample.userData.prefab=true;
        specimens.set(key,sample);
      }
      const mesh=sample.clone();parent.add(mesh);return mesh;
    }
    function gearBench(a){
      disc(a,0x755450,.06,.026,0,2.16,1.21);
      for(const s of [-1,1]){
        box(a,bark,s*.62,.32,0,.24,.65,.71,.031,0,0,s*.09);
        box(a,0x5b4552,s*.62,.14,0,.3,.13,.79,.02);
        box(a,0xbe7643,0,.65,s*.22,1.87,.19,.42,.026);
        box(a,honey,s*.71,.72,0,.13,.13,.94,.014);
        box(a,0xffca6b,s*.68,.56,.46,.25,.23,.04,.019,pi/4);
      }
      box(a,oak,0,.46,.36,1.7,.19,.17,.02);
      // 倾斜的黄铜齿轮，前面板留出六角轴孔。
      const hub=g(a,0,1.23,-.01);hub.rotation.x=.92;
      cyl(hub,0xad5821,0,0,0,1.16,.24,1.16,.028,1,16);
      for(let j=0;j<8;j++){
        const angle=(j+.5)*pi/4,arm=g(hub,0,0,0,angle);
        box(arm,0xf4a22d,0,.04,.613,.245,.235,.225,.018);
        box(arm,0xffdb62,0,.163,.63,.22,.022,.176);
      }
      cyl(hub,0xffc034,0,.139,0,1.13,.093,1.13,.009,.9,16);
      cyl(hub,0xffea89,0,.19,0,.87,.03,.87,0,1,12);
      cyl(hub,0xa85021,0,.209,0,.75,.031,.75,0,1,12);
      cyl(hub,0xffce58,0,.259,0,.54,.13,.54,.012,.9,6);
      cyl(hub,0x482d3b,0,.33,0,.29,.019,.29,.008,1,6);
      for(let j=0;j<4;j++)box(hub,gold,0,.236,0,.091,.038,.85,0,0,j*pi/4);
    }
    function glassStand(a){
      disc(a,0x574054,.10,.021,-.06,2.34,1.97);
      cyl(a,0x6f647e,0,.16,0,2.08,.28,2.08,.029,.93,8);
      cyl(a,0x433f5c,0,.39,0,1.5,.41,1.5,.035,.89,8);
      cyl(a,0xb17b45,0,.58,0,1.96,.18,1.96,.024,1,12);
      cyl(a,0xfdd07b,0,.715,0,1.98,.099,1.98,.019,1,12);
      cyl(a,0x245165,0,.8,0,1.8,.13,1.8,.02,.94,12);
      cyl(a,0x347d8c,0,.87,0,1.57,.033,1.57,0,1,12);
      for(let j=0;j<4;j++){
        const rim=g(a,0,0,0,j*pi/2);
        box(rim,0xebe3a6,0,.893,.78,.09,.023,.14);
        box(rim,0x99859b,0,.41,.697,.51,.35,.18,.013);
        box(rim,0x89f5e9,0,.44,.796,.15,.15,.025,.012,pi/4);
        box(rim,0x87cec8,.47,.895,.44,.25,.016,.05,0,0,pi/4);
      }
    }
    function pointer(a){
      // 局部 -Z 为北，逆 Y 轴旋转后指向东、南、西。
      box(a,0xffbd35,0,.97,.05,.217,.13,1.13,.029);
      box(a,0xfff8ac,0,1.04,.05,.12,.018,1.11);
      for(const s of [-1,1]){
        box(a,0xffbd35,s*.182,.97,-.404,.215,.137,.75,.022,0,s*.72);
        box(a,0xfff8ac,s*.182,1.045,-.404,.11,.019,.71,0,0,s*.72);
      }
    }
    function targetCrystal(a){
      box(a,0x655477,0,.7,-1.036,.48,.41,.35,.033);
      box(a,0xffcf74,0,.88,-1.036,.53,.123,.436,.017);
      p(a,'o',0x65ffe9,0,1.154,-1.036,.392,.66,.392,.026);
    }
    function spoor(a,dim){
      disc(a,0x59464a,.04,.031,.03,1.98,1.11);
      rock(a,0x5b536b,0,.37,0,1.68,1.05,1.13,.035);
      const slab=g(a,0,.86,0);slab.rotation.x=-.45;
      cyl(slab,0x756d8a,0,0,0,1.32,.39,1.45,.04,.95,8,0,0,pi/2);
      cyl(slab,0x403851,0,0,.207,1.11,.045,1.23,.017,1,8,0,0,pi/2);
      const gem=dim?0x81798a:0x8bffdc;
      rock(slab,gem,0,-.14,.257,.59,.46,.126,.016);
      for(const s of [-1,1]){
        rock(slab,gem,s*.145,.237,.261,.204,.31,.12,.012,-s*.08);
        rock(slab,gem,s*.347,.115,.259,.204,.259,.11,.012,-s*.62);
        const h=s>0?.47:.29;
        cyl(a,0xf7d498,s*.734,h*.45,.357,.15,h,.16,.018,.68,6);
        cyl(a,dim?0x796587:0x1cccc7,s*.734,h,.357,.54,.21,.49,.021,.34,8);
        cyl(a,dim?0x99869a:0xddffb6,s*.734,h+.099,.357,.21,.046,.19);
      }
    }
    function tideGauge(a){
      disc(a,0x57495a,.05,.02,0,1.45,1.15);
      box(a,0x75513c,0,.88,0,.24,1.76,.25,.025);
      box(a,0xffcf74,0,1.72,0,.48,.15,.4,.018);
      for(let j=0;j<5;j++)box(a,0x8ff8e5,.22,.45+j*.25,.03,.36,.065,.12,.008);
      rock(a,0x5fffe0,0,2.01,0,.31,.42,.29,.018);
    }
    function tideGate(a){
      disc(a,0x514557,.06,.025,0,2.25,1.65);
      for(const s of [-1,1])box(a,0x645367,s*.76,.68,0,.3,1.36,.52,.025);
      box(a,0xb27a45,0,.35,0,1.82,.22,.58,.02);
      const wheel=g(a,0,1.22,.12);wheel.rotation.x=pi/2;
      cyl(wheel,0xd79a48,0,0,0,1.28,.19,1.28,.022,1,12);
      cyl(wheel,0x334555,0,.11,0,.91,.08,.91,.012,1,12);
      for(let j=0;j<6;j++)box(wheel,0xffd774,0,.19,.4,.12,.08,.74,.01,0,j*pi/3);
      cyl(wheel,0x8ff8e5,0,.24,0,.28,.13,.28,.014,1,8);
    }
    function tideBeacon(a){
      disc(a,0x4d5262,.06,.02,0,2.1,1.7);
      cyl(a,0x6a6376,0,.26,0,1.45,.46,1.45,.025,.9,8);
      rock(a,0x65ffe3,0,1.04,0,.72,1.34,.72,.025);
      for(let j=0;j<4;j++)box(a,0xffd36c,0,.54,.68,.19,.12,.16,.01,0,j*pi/2);
    }
    function shipwreck(a){
      disc(a,0x3a4d5a,.03,.02,0,3.6,2.2);
      const hull=g(a,0,.22,0);hull.rotation.z=-.09;
      box(hull,0x5e3d32,0,.28,0,2.9,.54,1.34,.035);
      box(hull,0x8a5738,0,.59,0,2.42,.19,1.14,.025);
      for(const s of [-1,1])box(hull,0xc18a4e,s*1.15,.63,0,.18,.42,1.28,.02,0,0,s*.25);
      box(a,0x6a4535,-.25,1.39,0,.17,2.12,.17,.02,0,0,-.17);
      box(a,0xd8c28a,.36,1.68,0,1.05,.74,.08,.015,0,0,-.17);
      box(a,0xffd36c,.61,.77,.24,.65,.42,.52,.02);
      rock(a,0x65ffe3,.61,1.06,.24,.22,.29,.22,.015);
    }
    function eventDevice(a,type,kind){
      if(landmarks.device(a,type,kind))return;
      if(kind==='clue'){tideGauge(a);return}
      if(kind==='main'){tideBeacon(a);return}
      if(kind==='secret'||kind==='warehouse'){shipwreck(a);return}
      if(kind==='crate'){
        disc(a,0x554654,.05,.02,0,1.9,1.6);
        box(a,0x8b5c3d,0,.66,0,1.48,1.3,1.35,.035);
        for(const s of [-1,1])box(a,0xd09a55,s*.52,.67,.7,.14,1.28,.08,.015);
        box(a,0x65ffe3,0,.74,.74,.46,.32,.06,.015);return
      }
      if(kind==='wall'){
        disc(a,0x5d4650,.05,.02,0,2.7,1.6);
        for(let j=0;j<5;j++)rock(a,j%2?0xa65d45:0xc47b54,(j-2)*.48,.65+(j%2)*.3,0,.72,1.3+(j%2)*.4,.72,.03);return
      }
      if(kind==='tree'||kind==='prism'){
        disc(a,0x4d465d,.05,.02,0,1.9,1.6);
        const colors=type==='echo'?[0x82c98c,0xffcf74,0xc99aff]:[0x65ffe3,0xffcf74,0xc99aff];
        rock(a,colors[kind==='tree'?0:1]||0x65ffe3,0,1.05,0,.82,1.75,.82,.03);
        rock(a,0xe8fff2,.25,.76,.25,.32,.68,.32,.018);return
      }
      tideGate(a)
    }
    function questObject(tile,type,point){
      const root=g(tile.root);
      const obj={root,type:type==='tide'?'tide-'+point?.kind:type};
      if(type==='tide'){
        const kind=point.kind;
        if(kind==='gauge')questPart(root,'tide-gauge',tideGauge);
        else if(kind==='west'||kind==='east')obj.wheel=questPart(root,'tide-gate',tideGate);
        else if(kind==='beacon')questPart(root,'tide-beacon',tideBeacon);
        else questPart(root,'tide-wreck',shipwreck);
        obj.light=light(root,0,kind==='wreck'?1.25:2.15,.2,kind==='wreck'?0xffc65c:0x65ffe3,kind==='wreck'?2.2:2.8);
        return obj
      }
      if(['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(type)){
        obj.shell=questPart(root,'event-'+type+'-'+point.kind,a=>eventDevice(a,type,point.kind));
        if(point.kind==='lamp')obj.off=questPart(root,'event-lamp-off',a=>landmarks.device(a,type,'lamp-off'));
        const colors={echo:0x8dffae,fracture:0xffa35c,lantern:0xffd86e,wind:0x9de9ff,cargo:0xffc66e,prism:0xc99aff,furnace:0xff875c};
        obj.light=light(root,0,point.kind==='secret'||point.kind==='warehouse'?1.3:2.1,.2,colors[type],2.7);
        return obj
      }
      if(type==='search'){
        questPart(root,'gear',gearBench).rotation.y=.15;
        obj.light=light(root,0,1.65,.26,0xffb943,2.64);
      }else if(type==='signal'){
        questPart(root,'mirror',glassStand);
        obj.arrow=questPart(root,'arrow',pointer);
        const goal=g(root);obj.goal=goal;
        questPart(goal,'target',targetCrystal);
        light(goal,0,1.23,-1.036,0x4effe3,1.44,.72);
        obj.light=light(root,0,1.28,.1,0x5fffd8,3.39);
      }else{
        obj.bright=questPart(root,'paw',a=>spoor(a,false));
        obj.dim=questPart(root,'old-paw',a=>spoor(a,true));
        obj.light=light(root,0,1.03,.38,0x69ffca,2.34);
      }
      return obj;
    }
    function showQuest(tile,t,player){
      const q=t.quest,active=tile.tasks;
      // 署名：Codex（OpenAI）｜2026-12-25｜允许从第二个任务点先入镜，忽略未生成的槽位。
      for(const o of active)if(o)o.root.visible=false;
      if(!q?.points?.length||!['search','signal','trace','tide','echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type))return;
      const biomeEvent=['echo','fracture','lantern','wind','cargo','prism','furnace'].includes(q.type);
      for(const [i,p] of q.points.entries()){
        if(q.type!=='tide'&&!biomeEvent){
          if(q.type==='search'&&p.done)continue;
          if(q.type==='trace'&&!p.done&&i!==(q.progress??0))continue;
        }
        if((p.x-player.x)**2+(p.z-player.z)**2>100||!inView(p.x,p.z,1.6,3))continue;
        let obj=active[i];
        if(!obj||obj.type!==(q.type==='tide'?'tide-'+p.kind:q.type)){
          if(obj)retire(obj.root);
          obj=active[i]=questObject(tile,q.type,p);
        }
        obj.root.position.set(p.x-t.x*side,q.type==='tide'&&p.kind==='wreck'&&!(q.gates?.west&&q.gates?.east)?-.16:0,p.z-t.y*side);obj.root.visible=true;
        obj.root.userData.point=p;
        const pulse=sin(clock*3.3+i);
        obj.light.material.opacity=.39+.16*pulse;
        if(q.type==='tide'){
          obj.light.visible=p.kind!=='wreck'||!p.done;
          if(p.done)obj.light.material.opacity=.12;
          if(obj.wheel)obj.wheel.rotation.z=p.done?.18:0;
        }else if(biomeEvent){
          obj.light.visible=p.kind==='secret'||p.kind==='warehouse'?q.secretReady&&!p.done:p.kind==='lamp'?q.lit[p.index]:true;
          if(obj.off){
            obj.shell.visible=!!q.lit[p.index];obj.off.visible=!obj.shell.visible;
            obj.light.position.set(0,1.15,.31)
          }
          if(p.kind==='mill')obj.root.rotation.y=-(q.dirs[p.index]||0)*pi/2;
          if(p.kind==='prism')obj.root.rotation.y=(q.colors[p.index]||0)*tau/3;
          if(p.kind==='valve')obj.root.rotation.z=q.valves[p.index]?.22:0;
          if(p.done)obj.light.material.opacity=.1;
        }else if(obj.arrow){
          obj.arrow.rotation.y=-(p.rot||0)*pi/2;
          obj.goal.rotation.y=-(p.goal||0)*pi/2;
          obj.light.material.opacity=p.done?.83+.11*pulse:.044;
        }else if(obj.bright){
          obj.bright.visible=!p.done;obj.dim.visible=!!p.done;obj.light.visible=!p.done;
        }
      }
    }
    function specimen(index,type,variant){
      const key=index+'_'+type+'_'+variant;
      let mesh=specimens.get(key);
      if(mesh)return mesh.clone();
      const prev=seed;
      reseed(key);
      const a=g(),c=palettes[index]||palettes[0];
      if(type==='tree'){
        if(index===1){
          // 盐滩海枣树
          for(let j=0;j<6;j++)cyl(a,j%2?0x956446:0xac7951,j*.057,j*.46+.23,0,.52-j*.031,.5,.52-j*.031,.022,.85,7,-.116);
          for(let j=0;j<9;j++){
            const t=tau*j/9,leaf=g(a,.29,2.71,0,t);
            p(leaf,'o',pick(c.slice(3,7)),0,.31,.93,1.16,.48,2.63,.026,0,0,.08+rand()*.47);
            if(j%3===0)rock(leaf,0xba723d,.16,-.08,.23,.42,.55,.49,.02);
          }
        }else if(index===2){
          for(let j=-1;j<=1;j++){
            const h=j===0?3.54:1.3+rand()*1.4;
            cyl(a,c[3],j*.61,h*.5,.1*j,.71,h,.72,.042,.82,6,j*-.23);
            rock(a,c[5],j*.78,h-.06,.16*j,.68,.72,.69,.03);
            rock(a,0xffdfa7,j*.78,h+.26,.16*j,.62,.29,.58,.016);
          }
        }else if(index===3||index===4||index===5&&variant===2){
          cyl(a,bark,0,1.31,0,.64,2.62,.58,.041,.63,7);
          for(let j=0;j<6;j++){
            const t=tau*j/6;
            rock(a,c[3+j%4],.92*cos(t),2.45+rand()*.48,.83*sin(t),2.41,2.18,2.22,.04,.18,t);
          }
          rock(a,c[6],0,3.7,0,2.79,2.24,2.76,.038);
          if(index===3)for(let j=0;j<7;j++)p(a,'o',0x83f2b5,1.34*cos(tau*j/7),1.70+rand()*.4,1.31*sin(tau*j/7),.26,.69,.26,.014);
        }else if(index===5){
          for(let j=0;j<2;j++){
            const b=g(a,(j-.5)*1.12,-.06,(j-.5)*.44,j*.25);
            box(b,0x905744,0,.68,0,1.21,1.4,1.23,.028);
            for(const m of [-1,1]){
              box(b,oak,m*.55,.69,0,.16,1.43,1.38,.014);
              box(b,honey,0,.69+m*.59,.654,1.21,.15,.12,.018);
            }
            box(b,0xdf9962,0,.69,.646,1.42,.18,.12,.02,.76);
          }
          cyl(a,0x99523c,0,1.96,0,1.19,1.18,1.19,.03,.92,9);
          for(const y of [1.55,2.31])cyl(a,0x4a4057,0,y,0,1.28,.16,1.28,.024);
        }else pine(a,0,0,5.55+rand()*.78,c);
      }else if(type==='crystal'){
        rock(a,0x666482,0,.44,0,2.09,1.26,1.69,.037);
        for(let i=-1;i<2;i++){
          const high=i===0;
          p(a,'o',high?0x72ffe0:0x21c9b3,i*.52,high?1.79:1.6,0,.77,high?2.86:1.88,.73,.034,-i*.4);
        }
      }else{
        const stone=index===2?[0xac5c4c,0xca7353,0xe69966]:[0x79748b,0x66617d,0x898499];
        rock(a,stone[1],0,.63,0,2.26,1.72,2.1,.032,.18,rand());
        rock(a,stone[2],-.25,1.1,-.05,1.93,.97,1.75,.028,-.15,rand());
        if(index!==2&&variant!==1)rock(a,c[0],-.4,1.4,.14,1.38,.46,1.21);
        rock(a,stone[0],.83,.36,.49,.98,.94,1.14,.02);
      }
      bake(a);mesh=a.children[0];specimens.set(key,mesh);
      seed=prev;return mesh.clone();
    }
    function scatter(index,spawn){
      const c=palettes[index]||palettes[0],a=g();
      if(spawn)bridge(a);
      // 地表草丛不参与碰撞，保留主路投影和中间的通行宽度。
      for(let i=0;i<1550;i++){
        const x=(rand()-.5)*side,z=(rand()-.5)*side;
        if(Math.abs(x)<1.72||Math.abs(z)<1.72)continue;
        if(spawn&&x<.55&&x>-11&&Math.abs((x+2.6)*.76+(z-.3)*.66)<1.89)continue;
        const s=.38+rand()*.73;
        if(i%12===1){
          rock(a,0x706880,x,.16*s,z,1.11*s,.71*s,1.13*s,.013,0,rand());
          rock(a,c[0],x,.39*s,z,.97*s,.34*s,1.02*s);
        }else if(i%11===2){
          for(let j=0;j<2;j++){
            const u=x+rand()*.48-.24,v=z+rand()*.47,h=.17+rand()*.28;
            cyl(a,0xfde7b5,u,h*.5,v,.12,h,.12,0,.77,5);
            cyl(a,index===3?0x66f3d4:0xf87530,u,h,v,h*1.48,.24,h*1.48,.012,.24,6);
          }
        }else{
          for(let j=-1;j<2;j++)p(a,'o',pick([c[2],c[3],c[5],c[6]]),x+j*s*.17,.16*s,z,.28*s,.79*s,.35*s,0,-.7*j);
          if(i%3===0)p(a,'i',pick([0xfff9ba,0xffb456,0xff9b7a]),x,.55*s,z,.28,.25,.29);
        }
      }
      const sign=g(a,-1.95,0,2.65,.2);
      cyl(sign,bark,0,.69,0,.20,1.46,.2,.024,.96,6);
      for(const i of [-1,1]){
        box(sign,i<0?oak:0xd3965e,.17*i,.95+i*.215,.04,1.23,.37,.18,.022,.05*i);
        box(sign,0xffe5aa,.28*i,.95+i*.215,.146,.53,.061,.02);
        for(const j of [-1,1])box(sign,0xffe5aa,.55*i,.95+i*.215+j*.062,.15,.22,.063,.02,0,-i*j*.65);
      }
      return bake(a)
    }
    function fringe(){
      const a=g(),fluff=g(a);
      const count=Math.ceil(side/1.35);
      for(let i=0;i<=count;i++){
        const x=-half+side*i/count,s=1+rand()*.48;
        cyl(fluff,pick([0x676383,0x82798b,0x514966]),x,-1.68,0,1.85,3.25,.8,.023,.97,6,0,rand());
        rock(fluff,0x686182,x,-1.3,.23,1.4,1.56,1.39);
        for(let j=0;j<2;j++){
          // 雾墙以多层半透明软边粒子包住尚未开启的地块。
          const m=light(a,x+rand(),rand()*.77-.34,1.4+rand()*2.9,0xa595cd,7.5*s,.25);
          m.material.blending=T.NormalBlending;
        }
      }
      bake(fluff);return a;
    }
    const lands=new Map(),units=new Map(),known=new Map();
    function retire(node){
      node.traverse(o=>{
        // 释放专属实例矩阵，原型几何统一归 specimens 所有。
        if(o.isInstancedMesh){o.dispose();return}
        if(o.isSprite)o.material.dispose();
        if(!o.isMesh||o.userData.prefab)return;
        o.geometry.dispose();
        if(o.material!==mat&&o.material!==sheer){
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      node.removeFromParent();
    }
    // 模型加载占位符、共享 GLB 的引用计数由 FogActors 管理。光圈和脚下标记归本场景。
    function retireUnit(key,unit){
      units.delete(key);
      unit.model?.dispose?.();
      retire(unit.foe);
    }
    function makeTideWater(root,t){
      const w=t.field.tide,group=g(root),items=[];
      const spans=[
        {a:-half,b:w.westX-w.halfWidth,side:'fixed'},
        {a:w.westX-w.halfWidth,b:w.westX+w.halfWidth,side:'west'},
        {a:w.westX+w.halfWidth,b:w.eastX-w.halfWidth,side:'fixed'},
        {a:w.eastX-w.halfWidth,b:w.eastX+w.halfWidth,side:'east'},
        {a:w.eastX+w.halfWidth,b:half,side:'fixed'}
      ];
      for(const [i,s] of spans.entries()){
        const width=s.b-s.a,mid=(s.a+s.b)/2;
        const water=g(group,mid,.12,w.z);
        box(water,i%2?0x2c7c8d:0x327f91,0,0,0,width,.13,w.depth);
        box(water,0x68b8b6,0,.085,-w.depth/2+.18,width,.035,.2);
        const path=g(group,mid,.09,w.z);
        box(path,0xd9c18a,0,0,0,width,.12,w.depth);
        for(let n=0;n<Math.floor(width/3);n++)box(path,0xb69e74,-width/2+1.4+n*3,.08,(n%2?1:-1)*2.6,.8,.08,.55);
        bake(water);bake(path);
        items.push({water,path,side:s.side})
      }
      return {root:group,items}
    }
    function wayStation(root,f,x,z){
      const s=f.site,teal=0x25abae,mint=0x83ffeb,sand=0xffe9ab;
      const posts=g(root);
      for(const i of [1,Math.floor(f.trail.length/2)]){
        const a=f.trail[i],b=f.trail[i+1],angle=Math.atan2(b.z-a.z,b.x-a.x);
        const sign=g(posts,a.x-x-.78*sin(angle),0,a.z-z+.78*cos(angle),.12);
        disc(sign,0x6f5453,0,.022,0,.57,.39);
        cyl(sign,bark,0,.55,0,.15,1.13,.15,.022,1,6);
        box(sign,honey,0,.61,0,.21,.11,.21,.015);
        box(sign,0x177c88,0,1.08,0,.62,.62,.13,.03,pi/4);
        box(sign,mint,0,1.08,.09,.32,.32,.06,.012,pi/4);
        box(sign,teal,0,1.08,.13,.13,.13,.02,0,pi/4);
        // 贴地的短箭头总是指向支路深处，镜像地形也使用实际路径方向。
        const chevron=g(posts,a.x-x,.039,a.z-z,-angle);
        for(const j of [-1,1])box(chevron,mint,0,0,j*.14,.42,.035,.12,.01,0,j*.73)
      }
      bake(posts);
      const frame=g(root,s.x-x,0,s.z-z,-.23);
      const active=g();
      let color=mint,height=1.32;
      // 署名：Codex（OpenAI）｜2026-12-25｜初航的红白海灯、铜栏与可点亮的透镜。
      if(s.beacon){
        height=2.79;color=0xffca5f;
        const rim=0x39384a,red=0xb44d33,ivory=0xf3dfb4;
        cyl(frame,rim,0,.13,0,2.06,.26,2.06,.022,.9,10);
        for(let j=0;j<4;j++){
          const w=1.59-j*.13;
          cyl(frame,j%2?red:ivory,0,.50+j*.47,0,w,.48,w,.012,1-.13/w,10)
        }
        box(frame,rim,0,.63,.74,.4,.78,.15,.024);
        box(frame,honey,0,.68,.83,.23,.38,.05,.014);
        cyl(frame,rim,0,2.2,0,1.78,.18,1.78,.02,1,10);
        cyl(frame,honey,0,2.29,0,1.72,.06,1.72,.014,1,10);
        cyl(frame,0x347283,0,height,0,.92,.91,.92,.02,1,8);
        cyl(active,0xffef9c,0,height,0,1.02,.93,1.02,.012,1,8);
        for(let j=0;j<8;j++){
          const a=j*pi/4+pi/8;
          box(frame,rim,.54*sin(a),height,.54*cos(a),.068,1.04,.068);
          box(frame,honey,.78*sin(a),2.48,.78*cos(a),.05,.35,.05);
          box(frame,rim,.72*sin(a+pi/8),2.66,.72*cos(a+pi/8),.61,.05,.05,0,0,a+pi/8)
        }
        cyl(frame,rim,0,3.32,0,1.6,.12,1.6,.012,1,8);
        cyl(frame,red,0,3.62,0,1.66,.54,1.66,.016,.14,8);
        cyl(frame,honey,0,3.97,0,.13,.32,.13,.012,1,6);
        p(frame,'o',honey,0,4.16,0,.22,.24,.22)
      }else if(s.kind==='cart'){
        // 双轮木车、黄铜包角和成捆的票券。
        box(frame,bark,0,.47,0,1.91,.18,1.16,.032);
        for(const j of [-1,1]){
          const axle=g(frame,0,.46,j*.69);
          cyl(axle,dark,0,0,0,1.02,.19,1.02,.018,1,10,0,0,pi/2);
          cyl(axle,oak,0,0,.09*j,.71,.13,.71,.013,1,10,0,0,pi/2);
          cyl(axle,gold,0,0,.16*j,.28,.12,.28,.014,1,8,0,0,pi/2);
          for(let n=0;n<2;n++)box(frame,n?oak:bark,0,.64+.24*n,j*.52,1.99,.2,.14,.023);
          box(frame,oak,j*.89,.79,0,.15,.58,.99,.018);
          box(frame,honey,j*.77,.78,.61,.14,.65,.12,.014);
          box(frame,bark,1.3,.35,.32*j,1.16,.11,.13,.018,-.34)
        }
        for(const j of [-1,1]){
          box(active,j<0?teal:0xe8ae4a,.4*j,1.08,0,.7,.68,.76,.026);
          box(active,sand,.4*j,1.09,0,.12,.69,.79,.007)
        }
        box(active,sand,-.08,1.5,.22,.85,.38,.05,.018,.12,0,-.38);
        box(active,teal,-.08,1.5,.261,.2,.2,.05,0,.91,0,-.38)
      }else if(s.kind==='camp'){
        color=0xff9849;height=.69;
        for(let n=0;n<9;n++){
          const a=tau*n/9;
          rock(frame,n%2?0x7f7087:0xaaa09c,.83*cos(a),.17,.65*sin(a),.51,.42,.44,.018,0,a)
        }
        for(const j of [-1,1]){
          cyl(frame,bark,0,.26,0,.27,1.33,.27,.024,1,7,pi/2,j*.7);
          p(active,'o',0xf55029,.23*j,.64,0,.64,.99,.56,.014,j*.31);
        }
        p(active,'o',0xffab25,0,.89,-.035,.73,1.44,.69,.013,-.19);
        p(active,'o',0xffed72,.06,.66,.31,.48,.88,.39);
        for(let i=0;i<4;i++)p(active,'o',sand,.34*cos(i*4),1.29+.14*i,.2*sin(i*3),.09,.16,.09)
      }else{
        height=1.75;
        for(let n=0;n<3;n++)cyl(frame,[dark,0x787699,0xe0b75b][n],0,.18+.3*n,0,1.91-n*.34,.31,1.91-n*.34,.022,.87,8);
        for(const j of [-1,1]){
          box(frame,0x46748a,j*.6,1.1,0,.23,.94,.34,.02,-j*.21);
          box(frame,honey,j*.69,1.56,0,.29,.22,.42,.02,-j*.21)
        }
        p(active,'o',teal,0,height,0,.9,1.45,.9,.028,0,pi/4);
        p(active,'o',mint,0,height,.15,.56,1.09,.56,0,0,pi/4);
        for(let j=0;j<5;j++)p(active,'o',sand,.71*sin(j*2),1.94+.17*sin(j*3),.69*cos(j*2),.12,.22,.12)
      }
      bake(frame);bake(active);frame.add(active);
      const glow=light(active,0,height,.12,color,s.beacon?5.7:s.kind==='camp'?3.45:2.61,.67);
      return {frame,active,glow}
    }
    // 署名：Codex（OpenAI）｜2026-12-25｜接入 v0.12.0 八地声景中的商摊和摊主。
    // 署名：Codex（OpenAI）｜2026-12-25｜四类商摊、摊主动作与流浪商离开后的留物，供探索场景合并烘焙。
    function marketStall(root,merchant,x,z){
      const local=merchant.type==='local',night=merchant.type==='black',road=merchant.type==='rover';
      const dye=[0x289767,0x2598b2,0xca5032,0x884d9d,0xa87120,0x3365a2,0x6362bc,0xa02b43];
      const cloth=local?dye[merchant.biome]||dye[0]:night?0x553078:road?0xe39025:0xcd4540;
      const trim=night?0x25263f:road?0x256779:0xffe6ab,wood=night?0x43324d:bark;
      const jewel=night?0xff83ef:road?0x7bffec:local?0xc5ff85:0xffda62;
      const frame=g(root,merchant.x-x,0,merchant.z-z,-.13);
      const shop=g(frame),stand=g(shop),seller=g(shop,.01,0,.05),lantern=g(shop,.77,1.85,-.04);
      const empty=road?g(frame):null;
      const phase=merchant.x*.24+merchant.z*.39;
      const coin=(a,u,v,w,d)=>cyl(a,gold,u,v,w,d,.04,d,.009,1,8);

      // 后侧棚面只罩住货架，给俯视镜头留出摊主的脸和桌面。
      disc(stand,0x664254,0,.046,0,2.13,1.53);
      for(const h of [-1,1]){
        cyl(stand,wood,h*.77,1.014,-.39,.11,1.93,.11,.022,1,7);
        for(const y of [.29,1.89])cyl(stand,honey,h*.77,y,-.39,.15,.11,.15,.01);
        box(stand,oak,h*.77,1.81,-.24,.07,.55,.07,.013,0,0,.63);
      }
      box(stand,wood,0,1.91,-.07,1.92,.11,.11,.017);
      if(road){
        // 流浪商在车架上撑一柄偏心的六角伞，收摊后留下打包的行囊。
        cyl(stand,cloth,-.08,2.15,-.37,2.1,.55,1.19,.033,.08,6);
        cyl(stand,trim,-.08,1.91,-.37,2.12,.14,1.2,.015,.97,6);
        p(stand,'o',gold,-.08,2.46,-.37,.2,.32,.2,.014);
        for(const h of [-1,1]){
          cyl(stand,ink,h*.79,.38,.24,.71,.14,.71,.018,1,10,pi/2);
          cyl(stand,honey,h*.86,.38,.24,.53,.08,.53,.009,1,10,pi/2);
          cyl(stand,trim,h*.91,.38,.24,.26,.09,.26,.009,1,8,pi/2);
        }
        disc(empty,0x694552,0,.046,0,1.57,1.06);
        box(empty,trim,0,.32,.04,1,.49,.69,.025);
        cyl(empty,cloth,0,.67,-.06,.37,1.09,.37,.024,1,9,pi/2);
        for(const h of [-1,1])box(empty,oak,h*.29,.44,.025,.11,.82,.75,.013);
        const note=g(empty,.02,.56,.38,-.13);
        note.rotation.x=-.5;
        box(note,0xffe6ab,0,0,0,.49,.35,.05,.016,-.1);
        for(const h of [-1,1])box(note,wood,.04,h*.05,.03,.175,.04,.03,0,-h*.6);
        bake(empty);
      }else{
        for(let i=-3;i<=3;i++){
          const c=i%2?cloth:trim,u=i*.29;
          box(stand,c,u,2.13,-.42,.294,.105,.92,.011,0,0,.39);
          box(stand,c,u,1.885,.007,.29,.19,.08,.012);
          if(night)p(stand,'o',cloth,u,1.785,.012,.29,.32,.09,.011);
          else cyl(stand,c,u,1.815,.01,.273,.078,.21,.009,1,8,0,0,pi/2);
        }
        // 货币、地方花叶、黑市独眼，远看也能分辨的招牌。
        const sign=g(stand,0,2.19,-.07);
        sign.rotation.x=-.39;
        cyl(sign,gold,0,0,0,.64,.083,.64,.022,1,8,0,0,pi/2);
        cyl(sign,night?ink:cloth,0,0,.05,.51,.058,.51,0,1,8,0,0,pi/2);
        if(local){
          for(const h of [-1,1])rock(sign,jewel,h*.082,.021,.097,.145,.305,.085,.01,-h*.61);
          p(sign,'o',gold,0,-.1,.108,.15,.21,.085,.01);
        }else if(night){
          rock(sign,jewel,0,0,.107,.47,.247,.101,.01);
          p(sign,'o',ink,0,0,.16,.105,.27,.054);
          for(const h of [-1,1])p(sign,'o',gold,h*.26,.2,.021,.12,.35,.11,.015,-h*.55);
        }else{
          box(sign,gold,0,0,.096,.25,.25,.063,.01,pi/4);
          box(sign,wood,0,0,.135,.091,.09,.027,0,pi/4);
        }
      }

      box(stand,wood,0,.409,.43,1.48,.61,.44,.026);
      for(const h of [-1,1])box(stand,oak,h*.64,.385,.661,.111,.656,.065,.012);
      box(stand,night?dark:oak,0,.743,.439,1.71,.137,.605,.023);
      box(stand,cloth,0,.535,.743,.579,.521,.043,.013);
      for(const h of [-1,1])box(stand,gold,h*.22,.534,.77,.031,.513,.017);
      box(stand,gold,0,.541,.777,.193,.193,.041,.011,pi/4);
      box(stand,cloth,0,.541,.805,.08,.08,.021,0,pi/4);
      for(let i=0;i<3;i++)coin(stand,.536,.835+.042*i,.526,.273);
      coin(stand,.327,.842,.6,.174);
      if(night||local){
        cyl(stand,honey,-.524,.885,.435,.421,.133,.348,.013,1.18,8);
        for(let i=-1;i<=1;i++)p(stand,'o',i?cloth:jewel,-.518+.123*i,i?1.022:1.093,.45,.173,i?.295:.481,.183,.013,-.48*i);
      }else if(road){
        for(let i=0;i<2;i++){
          const scroll=g(stand,-.515,.909+.137*i,.455,.21-.49*i);
          cyl(scroll,0xffe6ab,0,0,0,.175,.52,.175,.015,1,7,pi/2);
          cyl(scroll,cloth,0,0,0,.204,.101,.204,.009,1,7,pi/2);
        }
      }else{
        rock(stand,0xe45354,-.535,.977,.446,.339,.355,.349,.019);
        cyl(stand,0xffe5ac,-.535,1.152,.446,.156,.155,.156,.014);
        cyl(stand,honey,-.535,1.253,.446,.21,.067,.21,.01);
        for(const a of [0,pi/2])box(stand,0xfff4bf,-.535,1,.605,.15,.048,.045,0,a);
      }
      bake(stand);

      // 摊主共用短斗篷轮廓，各自配兜帽、草帽、头巾或鸭舌帽。
      cyl(seller,cloth,0,.68,0,.763,1.032,.631,.027,.75,9);
      for(const h of [-1,1]){
        rock(seller,cloth,h*.316,.925,.093,.25,.439,.387,.017,-h*.311);
        rock(seller,night?dark:0xf4b476,h*.269,.934,.293,.214,.187,.23,.015);
      }
      const face=g(seller,0,1.355,.059);
      face.rotation.x=-.24;
      p(face,'r',night?cloth:wood,0,.027,-.025,.873,.803,.713,.024);
      rock(face,night?ink:0xffc38b,0,.027,.175,.729,.608,.451,.017);
      for(const h of [-1,1]){
        rock(face,night?jewel:ink,h*.139,.055,.386,.078,.147,.058,.006);
        if(!night)rock(face,0xe98166,h*.207,-.039,.353,.098,.036,.045);
      }
      cyl(face,night?0x843587:road?trim:cloth,0,-.238,.123,.65,.16,.624,.012,.97,9);
      if(night){
        cyl(face,cloth,0,.355,-.048,.776,.417,.676,.021,.056,7,.27);
        p(face,'o',gold,.041,.258,.292,.137,.211,.121,.011);
      }else if(local){
        cyl(face,honey,0,.328,0,.974,.342,.901,.022,.06,9);
        rock(face,jewel,-.244,.456,.147,.136,.42,.115,.011,.77);
      }else if(road){
        cyl(face,trim,0,.271,0,.872,.229,.753,.023,.91,9,-.107);
        rock(face,cloth,.028,.386,-.031,.738,.345,.667,.018);
        p(face,'o',gold,.111,.326,.372,.179,.212,.125,.011);
      }else{
        cyl(face,cloth,0,.326,0,.749,.269,.677,.017,1.071,8);
        cyl(face,trim,0,.217,.111,.807,.084,.706,.016,1,9);
        box(face,gold,0,.328,.359,.146,.146,.049,.009,pi/4);
      }
      bake(seller);
      cyl(lantern,wood,0,-.169,0,.035,.336,.035);
      for(const h of [-1,1])cyl(lantern,gold,0,-.455+h*.183,0,.269,.067,.269,.012,1,6);
      cyl(lantern,jewel,0,-.455,0,.238,.335,.238,.012,1,6);
      p(lantern,'o',gold,0,-.729,0,.088,.206,.09,.01);
      bake(lantern);
      const glow=light(lantern,0,-.455,.081,jewel,1.18,.579);
      const pieces=[stand,seller,lantern];
      function tick(clock,player,m){
        const away=road&&!!m.away;
        shop.visible=!away;
        if(empty)empty.visible=away;
        const dx=player.x-m.x,dz=m.z-player.z;
        const hidden=Math.abs(dx)<1.38&&dz>.18&&dz<3.21;
        if(away){empty.children[0].material=hidden?sheer:mat;return}
        for(const part of pieces)part.children[0].material=hidden?sheer:mat;
        const time=clock+phase;
        seller.position.y=.021*sin(time*2.65);
        seller.rotation.y=.13+(dx*dx+dz*dz<18?cl(dx*.23,-.48,.48):.108*sin(time*1.61));
        lantern.rotation.z=.105*sin(time*2.04);
        glow.material.opacity=hidden?.08:.51+.12*sin(time*3.91);
      }
      return {frame,tick};
    }

// 署名：Codex（OpenAI）｜2026-12-25｜分区入口的铜顶拱门、灯芯、双扇门与遮挡淡化。
function seaDock(root,t,x,z){
 const d=t.field.door,ink=0x28253b,trim=0xffd688;
 const cloth=[0x258574,0x268eae,0xca5539,0xb54630,0x5b69c5,0xae4173,0x7551ad,0x157c93][t.district]||0x258574;
 const glow=[0x98fff2,0xaafffa,0xffdb8a,0xffb062,0x90f8ff,0xffc560,0xf7d7ff,0xcaffff][t.district]||0x99ffff;
 const gate=g(root,d.x-x,.015,d.z-z),frame=g(gate),doors=[];
 disc(frame,0x514154,0,.014,0,2.48,1.91);
 for(let j=0;j<3;j++)box(frame,j===2?0xb09986:0x8e797d,0,.055+j*.095,.49-j*.22,1.66-j*.07,.11,.85,.026);
 box(frame,ink,0,1.26,-.1,1.79,2.14,.56,.06);
 box(frame,glow,0,1.2,.2,1.15,1.96,.05);
 for(const k of [-1,1]){
   const leaf=g(gate,.56*k,0,.25);doors.push(leaf);
   box(leaf,0x7a4345,-k*.264,1.22,0,.51,1.86,.08,.025);
   for(const h of [.55,1.82])box(leaf,trim,-k*.265,h,.056,.52,.086,.067,.02);
   box(leaf,0xffeb98,-k*.42,1.18,.075,.095,.15,.12,.018);
   cyl(frame,0x73434a,k*.733,1.23,.22,.27,2.19,.27,.035,1,8);
   for(const h of [.32,1.86,2.18])cyl(frame,trim,k*.733,h,.22,.36,.16,.36,.024);
   box(frame,cloth,k*.56,2.56,0,1.43,.32,1.7,.046,-k*.43);
   box(frame,trim,k*.58,2.47,0,1.47,.127,1.81,.035,-k*.43);
   cyl(frame,glow,k*.974,1.84,.57,.234,.41,.234,.023,.84,6);
   for(const h of [1.6,2.08])cyl(frame,trim,k*.974,h,.57,.293,.1,.293,.018,.8,6);
 }
 box(frame,trim,0,2.91,0,.24,.27,1.9,.035);
 cyl(frame,ink,0,2.56,.88,.84,.14,.84,.033,1,8,0,0,pi/2);
 cyl(frame,trim,0,2.56,.97,.68,.08,.68,.018,1,8,0,0,pi/2);
 cyl(frame,cloth,0,2.56,1.025,.55,.05,.55,0,1,8,0,0,pi/2);
 const needle=g(gate,0,2.56,1.07);
 p(needle,'o',glow,0,0,0,.21,.59,.12,.023);
 const parts=[frame,needle,...doors];parts.forEach(bake);
 const shine=light(gate,0,1.21,.49,glow,2.84);
 return {tick(run,clock,player){
  const dx=player.x-d.x,dz=d.z-player.z,near=dx*dx+dz*dz<6,hidden=Math.abs(dx)<1.28&&dz>.21&&dz<3.45;
  for(const a of parts)a.children[0].material=hidden?sheer:mat;
  needle.rotation.z=(t.biome-3)*.36+sin(clock*1.7)*.26;
  doors.forEach((a,i)=>a.rotation.y=(i?1:-1)*(near?1.19:.12));
  shine.material.opacity=hidden?.05:near?.64:.24+.08*sin(clock*2.8)
 }}
}

    // 地标选址后再合批。同一原型的可见实体共用一次绘制；遮住角色的少数透明物件仍逐件排序。
    function batchBlocks(root,blocks){
      const groups=new Map();
      for(const b of blocks){
        const {mesh}=b;
        mesh.updateMatrix();
        b.matrix=mesh.matrix;b.mesh=null;
        let group=groups.get(mesh.geometry);
        if(!group){
          group={slots:[],capacity:0,inst:null};
          groups.set(mesh.geometry,group);
        }
        b.group=group;group.capacity++;
      }
      for(const [geometry,group] of groups){
        const inst=group.inst=new T.InstancedMesh(geometry,mat,group.capacity);
        // 逐件 inView 已裁剪，动态收紧实例列表后不能使用上帧的包围球。
        inst.frustumCulled=false;inst.matrixAutoUpdate=false;
        inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
        root.add(inst);
      }
      return Array.from(groups.values());
    }
    function makeTile(t,spawn,run){
      const x=t.x*side,z=t.y*side,index=t.biome,C=palettes[index]||palettes[0],f=t.field;
      reseed(run,x,z,index,'ground');
      const root=g(scene,x,0,z),blocks=[],walls=new Map();
      root.add(atlas(t,C,spawn),scatter(index,spawn),FogTerrain.build(t,spawn,{g,bake,p,box,rock,cyl}));
      const {gate,portal,bars}=gateMesh(C),{cache,lid,treasureLight}=treasure();
      root.add(gate,cache);gate.position.set(f.gate.x-x,0,f.gate.z-z);cache.position.set(f.chest.x-x,.04,f.chest.z-z);
      lid.rotation.x=t.chest?-1.62:0;
      // 署名：Codex（OpenAI）｜2026-12-25｜归途传送门随时可用，雾墙独立消耗核心。
      bars.position.y=-3.68;bars.visible=false;
      for(const b of f.blocks){
        const mesh=specimen(index,b.kind,Math.floor(rand()*3));
        mesh.userData.prefab=true;
        mesh.position.set(b.x-x,0,b.z-z);
        mesh.rotation.y=rand()*tau;
        mesh.scale.setScalar(b.r);
        blocks.push({mesh,x:b.x,z:b.z,r:b.r,h:(b.kind==='tree'?5.2:b.kind==='rock'?1.55:2.85)*b.r});
      }
      const landmark=landmarks.place(root,t,blocks,x,z),batches=batchBlocks(root,blocks);
      const tide=t.quest?.type==='tide'?makeTideWater(root,t):null;
      const pollution=t.polluted?light(root,0,2.4,0,0xc072ff,22,.18):null;
      const station=f.site?wayStation(root,f,x,z):null;
      const dock=f.door?seaDock(root,t,x,z):null;
      const stall=f.merchant?marketStall(root,f.merchant,x,z):null;
      return {root,field:f,blocks,batches,landmark,gate,portal,bars,cache,lid,treasureLight,walls,tasks:[],tide,pollution,station,stall,dock,used:clock};
    }
    const opposite=[[0,1],[1,0],[0,-1],[-1,0]];
    function drawTile(t,spawn,player,run,key){
      const x=t.x*side,z=t.y*side;
      let tile=lands.get(key);
      if(!inView(x,z,half+1,half+6)){
        if(tile)tile.root.visible=false;
        return;
      }
      if(!tile){tile=makeTile(t,spawn,run);lands.set(key,tile)}
      tile.used=clock;tile.root.visible=true;
      const {blocks,root,portal,bars,lid,treasureLight,walls,tide,pollution}=tile;
      portal.material.opacity=.79+.091*sin(clock*2.9);
      chestFx(tile,t);
      const site=t.field.site;
      tile.dock?.tick(run,FogArt.reduced()?0:clock,player);
      const vendor=t.field.merchant;tile.stall?.tick(clock,player,vendor);
      if(tile.station){
        const {frame,active,glow}=tile.station;
        active.visible=site.beacon?!!site.lit:!site.used;
        glow.material.opacity=.6+.15*sin(clock*3.8);
        if(site.kind==='tower'&&!site.beacon)active.position.y=.09*sin(clock*2.5);
        if(site.kind==='camp')active.scale.y=1+.06*sin(clock*8.7)+.04*sin(clock*6.1);
        const cover=Math.abs(site.x-player.x)<1.19&&site.z>player.z+.25&&site.z-player.z<2.3;
        frame.children[0].material=active.children[0].material=cover?sheer:mat;
        if(cover)glow.material.opacity=.12
      }
      if(pollution)pollution.visible=t.field.mobs.some(m=>!m.dead);
      if(tide){
        const gates=t.quest.gates||{},both=gates.west&&gates.east;
        for(const [i,item] of tide.items.entries()){
          const open=item.side==='west'?gates.west:item.side==='east'?gates.east:false;
          item.water.visible=!both&&!open;item.path.visible=both||open;
          item.water.position.y=.12+sin(clock*1.7+i)*.025;
        }
      }
      showQuest(tile,t,player);
      for(const group of tile.batches){group.inst.count=0;group.dirty=false}
      for(const b of blocks){
        if(b.mesh)b.mesh.visible=false;
        if(!inView(b.x,b.z,2.6,2.6+b.h))continue;
        const dz=b.z-player.z;
        // 署名：Codex（OpenAI）｜2026-12-24｜避免树冠遮住角色或正在靠近的敌人。
        const hides=(Math.abs(b.x-player.x)<1.68*b.r+.62&&dz>.25&&dz<b.h*1.2+.28)||
          t.field.mobs.some(m=>!m.dead&&m.state==='chase'&&Math.abs(m.x-b.x)<1.75*b.r+.45&&
            b.z-m.z>.25&&b.z-m.z<b.h*1.2+.28)||
          (site&&Math.abs(b.x-site.x)<1.8*b.r+.78&&b.z-site.z>.22&&b.z-site.z<b.h*1.2+.28)||
          (t.field.door&&Math.abs(b.x-t.field.door.x)<1.85*b.r+1&&b.z>t.field.door.z&&b.z-t.field.door.z<b.h*1.2+.28)||
          (vendor&&Math.abs(b.x-vendor.x)<1.8*b.r+.8&&b.z-vendor.z>.22&&b.z-vendor.z<b.h*1.2+.28)||
          tile.tasks.some(({root})=>{
            if(!root.visible)return false;
            const p=root.userData.point;
            return Math.abs(b.x-p.x)<1.75*b.r+.72&&b.z-p.z>.21&&b.z-p.z<b.h*1.2+.28
          });
        const group=b.group,inst=group.inst;
        if(hides){
          if(!b.mesh){
            b.mesh=new T.Mesh(inst.geometry,sheer);b.mesh.userData.prefab=true;
            b.mesh.matrixAutoUpdate=false;b.mesh.matrix.copy(b.matrix);
            root.add(b.mesh);
          }
          b.mesh.visible=true;
        }else{
          const slot=inst.count++;
          if(group.slots[slot]!==b.matrix){
            group.slots[slot]=b.matrix;
            inst.setMatrixAt(slot,b.matrix);group.dirty=true;
          }
        }
      }
      for(const group of tile.batches){
        group.inst.visible=group.inst.count>0;
        if(group.dirty)group.inst.instanceMatrix.needsUpdate=true;
      }
      tile.landmark?.update(FogArt.reduced()?0:clock,player,inView,t);
      tile.gate.children[0].children[0].material=(Math.abs(t.field.gate.x-player.x)<2.16&&
        t.field.gate.z>player.z+.22&&t.field.gate.z-player.z<3.45)?sheer:mat;
      for(let j=0;j<4;j++){
        const [dx,dz]=opposite[j],nx=t.x+dx,nz=t.y+dz;
        let wall=walls.get(j);
        const show=!known.has(nx+','+nz)&&inView(x+half*dx,z+half*dz,dx?5:half+4,dz?5:half+5);
        if(show&&!wall){
          reseed(run,key,j,'cliff');wall=fringe();wall.position.set(half*dx,0,half*dz);wall.rotation.y=j*pi/2;
          root.add(wall);walls.set(j,wall);
        }
        if(wall)wall.visible=show;
      }
    }
    function showMobs(t,zone,player,ease,dt){
      for(const m of t.field.mobs){
        if(m.dead||(m.x-player.x)**2+(m.z-player.z)**2>144||!inView(m.x,m.z,2,4))continue;
        // 署名：Codex（OpenAI）｜2026-12-25｜同一支路观察不同物种时换用对应轻量模型。
        const key=zone+'/'+m.id;
        let unit=units.get(key);
        if(unit&&unit.kind!==m.kind){retireUnit(key,unit);unit=null}
        if(!unit){
          unit=createFoe(m.kind);scene.add(unit.foe);
          unit.zone=zone;unit.kind=m.kind;
          unit.foeModel.rotation.y=m.face??0;units.set(key,unit);
        }
        unit.mob=m;
        const {foe,foeModel,alert,foeAura}=unit;
        const chasing=m.state==='chase', drift=sin(clock*(chasing?9.3:3.45)+m.x*.24);
        foe.visible=true;foe.position.set(m.x,.055,m.z);
        foeModel.position.y=.08+drift*.055+(['moth','hawks'].includes(m.kind)?.28+.151*drift:0);
        const delta=(m.face??0)-foeModel.rotation.y;
        foeModel.rotation.y+=Math.atan2(sin(delta),cos(delta))*ease;
        if(unit.model)unit.model.step(dt*(chasing?1.42:1),chasing?1:.72);
        else foeModel.scale.y=1+(chasing?.075:.039)*drift;
        foeAura.material.opacity=chasing?.67+.21*drift:.13;
        alert.visible=chasing;
      }
    }
    const marker=new T.Mesh(new T.RingGeometry(.288,.352,22),new T.MeshBasicMaterial({color:0xffef8f,side:T.DoubleSide}));
    marker.rotation.x=-pi/2;scene.add(marker);
    hero.scale.setScalar(.68);
    scene.background=new T.Color(0x716e98);scene.fog=new T.Fog(0xa599bb,35,47);
    let W=1,H=1,clock=0,step=0,walk=0,view=1,dead=false,cx=0,cz=0,current=null;
    // 署名：Codex（OpenAI）｜2026-12-24｜将焦点移至人物肩部，给头顶交互点和门塔留出画幅。
    const tmp=new V(),slope=.695,eye=32,focus=1.45;
    // 署名：Codex（OpenAI）｜2026-12-25｜最大镜头范围 34.8 × 37.5，额外留出雨线的长度和亮点半径。
    // 署名：Codex（OpenAI）｜2026-12-26｜竖屏按水平视距展开，天气覆盖随正交视锥变化。
    const weatherTilt=1/Math.tan(slope);
    const inView=(x,z,ex,ez)=>Math.abs(x-cx)<cam.right+ex&&Math.abs(z-cz)<cam.top/sin(slope)+ez;
    function camera(player,dt,jump){
      const w=canvas.clientWidth||W||1,h=canvas.clientHeight||H||1;
      if(w!==W||h!==H){
        W=w;H=h;gl.setSize(w,h,false);
      }
      if(jump||Math.hypot(player.x-cx,player.z-cz)>8){cx=player.x;cz=player.z}
      const ease=1-Math.exp(-dt*9.8);
      cx+=(player.x-cx)*ease;cz+=(player.z-cz)*ease;
      const target=cl(player.view??1,.85,1.2);
      view=jump||Math.abs(view-target)<.0003?target:view+(target-view)*(1-Math.exp(-dt*16));
      const height=cl(14*H/W,min(12.03,29*H/W),20)*view;
      cam.right=height*.5*W/H;
      if(W<H){
        cam.right=max(7.5*view,cam.right);
        // 最近档视距为 6.375，限制横向跟随滞后，让 6.2 警戒圈两侧仍可见。
        const lag=cam.right-6.3;
        cx=cl(cx,player.x-lag,player.x+lag);
      }
      cam.left=-cam.right;cam.top=cam.right*H/W;cam.bottom=-cam.top;
      cam.position.set(cx,focus+eye*sin(slope),cz+eye*cos(slope));cam.lookAt(cx,focus,cz);
      cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    }
    // 导航图和 3D 共用输入入口。丢失期间必须同步切换绘制、投影和反投影。
    let lastRun=null,flat=null;
    const spare=display?null:document.getElementById?.('flatWorld');
    const watch=preview??FogClimate.watchGL(gl,canvas,lost=>{
      if(display||dead)return;
      if(lost){
        for(const [key,unit] of units)retireUnit(key,unit);
      }else{
        W=H=0;canvas.hidden=false;
        if(spare)spare.hidden=true;
      }
      if(lastRun)draw(lastRun,0)
    });
    function project(x,z,y=0){
      if(watch.lost&&flat)return flat.project(x,z,y);
      tmp.set(x,y,z).project(cam);
      return {x:W*(1+tmp.x)*.5,y:H*(1-tmp.y)*.5};
    }
    function unproject(x,y){
      if(watch.lost&&flat)return flat.unproject(x,y);
      return {x:cx+(2*x/W-1)*cam.right,z:cz+((2*y/H-1)*cam.top-focus*cos(slope))/sin(slope)};
    }
    // 宝箱的临时表现与永久领取标记分离，跳过、重进或取消均不参与掉落判定。
    let opening=null;
    function openChest(t){
      if(watch.lost||t.chest||FogArt.reduced()||!lands.has(t.x+','+t.y))return 0;
      opening={tile:t,at:clock};
      return 880;
    }
    function shutChest(){opening=null;burst.visible=false}
    const burst=g(scene),sparkles=[];
    for(let i=0;i<14;i++){
      const a=g(burst);
      if(i%3===0)cyl(a,0xffcb46,0,0,0,.19,.056,.19,.008,.9,8);
      else{
        p(a,'o',0xfff9aa,0,0,0,.085,.39,.08);
        p(a,'o',0xffe978,0,0,0,.21,.07,.07);
      }
      sparkles.push(bake(a))
    }
    burst.visible=false;
    function chestFx(tile,t){
      const {lid,treasureLight:shine,cache}=tile;
      if(opening?.tile!==t){
        lid.rotation.x=t.chest?-1.64:0;cache.rotation.z=0;
        shine.scale.set(3.66,3.66,1);
        shine.material.opacity=t.chest?.065:.38+.11*sin(clock*3.4);return
      }
      const u=cl((clock-opening.at)/.8,0,1),v=cl((u-.16)*1.9,0,1);
      const amplitude=sin(pi*v);
      cache.rotation.z=sin(42*u)*.043*max(0,1-u*3);
      lid.rotation.x=-1.64*(1-Math.pow(1-v,3))-.26*amplitude;
      shine.material.opacity=.45+.52*amplitude;
      shine.scale.set(4+amplitude*2.6,4+amplitude*7.8,1);
      burst.visible=true;cache.getWorldPosition(burst.position);burst.position.y+=.8;
      sparkles.forEach((s,i)=>{
        const progress=cl((u-.18-(i%5)*.04)*1.48,0,1),theta=i*2.4,distance=(.72+i%3*.37)*progress;
        s.position.set(cos(theta)*distance,(6+.46*(i%5))*progress-5.3*progress*progress,sin(theta)*distance);
        s.rotation.set(i%3===0?progress*9:0,theta*progress,progress*4);
        s.scale.setScalar(sin(progress*pi))
      })
    }
    function reset(){
      shutChest();
      for(const land of lands.values())retire(land.root);
      for(const [key,unit] of units)retireUnit(key,unit);
      lands.clear();known.clear();
    }
    function draw(r,dt){
      if(dead||!r?.hero)return;
      lastRun=r;
      if(watch.lost){
        if(spare&&window.flatExpedition){
          if(!canvas.hidden)canvas.hidden=true;
          if(spare.hidden)spare.hidden=false;
          flat??=window.flatExpedition(spare);flat.draw(r)
        }
        return
      }
      const player=r.hero,jump=current!==r.seed;
      dt=cl(dt||0,0,.115);clock+=dt;
      if(jump){reset();current=r.seed;actor.rotation.y=player.face||0}
      camera(player,dt,jump);
      const ease=1-Math.exp(-dt*15);
      const env=FogArt.sky(r);
      // 按同一窗口的最远档确定天气周期，滚轮缩放时雨线不跟着地面收放。
      const span=2.4/view;
      climate.update(env,clock,player.x,player.z,max(20,cam.right*span+5.2),max(26,cam.top*span/sin(slope)+6),
        FogArt.reduced(),gl.getPixelRatio(),cx,cz-focus*weatherTilt,weatherTilt);
      shadow.scale.x=1+.54*env.dusk;
      shadow.position.x=sin(env.hour*tau/24)*(.18+env.dusk*.35);
      shadow.position.z=-.12-env.dusk*.24;
      known.clear();
      for(const t of r.tiles)known.set(t.x+','+t.y,t);
      // 同种子重新开局、换层与移除地块时，不能把旧区块或旧怪物留在场景树里。
      for(const [key,tile] of lands)if(known.get(key)?.field!==tile.field){
        retire(tile.root);lands.delete(key);
      }
      for(const {foe} of units.values())foe.visible=false;
      for(const [key,t] of known)if(t.field){
        drawTile(t,t===r.tiles[0],player,r.seed,key);
        if(lands.has(key))showMobs(t,key,player,ease,dt);
      }
      // 过界时先保留相邻地表，折返时无需重新生成。
      for(const [key,tile] of lands)if(!tile.root.visible&&(clock-tile.used>16||lands.size>5)){
        retire(tile.root);lands.delete(key);
      }
      // 隐藏的活体仍可返回。死亡、改换物种、移出名册或所属地块回收时则立即释放。
      for(const [key,unit] of units){
        const field=lands.get(unit.zone)?.field,m=unit.mob;
        if(!field||m.dead||m.kind!==unit.kind||!field.mobs.includes(m))retireUnit(key,unit);
      }
      hero.position.set(player.x,.07,player.z);
      marker.visible=!!r.waypoint;
      if(marker.visible)marker.position.set(r.waypoint.x,.194,r.waypoint.z);
      marker.scale.setScalar(1+.17*sin(clock*7));
      const moving=player.moving,face=player.face||0;
      step+=dt*(moving?15.5:3.5);
      walk+=((moving?1:0)-walk)*ease;
      actor.rotation.y+=Math.atan2(sin(face-actor.rotation.y),cos(face-actor.rotation.y))*ease;
      const job=r.job||'scout';
      if(member?.id!==job){
        member?.dispose?.();actor.clear();member=FogActors.actor(job,false,2.93,3.12);
        actor.add(member.body);canvas.dataset.actor=job
      }
      member.step(dt*(1+walk*.35),walk);
      gl.render(scene,cam);
    }
    let exhibit=null;
    if(display){
      hero.visible=marker.visible=false;
      exhibit=FogShowcase({T,gl,scene,cam,canvas,climate,landmarks,retire,g,p,rock,disc,cyl,bake,box,specimen,palettes,light});
    }
    function park(home=false){
      if(dead||display)return;
      lastRun=null;W=H=0;
      if(flat&&spare){spare.width=spare.height=1}
      if(!watch.lost)gl.setSize(1,1,false);
      gl.renderLists?.dispose();
      if(home){
        reset();current=null;member?.dispose?.();member=null;actor.clear();
        for(const sample of specimens.values())sample.geometry.dispose();
        specimens.clear()
      }
    }
    function dispose(){
      if(dead)return;
      lastRun=null;flat?.dispose();if(!preview)watch.dispose();
      dead=true;reset();member?.dispose?.();member=null;exhibit?.clear();climate.dispose();retire(burst);retire(hero);retire(marker);
      for(const sample of specimens.values())sample.geometry.dispose();
      specimens.clear();glowTex.dispose();mat.dispose();sheer.dispose();
      if(preview)preview.dispose();
      else{gl.dispose();if(display)gl.forceContextLoss?.()}
    }
    if(exhibit){
      const show=exhibit.draw;
      exhibit.draw=(env,dt,reduced)=>{if(!dead&&!watch.lost)show(env,dt,reduced)}
    }
    return {draw,project,unproject,dispose,park,openChest,shutChest,exhibit};
  };
})();
