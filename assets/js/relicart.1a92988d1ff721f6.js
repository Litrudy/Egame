/* 署名：Codex（OpenAI）｜2026-12-24｜绘制旧铜铃、短铅笔和盐扣的可旋转背包图标。 */
/* 署名：Codex（OpenAI）｜2026-12-25｜新增镶铜蓄能管、带水滴纹的折叠遮雨布。 */
(() => {
  'use strict';
  // 轮廓和亮面均为局部路径。同一遗物可在背包、拖动预览和奖励栏同时绘制。
  const framed = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const art = {
    tube: framed(`
      <path fill="#140e25" opacity=".46" d="M34 12h36l5 9v66l-7 10H34l-6-9V21Z"/>
      <path fill="#39496f" stroke="#241b37" stroke-width="4" d="M33 12h34l4 10v55l-5 11H34l-5-11V22Z"/>
      <rect x="34" y="20" width="32" height="62" rx="8" fill="#207b97" stroke="#211932" stroke-width="3"/>
      <rect x="37" y="24" width="26" height="53" rx="7" fill="#48daba"/>
      <path fill="#24a596" d="M58 26h4v44l-6 7H42l-5-6q15 2 18-8Z"/>
      <path fill="#a0fff0" d="M38 26h13l-8 30-5 7Z"/>
      <path fill="none" stroke="#ddfbff" stroke-width="2.5" d="M39 32v9m0 5v3"/>
      <path fill="#ffce5c" stroke="#392342" stroke-width="2.4" d="M52 31 39 54h9l-3 14 17-25H51Z"/>
      <path fill="#fff9b0" d="M50 40l-3 9h8L43 64l9-12-9 .2Z"/>
      <path fill="#c77740" stroke="#2c1d3c" stroke-width="4" d="M39 5h22v9H39ZM32 86h36l-5 8H37Z"/>
      <path fill="#ffef95" d="M42 7h10v4H42Z"/>
      <path fill="#d9873c" stroke="#281d37" stroke-width="3.5" d="M32 10h36l5 6v8l-5 4H32l-5-4v-8ZM32 73h36l5 5v7l-5 4H32l-5-4v-7Z"/>
      <path fill="#ffd277" d="M33 12h32l4 5H31ZM33 75h31l4 4H30ZM33 19h9v6h-9ZM33 81h9v5h-9Z"/>
      <path fill="#9c4e3e" d="M60 20h10v4l-4 2h-6ZM60 81h10v4l-4 2h-6Z"/>
      <path fill="#5cd5d8" stroke="#4b2842" stroke-width="2.3" d="m50 13 6 6-6 6-6-6Zm0 63 6 5-6 6-6-6Z"/>
      <path fill="none" stroke="#f5f4ca" stroke-width="2.2" d="M34 14h8M33 77h8"/>
      <path fill="none" stroke="#91cbeb" stroke-width="1.8" d="M31 33v29m38-8v11"/>
    `),
    rain: framed(`
      <path fill="#160e24" opacity=".48" d="m5 72 9-38 48-20 24 12 11 50-32 19-44-3Z"/>
      <path fill="#382f61" stroke="#221733" stroke-width="4.4" d="m6 62 9-27 46-24 25 12 8 47-29 19-47-2-11-9Z"/>
      <path fill="#594684" stroke="#281d40" stroke-width="3" d="m11 69 52 1 30-15 1 14-29 19-46-2-9-9Z"/>
      <path fill="#8574b9" d="M16 76l47 3 22-13-19 17-43-2Z"/>
      <path fill="none" stroke="#ae9fd6" stroke-width="2" d="M23 78l37 2"/>
      <path fill="#7089ca" stroke="#281b3c" stroke-width="4" d="M8 68 17 24 65 9l21 13 6 40-29 14Z"/>
      <path fill="#a1bdec" d="M20 26 65 12l16 10-31 12Z"/>
      <path fill="#4c5ba3" d="M63 36 84 24l5 36-25 13-8-31Z"/>
      <path fill="#909fda" d="m20 26 19 6-21 28-6 4Z"/>
      <path fill="#c9dbfb" d="m21 26 19-5-20 14Zm31-9 11-4 5 3-19 6Z"/>
      <path fill="#4f69a9" stroke="#2d2046" stroke-width="3" d="M17 25q23 10 49 10l-4 40L9 68Z"/>
      <path fill="#829dd9" d="M20 28q20 7 42 9L54 64l-41-2Z"/>
      <path fill="#9eaff5" d="m20 30 20 5-14 4-11 19Z"/>
      <path fill="#8662a2" stroke="#332448" stroke-width="2.5" d="M63 46q11-3 23-13l2 8q-12 10-25 13Z"/>
      <path fill="#e3a353" stroke="#341f39" stroke-width="3" d="M35 18l10-3 34 14 6 44-11 7-5-46Z"/>
      <path fill="#ffdc83" d="m41 18 5-1 31 13-5 2Zm31 19 4-3 6 35-5 4Z"/>
      <path fill="#a46438" stroke="#38203d" stroke-width="2.7" d="m66 47 14-7 4 13-15 9Z"/>
      <path fill="#ffce62" d="m70 49 8-4 2 7-9 5Z"/>
      <path fill="none" stroke="#ffe7af" stroke-width="1.6" stroke-dasharray="3 4" d="M18 63l40 5"/>
      <path fill="#4cb8d4" stroke="#2c2046" stroke-width="2.8" d="M40 33q-13 13-12 20 1 11 13 10 12-1 11-11 0-6-12-19Z"/>
      <path fill="#8ef7ec" d="M39 39q-10 10-8 17 9 8 15-4Z"/>
      <path fill="none" stroke="#f0fff9" stroke-width="2.5" d="M36 46q-4 5-2 8"/>
    `),
    bell: framed(`
      <path fill="#160f22" opacity=".46" d="M29 47q7-19 25-19 19 0 23 23l6 19q8 17-18 19-7 15-20 7l-5-6Q8 88 23 69Z"/>
      <path fill="#df8b2f" stroke="#281b33" stroke-width="4" fill-rule="evenodd" d="M36 17a14 14 0 1 1 28 0 14 14 0 1 1-28 0M44 17a6 6 0 1 0 12 0 6 6 0 1 0-12 0"/>
      <path d="M40 14Q43 4 54 7" fill="none" stroke="#ffe394" stroke-width="3.7"/>
      <path fill="#d84148" stroke="#2b1c35" stroke-width="3.8" d="M42 23Q24 9 17 28l9-1-3 11q12 0 20-9l15-1 13 13 1-10 13 2Q76 9 58 22Z"/>
      <path fill="#ff8b66" d="M23 24q7-8 16-1l-11-1ZM63 23q8-5 15 4l-9-3Z"/>
      <path fill="#8c4030" stroke="#291e35" stroke-width="4.5" d="M17 75Q20 63 48 63t35 11q2 13-34 13-32-1-32-12Z"/>
      <path fill="#402334" d="M24 76Q42 64 75 76 52 85 24 76Z"/>
      <path fill="#d67c30" stroke="#281c33" stroke-width="4" d="M47 72h8l-1 3q11 5 5 15-7 10-17 2-8-10 5-17Z"/>
      <path fill="#ffcb55" d="M44 80q7-4 10 1 2 7-4 9-10 0-6-10Z"/>
      <circle cx="46" cy="82" r="2.4" fill="#fff6be"/>
      <path fill="#ca722b" stroke="#2b1a31" stroke-width="4.3" d="M18 76q-2-6 5-12l4-15q2-19 21-22 22-1 25 21l4 16q7 6 5 12-32-8-64 0Z"/>
      <path fill="#f1a637" d="M24 67q6-9 6-18 1-19 21-20 14 4 13 20l4 15Q47 60 24 67Z"/>
      <path fill="#ffc852" d="M30 61q2-28 15-29l9 1-7 25Z"/>
      <path fill="#8b422c" d="M58 33q9 7 10 20l4 10-9-2 1-9q-1-11-6-19Z"/>
      <path fill="#ffd96b" stroke="#442335" stroke-width="3" d="M24 58q25-7 51 0l2 9q-28-6-55 0Z"/>
      <path fill="#b9682b" d="m64 58 10 2 1 4-10-1Z"/>
      <path d="M27 62l11-2M34 47q1-9 7-10" stroke="#fff2a3" stroke-width="4" fill="none"/>
      <path fill="#87422f" stroke="#ffdb60" stroke-width="1.7" d="m50 41 10 11-10 11-10-11Z"/>
      <path fill="#ffcc56" d="m50 47 4 5-4 5-4-5Z"/>
      <path fill="none" stroke="#ffe278" stroke-width="2.7" d="M23 71q19-5 39-2"/>
      <path fill="#a12942" stroke="#281a33" stroke-width="3.5" d="M37 21q12-3 25 0l-1 10-22 1Z"/>
      <path fill="#fb6850" d="m40 23 11-1-2 6-8 1Zm14-1h5l-1 6h-5Z"/>
    `),
    pen: framed(`
      <path fill="#170f25" opacity=".55" d="M10 39h59l29 15-27 16H10q-6-1-6-7V45q0-5 6-6Z"/>
      <path fill="#dc545d" stroke="#281b33" stroke-width="4" d="M9 35h15v30H9q-6 0-6-7V42q0-7 6-7Z"/>
      <path fill="#ff9685" d="M6 42q0-4 5-4h8v8H6Z"/>
      <path fill="#a73751" d="M6 56h13v7h-9q-4 0-4-7Z"/>
      <path fill="#efb363" stroke="#291b32" stroke-width="4.4" d="M28 34h43l25 16-25 16H28Z"/>
      <path fill="#ffe1a1" d="m71 37 17 11-21 3-3-6Z"/>
      <path fill="#b96840" d="m68 57 20-5-18 11-5-3Z"/>
      <path fill="#31243d" d="m85 42 12 8-13 9q-5-8 1-17Z"/>
      <path fill="#8da3c6" d="m86 46 6 4-7 1Z"/>
      <path fill="#eda125" stroke="#2a1c35" stroke-width="3.4" d="M28 34h43l-4 8 4 8-4 8 4 8H28Z"/>
      <path fill="#ffdb5b" d="M31 36h37l-3 6H31Z"/>
      <path fill="#ffc139" d="M29 45h37l3 5-3 5H29Z"/>
      <path fill="#98502f" d="M31 58h34l3 6H31Z"/>
      <path d="M32 57h33" fill="none" stroke="#29416e" stroke-width="3.3"/>
      <path d="M35 38.5h19m6 0h3" stroke="#fff5be" stroke-width="3" fill="none"/>
      <path fill="#38699b" stroke="#281c35" stroke-width="3.6" d="M18 34q6-3 13 0v32q-6 3-13 0Z"/>
      <path fill="#83cedb" d="M20 36q5-2 9 0v8h-9Z"/>
      <path d="M22 38h5" stroke="#f3ffe7" stroke-width="2.6"/>
      <path fill="#1e335d" d="M20 57h9v7l-9 1Z"/>
      <path d="M25 47v7" stroke="#8abdd2" stroke-width="3"/>
      <path fill="#78432d" d="m51 44 6 6-6 6-6-6Z"/>
      <path fill="#ffe998" d="m51 47 3 3-3 3-3-3Z"/>
    `),
    salt: framed(`
      <path fill="#130d22" opacity=".56" d="m11 34 31-22 21 2 30 23 4 31-31 26-23 4L9 69Z"/>
      <path fill="#627195" stroke="#241e38" stroke-width="5" fill-rule="evenodd" d="M13 24h74l9 9v34l-9 9H13L4 67V33Zm2 11v30h70V35Z"/>
      <path fill="#c6def0" d="M6 34l8-8h19v6H13v23l-7 5Zm72-8 8 1 7 7v9l-6-4v-7h-9Z"/>
      <path fill="#91a9be" stroke="#281e39" stroke-width="4.5" d="M38 8h24l22 22 2 33-24 27H38L14 64l2-34Z"/>
      <path fill="#d9eaf1" d="M39 10h22l17 18-14 8H34l-15-6Z"/>
      <path fill="#536487" d="m17 60 18 7h31l17-8v4L61 88H40L17 63Z"/>
      <path fill="#fffce8" d="m22 30 18-18h10L27 33Zm-4 5 6 3-3 18-4 2Z"/>
      <path fill="#b6c6e0" d="m44 86-9-10 14-6 15 7-8 9Z"/>
      <path fill="#1d586c" stroke="#2b213a" stroke-width="4.1" d="M50 15 78 33l1 28-29 23-29-23 1-28Z"/>
      <path fill="#30b9b9" d="m50 20 24 15 1 24-25 20-25-20 1-24Z"/>
      <path fill="#93f9e3" d="m26 35 24-15 24 15-24 17Z"/>
      <path fill="#5fe0cb" d="m26 35 24 17v27L25 59Z"/>
      <path fill="#2696a9" d="m50 52 24-17 1 24-25 20Z"/>
      <path fill="#16859c" d="m50 79-25-20 16 8 9-5 15-13 10 10Z"/>
      <path fill="#ddfff0" d="m26 35 24-15 9 6-25 15Zm1 4 9 6-10 11Z"/>
      <path fill="#c0fff0" d="m38 45 12 5 20-13-18 17-2 16-2-16Z"/>
      <path fill="#df9632" stroke="#342236" stroke-width="3.5" d="m40 12 10-7 10 7-10 12Zm0 75 10-12 10 12-10 7Z"/>
      <path fill="#ffed9e" d="m44 13 6-5v11Zm0 73 6-8v11Z"/>
      <path fill="#ecffec" d="m60 28 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
    `)
  };
  window.relicArt = key => Object.hasOwn(art, key) ? art[key] : '';
})();
