// 署名：Codex（OpenAI）｜2026-12-25｜绘制重构遗物和四个装备位的彩色矢量图标，沿用旧版盐扣、铜铃、短铅笔与遮雨布。
(function(root){
'use strict';
const original=root.relicArt;
const ink='#2b1930',brass='#e69b43',shine='#fff4ae',steel='#91b6cb';
const path=(d,c,w=3.8,s=ink)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const line=(d,s=shine,w=3)=>path(d,'none',w,s);
const dot=(x,y,r,c,w=3.8)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${ink}" stroke-width="${w}"/>`;
const group=(s,a)=>'<g transform="'+a+'">'+s+'</g>';
const art=s=>'<svg xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 100 100" aria-hidden="true">'+s+'</svg>';
const gem=(x,y,c)=>group(path('M0 -15 13 0 0 15 -13 0Z',c)+path('M0 -12 0 1 -9 0Z','#fffcea',0)+path('M0 2 9 0 0 11Z','#0004',0),'translate('+x+' '+y+')');
const stars=path('M79 9 82 17 90 20 82 23 79 31 76 23 68 20 76 17Z',shine,1.6);
const dial=dot(50,54,36,brass)+dot(50,54,29,'#264666')+line('M50 29v4m24 21h-4M50 79v-4M26 54h4')+line('M50 35v19l14 8',shine,5)+dot(50,54,4,brass,2);
const tube=path('M-11 18h22v62H-11Z','#294661')+path('M-8 31h16v37H-8Z','#40c7c2',1.5)+line('M-4 36v25','#d2ffeb',4)+path('M-12 13h24v13h-24zm0 58h24v14h-24Z',brass)+line('M-7 17H6M-7 75H6');
const relics={
 badge:group(path('M28 30 42 10l13 2 16 15-10 14-25-2Z','#9e5352')+path('M18 28h64v58H18Z','#a9673f')+path('M18 28h64v51H18Z','#ffd787')+path('M32 28V17h36v15H32z',brass)+line('M39 23h20')+dot(36,49,8,'#91665c',2)+path('M25 67q10-22 23 0Z','#91665c',2)+line('M53 46h20m-20 9h15m-15 9h8','#926155',4),'rotate(-10 50 50)'),
 bottle:path('M38 9h24v23l19 15 3 27-11 15H27L16 74l3-27 19-15Z','#a9ddde')+path('M22 54q15-10 27 0t29 0l1 17-9 11H30l-9-11Z','#2889be',1.6)+path('M34 23h32v9H34zM38 9h24v13H38z',brass)+line('M38 41 27 50l-1 14','#edffff',6)+gem(56,64,'#83f0ff')+stars,
 timer:dot(50,16,10,brass)+path('M42 12h16v13H42z',brass)+dial+stars,
 ruler:group(path('M6 32h88v36H6z','#9b5742')+path('M6 29h88v32H6z','#eab454')+line('M11 34h77')+Array.from({length:9},(_,i)=>line('M'+(13+i*9)+' 59v-'+(i%2?8:16),'#684048',3)).join(''),'rotate(-32 50 50)'),
 fan:dot(50,50,38,'#406676')+[0,90,180,270].map(a=>group(path('M47 51Q15 7 57 9L76 21Q56 17 52 51Z','#80dcc9')+line('M43 21Q44 16 57 15','#dcffcd'),'rotate('+a+' 50 50)')).join('')+dot(50,50,12,brass)+gem(50,50,shine),
 mirror:group(path('M43 49h14v41H43Z',brass)+dot(50,39,33,brass)+dot(50,39,26,'#dd7736')+path('M26 38q6-28 36-20L38 59Z','#ffdd78',0)+line('M37 34 47 23m-5 19 9-10','#fff9c7',4)+gem(50,73,'#cf5c52'),'rotate(28 50 50)')+stars,
 tube:path('M9 22h82v58H9Z','#5c455b')+[22,50,78].map(x=>group(tube,'translate('+x+' 0)')).join('')+path('M6 43h88v14H6z',brass)+gem(50,50,'#71eeef'),
 core:path('M14 20h72v63H14Z','#64536b')+path('M7 32h86v33H7zM26 10h48v80H26z','#b66744')+dot(50,49,32,brass)+dot(50,49,25,'#55283b')+path('M49 70Q19 58 45 39L43 24Q59 34 59 49L67 42Q78 65 49 70Z','#fc682d',2)+path('M49 67Q39 60 53 47Q63 65 49 67Z','#fff67c',0)+line('M34 14h31M10 39v14')
};
// 署名：Codex（OpenAI）｜2026-12-25｜沿用铜色描边与宝石刻面，补全第二、三批 30 枚遗物图标。
const ropeStroke=(d,c,w=8)=>line(d,ink,w+7)+line(d,c,w);
const caseTop=(c)=>path('M32 35V17Q32 12 40 12H60Q68 12 68 17V35H59V21H41V35Z',steel)+
 path('M10 28Q10 23 16 23H84Q90 23 90 29V80Q90 87 82 87H18Q10 87 10 81Z',c)+
 path('M11 44H89V54H11Z','#593749')+line('M18 31H81',shine,3);
const cross=path('M43 36H57V49H70V63H57V76H43V63H30V49H43Z','#fff4d6',2.5);
const fire=path('M50 87Q11 85 19 51L32 60Q45 39 39 11Q64 22 67 51L80 39Q95 81 50 87Z','#e84a31')+
 path('M52 80Q32 76 40 59L47 65L56 42Q72 72 52 80Z','#ffed68',1);
const spool=path('M18 20H82V79H18Z','#683747')+path('M30 22H70V77H30Z','#c97842')+
 line('M35 36 65 30M35 47 65 41M35 58 65 52M35 69 65 63','#ffdc8d',6)+
 path('M12 13H88V27H12ZM12 72H88V86H12Z',brass)+line('M19 18H80M19 77H80');
const metalWheel=dot(50,50,33,'#445b77')+dot(50,50,24,steel)+dot(50,50,13,ink)+line('M28 37Q39 19 61 26','#d9fcff',4);
Object.assign(relics,{
 wax:group(path('M23 36V77Q20 96 51 90T78 78V39Z','#b3364d')+path('M22 37Q25 20 51 24Q80 24 79 40V60Q72 72 66 52Q61 42 56 63T43 58Q37 43 32 54T22 49Z','#fd8071')+
   line('M32 33Q42 29 57 31')+path('M49 31Q31 19 53 4Q70 27 49 31Z',shine),'rotate(12 50 50)'),
 sponge:path('M8 35 20 19Q30 12 45 21Q64 11 81 23L92 40 88 72Q83 89 62 83Q42 92 23 79L9 62Z','#b56337')+
   path('M8 35Q20 13 42 20Q61 8 81 23Q101 42 81 56Q70 73 48 65Q28 74 15 61Q3 52 8 35Z','#ffd372')+
   dot(28,38,7,'#c27637',2)+dot(57,50,8,'#c27637',2)+dot(69,30,5,'#c27637',2)+line('M27 24 39 25'),
 corner:path('M12 16H36V63H85V88H12Z','#b46739')+path('M12 11H41V57H89V81H12Z','#e2aa6b')+
   path('M34 58V37L63 62H36Z','#8b563e')+dot(25,25,6,steel)+dot(75,69,6,steel)+line('M18 35V71H28'),
 pouch:group(path('M30 16H70L63 33Q84 44 84 68T51 91Q10 86 18 64Q21 41 36 33Z','#af435c')+
   path('M31 25H71V38H31Z',brass)+cross+line('M26 52Q22 60 24 69','#ffa785',4),'rotate(-12 50 50)'),
 winch:group(spool,'rotate(90 50 50)')+dot(48,48,15,'#425673')+ropeStroke('M50 48 73 70 88 65',steel,8)+dot(50,48,6,brass,2),
 medkit:caseTop('#c54f52')+path('M13 25H37V85H13ZM63 25H87V85H63Z','#933b4d',2)+
   line('M25 32V78M75 32V78','#f3896e',7)+cross+dot(26,52,5,brass,2)+dot(74,52,5,brass,2),
 rivet:group(path('M40 38H60V79L50 93 40 79Z',steel)+line('M48 43V71','#d6f0fe')+
   path('M17 40 22 19 38 11 64 11 81 23 83 40Z','#ee7355')+path('M12 37H88V49H12Z',brass)+line('M30 25 40 18H53'),'rotate(35 50 50)'),
 hook:ropeStroke('M54 25V66Q54 91 29 83Q13 77 17 56',steel,9)+path('M10 62 20 38 33 62Z',steel)+
   path('M57 35Q69 12 91 15L83 30 91 44Q71 47 57 35Z','#52c3bf')+dot(54,18,11,brass)+dot(54,18,4,'#39273e',1.5),
 scale:dot(50,19,13,brass)+dot(50,19,5,'#3d2b44')+path('M30 28H70L91 81 78 90H22L9 81Z','#826244')+
   path('M30 28H70L83 74H17Z','#f3c065')+path('M36 32H58L44 69H24Z','#ffda81',0)+gem(50,55,'#8ee5d8'),
 rope:ropeStroke('M56 83Q17 78 20 44Q23 7 51 18Q89 19 81 55L71 74Q52 90 37 63T61 40L93 78','#dda16b',9)+
   line('M23 30 34 31M52 13 50 23M74 32 82 28M65 72 73 78M18 51 26 47','#ffe5a3',4)+path('M75 73 84 64 94 76 84 86Z',brass),
 whistle:group(path('M11 34H79L90 47 77 56H62Q62 85 35 85Q7 81 11 56Z','#4c9baa')+
   path('M16 26H86V43H62V37H43V43H16Z','#8ce8cf')+dot(35,61,13,brass)+dot(35,61,6,'#412344',2)+line('M22 31H36M58 31H77'),'rotate(-18 50 50)'),
 reel:group(spool,'rotate(25 50 50)')+ropeStroke('M51 48Q77 40 86 53Q97 75 79 86','#ea8573',5)+dot(75,86,7,brass),
 ash:group(ropeStroke('M32 11 46 46 31 89M68 11 54 46 69 89',steel,8)+dot(50,47,10,brass)+
   path('M33 15 50 6 69 16 58 33H43Z','#594156')+line('M44 16 51 12 58 16','#ff9d4b',5),'rotate(32 50 50)'),
 ticket:group(path('M13 15H69V32Q57 41 69 50V81H13V54Q26 44 13 33Z','#ffce80')+line('M26 28H53M26 66H51','#985244',4)+
   ropeStroke('M39 33 77 55 84 85M39 59 77 51 87 28',steel,8)+dot(72,53,10,brass),'rotate(-12 50 50)'),
 pendulum:ropeStroke('M26 11 53 53 74 14',brass,5)+dot(50,57,23,brass)+
   path('M50 32 69 59 50 93 31 59Z',shine)+path('M50 36 50 88 65 59Z','#ed9334',0)+stars,
 shoes:group(path('M30 11H73V55Q95 55 92 81H12V69L31 53Z','#599267')+path('M13 72H91V85H13Z','#ce8e4a')+
   path('M24 11H78V26H24Z','#9dce81')+line('M39 32 59 38M36 43 58 49M35 54 56 60',shine,5)+gem(71,52,'#91dfc6'),'rotate(-12 50 50)'),
 kite:ropeStroke('M48 66Q14 80 42 88T83 76','#afe8e5',4)+path('M50 6 91 36 49 77 9 35Z','#5cb8b1')+
   path('M50 6 91 36 49 41 9 35Z','#a1ede0')+line('M50 8 49 74',ink,4)+gem(50,39,'#ffcd79')+
   path('M57 78 78 89 76 72 57 91Z','#eb9b69',2),
 printer:path('M10 28H90V77H10Z','#65517b')+path('M19 9H80V36H19Z','#ffe4b6')+path('M15 43H85V70H15Z','#37283d')+
   path('M27 52H76L85 92H15Z','#ebc28f')+path('M27 83 41 64 51 76 61 62 73 83Z','#458682',2)+
   line('M29 16H59M29 23H45','#b17c66',3)+dot(80,38,5,'#7effdb',2),
 washer:metalWheel+dot(61,43,16,'#302239')+dot(30,58,6,brass,2)+line('M57 14 81 14 87 25',brass,6),
 ember:group(path('M42 37H58V83L50 96 42 83Z','#bf6d44')+group(fire,'translate(23 -2) scale(.54)')+
   path('M24 38H76V52H24Z',brass)+line('M30 42H54'),'rotate(-23 50 50)'),
 spill:path('M52 6Q36 36 22 52A31 31 0 1 0 78 50Z','#5aaad7')+path('M48 26 63 26 52 50H70L41 81 48 58H31Z','#fff494',2.5)+
   line('M28 58Q23 70 35 78','#c3fffc',5)+stars,
 relay:group(path('M14 13H65V88H14Z',brass)+path('M25 26H54V75H25Z','#5a3751')+
   path('M38 42H91V61H38Z',steel)+line('M37 51H65','#e0f4f2',5)+gem(65,50,'#f1765c'),'rotate(-18 50 50)'),
 tuner:group(ropeStroke('M29 11V38Q29 56 50 56Q71 56 71 38V11',steel,11)+ropeStroke('M50 56V88',brass,10)+
   gem(50,57,'#ab9dea')+line('M12 13V28M88 13V28','#fff6aa',4),'rotate(27 50 50)'),
 spring:group(ropeStroke('M18 14H53L20 29 79 43 20 58 79 73 46 86H80','#8bdfc2',8)+
   line('M10 8H60M40 92H91',brass,7),'rotate(21 50 50)'),
 cashbox:caseTop('#61968b')+path('M23 34H77V65H23Z',brass)+dot(50,50,23,'#e9a542')+dot(50,50,17,'#ffcf5f',2)+
   path('M47 36 59 36 53 48 64 48 44 67 49 54H38Z',shine,2)+stars,
 bridge:path('M12 14H30V83H12ZM70 14H88V83H70Z','#a45946')+
   [17,41,65].map(y=>group(path('M7 0H93V19H7Z','#e1a35a')+dot(17,9,4,steel,2)+dot(83,9,4,steel,2)+line('M27 5H59'),'translate(0 '+y+')')).join('')+gem(50,50,'#86c6dc'),
 ratchet:metalWheel+path('M55 38 88 65 78 78 42 55Z','#b56542')+dot(50,46,12,brass)+
   path('M17 32 9 61 34 51Z','#ffce67')+line('M23 23Q48 0 78 28','#ffd065',6),
 homing:dot(50,19,14,brass)+dot(50,19,6,ink)+path('M23 35H77L69 84H31Z','#f6ae48')+path('M32 35H68L62 77H38Z','#fff3aa')+
   path('M16 37 29 20H71L84 37ZM21 79H79V91H21Z','#527d81')+gem(50,57,'#f9834d')+stars,
 pump:group(tube,'translate(28 0)')+ropeStroke('M51 21H76Q90 21 90 35V61Q90 75 75 75H42',brass,8)+
   dot(58,52,27,'#5387a6')+dot(58,52,20,'#e8fdff')+line('M58 53 70 39','#de6444',5)+dot(58,52,5,brass,2),
 cannon:group(path('M14 41 84 21V66L14 59Z','#656483')+path('M68 20H88V70H68ZM16 32H32V65H16Z','#bb7246')+
   line('M39 39 62 32','#d2dded',5)+dot(30,65,20,brass)+dot(30,65,11,'#724357')+gem(53,48,'#ff8262'),'rotate(-23 50 50)')
});
// 署名：Codex（OpenAI）｜2026-12-25｜绘制第四批 78 件矢量图标，共用铜边、嵌石、纸张与机械部件。
const sea='#51bdba',ruby='#ee665a',sky='#91ddfa',plum='#997bc4',paper='#ffe2ad',iron='#475674',copper='#ac5d44';
const tilt=(s,a=-20)=>group(s,'rotate('+a+' 50 50)');
const small=(s,x,y,z=.5)=>group(s,'translate('+(x-50*z)+' '+(y-50*z)+') scale('+z+')');
const beam=(x,y,w,h,c)=>path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',c);
const pin=(x,y,c=brass)=>dot(x,y,6,c,2.8);
const page=path('M20 8H65L82 27V91H20Z',paper)+path('M65 8V27H82Z',brass)+line('M31 29H51M31 44H68M31 58H59M31 72H49','#ad6845',5);
const cog=Array.from({length:8},(_,i)=>tilt(beam(42,7,16,23,brass),i*45)).join('')+dot(50,50,31,brass)+dot(50,50,22,iron);
const keycap=(c,mark)=>path('M12 34 21 16H79L88 34V85H12Z',iron)+beam(12,28,76,49,c)+line('M21 35H77')+mark;
const droplet=c=>path('M50 8Q58 24 72 44A28 28 0 1 1 28 44Q42 25 50 8Z',c)+line('M43 37Q22 58 38 70','#fff8d9',5);
const flask=c=>path('M39 18H61V42L84 76Q87 89 77 89H23Q13 89 16 76L39 42Z','#dbf2ee')+
 path('M21 79 36 56Q52 46 65 56L79 79Q81 84 73 84H27Q19 84 21 79Z',c,1.6)+beam(33,11,34,12,brass)+line('M38 64 31 76');
const needle=tilt(ropeStroke('M50 67V92',steel,4)+beam(38,23,24,48,'#defffc')+beam(41,43,18,24,ruby)+beam(45,8,10,16,steel)+beam(32,20,36,9,brass)+line('M37 8H63',ink,5),35);
const hammer=c=>tilt(beam(43,27,14,63,copper)+beam(12,14,76,32,c)+path('M9 12H23V50H9ZM77 12H91V50H77Z',brass)+gem(50,31,shine),29);
const press=(c,mark)=>path('M14 11H86V28H30V73H89V89H13Z',iron)+beam(44,25,25,25,steel)+beam(36,43,42,16,c)+beam(17,72,68,12,c)+pin(24,21)+mark;
const balance=(l,r)=>beam(44,18,12,61,steel)+beam(26,77,48,11,brass)+line('M20 29 6 59H34L20 29M80 29 66 59H94L80 29',ink,4)+
 path('M5 57H35Q20 83 5 57Z',l)+path('M65 57H95Q80 83 65 57Z',r)+ropeStroke('M14 28H86',brass,6)+gem(50,28,shine);
const lens=(c,s)=>dot(50,50,41,c)+dot(50,50,32,iron)+s+line('M17 32Q29 11 49 14');
const knot=(c,a=0)=>tilt(ropeStroke('M26 83Q54 46 72 44C105 27 61 4 55 28L42 51Q19 69 13 40T49 38L73 86',c,9)+gem(49,45,brass),a);
const arrow=path('M33 48H60V33L82 53 60 73V59H33Z',shine,2);
const roller=(c,d)=>tilt(beam(11,17,78,67,c)+beam(9,14,82,12,brass)+beam(9,74,82,12,brass)+d,9);
Object.assign(relics,{
 // 笔帽、弹簧、裁纸刀和压字组件。
 r043:tilt(path('M30 24Q30 9 50 9T70 24V82H30Z',sea)+beam(26,72,48,15,brass)+line('M42 20V56')+ropeStroke('M60 19H76V52',brass,5),29),
 r044:ropeStroke('M20 24H67L27 40 73 54 27 68 63 82H74',sea,7)+line('M9 37V10H43M57 91H91V64',brass,7)+stars,
 r045:tilt(path('M40 53 53 7Q77 31 59 67Z','#b8f5ff')+line('M54 24V49')+path('M27 47 51 50 60 86 34 91Z',ruby)+pin(42,59),32),
 r046:tilt(beam(10,67,80,16,iron)+ropeStroke('M22 67V34H77',brass,8)+beam(65,20,25,28,ruby)+pin(22,69)+tilt(arrow,180),-12),
 r047:small(spool,31,50,.62)+small(spool,69,50,.62)+ropeStroke('M28 42H71M28 58H71',sea,5)+pin(49,50),
 r048:press(brass,beam(35,61,45,10,paper)+beam(46,6,19,19,ruby)+line('M45 48H68')),
 // 陶珠、扣环、量杯、隔热板、温度计和风箱。
 r049:dot(50,51,38,'#bc6553')+dot(50,49,29,'#ff9b6d')+dot(50,45,12,'#452c45')+line('M24 36 35 40 28 59 43 64 38 83M76 27 61 34',ink,4)+stars,
 r050:tilt(beam(19,11,62,78,brass)+beam(30,23,40,53,iron)+beam(12,38,40,22,steel)+pin(25,48)+gem(67,50,ruby),18),
 r051:flask(sea)+path('M45 54H59V68H45Z',shine,2)+dot(46,38,5,sky,2)+stars,
 r052:tilt(path('M14 24 50 9 86 24 80 64 50 90 20 64Z',iron)+small(fire,50,50,.73)+line('M11 58H89',ink,13)+line('M11 58H89',steel,6),-12),
 r053:lens(copper,small(fire,49,52,.56)+line('M28 41 34 44M50 25V32M73 42 66 44',shine,4)+line('M50 60 72 29',ruby,6)+pin(50,60)),
 r054:tilt(path('M15 19H62L80 34 64 45 78 56 60 76H15Z',ruby)+line('M23 36H72M23 55H70',ink,5)+beam(10,10,65,13,brass)+beam(10,72,65,13,brass)+path('M74 34 93 24V62L74 54Z',steel)+pin(18,18)+pin(18,78),18),
 // 传动零件和预付票。
 r055:tilt(path('M14 47H33L38 10H62L67 47H86V82H14Z',brass)+beam(20,56,60,18,iron)+line('M45 18 43 39')+pin(50,63),28),
 r056:cog+path('M50 23A27 27 0 0 1 50 77Z',sea)+line('M50 25V75',shine,5)+pin(50,50),
 r057:tilt(beam(11,16,78,68,copper)+beam(21,26,58,48,iron)+[31,50,69].map((x,i)=>line('M'+x+' 25V75',brass,4)+dot(x,i===1?60:40,10,i===1?ruby:sea,2.5)).join(''),8),
 r058:cog+ropeStroke('M35 53 62 33 83 67',steel,9)+pin(35,53)+path('M86 82 69 67 91 59Z',ruby),
 r059:tilt([28,50,72].map((y,i)=>dot(50,y,19,i===1?steel:brass)+dot(50,y,10,iron,2)).join('')+line('M50 28V47M50 57V73',shine,5),35),
 r060:press(sea,tilt(beam(22,53,55,21,paper)+line('M42 55V61M42 68V73M51 63H68',copper,3),-10)+pin(58,34)),
 // 护盾被划伤、折叠、冲碎或封闸。
 r061:tilt(path('M19 19H81L73 79 50 91 27 79Z','#b094c6')+beam(15,14,70,14,steel)+line('M44 42 35 57M59 40 43 70M69 50 58 71',shine,5),15)+stars,
 r062:tilt(metalWheel+beam(53,48,33,34,steel)+gem(70,64,sky)+pin(32,25)+pin(24,43),-19),
 r063:path('M9 33Q38 77 89 11Q83 77 18 87Z',steel)+path('M15 35Q47 70 88 14Q67 74 20 75Z','#bbf7ff',2)+line('M26 54 30 64M58 43 62 55',shine,5)+stars,
 r064:ropeStroke('M15 81 43 34 60 67 84 18',steel,10)+pin(43,34)+pin(60,67)+beam(9,75,21,15,brass)+beam(70,11,21,15,brass),
 r065:hammer(sky)+path('M7 74Q34 84 44 65Q61 85 91 68Q78 96 42 90T7 74Z',sea)+line('M37 83Q46 80 51 83'),
 r066:beam(10,16,80,67,iron)+[24,50,76].map(x=>path('M'+(x-8)+' 24h16v49l-8 17-8-17Z',steel)).join('')+beam(6,11,88,18,brass)+beam(9,47,82,13,copper)+gem(50,53,ruby),
 // 线结、针具、药托和巡诊用品。
 r067:knot('#fff0c3',-22)+stars,
 r068:tilt(path('M34 18H66L60 62 53 90H47L40 62Z',steel)+beam(29,13,42,48,ruby)+line('M39 19V51M50 21V48')+beam(24,52,52,13,brass),30),
 r069:needle+ropeStroke('M19 72Q6 31 39 26Q55 14 83 32',ruby,4)+pin(83,32),
 r070:tilt(path('M8 42 20 28H80L92 42 84 81H16Z',steel)+path('M17 41H83L76 70H24Z',iron)+small(cross,50,51,.79)+line('M22 34H72'),-13),
 r071:balance(ruby,sky)+small(droplet(ruby),50,48,.45),
 r072:beam(45,7,10,20,steel)+path('M27 14H73L80 28V63L60 72H40L20 63V28Z','#cbf8ef')+beam(24,35,52,26,sea)+small(cross,50,45,.84)+ropeStroke('M50 72V87Q50 95 85 82',brass,4),
 // 战后处理与留给下一战的物品。
 r073:tilt(dot(50,50,40,sea)+dot(50,50,32,'#ecfad8')+line('M19 50H81',iron,9)+line('M27 34Q36 21 50 23'),-36),
 r074:tilt(beam(15,18,70,65,paper)+[29,45,61].map(y=>line('M21 '+y+'l56 7',copper,3)).join('')+beam(40,13,20,74,ruby)+small(cross,50,51,.63),20),
 r075:tilt(path('M13 20H87L75 86H25Z',iron)+beam(9,12,82,16,brass)+beam(20,70,60,17,steel)+path('M28 32H72L68 56 50 67 32 56Z',sky)+pin(50,44),15),
 r076:tilt(page+beam(35,6,30,15,steel)+small(cross,65,64,.93)+dot(67,64,21,ruby)+small(cross,67,62,.82),-12),
 r077:tilt(ropeStroke('M20 12V88M80 12V88',brass,8)+beam(16,23,68,54,'#85c2af')+cross+line('M23 30V68M76 30V68'),-24),
 r078:path('M28 23H72V32Q93 45 84 78L72 90H28L16 78Q7 45 28 32Z','#ad4553')+beam(22,11,56,22,brass)+line('M29 18H69')+cross+ropeStroke('M27 25 48 34 77 25',copper,4)+pin(48,34,ruby),
 // 截频工具和读条计时。
 r079:path('M12 59Q2 35 25 31Q31 8 56 21Q82 10 83 42Q104 56 82 73Q74 91 50 80Q16 94 12 59Z','#f2e6d6')+line('M27 36Q38 28 45 37M63 68Q74 63 71 54',steel,5)+tilt(beam(45,20,10,63,iron),37),
 r080:tilt(ropeStroke('M22 16V50Q22 77 48 77Q71 77 71 44',sea,6)+dot(22,17,13,brass)+dot(22,17,6,iron,2)+path('M61 48 71 8 81 48Z',steel)+beam(58,41,26,10,brass),12),
 r081:ropeStroke('M18 18 45 36 22 58M82 18 55 36 78 58',brass,7)+pin(50,36)+line('M50 43 60 77',steel,6)+dot(61,76,14,sky)+stars,
 r082:ropeStroke('M19 21V62Q19 85 35 85T50 65V32Q50 14 66 14T81 34V80',plum,10)+beam(7,10,24,19,brass)+beam(69,70,24,19,brass)+pin(50,49,sky),
 r083:keycap(sea,line('M29 46V59M42 39V67M55 46V59M68 42V63',ink,6)),
 r084:ropeStroke('M69 34 83 7',steel,5)+caseTop('#ac7259')+dot(33,57,20,iron)+dot(33,57,11,steel)+beam(56,35,27,14,shine)+line('M62 60H78M62 72H78',ink,5)+pin(33,57),
 // 转向、追击和传递。
 r085:tilt(path('M22 9H78V91L50 75 22 91Z',sea)+line('M50 63V42L33 26M50 42 67 26',ink,6)+pin(50,16),-17),
 r086:tilt(path('M9 50Q54 1 91 50Q54 99 9 50Z',brass)+path('M27 50 50 36 73 50 50 64Z',iron)+ropeStroke('M18 74 49 50 76 20',paper,4)+pin(50,50),-23),
 r087:tilt(dot(50,15,9,brass)+dot(50,82,9,ruby)+path('M14 71 24 59Q18 17 50 20T76 59L86 71Z',brass)+beam(12,66,76,12,ruby)+line('M35 47Q36 30 52 31')+gem(53,49,shine),-21)+stars,
 r088:lens(plum,line('M50 27V35M25 50H32M68 50H75M50 66V73')+line('M33 38 50 50 66 34',sky,6)+line('M50 50 62 67',ruby,5)+pin(50,50)),
 r089:tilt(path('M26 8H74V89H26Z',sea)+beam(20,9,60,15,brass)+beam(20,74,60,15,brass)+beam(17,34,66,32,paper)+path('M17 34 50 55 83 34Z','#efbb87',3)+pin(50,53,ruby),17),
 r090:beam(13,11,74,78,iron)+line('M26 86V17M74 86V17M26 70Q26 42 74 30',steel,8)+line('M16 28H36M16 53H36M64 68H84M64 48H84',brass,5)+pin(26,70,ruby)+pin(74,30,sea),
 // 溢伤与修正器。
 r091:dot(50,50,42,brass)+dot(50,50,33,'#ffd468')+beam(38,38,24,24,iron)+[0,90,180,270].map(a=>tilt(pin(50,24,copper),a)).join('')+stars,
 r092:tilt(beam(15,28,70,61,iron)+beam(10,10,80,22,brass)+beam(23,41,54,41,copper)+small(fire,50,58,.56),-13)+stars,
 r093:tilt(ropeStroke('M25 13 51 62 38 88M75 13 49 62 62 88',steel,9)+path('M22 15H39L50 49H37ZM78 15H61L50 49H63Z',sea)+pin(50,62),25),
 r094:lens(brass,Array.from({length:12},(_,i)=>tilt(line('M50 21V'+(i%3?28:33),shine,3),i*30)).join('')+path('M40 51 67 31 54 63Z',ruby)+pin(50,50)),
 r095:tilt(path('M10 22H90V53L79 68 69 53 59 68 49 53 39 68 29 53 19 68 10 53Z',steel)+beam(8,16,84,16,brass)+beam(24,48,14,30,copper)+pin(15,25)+pin(84,25),-28),
 r096:tilt(path('M14 19H74V47H54L45 85H23L31 47H14Z',ruby)+beam(66,25,25,16,steel)+beam(14,14,18,39,brass)+line('M35 57 45 60M32 68 42 71',ink,4)+pin(50,34),-16)+stars,
 // 批注、计时和排版器具。
 r097:tilt(page+line('M27 46 56 58M30 61 56 41',ruby,6)+line('M41 71 56 83 88 46',ink,11)+line('M41 71 56 83 88 46',sea,6),10),
 r098:tilt(page+ropeStroke('M48 18V77Q50 90 65 80',sea,6)+path('M33 10H64V49L48 39 33 49Z',ruby)+pin(48,20),-18),
 r099:tilt(page,-12)+tilt(path('M22 17H79V88H22Z','#94ddedbf')+line('M31 27H67M31 38H56')+gem(54,62,shine),12),
 r100:tilt(beam(8,26,84,44,brass)+line('M18 29V44M30 29V39M42 29V45M54 29V39M66 29V46M78 29V39',ink,4),-33)+small(dial,65,59,.78),
 r101:beam(17,70,67,18,copper)+path('M31 69 41 56Q58 47 73 20L87 38Q62 60 57 69Z',brass)+path('M14 26Q20 6 48 11L83 23 42 56Q8 58 14 26Z',brass)+dot(32,32,18,iron)+dot(32,32,8,copper,2)+line('M25 78H53')+pin(72,79),
 r102:roller(iron,[ruby,sea,shine].map((c,i)=>beam(17+i*23,30,20,39,c)+line('M'+(22+i*23)+' 38v14',paper,3)).join('')),
 // 区域记录和行军工具。
 r103:tilt(beam(22,9,56,78,paper)+line('M32 21H69M32 31H54',copper,4)+path('M34 58 24 90 45 80 65 92 68 54Z',ruby)+dot(51,55,22,brass)+gem(51,55,shine),-10),
 r104:tilt(spool,15)+ropeStroke('M24 34Q82 44 78 67M22 67Q31 41 75 35',sky,5)+gem(50,52,sea),
 r105:tilt(beam(32,8,35,79,'#fbede8')+beam(32,8,35,23,sky)+path('M32 87 49 96 67 87Z',paper)+line('M41 40V76','#c0aec6',5),30)+stars,
 r106:ropeStroke('M50 13V85',copper,10)+path('M8 28 24 12H84V44H24Z',brass)+path('M91 60 76 46H15V75H76Z',sea)+pin(50,28)+pin(50,60),
 r107:tilt(ropeStroke('M19 17V91',brass,6)+path('M23 17Q45 8 63 20T92 18L78 40 92 62Q74 72 56 60T23 64Z',sky)+gem(53,38,shine)+pin(19,11),-8),
 r108:tilt(beam(18,10,64,81,copper)+beam(18,10,14,81,brass)+beam(36,17,42,66,paper)+line('M45 28H67M45 39H68M45 50H59',copper,4)+beam(45,58,44,16,sea)+pin(54,66),-11),
 // 包角、胶条、横担、窗框、凹匣和印床。
 r109:tilt(path('M14 13H86V38H40V85H14Z',brass)+line('M21 75V20H76')+pin(29,28)+pin(72,27,steel)+pin(27,70,steel),-15),
 r110:tilt(path('M39 20H74V76H17L9 62H39Z',paper)+beam(10,57,63,18,sea)+dot(63,49,28,steel)+dot(63,49,13,iron)+line('M43 36Q50 23 66 27'),-17),
 r111:balance(shine,shine)+pin(20,53,sea)+pin(80,53,sea),
 r112:tilt(beam(11,11,78,78,plum)+beam(21,21,58,58,iron)+beam(44,15,12,70,brass)+beam(15,44,70,12,brass)+gem(50,50,sky),-8),
 r113:tilt(path('M9 12H91V82H67V37H34V90H9Z',iron)+pin(21,24)+pin(79,24)+pin(21,76)+pin(79,70)+gem(50,58,sea)+line('M34 19H65'),-18),
 r114:press(plum,small(arrow,59,29,.82)+tilt(small(arrow,48,80,.84),180)+beam(32,62,55,10,paper)),
 // 备用工具与层叠伞面。
 r115:tilt(path('M11 70 82 13 90 75 23 88Z',copper)+path('M11 70 82 13 73 58Z',brass)+line('M28 61 68 31')+pin(77,68),12),
 r116:tilt(beam(11,18,78,65,'#ce886e')+path('M26 27 74 31 70 71 23 68Z','#e9b586')+line('M21 37 34 38M31 62 30 76M64 65 63 76M67 39 81 41M40 21 39 35M55 21 54 34',paper,4),17),
 r117:tilt(beam(8,22,84,57,steel)+beam(42,12,16,76,brass)+line('M43 38H57M43 62H57',ink,4)+[23,77].map(x=>pin(x,37)+pin(x,65)).join(''),-16),
 r118:tilt(path('M18 85 50 43Q43 12 75 9L61 29 74 41 91 22Q97 52 65 56L35 94Z',steel)+pin(29,81,brass)+line('M38 73 60 46',sky,4),9)+stars,
 r119:tilt(path('M22 19H78Q76 40 57 50Q75 63 78 82H22Q24 63 43 50Q24 39 22 19Z','#b4e6ef')+path('M31 30H69L50 48ZM29 79 50 62 71 79Z',brass,2)+beam(13,9,74,12,copper)+beam(13,79,74,12,copper)+line('M50 47V64',brass,4),16),
 r120:tilt(ropeStroke('M50 9V79Q50 93 35 88L30 81',brass,6)+[58,37].map((y,i)=>group(path('M7 9Q14 -18 50 -20Q86 -18 93 9Q82 0 72 10Q51 0 29 10Q18 1 7 9Z',i?sky:sea)+line('M29 8Q33 -9 50 -18Q67 -9 72 8',iron,3),'translate(0 '+y+')')).join(''),-13)
});
Object.keys(relics).forEach(k=>relics[k]=art(relics[k]));
root.relicArt=id=>relics[id]||original(id);
const garb=(c,s)=>path('M33 12 9 27 5 54 21 60 27 47 23 85 50 92 77 85 73 47 79 60 95 54 91 27 67 12 50 26Z',c)+path('M33 12 50 26 67 12 72 25 50 44 28 25Z',brass)+path('M24 66h52v11H24Z','#644153')+gem(50,53,s)+line('M13 33 23 25m54 0 10 8');
const staff=(c,t)=>path('M16 78 67 23 77 33 24 89 11 91Z',brass)+line('M29 72 58 39')+group(t,'translate(67 32)')+gem(67,32,c);
const trinket=(c,b=brass)=>dot(50,58,30,b)+dot(50,58,18,'#302238')+path('M24 29 31 12 68 12 76 29 50 53Z',b)+gem(50,29,c);
const gear={
 sprout:staff('#91ed85',path('M0 5Q-37-7-20-24L-6-18Q16-33 24-23L19 1Z','#55ab71')),
 vine:garb('#509574','#b4ed7d'),herb:path('M20 29 14 79 33 89 74 86 86 70 77 28Z','#ba7650')+path('M15 24h66v25L50 60 15 49Z','#8ba94f')+line('M50 35v36m-16-18h32','#fff8bf',10),
 nut:trinket('#9cc765','#be7f47'),
 maul:staff('#dc7360',group(path('M-28-14h56v28h-56Z',steel)+path('M-32-20h11v40h-11Zm53 0h11v40H21Z','#607596'),'rotate(37)')),
 shell:garb('#cd6250','#ffce85'),claw:trinket('#ff825a',steel)+path('M71 28Q98 38 80 70L73 55Z','#ed815a'),
 weight:path('M40 17h20L88 80 75 90H25L12 80Z',steel)+dot(50,19,11,brass)+gem(50,60,'#5393ab'),
 lamp:staff('#ffea7b',path('M-20-16 3-25 23-8 14 17-14 21-22 3Z','#cf904f'))+stars,
 veil:garb('#7165a0','#75e3ef'),
 fork:path('M14 16 26 9 54 40 69 24 49 7 61 4 89 26 61 62 30 91 17 79 45 53Z',brass)+gem(30,73,'#8de3ff'),
 prism:trinket('#9cdafb','#8374c9')+stars,
 hooks:path('M15 79 74 12 95 22 76 45 79 26 27 91Zm10-67 60 67-12 12L21 26l3 19L5 22Z',steel)+gem(50,49,'#ec7764'),
 plate:garb('#58728c','#f1bf68'),valve:dot(50,50,39,'#a25043')+dot(50,50,29,'#453949')+line('M50 14v72M14 50h72',brass,11)+dot(50,50,15,steel)+gem(50,50,'#ee796e'),
 bandage:path('M16 19h69v62H16Z','#efe1c1')+line('M26 34h47m-47 16h47M26 66h47','#b7a58b',3)+line('M50 34v32M34 50h32','#ce594e',11)
};
for(const id in gear)gear[id]=art(gear[id]);
// 署名：Codex（OpenAI）｜2026-12-25｜当地装备按群系配色、部位轮廓和配置档位绘制图标。
const palettes=[
 ['#4c926a','#b6ed86'],['#3983a7','#75efe7'],['#b95c42','#ffb165'],['#67619a','#ffee97'],
 ['#398b87','#d3f4bd'],['#466587','#ffc781'],['#906bcb','#9ce6ff'],['#93424d','#ff8456']
];
function regional(o){
 const [dark,light]=palettes[o.biome],n=Number(o.id.slice(-2)),rank=Math.floor((n-1)/4);
 const trim=[steel,brass,'#ffd898'][rank],body=path('M41 47h18v45H41z',dark)+line('M44 56l12 4-12 5 12 5-12 5 12 5',brass,2);
 let design;
 if(o.slot==='weapon'){
   const tip=/锤|镐/.test(o.name)?path('M11 10h25l4 6h20l4-6h25v36H64l-5-5H41l-5 5H11Z',trim)+line('M18 17h10v21m54-21H72v21',shine):
     /斧|镰/.test(o.name)?path('M13 12Q46 22 51 6L63 19 87 11Q103 49 68 62L60 47 47 45 15 55Z',trim)+line('M78 24q9 16-6 28'):
     /铳|炮/.test(o.name)?path('M22 7h56v12l-6 6v31H29V25l-7-6Z',trim)+path('M31 24h38v24H31z',dark)+line('M28 14h44'):
     /杖|钳|叉|戟/.test(o.name)?path('M19 7L38 32 50 4 62 32 81 7 77 35 56 52H44L23 35Z',trim):
     /弓/.test(o.name)?path('M12 85Q2 12 88 7L68 22Q30 19 25 62Z',trim)+line('M11 85L88 7',shine):
     path('M37 45L42 12 50 2 58 12 63 45 78 42 73 55 27 55 22 42Z',trim)+line('M50 11v29');
   design=group(body+tip+gem(50,43,light),'rotate(38 50 50)')
 }else if(o.slot==='armor'){
   design=garb(dark,light)+(rank===0?line('M29 43l-10-9m52 9 10-9',trim,5):
     rank===1?path('M30 12L7 23 4 46 25 40 39 19ZM70 12L93 23 96 46 75 40 61 19Z',trim):
     path('M30 10L8 22 5 44 26 37 25 51 43 33ZM70 10L92 22 95 44 74 37 75 51 57 33Z',trim)+line('M34 77l16 6 16-6',shine))
 }else{
   design=[
    trinket(light,dark),dot(50,52,34,trim)+dot(50,52,23,'#33273e')+gem(50,24,light)+line('M23 56q4 17 22 22'),
    path('M15 20L50 5 85 20 79 69 50 94 21 69Z',dark)+line('M25 27l25-10 25 10-5 37-20 17-20-17Z',trim)+gem(50,48,light),
    group(path('M32 11h36v79H32z',dark)+line('M36 23h28M36 76h28',trim,8)+dot(50,50,24,trim)+gem(50,50,light),'rotate(28 50 50)'),
    dot(50,50,39,dark)+dot(50,50,30,trim)+dot(50,50,22,'#31223d')+gem(50,50,light)+stars,
    path('M42 12h16l7 22 28 8-10 23-23 3-10 23-10-23-23-3L7 42l28-8Z',dark)+dot(50,50,22,trim)+gem(50,50,light)
   ][[3,4,7,8,11,12].indexOf(n)]
 }
 return design+Array.from({length:rank+1},(_,i)=>dot(79-i*10,87,4,light,2)).join('')
}
for(const o of Object.values(root.FogGear.items))if(o.biome!=null)gear[o.id]=art(regional(o));
root.gearArt=id=>gear[id]||'';
})(window);
