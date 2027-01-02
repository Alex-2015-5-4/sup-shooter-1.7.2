(function(){'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
const irand=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const fmtN=n=>Math.round(n).toLocaleString('ru-RU');
const fmtT=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const IS_TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart'in window&&navigator.maxTouchPoints>0);
const now=()=>performance.now();
const WEAPONS=['glock','akr','mp7','knife'];
const PRICES={mp7:500,akr:1200,armor:650};
const botWeap=()=>Math.random()<.42?'mp7':'akr';
const SNOW_GRAV=13.5;

/* ===== SAVE ===== */
const SAVE_KEY='supRustV5';
const DEF_SAVE={name:'',silver:0,sound:true,sens:1,bright:1,mode:'tdm',map:'polygon',side:'red',diff:'normal',quality:IS_TOUCH?'med':'high',
 owned:['g_default','a_default','m_default','k_default'],
 equipped:{glock:'g_default',akr:'a_default',mp7:'m_default',knife:'k_default'},
 stats:{matches:0,wins:0,kills:0,deaths:0}};
let SAVE;
try{const raw=localStorage.getItem(SAVE_KEY)||localStorage.getItem('supRustV4');SAVE=raw?JSON.parse(raw):{};}catch(e){SAVE={};}
SAVE=Object.assign({},DEF_SAVE,SAVE);
SAVE.stats=Object.assign({},DEF_SAVE.stats,SAVE.stats);
SAVE.equipped=Object.assign({},DEF_SAVE.equipped,SAVE.equipped);
if(!Array.isArray(SAVE.owned))SAVE.owned=DEF_SAVE.owned.slice();
DEF_SAVE.owned.forEach(id=>{if(!SAVE.owned.includes(id))SAVE.owned.push(id);});
if(!['low','med','high'].includes(SAVE.quality))SAVE.quality=DEF_SAVE.quality;
if(!['polygon','snowtale'].includes(SAVE.map))SAVE.map='polygon';
if(!['tdm','bomb','duel','snow'].includes(SAVE.mode))SAVE.mode='tdm';
SAVE.bright=clamp(parseFloat(SAVE.bright)||1,.6,1.3);
let saveDirty=false;
function flushSave(){if(!saveDirty)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE));}catch(e){}saveDirty=false;}
function markSave(){saveDirty=true;}
setInterval(flushSave,5000);
addEventListener('beforeunload',flushSave);

/* ===== DATA ===== */
const RAR={army:{n:'АРМЕЙСКОЕ',c:'#4b69ff',refund:40},forb:{n:'ЗАПРЕЩЁННОЕ',c:'#8847ff',refund:100},
 class:{n:'ЗАСЕКРЕЧЕННОЕ',c:'#d32ce6',refund:220},cov:{n:'ТАЙНОЕ',c:'#eb4b4b',refund:600},gold:{n:'★ ЛЕГЕНДАРНОЕ',c:'#ffd700',refund:2500}};
const SKINS=[
 {id:'g_default',w:'glock',n:'Gen4 Black',r:'army',pat:'solid',c:['#23262b','#15171a'],def:true},
 {id:'g_sand',w:'glock',n:'Пустынный камуфляж',r:'army',pat:'camo',c:['#c9a36a','#8a6f45','#5c4a2e']},
 {id:'g_ember',w:'glock',n:'Уголёк',r:'forb',pat:'fade',c:['#ff7a2e','#b3231f','#2a100c']},
 {id:'g_hex',w:'glock',n:'Соты',r:'forb',pat:'hex',c:['#e8a33d','#241a0c']},
 {id:'g_arctic',w:'glock',n:'Арктика',r:'class',pat:'camo',c:['#dfe9f2','#7fa8c9','#3c5a78']},
 {id:'g_viper',w:'glock',n:'Гадюка',r:'class',pat:'tiger',c:['#7dc242','#1c3311']},
 {id:'g_pulse',w:'glock',n:'Пульс',r:'cov',pat:'stripes',c:['#d32ce6','#241a3a','#4ba3ff']},
 {id:'g_royal',w:'glock',n:'Королевский',r:'cov',pat:'hex',c:['#8847ff','#ffd75e']},
 {id:'a_default',w:'akr',n:'Сталь',r:'army',pat:'solid',c:['#3a3f46','#23262b'],def:true},
 {id:'a_rust',w:'akr',n:'Ржавчина',r:'army',pat:'splatter',c:['#7a4a28','#3a2a1a','#b3652e']},
 {id:'a_dune',w:'akr',n:'Дюна',r:'army',pat:'camo',c:['#d8b47c','#a5804e','#6f5533']},
 {id:'a_carbon',w:'akr',n:'Карбон',r:'forb',pat:'carbon',c:['#2b2e33','#101215','#4a4f57']},
 {id:'a_tiger',w:'akr',n:'Тигр',r:'class',pat:'tiger',c:['#ff8a2e','#1c130a']},
 {id:'a_wave',w:'akr',n:'Волна',r:'class',pat:'stripes',c:['#2f6fd0','#37d3e0','#0e1a2e']},
 {id:'a_howl',w:'akr',n:'Вой',r:'cov',pat:'fade',c:['#ff4b3a','#7a1210','#1a0806']},
 {id:'a_empress',w:'akr',n:'Императрица',r:'cov',pat:'hex',c:['#d32ce6','#ffd75e']},
 {id:'m_default',w:'mp7',n:'MP7 · Полимер',r:'army',pat:'solid',c:['#2a2d33','#17191d'],def:true},
 {id:'m_urban',w:'mp7',n:'Город',r:'army',pat:'camo',c:['#8a94a0','#4a5460','#2a3038']},
 {id:'m_neon',w:'mp7',n:'Неон',r:'forb',pat:'stripes',c:['#d32ce6','#141024','#37d3e0']},
 {id:'m_hex',w:'mp7',n:'Соты',r:'forb',pat:'hex',c:['#e8a33d','#241a0c']},
 {id:'m_toxic',w:'mp7',n:'Токсин',r:'class',pat:'tiger',c:['#a8e34b','#1a2408']},
 {id:'m_circuit',w:'mp7',n:'Схема',r:'class',pat:'hex',c:['#2e8a4a','#0e1a12']},
 {id:'m_vapor',w:'mp7',n:'Вейпор',r:'cov',pat:'fade',c:['#37d3e0','#8847ff','#d32ce6']},
 {id:'m_gold',w:'mp7',n:'Золотой ранг',r:'cov',pat:'hex',c:['#ffd75e','#1c1608']},
 {id:'k_default',w:'knife',n:'Штык-нож',r:'army',pat:'solid',c:['#5c636d','#2c3036'],def:true},
 {id:'k_night',w:'knife',n:'Balisong · Ночь',r:'cov',pat:'carbon',c:['#3a2a5c','#14101f','#8847ff']},
 {id:'k_tiger',w:'knife',n:'Balisong · Тигр',r:'cov',pat:'tiger',c:['#ff8a2e','#1c130a']},
 {id:'k_fade',w:'knife',n:'Balisong · Градиент',r:'gold',pat:'fade',c:['#d32ce6','#ff7a2e','#ffd75e']},
 {id:'k_marble',w:'knife',n:'Balisong · Мрамор',r:'gold',pat:'marble',c:['#2f6fd0','#ff4b3a','#ffd75e']},
 {id:'k_lore',w:'knife',n:'Balisong · Легенда',r:'gold',pat:'hex',c:['#ffd75e','#2e4a1a']}
];
const SKIN_BY={};SKINS.forEach(s=>SKIN_BY[s.id]=s);
WEAPONS.forEach(w=>{const id=SAVE.equipped[w];if(!SKIN_BY[id]||SKIN_BY[id].w!==w||!SAVE.owned.includes(id))SAVE.equipped[w]=w+'_default';});
const CASES=[
 {id:'c_glock',n:'📦 Glock 22 Кейс',d:'Скины на пистолет',price:100,art:'linear-gradient(135deg,#3a4a6a,#1c2436)',icon:'i-pistol',
  pool:[['g_sand',34],['g_ember',24],['g_hex',18],['g_arctic',11],['g_viper',8],['g_pulse',3.4],['g_royal',1.6]]},
 {id:'c_rust',n:'🧰 Ржавый кейс',d:'Пустынная серия · Glock + AKR',price:250,art:'linear-gradient(135deg,#8a5a2a,#3a2412)',icon:'i-box',
  pool:[['g_sand',26],['a_rust',26],['a_dune',22],['g_ember',12],['a_carbon',9],['g_arctic',5]]},
 {id:'c_mp7',n:'🧨 Кейс MP7',d:'Скины на пистолет-пулемёт',price:800,art:'linear-gradient(135deg,#2a5a6a,#122430)',icon:'i-smg',
  pool:[['m_urban',34],['m_neon',24],['m_hex',18],['m_toxic',12],['m_circuit',8],['m_vapor',3],['m_gold',1.5]]},
 {id:'c_akr',n:'🎖️ Кейс AKR',d:'Скины на винтовку',price:1500,art:'linear-gradient(135deg,#6a3a3a,#2a1414)',icon:'i-rifle',
  pool:[['a_dune',32],['a_carbon',26],['a_tiger',18],['a_wave',14],['a_howl',6.5],['a_empress',3.5]]},
 {id:'c_knife',n:'🗝️ Кейс Ножей',d:'Balisong · высший ранг',price:10000,art:'linear-gradient(135deg,#8a7a2a,#3a3010)',icon:'i-knife',
  pool:[['k_night',38],['k_tiger',32],['k_fade',13],['k_marble',10],['k_lore',7]]}
];
const W={
 glock:{n:'Glock 22',mag:20,res:120,dmg:27,hs:4,int:.16,auto:false,spread:.011,bloom:.008,reload:1.6,kick:.014,icon:'i-pistol'},
 akr:{n:'AKR',mag:30,res:90,dmg:34,hs:4,int:.105,auto:true,spread:.017,bloom:.0075,reload:2.4,kick:.019,icon:'i-rifle'},
 mp7:{n:'MP7',mag:30,res:120,dmg:23,hs:3.6,int:.078,auto:true,spread:.021,bloom:.006,reload:2.0,kick:.012,icon:'i-smg',speed:1.08,falloff:true},
 knife:{n:'Нож',mag:0,res:0,dmg:65,hs:1,int:.55,auto:true,spread:0,bloom:0,reload:0,kick:0,icon:'i-knife'},
 snow:{n:'Снежки',mag:0,res:0,dmg:34,hs:1.5,int:.42,auto:false,spread:0,bloom:0,reload:0,kick:0,icon:'i-snow'}
};
const BOT_W={akr:{dmg:[12,17],int:.13,burstAdd:0},mp7:{dmg:[9,13],int:.085,burstAdd:2}};
const DIFF={
 easy:{n:'ЛЁГКИЙ',react:.7,sigma:.075,dmg:.65,burst:3,pause:.95,snowErr:.16,snowCd:1.5,desc:'Реакция 0.70 с · широкий разброс · урон ×0.65'},
 normal:{n:'НОРМАЛЬНЫЙ',react:.45,sigma:.042,dmg:.85,burst:4,pause:.7,snowErr:.1,snowCd:1.15,desc:'Реакция 0.45 с · точный стрейф · урон ×0.85'},
 hard:{n:'СЛОЖНЫЙ',react:.27,sigma:.023,dmg:1,burst:5,pause:.5,snowErr:.055,snowCd:.85,desc:'Реакция 0.27 с · умный присед · урон ×1.0'}
};
const QUAL={
 low:{pr:1,shadow:1024,post:false,dust:110,snow:380,desc:'Без пост-обработки · максимум FPS'},
 med:{pr:1.5,shadow:1024,post:true,dust:180,snow:620,desc:'Bloom + мягкие тени · баланс'},
 high:{pr:2,shadow:2048,post:true,dust:260,snow:900,desc:'Полный кадр · тени 2048 · максимум частиц'}
};
const NAMES=['ШТЫК','ГРАНИТ','ВОЛК','ЗУБР','СОКОЛ','ТУМАН','КРЕЧЕТ','ШКВАЛ','КОБРА','БУРАН'];
const TIPS=['Приседайте (<b>C</b>) за мешками — боты теряют вас из виду.','Пули прошивают <b>ящики и снежные блоки</b>: урон ×0.55 за слой.','<b>ПКМ</b> — прицеливание: разброс почти вдвое меньше.','Выживший сохраняет ствол и броню — отступить бывает выгоднее.','Туннели SNOWTALE крытые: сверху вас не достанут.','В сумерках идите на <b>тёплый свет фонарей</b> — это туннели.','Полный заряд снежка бьёт втрое больнее слабого.','Яркость сцены регулируется в меню и в паузе.'];
const CALLSIGNS=['ПРИЗРАК','ШТОРМ','РЫСЬ','АТОМ','ВИХРЬ','КРЕМЕНЬ','СТРИЖ','ФАНТОМ','ЙЕТИ','БУРАН'];

/* ===== MAP DEFINITIONS ===== */
const MAP_DEFS={
 polygon:{
  id:'polygon',name:'POLYGON',sub:'ПЕСЧАНЫЙ РУБЕЖ',siteR:5.5,
  sites:{A:{x:20,z:-15},B:{x:-20,z:-15}},
  spawns:{red:[{x:-8,z:24.5},{x:0,z:24.5},{x:8,z:24.5}],blue:[{x:-8,z:-24.5},{x:0,z:-24.5},{x:8,z:-24.5}]},
  bombSpawns:{attack:[{x:-6,z:24},{x:0,z:24.5},{x:6,z:24}],defend:[{x:-14,z:-22},{x:0,z:-24},{x:14,z:-22}]},
  duel:[{p:{x:0,z:23},e:{x:0,z:-23},lane:0},{p:{x:29,z:20},e:{x:29,z:-20},lane:1},
        {p:{x:18,z:6},e:{x:18,z:-19},lane:3},{p:{x:-18,z:6},e:{x:-18,z:-19},lane:4},
        {p:{x:-29,z:18},e:{x:-29,z:-18},lane:2}],
  duelNames:['МИД','ЛОНГ','ПЛЕНТ A','ПЛЕНТ B','ТУННЕЛИ'],
  lanes:[
   [[0,24],[0,14],[0,6],[0,1.5],[0,-1.5],[0,-6],[0,-14],[0,-22]],
   [[10,24],[20,20],[29,14],[29,4],[29,-6],[29,-14],[24,-20],[12,-24]],
   [[-10,24],[-20,20],[-29,14],[-29,4],[-29,-6],[-29,-14],[-24,-20],[-12,-24]],
   [[14,24],[18,12],[18,2],[18,-5],[18,-11],[20,-17],[14,-24]],
   [[-14,24],[-18,12],[-18,2],[-18,-5],[-18,-11],[-20,-17],[-14,-24]]
  ],
  theme:{bg:0xe9c08a,fog:0xe6bd8c,fogNear:50,fogFar:170,fogStorm:0xe6bd8c,stormNear:40,stormFar:140,
   sun:0xffdcb0,sunI:1.75,hemiSky:0xbfd8f0,hemiGnd:0xb08a50,hemiI:.62,
   fill:0x86b0dc,fillI:.34,rim:0xff9a50,rimI:.28,dust:0xffe0b0,dustSize:.085,dustOp:.34,
   snowCol:0xffffff,snowSize:.16,snowOp:.5,cloud:0xfff3e0,cloudOp:[.22,.42],
   exposure:1.05,flare:1,lantern:0,vmLight:.26,sunScale:70,sunTint:0xffffff,
   bloomTh:.72,bloomStr:.55,tint:[1.02,1,.97],gam:1,con:1.05,sat:1.07,vig:.55,grain:.035}
 },
 snowtale:{
  id:'snowtale',name:'SNOWTALE',sub:'ЛЕДЯНЫЕ ТУННЕЛИ · СУМЕРКИ',siteR:5.5,
  sites:{A:{x:19,z:-16},B:{x:-19,z:-16}},
  spawns:{red:[{x:-8,z:24.5},{x:0,z:24.5},{x:8,z:24.5}],blue:[{x:-8,z:-24.5},{x:0,z:-24.5},{x:8,z:-24.5}]},
  bombSpawns:{attack:[{x:-6,z:24},{x:0,z:24.5},{x:6,z:24}],defend:[{x:-14,z:-22},{x:0,z:-24},{x:14,z:-22}]},
  duel:[{p:{x:0,z:23},e:{x:0,z:-23},lane:0},{p:{x:29,z:18},e:{x:29,z:-18},lane:1},
        {p:{x:-29,z:18},e:{x:-29,z:-18},lane:2},{p:{x:18,z:-4},e:{x:19,z:-21},lane:3},
        {p:{x:-18,z:-4},e:{x:-19,z:-21},lane:4}],
  duelNames:['ЗАМЁРЗШИЙ МИД','ВОСТОЧНЫЙ ТУННЕЛЬ','ЗАПАДНЫЙ ТУННЕЛЬ','ПЛЕНТ A','ПЛЕНТ B'],
  lanes:[
   [[0,24],[2,14],[3,6],[3,-6],[2,-14],[0,-22]],
   [[12,24],[22,20],[29,14],[29,6],[29,-6],[29,-14],[22,-20],[12,-23]],
   [[-12,24],[-22,20],[-29,14],[-29,6],[-29,-6],[-29,-14],[-22,-20],[-12,-23]],
   [[10,24],[16,16],[18,8],[18,0],[18,-8],[18,-15],[10,-23]],
   [[-10,24],[-16,16],[-18,8],[-18,0],[-18,-8],[-18,-15],[-10,-23]]
  ],
  theme:{bg:0x121b26,fog:0x223243,fogNear:24,fogFar:100,fogStorm:0x2b3d51,stormNear:9,stormFar:40,
   sun:0xb4cbe4,sunI:.8,hemiSky:0x3d5c7c,hemiGnd:0x202d3a,hemiI:.3,
   fill:0x33567c,fillI:.18,rim:0x9fcbe8,rimI:.26,dust:0xc9dcea,dustSize:.1,dustOp:.2,
   snowCol:0xd2e4f2,snowSize:.13,snowOp:.5,cloud:0x5e7891,cloudOp:[.16,.3],
   exposure:.85,flare:.26,lantern:1.7,vmLight:.6,sunScale:46,sunTint:0xc8dcf0,
   bloomTh:.87,bloomStr:.3,tint:[.9,.96,1.09],gam:1.11,con:1.06,sat:1.03,vig:.66,grain:.045}
 }
};
let ACTIVE_MAP=MAP_DEFS.polygon;
let LANES=ACTIVE_MAP.lanes;
let SITES=ACTIVE_MAP.sites;
let SITE_R=ACTIVE_MAP.siteR;

/* ===== AUDIO ===== */
let AC=null,master=null,noiseB=null,REV=null,revGain=null,ambStarted=false,windGain=null,windFilt=null;
function ensureAudio(){
 if(AC)return;
 try{
  AC=new (window.AudioContext||window.webkitAudioContext)();
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=7;comp.attack.value=.003;comp.release.value=.25;
  master=AC.createGain();master.gain.value=SAVE.sound?.95:0;
  master.connect(comp);comp.connect(AC.destination);
  noiseB=AC.createBuffer(1,AC.sampleRate*1.5,AC.sampleRate);
  const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  REV=AC.createConvolver();REV.buffer=makeIR(1.5,2.4);
  revGain=AC.createGain();revGain.gain.value=.55;REV.connect(revGain);revGain.connect(master);
  startAmbience();
 }catch(e){AC=null;}
}
function makeIR(dur,decay){
 const len=Math.floor(AC.sampleRate*dur),buf=AC.createBuffer(2,len,AC.sampleRate);
 for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);
  for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,decay)*(1-t*.2);}
  for(let k=0;k<7;k++){const p=Math.floor(rand(.01,.14)*len);d[p]+=(Math.random()*2-1)*.5;}}
 return buf;
}
function resumeAudio(){if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});}
function startAmbience(){
 if(!AC||ambStarted)return;ambStarted=true;
 const src=AC.createBufferSource();src.buffer=noiseB;src.loop=true;
 windFilt=AC.createBiquadFilter();windFilt.type='lowpass';windFilt.frequency.value=340;windFilt.Q.value=.5;
 windGain=AC.createGain();windGain.gain.value=.05;
 const lfo=AC.createOscillator();lfo.frequency.value=.06;const lg=AC.createGain();lg.gain.value=.028;
 lfo.connect(lg);lg.connect(windGain.gain);lfo.start();
 const lfo2=AC.createOscillator();lfo2.frequency.value=.033;const lg2=AC.createGain();lg2.gain.value=140;
 lfo2.connect(lg2);lg2.connect(windFilt.frequency);lfo2.start();
 src.connect(windFilt);windFilt.connect(windGain);windGain.connect(master);src.start();
 const rum=AC.createBufferSource();rum.buffer=noiseB;rum.loop=true;
 const rf=AC.createBiquadFilter();rf.type='lowpass';rf.frequency.value=70;
 const rg=AC.createGain();rg.gain.value=.045;rum.connect(rf);rf.connect(rg);rg.connect(master);rum.start();
}
function out(pan,rev){
 if(!AC)return master;
 let node=master;
 if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp(pan||0,-1,1);p.connect(master);node=p;}
 if(rev&&REV){const g=AC.createGain();g.gain.value=rev;node.connect(g);g.connect(REV);}
 return node;
}
function tone(f0,f1,dur,type,vol,pan,when,rev){
 if(!AC)return;const t=AC.currentTime+(when||0);
 const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';
 o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(out(pan,rev));o.start(t);o.stop(t+dur+.06);
}
function noise(dur,fType,freq,q,vol,pan,when,f1,rev){
 if(!AC)return;const t=AC.currentTime+(when||0);
 const s=AC.createBufferSource();s.buffer=noiseB;s.playbackRate.value=rand(.92,1.08);
 const f=AC.createBiquadFilter();f.type=fType;f.frequency.setValueAtTime(freq,t);
 if(f1)f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);f.Q.value=q||.8;
 const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 s.connect(f);f.connect(g);g.connect(out(pan,rev));s.start(t);s.stop(t+dur+.06);
}
const SFX={
 click(){noise(.02,'bandpass',1900,2,.05);tone(880,700,.03,'triangle',.04);},
 shot(w,vol,pan,dist){
  vol=vol==null?1:vol;dist=dist||0;
  const far=clamp(dist/45,0,1),lp=lerp(5200,900,far),body=lerp(1,.55,far);
  noise(.022,'highpass',lerp(5200,1800,far),.8,.42*vol*body,pan,0,null,.18);
  if(w==='glock'){noise(.075,'bandpass',lerp(1500,600,far),.9,.5*vol*body,pan,0,null,.3);tone(190,58,.085,'sine',.36*vol*body,pan,0,.15);}
  else if(w==='mp7'){noise(.06,'bandpass',lerp(2000,750,far),1,.46*vol*body,pan,0,null,.26);tone(220,72,.07,'sine',.3*vol*body,pan,0,.14);}
  else{noise(.1,'bandpass',lerp(950,420,far),.8,.58*vol*body,pan,0,null,.38);tone(130,44,.13,'sine',.44*vol*body,pan,0,.2);}
  noise(.42+far*.5,'lowpass',lp,1,.11*vol*(.4+far),pan,.012,null,.75);
  noise(.02,'bandpass',2700,3,.07*vol*body,pan,.028);
 },
 whizz(pan){noise(.085,'bandpass',2700,7,.2,pan,0,900,.2);tone(1900,700,.07,'sine',.05,pan);},
 impact(mat,vol,pan){
  if(mat==='wood'){noise(.07,'bandpass',620,1.4,.28*vol,pan,0,null,.2);tone(320,150,.06,'triangle',.12*vol,pan);}
  else if(mat==='sand'){noise(.1,'lowpass',420,1,.26*vol,pan,0,null,.15);}
  else if(mat==='flesh'){noise(.06,'lowpass',300,1,.3*vol,pan);tone(150,70,.07,'sine',.14*vol,pan);}
  else if(mat==='snow'){noise(.11,'lowpass',700,1.2,.26*vol,pan,0,260,.2);noise(.04,'highpass',3000,1,.08*vol,pan);}
  else{noise(.05,'highpass',2600,1,.22*vol,pan,0,null,.3);tone(rand(1900,3200),rand(700,1100),.13,'triangle',.1*vol,pan,0,null,.35);noise(.09,'lowpass',900,1,.12*vol,pan,.005);}
 },
 snowThrow(power,pan){noise(.13,'bandpass',lerp(500,900,power),1.4,.16,pan,0,lerp(1600,2600,power),.15);},
 snowCharge(){tone(320,760,.9,'sine',.05,0,0,.1);},
 snowHit(vol,pan){noise(.1,'lowpass',900,1.1,.3*vol,pan,0,300,.25);tone(240,110,.09,'sine',.16*vol,pan);noise(.05,'highpass',4200,1,.1*vol,pan,.01);},
 freeze(pan){tone(2600,1500,.3,'sine',.1,pan,0,.4);noise(.25,'highpass',5200,2,.07,pan,0,2600,.4);},
 blizzard(){if(!windGain)return;const t=AC.currentTime;windGain.gain.cancelScheduledValues(t);windGain.gain.setValueAtTime(windGain.gain.value,t);
  windGain.gain.linearRampToValueAtTime(.15,t+1.6);windGain.gain.linearRampToValueAtTime(.065,t+11);windGain.gain.linearRampToValueAtTime(.05,t+13);
  noise(2.4,'bandpass',700,.7,.11,0,0,320,.6);tone(180,90,1.8,'sine',.055,0,0,.5);},
 casing(vol,pan){tone(rand(2400,3400),rand(1200,1700),.07,'triangle',.05*vol,pan,0,null,.2);},
 dry(){noise(.03,'bandpass',1600,3,.12);tone(700,420,.04,'square',.07);},
 magOut(){noise(.05,'bandpass',1100,2,.16);tone(520,300,.05,'square',.07);noise(.09,'bandpass',700,1.2,.09,0,.05);},
 magIn(){noise(.05,'bandpass',1500,2,.18);tone(760,520,.05,'square',.09);noise(.06,'lowpass',600,1,.14,0,.05);},
 slide(){noise(.045,'highpass',2800,1,.2);tone(1250,780,.04,'square',.09);noise(.05,'bandpass',1800,2,.12,0,.05);},
 gear(vol){noise(.09,'bandpass',1500,1.2,.07*vol);noise(.05,'highpass',3400,1,.04*vol,0,.03);},
 resupply(){noise(.06,'bandpass',1200,2,.14);tone(620,880,.09,'triangle',.12,0,.05);tone(880,1180,.11,'triangle',.1,0,.14,.25);},
 lostGear(){tone(300,140,.28,'sawtooth',.1,0,0,.3);noise(.16,'lowpass',500,1,.14,0,.03);},
 swing(){noise(.15,'bandpass',600,1.6,.2,0,0,2600,.15);},
 knifeHit(){tone(210,85,.1,'sine',.34);noise(.06,'lowpass',520,1,.26);},
 hit(){noise(.02,'bandpass',2400,3,.1);tone(1500,1200,.03,'triangle',.07);},
 headDing(){tone(2300,2100,.07,'sine',.14);tone(3000,2800,.09,'sine',.07,0,.02);},
 kill(){tone(300,180,.12,'sine',.2);noise(.05,'lowpass',800,1,.12,0,.02);},
 hurt(){tone(150,62,.18,'sine',.38);noise(.12,'lowpass',380,1,.26,0,0,null,.2);},
 step(vol,alt,sprint,snow){
  if(snow){noise(.07,'bandpass',alt?1500:1250,1.4,vol*.7);noise(.05,'lowpass',300,1,vol*.35,0,.01);}
  else{noise(.04,'lowpass',alt?300:250,1,vol*.55);noise(.075,'bandpass',alt?950:820,1.1,vol*.5,0,.012);}
  if(sprint)noise(.04,'highpass',3200,1,vol*.28,0,.02);
 },
 jump(){noise(.09,'lowpass',480,1,.12);SFX.gear(.8);},
 land(){noise(.09,'lowpass',320,1,.22);SFX.gear(1.1);},
 beep(){tone(920,920,.08,'square',.1,0,0,.2);},
 fight(){tone(1150,1150,.13,'square',.13,0,0,.25);tone(1520,1520,.16,'square',.09,0,.1,.25);},
 roundWin(){[523,659,784].forEach((f,i)=>tone(f,f,.16,'triangle',.16,0,i*.09,.3));},
 roundLose(){[392,311,262].forEach((f,i)=>tone(f,f*.97,.2,'triangle',.14,0,i*.11,.3));},
 win(){[523,659,784,1046,1318].forEach((f,i)=>tone(f,f,.24,'triangle',.18,0,i*.11,.4));noise(.7,'highpass',7000,1,.05,0,.5,.5);},
 snowWin(){[784,988,1175,1568,1976].forEach((f,i)=>tone(f,f,.26,'sine',.16,0,i*.1,.5));noise(.8,'highpass',6000,1,.06,0,.4,.6);},
 lose(){[330,262,208,165].forEach((f,i)=>tone(f,f*.96,.32,'sawtooth',.09,0,i*.16,.35));},
 tick(){noise(.016,'highpass',3400,1,.12);tone(1500,1400,.02,'square',.04);},
 reveal(r){const base=r==='gold'?[523,659,784,1046,1318,1568]:r==='cov'?[440,554,659,880]:[440,554,659];
  base.forEach((f,i)=>tone(f,f,.22,'triangle',.16,0,i*.08,.4));if(r==='gold'||r==='cov')noise(.6,'highpass',7500,1,.06,0,.3,.5);},
 buy(){noise(.05,'bandpass',1300,2,.16);tone(900,1400,.1,'triangle',.15,0,.04);tone(1400,1800,.12,'triangle',.1,0,.12,.2);},
 buyOpen(){tone(700,700,.05,'square',.08);tone(1050,1050,.06,'square',.06,0,.06);},
 equip(){noise(.07,'bandpass',1100,2,.18);SFX.gear(.7);tone(800,1100,.07,'triangle',.1,0,.04);},
 err(){tone(300,175,.17,'sawtooth',.12);},
 streak(){tone(880,1320,.12,'square',.12);tone(1320,1760,.14,'square',.1,0,.09,.25);},
 bombBeep(vol,pan){tone(2350,2350,.045,'square',.13*vol,pan,0,.25);noise(.012,'highpass',4000,1,.05*vol,pan);},
 actTick(){tone(980,980,.03,'square',.07);noise(.02,'bandpass',1600,2,.05);},
 plantDone(){noise(.12,'bandpass',900,1.4,.2,0,0,null,.2);tone(700,1100,.12,'square',.15,0,.06);tone(1100,1500,.16,'square',.12,0,.16,.25);},
 defuseDone(){noise(.05,'highpass',3200,1,.22);[660,880,1100].forEach((f,i)=>tone(f,f,.15,'triangle',.14,0,.06+i*.08,.3));},
 pickup(){tone(600,950,.09,'triangle',.14);SFX.gear(.6);},
 boom(){tone(70,18,1.7,'sine',.9,0,0,.9);noise(1.3,'lowpass',420,.6,.9,0,0,90,.95);noise(.14,'highpass',2400,1,.4,0,0,null,.5);
  noise(.8,'bandpass',1200,.7,.3,0,.06,300,.8);for(let i=0;i<7;i++)noise(.05,'highpass',rand(1800,4200),2,.09,rand(-.8,.8),rand(.15,.8));},
 creak(){tone(rand(150,220),rand(90,130),.7,'sawtooth',.025,rand(-.7,.7),0,.6);},
 bird(){const f=rand(2400,3200);tone(f,f*1.2,.06,'sine',.03,rand(-.8,.8),0,.4);tone(f*1.1,f*.9,.07,'sine',.026,rand(-.8,.8),.09,.4);},
 gust(){if(!windGain)return;const t=AC.currentTime;windGain.gain.cancelScheduledValues(t);windGain.gain.setValueAtTime(windGain.gain.value,t);
  windGain.gain.linearRampToValueAtTime(.1,t+1.2);windGain.gain.linearRampToValueAtTime(.05,t+3.4);}
};
function setSound(on){SAVE.sound=on;markSave();if(master)master.gain.linearRampToValueAtTime(on?.95:0,AC.currentTime+.12);syncSoundBtns();}
function syncSoundBtns(){
 const use=SAVE.sound?'#i-snd':'#i-mute';
 ['mSndBtn','hSndBtn'].forEach(id=>{const b=$(id);if(b)b.innerHTML='<svg class="ic"><use href="'+use+'"/></svg>';});
 $('pSndBtn').textContent=SAVE.sound?'🔊 ЗВУК: ВКЛ':'🔇 ЗВУК: ВЫКЛ';
}

/* ===== SKINS ===== */
const swatchCache={},texCache={};
function makeSwatch(s){
 if(swatchCache[s.id])return swatchCache[s.id];
 const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
 const c=s.c;x.fillStyle=c[0];x.fillRect(0,0,128,128);
 const P=s.pat;
 if(P==='fade'){const g=x.createLinearGradient(0,0,128,128);g.addColorStop(0,c[0]);g.addColorStop(.55,c[1]);g.addColorStop(1,c[2]||c[1]);x.fillStyle=g;x.fillRect(0,0,128,128);}
 else if(P==='camo'){for(let i=0;i<26;i++){x.fillStyle=c[1+i%(c.length-1)];x.beginPath();x.ellipse(rand(0,128),rand(0,128),rand(9,26),rand(6,16),rand(0,3),0,7);x.fill();}}
 else if(P==='stripes'){x.lineWidth=9;for(let i=-4;i<14;i++){x.strokeStyle=c[i%2===0?1:(c[2]||c[0])];x.beginPath();x.moveTo(i*16-30,140);x.lineTo(i*16+50,-20);x.stroke();}}
 else if(P==='hex'){const r=11;for(let ry=0;ry<9;ry++)for(let rx=0;rx<9;rx++){const cx=rx*r*1.75+(ry%2?r*.87:0),cy=ry*r*1.5;x.fillStyle=(rx+ry)%3?c[0]:c[1];x.beginPath();for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6;const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;k?x.lineTo(px,py):x.moveTo(px,py);}x.closePath();x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=1.5;x.stroke();}}
 else if(P==='splatter'||P==='marble'){for(let i=0;i<(P==='marble'?60:90);i++){x.fillStyle=c[i%c.length];x.globalAlpha=rand(.4,.95);x.beginPath();x.arc(rand(0,128),rand(0,128),rand(2,P==='marble'?15:7),0,7);x.fill();}x.globalAlpha=1;}
 else if(P==='carbon'){for(let ry=0;ry<16;ry++)for(let rx=0;rx<16;rx++){x.fillStyle=(rx+ry)%2?c[0]:c[1];x.fillRect(rx*8,ry*8,8,8);x.fillStyle=c[2]||c[0];x.globalAlpha=.25;x.fillRect(rx*8,ry*8,8,3);x.globalAlpha=1;}}
 else if(P==='tiger'){x.lineWidth=7;x.lineCap='round';for(let i=0;i<9;i++){x.strokeStyle=c[1];x.beginPath();const y0=i*16;x.moveTo(-10,y0);x.bezierCurveTo(40,y0+rand(-14,14),90,y0+rand(-14,14),140,y0+rand(-8,8));x.stroke();}}
 for(let i=0;i<420;i++){x.fillStyle='rgba(0,0,0,'+rand(.02,.09)+')';x.fillRect(rand(0,128),rand(0,128),1.5,1.5);}
 const g2=x.createLinearGradient(0,0,0,128);g2.addColorStop(0,'rgba(255,255,255,.13)');g2.addColorStop(.5,'rgba(255,255,255,0)');g2.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=g2;x.fillRect(0,0,128,128);
 swatchCache[s.id]=cv;return cv;
}
const weaponIcon=w=>'<svg class="ic"><use href="#'+W[w].icon+'"/></svg>';

/* ===== THREE ===== */
let THREE_OK=false,renderer,scene,camera,clockT=0;
let mapObstacles=[],mmStatic=null,shafts=[],dustPts=null,dustBase=null,snowPts=null,snowVel=null,clouds=[];
let sunLight=null,hemiLight=null,fillLight=null,rimLight=null,muzzleLight=null,vmLight=null,sunSprite=null,sunWorld=null,skyMesh=null;
let skyTexWarm=null,skyTexCold=null,ENV_WARM=null,ENV_COLD=null,tunnelLights=[];
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function loadThree(){
 return new Promise((res,rej)=>{
  const urls=['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
   'https://unpkg.com/three@0.128.0/build/three.min.js',
   'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
  let i=0;
  const next=()=>{
   if(window.THREE)return res();
   if(i>=urls.length)return rej(new Error('three failed'));
   const s=document.createElement('script');s.src=urls[i++];
   s.onload=()=>window.THREE?res():next();s.onerror=next;document.head.appendChild(s);
  };next();
 });
}
function canvasTex(w,h,fn,srgb){const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);if(srgb!==false)t.encoding=THREE.sRGBEncoding;return t;}
function showError(){$('bootScreen').classList.remove('on');$('menuScreen').classList.remove('on');$('errorScreen').classList.add('on');}
$('errReload').addEventListener('click',()=>location.reload());
function heightCanvas(size,fn){const cv=document.createElement('canvas');cv.width=cv.height=size;fn(cv.getContext('2d'),size);return cv;}
function normalFromHeight(cv,strength){
 const s=cv.width,src=cv.getContext('2d').getImageData(0,0,s,s).data;
 const out=document.createElement('canvas');out.width=out.height=s;const oc=out.getContext('2d');
 const img=oc.createImageData(s,s),d=img.data;
 const H=(x,y)=>src[(((y+s)%s)*s+((x+s)%s))*4]/255;
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
  const dx=(H(x+1,y)-H(x-1,y))*strength,dy=(H(x,y+1)-H(x,y-1))*strength;
  let nx=-dx,ny=-dy,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
  const i=(y*s+x)*4;d[i]=(nx*.5+.5)*255;d[i+1]=(ny*.5+.5)*255;d[i+2]=(nz*.5+.5)*255;d[i+3]=255;}
 oc.putImageData(img,0,0);
 const t=new THREE.CanvasTexture(out);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function roughFromHeight(cv,lo,hi){
 const s=cv.width,src=cv.getContext('2d').getImageData(0,0,s,s).data;
 const out=document.createElement('canvas');out.width=out.height=s;const oc=out.getContext('2d');
 const img=oc.createImageData(s,s),d=img.data;
 for(let i=0;i<s*s;i++){const h=src[i*4]/255;const v=(lo+(hi-lo)*h)*255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255;}
 oc.putImageData(img,0,0);
 const t=new THREE.CanvasTexture(out);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function pbr(colorCv,heightCv,nStrength,roughLo,roughHi,rep){
 const map=new THREE.CanvasTexture(colorCv);map.encoding=THREE.sRGBEncoding;map.wrapS=map.wrapT=THREE.RepeatWrapping;
 const nrm=normalFromHeight(heightCv,nStrength),rgh=roughFromHeight(heightCv,roughLo,roughHi);
 [map,nrm,rgh].forEach(t=>{t.repeat.set(rep,rep);t.anisotropy=4;});
 return new THREE.MeshStandardMaterial({map,normalMap:nrm,roughnessMap:rgh,roughness:1,metalness:.03,normalScale:new THREE.Vector2(.9,.9)});
}
const POST={enabled:false,ok:false,rtA:null,rtB:null,rtC:null,sc:null,cam:null,quad:null,bright:null,blur:null,comp:null};
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function initPost(){
 try{
  const w=Math.floor(innerWidth*renderer.getPixelRatio()),h=Math.floor(innerHeight*renderer.getPixelRatio());
  const opt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false};
  POST.rtA=new THREE.WebGLRenderTarget(w,h,opt);POST.rtA.texture.encoding=THREE.sRGBEncoding;
  const bw=Math.max(2,Math.floor(w/4)),bh=Math.max(2,Math.floor(h/4));
  const opt2={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false};
  POST.rtB=new THREE.WebGLRenderTarget(bw,bh,opt2);POST.rtC=new THREE.WebGLRenderTarget(bw,bh,opt2);
  POST.bright=new THREE.ShaderMaterial({uniforms:{tD:{value:null},th:{value:.72},sc:{value:1.5}},vertexShader:VS,
   fragmentShader:'uniform sampler2D tD;uniform float th,sc;varying vec2 vUv;void main(){vec3 c=texture2D(tD,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));vec3 b=c*max(l-th,0.)/max(l,1e-4);gl_FragColor=vec4(b*sc,1.);}',depthTest:false,depthWrite:false});
  POST.blur=new THREE.ShaderMaterial({uniforms:{tD:{value:null},dir:{value:new THREE.Vector2()}},vertexShader:VS,
   fragmentShader:'uniform sampler2D tD;uniform vec2 dir;varying vec2 vUv;void main(){vec3 s=texture2D(tD,vUv).rgb*.227027;s+=texture2D(tD,vUv+dir*1.3846).rgb*.316216;s+=texture2D(tD,vUv-dir*1.3846).rgb*.316216;s+=texture2D(tD,vUv+dir*3.2308).rgb*.070270;s+=texture2D(tD,vUv-dir*3.2308).rgb*.070270;gl_FragColor=vec4(s,1.);}',depthTest:false,depthWrite:false});
  POST.comp=new THREE.ShaderMaterial({uniforms:{tS:{value:null},tB:{value:null},bs:{value:.55},ca:{value:.0016},vt:{value:.55},gr:{value:.035},tm:{value:0},
    con:{value:1.05},sat:{value:1.07},gam:{value:1.0},tint:{value:new THREE.Vector3(1,1,1)},res:{value:new THREE.Vector2(w,h)}},vertexShader:VS,
   fragmentShader:'uniform sampler2D tS,tB;uniform float bs,ca,vt,gr,tm,con,sat,gam;uniform vec3 tint;uniform vec2 res;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec2 uv=vUv;vec2 d=(uv-.5)*ca;vec3 c;c.r=texture2D(tS,uv+d).r;c.g=texture2D(tS,uv).g;c.b=texture2D(tS,uv-d).b;c+=texture2D(tB,uv).rgb*bs;float v=smoothstep(.99,.26,length(uv-.5)*1.32);c*=mix(1.,v,vt);c*=tint;c=pow(max(c,vec3(0.)),vec3(gam));c=(c-.5)*con+.5;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c+=(hash(uv*res+tm)-.5)*gr;gl_FragColor=vec4(clamp(c,0.,1.),1.);}',depthTest:false,depthWrite:false});
  POST.sc=new THREE.Scene();POST.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  POST.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),POST.comp);POST.quad.frustumCulled=false;POST.sc.add(POST.quad);
  POST.ok=true;
 }catch(e){POST.ok=false;}
}
function resizePost(){
 if(!POST.ok)return;
 const w=Math.floor(innerWidth*renderer.getPixelRatio()),h=Math.floor(innerHeight*renderer.getPixelRatio());
 POST.rtA.setSize(w,h);const bw=Math.max(2,Math.floor(w/4)),bh=Math.max(2,Math.floor(h/4));
 POST.rtB.setSize(bw,bh);POST.rtC.setSize(bw,bh);POST.comp.uniforms.res.value.set(w,h);
}
function pass(mat,target){POST.quad.material=mat;renderer.setRenderTarget(target);renderer.clear();renderer.render(POST.sc,POST.cam);}
function renderFrame(){
 if(POST.ok&&POST.enabled){
  renderer.setRenderTarget(POST.rtA);renderer.clear();renderer.render(scene,camera);
  POST.bright.uniforms.tD.value=POST.rtA.texture;pass(POST.bright,POST.rtB);
  const bw=POST.rtB.width,bh=POST.rtB.height;
  POST.blur.uniforms.tD.value=POST.rtB.texture;POST.blur.uniforms.dir.value.set(1/bw,0);pass(POST.blur,POST.rtC);
  POST.blur.uniforms.tD.value=POST.rtC.texture;POST.blur.uniforms.dir.value.set(0,1/bh);pass(POST.blur,POST.rtB);
  POST.comp.uniforms.tS.value=POST.rtA.texture;POST.comp.uniforms.tB.value=POST.rtB.texture;POST.comp.uniforms.tm.value=clockT*57;
  pass(POST.comp,null);renderer.setRenderTarget(null);
 }else{renderer.setRenderTarget(null);renderer.render(scene,camera);}
}
function applyGrade(){
 const th=ACTIVE_MAP.theme;
 renderer.toneMappingExposure=th.exposure*SAVE.bright*(POST.ok&&POST.enabled?1:.93);
 if(POST.ok){
  POST.bright.uniforms.th.value=th.bloomTh;
  const u=POST.comp.uniforms;
  u.bs.value=th.bloomStr;u.vt.value=th.vig;u.gr.value=th.grain;
  u.con.value=th.con;u.sat.value=th.sat;u.gam.value=th.gam;
  u.tint.value.set(th.tint[0],th.tint[1],th.tint[2]);
 }
}
function applyQuality(){
 const q=QUAL[SAVE.quality];
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pr));
 renderer.setSize(innerWidth,innerHeight);
 if(sunLight){
  if(sunLight.shadow.mapSize.x!==q.shadow){
   sunLight.shadow.mapSize.set(q.shadow,q.shadow);
   if(sunLight.shadow.map){sunLight.shadow.map.dispose();sunLight.shadow.map=null;}}
  renderer.shadowMap.needsUpdate=true;
 }
 POST.enabled=q.post;resizePost();
 buildDust(q.dust);buildSnow(q.snow);
 applyGrade();
 document.querySelectorAll('#qSeg button,#qSegPause button').forEach(b=>b.classList.toggle('sel',b.dataset.q===SAVE.quality));
 $('qDesc').textContent=q.desc;
}
function initGL(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,QUAL[SAVE.quality].pr));
 renderer.setSize(innerWidth,innerHeight);
 renderer.outputEncoding=THREE.sRGBEncoding;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0xe9c08a);
 scene.fog=new THREE.Fog(0xe6bd8c,50,170);
 camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,400);
 camera.rotation.order='YXZ';scene.add(camera);
 addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();resizePost();});
 buildShared();
 MAP_DEFS.polygon.build=buildPolygon();
 MAP_DEFS.snowtale.build=buildSnowtale();
 buildSky();buildLights();
 buildDust(QUAL[SAVE.quality].dust);buildSnow(QUAL[SAVE.quality].snow);
 buildEnv();initPost();
 setMap(SAVE.map,true);
 renderer.shadowMap.needsUpdate=true;
 THREE_OK=true;
}
function buildEnv(){
 try{
  const pm=new THREE.PMREMGenerator(renderer);
  const mk=(stops,sunCol,gndCol,sunI)=>{
   const es=new THREE.Scene();
   const t=canvasTex(32,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);
    stops.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,w,h);});
   es.add(new THREE.Mesh(new THREE.SphereGeometry(50,16,12),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide})));
   const sm=new THREE.Mesh(new THREE.SphereGeometry(sunI,10,8),new THREE.MeshBasicMaterial({color:sunCol}));
   sm.position.set(24,32,-20);es.add(sm);
   const gn=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshBasicMaterial({color:gndCol}));
   gn.rotation.x=-Math.PI/2;gn.position.y=-6;es.add(gn);
   const rt=pm.fromScene(es,.05);
   es.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});
   return rt.texture;
  };
  ENV_WARM=mk([[0,'#9fc4e8'],[.5,'#dfe6ea'],[1,'#c8b295']],0xfff6e2,0xc0b09a,6);
  ENV_COLD=mk([[0,'#16243a'],[.5,'#3b5570'],[1,'#4a5f74']],0x9fb8d0,0x2c3a48,2.6);
  pm.dispose();
 }catch(e){ENV_WARM=null;ENV_COLD=null;}
}

/* ===== SHARED ASSETS ===== */
const MAP={w:72,d:56};
let unitBox,contactTex,BUILD=null,MATS={};
function addBox(cx,cy,cz,w,h,d,type,mat,cast){
 const m=new THREE.Mesh(unitBox,mat);m.scale.set(w,h,d);m.position.set(cx,cy,cz);
 m.castShadow=!!cast;m.receiveShadow=true;BUILD.group.add(m);
 BUILD.obs.push({min:{x:cx-w/2,y:cy-h/2,z:cz-d/2},max:{x:cx+w/2,y:cy+h/2,z:cz+d/2},type,mesh:m});
 if(cast&&cy-h/2<=.05)contactShadow(cx,cz,Math.max(w,d)*1.25);
 return m;
}
function contactShadow(x,z,size){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:contactTex,transparent:true,opacity:.5,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.set(x,.014,z);m.renderOrder=1;BUILD.group.add(m);
}
function buildShared(){
 unitBox=new THREE.BoxGeometry(1,1,1);
 contactTex=canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,2,32,32,31);
  g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.6,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);},false);
 const sandH=heightCanvas(256,(x,s)=>{x.fillStyle='#808080';x.fillRect(0,0,s,s);
  for(let i=0;i<70;i++){const v=i%2?150:105;x.strokeStyle='rgba('+v+','+v+','+v+',.5)';x.lineWidth=rand(2,5);
   x.beginPath();const y=rand(0,s);x.moveTo(0,y);x.bezierCurveTo(s*.3,y+rand(-14,14),s*.7,y+rand(-14,14),s,y+rand(-8,8));x.stroke();}
  for(let i=0;i<900;i++){const v=irand(70,190);x.fillStyle='rgb('+v+','+v+','+v+')';x.beginPath();x.arc(rand(0,s),rand(0,s),rand(.6,2.4),0,7);x.fill();}});
 const sandC=document.createElement('canvas');sandC.width=sandC.height=256;{const x=sandC.getContext('2d');
  x.fillStyle='#c9a36a';x.fillRect(0,0,256,256);
  const hd=sandH.getContext('2d').getImageData(0,0,256,256).data;
  for(let i=0;i<256*256;i++){const h=hd[i*4]/255,d=(h-.5)*46;
   x.fillStyle='rgba('+(201+d|0)+','+(163+d*.9|0)+','+(106+d*.7|0)+',.55)';x.fillRect(i%256,(i/256)|0,1,1);}}
 MATS.sand=pbr(sandC,sandH,2.4,.82,.98,14);
 const wallH=heightCanvas(256,(x,s)=>{x.fillStyle='#8a8a8a';x.fillRect(0,0,s,s);
  for(let i=0;i<2200;i++){const v=irand(95,175);x.fillStyle='rgba('+v+','+v+','+v+',.5)';x.fillRect(rand(0,s),rand(0,s),rand(1,4),rand(1,4));}
  x.strokeStyle='rgba(60,60,60,.6)';x.lineWidth=2;for(let i=0;i<5;i++){x.beginPath();x.moveTo(0,i*52+20);x.lineTo(s,i*52+20);x.stroke();}});
 const wallC=document.createElement('canvas');wallC.width=wallC.height=256;{const x=wallC.getContext('2d');
  x.fillStyle='#b8977a';x.fillRect(0,0,256,256);
  const hd=wallH.getContext('2d').getImageData(0,0,256,256).data;
  for(let i=0;i<256*256;i++){const h=hd[i*4]/255,d=(h-.5)*54;
   x.fillStyle='rgba('+(184+d|0)+','+(151+d*.9|0)+','+(122+d*.8|0)+',.6)';x.fillRect(i%256,(i/256)|0,1,1);}
  x.fillStyle='rgba(72,52,32,.22)';x.fillRect(0,222,256,34);}
 MATS.wall=pbr(wallC,wallH,2.2,.78,.96,2);
 MATS.wall2=MATS.wall.clone();MATS.wall2.color=new THREE.Color(0xd8bda2);
 const woodH=heightCanvas(256,(x,s)=>{x.fillStyle='#8c8c8c';x.fillRect(0,0,s,s);
  for(let p=0;p<4;p++){x.fillStyle='#9a9a9a';x.fillRect(0,p*64+2,s,60);
   x.strokeStyle='rgba(40,40,40,.85)';x.lineWidth=3;x.strokeRect(1,p*64+2,s-2,60);
   x.fillStyle='#3a3a3a';[[12,p*64+12],[244,p*64+12],[12,p*64+52],[244,p*64+52]].forEach(pt=>{x.beginPath();x.arc(pt[0],pt[1],3,0,7);x.fill();});}});
 const woodC=document.createElement('canvas');woodC.width=woodC.height=256;{const x=woodC.getContext('2d');
  x.fillStyle='#a06a35';x.fillRect(0,0,256,256);
  for(let p=0;p<4;p++){x.fillStyle=p%2?'#96622f':'#ab723a';x.fillRect(0,p*64+2,256,60);
   x.strokeStyle='rgba(58,34,12,.6)';x.lineWidth=3;x.strokeRect(1,p*64+2,254,60);
   for(let i=0;i<24;i++){x.strokeStyle='rgba(80,48,18,'+rand(.12,.32)+')';x.lineWidth=1;x.beginPath();const y=p*64+rand(6,58);x.moveTo(0,y);x.bezierCurveTo(80,y+rand(-4,4),170,y+rand(-4,4),256,y);x.stroke();}
   x.fillStyle='#4a2f10';[[12,p*64+12],[244,p*64+12],[12,p*64+52],[244,p*64+52]].forEach(pt=>{x.beginPath();x.arc(pt[0],pt[1],3.2,0,7);x.fill();});}}
 MATS.wood=pbr(woodC,woodH,2.8,.6,.88,1);
 const bagH=heightCanvas(256,(x,s)=>{x.fillStyle='#606060';x.fillRect(0,0,s,s);
  for(let r=0;r<4;r++)for(let c2=0;c2<4;c2++){const ox=c2*64+(r%2?32:0),oy=r*64;
   const g=x.createRadialGradient(ox+32,oy+30,4,ox+32,oy+32,34);g.addColorStop(0,'#d8d8d8');g.addColorStop(.75,'#909090');g.addColorStop(1,'#4a4a4a');
   x.fillStyle=g;x.beginPath();x.ellipse(ox+32,oy+32,33,25,0,0,7);x.fill();}});
 const bagC=document.createElement('canvas');bagC.width=bagC.height=256;{const x=bagC.getContext('2d');
  x.fillStyle='#7d6d4a';x.fillRect(0,0,256,256);
  for(let r=0;r<4;r++)for(let c2=0;c2<4;c2++){const ox=c2*64+(r%2?32:0),oy=r*64;
   const g=x.createRadialGradient(ox+26,oy+24,4,ox+32,oy+32,36);g.addColorStop(0,'#a3915f');g.addColorStop(.7,'#8a7a52');g.addColorStop(1,'#5e5236');
   x.fillStyle=g;x.beginPath();x.ellipse(ox+32,oy+32,33,25,0,0,7);x.fill();
   x.strokeStyle='rgba(48,40,22,.55)';x.lineWidth=2.5;x.stroke();}}
 MATS.bag=pbr(bagC,bagH,3.2,.85,1,1);
 const concH=heightCanvas(128,(x,s)=>{x.fillStyle='#888';x.fillRect(0,0,s,s);
  for(let i=0;i<1400;i++){const v=irand(90,170);x.fillStyle='rgba('+v+','+v+','+v+',.5)';x.fillRect(rand(0,s),rand(0,s),rand(1,3),rand(1,3));}});
 const concC=document.createElement('canvas');concC.width=concC.height=128;{const x=concC.getContext('2d');x.fillStyle='#8f8577';x.fillRect(0,0,128,128);
  for(let i=0;i<900;i++){x.fillStyle='rgba('+irand(110,160)+','+irand(105,150)+','+irand(95,135)+','+rand(.15,.4)+')';x.fillRect(rand(0,128),rand(0,128),rand(1,3),rand(1,3));}}
 MATS.conc=pbr(concC,concH,1.6,.8,.98,2);
 const rustH=heightCanvas(128,(x,s)=>{x.fillStyle='#7a7a7a';x.fillRect(0,0,s,s);
  for(let i=0;i<60;i++){const v=irand(60,190);x.fillStyle='rgba('+v+','+v+','+v+',.5)';x.beginPath();x.arc(rand(0,s),rand(0,s),rand(3,14),0,7);x.fill();}
  x.strokeStyle='rgba(50,50,50,.6)';x.lineWidth=3;[16,64,112].forEach(y=>{x.beginPath();x.moveTo(0,y);x.lineTo(s,y);x.stroke();});});
 const mkBarrel=base=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,128,128);
  for(let i=0;i<70;i++){x.fillStyle='rgba('+irand(90,150)+','+irand(55,85)+','+irand(25,45)+','+rand(.15,.55)+')';x.beginPath();x.arc(rand(0,128),rand(0,128),rand(2,12),0,7);x.fill();}
  x.fillStyle='rgba(0,0,0,.25)';[16,64,112].forEach(y=>x.fillRect(0,y-2,128,4));
  const m=pbr(c,rustH,2,.35,.8,1);m.metalness=.55;return m;};
 MATS.barrelR=mkBarrel('#a03a30');MATS.barrelB=mkBarrel('#2f5f9a');
 /* --- SNOWTALE: сумеречная палитра, снег холодно-серый, не белый --- */
 const snowH=heightCanvas(256,(x,s)=>{x.fillStyle='#8a8a8a';x.fillRect(0,0,s,s);
  for(let i=0;i<48;i++){const g=x.createRadialGradient(rand(0,s),rand(0,s),4,rand(0,s),rand(0,s),rand(20,60));
   g.addColorStop(0,'#c4c4c4');g.addColorStop(1,'rgba(128,128,128,0)');x.fillStyle=g;x.fillRect(0,0,s,s);}
  for(let i=0;i<700;i++){const v=irand(100,180);x.fillStyle='rgba('+v+','+v+','+v+',.4)';x.beginPath();x.arc(rand(0,s),rand(0,s),rand(.6,2),0,7);x.fill();}});
 const snowC=document.createElement('canvas');snowC.width=snowC.height=256;{const x=snowC.getContext('2d');
  x.fillStyle='#aabccb';x.fillRect(0,0,256,256);
  const hd=snowH.getContext('2d').getImageData(0,0,256,256).data;
  for(let i=0;i<256*256;i++){const h=hd[i*4]/255,d=(h-.5)*40;
   x.fillStyle='rgba('+clamp(170+d*.6,0,255).toFixed(0)+','+clamp(188+d*.5,0,255).toFixed(0)+','+clamp(203+d*.35,0,255).toFixed(0)+',.6)';
   x.fillRect(i%256,(i/256)|0,1,1);}
  for(let i=0;i<180;i++){x.fillStyle='rgba(226,240,250,'+rand(.15,.45)+')';x.fillRect(rand(0,256),rand(0,256),1.3,1.3);}
  for(let i=0;i<24;i++){x.fillStyle='rgba(66,92,116,'+rand(.06,.18)+')';x.beginPath();x.ellipse(rand(0,256),rand(0,256),rand(12,44),rand(6,18),rand(0,3),0,7);x.fill();}}
 MATS.snowGround=pbr(snowC,snowH,1.8,.7,.95,12);
 MATS.snowGround.envMapIntensity=.5;
 const iceWallC=document.createElement('canvas');iceWallC.width=iceWallC.height=256;{const x=iceWallC.getContext('2d');
  x.fillStyle='#6d8296';x.fillRect(0,0,256,256);
  const hd=wallH.getContext('2d').getImageData(0,0,256,256).data;
  for(let i=0;i<256*256;i++){const h=hd[i*4]/255,d=(h-.5)*46;
   x.fillStyle='rgba('+clamp(109+d*.7,0,255).toFixed(0)+','+clamp(130+d*.7,0,255).toFixed(0)+','+clamp(150+d*.6,0,255).toFixed(0)+',.6)';
   x.fillRect(i%256,(i/256)|0,1,1);}
  x.fillStyle='rgba(196,220,238,.5)';x.fillRect(0,0,256,22);
  for(let i=0;i<26;i++){x.fillStyle='rgba(190,214,234,'+rand(.14,.36)+')';x.beginPath();x.ellipse(rand(0,256),rand(0,34),rand(10,40),rand(4,11),0,0,7);x.fill();}
  x.fillStyle='rgba(24,38,52,.28)';x.fillRect(0,224,256,32);}
 MATS.iceWall=pbr(iceWallC,wallH,2,.55,.9,2);MATS.iceWall.envMapIntensity=.45;
 MATS.iceWall2=MATS.iceWall.clone();MATS.iceWall2.color=new THREE.Color(0xa8c0d4);
 const snowCrateC=document.createElement('canvas');snowCrateC.width=snowCrateC.height=256;{const x=snowCrateC.getContext('2d');
  x.fillStyle='#9db0c1';x.fillRect(0,0,256,256);
  for(let p=0;p<4;p++){x.fillStyle=p%2?'#93a8bb':'#a6b9c9';x.fillRect(0,p*64+2,256,60);
   x.strokeStyle='rgba(58,84,108,.6)';x.lineWidth=3;x.strokeRect(1,p*64+2,254,60);
   for(let i=0;i<18;i++){x.strokeStyle='rgba(110,140,166,'+rand(.1,.28)+')';x.lineWidth=1;x.beginPath();const y=p*64+rand(6,58);x.moveTo(0,y);x.bezierCurveTo(80,y+rand(-4,4),170,y+rand(-4,4),256,y);x.stroke();}
   x.fillStyle='rgba(46,68,90,.8)';[[12,p*64+12],[244,p*64+12],[12,p*64+52],[244,p*64+52]].forEach(pt=>{x.beginPath();x.arc(pt[0],pt[1],3,0,7);x.fill();});}}
 MATS.snowCrate=pbr(snowCrateC,woodH,2.6,.62,.92,1);MATS.snowCrate.envMapIntensity=.45;
 const snowBagC=document.createElement('canvas');snowBagC.width=snowBagC.height=256;{const x=snowBagC.getContext('2d');
  x.fillStyle='#8497a9';x.fillRect(0,0,256,256);
  for(let r=0;r<4;r++)for(let c2=0;c2<4;c2++){const ox=c2*64+(r%2?32:0),oy=r*64;
   const g=x.createRadialGradient(ox+26,oy+24,4,ox+32,oy+32,36);g.addColorStop(0,'#c2d4e2');g.addColorStop(.7,'#9db1c3');g.addColorStop(1,'#5f7488');
   x.fillStyle=g;x.beginPath();x.ellipse(ox+32,oy+32,33,25,0,0,7);x.fill();
   x.strokeStyle='rgba(52,74,96,.55)';x.lineWidth=2.5;x.stroke();}}
 MATS.snowBag=pbr(snowBagC,bagH,3,.7,.95,1);MATS.snowBag.envMapIntensity=.4;
 MATS.ice=new THREE.MeshStandardMaterial({color:0x7ba6c2,roughness:.16,metalness:.06,envMapIntensity:.6});
 MATS.iceDark=new THREE.MeshStandardMaterial({color:0x4e6a85,roughness:.26,metalness:.1,envMapIntensity:.5});
 MATS.pine=new THREE.MeshStandardMaterial({color:0x1b3c2e,roughness:.92});
 MATS.pineSnow=new THREE.MeshStandardMaterial({color:0xa8bfd0,roughness:.82});
 MATS.trunk=new THREE.MeshStandardMaterial({color:0x35251a,roughness:.95});
 MATS.lampPost=new THREE.MeshStandardMaterial({color:0x222b35,roughness:.6,metalness:.5});
 MATS.lampGlow=new THREE.MeshStandardMaterial({color:0xffdca0,emissive:0xffb85c,emissiveIntensity:3.2,roughness:.4});
 MATS.snowMound=new THREE.MeshStandardMaterial({color:0xa6bccd,roughness:.86});
}
function buildSky(){
 skyTexWarm=canvasTex(64,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#5f9bd6');g.addColorStop(.34,'#a8c4d8');g.addColorStop(.52,'#e8d3ac');g.addColorStop(.66,'#f2c184');g.addColorStop(.82,'#dda863');g.addColorStop(1,'#c09257');
  x.fillStyle=g;x.fillRect(0,0,w,h);});
 skyTexCold=canvasTex(64,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#0a1220');g.addColorStop(.24,'#152740');g.addColorStop(.44,'#2b4763');g.addColorStop(.58,'#4a6785');g.addColorStop(.7,'#6d89a4');g.addColorStop(.84,'#54718c');g.addColorStop(1,'#33495e');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  const gl=x.createRadialGradient(32,352,4,32,352,120);
  gl.addColorStop(0,'rgba(214,178,140,.4)');gl.addColorStop(1,'rgba(214,178,140,0)');
  x.fillStyle=gl;x.fillRect(0,240,w,240);
  for(let i=0;i<70;i++){x.fillStyle='rgba(226,240,255,'+rand(.15,.6)+')';x.fillRect(rand(0,w),rand(0,150),1,1);}});
 skyMesh=new THREE.Mesh(new THREE.SphereGeometry(300,32,20),new THREE.MeshBasicMaterial({map:skyTexWarm,side:THREE.BackSide,fog:false,depthWrite:false}));
 scene.add(skyMesh);
 const sunT=canvasTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,2,64,64,64);
  g.addColorStop(0,'rgba(255,250,235,1)');g.addColorStop(.2,'rgba(255,228,180,.85)');g.addColorStop(.55,'rgba(255,190,120,.22)');g.addColorStop(1,'rgba(255,170,90,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);});
 sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:sunT,transparent:true,blending:THREE.AdditiveBlending,fog:false,depthWrite:false}));
 sunSprite.scale.set(70,70,1);sunWorld=V3(120,150,-190);sunSprite.position.copy(sunWorld);scene.add(sunSprite);
 const cloudT=canvasTex(256,128,(x,w,h)=>{x.clearRect(0,0,w,h);
  for(let i=0;i<26;i++){const g=x.createRadialGradient(rand(30,226),rand(40,88),2,rand(30,226),rand(40,88),rand(24,58));
   g.addColorStop(0,'rgba(255,252,246,.5)');g.addColorStop(1,'rgba(255,252,246,0)');x.fillStyle=g;x.fillRect(0,0,w,h);}});
 for(let i=0;i<7;i++){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudT,transparent:true,opacity:.3,fog:false,depthWrite:false}));
  sp.scale.set(rand(70,130),rand(24,44),1);sp.position.set(rand(-160,160),rand(58,92),rand(-190,-60));
  sp.userData.baseOp=rand(.22,.42);scene.add(sp);clouds.push(sp);}
}
function buildLights(){
 hemiLight=new THREE.HemisphereLight(0xbfd8f0,0xb08a50,.62);scene.add(hemiLight);
 sunLight=new THREE.DirectionalLight(0xffdcb0,1.75);sunLight.position.set(38,52,-30);
 sunLight.castShadow=true;sunLight.shadow.mapSize.set(QUAL[SAVE.quality].shadow,QUAL[SAVE.quality].shadow);
 const sc=sunLight.shadow.camera;sc.left=-48;sc.right=48;sc.top=42;sc.bottom=-42;sc.near=5;sc.far=140;
 sunLight.shadow.bias=-.0004;sunLight.shadow.radius=2;scene.add(sunLight);
 fillLight=new THREE.DirectionalLight(0x86b0dc,.34);fillLight.position.set(-30,26,34);scene.add(fillLight);
 rimLight=new THREE.DirectionalLight(0xff9a50,.28);rimLight.position.set(-10,14,-40);scene.add(rimLight);
 muzzleLight=new THREE.PointLight(0xffc36b,0,11,2);camera.add(muzzleLight);muzzleLight.position.set(.25,-.18,-.9);
 vmLight=new THREE.PointLight(0xffe8cc,.26,3.4,2);camera.add(vmLight);vmLight.position.set(.18,-.1,-.42);
 // фонари туннелей SNOWTALE — постоянный набор источников, интенсивность по карте
 [[-26.2,-4],[-26.2,4],[26.2,-4],[26.2,4]].forEach(p=>{
  const l=new THREE.PointLight(0xffbe72,0,11,2);l.position.set(p[0],2.25,p[1]);scene.add(l);tunnelLights.push(l);});
}
function makeBanner(x,z,rot,txt,col){
 const t=canvasTex(256,128,(c2,w,h)=>{c2.fillStyle=col;c2.fillRect(0,0,w,h);
  for(let i=0;i<400;i++){c2.fillStyle='rgba(0,0,0,'+rand(.02,.1)+')';c2.fillRect(rand(0,w),rand(0,h),rand(1,4),rand(1,3));}
  c2.fillStyle='rgba(0,0,0,.25)';c2.fillRect(0,h-22,w,22);c2.fillStyle='#f6ead6';c2.font='bold 40px "Russo One",sans-serif';
  c2.textAlign='center';c2.textBaseline='middle';c2.fillText(txt,w/2,h/2-8);
  c2.strokeStyle='rgba(246,234,214,.5)';c2.lineWidth=6;c2.strokeRect(6,6,w-12,h-12);});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.7),new THREE.MeshStandardMaterial({map:t,roughness:.92,side:THREE.DoubleSide}));
 m.position.set(x,2.3,z);m.rotation.y=rot;BUILD.group.add(m);
}
function makeSiteLetter(txt,x,z,color){
 const t=canvasTex(128,128,(c2,w,h)=>{c2.fillStyle=color;c2.font='bold 96px "Russo One",sans-serif';c2.textAlign='center';c2.textBaseline='middle';c2.fillText(txt,w/2,h/2+6);});
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
 sp.scale.set(2.4,2.4,1);sp.position.set(x,3.6,z);BUILD.group.add(sp);
}
function makeShaft(x,y,z,color,op){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.9,7,10,1,true),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 m.position.set(x,y,z);m.rotation.z=.42;m.rotation.x=.12;m.userData.map=BUILD.id;m.userData.baseOp=op;
 BUILD.group.add(m);shafts.push(m);
}

/* ===== POLYGON ===== */
function buildPolygon(){
 const group=new THREE.Group();group.name='POLYGON';scene.add(group);
 BUILD={group,obs:[],id:'polygon'};
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(MAP.w+8,MAP.d+8),MATS.sand);
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);
 const markT=canvasTex(1024,1024,(x,w,h)=>{
  x.clearRect(0,0,w,h);
  const wx=v=>(v+36)/72*w,wz=v=>(v+28)/56*h;
  x.fillStyle='rgba(150,115,70,.28)';x.fillRect(wx(-4),0,wx(4)-wx(-4),h);
  x.fillRect(wx(25),wz(-22),wx(33)-wx(25),wz(22)-wz(-22));
  x.fillRect(wx(-33),wz(-22),wx(-25)-wx(-33),wz(22)-wz(-22));
  x.fillStyle='rgba(194,47,53,.16)';x.fillRect(0,wz(21),w,h-wz(21));
  x.fillStyle='rgba(47,111,208,.16)';x.fillRect(0,0,w,wz(-21));
  const site=(cx,cz,letter)=>{const s=5.5;x.strokeStyle='rgba(232,163,61,.85)';x.lineWidth=7;x.setLineDash([26,16]);
   x.strokeRect(wx(cx-s),wz(cz-s),wx(cx+s)-wx(cx-s),wz(cz+s)-wz(cz-s));x.setLineDash([]);
   x.fillStyle='rgba(232,163,61,.8)';x.font='bold 150px "Russo One",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(letter,wx(cx),wz(cz));};
  site(20,-15,'A');site(-20,-15,'B');
  x.strokeStyle='rgba(246,234,214,.22)';x.lineWidth=4;x.beginPath();x.moveTo(0,wz(0));x.lineTo(w,wz(0));x.stroke();});
 const marks=new THREE.Mesh(new THREE.PlaneGeometry(MAP.w+8,MAP.d+8),new THREE.MeshBasicMaterial({map:markT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 marks.rotation.x=-Math.PI/2;marks.position.y=.008;marks.renderOrder=1;group.add(marks);
 addBox(0,2,-28.5,74,4,1,'wall',MATS.wall,true);addBox(0,2,28.5,74,4,1,'wall',MATS.wall,true);
 addBox(-36.5,2,0,1,4,58,'wall',MATS.wall,true);addBox(36.5,2,0,1,4,58,'wall',MATS.wall,true);
 addBox(-2.8,1.5,0,3.6,3,.8,'wall',MATS.wall2,true);addBox(2.8,1.5,0,3.6,3,.8,'wall',MATS.wall2,true);
 addBox(-2.8,3.35,0,3.6,.7,1,'wall',MATS.wall2,true);addBox(2.8,3.35,0,3.6,.7,1,'wall',MATS.wall2,true);
 [[-5,9],[-5,-9],[5,9],[5,-9]].forEach(p=>addBox(p[0],1.6,p[1],.8,3.2,10,'wall',MATS.wall,true));
 addBox(14,1.6,-18,.8,3.2,10,'wall',MATS.wall,true);
 addBox(15.5,1.6,-8,3,3.2,.8,'wall',MATS.wall,true);addBox(23,1.6,-8,6,3.2,.8,'wall',MATS.wall,true);
 addBox(-14,1.6,-18,.8,3.2,10,'wall',MATS.wall,true);
 addBox(-15.5,1.6,-8,3,3.2,.8,'wall',MATS.wall,true);addBox(-23,1.6,-8,6,3.2,.8,'wall',MATS.wall,true);
 [[24,13],[24,-13],[-24,13],[-24,-13]].forEach(p=>addBox(p[0],1.6,p[1],.8,3.2,10,'wall',MATS.wall,true));
 addBox(-30,3.2,0,12,.5,13,'wall',MATS.conc,true);
 [[-26.5,5.5],[-26.5,-5.5],[-33.5,5.5],[-33.5,-5.5]].forEach(p=>addBox(p[0],1.5,p[1],.7,3,.7,'wall',MATS.conc,true));
 [[-8,21],[8,21],[-8,-21],[8,-21],[20,-10],[-20,-10],[0,16.5],[0,-16.5]].forEach(p=>addBox(p[0],.5,p[1],5,1,.95,'sand',MATS.bag,true));
 const crate=(x,z,s,h,y)=>addBox(x,(y||0)+h/2,z,s,h,s,'wood',MATS.wood,true);
 crate(8,5,1.7,1.7);crate(-8,5,1.7,1.7);crate(8,-5,1.7,1.7);crate(-8,-5,1.7,1.7);
 crate(12,10,1.6,1.6);crate(12,10,1.1,1.1,1.6);crate(-12,10,1.6,1.6);
 crate(20,-15,2.2,2.2);crate(22.2,-15,1.4,1.4);crate(20,-15,1.3,1.3,2.2);
 crate(-20,-15,2.2,2.2);crate(-22.2,-15,1.4,1.4);crate(-20,-15,1.3,1.3,2.2);
 crate(0,11,1.6,1.6);crate(0,-11,1.6,1.6);
 crate(30.5,-2,2,2);crate(30.5,3,1.5,1.5);crate(-30,9,1.6,1.6);crate(-29,-9,1.7,1.7);
 crate(18,14,1.6,1.6);crate(-18,14,1.6,1.6);
 const barrelGeo=new THREE.CylinderGeometry(.45,.45,1.1,14);
 [[16,6,MATS.barrelR],[-16,6,MATS.barrelB],[26,-19,MATS.barrelR],[-26,-19,MATS.barrelB],[6,20,MATS.barrelB],[-6,-20,MATS.barrelR]].forEach(p=>{
  const m=new THREE.Mesh(barrelGeo,p[2]);m.position.set(p[0],.55,p[1]);m.castShadow=true;m.receiveShadow=true;group.add(m);
  BUILD.obs.push({min:{x:p[0]-.45,y:0,z:p[1]-.45},max:{x:p[0]+.45,y:1.1,z:p[1]+.45},type:'wall',mesh:m});
  contactShadow(p[0],p[1],1.5);});
 makeBanner(0,27.9,Math.PI,'КРАСНЫЕ','#8e2b24');makeBanner(-20,27.9,Math.PI,'ЮГ · БАЗА','#6d241d');
 makeBanner(0,-27.9,0,'СИНИЕ','#24486b');makeBanner(20,-27.9,0,'СЕВЕР · БАЗА','#1d405f');
 makeSiteLetter('A',20,-15,'rgba(232,163,61,.95)');makeSiteLetter('B',-20,-15,'rgba(232,163,61,.95)');
 [[-28,3.5,2],[-31,3.5,-3],[-27,3.5,-1],[0,3.4,1.5],[1.5,3.4,-1.5],[18,3.4,-6],[-18,3.4,-6]].forEach(p=>makeShaft(p[0],p[1],p[2],0xffd9a0,.05));
 [[-70,-40,40,10],[60,-70,50,14],[-60,60,46,9],[75,45,44,12],[0,-95,70,16],[-95,0,40,11]].forEach(p=>{
  const m=new THREE.Mesh(unitBox,new THREE.MeshStandardMaterial({color:0x9a7c52,roughness:1}));
  m.scale.set(p[2],p[3],22);m.position.set(p[0],p[3]/2-1.5,p[1]);m.rotation.y=rand(-.4,.4);group.add(m);});
 const nameT=canvasTex(512,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='rgba(246,234,214,.9)';x.font='bold 84px "Russo One",sans-serif';
  x.textAlign='center';x.textBaseline='middle';x.fillText('POLYGON',w/2,h/2);});
 const nameSp=new THREE.Sprite(new THREE.SpriteMaterial({map:nameT,transparent:true,depthWrite:false,fog:false}));
 nameSp.scale.set(14,3.5,1);nameSp.position.set(0,7.4,27.4);group.add(nameSp);
 const res={group,obs:BUILD.obs,id:'polygon'};BUILD=null;return res;
}

/* ===== SNOWTALE ===== */
function buildSnowtale(){
 const group=new THREE.Group();group.name='SNOWTALE';scene.add(group);
 BUILD={group,obs:[],id:'snowtale'};
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(MAP.w+8,MAP.d+8),MATS.snowGround);
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);
 const markT=canvasTex(1024,1024,(x,w,h)=>{
  x.clearRect(0,0,w,h);
  const wx=v=>(v+36)/72*w,wz=v=>(v+28)/56*h;
  x.fillStyle='rgba(58,86,112,.24)';x.fillRect(wx(25),wz(-18),wx(35)-wx(25),wz(18)-wz(-18));
  x.fillRect(wx(-35),wz(-18),wx(-25)-wx(-35),wz(18)-wz(-18));
  x.fillStyle='rgba(194,47,53,.14)';x.fillRect(0,wz(21),w,h-wz(21));
  x.fillStyle='rgba(47,111,208,.14)';x.fillRect(0,0,w,wz(-21));
  const site=(cx,cz,letter)=>{const s=5.5;x.strokeStyle='rgba(127,216,255,.7)';x.lineWidth=7;x.setLineDash([26,16]);
   x.strokeRect(wx(cx-s),wz(cz-s),wx(cx+s)-wx(cx-s),wz(cz+s)-wz(cz-s));x.setLineDash([]);
   x.fillStyle='rgba(127,216,255,.65)';x.font='bold 150px "Russo One",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(letter,wx(cx),wz(cz));};
  site(19,-16,'A');site(-19,-16,'B');
  x.strokeStyle='rgba(196,222,242,.16)';x.lineWidth=5;x.beginPath();x.moveTo(wx(3),wz(24));x.lineTo(wx(3),wz(-22));x.stroke();
  x.font='bold 44px "Russo One",sans-serif';x.fillStyle='rgba(150,186,214,.32)';
  x.fillText('ICE TUNNEL',wx(29.5),wz(0));x.fillText('ICE TUNNEL',wx(-29.5),wz(0));});
 const marks=new THREE.Mesh(new THREE.PlaneGeometry(MAP.w+8,MAP.d+8),new THREE.MeshBasicMaterial({map:markT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 marks.rotation.x=-Math.PI/2;marks.position.y=.008;marks.renderOrder=1;group.add(marks);
 addBox(0,2,-28.5,74,4,1,'wall',MATS.iceWall,true);addBox(0,2,28.5,74,4,1,'wall',MATS.iceWall,true);
 addBox(-36.5,2,0,1,4,58,'wall',MATS.iceWall,true);addBox(36.5,2,0,1,4,58,'wall',MATS.iceWall,true);
 [-1,1].forEach(sgn=>{
  addBox(sgn*25,1.6,-11,.8,3.2,10,'wall',MATS.iceWall,true);
  addBox(sgn*25,1.6,11,.8,3.2,10,'wall',MATS.iceWall,true);
  addBox(sgn*30.5,3.25,0,11,.5,34,'wall',MATS.iceDark,true);
  [[27,10],[27,-10],[34,10],[34,-10]].forEach(p=>addBox(sgn*p[0],1.5,p[1],.6,3,.6,'wall',MATS.iceDark,true));
  [-12,-4,4,12].forEach(z=>{
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.2,6),MATS.lampPost);
   post.position.set(sgn*26.2,1.1,z);group.add(post);
   const bulb=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),MATS.lampGlow);
   bulb.position.set(sgn*26.2,2.25,z);group.add(bulb);
   const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffc27a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));
   gl.scale.set(2.6,2.6,1);gl.position.set(sgn*26.2,2.25,z);group.add(gl);
   const pool=new THREE.Mesh(new THREE.PlaneGeometry(5.4,5.4),new THREE.MeshBasicMaterial({map:glowTex(),color:0xffb066,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false}));
   pool.rotation.x=-Math.PI/2;pool.position.set(sgn*27.6,.03,z);group.add(pool);
  });
  makeShaft(sgn*29,3.4,6,0x9fc8e8,.035);makeShaft(sgn*29,3.4,-6,0x9fc8e8,.035);
 });
 const fountain=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.75,1.1,18),MATS.ice);
 fountain.position.set(0,.55,0);fountain.castShadow=true;fountain.receiveShadow=true;group.add(fountain);
 BUILD.obs.push({min:{x:-1.75,y:0,z:-1.75},max:{x:1.75,y:1.1,z:1.75},type:'wall',mesh:fountain});
 contactShadow(0,0,4.4);
 const spire=new THREE.Mesh(new THREE.ConeGeometry(.5,1.8,10),MATS.ice);
 spire.position.set(0,2,0);spire.castShadow=true;group.add(spire);
 const crate=(x,z,s,h,y)=>addBox(x,(y||0)+h/2,z,s,h,s,'wood',MATS.snowCrate,true);
 crate(5,8,1.6,1.6);crate(-5,8,1.6,1.6);crate(5,-8,1.6,1.6);crate(-5,-8,1.6,1.6);
 crate(12,3,1.8,1.8);crate(-12,3,1.8,1.8);crate(12,-3,1.5,1.5,1.8);
 crate(21,-16,2.2,2.2);crate(23.2,-16,1.4,1.4);crate(21,-16,1.3,1.3,2.2);
 crate(-21,-16,2.2,2.2);crate(-23.2,-16,1.4,1.4);crate(-21,-16,1.3,1.3,2.2);
 crate(9,18,1.6,1.6);crate(-9,18,1.6,1.6);
 addBox(24,1.6,-20,6,3.2,.8,'wall',MATS.iceWall,true);addBox(-24,1.6,-20,6,3.2,.8,'wall',MATS.iceWall,true);
 [[22,-11],[-22,-11],[8,21],[-8,21],[8,-21],[-8,-21],[0,14],[0,-14]].forEach(p=>addBox(p[0],.5,p[1],5,1,.95,'sand',MATS.snowBag,true));
 [[7,0,6,4],[-7,0,6,4],[16,10,7,5],[-16,10,7,5],[0,-19,10,4]].forEach(p=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(p[2],p[3]),MATS.ice);
  m.rotation.x=-Math.PI/2;m.position.set(p[0],.02,p[1]);m.receiveShadow=true;group.add(m);});
 const pineAt=(x,z,s)=>{
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(.13*s,.18*s,1*s,6),MATS.trunk);
  tr.position.set(x,.5*s,z);tr.castShadow=true;group.add(tr);
  for(let i=0;i<3;i++){
   const r=(1.25-i*.3)*s,h=1.5*s;
   const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,9),MATS.pine);
   c.position.set(x,(1+i*.85)*s,z);c.castShadow=true;group.add(c);
   const cap=new THREE.Mesh(new THREE.ConeGeometry(r*.72,h*.42,9),MATS.pineSnow);
   cap.position.set(x,(1+i*.85)*s+h*.32,z);group.add(cap);}
  contactShadow(x,z,2.4*s);
 };
 [[-33,24,1.1],[33,24,1.1],[-33,-24,1.2],[33,-24,1.2],[-20,26,.9],[20,26,.9],[-20,-26,.9],[20,-26,.9],
  [-14,22,.8],[14,22,.8],[-14,-25,.85],[14,-25,.85],[-3,26,1],[3,26,1]].forEach(p=>pineAt(p[0],p[1],p[2]));
 [[-24,6,2.4],[24,-6,2.4],[-10,-24,2],[10,24,2],[-31,-20,2.2],[31,20,2.2]].forEach(p=>{
  const m=new THREE.Mesh(new THREE.SphereGeometry(p[2],12,8),MATS.snowMound);
  m.scale.set(1,.34,1);m.position.set(p[0],.05,p[1]);m.receiveShadow=true;group.add(m);});
 makeBanner(0,27.9,Math.PI,'КРАСНЫЕ','#6d2422');makeBanner(-20,27.9,Math.PI,'SNOWTALE','#15384f');
 makeBanner(0,-27.9,0,'СИНИЕ','#1b3757');makeBanner(20,-27.9,0,'SNOWTALE','#15384f');
 makeSiteLetter('A',19,-16,'rgba(127,216,255,.9)');makeSiteLetter('B',-19,-16,'rgba(127,216,255,.9)');
 [[-70,-40,44,12],[60,-70,52,16],[-60,60,48,11],[75,45,46,13],[0,-95,72,18],[-95,0,42,12]].forEach(p=>{
  const m=new THREE.Mesh(unitBox,new THREE.MeshStandardMaterial({color:0x6d8598,roughness:.94}));
  m.scale.set(p[2],p[3],22);m.position.set(p[0],p[3]/2-1.5,p[1]);m.rotation.y=rand(-.4,.4);group.add(m);});
 const nameT=canvasTex(512,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='rgba(198,224,244,.85)';x.font='bold 80px "Russo One",sans-serif';
  x.textAlign='center';x.textBaseline='middle';x.fillText('SNOWTALE',w/2,h/2);});
 const nameSp=new THREE.Sprite(new THREE.SpriteMaterial({map:nameT,transparent:true,depthWrite:false,fog:false}));
 nameSp.scale.set(15,3.6,1);nameSp.position.set(0,7.4,27.4);group.add(nameSp);
 const res={group,obs:BUILD.obs,id:'snowtale'};BUILD=null;return res;
}
let _glowTex=null;
function glowTex(){
 if(_glowTex)return _glowTex;
 _glowTex=canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,2,32,32,31);
  g.addColorStop(0,'rgba(255,235,190,.9)');g.addColorStop(.4,'rgba(255,200,130,.32)');g.addColorStop(1,'rgba(255,180,90,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);});
 return _glowTex;
}
function buildDust(n){
 if(dustPts){scene.remove(dustPts);dustPts.geometry.dispose();dustPts.material.dispose();dustPts=null;}
 const th=ACTIVE_MAP.theme;
 const pos=new Float32Array(n*3);dustBase=new Float32Array(n*3);
 for(let i=0;i<n;i++){dustBase[i*3]=rand(-35,35);dustBase[i*3+1]=rand(.3,6.5);dustBase[i*3+2]=rand(-27,27);}
 pos.set(dustBase);
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
 dustPts=new THREE.Points(dg,new THREE.PointsMaterial({color:th.dust,size:th.dustSize,transparent:true,opacity:th.dustOp,blending:THREE.AdditiveBlending,depthWrite:false}));
 dustPts.frustumCulled=false;dustPts.visible=ACTIVE_MAP.id==='polygon';scene.add(dustPts);
}
function buildSnow(n){
 if(snowPts){scene.remove(snowPts);snowPts.geometry.dispose();snowPts.material.dispose();snowPts=null;}
 const th=MAP_DEFS.snowtale.theme;
 const pos=new Float32Array(n*3);snowVel=new Float32Array(n*2);
 for(let i=0;i<n;i++){
  pos[i*3]=rand(-38,38);pos[i*3+1]=rand(0,16);pos[i*3+2]=rand(-30,30);
  snowVel[i*2]=rand(.7,2.1);snowVel[i*2+1]=rand(0,6.28);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
 snowPts=new THREE.Points(g,new THREE.PointsMaterial({color:th.snowCol,size:th.snowSize,transparent:true,opacity:th.snowOp,depthWrite:false}));
 snowPts.frustumCulled=false;snowPts.visible=ACTIVE_MAP.id==='snowtale';scene.add(snowPts);
}
function setMap(id,silent){
 const def=MAP_DEFS[id]||MAP_DEFS.polygon;
 ACTIVE_MAP=def;LANES=def.lanes;SITES=def.sites;SITE_R=def.siteR;
 mapObstacles=def.build.obs;
 MAP_DEFS.polygon.build.group.visible=(def.id==='polygon');
 MAP_DEFS.snowtale.build.group.visible=(def.id==='snowtale');
 const th=def.theme;
 scene.background.setHex(th.bg);
 scene.fog.color.setHex(th.fog);scene.fog.near=th.fogNear;scene.fog.far=th.fogFar;
 sunLight.color.setHex(th.sun);sunLight.intensity=th.sunI;
 hemiLight.color.setHex(th.hemiSky);hemiLight.groundColor.setHex(th.hemiGnd);hemiLight.intensity=th.hemiI;
 fillLight.color.setHex(th.fill);fillLight.intensity=th.fillI;
 rimLight.color.setHex(th.rim);rimLight.intensity=th.rimI;
 tunnelLights.forEach(l=>{l.intensity=th.lantern;});
 if(vmLight)vmLight.intensity=th.vmLight;
 scene.environment=def.id==='snowtale'?ENV_COLD:ENV_WARM;
 skyMesh.material.map=def.id==='snowtale'?skyTexCold:skyTexWarm;skyMesh.material.needsUpdate=true;
 sunSprite.material.color.setHex(th.sunTint);sunSprite.scale.set(th.sunScale,th.sunScale,1);
 clouds.forEach(c=>{c.material.color.setHex(th.cloud);c.material.opacity=c.userData.baseOp*(def.id==='snowtale'?.7:1);});
 if(dustPts){dustPts.visible=def.id==='polygon';dustPts.material.color.setHex(th.dust);dustPts.material.size=th.dustSize;dustPts.material.opacity=th.dustOp;}
 if(snowPts){snowPts.visible=def.id==='snowtale';snowPts.material.color.setHex(th.snowCol);snowPts.material.size=th.snowSize;snowPts.material.opacity=th.snowOp;}
 shafts.forEach(s=>{s.visible=s.userData.map===def.id;});
 buildMinimapStatic();applyGrade();
 renderer.shadowMap.needsUpdate=true;
 const mc=$('mapChip');mc.textContent=def.name;mc.classList.toggle('snow',def.id==='snowtale');
 const sm=$('sbMap');sm.textContent=def.name;sm.classList.toggle('snow',def.id==='snowtale');
 if(!silent)SFX.click();
}
function buildMinimapStatic(){
 mmStatic=document.createElement('canvas');mmStatic.width=176;mmStatic.height=140;
 const x=mmStatic.getContext('2d');
 const snow=ACTIVE_MAP.id==='snowtale';
 x.fillStyle=snow?'#0b131c':'#171208';x.fillRect(0,0,176,140);
 const s=2.2,ox=88,oy=70;
 const rx=v=>ox+v*s,rz=v=>oy+v*s;
 x.fillStyle='rgba(194,47,53,.18)';x.fillRect(rx(-36),rz(21),72*s,7*s);
 x.fillStyle='rgba(47,111,208,.18)';x.fillRect(rx(-36),rz(-28),72*s,7*s);
 mapObstacles.forEach(o=>{
  if(o.min.y>2.5)return;
  x.fillStyle=o.type==='wood'?(snow?'#5f88a6':'#8a5c28'):o.type==='sand'?(snow?'#7593ac':'#6f6440'):(snow?'#2c4053':'#4a4034');
  x.fillRect(rx(o.min.x),rz(o.min.z),(o.max.x-o.min.x)*s,(o.max.z-o.min.z)*s);});
 x.fillStyle=snow?'rgba(127,216,255,.95)':'rgba(232,163,61,.95)';
 x.font='bold 13px "Russo One",sans-serif';x.textAlign='center';x.textBaseline='middle';
 x.fillText('A',rx(SITES.A.x),rz(SITES.A.z));x.fillText('B',rx(SITES.B.x),rz(SITES.B.z));
 if(snow){x.fillStyle='rgba(255,190,110,.9)';[[-26.2,-4],[-26.2,4],[26.2,-4],[26.2,4]].forEach(p=>{x.beginPath();x.arc(rx(p[0]),rz(p[1]),1.6,0,7);x.fill();});}
 x.fillStyle=snow?'#7fa0b8':'#a5906f';x.font='bold 8px Rubik,sans-serif';x.fillText('N',168,10);
 x.strokeStyle=snow?'rgba(127,216,255,.35)':'rgba(232,163,61,.4)';x.lineWidth=1;x.strokeRect(.5,.5,175,139);
}

/* ===== FX ===== */
const PARTS={n:600,pos:null,col:null,vel:null,life:null,max:null,grav:null,base:null,geo:null,pts:null};
function initParts(){
 PARTS.pos=new Float32Array(PARTS.n*3);PARTS.col=new Float32Array(PARTS.n*3);
 PARTS.vel=new Float32Array(PARTS.n*3);PARTS.life=new Float32Array(PARTS.n);PARTS.max=new Float32Array(PARTS.n);
 PARTS.grav=new Float32Array(PARTS.n);PARTS.base=new Float32Array(PARTS.n*3);
 for(let i=0;i<PARTS.n;i++)PARTS.pos[i*3+1]=-999;
 PARTS.geo=new THREE.BufferGeometry();
 PARTS.geo.setAttribute('position',new THREE.BufferAttribute(PARTS.pos,3).setUsage(THREE.DynamicDrawUsage));
 PARTS.geo.setAttribute('color',new THREE.BufferAttribute(PARTS.col,3).setUsage(THREE.DynamicDrawUsage));
 PARTS.pts=new THREE.Points(PARTS.geo,new THREE.PointsMaterial({size:.065,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 PARTS.pts.frustumCulled=false;scene.add(PARTS.pts);
}
let partIdx=0;
function burst(p,n,color,speed,life,grav){
 const c=new THREE.Color(color);
 for(let k=0;k<n;k++){const i=partIdx;partIdx=(partIdx+1)%PARTS.n;
  PARTS.pos[i*3]=p.x;PARTS.pos[i*3+1]=p.y;PARTS.pos[i*3+2]=p.z;
  const th=rand(0,Math.PI*2),ph=rand(-1,1),sp=rand(.3,1)*speed,cy=Math.sqrt(1-ph*ph);
  PARTS.vel[i*3]=Math.cos(th)*cy*sp;PARTS.vel[i*3+1]=ph*sp+speed*.25;PARTS.vel[i*3+2]=Math.sin(th)*cy*sp;
  PARTS.life[i]=PARTS.max[i]=rand(.5,1)*life;PARTS.grav[i]=grav;
  PARTS.base[i*3]=c.r;PARTS.base[i*3+1]=c.g;PARTS.base[i*3+2]=c.b;}
}
function updateParts(dt){
 for(let i=0;i<PARTS.n;i++){
  if(PARTS.life[i]<=0)continue;
  PARTS.life[i]-=dt;
  if(PARTS.life[i]<=0){PARTS.pos[i*3+1]=-999;PARTS.col[i*3]=PARTS.col[i*3+1]=PARTS.col[i*3+2]=0;continue;}
  PARTS.vel[i*3+1]-=PARTS.grav[i]*dt;
  PARTS.pos[i*3]+=PARTS.vel[i*3]*dt;PARTS.pos[i*3+1]+=PARTS.vel[i*3+1]*dt;PARTS.pos[i*3+2]+=PARTS.vel[i*3+2]*dt;
  if(PARTS.pos[i*3+1]<.02){PARTS.pos[i*3+1]=.02;PARTS.vel[i*3+1]*=-.3;PARTS.vel[i*3]*=.6;PARTS.vel[i*3+2]*=.6;}
  const f=PARTS.life[i]/PARTS.max[i];
  PARTS.col[i*3]=PARTS.base[i*3]*f;PARTS.col[i*3+1]=PARTS.base[i*3+1]*f;PARTS.col[i*3+2]=PARTS.base[i*3+2]*f;}
 PARTS.geo.attributes.position.needsUpdate=true;PARTS.geo.attributes.color.needsUpdate=true;
}
const TRACERS=[];let tracerIdx=0;const tracerMats={};
function initTracers(){
 ['me','red','blue'].forEach(k=>{tracerMats[k]=new THREE.MeshBasicMaterial({color:k==='me'?0xffe6b0:k==='red'?0xffb08a:0xa8d8ff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false});});
 const g=new THREE.BoxGeometry(.02,.02,1);
 for(let i=0;i<36;i++){const m=new THREE.Mesh(g,tracerMats.me);m.visible=false;m.frustumCulled=false;scene.add(m);TRACERS.push({m,life:0});}
}
function tracer(a,b,kind){
 const t=TRACERS[tracerIdx];tracerIdx=(tracerIdx+1)%TRACERS.length;
 const len=a.distanceTo(b);if(len<.4)return;
 t.m.material=tracerMats[kind]||tracerMats.me;
 t.m.position.copy(a).add(b).multiplyScalar(.5);t.m.lookAt(b);t.m.scale.set(1,1,len);
 t.m.visible=true;t.life=.06;
}
function updateTracers(dt){TRACERS.forEach(t=>{if(t.life>0){t.life-=dt;if(t.life<=0)t.m.visible=false;}});}
const DECALS=[];let decalIdx=0;
function initDecals(){
 const g=new THREE.CircleGeometry(.065,10);
 const t=canvasTex(32,32,(x,w,h)=>{const gr=x.createRadialGradient(16,16,1,16,16,15);
  gr.addColorStop(0,'rgba(10,7,4,.95)');gr.addColorStop(.55,'rgba(20,14,8,.6)');gr.addColorStop(1,'rgba(20,14,8,0)');
  x.fillStyle=gr;x.fillRect(0,0,w,h);},false);
 const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 for(let i=0;i<56;i++){const d=new THREE.Mesh(g,m);d.visible=false;scene.add(d);DECALS.push(d);}
}
function decal(p,n){
 const d=DECALS[decalIdx];decalIdx=(decalIdx+1)%DECALS.length;
 d.position.set(p.x+n.x*.014,p.y+n.y*.014,p.z+n.z*.014);
 d.lookAt(p.x+n.x,p.y+n.y,p.z+n.z);d.visible=true;
}
const SMOKE=[];let smokeIdx=0,smokeTex=null;
function initSmoke(){
 smokeTex=canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,2,32,32,31);
  g.addColorStop(0,'rgba(205,198,186,.5)');g.addColorStop(.6,'rgba(185,178,166,.2)');g.addColorStop(1,'rgba(175,168,156,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);},false);
 for(let i=0;i<26;i++){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,opacity:0,depthWrite:false}));
  sp.visible=false;scene.add(sp);SMOKE.push({sp,life:0,max:1,grow:1,vy:.4,vx:0,vz:0});}
}
function puff(p,scale,life,color,vy){
 const s=SMOKE[smokeIdx];smokeIdx=(smokeIdx+1)%SMOKE.length;
 s.sp.position.set(p.x,p.y,p.z);s.sp.scale.setScalar(scale);
 s.sp.material.color.set(color||0xd8cdb8);
 s.sp.visible=true;s.life=s.max=life;s.grow=scale*rand(1.6,2.6);s.vy=vy==null?.5:vy;
 s.vx=rand(-.25,.25);s.vz=rand(-.25,.25);
}
function updateSmoke(dt){
 SMOKE.forEach(s=>{
  if(s.life<=0)return;
  s.life-=dt;
  if(s.life<=0){s.sp.visible=false;return;}
  const t=1-s.life/s.max;
  s.sp.scale.setScalar(lerp(s.sp.scale.x,s.grow,dt*2.2));
  s.sp.position.y+=s.vy*dt;s.sp.position.x+=s.vx*dt;s.sp.position.z+=s.vz*dt;
  s.sp.material.opacity=(1-t)*.38;});
}
const CASES_FX=[];let caseIdx=0;
function initCasings(){
 const g=new THREE.CylinderGeometry(.012,.012,.045,6);
 const m=new THREE.MeshStandardMaterial({color:0xc9a227,roughness:.32,metalness:.9});
 for(let i=0;i<22;i++){const c=new THREE.Mesh(g,m);c.visible=false;scene.add(c);
  CASES_FX.push({m:c,life:0,vx:0,vy:0,vz:0,rx:0,rz:0,landed:false});}
}
function ejectCasing(pos,right){
 const c=CASES_FX[caseIdx];caseIdx=(caseIdx+1)%CASES_FX.length;
 c.m.position.copy(pos);c.m.visible=true;c.life=2.2;c.landed=false;
 c.vx=right.x*rand(1.6,2.6)+rand(-.3,.3);c.vy=rand(1.4,2.2);c.vz=right.z*rand(1.6,2.6)+rand(-.3,.3);
 c.rx=rand(-14,14);c.rz=rand(-14,14);
}
function updateCasings(dt){
 CASES_FX.forEach(c=>{
  if(c.life<=0)return;
  c.life-=dt;
  if(c.life<=0){c.m.visible=false;return;}
  if(!c.landed){
   c.vy-=13*dt;
   c.m.position.x+=c.vx*dt;c.m.position.y+=c.vy*dt;c.m.position.z+=c.vz*dt;
   c.m.rotation.x+=c.rx*dt;c.m.rotation.z+=c.rz*dt;
   if(c.m.position.y<=.03){c.m.position.y=.03;c.landed=true;c.m.rotation.x=Math.PI/2;
    const rel=relToPlayer(c.m.position);if(rel.dist<14)SFX.casing(clamp(1-rel.dist/14,.1,1),rel.pan);}}
  c.m.scale.setScalar(c.life<.5?clamp(c.life/.5,0,1):1);});
}
let shockRing=null,shockT=0;
function initShock(){
 shockRing=new THREE.Mesh(new THREE.RingGeometry(.6,1,44),new THREE.MeshBasicMaterial({color:0xffb060,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
 shockRing.rotation.x=-Math.PI/2;shockRing.visible=false;scene.add(shockRing);
}
function shockwave(p,color){shockRing.material.color.setHex(color||0xffb060);shockRing.position.set(p.x,.15,p.z);shockRing.visible=true;shockT=.75;}
function updateShock(dt){
 if(shockT>0){shockT-=dt;const t=1-shockT/.75;
  shockRing.scale.setScalar(1+t*23);shockRing.material.opacity=(1-t)*.8;
  if(shockT<=0)shockRing.visible=false;}
}

/* ===== SNOWBALLS ===== */
const SNOWBALLS=[];let snowGeo=null,snowMat=null;
function initSnowballs(){
 snowGeo=new THREE.SphereGeometry(.13,10,8);
 snowMat=new THREE.MeshStandardMaterial({color:0xe4f2fb,roughness:.62,metalness:0,emissive:0x7fbfe0,emissiveIntensity:.3});
 for(let i=0;i<30;i++){const m=new THREE.Mesh(snowGeo,snowMat);m.visible=false;scene.add(m);
  SNOWBALLS.push({m,life:0,vx:0,vy:0,vz:0,dmg:0,owner:null,trail:0});}
}
let sbIdx=0;
function throwSnow(origin,dir,speed,dmg,owner){
 const s=SNOWBALLS[sbIdx];sbIdx=(sbIdx+1)%SNOWBALLS.length;
 s.m.position.set(origin.x,origin.y,origin.z);s.m.visible=true;s.m.scale.setScalar(lerp(.8,1.35,clamp((speed-16)/16,0,1)));
 s.vx=dir.x*speed;s.vy=dir.y*speed;s.vz=dir.z*speed;
 s.dmg=dmg;s.owner=owner;s.life=4.5;s.trail=0;
}
function pointBlocked(p,r){
 for(let i=0;i<mapObstacles.length;i++){const b=mapObstacles[i];
  if(p.x>b.min.x-r&&p.x<b.max.x+r&&p.y>b.min.y-r&&p.y<b.max.y+r&&p.z>b.min.z-r&&p.z<b.max.z+r)return b;}
 return null;
}
function updateSnowballs(dt){
 for(const s of SNOWBALLS){
  if(s.life<=0)continue;
  s.life-=dt;
  if(s.life<=0){s.m.visible=false;continue;}
  const steps=2,h=dt/steps;
  for(let k=0;k<steps&&s.life>0;k++){
   s.vy-=SNOW_GRAV*h;
   const p=s.m.position;
   p.x+=s.vx*h;p.y+=s.vy*h;p.z+=s.vz*h;
   s.m.rotation.x+=h*9;s.m.rotation.z+=h*7;
   s.trail-=h;
   if(s.trail<=0){s.trail=.045;burst({x:p.x,y:p.y,z:p.z},1,0xcfe6f5,.35,.28,1.2);}
   const isP=s.owner===null;
   let hit=null,head=false;
   if(isP){
    for(const b of M.bots){
     if(b.dead||b.team===M.side)continue;
     const dx=p.x-b.pos.x,dz=p.z-b.pos.z;
     if(dx*dx+dz*dz<.32&&p.y>b.pos.y&&p.y<b.pos.y+botHeight(b)+.15){hit=b;head=p.y>b.pos.y+botHeight(b)-.28;break;}}
   }else{
    if(M.side!==s.owner.team&&!P.dead&&P.protectT<=0){
     const dx=p.x-P.pos.x,dz=p.z-P.pos.z;
     if(dx*dx+dz*dz<.32&&p.y>P.pos.y&&p.y<P.pos.y+(P.crouch?1.3:1.8)+.15){hit='P';head=p.y>P.pos.y+P.eye-.16;}}
    if(!hit)for(const b of M.bots){
     if(b.dead||b===s.owner||b.team===s.owner.team||b.protT>0)continue;
     const dx=p.x-b.pos.x,dz=p.z-b.pos.z;
     if(dx*dx+dz*dz<.32&&p.y>b.pos.y&&p.y<b.pos.y+botHeight(b)+.15){hit=b;head=p.y>b.pos.y+botHeight(b)-.28;break;}}
   }
   if(hit){
    const dmg=Math.round(s.dmg*(head?1.5:1));
    burst({x:p.x,y:p.y,z:p.z},14,0xe8f6ff,4,.55,7);
    puff({x:p.x,y:p.y,z:p.z},.3,.5,0xd6e8f5,.5);
    const rel=relToPlayer(p);SFX.snowHit(clamp(1-rel.dist/40,.15,1),rel.pan);
    if(hit==='P')damagePlayer(dmg,s.owner,'snow');
    else damageBot(hit,dmg,s.owner,{head,pen:0,weapon:'snow',point:{x:p.x,y:p.y,z:p.z}});
    s.life=0;s.m.visible=false;break;
   }
   const ob=pointBlocked(p,.13);
   if(ob||p.y<=.06||Math.abs(p.x)>37||Math.abs(p.z)>29){
    const pp={x:p.x,y:Math.max(.06,p.y),z:p.z};
    burst(pp,10,0xdfefff,3,.5,7);puff(pp,.26,.45,0xd6e8f5,.4);
    const rel=relToPlayer(pp);SFX.impact('snow',clamp(1-rel.dist/38,.1,1),rel.pan);
    s.life=0;s.m.visible=false;break;
   }
  }
 }
}
function clearSnowballs(){SNOWBALLS.forEach(s=>{s.life=0;s.m.visible=false;});}

/* ===== MATH ===== */
function rayBox(o,d,b){
 let tmin=0,tmax=1e9;const ax=['x','y','z'];
 for(let i=0;i<3;i++){const a=ax[i];let dv=d[a];if(Math.abs(dv)<1e-8)dv=dv<0?-1e-8:1e-8;
  const inv=1/dv;let t1=(b.min[a]-o[a])*inv,t2=(b.max[a]-o[a])*inv;
  if(t1>t2){const tt=t1;t1=t2;t2=tt;}
  if(t1>tmin)tmin=t1;if(t2<tmax)tmax=t2;if(tmin>tmax)return Infinity;}
 return tmin>1e-4?tmin:(tmax>1e-4?1e-4:Infinity);
}
function raySphere(o,d,c,r){
 const ox=o.x-c.x,oy=o.y-c.y,oz=o.z-c.z;
 const b=ox*d.x+oy*d.y+oz*d.z,cc=ox*ox+oy*oy+oz*oz-r*r,h=b*b-cc;
 if(h<0)return Infinity;const t=-b-Math.sqrt(h);return t>1e-4?t:Infinity;
}
function boxNormal(p,b){
 let best=1e9,n={x:0,y:0,z:0};
 const cand=[[Math.abs(p.x-b.min.x),{x:-1,y:0,z:0}],[Math.abs(b.max.x-p.x),{x:1,y:0,z:0}],
  [Math.abs(p.y-b.min.y),{x:0,y:-1,z:0}],[Math.abs(b.max.y-p.y),{x:0,y:1,z:0}],
  [Math.abs(p.z-b.min.z),{x:0,y:0,z:-1}],[Math.abs(b.max.z-p.z),{x:0,y:0,z:1}]];
 cand.forEach(c2=>{if(c2[0]<best){best=c2[0];n=c2[1];}});return n;
}
function los(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
 const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);if(dist<.01)return true;
 const d={x:dx/dist,y:dy/dist,z:dz/dist};
 for(let i=0;i<mapObstacles.length;i++){if(rayBox(a,d,mapObstacles[i])<dist-.05)return false;}
 return true;
}
function moveEntity(pos,dx,dz,r,h){
 pos.x+=dx;
 for(let i=0;i<mapObstacles.length;i++){const b=mapObstacles[i];
  if(pos.y+.06>=b.max.y||pos.y+h<=b.min.y+.05)continue;
  if(pos.x>b.min.x-r&&pos.x<b.max.x+r&&pos.z>b.min.z-r&&pos.z<b.max.z+r){
   pos.x=dx>0?b.min.x-r:(dx<0?b.max.x+r:(pos.x<(b.min.x+b.max.x)/2?b.min.x-r:b.max.x+r));}}
 pos.z+=dz;
 for(let i=0;i<mapObstacles.length;i++){const b=mapObstacles[i];
  if(pos.y+.06>=b.max.y||pos.y+h<=b.min.y+.05)continue;
  if(pos.x>b.min.x-r&&pos.x<b.max.x+r&&pos.z>b.min.z-r&&pos.z<b.max.z+r){
   pos.z=dz>0?b.min.z-r:(dz<0?b.max.z+r:(pos.z<(b.min.z+b.max.z)/2?b.min.z-r:b.max.z+r));}}
 pos.x=clamp(pos.x,-35.4,35.4);pos.z=clamp(pos.z,-27.4,27.4);
}

/* ===== VIEWMODELS ===== */
const VM={root:null,groups:{},mats:{},flash:null,muzzle:{},sway:{x:0,y:0},snowBall:null};
function skinTexture(id){
 if(texCache[id])return texCache[id];
 const t=new THREE.CanvasTexture(makeSwatch(SKIN_BY[id]));t.encoding=THREE.sRGBEncoding;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;texCache[id]=t;return t;
}
function applySkin(w){
 const id=SAVE.equipped[w],mats=VM.mats[w];if(!mats)return;
 const t=skinTexture(id);
 mats.forEach(m=>{m.map=t;m.color.set(0xffffff);m.needsUpdate=true;});
}
function buildViewmodels(){
 VM.root=new THREE.Group();camera.add(VM.root);
 const dark=new THREE.MeshStandardMaterial({color:0x1a1c20,roughness:.42,metalness:.75,envMapIntensity:1.15});
 const glove=new THREE.MeshStandardMaterial({color:0x4a4034,roughness:.85,metalness:.05});
 const mkBody=()=>new THREE.MeshStandardMaterial({color:0x3a3f46,roughness:.38,metalness:.72,envMapIntensity:1.15});
 const box=(g,mat,x,y,z,w,h,d,rx)=>{const m=new THREE.Mesh(unitBox,mat);m.position.set(x,y,z);m.scale.set(w,h,d);if(rx)m.rotation.x=rx;g.add(m);return m;};
 const hand=(g,x,y,z,s)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(s||.045,10,8),glove);m.position.set(x,y,z);m.scale.set(1,.85,1.25);g.add(m);return m;};
 const gg=new THREE.Group();VM.mats.glock=[mkBody()];
 box(gg,VM.mats.glock[0],0,0,-.06,.05,.055,.26);box(gg,dark,0,-.045,-.02,.046,.04,.2);
 box(gg,VM.mats.glock[0],0,-.12,.05,.045,.13,.06,.28);box(gg,dark,0,-.075,-.06,.012,.05,.014);
 box(gg,dark,0,.035,-.16,.01,.014,.012);box(gg,dark,0,.035,.03,.014,.014,.012);
 hand(gg,.005,-.11,.06,.05);hand(gg,-.03,-.09,.02,.04);
 VM.groups.glock=gg;VM.muzzle.glock=V3(0,.005,-.22);
 const ag=new THREE.Group();VM.mats.akr=[mkBody()];
 const woodM=new THREE.MeshStandardMaterial({color:0x6d431f,roughness:.62,metalness:.05});
 box(ag,VM.mats.akr[0],0,0,-.1,.055,.08,.44);
 const bar=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.3,10),dark);bar.rotation.x=Math.PI/2;bar.position.set(0,.012,-.45);ag.add(bar);
 box(ag,woodM,0,-.01,-.34,.06,.06,.18);box(ag,woodM,0,-.01,.16,.05,.075,.16,.1);
 box(ag,VM.mats.akr[0],0,-.13,-.06,.04,.16,.07,.35);box(ag,dark,0,-.09,.04,.012,.05,.014);
 box(ag,dark,0,.055,-.2,.012,.03,.012);box(ag,dark,0,.05,-.55,.01,.035,.01);
 hand(ag,.01,-.1,.05,.05);hand(ag,-.01,-.05,-.33,.048);
 VM.groups.akr=ag;VM.muzzle.akr=V3(0,.012,-.62);
 const mg=new THREE.Group();VM.mats.mp7=[mkBody()];
 box(mg,VM.mats.mp7[0],0,0,-.08,.052,.075,.3);
 const mb=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.16,10),dark);mb.rotation.x=Math.PI/2;mb.position.set(0,.008,-.3);mg.add(mb);
 box(mg,dark,0,-.005,-.24,.05,.05,.1);box(mg,VM.mats.mp7[0],0,-.14,-.02,.036,.17,.055,.12);
 box(mg,dark,0,-.09,.06,.012,.05,.014);box(mg,VM.mats.mp7[0],0,-.02,.12,.04,.06,.12);
 box(mg,dark,0,.045,-.14,.012,.025,.012);box(mg,dark,0,.045,.02,.014,.025,.014);box(mg,dark,0,-.075,-.2,.016,.07,.02);
 hand(mg,.01,-.1,.05,.05);hand(mg,-.01,-.07,-.2,.045);
 VM.groups.mp7=mg;VM.muzzle.mp7=V3(0,.008,-.4);
 const kg=new THREE.Group();VM.mats.knife=[mkBody()];
 const blade=box(kg,VM.mats.knife[0],0,.01,-.16,.012,.05,.3);blade.rotation.x=-.06;
 box(kg,dark,0,0,.02,.02,.06,.02);box(kg,VM.mats.knife[0],0,-.005,.1,.022,.045,.14);
 hand(kg,.005,-.02,.1,.05);
 VM.groups.knife=kg;VM.muzzle.knife=V3(0,0,-.3);
 const sg=new THREE.Group();
 const mitten=new THREE.MeshStandardMaterial({color:0x2f6fd0,roughness:.85});
 const palm=new THREE.Mesh(new THREE.SphereGeometry(.06,12,10),mitten);palm.position.set(.02,-.06,.02);palm.scale.set(1,.8,1.2);sg.add(palm);
 const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.055,.06,.07,10),new THREE.MeshStandardMaterial({color:0xd6e6f2,roughness:.9}));
 cuff.position.set(.02,-.11,.06);cuff.rotation.x=.4;sg.add(cuff);
 VM.snowBall=new THREE.Mesh(new THREE.SphereGeometry(.075,14,12),new THREE.MeshStandardMaterial({color:0xe8f5ff,roughness:.6,emissive:0x7fbfe0,emissiveIntensity:.3}));
 VM.snowBall.position.set(.02,.01,-.02);sg.add(VM.snowBall);
 VM.groups.snow=sg;VM.muzzle.snow=V3(.02,.02,-.14);
 Object.keys(VM.groups).forEach(k=>{VM.groups[k].visible=false;VM.root.add(VM.groups[k]);if(VM.mats[k])applySkin(k);});
 const ft=canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,2,32,32,30);
  g.addColorStop(0,'rgba(255,244,214,1)');g.addColorStop(.3,'rgba(255,190,90,.9)');g.addColorStop(1,'rgba(255,120,40,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  x.strokeStyle='rgba(255,220,150,.7)';x.lineWidth=2;
  for(let i=0;i<5;i++){const a=rand(0,6.28);x.beginPath();x.moveTo(32,32);x.lineTo(32+Math.cos(a)*30,32+Math.sin(a)*30);x.stroke();}});
 VM.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));
 VM.flash.scale.set(.24,.24,1);VM.flash.visible=false;VM.root.add(VM.flash);
}
let vmFlashT=0;
function updateViewmodel(dt){
 const w=P.wep,g=VM.groups[w];if(!g)return;
 Object.keys(VM.groups).forEach(k=>VM.groups[k].visible=k===w);
 const ads=P.ads&&w!=='knife'&&w!=='snow';
 const bx=ads?0:.30,by=ads?-.235:-.28,bz=ads?-.34:-.46;
 const spd=Math.hypot(P.vel.x,P.vel.z);
 const bobA=P.grounded?clamp(spd/6,0,1):0;
 P.bob+=dt*(4+spd*1.6);
 const breathe=Math.sin(clockT*1.5)*.0035*(ads?.4:1);
 const bobX=Math.sin(P.bob)*.012*bobA*(ads?.3:1),bobY=Math.abs(Math.cos(P.bob))*.01*bobA*(ads?.3:1);
 let rx=0,ry=0,rz=0,ox=0,oy=0,oz=0;
 oz+=P.recoilVis*.9;rx+=P.recoilVis*1.6;
 if(P.switchT>0){const t=P.switchT/.3;oy-=Math.sin(t*Math.PI)*.25;}
 if(P.reloadT>0){const t=1-P.reloadT/P.reloadDur;rx-=Math.sin(t*Math.PI)*.7;oy-=Math.sin(t*Math.PI)*.12;rz+=Math.sin(t*Math.PI)*.25;}
 if(P.inspectT>0){const t=1-P.inspectT/2.4,s=Math.sin(t*Math.PI);
  ry+=s*1.2;rz+=s*.9;ox-=s*.1;oy+=s*.06;rx+=Math.sin(t*Math.PI*2)*.3;}
 if(w==='knife'&&P.knifeT>0){const t=1-P.knifeT/.45,s=Math.sin(t*Math.PI);rx-=s*1.1;oz-=s*.22;ry+=s*.5;}
 if(w==='snow'){
  const ch=P.snowCharge;
  ox+=ch*.06;oy+=ch*.05;oz+=ch*.12;rx+=ch*.5;
  if(P.snowThrowT>0){const t=1-P.snowThrowT/.32,s=Math.sin(t*Math.PI);rx-=s*1.5;oz-=s*.3;oy+=s*.06;}
  if(VM.snowBall){VM.snowBall.visible=P.snowThrowT<=0;VM.snowBall.scale.setScalar(lerp(.75,1.35,ch));}
 }
 if(P.actT>0){oy-=.14;rx-=.5;rz+=.2;}
 const sprinting=P.sprint&&spd>4.5&&!ads;
 if(sprinting){rz+=.35;rx+=.15;oy-=.04;}
 VM.sway.x=lerp(VM.sway.x,clamp(-P.lookDX*.002,-.03,.03),dt*8);
 VM.sway.y=lerp(VM.sway.y,clamp(P.lookDY*.002,-.03,.03),dt*8);
 P.lookDX*=Math.pow(.001,dt);P.lookDY*=Math.pow(.001,dt);
 g.position.set(bx+bobX+ox+VM.sway.x,by+bobY+oy+VM.sway.y+breathe,bz+oz);
 g.rotation.set(rx,ry+VM.sway.x*2,rz);
 VM.flash.position.copy(VM.muzzle[w]||V3(0,0,-.3)).add(g.position);
 if(vmFlashT>0){vmFlashT-=dt;VM.flash.visible=vmFlashT>0&&w!=='knife'&&w!=='snow';VM.flash.material.rotation=rand(0,6);VM.flash.scale.setScalar(rand(.2,.3));}
 else VM.flash.visible=false;
 muzzleLight.intensity=vmFlashT>0?2.8:0;
}

/* ===== BOTS ===== */
const TEAM_MAT={};let botGeo=null;
function initBotAssets(){
 botGeo={body:new THREE.BoxGeometry(.46,.62,.26),vest:new THREE.BoxGeometry(.5,.42,.32),
  head:new THREE.SphereGeometry(.145,12,10),helmet:new THREE.SphereGeometry(.175,12,10),
  leg:new THREE.BoxGeometry(.15,.62,.17),arm:new THREE.BoxGeometry(.12,.12,.46),gun:new THREE.BoxGeometry(.06,.09,.6),
  blob:new THREE.CircleGeometry(.42,14),band:new THREE.BoxGeometry(.14,.09,.14),stripe:new THREE.BoxGeometry(.3,.04,.05),
  ball:new THREE.SphereGeometry(.1,10,8)};
 TEAM_MAT.fatR=new THREE.MeshStandardMaterial({color:0x8a6a4a,roughness:.9});
 TEAM_MAT.fatB=new THREE.MeshStandardMaterial({color:0x5a6472,roughness:.9});
 TEAM_MAT.vestR=new THREE.MeshStandardMaterial({color:0x4a3a2c,roughness:.85});
 TEAM_MAT.vestB=new THREE.MeshStandardMaterial({color:0x2f3742,roughness:.85});
 TEAM_MAT.dark=new THREE.MeshStandardMaterial({color:0x241f1a,roughness:.8});
 TEAM_MAT.skin=new THREE.MeshStandardMaterial({color:0x9a7355,roughness:.75});
 TEAM_MAT.gun=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.4,metalness:.7,envMapIntensity:1.1});
 TEAM_MAT.blob=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.34,depthWrite:false});
 TEAM_MAT.bandR=new THREE.MeshStandardMaterial({color:0xe8544a,emissive:0xb0201a,emissiveIntensity:.85,roughness:.7});
 TEAM_MAT.bandB=new THREE.MeshStandardMaterial({color:0x4f9ae8,emissive:0x1a5290,emissiveIntensity:.85,roughness:.7});
 TEAM_MAT.ball=new THREE.MeshStandardMaterial({color:0xe8f5ff,roughness:.6,emissive:0x7fbfe0,emissiveIntensity:.3});
 TEAM_MAT.coatR=new THREE.MeshStandardMaterial({color:0xa8564a,roughness:.9});
 TEAM_MAT.coatB=new THREE.MeshStandardMaterial({color:0x4a7ba8,roughness:.9});
}
function makeTag(name,team){
 const t=canvasTex(256,64,(x,w,h)=>{x.fillStyle='rgba(11,9,6,.76)';
  x.beginPath();x.roundRect?x.roundRect(28,8,200,48,10):x.rect(28,8,200,48);x.fill();
  x.fillStyle=team==='red'?'#ff6a5a':'#6ab0ff';x.fillRect(36,16,8,32);
  x.fillStyle='#f6ead6';x.font='bold 26px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(name,138,33);});
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));
 sp.scale.set(1.7,.42,1);sp.renderOrder=5;return sp;
}
function spawnBot(name,team,pos,yaw,weap){
 const root=new THREE.Group();
 const snowMode=M.mode==='snow';
 const fat=snowMode?(team==='red'?TEAM_MAT.coatR:TEAM_MAT.coatB):(team==='red'?TEAM_MAT.fatR:TEAM_MAT.fatB);
 const vest=team==='red'?TEAM_MAT.vestR:TEAM_MAT.vestB;
 const band=team==='red'?TEAM_MAT.bandR:TEAM_MAT.bandB;
 const body=new THREE.Mesh(botGeo.body,fat);body.position.y=1.08;root.add(body);
 const vs=new THREE.Mesh(botGeo.vest,snowMode?fat:vest);vs.position.set(0,1.14,.01);root.add(vs);
 const head=new THREE.Mesh(botGeo.head,TEAM_MAT.skin);head.position.y=1.6;root.add(head);
 const hel=new THREE.Mesh(botGeo.helmet,snowMode?band:TEAM_MAT.dark);hel.position.y=1.66;hel.scale.set(1,.82,1.05);root.add(hel);
 const stripe=new THREE.Mesh(botGeo.stripe,band);stripe.position.set(0,1.72,-.13);root.add(stripe);
 const legL=new THREE.Mesh(botGeo.leg,TEAM_MAT.dark);legL.position.set(-.12,.31,0);root.add(legL);
 const legR=new THREE.Mesh(botGeo.leg,TEAM_MAT.dark);legR.position.set(.12,.31,0);root.add(legR);
 const armL=new THREE.Mesh(botGeo.arm,fat);armL.position.set(-.22,1.22,-.2);root.add(armL);
 const armR=new THREE.Mesh(botGeo.arm,fat);armR.position.set(.2,1.26,-.26);root.add(armR);
 const ab=new THREE.Mesh(botGeo.band,band);ab.position.set(-.24,1.3,-.05);root.add(ab);
 const gun=new THREE.Mesh(botGeo.gun,TEAM_MAT.gun);gun.position.set(.2,1.3,-.5);gun.visible=!snowMode;root.add(gun);
 const ball=new THREE.Mesh(botGeo.ball,TEAM_MAT.ball);ball.position.set(.24,1.34,-.5);ball.visible=snowMode;root.add(ball);
 const blob=new THREE.Mesh(botGeo.blob,TEAM_MAT.blob);blob.rotation.x=-Math.PI/2;blob.position.y=.02;root.add(blob);
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:VM.flash.material.map,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 flash.scale.set(.55,.55,1);flash.position.set(.2,1.3,-.85);flash.visible=false;root.add(flash);
 let tag=null;
 if(team===M.side){tag=makeTag(name,team);tag.position.y=2.1;root.add(tag);}
 root.position.copy(pos);root.rotation.y=yaw;scene.add(root);
 const lane=irand(0,LANES.length-1);
 const wp=snowMode?'snow':(weap||botWeap());
 gun.scale.z=wp==='mp7'?.68:1;
 return {name,team,pos:root.position,yaw,root,legL,legR,blob,flash,tag,gun,ball,weap:wp,
  hp:100,dead:false,deathT:0,fallSide:pick([-1,1]),crouch:false,crouchT:0,crouchCd:0,freeze:0,
  lane,wp:team==='red'?0:LANES[lane].length-1,dir:team==='red'?1:-1,think:rand(0,.2),
  target:null,canSee:false,lastKnown:null,seen:-9,lastSeen:-9,react:0,
  fireT:0,burstLeft:DIFF[M.diff].burst+(BOT_W[wp]?BOT_W[wp].burstAdd:0),pauseT:0,strafeT:0,strafeDir:pick([-1,1]),
  walk:0,stuckT:0,protT:1.2,kills:0,deaths:0,hits:0,flashT:0,chan:null,guardAng:rand(0,6.28),dodgeT:0,dodgeDir:pick([-1,1]),snowCd:rand(.3,1.2)};
}
function botEye(b){return {x:b.pos.x,y:b.pos.y+(b.crouch?.95:1.55),z:b.pos.z};}
function botHeight(b){return b.crouch?1.25:1.75;}
function removeBots(){
 M.bots.forEach(b=>{scene.remove(b.root);
  if(b.tag){b.tag.material.map.dispose();b.tag.material.dispose();}
  b.flash.material.dispose();});
 M.bots=[];
}
function respawnBot(b){
 const sp=teamSpawn(b.team);
 b.pos.set(sp.x,0,sp.z);b.yaw=b.team==='red'?0:Math.PI;
 b.hp=100;b.dead=false;b.deathT=0;b.crouch=false;b.crouchT=0;b.crouchCd=0;b.freeze=0;
 b.target=null;b.canSee=false;b.lastKnown=null;b.seen=-9;b.lastSeen=-9;b.chan=null;b.react=0;
 b.root.rotation.set(0,b.yaw,0);b.root.visible=true;b.protT=M.mode==='snow'?.8:1.2;
 b.lane=irand(0,LANES.length-1);b.wp=b.dir===1?0:LANES[b.lane].length-1;b.pauseT=0;
 b.burstLeft=DIFF[M.diff].burst+(BOT_W[b.weap]?BOT_W[b.weap].burstAdd:0);b.snowCd=rand(.3,1);
}
function teamSpawn(team){
 const arr=ACTIVE_MAP.spawns[team]||ACTIVE_MAP.spawns.red;
 const s=pick(arr);
 return {x:s.x+rand(-1.4,1.4),z:s.z+rand(-.7,.7)};
}
function laneForObj(o){
 let best=0,bd=1e9;
 LANES.forEach((lane,i)=>{lane.forEach(p=>{const d=Math.hypot(p[0]-o.x,p[1]-o.z);if(d<bd){bd=d;best=i;}});});
 return best;
}
function nearestAlive(team,pos){
 let best=null,bd=1e9;
 if(team===M.side&&!P.dead){const d=Math.hypot(P.pos.x-pos.x,P.pos.z-pos.z);if(d<bd){bd=d;best='P';}}
 M.bots.forEach(b=>{if(b.team===team&&!b.dead){const d=Math.hypot(b.pos.x-pos.x,b.pos.z-pos.z);if(d<bd){bd=d;best=b;}}});
 return best;
}
function updateBot(b,dt){
 if(b.dead){
  b.deathT+=dt;
  const f=Math.min(1,b.deathT/.35);
  b.root.rotation.z=f*Math.PI/2*b.fallSide;
  if(b.deathT>2.2)b.root.position.y=-(b.deathT-2.2)*.9;
  if(b.deathT>3.4)b.root.visible=false;
  if((M.mode==='tdm'||M.mode==='snow')&&b.deathT>(M.mode==='snow'?2:3.2))respawnBot(b);
  return;
 }
 b.protT=Math.max(0,b.protT-dt);
 b.freeze=Math.max(0,b.freeze-dt);
 const slow=b.freeze>0?.55:1;
 if(b.crouch){b.crouchT+=dt;if(b.crouchT>2.4){b.crouch=false;b.crouchCd=1.4;}}
 else{b.crouchT=0;b.crouchCd=Math.max(0,b.crouchCd-dt);}
 b.think-=dt;
 const D=DIFF[M.diff];
 const sightCap=M.blizzard>0?20:1e9;
 if(b.think<=0){
  b.think=.11+rand(0,.06);
  const eye=botEye(b);let best=null,bd=1e9,bfp=null;
  const foes=[];
  if(M.side!==b.team&&!P.dead&&P.protectT<=0)foes.push(playerTarget());
  M.bots.forEach(o=>{if(o.team!==b.team&&!o.dead&&o.protT<=0)foes.push(o);});
  foes.forEach(f=>{
   const fp=f.isPlayer?playerEye():botEye(f);
   const dx=fp.x-eye.x,dy=fp.y-eye.y,dz=fp.z-eye.z;
   const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
   if(d<bd&&d<sightCap&&los(eye,fp)){best=f;bd=d;bfp=fp;}
  });
  if(best){
   if(b.target!==best){b.target=best;b.react=D.react*rand(.85,1.15);}
   b.canSee=true;b.seen=clockT;
   b.lastKnown={x:best.isPlayer?P.pos.x:best.pos.x,z:best.isPlayer?P.pos.z:best.pos.z};
   let want=M.diff==='hard'&&bd>13&&b.crouchCd<=0&&M.mode!=='snow';
   if(want)want=los({x:b.pos.x,y:b.pos.y+.95,z:b.pos.z},bfp);
   b.crouch=want;
  }else{
   b.canSee=false;
   if(b.crouch){b.crouch=false;b.crouchCd=.9;}
   if(clockT-b.seen>1.1)b.target=null;
  }
 }
 let mvx=0,mvz=0;
 const t=b.target,tAlive=t&&(t.isPlayer?!P.dead:!t.dead);
 const bombMode=M.mode==='bomb'&&M.phase==='live';
 let channeling=false,bombObj=null;
 if(bombMode){
  const bomb=M.bomb,atk=b.team===M.attackTeam;
  if(atk){
   if(bomb.state==='carried'&&bomb.carrier===b){
    bombObj=SITES[bomb.plan];
    if(inSite(b.pos)&&!b.canSee){channeling=true;botChannel(b,'plant',dt);}
   }else if(bomb.state==='dropped')bombObj=nearestAlive(M.attackTeam,bomb.pos)===b?bomb.pos:SITES[bomb.plan];
   else if(bomb.state==='planted')bombObj={x:bomb.pos.x+Math.cos(b.guardAng)*4.5,z:bomb.pos.z+Math.sin(b.guardAng)*4.5};
   else bombObj=SITES[bomb.plan];
  }else if(bomb.state==='planted'){
   const defuser=nearestAlive(M.defendTeam,bomb.pos);
   if(defuser===b){bombObj=bomb.pos;
    if(Math.hypot(b.pos.x-bomb.pos.x,b.pos.z-bomb.pos.z)<1.7){channeling=true;botChannel(b,'defuse',dt);}
   }else bombObj={x:bomb.pos.x+Math.cos(b.guardAng)*5,z:bomb.pos.z+Math.sin(b.guardAng)*5};
  }
 }
 if(channeling){mvx=mvz=0;b.crouch=false;}
 else{
  b.chan=null;
  if(bombObj&&!b.canSee){
   const dx=bombObj.x-b.pos.x,dz=bombObj.z-b.pos.z,d=Math.hypot(dx,dz);
   if(d>8){
    const li=laneForObj(bombObj),lane=LANES[li];
    b.lane=li;b.dir=b.team==='red'?1:-1;b.wp=clamp(b.wp,0,lane.length-1);
    const wp=lane[b.wp],wx=wp[0]-b.pos.x,wz=wp[1]-b.pos.z,wd=Math.hypot(wx,wz);
    if(wd<1.4){b.wp+=b.dir;if(b.wp>=lane.length||b.wp<0)b.wp=clamp(b.wp,0,lane.length-1);}
    else{mvx=wx/wd*3.5*dt*slow;mvz=wz/wd*3.5*dt*slow;faceDir(b,wx,wz,dt);}
   }else if(d>1.1){
    mvx=dx/d*3.2*dt*slow;mvz=dz/d*3.2*dt*slow;faceDir(b,dx,dz,dt);
    if(b.dodgeT>0){b.dodgeT-=dt;mvx+=-dz/d*b.dodgeDir*2.4*dt;mvz+=dx/d*b.dodgeDir*2.4*dt;}
   }
  }else if(tAlive){
   const tp=t.isPlayer?P.pos:t.pos;
   const dx=tp.x-b.pos.x,dz=tp.z-b.pos.z,dist=Math.hypot(dx,dz)||.001;
   const px=-dz/dist,pz=dx/dist;
   if(b.canSee){
    faceDir(b,dx,dz,dt,9);
    b.strafeT-=dt;if(b.strafeT<=0){b.strafeT=rand(.7,1.5);b.strafeDir*=-1;}
    const band=M.mode==='snow'?9:(t.isPlayer?12:11);
    const radial=clamp((dist-band)*.25,-1,1),ss=(b.crouch?1.5:2.5)*slow;
    mvx=(px*b.strafeDir*ss+dx/dist*radial*2.2)*dt;
    mvz=(pz*b.strafeDir*ss+dz/dist*radial*2.2)*dt;
    b.react-=dt;
    if(M.mode==='snow'){
     b.snowCd-=dt;
     if(b.react<=0&&b.snowCd<=0){botThrowSnow(b,t);b.snowCd=D.snowCd*rand(.85,1.25);}
    }else{
     if(b.pauseT>0)b.pauseT-=dt;
     else{b.fireT-=dt;
      if(b.react<=0&&b.fireT<=0){
       botShoot(b,t);b.fireT=BOT_W[b.weap].int;b.burstLeft--;
       if(b.burstLeft<=0){b.pauseT=D.pause*rand(.8,1.3);b.burstLeft=D.burst+BOT_W[b.weap].burstAdd;}}}
    }
   }else{
    b.crouch=false;
    const lk=b.lastKnown||{x:tp.x,z:tp.z};
    const lx=lk.x-b.pos.x,lz=lk.z-b.pos.z,ld=Math.hypot(lx,lz);
    if(ld>1.2){mvx=lx/ld*3.3*dt*slow;mvz=lz/ld*3.3*dt*slow;faceDir(b,lx,lz,dt,7);}
    else{b.strafeT-=dt;if(b.strafeT<=0){b.strafeT=rand(.5,1);b.strafeDir*=-1;}
     mvx=px*b.strafeDir*2.2*dt*slow;mvz=pz*b.strafeDir*2.2*dt*slow;faceDir(b,dx,dz,dt,7);}
    if(b.pauseT>0)b.pauseT-=dt;
    if(M.mode==='snow')b.snowCd=Math.max(0,b.snowCd-dt);
   }
  }else{
   b.crouch=false;
   const lane=LANES[b.lane],wp=lane[b.wp];
   const dx=wp[0]-b.pos.x,dz=wp[1]-b.pos.z,dist=Math.hypot(dx,dz);
   if(dist<1.3){b.wp+=b.dir;if(b.wp>=lane.length||b.wp<0){b.dir*=-1;b.wp=clamp(b.wp,0,lane.length-1);}}
   else{mvx=dx/dist*3.4*dt*slow;mvz=dz/dist*3.4*dt*slow;faceDir(b,dx,dz,dt,6);}
   if(M.mode==='snow')b.snowCd=Math.max(0,b.snowCd-dt);
  }
 }
 M.bots.forEach(o=>{if(o!==b&&!o.dead){const dx=b.pos.x-o.pos.x,dz=b.pos.z-o.pos.z,d=Math.hypot(dx,dz);
  if(d<1&&d>.001){mvx+=dx/d*dt*2;mvz+=dz/d*dt*2;}}});
 const before={x:b.pos.x,z:b.pos.z};
 moveEntity(b.pos,mvx,mvz,.35,botHeight(b));
 const moved=Math.hypot(b.pos.x-before.x,b.pos.z-before.z),expect=Math.hypot(mvx,mvz);
 if(expect>.001&&moved<expect*.25){b.stuckT+=dt;if(b.stuckT>.5){b.stuckT=0;b.dodgeT=.6;b.dodgeDir*=-1;
  if(!bombMode){b.lane=irand(0,LANES.length-1);b.wp=b.dir===1?0:LANES[b.lane].length-1;}}}
 else b.stuckT=0;
 b.walk+=moved*3.2;
 const sw=Math.sin(b.walk)*.55*clamp(moved/(dt*3+.001),0,1);
 b.legL.rotation.x=sw;b.legR.rotation.x=-sw;
 b.root.rotation.y=b.yaw;
 b.root.scale.y=lerp(b.root.scale.y,b.crouch?.72:1,dt*8);
 if(b.flashT>0){b.flashT-=dt;b.flash.visible=b.flashT>0;}else b.flash.visible=false;
 if(b.ball)b.ball.visible=M.mode==='snow'&&!b.dead;
}
function faceDir(b,dx,dz,dt,k){
 const want=Math.atan2(-dx,-dz);
 let dy=want-b.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
 b.yaw+=dy*Math.min(1,dt*(k||6));
}
function botChannel(b,type,dt){
 if(!b.chan||b.chan.type!==type)b.chan={type,t:0,tick:0};
 b.chan.t+=dt;b.chan.tick-=dt;
 if(b.chan.tick<=0){b.chan.tick=.3;const rel=relToPlayer(b.pos);if(rel.dist<26)SFX.actTick();}
 const dur=type==='plant'?3:5;
 if(b.chan.t>=dur){b.chan=null;if(type==='plant')plantBomb(b);else defuseBomb(b);}
}
const PLAYER_T={isPlayer:true,pos:null,team:'red'};
function playerTarget(){PLAYER_T.pos=P.pos;PLAYER_T.team=M.side;return PLAYER_T;}
function playerEye(){return {x:P.pos.x,y:P.pos.y+P.eye,z:P.pos.z};}
function botShoot(b,t){
 const D=DIFF[M.diff],bw=BOT_W[b.weap]||BOT_W.akr;
 const eye=botEye(b),te=t.isPlayer?playerEye():botEye(t);
 const aim={x:te.x,y:te.y-.25,z:te.z};
 let dx=aim.x-eye.x,dy=aim.y-eye.y,dz=aim.z-eye.z;
 const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)||.001;
 dx/=dist;dy/=dist;dz/=dist;
 let sig=D.sigma*(t.isPlayer?(P.crouch?1.25:1)*(Math.hypot(P.vel.x,P.vel.z)>4?1.3:1):1);
 sig*=clamp(dist/14,.6,1.6);
 const px=-dz,pz=dx,pl=Math.hypot(px,pz)||1;
 const e1=rand(-1,1)*sig,e2=rand(-1,1)*sig;
 const d={x:dx+px/pl*e1,y:dy+e2,z:dz+pz/pl*e1};
 const dl=Math.hypot(d.x,d.y,d.z);d.x/=dl;d.y/=dl;d.z/=dl;
 const dmg=irand(bw.dmg[0],bw.dmg[1])*(t.isPlayer?D.dmg:.8);
 const muzzle={x:eye.x+d.x*.5,y:eye.y-.12,z:eye.z+d.z*.5};
 resolveShot(muzzle,d,dmg,b,muzzle);
 b.flashT=.05;
 if(Math.random()<.5)puff(muzzle,.22,.5,ACTIVE_MAP.id==='snowtale'?0xbcd2e4:0xcfc4ae,.6);
 const rel=relToPlayer(b.pos);
 SFX.shot(b.weap,clamp(1-rel.dist/58,.08,.8)*.85,rel.pan,rel.dist);
}
function botThrowSnow(b,t){
 const D=DIFF[M.diff];
 const eye=botEye(b),te=t.isPlayer?playerEye():botEye(t);
 const charge=rand(.45,1),speed=lerp(17,27,charge);
 const dx=te.x-eye.x,dz=te.z-eye.z,flat=Math.hypot(dx,dz)||.001;
 const flight=flat/speed;
 const aimY=(te.y-.3)+.5*SNOW_GRAV*flight*flight;
 let d={x:dx/flat,y:(aimY-eye.y)/flat,z:dz/flat};
 const err=D.snowErr*(t.isPlayer?1:.8)*(M.blizzard>0?1.5:1);
 d.x+=rand(-1,1)*err;d.z+=rand(-1,1)*err;d.y+=rand(-1,1)*err*.6;
 const l=Math.hypot(d.x,d.y,d.z);d.x/=l;d.y/=l;d.z/=l;
 const origin={x:eye.x+d.x*.45,y:eye.y-.05,z:eye.z+d.z*.45};
 const dmg=Math.round(lerp(16,42,charge)*(t.isPlayer?D.dmg:.85));
 throwSnow(origin,d,speed,dmg,b);
 const rel=relToPlayer(b.pos);SFX.snowThrow(charge,rel.pan);
 if(b.ball)b.ball.visible=false;
 setTimeout(()=>{if(b.ball&&!b.dead)b.ball.visible=true;},260);
}
function relToPlayer(pos){
 const dx=pos.x-P.pos.x,dz=pos.z-P.pos.z,dist=Math.hypot(dx,dz);
 const f={x:-Math.sin(P.yaw),z:-Math.cos(P.yaw)};
 const cross=f.x*dz-f.z*dx;
 return {dist,pan:dist>.5?clamp(-cross/dist,-1,1)*.8:0};
}

/* ===== BOMB ===== */
let bombMesh=null,bombLed=null,bombLight=null;
function initBomb(){
 bombMesh=new THREE.Group();
 const body=new THREE.Mesh(unitBox,new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:.45,metalness:.5}));
 body.scale.set(.34,.18,.24);body.position.y=.09;bombMesh.add(body);
 const pack=new THREE.Mesh(unitBox,new THREE.MeshStandardMaterial({color:0x8a5c28,roughness:.85}));
 pack.scale.set(.26,.1,.18);pack.position.set(0,.2,0);bombMesh.add(pack);
 bombLed=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),new THREE.MeshStandardMaterial({color:0xff4b3a,emissive:0xff2a1a,emissiveIntensity:2}));
 bombLed.position.set(.1,.26,.09);bombMesh.add(bombLed);
 const wire=new THREE.Mesh(unitBox,new THREE.MeshStandardMaterial({color:0xd32ce6,roughness:.6}));
 wire.scale.set(.02,.02,.2);wire.position.set(-.08,.26,0);bombMesh.add(wire);
 bombLight=new THREE.PointLight(0xff3a2a,0,5,2);bombLight.position.y=.4;bombMesh.add(bombLight);
 bombMesh.visible=false;scene.add(bombMesh);
}
function resetBomb(){
 M.bomb={state:'none',carrier:null,pos:V3(0,0,0),timer:40,plan:'A',beepT:0};
 bombMesh.visible=false;bombLight.intensity=0;
}
function inSite(pos){
 for(const k of ['A','B']){const s=SITES[k];if(Math.hypot(pos.x-s.x,pos.z-s.z)<SITE_R)return k;}
 return null;
}
function dropBomb(pos){
 M.bomb.state='dropped';M.bomb.carrier=null;M.bomb.pos.set(pos.x,0,pos.z);
 bombMesh.position.set(pos.x,0,pos.z);bombMesh.visible=true;announce('💣 БОМБА ВЫПАЛА');
}
function plantBomb(by){
 const p=by==='P'?P.pos:by.pos;
 M.bomb.state='planted';M.bomb.carrier=null;
 M.bomb.pos.set(p.x,0,p.z);M.bomb.timer=40;M.bomb.beepT=0;
 bombMesh.position.set(p.x,0,p.z);bombMesh.visible=true;
 SFX.plantDone();announce('💣 БОМБА УСТАНОВЛЕНА');
 if(by==='P'){grant(50,'plant','+50 💰 ПЛАНТ');cash(300,'+300 $ ПЛАНТ');}
 M.bots.forEach(b=>{b.chan=null;});
}
function defuseBomb(by){
 M.bomb.state='defused';M.bomb.carrier=null;
 bombLed.material.emissive.set(0x4ae34b);bombLed.material.color.set(0xa8e34b);
 SFX.defuseDone();
 if(by==='P'){grant(50,'defuse','+50 💰 ДЕФУЗ');cash(300,'+300 $ ДЕФУЗ');announce('✂ БОМБА ОБЕЗВРЕЖЕНА');}
 roundEnd(M.defendTeam,'БОМБА ОБЕЗВРЕЖЕНА');
}
function explodeBomb(){
 if(M.bomb.state!=='planted')return;
 M.bomb.state='exploded';
 const p=M.bomb.pos;
 bombMesh.visible=false;bombLight.intensity=0;
 burst({x:p.x,y:.6,z:p.z},150,0xffa040,15,1.2,7);burst({x:p.x,y:1.2,z:p.z},70,0xff4b2a,10,1,4);
 for(let i=0;i<10;i++)puff({x:p.x+rand(-2,2),y:rand(.4,2.4),z:p.z+rand(-2,2)},rand(1.4,2.6),rand(1.6,2.6),0x8a7a66,rand(.6,1.4));
 shockwave(p);SFX.boom();
 const bf=$('boomFlash');bf.style.transition='none';bf.style.opacity=1;
 requestAnimationFrame(()=>{bf.style.transition='opacity 1.1s';bf.style.opacity=0;});
 P.shake=1;
 M.bots.forEach(b=>{if(!b.dead&&Math.hypot(b.pos.x-p.x,b.pos.z-p.z)<11)damageBot(b,999,'bomb',{head:false,pen:0,weapon:'bomb'});});
 if(!P.dead&&Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<11)playerDie('bomb');
 roundEnd(M.attackTeam,'БОМБА ВЗОРВАЛАСЬ');
}
function simBomb(dt){
 const bomb=M.bomb;
 if(M.phase==='freeze'){
  M.phaseT-=dt;
  if(M.phaseT<=0){M.phase='live';showBanner('БОЙ!','ПЛАН: ПЛЕНТ '+bomb.plan,'gold',.8);SFX.fight();}
  return;
 }
 if(M.phase==='roundEnd'){
  M.phaseT-=dt;
  if(M.phaseT<=0){
   if(M.roundWins.red>=6||M.roundWins.blue>=6){endMatch(M.roundWins.red>M.roundWins.blue?'red':'blue');return;}
   M.round++;setupBombRound();}
  return;
 }
 if(bomb.state==='planted'){
  bomb.timer-=dt;bomb.beepT-=dt;
  if(bomb.beepT<=0){bomb.beepT=lerp(.13,1,clamp(bomb.timer/40,0,1));
   const rel=relToPlayer(bomb.pos);SFX.bombBeep(clamp(1-rel.dist/48,.1,1),rel.pan);}
  const blink=Math.sin(clockT*(6+(40-bomb.timer)*.4))>0;
  bombLed.material.emissiveIntensity=blink?2.6:.2;bombLight.intensity=blink?1.4:.1;
  if(bomb.timer<=0){explodeBomb();return;}
 }else{
  M.roundTime-=dt;
  if(M.roundTime<=0){roundEnd(M.defendTeam,'ВРЕМЯ ВЫШЛО · ПЛЕНТ НЕ УСТАНОВЛЕН');return;}
  if(bomb.state==='dropped'){
   bombMesh.position.set(bomb.pos.x,0,bomb.pos.z);
   bombLed.material.emissiveIntensity=1+Math.sin(clockT*4)*.8;
   if(M.side===M.attackTeam&&!P.dead&&Math.hypot(P.pos.x-bomb.pos.x,P.pos.z-bomb.pos.z)<1.3){
    bomb.state='carried';bomb.carrier='P';bombMesh.visible=false;SFX.pickup();toast('💣 Бомба подобрана');
   }else{
    for(const b of M.bots){if(b.team===M.attackTeam&&!b.dead&&Math.hypot(b.pos.x-bomb.pos.x,b.pos.z-bomb.pos.z)<1.3){
     bomb.state='carried';bomb.carrier=b;bombMesh.visible=false;SFX.pickup();break;}}}
  }
 }
 const aliveA=(M.side===M.attackTeam&&!P.dead?1:0)+M.bots.filter(b=>b.team===M.attackTeam&&!b.dead).length;
 const aliveD=(M.side===M.defendTeam&&!P.dead?1:0)+M.bots.filter(b=>b.team===M.defendTeam&&!b.dead).length;
 if(aliveD===0){roundEnd(M.attackTeam,'ЗАЩИТА УНИЧТОЖЕНА');return;}
 if(aliveA===0&&bomb.state!=='planted'){roundEnd(M.defendTeam,'АТАКА УНИЧТОЖЕНА');return;}
}

/* ===== COMBAT ===== */
function resolveShot(o,d,baseDmg,shooter,muzzle){
 const isPlayer=shooter===null;
 const hits=[];const RANGE=130;
 for(let i=0;i<mapObstacles.length;i++){const t=rayBox(o,d,mapObstacles[i]);if(t<RANGE)hits.push({t,ob:mapObstacles[i]});}
 const targets=[];
 if(isPlayer){M.bots.forEach(b=>{if(!b.dead&&b.team!==M.side)targets.push(b);});}
 else{
  if(M.side!==shooter.team&&!P.dead&&P.protectT<=0)targets.push('P');
  M.bots.forEach(b=>{if(!b.dead&&b!==shooter&&b.team!==shooter.team&&b.protT<=0)targets.push(b);});}
 targets.forEach(tg=>{
  if(tg==='P'){
   const h=P.crouch?1.25:1.75;
   const bb={min:{x:P.pos.x-.32,y:P.pos.y,z:P.pos.z-.32},max:{x:P.pos.x+.32,y:P.pos.y+h,z:P.pos.z+.32}};
   const tb=rayBox(o,d,bb),th=raySphere(o,d,{x:P.pos.x,y:P.pos.y+P.eye,z:P.pos.z},.18);
   const t=Math.min(tb,th);if(t<RANGE)hits.push({t,ent:'P',head:th<tb});
  }else{
   const h=botHeight(tg);
   const bb={min:{x:tg.pos.x-.32,y:tg.pos.y,z:tg.pos.z-.32},max:{x:tg.pos.x+.32,y:tg.pos.y+h,z:tg.pos.z+.32}};
   const tb=rayBox(o,d,bb),th=raySphere(o,d,{x:tg.pos.x,y:tg.pos.y+h-.12,z:tg.pos.z},.18);
   const t=Math.min(tb,th);if(t<RANGE)hits.push({t,ent:tg,head:th<tb});}
 });
 hits.sort((a,b)=>a.t-b.t);
 const hw=isPlayer?W[P.wep]:(W[shooter.weap]||W.akr);
 let mult=1,pen=0,end=null,hitEnt=null,head=false,impactMat=null;
 const snowMap=ACTIVE_MAP.id==='snowtale';
 for(let i=0;i<hits.length;i++){
  const h=hits[i];
  const p={x:o.x+d.x*h.t,y:o.y+d.y*h.t,z:o.z+d.z*h.t};
  if(h.ob){
   if(h.ob.type==='wood'){mult*=.55;pen++;
    burst(p,8,snowMap?0xd6e8f5:0xc89050,3.2,.55,7);puff(p,.2,.5,snowMap?0xcfe2f0:0xb99a68,.4);
    const rel=relToPlayer(p);SFX.impact(snowMap?'snow':'wood',clamp(1-rel.dist/40,.12,1),rel.pan);continue;}
   else{const n=boxNormal(p,h.ob),sand=h.ob.type==='sand';
    burst(p,sand?5:8,sand?(snowMap?0xd6e8f5:0xb0a070):0xffcf90,sand?1.8:3.2,.35,6);
    if(!sand)puff(p,.18,.45,snowMap?0xbcd2e4:0xc9bda6,.5);
    decal(p,n);end=p;impactMat=sand?(snowMap?'snow':'sand'):'wall';break;}
  }else{
   hitEnt=h.ent;head=h.head;end=p;impactMat='flesh';
   let dmg=Math.round(baseDmg*mult*(head?hw.hs:1));
   if(hw.falloff&&h.t>20)dmg=Math.round(dmg*clamp(1-(h.t-20)/40,.55,1));
   if(h.ent==='P'){burst(p,6,0xa8241c,2.4,.4,5);damagePlayer(dmg,shooter);}
   else{burst(p,9,0xa8241c,3,.45,6);puff(p,.16,.35,0x7a2a22,.3);
    damageBot(h.ent,dmg,shooter,{head,pen,weapon:isPlayer?P.wep:shooter.weap,point:p});}
   break;
  }
 }
 if(!end)end={x:o.x+d.x*RANGE,y:o.y+d.y*RANGE,z:o.z+d.z*RANGE};
 if(impactMat){const rel=relToPlayer(end);SFX.impact(impactMat,clamp(1-rel.dist/42,.12,1),rel.pan);}
 else if(!isPlayer&&!P.dead){
  const px=P.pos.x-o.x,py=(P.pos.y+P.eye)-o.y,pz=P.pos.z-o.z;
  const tca=px*d.x+py*d.y+pz*d.z;
  if(tca>0&&tca<RANGE){
   const cx=o.x+d.x*tca-P.pos.x,cy=o.y+d.y*tca-(P.pos.y+P.eye),cz=o.z+d.z*tca-P.pos.z;
   if(Math.hypot(cx,cy,cz)<2.6){const rel=relToPlayer({x:o.x+d.x*tca,z:o.z+d.z*tca});SFX.whizz(rel.pan);}}
 }
 const from=muzzle||o;
 tracer(V3(from.x,from.y,from.z),V3(end.x,end.y,end.z),isPlayer?'me':(shooter.team==='red'?'red':'blue'));
 return {hitEnt,head,pen,end};
}
function applyFreeze(target){
 if(target==='P'){P.freeze=Math.max(P.freeze,1.2);SFX.freeze(0);}
 else{target.freeze=Math.max(target.freeze,1.2);
  const rel=relToPlayer(target.pos);if(rel.dist<24)SFX.freeze(rel.pan);}
}
function damageBot(b,dmg,shooter,info){
 if(b.dead)return;
 const actual=Math.min(b.hp,dmg);
 b.hp-=dmg;
 if(shooter===null){
  M.stats.dmg+=actual;M.stats.hits++;
  hitmark(b.hp<=0?'kill':info.head?'head':'hit');
  if(info.weapon==='snow'){grant(10,'snowHits','+10 💰','ice');applyFreeze(b);if(info.head)SFX.headDing();}
  else{if(info.head)SFX.headDing();else SFX.hit();if(info.pen>0&&b.hp>0)pop('+10 ПРОСТРЕЛ','pen');}
  if(b.hp>0){
   b.target=playerTarget();b.seen=clockT;b.canSee=false;
   b.lastKnown={x:P.pos.x,z:P.pos.z};
   const half=DIFF[M.diff].react*.5;
   if(b.react>half)b.react=half;
   b.crouch=false;b.crouchCd=.6;}
 }else if(info&&info.weapon==='snow')applyFreeze(b);
 if(b.hp<=0)killBot(b,shooter,info);
 else if(shooter&&shooter.pos){
  b.target=shooter;b.seen=clockT;b.react=Math.max(b.react,.15);
  b.lastKnown={x:shooter.pos.x,z:shooter.pos.z};}
}
function killBot(b,killer,info){
 b.dead=true;b.deathT=0;b.deaths++;b.hp=0;b.chan=null;b.canSee=false;b.freeze=0;
 b.flash.visible=false;if(b.tag)b.tag.visible=false;if(b.ball)b.ball.visible=false;
 if(M.mode==='bomb'&&M.bomb.carrier===b)dropBomb(b.pos);
 const byPlayer=killer===null,isBomb=killer==='bomb';
 const killerName=byPlayer?SAVE.name:isBomb?'ВЗРЫВ':(killer&&killer.name)||'—';
 const killerTeam=byPlayer?M.side:isBomb?M.attackTeam:(killer?killer.team:M.side);
 if(killer&&killer.name)killer.kills++;
 const wpn=info&&info.weapon?info.weapon:(byPlayer?P.wep:'akr');
 killfeed(killerName,killerTeam,isBomb?'bomb':wpn,b.name,b.team,info&&info.head,info&&info.pen>0,byPlayer,isBomb);
 if(M.mode==='tdm'||M.mode==='snow'){
  M.score[killerTeam]++;
  if(byPlayer)playerKillReward(info);
  checkScoreEnd();
 }else if(M.mode==='duel'){
  if(byPlayer)playerKillReward(info);
  roundEnd(killerTeam,killerName?('Вас устранил '+killerName):'Противник устранён');
 }else if(byPlayer)playerKillReward(info);
 if(sbVisible)renderScoreboard();
}
function playerKillReward(info){
 M.stats.kills++;SAVE.stats.kills++;markSave();
 SFX.kill();
 const snow=info&&info.weapon==='snow';
 if(snow)grant(40,'kills','+40 💰 СНЕЖОК','ice');
 else{
  grant(30,'kills','+30 💰');
  if(info&&info.weapon==='knife')grant(30,'knife','+30 💰 НОЖ');
  if(info&&info.head)grant(10,'head','+10 ХЕДШОТ','hs');
  if(info&&info.pen>0)grant(10,'pen','+10 ПРОСТРЕЛ','pen');}
 if(M.mode==='tdm'||M.mode==='bomb')cash(300,'+300 $');
 if(!M.firstBlood){M.firstBlood=true;grant(20,'first','');announce('🩸 ПЕРВАЯ КРОВЬ +20 💰');SFX.streak();}
 if(clockT-M.streak.t<(M.mode==='snow'?6:4))M.streak.n++;else M.streak.n=1;
 M.streak.t=clockT;
 if(M.streak.n===2){grant(20,'streak','');announce(M.mode==='snow'?'❄ ДВОЙНОЙ СНЕЖОК +20 💰':'🔥 ДВОЙНОЕ УБИЙСТВО +20 💰');SFX.streak();}
 else if(M.streak.n===3){grant(40,'streak','');announce(M.mode==='snow'?'❄❄ СНЕЖНАЯ СЕРИЯ +40 💰':'🔥🔥 ТРОЙНОЕ УБИЙСТВО +40 💰');SFX.streak();}
 else if(M.streak.n>=4){grant(60,'streak','');announce('☠ ЯРОСТЬ ×'+M.streak.n+' +60 💰');SFX.streak();}
}
function damagePlayer(dmg,attacker,weapon){
 if(P.dead||M.phase!=='live')return;
 if(P.protectT>0&&attacker!=='bomb')return;
 const snow=weapon==='snow';
 if(P.armor>0&&attacker!=='bomb'&&!snow){const ab=Math.min(P.armor,Math.round(dmg*.5));P.armor-=ab;dmg-=ab;}
 P.hp-=dmg;
 if(snow){applyFreeze('P');
  const ff=$('frostFx');ff.style.opacity=.6;setTimeout(()=>{ff.style.opacity=P.freeze>0?.24:0;},260);
 }else SFX.hurt();
 const fl=$('dmgFlash');fl.style.transition='none';fl.style.opacity=snow?.26:.55;
 requestAnimationFrame(()=>{fl.style.transition='opacity .5s';fl.style.opacity=0;});
 P.shake=Math.min(.5,P.shake+(snow?.12:.22));
 if(attacker&&attacker.pos){
  const dx=attacker.pos.x-P.pos.x,dz=attacker.pos.z-P.pos.z;
  const f={x:-Math.sin(P.yaw),z:-Math.cos(P.yaw)};
  const ang=Math.atan2(f.x*dz-f.z*dx,f.x*dx+f.z*dz);
  const arc=document.createElement('div');arc.className='dmgArc'+(snow?' ice':'');
  arc.style.transform='rotate('+ang+'rad)';
  $('arcs').appendChild(arc);setTimeout(()=>arc.remove(),900);}
 if(P.hp<=0){P.hp=0;playerDie(attacker,weapon);}
}
function lossList(){
 const a=[];
 if(P.primary)a.push(W[P.primary].n);
 if(P.armor>0)a.push('броня '+Math.round(P.armor));
 return a.join(' и ').toUpperCase();
}
function playerDie(attacker,weapon){
 if(P.dead)return;
 P.dead=true;P.deaths++;SAVE.stats.deaths++;markSave();
 M.stats.deaths++;P.actT=0;P.actType=null;P.snowCharge=0;P.freeze=0;
 if(G.buying)closeBuy();
 if(M.mode==='bomb'&&M.bomb.carrier==='P')dropBomb(P.pos);
 const isBomb=attacker==='bomb';
 const killerName=isBomb?'ВЗРЫВ':(attacker&&attacker.name?attacker.name:'—');
 const kt=isBomb?M.attackTeam:(attacker&&attacker.team?attacker.team:(M.side==='red'?'blue':'red'));
 killfeed(killerName,kt,isBomb?'bomb':(weapon==='snow'?'snow':(attacker&&attacker.weap?attacker.weap:'akr')),SAVE.name,M.side,false,false,false,isBomb);
 const ds=$('deathScreen');
 ds.classList.toggle('ice',M.mode==='snow');
 $('dTitle').textContent=M.mode==='snow'?'ВАС ЗАКИДАЛИ':'ВЫ ПОГИБЛИ';
 if(M.mode==='tdm'||M.mode==='snow'){
  M.score[kt]++;
  P.respawnT=M.mode==='snow'?2:3;P.buyT=8;
  ds.classList.remove('spec');
  $('dKiller').textContent=killerName;
  $('dCount').style.display='';
  $('dResp').textContent=M.mode==='snow'?'ДО ВОЗВРАЩЕНИЯ В СНЕЖНЫЙ БОЙ':'ДО ВОЗРОЖДЕНИЯ · ОРУЖИЕ СОХРАНЯЕТСЯ';
  $('dLoss').classList.remove('on');
  $('dTip').innerHTML='Совет: '+pick(TIPS);
  ds.classList.add('on');
  checkScoreEnd();
 }else if(M.mode==='bomb'){
  ds.classList.add('spec');
  $('dKiller').textContent=killerName;$('dCount').style.display='none';
  $('dResp').textContent='НАБЛЮДЕНИЕ · РАУНД ПРОДОЛЖАЕТСЯ';
  if(P.primary||P.armor>0){$('dLoss').textContent='💀 '+lossList()+' БУДЕТ ПОТЕРЯНО В СЛЕДУЮЩЕМ РАУНДЕ';$('dLoss').classList.add('on');}
  else $('dLoss').classList.remove('on');
  ds.classList.add('on');SFX.lostGear();
 }else{
  $('dLoss').classList.remove('on');
  roundEnd(kt,killerName!=='—'?('Вас устранил '+killerName):'');}
 if(sbVisible)renderScoreboard();
}
function respawnPlayer(){
 const sp=teamSpawn(M.side);
 P.pos.set(sp.x,0,sp.z);P.vel.set(0,0,0);
 P.yaw=M.side==='red'?0:Math.PI;P.pitch=0;
 P.hp=100;P.dead=false;P.crouch=false;P.freeze=0;P.protectT=M.mode==='snow'?.8:1.5;
 P.mags.glock=W.glock.mag;P.reserve.glock=W.glock.res;
 if(P.primary){P.mags[P.primary]=W[P.primary].mag;P.reserve[P.primary]=W[P.primary].res;}
 P.reloadT=0;P.bloom=0;P.snowCharge=0;
 $('deathScreen').classList.remove('on');
}

/* ===== PLAYER ===== */
const P={pos:null,vel:null,yaw:0,pitch:0,hp:100,eye:1.62,crouch:false,grounded:true,sprint:false,ads:false,
 wep:'glock',primary:null,armor:0,buyT:0,freeze:0,snowCharge:0,snowThrowT:0,snowCd:0,
 mags:{glock:20,akr:0,mp7:0,knife:0},reserve:{glock:120,akr:0,mp7:0,knife:0},
 reloadT:0,reloadDur:0,reloadStage:0,switchT:0,inspectT:0,knifeT:0,knifeHitDone:false,fireCd:0,bloom:0,
 recoilVis:0,protectT:0,dead:false,respawnT:0,bob:0,stepAcc:0,stepAlt:false,shake:0,lookDX:0,lookDY:0,deaths:0,
 actT:0,actType:null,actTick:0};
const keys={};
let fireHeld=false,firePressed=false,adsHeld=false,touchMove={x:0,y:0};
function currentSpread(){
 const w=W[P.wep];if(P.wep==='knife'||P.wep==='snow')return 0;
 const spd=Math.hypot(P.vel.x,P.vel.z);
 let s=w.spread+P.bloom+spd*.0035+(P.grounded?0:.03);
 if(P.crouch)s*=.6;
 if(P.ads)s*=.45;
 return s;
}
function releaseSnow(){
 if(M.mode!=='snow'||P.dead||M.phase!=='live'||P.snowCd>0){P.snowCharge=0;return;}
 const charge=clamp(P.snowCharge,.22,1);
 P.snowCharge=0;P.snowCd=.34;P.snowThrowT=.32;P.protectT=0;
 const dir=V3(0,0,-1).applyEuler(new THREE.Euler(P.pitch,P.yaw,0,'YXZ'));
 dir.y+=.1;dir.normalize();
 const mw=V3(0,0,0);if(VM.snowBall)VM.snowBall.getWorldPosition(mw);
 const speed=lerp(17,29,charge),dmg=Math.round(lerp(16,46,charge));
 throwSnow({x:mw.x,y:mw.y,z:mw.z},dir,speed,dmg,null);
 M.stats.shots++;
 SFX.snowThrow(charge,0);
 P.recoilVis=Math.min(.06,P.recoilVis+.02);
}
function tryFire(){
 if(G.buying)return;
 if(M.phase!=='live'||P.dead||P.reloadT>0||P.switchT>0||P.fireCd>0)return;
 if(M.mode==='snow')return;
 const w=W[P.wep];
 P.actT=0;P.actType=null;
 if(P.wep==='knife'){
  P.fireCd=w.int;P.knifeT=.45;P.knifeHitDone=false;P.inspectT=0;P.protectT=0;SFX.swing();return;}
 if(P.mags[P.wep]<=0){SFX.dry();P.fireCd=.25;if(P.reserve[P.wep]>0)startReload();return;}
 P.fireCd=w.int;P.mags[P.wep]--;M.stats.shots++;
 P.inspectT=0;P.protectT=0;
 const spread=currentSpread();
 const dir=V3(0,0,-1).applyEuler(new THREE.Euler(P.pitch,P.yaw,0,'YXZ'));
 const px=rand(-1,1)*spread,py=rand(-1,1)*spread;
 const right=V3(1,0,0).applyEuler(new THREE.Euler(0,P.yaw,0,'YXZ'));
 dir.addScaledVector(right,px).addScaledVector(V3(0,1,0),py).normalize();
 const o={x:camera.position.x,y:camera.position.y,z:camera.position.z};
 const mw=V3(0,0,0);VM.flash.getWorldPosition(mw);
 resolveShot(o,dir,w.dmg,null,{x:mw.x,y:mw.y,z:mw.z});
 ejectCasing(mw,right);
 puff({x:mw.x,y:mw.y,z:mw.z},.16,.4,ACTIVE_MAP.id==='snowtale'?0xbcd2e4:0xd6cbb4,.55);
 P.bloom=Math.min(P.bloom+w.bloom,.06);
 P.recoilVis=Math.min(.09,P.recoilVis+w.kick*2.2);
 P.pitch+=w.kick*.35;P.yaw+=rand(-1,1)*w.kick*.25;
 P.shake=Math.min(.12,P.shake+.03);
 vmFlashT=.05;SFX.shot(P.wep,1,0,0);hudWepDirty=true;
}
function startReload(){
 if(G.buying||M.mode==='snow')return;
 if(P.wep==='knife'||P.reloadT>0)return;
 const w=W[P.wep];
 if(P.mags[P.wep]>=w.mag||P.reserve[P.wep]<=0)return;
 P.reloadT=P.reloadDur=w.reload;P.reloadStage=0;P.inspectT=0;P.actT=0;
 SFX.magOut();$('rlFill').style.width='0%';$('rlWrap').classList.add('on');
}
function switchWeapon(w){
 if(P.dead||M.mode==='snow')return;
 if(w!=='glock'&&w!=='knife'&&w!==P.primary)return;
 if(P.wep===w)return;
 P.wep=w;P.reloadT=0;P.switchT=.3;P.inspectT=0;P.knifeT=0;P.fireCd=Math.max(P.fireCd,.25);P.actT=0;
 $('rlWrap').classList.remove('on');SFX.equip();hudWepDirty=true;
}
function playerAction(dt,spd){
 if(M.mode!=='bomb'||M.phase!=='live'||P.dead){P.actT=0;P.actType=null;return;}
 const bomb=M.bomb;
 let type=null;
 if(bomb.state==='carried'&&bomb.carrier==='P'){if(inSite(P.pos))type='plant';}
 else if(bomb.state==='planted'&&M.side===M.defendTeam&&Math.hypot(P.pos.x-bomb.pos.x,P.pos.z-bomb.pos.z)<1.9)type='defuse';
 if(!type){P.actT=0;P.actType=null;return;}
 const dur=type==='plant'?3:5;
 if(keys.KeyE&&spd<.6&&P.grounded&&P.reloadT<=0){
  if(P.actType!==type){P.actType=type;P.actT=0;P.actTick=0;}
  P.actT+=dt;P.actTick-=dt;
  if(P.actTick<=0){P.actTick=.3;SFX.actTick();}
  if(P.actT>=dur){P.actT=0;P.actType=null;if(type==='plant')plantBomb('P');else defuseBomb('P');}
 }else{P.actT=0;P.actType=type;}
}
function updatePlayer(dt){
 if(P.dead){
  if(M.mode==='tdm'||M.mode==='snow'){
   P.respawnT-=dt;
   $('dCount').textContent=Math.max(1,Math.ceil(P.respawnT));
   if(P.respawnT<=0&&M.phase==='live')respawnPlayer();}
  return;
 }
 if(G.buying)return;
 P.protectT=Math.max(0,P.protectT-dt);
 P.buyT=Math.max(0,P.buyT-dt);
 P.freeze=Math.max(0,P.freeze-dt);
 P.snowCd=Math.max(0,P.snowCd-dt);
 P.snowThrowT=Math.max(0,P.snowThrowT-dt);
 let ix=0,iz=0;
 if(keys.KeyW)iz-=1;if(keys.KeyS)iz+=1;if(keys.KeyA)ix-=1;if(keys.KeyD)ix+=1;
 ix+=touchMove.x;iz+=touchMove.y;
 const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}
 P.sprint=(keys.ShiftLeft||keys.ShiftRight||(il>.96&&IS_TOUCH))&&iz<-.3&&!P.ads&&!P.crouch&&P.freeze<=0;
 let speed=P.crouch?2.3:P.sprint?6.4:P.ads?3.1:4.6;
 if(M.mode==='snow')speed=P.sprint?6.6:5.1;
 if(W[P.wep]&&W[P.wep].speed)speed*=W[P.wep].speed;
 if(P.freeze>0)speed*=.55;
 const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
 const wx=(ix*cy+iz*sy)*speed,wz=(-ix*sy+iz*cy)*speed;
 const acc=P.grounded?14:3.5;
 P.vel.x=lerp(P.vel.x,wx,Math.min(1,acc*dt));
 P.vel.z=lerp(P.vel.z,wz,Math.min(1,acc*dt));
 if(keys.Space&&P.grounded){P.vel.y=5.4;P.grounded=false;SFX.jump();keys.Space=false;}
 P.vel.y-=14.5*dt;
 const h=P.crouch?1.25:1.75;
 moveEntity(P.pos,P.vel.x*dt,P.vel.z*dt,.35,h);
 P.pos.y+=P.vel.y*dt;
 if(P.pos.y<=0){if(!P.grounded&&P.vel.y<-3)SFX.land();P.pos.y=0;P.vel.y=0;P.grounded=true;}
 P.eye=lerp(P.eye,P.crouch?.95:1.62,dt*10);
 const spd=Math.hypot(P.vel.x,P.vel.z);
 const snowGround=ACTIVE_MAP.id==='snowtale';
 if(P.grounded&&spd>.8){
  P.stepAcc+=spd*dt;
  const stride=P.sprint?2.6:P.crouch?2.2:2.1;
  if(P.stepAcc>stride){P.stepAcc=0;P.stepAlt=!P.stepAlt;
   SFX.step(P.crouch?.05:P.sprint?.22:.13,P.stepAlt,P.sprint,snowGround);}}
 P.fireCd=Math.max(0,P.fireCd-dt);
 if(M.mode==='snow'){
  if(fireHeld&&P.snowCd<=0&&M.phase==='live'){
   const before=P.snowCharge;
   P.snowCharge=Math.min(1,P.snowCharge+dt/1.05);
   if(before<.02&&P.snowCharge>=.02)SFX.snowCharge();}
 }else if(fireHeld&&P.actT<=0){
  const w=W[P.wep];
  if(w.auto){if(P.fireCd<=0)tryFire();}
  else if(firePressed){tryFire();firePressed=false;}}
 if(P.knifeT>0){
  P.knifeT-=dt;
  if(!P.knifeHitDone&&P.knifeT<.27){
   P.knifeHitDone=true;
   const f=V3(0,0,-1).applyEuler(new THREE.Euler(0,P.yaw,0,'YXZ'));
   let best=null,bd=2.4;
   M.bots.forEach(b=>{if(b.dead||b.team===M.side)return;
    const dx=b.pos.x-P.pos.x,dz=b.pos.z-P.pos.z,d=Math.hypot(dx,dz);
    if(d<bd&&(dx*f.x+dz*f.z)/d>.55&&los(playerEye(),botEye(b))){best=b;bd=d;}});
   if(best){SFX.knifeHit();M.stats.shots++;
    damageBot(best,W.knife.dmg,null,{head:false,pen:0,weapon:'knife',point:botEye(best)});}}}
 if(P.reloadT>0){
  P.reloadT-=dt;
  const t=1-P.reloadT/P.reloadDur;
  if(P.reloadStage===0&&t>.45){P.reloadStage=1;SFX.magIn();}
  if(P.reloadStage===1&&t>.85){P.reloadStage=2;SFX.slide();}
  $('rlFill').style.width=(t*100)+'%';
  if(P.reloadT<=0){
   const w=W[P.wep],need=w.mag-P.mags[P.wep],take=Math.min(need,P.reserve[P.wep]);
   P.mags[P.wep]+=take;P.reserve[P.wep]-=take;
   $('rlWrap').classList.remove('on');hudWepDirty=true;}}
 P.switchT=Math.max(0,P.switchT-dt);
 if(P.inspectT>0){P.inspectT-=dt;if(P.inspectT<=0)$('inspectTag').classList.remove('on');}
 P.bloom=Math.max(0,P.bloom-dt*.045);
 P.recoilVis=Math.max(0,P.recoilVis-dt*.5);
 P.shake=Math.max(0,P.shake-dt*1.4);
 P.ads=adsHeld&&P.wep!=='knife'&&P.wep!=='snow'&&P.reloadT<=0&&P.actT<=0;
 playerAction(dt,spd);
}

/* ===== SHOP ===== */
let G;
function canShop(){
 if(!G||G.state!=='game'||G.paused||P.dead)return false;
 if(M.mode==='bomb')return M.phase==='freeze';
 if(M.mode==='tdm')return P.buyT>0||M.phase==='freeze';
 return false;
}
function openBuy(){
 if(!canShop()||G.buying)return;
 G.buying=true;exitLock();$('buyScreen').classList.add('on');updateBuyUI();SFX.buyOpen();
}
function closeBuy(){
 if(!G||!G.buying)return;
 G.buying=false;$('buyScreen').classList.remove('on');requestLock();
}
function tryBuy(item){
 if(!canShop())return;
 const price=PRICES[item];
 if(item==='armor'&&P.armor>=100){SFX.err();return;}
 if(M.money<price){SFX.err();toast('Недостаточно $',true);return;}
 M.money-=price;
 if(item==='armor'){P.armor=100;toast('🛡 Броня: 100');}
 else{P.primary=item;P.mags[item]=W[item].mag;P.reserve[item]=W[item].res;M.keptPrimary=false;switchWeapon(item);toast('Куплено: '+W[item].n);}
 SFX.buy();hudWepDirty=true;updateBuyUI();
}
function updateBuyUI(){
 setText('buyCash',fmtN(M.money));
 const bc=$('buyCarry');
 if(M.mode==='bomb'){
  bc.classList.add('on');
  if(P.primary){bc.classList.remove('lost');
   bc.textContent='🎒 '+(M.keptPrimary?'СОХРАНЕНО С ПРОШЛОГО РАУНДА: ':'В РУКАХ: ')+W[P.primary].n+(P.armor>0?' · 🛡 '+Math.round(P.armor):'')+' · боекомплект полон.';}
  else{bc.classList.add('lost');
   bc.textContent=M.round>1?'💀 Вы погибли в прошлом раунде — ствол и броня потеряны. Купите снаряжение заново.':'🎒 Первый раунд: купите основное оружие. Выживете — оно перейдёт в следующий раунд.';}
 }else if(M.mode==='tdm'){
  bc.classList.add('on');
  if(P.primary){bc.classList.remove('lost');bc.textContent='🎒 В РУКАХ: '+W[P.primary].n+(P.armor>0?' · 🛡 '+Math.round(P.armor):'')+' · сохраняется при возрождении до конца матча.';}
  else{bc.classList.remove('lost');bc.textContent='🎒 Купите основное оружие — оно останется с вами до конца матча, даже после смерти.';}
 }else bc.classList.remove('on');
 document.querySelectorAll('.buyCard').forEach(c=>{
  const item=c.dataset.buy,price=PRICES[item],afford=M.money>=price;
  let badge='',cls='',disabled=false;
  if(item==='armor'){if(P.armor>=100){badge='ЕСТЬ';cls='full';disabled=true;}}
  else if(P.primary===item){badge=M.keptPrimary?'СОХРАНЁН':'В РУКАХ';cls='owned';}
  c.classList.toggle('no',(disabled||!afford));
  c.classList.toggle('kept',P.primary===item&&M.keptPrimary);
  const bg=c.querySelector('.bcBadge');
  bg.textContent=badge;bg.className='bcBadge'+(badge?' on '+cls:'');});
}
function cash(n,txt){
 M.money=Math.min(4000,M.money+n);M.cashEarned+=n;
 setText('hudCash',fmtN(M.money));
 if(txt)pop(txt,'cash');
 if(G.buying)updateBuyUI();
}

/* ===== MATCH ===== */
G={state:'boot',paused:false,buying:false};
const M={mode:'tdm',map:'polygon',side:'red',diff:'normal',phase:'live',phaseT:0,roundTime:45,time:300,round:1,
 score:{red:0,blue:0},roundWins:{red:0,blue:0},bots:[],over:false,firstBlood:false,
 money:800,cashEarned:0,carry:null,roster:null,keptPrimary:false,keptRounds:0,blizzard:0,blizzardT:50,
 streak:{n:0,t:-9},stats:{kills:0,deaths:0,shots:0,hits:0,dmg:0},
 silver:{kills:0,head:0,pen:0,knife:0,rounds:0,win:0,streak:0,first:0,plant:0,defuse:0,snowHits:0},silverTotal:0,
 attackTeam:'red',defendTeam:'blue',bomb:{state:'none',carrier:null,pos:null,timer:40,plan:'A',beepT:0}};
function duelSpawn(round){const arr=ACTIVE_MAP.duel;return arr[(round-1)%arr.length];}
function grant(n,bucket,popText,cls){
 SAVE.silver+=n;markSave();
 if(G.state==='game'||G.state==='end'){M.silver[bucket]=(M.silver[bucket]||0)+n;M.silverTotal+=n;}
 refreshWallet();
 if(popText)pop(popText,cls);
}
function resetInputState(){
 fireHeld=false;firePressed=false;adsHeld=false;
 touchMove.x=0;touchMove.y=0;keys.KeyE=false;
 $('tCrouch').classList.remove('act');$('tAds').classList.remove('act');
}
function fullPlayerReset(){
 P.deaths=0;P.dead=false;P.hp=100;P.crouch=false;P.ads=false;P.respawnT=0;P.freeze=0;
 P.primary=null;P.armor=0;P.buyT=0;P.snowCharge=0;P.snowThrowT=0;P.snowCd=0;
 P.wep=M.mode==='snow'?'snow':'glock';
 P.mags={glock:20,akr:0,mp7:0,knife:0};P.reserve={glock:120,akr:0,mp7:0,knife:0};
 P.reloadT=0;P.switchT=0;P.inspectT=0;P.knifeT=0;P.bloom=0;P.recoilVis=0;P.shake=0;
 P.actT=0;P.actType=null;P.vel=V3(0,0,0);P.pitch=0;vmFlashT=0;
 resetInputState();
 $('inspectTag').classList.remove('on');$('rlWrap').classList.remove('on');
 $('deathScreen').classList.remove('on','spec');$('dLoss').classList.remove('on');
 $('frostFx').style.opacity=0;
 if(!P.pos)P.pos=V3(0,0,0);
}
function resupply(w){if(!w||!W[w])return;P.mags[w]=W[w].mag;P.reserve[w]=W[w].res;}
function startMatch(){
 removeBots();resetBomb();closeBuy();clearSnowballs();
 M.mode=SAVE.mode;
 M.map=M.mode==='snow'?'snowtale':SAVE.map;
 setMap(M.map,true);
 M.side=SAVE.side;M.diff=SAVE.diff;
 M.over=false;M.firstBlood=false;M.round=1;
 M.score={red:0,blue:0};M.roundWins={red:0,blue:0};
 M.time=M.mode==='snow'?180:300;
 M.roundTime=M.mode==='bomb'?105:45;
 M.money=800;M.cashEarned=0;M.blizzard=0;M.blizzardT=48;
 M.carry=null;M.roster=null;M.keptPrimary=false;M.keptRounds=0;
 M.stats={kills:0,deaths:0,shots:0,hits:0,dmg:0};
 M.silver={kills:0,head:0,pen:0,knife:0,rounds:0,win:0,streak:0,first:0,plant:0,defuse:0,snowHits:0};M.silverTotal=0;
 M.streak={n:0,t:-9};
 M.attackTeam='red';M.defendTeam='blue';
 fullPlayerReset();
 const names=NAMES.slice().sort(()=>Math.random()-.5);
 if(M.mode==='tdm'||M.mode==='snow'){
  const mySpawn=teamSpawn(M.side);
  P.pos.set(mySpawn.x,0,mySpawn.z);P.yaw=M.side==='red'?0:Math.PI;
  const foe=M.side==='red'?'blue':'red';
  for(let i=0;i<2;i++){const s=teamSpawn(M.side);M.bots.push(spawnBot(names[i],M.side,V3(s.x,0,s.z),M.side==='red'?0:Math.PI));}
  for(let i=0;i<3;i++){const s=teamSpawn(foe);M.bots.push(spawnBot(names[2+i],foe,V3(s.x,0,s.z),foe==='red'?0:Math.PI));}
  M.phase='freeze';M.phaseT=M.mode==='snow'?4:5;
  if(M.mode==='snow'){P.buyT=0;showBanner('❄ СНЕЖКИ','SNOWTALE · 3×3 · ДО 15 ОЧКОВ','ice',3.4,'☃️ УДЕРЖИВАЙТЕ ЛКМ — ЗАРЯД · ОТПУСТИТЕ — БРОСОК',false,true);}
  else{P.buyT=10;showBanner('ПРИГОТОВИТЬСЯ','Магазин открыт · клавиша B','',3.5);}
  SFX.beep();
 }else if(M.mode==='duel')setupDuelRound();
 else setupBombRound();
 $('killfeed').innerHTML='';$('pops').innerHTML='';$('arcs').innerHTML='';
 $('deathScreen').classList.remove('on');$('endScreen').classList.remove('on');
 $('pauseScreen').classList.remove('on');$('scoreboard').classList.remove('on');sbVisible=false;
 $('hintbar').innerHTML=M.mode==='snow'
  ?'<kbd>WASD</kbd> движение · <kbd>SHIFT</kbd> бег · <kbd>SPACE</kbd> прыжок · <kbd>ЛКМ</kbd> удерж. — заряд снежка · <kbd>TAB</kbd> счёт'
  :'<kbd>WASD</kbd> движение · <kbd>SHIFT</kbd> бег · <kbd>ЛКМ</kbd> огонь · <kbd>ПКМ</kbd> прицел · <kbd>E</kbd> бомба · <kbd>B</kbd> магазин · <kbd>R</kbd> перезарядка · <kbd>1-3</kbd> оружие · <kbd>TAB</kbd> счёт';
 $('hintbar').style.opacity=1;hintT=9;
 $('mmName').textContent=SAVE.name+' · '+ACTIVE_MAP.name;
 $('tagRed').textContent='КРАСНЫЕ'+(M.side==='red'?' · ВЫ':'');
 $('tagBlue').textContent='СИНИЕ'+(M.side==='blue'?' · ВЫ':'');
 $('sbMode').textContent=M.mode==='tdm'?'КОМАНДНЫЙ БОЙ · ДО 10':M.mode==='duel'?'ДУЭЛЬ · ДО 8':M.mode==='snow'?'СНЕЖКИ · ДО 15':('ЗАКЛАДКА · ДО 6 · '+(M.side===M.attackTeam?'АТАКА':'ЗАЩИТА'));
 $('sbRound').style.display=(M.mode==='tdm'||M.mode==='snow')?'none':'block';
 $('pipsRow').classList.toggle('on',M.mode==='bomb'||M.mode==='duel');
 $('bombBar').classList.toggle('on',M.mode==='bomb');
 $('eventBar').classList.toggle('on',M.mode==='snow');
 $('cashChip').style.display=(M.mode==='duel'||M.mode==='snow')?'none':'';
 $('snowWrap').classList.toggle('on',M.mode==='snow');
 $('ammoRow').style.display=M.mode==='snow'?'none':'';
 document.querySelector('.slotRow').style.display=M.mode==='snow'?'none':'';
 $('crosshair').classList.toggle('snow',M.mode==='snow');
 $('tAction').classList.toggle('on',M.mode==='bomb'&&IS_TOUCH);
 $('tBuy').classList.toggle('on',(M.mode==='bomb'||M.mode==='tdm')&&IS_TOUCH);
 $('tFire').classList.toggle('snow',M.mode==='snow');
 $('tFire').innerHTML=M.mode==='snow'?'СНЕЖОК<br>удерж.':'ОГОНЬ';
 $('tAds').style.display=M.mode==='snow'?'none':'';
 $('tReload').style.display=M.mode==='snow'?'none':'';
 ['tSlotG','tSlotP','tSlotK'].forEach(id=>$(id).style.display=M.mode==='snow'?'none':'');
 setText('hudCash',fmtN(M.money));
 buildPips();
 G.state='game';G.paused=false;
 $('menuScreen').classList.remove('on');
 $('hud').classList.add('on');
 if(IS_TOUCH)$('touchLayer').classList.add('on');
 hudWepDirty=true;hudAllDirty=true;
 requestLock();flushSave();
}
function setupDuelRound(){
 const sp=duelSpawn(M.round),redP=M.side==='red';
 const psp=redP?sp.p:sp.e,esp=redP?sp.e:sp.p;
 P.pos.set(psp.x,0,psp.z);P.vel.set(0,0,0);
 P.yaw=redP?0:Math.PI;P.pitch=0;
 P.hp=100;P.dead=false;P.crouch=false;P.protectT=0;P.bloom=0;P.reloadT=0;P.actT=0;P.freeze=0;
 P.primary='akr';P.armor=0;M.keptPrimary=false;P.wep='akr';
 P.mags={glock:20,akr:30,mp7:0,knife:0};P.reserve={glock:120,akr:90,mp7:0,knife:0};
 $('rlWrap').classList.remove('on');$('deathScreen').classList.remove('on');$('dLoss').classList.remove('on');
 resetInputState();removeBots();clearSnowballs();
 const foe=M.side==='red'?'blue':'red';
 const b=spawnBot(pick(NAMES),foe,V3(esp.x,0,esp.z),redP?Math.PI:0,'akr');
 b.lane=clamp(sp.lane,0,LANES.length-1);b.dir=redP?-1:1;
 b.wp=redP?LANES[b.lane].length-1:0;b.protT=0;
 M.bots.push(b);
 M.phase='freeze';M.phaseT=2;M.roundTime=45;
 $('sbRound').textContent='РАУНД '+M.round;
 showBanner('РАУНД '+M.round,M.roundWins.red+' : '+M.roundWins.blue+' · '+ACTIVE_MAP.duelNames[(M.round-1)%ACTIVE_MAP.duelNames.length],'',1.8,'🔫 РАВНЫЙ КОМПЛЕКТ: AKR + GLOCK');
 SFX.beep();hudWepDirty=true;
}
function setupBombRound(){
 const carry=M.round>1?M.carry:null,survived=!!(carry&&carry.alive);
 removeBots();resetBomb();clearSnowballs();
 M.bomb.plan=pick(['A','B']);M.bomb.state='carried';
 const foe=M.side==='red'?'blue':'red';
 if(!M.roster){
  const nm=NAMES.slice().sort(()=>Math.random()-.5);
  M.roster={ally:[{name:nm[0],weap:botWeap()},{name:nm[1],weap:botWeap()}],
   enemy:[{name:nm[2],weap:botWeap()},{name:nm[3],weap:botWeap()},{name:nm[4],weap:botWeap()}]};
 }else if(carry){
  ['ally','enemy'].forEach(k=>M.roster[k].forEach(r=>{
   const prev=carry.bots.find(x=>x.name===r.name);
   r.weap=(prev&&prev.alive)?prev.weap:botWeap();}));}
 const bs=ACTIVE_MAP.bombSpawns;
 const spawnFor=(team,i)=>team==='red'?bs.attack[i%3]:bs.defend[i%3];
 const mySp=spawnFor(M.side,1);
 P.pos.set(mySp.x+rand(-1,1),0,mySp.z);P.vel.set(0,0,0);
 P.yaw=M.side==='red'?0:Math.PI;P.pitch=0;
 P.hp=100;P.dead=false;P.crouch=false;P.protectT=0;P.bloom=0;P.reloadT=0;P.actT=0;P.actType=null;P.freeze=0;
 M.keptPrimary=!!(survived&&carry.primary);
 P.primary=M.keptPrimary?carry.primary:null;
 P.armor=survived?Math.max(0,Math.round(carry.armor)):0;
 P.wep=P.primary?P.primary:'glock';
 P.mags={glock:20,akr:0,mp7:0,knife:0};P.reserve={glock:120,akr:0,mp7:0,knife:0};
 resupply('glock');if(P.primary)resupply(P.primary);
 if(M.keptPrimary)M.keptRounds++;
 $('rlWrap').classList.remove('on');$('deathScreen').classList.remove('on','spec');$('dLoss').classList.remove('on');
 resetInputState();
 const allyIdx=[0,2];
 M.roster.ally.forEach((r,i)=>{const s=spawnFor(M.side,allyIdx[i]);
  const b=spawnBot(r.name,M.side,V3(s.x+rand(-1,1),0,s.z),M.side==='red'?0:Math.PI,r.weap);b.protT=0;M.bots.push(b);});
 M.roster.enemy.forEach((r,i)=>{const s=spawnFor(foe,i);
  const b=spawnBot(r.name,foe,V3(s.x+rand(-1,1),0,s.z),foe==='red'?0:Math.PI,r.weap);b.protT=0;M.bots.push(b);});
 if(M.side===M.attackTeam)M.bomb.carrier='P';
 else{const atk=M.bots.filter(b=>b.team===M.attackTeam);M.bomb.carrier=atk[0];}
 bombMesh.visible=false;
 bombLed.material.emissive.set(0xff2a1a);bombLed.material.color.set(0xff4b3a);
 M.phase='freeze';M.phaseT=5;M.roundTime=105;
 $('sbRound').textContent='РАУНД '+M.round;
 const role=M.side===M.attackTeam?'АТАКА · БОМБА У ВАС':'ЗАЩИТА · УДЕРЖАТЬ ПЛЕНТЫ';
 let note='',lost=false;
 if(!carry)note='🎒 ПЕРВЫЙ РАУНД · ЗАКУПКА [B]';
 else if(M.keptPrimary)note='🎒 '+W[P.primary].n+' СОХРАНЁН'+(P.armor>0?' · 🛡 '+P.armor:'')+' · БОЕКОМПЛЕКТ ПОПОЛНЕН';
 else if(survived)note='🎒 ВЫ ВЫЖИЛИ · Glock 22 · ЗАКУПКА [B]';
 else{note='💀 СНАРЯЖЕНИЕ ПОТЕРЯНО · ЗАКУПИТЕСЬ [B]';lost=true;}
 showBanner('РАУНД '+M.round,role+' · ПЛАН '+M.bomb.plan,'',3.2,note,lost);
 SFX.beep();
 if(M.keptPrimary)setTimeout(()=>{SFX.resupply();toast('🎒 '+W[P.primary].n+' сохранён · боекомплект пополнен','keep');},420);
 else if(carry&&!survived)setTimeout(()=>SFX.lostGear(),420);
 hudWepDirty=true;
 if(sbVisible)renderScoreboard();
}
function roundEnd(winner,reason){
 if(M.phase!=='live')return;
 M.phase='roundEnd';M.phaseT=2.6;
 P.actT=0;P.actType=null;
 M.bots.forEach(b=>{b.chan=null;});
 let note='',lost=false;
 if(M.mode==='bomb'){
  M.carry={alive:!P.dead,primary:P.primary,armor:P.armor,wep:P.wep,
   bots:M.bots.map(b=>({name:b.name,team:b.team,weap:b.weap,alive:!b.dead}))};
  if(M.carry.alive)note=M.carry.primary?('🎒 ВЫ ВЫЖИЛИ · '+W[M.carry.primary].n+' ПЕРЕЙДЁТ ДАЛЬШЕ'+(M.carry.armor>0?' + 🛡 '+Math.round(M.carry.armor):'')):'🎒 ВЫ ВЫЖИЛИ · КОМПЛЕКТ СОХРАНЁН';
  else{note='💀 ВЫ ПОГИБЛИ · '+(P.primary||P.armor>0?lossList()+' СГОРАЕТ':'КОМПЛЕКТ ПУСТ');lost=true;}
  if(winner){if(winner===M.side)cash(1400,'+1400 $ РАУНД');else cash(800,'+800 $ ПОРАЖЕНИЕ');}}
 if(winner){
  M.roundWins[winner]++;
  if(winner===M.side){grant(40,'rounds','');
   showBanner('РАУНД ЗА ВАМИ',(reason?reason+' · ':'')+'+40 💰 · '+M.roundWins.red+' : '+M.roundWins.blue,'gold',2.4,note,lost);SFX.roundWin();}
  else{showBanner('РАУНД ПРОИГРАН',(reason||'')+' · '+M.roundWins.red+' : '+M.roundWins.blue,'red',2.4,note,lost);SFX.roundLose();}
 }else showBanner('НИЧЬЯ',reason||'время раунда истекло','',2.2,note,lost);
 buildPips();
 if(sbVisible)renderScoreboard();
}
function checkScoreEnd(){
 if(M.over)return;
 const target=M.mode==='snow'?15:10;
 if(M.score.red>=target||M.score.blue>=target)endMatch(M.score.red>M.score.blue?'red':'blue');
}
function startBlizzard(){
 M.blizzard=13;
 announce('🌨 МЕТЕЛЬ! ВИДИМОСТЬ ПАДАЕТ');
 $('announce').classList.add('ice');
 SFX.blizzard();toast('🌨 Метель на SNOWTALE — 13 секунд','ice');
}
function endBlizzard(){
 M.blizzard=0;
 $('announce').classList.remove('ice');
 toast('🌒 Метель стихла','ice');
}
function endMatch(winner,reason){
 if(M.over)return;M.over=true;
 G.state='end';G.paused=false;
 closeBuy();exitLock();resetInputState();clearSnowballs();
 $('deathScreen').classList.remove('on');$('pauseScreen').classList.remove('on');
 $('scoreboard').classList.remove('on');sbVisible=false;
 $('touchLayer').classList.remove('on');$('hud').classList.remove('on');
 $('frostFx').style.opacity=0;
 hideBanner();
 const win=winner===M.side,draw=winner===null,snow=M.mode==='snow';
 SAVE.stats.matches++;if(win)SAVE.stats.wins++;markSave();
 if(win)grant(snow?200:150,'win','');
 const t=$('eTitle');
 t.textContent=win?(snow?'СНЕЖНАЯ ПОБЕДА':'ПОБЕДА'):draw?'НИЧЬЯ':'ПОРАЖЕНИЕ';
 t.className=win?(snow?'ice':'win'):draw?'draw':'lose';
 const modeName=snow?'Эвент «СНЕЖКИ»':M.mode==='tdm'?'Командный бой':M.mode==='duel'?'Дуэль':'Закладка бомбы';
 const scoreLine=(M.mode==='tdm'||snow)?M.score.red+' : '+M.score.blue:M.roundWins.red+' : '+M.roundWins.blue;
 $('eSub').textContent=modeName+' · '+ACTIVE_MAP.name+' · '+scoreLine+(reason==='surrender'?' · сдача':'')+((M.mode==='tdm'||M.mode==='bomb')?' · '+fmtN(M.cashEarned)+' $':'');
 $('eKillsLbl').textContent=snow?'УСТРАНЕНИЯ':'УБИЙСТВА';
 $('eKills').textContent=M.stats.kills;
 $('eDeaths').textContent=M.stats.deaths;
 $('eAcc').textContent=(M.stats.shots?Math.round(M.stats.hits/M.stats.shots*100):0)+'%';
 $('eDmg').textContent=M.stats.dmg;
 const rows=$('eRows');rows.innerHTML='';
 const labels={kills:[snow?'Устранения снежком':'Убийства',snow?40:30],head:['Хедшоты',10],pen:['Прострелы',10],knife:['Бонус ножа',30],
  rounds:['Раунды',40],streak:['Стрики',null],first:['Первая кровь',20],win:[snow?'Победа в эвенте':'Победа в матче',snow?200:150],
  plant:['Установка бомбы',50],defuse:['Разминирование',50],snowHits:['Попадания снежком',10]};
 Object.keys(M.silver).forEach(k=>{
  const v=M.silver[k];if(!v)return;
  const div=document.createElement('div');div.className='eRow';
  const cnt=labels[k]&&labels[k][1]?Math.round(v/labels[k][1]):null;
  div.innerHTML='<span>'+(labels[k]?labels[k][0]:k)+(cnt!==null?' × '+cnt:'')+'</span><b>+'+v+' 💰</b>';
  rows.appendChild(div);});
 if(M.mode==='bomb'&&M.keptRounds>0){
  const div=document.createElement('div');div.className='eRow';
  div.innerHTML='<span>🎒 Раундов с сохранённым стволом × '+M.keptRounds+'</span><b>≈ '+(M.keptRounds*500)+' $ сэкономлено</b>';
  rows.appendChild(div);}
 $('eTotal').textContent='+'+fmtN(M.silverTotal)+' 💰';
 $('endScreen').classList.add('on');
 if(win){if(snow)SFX.snowWin();else SFX.win();}
 else if(draw)SFX.roundLose();else SFX.lose();
 refreshMenuStats();flushSave();
}
function quitToMenu(){
 removeBots();resetBomb();closeBuy();clearSnowballs();
 M.carry=null;M.roster=null;M.keptPrimary=false;M.blizzard=0;
 G.state='menu';G.paused=false;
 exitLock();resetInputState();
 ['hud','deathScreen','pauseScreen','endScreen','scoreboard','touchLayer','lockHint'].forEach(id=>$(id).classList.remove('on'));
 $('frostFx').style.opacity=0;
 hideBanner();sbVisible=false;
 setMap(SAVE.mode==='snow'?'snowtale':SAVE.map,true);
 $('menuScreen').classList.add('on');
 refreshMenuStats();refreshWallet();flushSave();
}
function openPause(){
 if(G.state!=='game'||G.paused)return;
 closeBuy();G.paused=true;exitLock();
 $('pScore').textContent=ACTIVE_MAP.name+' · '+((M.mode==='tdm'||M.mode==='snow')
  ?('КРАСНЫЕ '+M.score.red+' : '+M.score.blue+' СИНИЕ · '+fmtT(M.time))
  :('РАУНД '+M.round+' · '+M.roundWins.red+' : '+M.roundWins.blue));
 $('pauseScreen').classList.add('on');$('lockHint').classList.remove('on');SFX.click();
}
function closePause(){
 if(!G.paused)return;
 G.paused=false;$('pauseScreen').classList.remove('on');SFX.click();requestLock();
}
function simMatch(dt){
 if(M.mode==='snow'){
  if(M.blizzard>0){M.blizzard-=dt;if(M.blizzard<=0)endBlizzard();}
  else{M.blizzardT-=dt;if(M.blizzardT<=0){M.blizzardT=rand(46,60);startBlizzard();}}}
 if(M.mode==='tdm'||M.mode==='snow'){
  if(M.phase==='freeze'){
   M.phaseT-=dt;
   if(M.phaseT<=0){M.phase='live';showBanner(M.mode==='snow'?'❄ БОЙ!':'БОЙ!',M.mode==='snow'?'КИДАЙТЕ СНЕЖКИ':'',M.mode==='snow'?'ice':'gold',.8);SFX.fight();}
   return;}
  if(M.phase==='live'){
   M.time-=dt;
   if(M.time<=0){M.time=0;endMatch(M.score.red===M.score.blue?null:(M.score.red>M.score.blue?'red':'blue'));return;}}
 }else if(M.mode==='duel'){
  if(M.phase==='freeze'){M.phaseT-=dt;if(M.phaseT<=0){M.phase='live';showBanner('БОЙ!','','gold',.7);SFX.fight();}}
  else if(M.phase==='live'){
   M.roundTime-=dt;
   if(M.roundTime<=0){const bot=M.bots[0],bh=bot&&!bot.dead?bot.hp:0;
    roundEnd(P.hp===bh?null:(P.hp>bh?M.side:(M.side==='red'?'blue':'red')),'ВРЕМЯ ВЫШЛО');}
  }else if(M.phase==='roundEnd'){
   M.phaseT-=dt;
   if(M.phaseT<=0){
    if(M.roundWins.red>=8||M.roundWins.blue>=8){endMatch(M.roundWins.red>M.roundWins.blue?'red':'blue');return;}
    M.round++;setupDuelRound();}}
 }else simBomb(dt);
}

/* ===== CAMERA / HUD ===== */
let menuAngle=0,hintT=0,hudWepDirty=true,hudAllDirty=true;
const hudCache={};
function setText(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v;}}
function updateCamera(dt){
 const targetFov=P.ads?58:P.sprint&&Math.hypot(P.vel.x,P.vel.z)>4.5?79:75;
 if(Math.abs(camera.fov-targetFov)>.05){camera.fov=lerp(camera.fov,targetFov,Math.min(1,dt*10));camera.updateProjectionMatrix();}
 const shx=P.shake>0?rand(-1,1)*P.shake*.06:0,shy=P.shake>0?rand(-1,1)*P.shake*.06:0;
 if(P.dead&&M.mode==='bomb'){
  const ally=M.bots.find(b=>b.team===M.side&&!b.dead);
  if(ally){
   camera.position.lerp(V3(ally.pos.x,ally.pos.y+1.6,ally.pos.z),Math.min(1,dt*4));
   let dy=ally.yaw-camera.rotation.y;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
   camera.rotation.y+=dy*Math.min(1,dt*4);
   camera.rotation.x=lerp(camera.rotation.x,0,dt*4);camera.rotation.z=lerp(camera.rotation.z,0,dt*4);
   $('dResp').textContent='НАБЛЮДЕНИЕ: '+ally.name+' ('+(W[ally.weap]?W[ally.weap].n:'—')+')';}
  return;}
 const bobY=P.grounded?Math.abs(Math.cos(P.bob))*.028*clamp(Math.hypot(P.vel.x,P.vel.z)/6,0,1):0;
 const eye=P.dead?lerp(P.eye,.45,.8):P.eye;
 camera.position.set(P.pos.x,P.pos.y+eye+bobY,P.pos.z);
 camera.rotation.set(P.pitch+P.recoilVis+shx,P.yaw+shy,P.dead?.45:(keys.KeyA?.015:0)+(keys.KeyD?-.015:0));
}
function menuCam(dt){
 menuAngle+=dt*.05;
 const r=36;
 camera.position.set(Math.sin(menuAngle)*r,15+Math.sin(menuAngle*.7)*2.5,Math.cos(menuAngle)*r*.8);
 camera.lookAt(0,1.2,0);
 if(Math.abs(camera.fov-60)>.1){camera.fov=60;camera.updateProjectionMatrix();}
}
function updateFlare(){
 const el=$('sunFlare');
 if(!sunWorld||!camera){el.style.opacity=0;return;}
 const dir=V3(0,0,-1).applyQuaternion(camera.quaternion);
 const toSun=sunWorld.clone().sub(camera.position).normalize();
 const dot=dir.dot(toSun);
 if(dot<.55){el.style.opacity=0;return;}
 const p=sunWorld.clone().project(camera);
 if(p.z>1){el.style.opacity=0;return;}
 el.style.left=((p.x*.5+.5)*innerWidth)+'px';el.style.top=((-p.y*.5+.5)*innerHeight)+'px';
 el.style.opacity=(Math.pow((dot-.55)/.45,2)*.7*ACTIVE_MAP.theme.flare*SAVE.bright).toFixed(3);
}
function renderPrimarySlot(){
 const icon=P.primary?W[P.primary].icon:null;
 if(hudCache.pIcon!==icon){hudCache.pIcon=icon;
  $('slotP').innerHTML='<i>2</i>'+(icon?'<svg class="ic"><use href="#'+icon+'"/></svg>':'<span class="noW">—</span>');
  $('tSlotP').innerHTML=icon?'<svg class="ic"><use href="#'+icon+'"/></svg>':'—';}
 const sel=!!P.primary&&P.wep===P.primary;
 $('slotP').classList.toggle('sel',sel);
 $('slotP').classList.toggle('empty',!P.primary);
 $('slotP').classList.toggle('kept',!!P.primary&&M.keptPrimary);
 $('tSlotP').classList.toggle('sel',sel);
}
function hud(dt){
 if(hintT>0){hintT-=dt;if(hintT<=0)$('hintbar').style.opacity=0;}
 setText('hpNum',String(Math.max(0,Math.round(P.hp))));
 const hpF=$('hpFill');hpF.style.width=clamp(P.hp,0,100)+'%';
 const hcls=P.hp<=30?'crit':P.hp<=60?'hurt':'';
 if(hudCache.hcls!==hcls){hudCache.hcls=hcls;hpF.className=hcls;$('hpNum').className=hcls;}
 $('armorRow').classList.toggle('on',P.armor>0);
 if(P.armor>0){setText('armorNum','🛡 '+Math.round(P.armor));$('armorFill').style.width=P.armor+'%';}
 $('chipCrouch').classList.toggle('on',P.crouch&&!P.dead);
 $('chipProt').classList.toggle('on',P.protectT>0&&!P.dead);
 $('chipSprint').classList.toggle('on',P.sprint&&!P.dead);
 $('chipBomb').classList.toggle('on',M.mode==='bomb'&&M.bomb.state==='carried'&&M.bomb.carrier==='P'&&!P.dead);
 $('chipKeep').classList.toggle('on',M.keptPrimary&&!!P.primary&&!P.dead&&M.mode==='bomb');
 $('chipFreeze').classList.toggle('on',P.freeze>0&&!P.dead);
 $('frostFx').style.opacity=P.freeze>0?.24:(M.mode==='snow'&&M.blizzard>0?.1:0);
 if(hudWepDirty||hudAllDirty){
  hudWepDirty=false;
  const w=W[P.wep];
  setText('wepName',w.n);
  setText('wepSkin',M.mode==='snow'?'ЭВЕНТ · SNOWTALE':SKIN_BY[SAVE.equipped[P.wep]].n);
  $('slotG').classList.toggle('sel',P.wep==='glock');
  $('slotK').classList.toggle('sel',P.wep==='knife');
  $('tSlotG').classList.toggle('sel',P.wep==='glock');
  $('tSlotK').classList.toggle('sel',P.wep==='knife');}
 renderPrimarySlot();
 if(M.mode==='snow'){
  const pct=Math.round(P.snowCharge*100);
  $('snowChargeFill').style.width=pct+'%';
  $('snowChargeTrack').classList.toggle('max',P.snowCharge>=.99);
  setText('snowHint',P.snowCharge>=.99?'МАКСИМУМ! ОТПУСТИТЕ ЛКМ':P.snowCharge>.02?'ЗАРЯД '+pct+'%':'УДЕРЖИВАЙТЕ ЛКМ — ЗАРЯД');
 }else if(P.wep==='knife'){setText('ammoMag','—');setText('ammoRes','');}
 else{
  setText('ammoMag',String(P.mags[P.wep]));setText('ammoRes','/ '+P.reserve[P.wep]);
  const am=$('ammoMag'),w=W[P.wep];
  const acls=P.mags[P.wep]===0?'empty':P.mags[P.wep]<=w.mag*.25?'low':'';
  if(hudCache.acls!==acls){hudCache.acls=acls;am.className=acls;}}
 $('reloadHint').classList.toggle('on',M.mode!=='snow'&&P.wep!=='knife'&&P.mags[P.wep]===0&&P.reserve[P.wep]>0&&P.reloadT<=0&&!P.dead&&M.phase==='live'&&P.actT<=0);
 const gap=M.mode==='snow'?lerp(12,5,P.snowCharge):(P.wep==='knife'?4:5+currentSpread()*820);
 $('crosshair').style.setProperty('--g',gap.toFixed(1)+'px');
 $('crosshair').classList.toggle('ads',P.ads);
 $('crosshair').style.opacity=P.dead?0:'';
 let t=(M.mode==='tdm'||M.mode==='snow')?M.time:M.roundTime;
 if(M.mode==='bomb'&&M.bomb.state==='planted')t=M.bomb.timer;
 setText('sbTimer',fmtT(t));
 const tcls=t<=10?'crit':t<=30?'warn':'';
 if(hudCache.tcls!==tcls){hudCache.tcls=tcls;$('sbTimer').className=tcls;}
 setText('sbRed',String((M.mode==='tdm'||M.mode==='snow')?M.score.red:M.roundWins.red));
 setText('sbBlue',String((M.mode==='tdm'||M.mode==='snow')?M.score.blue:M.roundWins.blue));
 setText('hudMoney',fmtN(SAVE.silver));
 setText('hudCash',fmtN(M.money));
 $('lowHp').style.opacity=(!P.dead&&P.hp<40)?((40-P.hp)/40*(.45+.15*Math.sin(clockT*6))):0;
 const cs=canShop();
 $('buyHint').classList.toggle('on',cs&&!G.buying);
 if(cs&&!G.buying){
  const tLeft=M.mode==='bomb'?M.phaseT:(M.phase==='freeze'?M.phaseT:P.buyT);
  setText('buyTime',String(Math.max(0,Math.ceil(tLeft))));}
 $('tBuy').classList.toggle('can',cs&&!G.buying);
 hudBomb();hudCarry();hudEvent();hudAction();drawMinimap();
}
function hudEvent(){
 if(M.mode!=='snow')return;
 const bar=$('eventBar');
 if(M.blizzard>0){setText('eventText','🌨 МЕТЕЛЬ '+M.blizzard.toFixed(1)+' с · ВИДИМОСТЬ 20 м');bar.classList.add('storm');}
 else{bar.classList.remove('storm');
  const need=15-M.score[M.side];
  setText('eventText','❄ СНЕЖКИ · ДО ПОБЕДЫ '+Math.max(0,need)+' · МЕТЕЛЬ ЧЕРЕЗ '+Math.ceil(M.blizzardT)+' с');}
}
function hudCarry(){
 const bar=$('carryBar');
 if(M.mode!=='bomb'){bar.classList.remove('on');return;}
 let txt='',lost=false;
 if(M.phase==='roundEnd'){
  const c=M.carry;
  if(!c){bar.classList.remove('on');return;}
  if(c.alive)txt=c.primary?('🎒 '+W[c.primary].n+' СОХРАНЁН'+(c.armor>0?' · 🛡 '+Math.round(c.armor):'')+' → СЛЕД. РАУНД'):'🎒 ВЫ ВЫЖИЛИ · КОМПЛЕКТ СОХРАНЁН';
  else{txt='💀 ВЫ ПОГИБЛИ · '+(c.primary||c.armor>0?'СНАРЯЖЕНИЕ СГОРАЕТ':'КОМПЛЕКТ ПУСТ');lost=true;}
 }else if(M.phase==='freeze'){
  if(P.primary)txt='🎒 '+W[P.primary].n+(M.keptPrimary?' · СОХРАНЁН':' · КУПЛЕНО')+(P.armor>0?' · 🛡 '+Math.round(P.armor):'')+' · БОЕКОМПЛЕКТ ПОЛОН';
  else{txt='🎒 ТОЛЬКО Glock 22 · ЗАКУПКА [B]';lost=M.round>1;}
 }else{bar.classList.remove('on');return;}
 setText('carryText',txt);bar.classList.add('on');bar.classList.toggle('lost',lost);
}
function hudBomb(){
 if(M.mode!=='bomb')return;
 const bomb=M.bomb,bar=$('bombBar');
 let txt='',cls='';
 if(bomb.state==='planted'){
  txt='БОМБА НА '+inSite(bomb.pos)+' · '+fmtT(bomb.timer);cls='planted';
  const def=M.bots.find(b=>b.chan&&b.chan.type==='defuse');
  if(P.actType==='defuse'&&P.actT>0){txt='РАЗМИНИРОВАНИЕ '+((5-P.actT).toFixed(1))+' с';cls='defusing';}
  else if(def){txt='ПРОТИВНИК РАЗМИНИРУЕТ · '+fmtT(bomb.timer);cls='defusing';}
 }else if(bomb.state==='carried')txt=bomb.carrier==='P'?'БОМБА У ВАС · ПЛАНТ A/B':(M.side===M.attackTeam?'БОМБА У СОЮЗНИКА':'БОМБА У ПРОТИВНИКА');
 else if(bomb.state==='dropped')txt='БОМБА ВЫПАЛА';
 else if(bomb.state==='defused'){txt='БОМБА ОБЕЗВРЕЖЕНА';cls='defusing';}
 else if(bomb.state==='exploded'){txt='БОМБА ВЗОРВАЛАСЬ';cls='planted';}
 setText('bombText',txt);
 const c='on'+(cls?' '+cls:'');
 if(hudCache.bbcls!==c){hudCache.bbcls=c;bar.className=c;}
}
function hudAction(){
 const wrap=$('actWrap');
 if(M.mode!=='bomb'||P.dead||M.phase!=='live'){wrap.classList.remove('on');return;}
 const bomb=M.bomb;
 let type=null,moving=Math.hypot(P.vel.x,P.vel.z)>.6;
 if(bomb.state==='carried'&&bomb.carrier==='P'){if(inSite(P.pos))type='plant';}
 else if(bomb.state==='planted'&&M.side===M.defendTeam&&Math.hypot(P.pos.x-bomb.pos.x,P.pos.z-bomb.pos.z)<1.9)type='defuse';
 if(!type){wrap.classList.remove('on');return;}
 wrap.classList.add('on');wrap.classList.toggle('defuse',type==='defuse');
 const prompt=$('actPrompt'),dur=type==='plant'?3:5;
 if(P.actT>0){prompt.textContent=(type==='plant'?'УСТАНОВКА':'РАЗМИНИРОВАНИЕ')+' · '+((dur-P.actT).toFixed(1))+' с';prompt.className='';}
 else if(moving){prompt.textContent='ОСТАНОВИТЕСЬ ДЛЯ '+(type==='plant'?'УСТАНОВКИ':'РАЗМИНИРОВАНИЯ');prompt.className='danger';}
 else{prompt.textContent='УДЕРЖИВАЙТЕ [E] — '+(type==='plant'?'УСТАНОВКА БОМБЫ':'РАЗМИНИРОВАНИЕ');prompt.className=type==='defuse'?'':'danger';}
 $('actFill').style.width=(P.actT/dur*100)+'%';
}
function drawMinimap(){
 const c=$('minimap'),x=c.getContext('2d');
 x.clearRect(0,0,176,140);x.drawImage(mmStatic,0,0);
 const s=2.2,ox=88,oy=70,rx=v=>ox+v*s,rz=v=>oy+v*s;
 const snow=ACTIVE_MAP.id==='snowtale';
 if(M.mode==='bomb'&&M.side===M.attackTeam&&M.bomb.state!=='planted'){
  const st=SITES[M.bomb.plan];
  x.strokeStyle='rgba(255,80,64,'+(.5+.4*Math.sin(clockT*4))+')';x.lineWidth=2;
  x.strokeRect(rx(st.x-SITE_R),rz(st.z-SITE_R),SITE_R*2*s,SITE_R*2*s);}
 M.bots.forEach(b=>{
  if(b.dead)return;
  if(b.team===M.side){
   x.fillStyle=b.team==='red'?'#ff6a5a':'#6ab0ff';
   x.beginPath();x.arc(rx(b.pos.x),rz(b.pos.z),3,0,7);x.fill();
   if(M.bomb.carrier===b){x.fillStyle='#ffd75e';x.fillRect(rx(b.pos.x)-2,rz(b.pos.z)-6,4,4);}
  }else{
   if(!P.dead&&los(playerEye(),botEye(b)))b.lastSeen=clockT;
   const a=b.lastSeen>=0?clamp(1-(clockT-b.lastSeen)/1.5,0,1):0;
   if(a>0){x.globalAlpha=a;x.fillStyle=snow?'#cfeaff':'#ffd75e';
    x.beginPath();x.arc(rx(b.pos.x),rz(b.pos.z),3.2,0,7);x.fill();x.globalAlpha=1;}}});
 if(M.mode==='snow'){
  SNOWBALLS.forEach(sb=>{
   if(sb.life<=0)return;
   x.fillStyle='rgba(226,242,255,.8)';
   x.beginPath();x.arc(rx(sb.m.position.x),rz(sb.m.position.z),1.6,0,7);x.fill();});}
 if(M.mode==='bomb'&&(M.bomb.state==='planted'||M.bomb.state==='dropped')){
  const bp=M.bomb.pos,pl=M.bomb.state==='planted';
  x.globalAlpha=pl?(Math.sin(clockT*8)>0?1:.35):1;
  x.fillStyle=pl?'#ff4b3a':'#ffd75e';
  x.beginPath();x.arc(rx(bp.x),rz(bp.z),4,0,7);x.fill();
  x.strokeStyle=x.fillStyle;x.lineWidth=1.5;
  x.beginPath();x.arc(rx(bp.x),rz(bp.z),7,0,7);x.stroke();x.globalAlpha=1;}
 if(!P.dead){
  x.save();x.translate(rx(P.pos.x),rz(P.pos.z));x.rotate(-P.yaw);
  x.fillStyle=M.mode==='snow'?'#cfeaff':'#a8e34b';x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=1;
  x.beginPath();x.moveTo(0,-6);x.lineTo(4.4,4.5);x.lineTo(0,2.2);x.lineTo(-4.4,4.5);x.closePath();x.fill();x.stroke();
  x.restore();}
}
function buildPips(){
 const n=M.mode==='bomb'?6:8;
 ['Red','Blue'].forEach(s=>{
  const el=$('pips'+s);el.innerHTML='';
  const wins=M.roundWins[s.toLowerCase()];
  for(let i=0;i<n;i++){const p=document.createElement('i');if(i<wins)p.className='f';el.appendChild(p);}});
}
let bnTimer=null;
function showBanner(title,sub,cls,dur,carry,lost,ice){
 const b=$('banner');
 $('bnTitle').textContent=title;$('bnTitle').className=cls||'';
 $('bnSub').textContent=sub||'';
 const bc=$('bnCarry');
 if(carry){bc.textContent=carry;bc.className=(lost?'lost':'')+(ice?' ice':'');}
 else bc.className='hide';
 b.classList.add('on');
 if(bnTimer)clearTimeout(bnTimer);
 bnTimer=setTimeout(hideBanner,(dur||1.6)*1000);
}
function hideBanner(){$('banner').classList.remove('on');}
let annTimer=null;
function announce(txt){
 const a=$('announce');a.textContent=txt;a.classList.add('show');
 if(annTimer)clearTimeout(annTimer);
 annTimer=setTimeout(()=>a.classList.remove('show'),1900);
}
function pop(txt,cls){
 const p=document.createElement('div');p.className='pop'+(cls?' '+cls:'');p.textContent=txt;
 $('pops').appendChild(p);
 p.addEventListener('animationend',()=>p.remove(),{once:true});
}
function hitmark(kind){
 const h=$('hitmark');h.className='';void h.offsetWidth;
 h.className='show'+(kind==='kill'?' kill':kind==='head'?' head':'');
}
function killfeed(kn,kt,weapon,vn,vt,head,pen,byMe,isBomb){
 const kf=document.createElement('div');kf.className='kf';
 const k=document.createElement('span');k.className='n '+(byMe?'me':kt);k.textContent=kn;
 const v=document.createElement('span');v.className='n '+vt;v.textContent=vn;
 if(vn===SAVE.name)v.className='n me';
 kf.appendChild(k);
 const icon=isBomb?'i-bomb':(W[weapon]?W[weapon].icon:'i-rifle');
 kf.insertAdjacentHTML('beforeend','<svg class="ic"'+(weapon==='snow'?' style="color:var(--ice)"':'')+'><use href="#'+icon+'"/></svg>');
 if(head)kf.insertAdjacentHTML('beforeend','<svg class="ic" style="color:var(--gold)"><use href="#i-head"/></svg>');
 if(pen)kf.insertAdjacentHTML('beforeend','<svg class="ic" style="color:var(--blue)"><use href="#i-pen"/></svg>');
 kf.appendChild(v);
 const feed=$('killfeed');feed.prepend(kf);
 while(feed.children.length>5)feed.lastChild.remove();
 setTimeout(()=>kf.classList.add('out'),3600);setTimeout(()=>kf.remove(),4200);
}
function toast(txt,kind){
 const t=document.createElement('div');
 t.className='toast'+(kind===true?' err':kind==='keep'?' keep':kind==='ice'?' ice':'');
 t.textContent=txt;$('toasts').appendChild(t);
 setTimeout(()=>t.classList.add('out'),2300);setTimeout(()=>t.remove(),2800);
}

/* ===== SCOREBOARD ===== */
let sbVisible=false;
function renderScoreboard(){
 const rounds=M.mode==='bomb'||M.mode==='duel',snow=M.mode==='snow';
 $('sbScoreLine').innerHTML=rounds
  ?'<span class="r">'+M.roundWins.red+'</span> : <span class="b">'+M.roundWins.blue+'</span>'
  :'<span class="r">'+M.score.red+'</span> : <span class="b">'+M.score.blue+'</span>';
 $('sbHead').innerHTML=rounds
  ?'<tr><th>АГЕНТ</th><th>ОРУЖИЕ</th><th class="num">РАУНДЫ</th><th class="num">УБ</th><th class="num">💰</th></tr>'
  :'<tr><th>АГЕНТ</th><th>'+(snow?'СНЕЖКИ':'ОРУЖИЕ')+'</th><th class="num">УБ</th><th class="num">СМ</th><th class="num">💰</th></tr>';
 const rows=[];
 rows.push({name:SAVE.name+' (ВЫ)',team:M.side,k:M.stats.kills,d:M.stats.deaths,s:M.silverTotal,me:true,
  w:M.roundWins[M.side],weap:snow?'snow':P.primary,dead:P.dead,kept:M.keptPrimary});
 M.bots.forEach(b=>rows.push({name:b.name+(M.mode==='bomb'&&M.bomb.carrier===b?' 💣':''),team:b.team,k:b.kills,d:b.deaths,
  s:b.kills*(snow?40:30),me:false,w:M.roundWins[b.team],weap:snow?'snow':b.weap,dead:b.dead,kept:false}));
 rows.sort((a,b)=>b.k-a.k);
 const body=$('sbBody');body.innerHTML='';
 rows.forEach(r=>{
  const tr=document.createElement('tr');
  if(r.me)tr.className='me';else if(r.dead&&(M.mode==='bomb'||M.mode==='duel'))tr.className='dead';
  const td1=document.createElement('td');
  td1.innerHTML='<span class="tdot '+r.team+'"></span>';
  td1.appendChild(document.createTextNode(r.name));tr.appendChild(td1);
  const tw=document.createElement('td'),tag=document.createElement('span');
  tag.className='wtag'+(r.weap?(snow?' ice':''):' none');
  tag.textContent=r.weap?(snow?'❄ СНЕЖКИ':W[r.weap].n+(r.kept?' ↺':'')):'НЕТ';
  tw.appendChild(tag);tr.appendChild(tw);
  if(rounds){const td=document.createElement('td');td.className='num';td.textContent=r.w;tr.appendChild(td);}
  const tk=document.createElement('td');tk.className='num';tk.textContent=r.k;tr.appendChild(tk);
  if(!rounds){const td=document.createElement('td');td.className='num';td.textContent=r.d;tr.appendChild(td);}
  const ts=document.createElement('td');ts.className='num';ts.textContent=fmtN(r.s);tr.appendChild(ts);
  body.appendChild(tr);});
 $('sbNote').textContent=ACTIVE_MAP.name+' · '+(snow?'Эвент «СНЕЖКИ» · до 15 очков'
  :rounds?('Счёт — победы в раундах · '+(M.mode==='bomb'?'до 6 · ↺ = ствол сохранён':'до 8')):'Удерживайте TAB · серебро за матч');
}
function showSb(){if(G.state!=='game'||G.buying)return;renderScoreboard();$('scoreboard').classList.add('on');sbVisible=true;}
function hideSb(){$('scoreboard').classList.remove('on');sbVisible=false;}

/* ===== WALLET / MENU ===== */
function refreshWallet(){
 ['mMoney','hudMoney','invMoney','mkMoney'].forEach(id=>{const el=$(id);if(el)el.textContent=fmtN(SAVE.silver);});
 document.querySelectorAll('.openBtn').forEach(b=>{
  const cs=CASES.find(c2=>c2.id===b.dataset.case);b.disabled=SAVE.silver<cs.price;});
}
function refreshMenuStats(){
 $('stMatches').textContent=SAVE.stats.matches;
 $('stWins').textContent=SAVE.stats.wins;
 $('stKills').textContent=fmtN(SAVE.stats.kills);
 $('stKD').textContent=(SAVE.stats.kills/Math.max(1,SAVE.stats.deaths)).toFixed(2);
}
function updateSideCards(){
 const bomb=SAVE.mode==='bomb';
 $('sideRed').querySelector('h4').textContent=bomb?'КРАСНЫЕ · АТАКА':'КРАСНЫЕ';
 $('sideRed').querySelector('p').textContent=bomb?'Бомба у команды · плант A/B · южная база':'Южная база · спавн у туннелей';
 $('sideBlue').querySelector('h4').textContent=bomb?'СИНИЕ · ЗАЩИТА':'СИНИЕ';
 $('sideBlue').querySelector('p').textContent=bomb?'Удержать пленты · разминировать · север':'Северная база · спавн у плентов';
}
function syncBrightUI(){
 const v=SAVE.bright;
 ['bRange','pBrightRange'].forEach(id=>{const el=$(id);if(el){el.value=v;el.style.setProperty('--p',((v-.6)/.7*100)+'%');}});
 $('bVal').textContent=v.toFixed(2);
 $('pBrightVal').textContent=v.toFixed(2);
 $('bDesc').textContent=v<.9?'Затемнено · комфортно для сумерек':v>1.12?'Освещено · для ярких экранов':'Стандартная экспозиция сцены';
}
function setBright(v,silent){
 SAVE.bright=clamp(parseFloat(v)||1,.6,1.3);markSave();
 applyGrade();syncBrightUI();
 if(!silent)SFX.click();
}
function syncMenuSel(){
 $('modeTdm').classList.toggle('sel',SAVE.mode==='tdm');
 $('modeDuel').classList.toggle('sel',SAVE.mode==='duel');
 $('modeBomb').classList.toggle('sel',SAVE.mode==='bomb');
 $('modeSnow').classList.toggle('sel',SAVE.mode==='snow');
 const snowEvent=SAVE.mode==='snow';
 $('mapPolygon').classList.toggle('sel',!snowEvent&&SAVE.map==='polygon');
 $('mapSnow').classList.toggle('sel',snowEvent||SAVE.map==='snowtale');
 $('mapPolygon').classList.toggle('lock',snowEvent);
 $('mapNote').classList.toggle('on',snowEvent);
 $('sideRed').classList.toggle('sel',SAVE.side==='red');
 $('sideBlue').classList.toggle('sel',SAVE.side==='blue');
 document.querySelectorAll('#diffSeg button').forEach(b=>b.classList.toggle('sel',b.dataset.diff===SAVE.diff));
 document.querySelectorAll('#qSeg button,#qSegPause button').forEach(b=>b.classList.toggle('sel',b.dataset.q===SAVE.quality));
 $('diffDesc').textContent=DIFF[SAVE.diff].desc;
 $('qDesc').textContent=QUAL[SAVE.quality].desc;
 $('startBtn').className='btn big '+(snowEvent?'ice':'pri');
 $('startBtn').innerHTML='<svg class="ic"><use href="#'+(snowEvent?'i-snow':'i-cross')+'"/></svg> '+(snowEvent?'ИГРАТЬ В СНЕЖКИ':'НАЧАТЬ ИГРУ');
 updateSideCards();syncBrightUI();
 const mc=$('mapChip'),eff=snowEvent?'snowtale':SAVE.map;
 mc.textContent=MAP_DEFS[eff].name;mc.classList.toggle('snow',eff==='snowtale');
}
function randName(){return pick(CALLSIGNS)+'-'+irand(10,99);}

/* ===== INVENTORY / MARKET ===== */
let invTab='glock';
function refreshBuyArts(){
 document.querySelectorAll('.buyCard').forEach(c=>{
  const w=c.dataset.buy;
  if(w==='mp7'||w==='akr')c.querySelector('.bcArt').style.backgroundImage='url('+makeSwatch(SKIN_BY[SAVE.equipped[w]]).toDataURL()+')';});
}
function renderInventory(){
 document.querySelectorAll('#invTabs button').forEach(b=>b.classList.toggle('sel',b.dataset.w===invTab));
 const grid=$('invGrid');grid.innerHTML='';
 SKINS.filter(s=>s.w===invTab).forEach(s=>{
  const owned=SAVE.owned.includes(s.id),eq=SAVE.equipped[s.w]===s.id,r=RAR[s.r];
  const tile=document.createElement('button');tile.className='skinTile'+(owned?'':' locked');
  tile.innerHTML='<div class="sw" style="background-image:url('+makeSwatch(s).toDataURL()+')">'+weaponIcon(s.w)+'</div>'+
   '<div class="rar" style="background:'+r.c+'"></div><div class="inf"><b>'+s.n+'</b><span style="color:'+r.c+'">'+r.n+'</span></div>'+
   (eq?'<span class="eq">✓ В РУКАХ</span>':owned?'':'<span class="lock">🔒</span>');
  tile.addEventListener('click',()=>{
   if(!owned){SFX.err();toast('Скин не получен — откройте кейс на рынке',true);return;}
   SAVE.equipped[s.w]=s.id;markSave();applySkin(s.w);SFX.equip();
   toast('Применено: '+s.n);renderInventory();hudWepDirty=true;flushSave();refreshBuyArts();});
  grid.appendChild(tile);});
}
function renderMarket(){
 const grid=$('mkGrid');grid.innerHTML='';
 CASES.forEach(cs=>{
  const card=document.createElement('div');card.className='caseCard';
  const rars={};cs.pool.forEach(p=>{const r=SKIN_BY[p[0]].r;rars[r]=(rars[r]||0)+p[1];});
  let dots='';Object.keys(rars).forEach(r=>{dots+='<i style="background:'+RAR[r].c+'" title="'+RAR[r].n+'"></i>';});
  card.innerHTML='<div class="caseArt" style="background:'+cs.art+'"><svg class="ic" style="color:rgba(246,234,214,.9)"><use href="#'+cs.icon+'"/></svg></div>'+
   '<h4>'+cs.n+'</h4><div class="desc">'+cs.d+'</div><div class="rarDots">'+dots+'</div>'+
   '<div class="buyRow"><span class="price">'+fmtN(cs.price)+' 💰</span><button class="btn pri openBtn" data-case="'+cs.id+'">ОТКРЫТЬ</button></div>';
  grid.appendChild(card);});
 grid.querySelectorAll('.openBtn').forEach(b=>b.addEventListener('click',()=>openCase(b.dataset.case)));
 refreshWallet();
}
let caseRoll=null;
function weightedPick(pool){
 let tot=0;pool.forEach(p=>tot+=p[1]);
 let r=Math.random()*tot;
 for(const p of pool){r-=p[1];if(r<=0)return p[0];}
 return pool[pool.length-1][0];
}
function openCase(id){
 const cs=CASES.find(c2=>c2.id===id);
 if(SAVE.silver<cs.price){SFX.err();toast('Недостаточно серебра',true);return;}
 SAVE.silver-=cs.price;markSave();refreshWallet();flushSave();SFX.buy();
 $('marketModal').classList.remove('on');$('caseModal').classList.add('on');
 $('csTitle').textContent=cs.n;$('csResult').classList.remove('on');$('csSkip').style.display='';
 const winId=weightedPick(cs.pool);
 const strip=$('csStrip');strip.innerHTML='';
 const WIN_IDX=36,STEP=132,cards=[];
 for(let i=0;i<44;i++){
  const sid=i===WIN_IDX?winId:weightedPick(cs.pool),s=SKIN_BY[sid],r=RAR[s.r];
  const card=document.createElement('div');card.className='csCard';card.style.setProperty('--wc',r.c);
  card.innerHTML='<div class="sw" style="background-image:url('+makeSwatch(s).toDataURL()+')">'+weaponIcon(s.w)+'</div>'+
   '<div class="nm">'+s.n+'</div><div class="rar" style="background:'+r.c+'"></div>';
  strip.appendChild(card);cards.push(card);}
 strip.style.paddingLeft=($('csWindow').clientWidth/2-60)+'px';
 const target=WIN_IDX*STEP+rand(-34,34),dur=5.6;
 let start=now(),lastIdx=-1,done=false;
 const roll={raf:0};caseRoll=roll;
 strip.style.transform='translateX(0px)';
 function finish(){
  if(done)return;done=true;
  strip.style.transform='translateX('+(-target)+'px)';
  cards[WIN_IDX].classList.add('win');$('csSkip').style.display='none';
  const s=SKIN_BY[winId],r=RAR[s.r],dup=SAVE.owned.includes(winId);
  if(!dup){SAVE.owned.push(winId);markSave();}else{SAVE.silver+=r.refund;markSave();}
  flushSave();refreshWallet();
  $('csName').textContent=s.n;$('csName').style.color=r.c;
  $('csRarity').textContent=r.n;$('csRarity').style.color=r.c;
  const st=$('csStatus');
  st.textContent=dup?'ДУБЛИКАТ → +'+fmtN(r.refund)+' 💰':'✨ НОВЫЙ СКИН';
  st.className=dup?'dup':'';
  $('csEquip').style.display=SAVE.equipped[s.w]===winId?'none':'';
  $('csResult').classList.add('on');SFX.reveal(s.r);
 }
 function frame(){
  if(caseRoll!==roll)return;
  const t=clamp((now()-start)/1000/dur,0,1),e=1-Math.pow(1-t,4),x=target*e;
  strip.style.transform='translateX('+(-x)+'px)';
  const idx=Math.round(x/STEP);
  if(idx!==lastIdx&&t<1){lastIdx=idx;SFX.tick();}
  if(t>=1){finish();return;}
  roll.raf=requestAnimationFrame(frame);
 }
 roll.raf=requestAnimationFrame(frame);
 $('csSkip').onclick=()=>{start=now()-dur*1000-10;};
 $('csTake').onclick=()=>{
  if(caseRoll===roll){cancelAnimationFrame(roll.raf);caseRoll=null;}
  $('caseModal').classList.remove('on');$('marketModal').classList.add('on');SFX.click();refreshWallet();};
 $('csEquip').onclick=()=>{
  const s=SKIN_BY[winId];
  SAVE.equipped[s.w]=winId;markSave();applySkin(s.w);flushSave();
  SFX.equip();toast('Применено: '+s.n);refreshBuyArts();
  $('csEquip').style.display='none';hudWepDirty=true;};
}

/* ===== INPUT ===== */
let locked=false,lastUnlockT=-1e9;
function requestLock(){
 if(IS_TOUCH||G.state!=='game'||G.paused)return;
 try{const p=$('gl').requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}
}
function exitLock(){if(document.pointerLockElement)try{document.exitPointerLock();}catch(e){}}
document.addEventListener('pointerlockchange',()=>{
 locked=document.pointerLockElement===$('gl');
 if(!locked)lastUnlockT=now();
 $('lockHint').classList.toggle('on',G.state==='game'&&!locked&&!G.paused&&!G.buying&&!IS_TOUCH);
 if(!locked&&G.state==='game'&&!G.paused&&!G.buying&&!IS_TOUCH&&!M.over)openPause();});
document.addEventListener('pointerlockerror',()=>{
 $('lockHint').classList.toggle('on',G.state==='game'&&!G.paused&&!G.buying&&!IS_TOUCH);});
$('lockHint').addEventListener('click',()=>requestLock());
$('gl').addEventListener('mousedown',e=>{
 ensureAudio();resumeAudio();
 if(G.state!=='game'||G.paused||G.buying)return;
 if(!IS_TOUCH&&!locked){requestLock();return;}
 if(e.button===0){fireHeld=true;firePressed=true;}
 if(e.button===2)adsHeld=true;});
addEventListener('mouseup',e=>{
 if(e.button===0){
  if(fireHeld&&M.mode==='snow'&&G.state==='game'&&!G.paused)releaseSnow();
  fireHeld=false;firePressed=false;}
 if(e.button===2)adsHeld=false;});
addEventListener('mousemove',e=>{
 if(!locked||G.state!=='game'||G.paused||G.buying)return;
 const k=.0022*SAVE.sens;
 P.yaw-=e.movementX*k;P.pitch-=e.movementY*k;
 P.pitch=clamp(P.pitch,-1.5,1.5);
 P.lookDX=e.movementX;P.lookDY=e.movementY;});
addEventListener('contextmenu',e=>{if(G.state==='game')e.preventDefault();});
addEventListener('wheel',e=>{
 if(G.state!=='game'||G.paused||G.buying||M.mode==='snow')return;
 e.preventDefault();
 const order=['glock',P.primary,'knife'].filter(Boolean);
 let i=order.indexOf(P.wep);
 i=(i+(e.deltaY>0?1:-1)+order.length)%order.length;
 switchWeapon(order[i]);},{passive:false});
addEventListener('keydown',e=>{
 ensureAudio();resumeAudio();
 if(e.code==='Tab'){if(G.state==='game'){e.preventDefault();if(!G.paused)showSb();}return;}
 if(e.code==='Escape'){
  if(G.buying){closeBuy();return;}
  if(now()-lastUnlockT<300)return;
  if(G.state==='game'){if(G.paused)closePause();else if(!locked)openPause();}
  return;}
 if(G.buying){
  if(e.code==='KeyB'){closeBuy();return;}
  if(e.code==='Digit1'){tryBuy('mp7');return;}
  if(e.code==='Digit2'){tryBuy('akr');return;}
  if(e.code==='Digit3'){tryBuy('armor');return;}
  return;}
 if(e.code==='KeyB'){if(G.state==='game'&&!G.paused&&canShop())openBuy();return;}
 keys[e.code]=true;
 if(G.state!=='game'||G.paused)return;
 if(e.code==='KeyR')startReload();
 if(e.code==='KeyC'&&!P.dead){P.crouch=!P.crouch;SFX.gear(.7);}
 if(e.code==='KeyT'&&M.mode!=='snow'&&P.inspectT<=0&&P.reloadT<=0&&!P.dead&&P.actT<=0){P.inspectT=2.4;$('inspectTag').classList.add('on');SFX.gear(.5);}
 if(e.code==='Digit1')switchWeapon('glock');
 if(e.code==='Digit2'&&P.primary)switchWeapon(P.primary);
 if(e.code==='Digit3')switchWeapon('knife');});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Tab')hideSb();});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&G.state==='game'&&!G.paused)openPause();
 flushSave();});
function bindTouch(){
 const joy=$('joyZone'),base=$('joyBase'),nub=$('joyNub'),look=$('lookZone');
 let joyId=null,lookId=null,jc={x:0,y:0},ll={x:0,y:0};
 joy.addEventListener('pointerdown',e=>{
  ensureAudio();resumeAudio();
  if(joyId!==null)return;joyId=e.pointerId;
  const r=joy.getBoundingClientRect();jc={x:e.clientX,y:e.clientY};
  base.style.left=(e.clientX-r.left)+'px';base.style.top=(e.clientY-r.top)+'px';
  base.classList.add('on');joy.setPointerCapture(e.pointerId);e.preventDefault();});
 joy.addEventListener('pointermove',e=>{
  if(e.pointerId!==joyId)return;
  let dx=e.clientX-jc.x,dy=e.clientY-jc.y;
  const d=Math.hypot(dx,dy),max=48;
  if(d>max){dx=dx/d*max;dy=dy/d*max;}
  nub.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
  touchMove.x=dx/max;touchMove.y=dy/max;e.preventDefault();});
 const joyEnd=e=>{if(e.pointerId!==joyId)return;joyId=null;touchMove.x=touchMove.y=0;
  base.classList.remove('on');nub.style.transform='translate(-50%,-50%)';};
 joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
 look.addEventListener('pointerdown',e=>{
  ensureAudio();resumeAudio();
  if(lookId!==null)return;lookId=e.pointerId;ll={x:e.clientX,y:e.clientY};
  look.setPointerCapture(e.pointerId);e.preventDefault();});
 look.addEventListener('pointermove',e=>{
  if(e.pointerId!==lookId||G.state!=='game'||G.paused||G.buying)return;
  const k=.0042*SAVE.sens;
  P.yaw-=(e.clientX-ll.x)*k;P.pitch-=(e.clientY-ll.y)*k;
  P.pitch=clamp(P.pitch,-1.5,1.5);
  ll={x:e.clientX,y:e.clientY};e.preventDefault();});
 const lookEnd=e=>{if(e.pointerId===lookId)lookId=null;};
 look.addEventListener('pointerup',lookEnd);look.addEventListener('pointercancel',lookEnd);
 const hold=(id,down,up)=>{const el=$(id);
  el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ensureAudio();resumeAudio();el.setPointerCapture(e.pointerId);down();});
  el.addEventListener('pointerup',e=>{e.preventDefault();if(up)up();});
  el.addEventListener('pointercancel',()=>{if(up)up();});};
 hold('tFire',()=>{fireHeld=true;firePressed=true;},()=>{
  if(M.mode==='snow'&&G.state==='game'&&!G.paused)releaseSnow();
  fireHeld=false;firePressed=false;});
 hold('tJump',()=>{keys.Space=true;},()=>{keys.Space=false;});
 hold('tReload',()=>startReload());
 hold('tAction',()=>{keys.KeyE=true;},()=>{keys.KeyE=false;});
 hold('tBuy',()=>{if(G.buying)closeBuy();else if(canShop())openBuy();});
 hold('tCrouch',()=>{if(!P.dead){P.crouch=!P.crouch;$('tCrouch').classList.toggle('act',P.crouch);SFX.gear(.7);}});
 hold('tAds',()=>{adsHeld=!adsHeld;$('tAds').classList.toggle('act',adsHeld);});
 hold('tSlotG',()=>switchWeapon('glock'));
 hold('tSlotP',()=>{if(P.primary)switchWeapon(P.primary);});
 hold('tSlotK',()=>switchWeapon('knife'));
}

/* ===== UI BIND ===== */
function bindUI(){
 $('agentName').value=SAVE.name||randName();
 SAVE.name=$('agentName').value;markSave();
 $('diceBtn').addEventListener('click',()=>{$('agentName').value=randName();SAVE.name=$('agentName').value;markSave();SFX.click();flushSave();});
 $('identOk').addEventListener('click',()=>{
  SAVE.name=($('agentName').value.trim()||'АГЕНТ').toUpperCase().slice(0,16);
  $('agentName').value=SAVE.name;markSave();flushSave();SFX.buy();toast('Позывной подтверждён: '+SAVE.name);});
 $('agentName').addEventListener('change',()=>{SAVE.name=($('agentName').value.trim()||'АГЕНТ').toUpperCase().slice(0,16);$('agentName').value=SAVE.name;markSave();flushSave();});
 const setMode=m=>{SAVE.mode=m;markSave();
  if(m==='snow'){SAVE.map='snowtale';setMap('snowtale',true);}
  else setMap(SAVE.map,true);
  syncMenuSel();SFX.click();};
 $('modeTdm').addEventListener('click',()=>setMode('tdm'));
 $('modeDuel').addEventListener('click',()=>setMode('duel'));
 $('modeBomb').addEventListener('click',()=>setMode('bomb'));
 $('modeSnow').addEventListener('click',()=>setMode('snow'));
 $('mapPolygon').addEventListener('click',()=>{if(SAVE.mode==='snow')return;SAVE.map='polygon';markSave();setMap('polygon');syncMenuSel();flushSave();});
 $('mapSnow').addEventListener('click',()=>{SAVE.map='snowtale';markSave();setMap('snowtale');syncMenuSel();flushSave();});
 $('sideRed').addEventListener('click',()=>{SAVE.side='red';markSave();syncMenuSel();SFX.click();});
 $('sideBlue').addEventListener('click',()=>{SAVE.side='blue';markSave();syncMenuSel();SFX.click();});
 document.querySelectorAll('#diffSeg button').forEach(b=>b.addEventListener('click',()=>{SAVE.diff=b.dataset.diff;markSave();syncMenuSel();SFX.click();}));
 document.querySelectorAll('#qSeg button,#qSegPause button').forEach(b=>b.addEventListener('click',()=>{
  SAVE.quality=b.dataset.q;markSave();applyQuality();syncMenuSel();SFX.click();flushSave();}));
 ['bRange','pBrightRange'].forEach(id=>{const el=$(id);
  el.addEventListener('input',()=>setBright(el.value,true));
  el.addEventListener('change',()=>{setBright(el.value);flushSave();});});
 $('bReset').addEventListener('click',()=>{setBright(1);flushSave();toast('Яркость сброшена к стандартной');});
 $('startBtn').addEventListener('click',()=>{
  ensureAudio();resumeAudio();
  SAVE.name=($('agentName').value.trim()||'АГЕНТ').toUpperCase().slice(0,16);markSave();
  SFX.fight();startMatch();});
 $('mInvBtn').addEventListener('click',()=>{SFX.click();renderInventory();refreshWallet();$('invModal').classList.add('on');});
 $('mMarketBtn').addEventListener('click',()=>{SFX.click();renderMarket();$('marketModal').classList.add('on');});
 $('invClose').addEventListener('click',()=>{SFX.click();$('invModal').classList.remove('on');});
 $('mkClose').addEventListener('click',()=>{SFX.click();$('marketModal').classList.remove('on');});
 document.querySelectorAll('#invTabs button').forEach(b=>b.addEventListener('click',()=>{invTab=b.dataset.w;SFX.click();renderInventory();}));
 ['mSndBtn','hSndBtn'].forEach(id=>$(id).addEventListener('click',()=>{ensureAudio();resumeAudio();setSound(!SAVE.sound);SFX.click();}));
 $('pSndBtn').addEventListener('click',()=>{ensureAudio();resumeAudio();setSound(!SAVE.sound);SFX.click();});
 $('hPauseBtn').addEventListener('click',()=>{if(G.paused)closePause();else openPause();});
 $('hScoreBtn').addEventListener('click',()=>{if(sbVisible)hideSb();else showSb();});
 $('resumeBtn').addEventListener('click',closePause);
 $('surrenderBtn').addEventListener('click',()=>{$('pauseScreen').classList.remove('on');G.paused=false;
  endMatch(M.side==='red'?'blue':'red','surrender');});
 $('quitBtn').addEventListener('click',()=>{SFX.click();quitToMenu();});
 $('rematchBtn').addEventListener('click',()=>{SFX.fight();startMatch();});
 $('eMenuBtn').addEventListener('click',()=>{SFX.click();quitToMenu();});
 document.querySelectorAll('.buyCard').forEach(c=>{
  const w=c.dataset.buy;
  if(w!=='mp7'&&w!=='akr')c.querySelector('.bcArt').style.background='linear-gradient(135deg,#2f6fd0,#14283f)';
  c.addEventListener('click',()=>tryBuy(w));});
 refreshBuyArts();
 const sr=$('sensRange');sr.value=SAVE.sens;
 const syncSens=()=>{SAVE.sens=parseFloat(sr.value);markSave();
  $('sensVal').textContent=SAVE.sens.toFixed(2);
  sr.style.setProperty('--p',((SAVE.sens-.2)/2.8*100)+'%');};
 sr.addEventListener('input',syncSens);syncSens();
 bindTouch();
 syncSoundBtns();syncMenuSel();refreshMenuStats();refreshWallet();renderMarket();
 addEventListener('pointerdown',()=>{ensureAudio();resumeAudio();},{once:false});
}

/* ===== LOOP ===== */
let lastT=now(),ambTimer=6,gustTimer=12;
function loop(){
 requestAnimationFrame(loop);
 const t=now();
 const dt=Math.min(.05,(t-lastT)/1000);lastT=t;
 if(!THREE_OK)return;
 clockT+=dt;
 if(dustPts&&dustPts.visible){
  const pos=dustPts.geometry.attributes.position.array;
  for(let i=0;i<pos.length/3;i++){
   pos[i*3]=dustBase[i*3]+Math.sin(clockT*.13+i*1.7)*1.4;
   pos[i*3+1]=dustBase[i*3+1]+Math.sin(clockT*.2+i)*.5;
   pos[i*3+2]=dustBase[i*3+2]+Math.cos(clockT*.1+i*2.3)*1.4;}
  dustPts.geometry.attributes.position.needsUpdate=true;}
 if(snowPts&&snowPts.visible){
  const pos=snowPts.geometry.attributes.position.array;
  const storm=M.blizzard>0&&G.state==='game';
  const th=MAP_DEFS.snowtale.theme;
  const spd=storm?2.4:1,wind=storm?4.5:1.1;
  snowPts.material.opacity=storm?Math.min(.78,th.snowOp+.26):th.snowOp;
  snowPts.material.size=storm?th.snowSize+.05:th.snowSize;
  for(let i=0;i<pos.length/3;i++){
   pos[i*3+1]-=snowVel[i*2]*dt*spd;
   pos[i*3]+=Math.sin(clockT*.6+snowVel[i*2+1])*dt*wind;
   if(pos[i*3+1]<0){pos[i*3+1]=16;pos[i*3]=rand(-38,38);pos[i*3+2]=rand(-30,30);}
   if(pos[i*3]>39)pos[i*3]=-39;if(pos[i*3]<-39)pos[i*3]=39;}
  snowPts.geometry.attributes.position.needsUpdate=true;}
 shafts.forEach((s,i)=>{if(s.visible)s.material.opacity=s.userData.baseOp*(.76+.5*Math.sin(clockT*.5+i*2));});
 clouds.forEach((c,i)=>{c.position.x+=dt*(.5+i*.12);if(c.position.x>190)c.position.x=-190;});
 updateShock(dt);updateSmoke(dt);updateCasings(dt);
 if(AC){
  ambTimer-=dt;gustTimer-=dt;
  if(ambTimer<=0){ambTimer=rand(9,22);if(ACTIVE_MAP.id==='snowtale')SFX.creak();else if(Math.random()<.5)SFX.creak();else SFX.bird();}
  if(gustTimer<=0){gustTimer=rand(14,30);if(!(M.blizzard>0))SFX.gust();}}
 if(G.state==='game'){
  const th=ACTIVE_MAP.theme;
  const tN=M.blizzard>0?th.stormNear:th.fogNear,tF=M.blizzard>0?th.stormFar:th.fogFar;
  scene.fog.near=lerp(scene.fog.near,tN,Math.min(1,dt*1.6));
  scene.fog.far=lerp(scene.fog.far,tF,Math.min(1,dt*1.6));
  const fc=new THREE.Color(M.blizzard>0?th.fogStorm:th.fog);
  scene.fog.color.lerp(fc,Math.min(1,dt*1.6));
 }
 if(G.state==='menu'||G.state==='boot'){menuCam(dt);updateFlare();renderFrame();return;}
 if(G.state==='end'){
  camera.rotation.y+=Math.sin(clockT*.3)*.0004;
  updateParts(dt);updateTracers(dt);updateSnowballs(dt);
  updateFlare();renderFrame();return;}
 if(!G.paused){
  simMatch(dt);
  if(G.state!=='game'){renderFrame();return;}
  if(M.phase==='live'||M.phase==='roundEnd')updatePlayer(dt);
  else{P.fireCd=Math.max(0,P.fireCd-dt);P.snowCd=Math.max(0,P.snowCd-dt);}
  if(G.buying&&!canShop())closeBuy();
  M.bots.forEach(b=>{if(M.phase==='live'||M.phase==='roundEnd')updateBot(b,dt);});
  updateParts(dt);updateTracers(dt);updateSnowballs(dt);
  updateViewmodel(dt);updateCamera(dt);hud(dt);}
 updateFlare();renderFrame();
}

/* ===== BOOT ===== */
const bootStart=now();
loadThree().then(()=>{
 try{
  $('bootMsg').textContent='ГЕНЕРАЦИЯ POLYGON…';
  initGL();
  $('bootMsg').textContent='СУМЕРКИ НА SNOWTALE…';
  initParts();initTracers();initDecals();initSmoke();initCasings();initShock();initSnowballs();initBomb();buildViewmodels();initBotAssets();
  P.pos=V3(0,0,24);
  bindUI();applyQuality();
  G.state='menu';
  const wait=Math.max(0,1000-(now()-bootStart));
  setTimeout(()=>{$('bootScreen').classList.remove('on');$('menuScreen').classList.add('on');},wait);
  loop();
 }catch(err){showError();}
}).catch(()=>showError());

/* ===== ВНЕШНИЙ ДОСТУП (для Firebase-интеграции: вход, статистика, слежка, валюта) ===== */
window.SUPGameInternals={
 get save(){return SAVE;},
 get player(){return P;},
 get match(){return M;},
 get game(){return G;},
 get activeMap(){return ACTIVE_MAP;},
 isRunning(){return THREE_OK;},
 setPlayerName(n){SAVE.name=String(n||'').toUpperCase().slice(0,16);const el=$('agentName');if(el)el.value=SAVE.name;markSave();},
 setSilver(n){SAVE.silver=Math.max(0,Math.round(n||0));markSave();try{refreshWallet();}catch(e){}},
 addSilver(n){SAVE.silver=Math.max(0,SAVE.silver+Math.round(n||0));markSave();try{refreshWallet();}catch(e){}}
};
})();