// Composición vectorial local. Solo se construye el mes solicitado.
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const at=(x,y,s,body,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${body}</g>`;
const path=(d,c='currentColor',a=1)=>`<path fill="${c}" opacity="${a}" d="${d}"/>`;
const line=(d,c='#fff3cf',w=1,a=1)=>`<path stroke="${c}" stroke-width="${w}" opacity="${a}" stroke-linecap="round" d="${d}"/>`;
const dot=(x,y,r,c='currentColor',o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
const float=(s,cls='drift')=>'<g class="s-'+cls+'">'+s+'</g>';
const ivory='#fff6da',gold='#ffcc74',coral='#ff805e',mint='#9fe5bc',teal='#219b90',ink='#082b45';
const spark=path('M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13');
const glints=(n,seed=0)=>many(n,i=>at(42+(i*89+seed*53)%413,17+(i*57+seed*23)%161,.28+i%4*.19,i%3===0?dot(0,0,2.7):spark));
const star=path('M0-24L7-7L23-7L10 4L14 21L0 12L-14 21L-10 4L-23-7L-7-7Z',gold)+path('M0-24V0L-23-7H-7ZM0 0L14 21L10 4L23-7Z',ivory,.8);
const halo=(x,y,r,c=gold)=>dot(x,y,r*1.52,c,.07)+dot(x,y,r*1.21,c,.1)+dot(x,y,r,c,.19);
const ribbon=(y,c,a)=>path(`M0 ${y} Q95 ${y-59} 233 ${y-12} T500 ${y-54}V245H0Z`,c,a);
const leaf=(x,y,s,angle,c=mint)=>at(x,y,s,path('M0 0Q-37-54 0-94Q49-48 0 0',c)+path('M0 0Q-10-44 0-94Q49-48 0 0',ink,.19)+line('M0-2Q-6-43 0-80',ivory,1.3,.67),angle);
function bloom(x,y,s,c,p,n=7){
 const petal='M0 3C-50-51-1-76 17-51Q35-35 0 3';
 return at(x,y,s,many(n,i=>at(0,0,1,path(petal,c)+path('M0 1Q-15-50 4-59Q44-50 0 1',p,.67),360*i/n))+
 many(n,i=>at(0,0,.57,path(petal,p,.95),360*(i+.5)/n))+dot(0,0,14,gold)+dot(0,0,7,'#b2633c')+many(9,i=>at(0,0,1,dot(0,-11,1.7,ivory),40*i)));
}
function burst(x,y,s,c){
 return at(x,y,s,many(16,i=>at(0,0,i%2?.74:1,line('M0-16Q-6-56 0-77',i%4?c:ivory,2.5)+dot(1,-87,2.8,c)+dot(1,-97,1.4,ivory),i*22.5))+spark);
}
function heart(x,y,s,a,c){
 return at(x,y,s,path('M0 69C-135-20-56-98 0-43C55-99 133-20 0 69',c)+path('M0-43C55-99 133-20 0 69L22-8Z','#a4224c',.53)+path('M0-43L-54-36L-22-8L0 69L22-8Z','#fff2d5',.34)+path('M0-43L-22-8L0 69Z','#f96673')+line('M-53-28Q-39-61-8-38',ivory,3,.85),a);
}
function cloud(x,y,s,c){
 return at(x,y,s,path('M-64 16C-90 16-90-16-63-20Q-53-48-22-38C-7-87 49-67 50-31C87-32 91 16 59 16Z',c)+path('M-61 16Q-47-16-12-7Q23-46 62 16',ink,.09));
}
function lantern(x,y,s,c){
 return at(x,y,s,line('M0-211V-43',gold,1.6)+halo(0,0,41,c)+path('M-14-43H14L34-15L23 30L11 41H-11L-23 30L-34-15Z',c)+path('M0-43L16-16L9 32L0 41L-9 32L-16-16Z',ivory,.87)+line('M-14-43H14M-11 41H11M0 41V65',gold,5)+line('M-29-14H29M-21 29H21',ivory,1.6,.9));
}
function kite(x,y,s,a,c){
 return at(x,y,s,line('M0 62C-23 117 41 112 23 154T52 213',ivory,1.8)+path('M0-57L58-10L0 66L-58-10Z',c)+path('M0-57V-10H58ZM0-10H-58L0 66Z',gold)+path('M0-57L-12-15L0 66L12-15Z',ivory,.46)+line('M0-57V66M-58-10H58',ivory,1.6)+many(3,i=>at([-4,10,26][i],86+i*23,1,path('M-11-7L11 7V-7L-11 7Z',i%2?gold:c),[0,-31,9][i])),a);
}
function squash(x,y,s,tilt){
 const arc='M0-32C-55-50-67 26-18 40Q0 46 18 40C67 26 55-50 0-32Z';
 return at(x,y,s,path('M-5-29Q2-52 0-56L13-52L4-29Z','#8eb388')+path(arc,'#db5829')+'<g transform="scale(.68 1.05)">'+path(arc,'#ff9233')+'</g><g transform="scale(.33 1.13)">'+path(arc,'#ffbc45')+'</g>'+path('M-30 1L-20-17L-9 2ZM10 2L23-15L30 1ZM-29 11L-16 17L-11 12L0 21L11 12L16 17L29 11Q0 48-29 11','#442142'),tilt);
}
function pine(x,y,s,c){
 return at(x,y,s,path('M-5 0H5V-22H-5',ink)+many(4,i=>at(0,-14-i*31,1-i*.16,path('M0-71L-62 0Q0 15 62 0Z',c)+path('M0-71V7Q34 8 62 0Z',ink,.21)+line('M-53-8Q-28 8 34-31',gold,2.3)+many(5,j=>dot(-42+j*18,[-4,-5,-10,-18,-27][j],3.6,j%2?ivory:coral)))));
}
function box(x,y,s,c){
 return at(x,y,s,path('M-34-45H34V0H-34Z',c)+path('M0-45H34V0H0Z',ink,.24)+path('M-38-55H38V-40H-38Z',ivory)+line('M0 0V-55',gold,10)+line('M0-56C-47-58-24-93 0-56C18-95 44-56 0-56',gold,5));
}
// Cada paisaje usa una paleta de cielo, horizonte, ladera y primer plano.
const skies=[
 ['#132754','#996b9f','#533e75','#201f4a'],['#762e61','#ffa28a','#a54865','#572647'],
 ['#256a79','#f4d696','#549782','#135d58'],['#44528a','#a2ced7','#5f709b','#343c6e'],
 ['#752e53','#ffbc98','#bf6873','#632d52'],['#11395d','#69b2a5','#286879','#163756'],
 ['#145394','#ffce70','#397279','#183c66'],['#1a78ab','#a1e5ec','#239ba4','#105573'],
 ['#753357','#f7aa90','#a55672','#53284c'],['#291d55','#f59670','#71496f','#211b45'],
 ['#5b364c','#ffba61','#ab5541','#502e41'],['#0b3854','#73c3b0','#3d8685','#124458']
];
const bat=path('M-37-12Q-13-17-5 0L-3-8L0-4L5-9L6 0Q21-17 37-9Q23-9 23 6Q9 2 0 17Q-8 3-23 6Q-23-9-37-12','#18142f');
const wings= many(2,i=>'<g transform="scale('+(i?-1:1)+' 1)">'+
 path('M0 4C-51-73-94-37-53-6L-35 2C-65 50-18 61 0 4',ink)+
 path('M-5 1Q-42-42-60-32Q-57-1-5 1M-5 6L-33 9Q-50 52-5 6',gold)+
 path('M-5 2L-48-19Q-45 0-5 2M-8 10L-30 17L-29 28Z',coral)+dot(-55,-26,3,ivory)+dot(-31,27,2,ivory)+'</g>')+
 line('M-16-22Q-3-19 0 0Q6-22 17-20',ink,2)+line('M0-3V22',ink,6);
function garland(y,bend){
 return line(`M0 ${y}Q250 ${y+2*bend} 500 ${y}`,'#51393b',2)+float(many(17,i=>{
  const t=(i+.5)/17,x=500*t,h=y+4*bend*t*(1-t);
  return line(`M${x} ${h}v6`,ink,1.5)+halo(x,h+9,6)+dot(x,h+9,3.8,i%2?ivory:gold);
 }),'glow');
}
function backdrop(m){
 const [,,ridge,dark]=skies[m-1],winter=m===12;
 const sunX=[0,380,150,316,142,343,331,350,370,155,324,328,196][m];
 const sunY=m===10?95:126;
 const hills=path('M0 156L48 124L81 141L127 105L186 152L212 136L278 159L351 114L372 127L410 92L500 147V245H0Z',ridge,.68)+
 path('M0 172L73 146L136 171L203 140L257 175L349 148L385 163L468 121L500 146V245H0Z',ridge)+
 path('M0 175Q110 136 243 195Q343 139 500 166V245H0Z',dark,.69);
 const water=path('M0 182H500V245H0Z',ivory,.12)+many(6,i=>line(`M${sunX-i*5-12} ${187+i*7}h${27+i*9}`,ivory,2,.5));
 const forest=many(14,i=>at(i<7?8+i*18:376+(i-7)*20,213,.35+(i*7%11)/22,path('M0-110L-25-55H-15L-41-12H-24L-49 11H49L24-12H41L15-55H25Z',dark)));
 return halo(sunX,sunY,62)+dot(sunX,sunY,m===10?61:49,'#fff0be',.92)+
 float(glints(16,m),'twinkle')+hills+water+forest+
 path('M0 191Q112 177 262 228Q427 180 500 204V245H0Z',winter?'#93d1c8':dark)+
 path('M0 225Q164 197 314 229Q410 242 500 213V245H0Z',winter?'#e2f4f6':ridge,.94);
}
const meadow=(c,p)=>many(7,i=>{const x=[65,114,180,226,304,370,431][i],s=[.34,.57,.41,.27,.43,.56,.28][i];
 return leaf(x,250,.62,-39,mint)+leaf(x+14,250,.71,31,teal)+bloom(x,223-(i%2)*18,s,i%2?c:ivory,p,6);
});
const pennants=()=>line('M0 5Q250 108 500 5',ivory,1.6)+many(15,i=>{
 const t=(i+.5)/15;
 return at(t*500,5+206*t*(1-t),1,path('M-12 0H12L0 26Z',['#ffce19','#1658ba','#df3744'][i%3]),22-44*t);
});
function scene(m){
 switch(m){
 case 1:return float(burst(129,90,.78,gold)+burst(360,73,.61,'#7dfff4'),'burst')+
   float(burst(254,104,1.04,'#ffa386'),'twinkle')+many(15,i=>at(65+26*i,184,1,path(`M-11 0v-${22+i*17%40}h22V0Z`,'#172449')+line('M-4-18v4M4-18v4M-4-9v3',gold,3)));
 case 2:return float(heart(156,79,.48,-19,'#ffb99a')+heart(340,87,.55,17,'#ff879d'))+
   path('M154 124L248 68L349 124V218H154Z','#ecb27e')+float(heart(250,104,.97,0,'#fd4463'))+
   path('M154 124L248 180L349 124V218H154Z',ivory)+path('M154 218L248 159L349 218Z','#ffcf9c')+heart(248,173,.19,0,'#cf2d53');
 case 3:return line('M146 247Q163 150 302 90M340 250Q299 184 221 84',mint,4)+
   leaf(178,200,1.5,-47)+leaf(293,175,1.35,42,teal)+leaf(265,188,1.8,-4)+
   float(bloom(189,88,.89,ivory,'#ffd070',8)+bloom(301,111,1,'#ff9479','#fb6758',6))+meadow('#ffe09a','#ff9569');
 case 4:return cloud(134,55,.6,'#c2ddeb')+cloud(375,44,.78,'#e7ebfa')+
   float(many(30,i=>line(`M${26+i*47%460} ${12+i*83%153}l-4 11`,'#eaf6ff',2,.73)),'rain')+
   at(251,118,1.05,line('M0-87V69Q0 100-23 90Q-30 87-29 75',ivory,6)+
   path('M-117 0Q-99-76 0-76Q98-76 117 0Q89-17 58 0Q29-17 0 0Q-29-17-58 0Q-87-17-117 0','#f86153')+
   path('M-58 0Q-50-64 0-76Q50-64 58 0Q27-17 0 0Q-29-17-58 0',gold),-12)+meadow('#fa9377',gold);
 case 5:return leaf(192,178,1.6,-41)+leaf(272,146,1.6,61)+leaf(240,140,1.3,18,teal)+
   at(250,160,1,path('M-65-15H65L42 68H-42Z','#ffcf87')+path('M-65-15H65L49 10H-49Z',ivory)+heart(0,31,.24,0,'#be3d54'))+
   float(bloom(164,119,.74,'#fad99d',ivory)+bloom(238,68,.93,'#ff97a9','#ef5568',9)+bloom(324,99,.83,ivory,'#ffbe9a')+bloom(249,127,.6,'#fcc794',gold));
 case 6:return garland(0,41)+float(lantern(119,94,.63,'#ee9361')+lantern(366,103,.84,'#ff7551'))+
   lantern(250,121,1.3,'#ffad4f')+float(many(22,i=>dot(23+i*71%444,105+i*29%114,2,ivory)),'glow');
 case 7:return pennants()+line('M167 222V59',ivory,5)+dot(167,59,6,gold)+
   path('M170 67C238 29 274 105 359 65V162C273 202 238 126 170 164Z','#ffd121')+
   path('M170 116C238 78 274 154 359 114V162C273 202 238 126 170 164Z','#124db1')+
   path('M170 140C238 102 274 178 359 138V162C273 202 238 126 170 164Z','#ed3047')+
   path('M214 57Q255 58 288 76V173Q253 157 214 154Z',ivory,.14)+leaf(146,249,1,-54)+leaf(365,245,.91,53);
 case 8:return cloud(147,119,.57,ivory)+cloud(359,76,.69,ivory)+
   many(3,i=>line(`M0 ${76+i*27}Q91 ${26+i*50} 221 ${107+i*25}T500 ${37+i*28}`,ivory,1.5,.6))+
   kite(135,71,.6,-17,'#1075cf')+kite(385,113,.59,29,'#8d449a')+float(kite(243,87,1.13,18,'#ec4748'));
 case 9:return meadow('#ff8e8a','#f56e8a')+bloom(137,151,.59,'#ffbfb8','#ff9591')+bloom(351,174,.73,ivory,'#fdb59d')+
   float(at(242,96,1.29,wings,-19),'flutter')+float(at(364,55,.43,wings,18));
 case 10:return float(at(176,83,.85,bat,14)+at(338,58,.59,bat,-14)+at(275,103,.5,bat,9),'flutter')+
   garland(-22,43)+squash(150,182,.87,-16)+squash(349,185,.82,12)+squash(252,166,1.43,2);
 case 11:return garland(-8,46)+line('M66 232Q218 164 398 63M206 169L135 93M285 128L348 164',gold,4)+
   leaf(152,192,1.18,-58,gold)+leaf(218,160,1.36,-27,coral)+leaf(281,139,1.26,84,'#d97931')+
   leaf(323,107,.94,36,gold)+float(leaf(252,199,.96,19,'#ff9f45')+leaf(398,190,.59,52,coral),'rain')+
   float(many(13,i=>dot(78+i*29,60+i*61%129,i%2?2:3,ivory)),'glow');
 case 12:return garland(-16,42)+pine(137,207,.72,'#287066')+pine(362,198,.58,'#19645b')+
   pine(251,223,1.2,'#1b936a')+float(at(251,47,1,star),'glow')+
   box(174,227,.78,'#ce3742')+box(324,218,.95,'#dc5342')+box(368,228,.57,'#efa741')+
   float(many(38,i=>dot(9+i*113%488,8+i*67%216,1+i%3*.65,'white',.92)),'rain');
 default:return '';
 }
}
export const signs=['','✴','♥','❧','✧','❀','✦','☀','✧','✿','☾','❧','❄'];
let instance=0;
export function landscape(m){
 if(!skies[m-1])return '';
 const [top,bottom]=skies[m-1],id='s-sky-'+(++instance);
 return `<svg viewBox="0 0 500 245" class="season-scene" aria-hidden="true" focusable="false" fill="none" color="var(--shine)"><defs><linearGradient id="${id}" x2=".18" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="500" height="245" fill="url(#${id})"/>${backdrop(m)}${scene(m)}</svg>`;
}
export function decoration(m,effect){
 if(effect==='none')return '';
 const motif=['',spark,heart(0,0,.19,12,'#fd8094'),path('M0-16Q-26-3 0 16Q26-3 0-16',mint),line('M-2 8L3-9','#bbe4ff',2),path('M-11-10Q18-14 5 13Q-9 12-11-10','#ffacba'),dot(0,0,7,gold),path('M-12-9H12V0H-12Z','#fcca21')+path('M-12 0H12V5H-12Z','#2270df')+path('M-12 5H12V10H-12Z','#e74648'),at(0,-7,.16,path('M0-57L58-10L0 66L-58-10Z',coral)+line('M0 60Q-10 80 22 120',ivory,7)),at(0,0,.23,wings),at(0,0,.42,bat),leaf(0,11,.27,37,gold),spark][m];
 const snow=many(3,i=>at(0,0,1,line('M0-14V14M-5-10L0-6L5-10M-5 10L0 6L5 10','white',1.8),i*60));
 const symbol=effect==='snow'?snow:effect==='confetti'?path('M-4-9H4V9H-4Z',gold):effect==='leaves'&&m!==10?leaf(0,11,.27,37,gold):motif;
 return many(10,i=>`<span style="left:${(i*73+4)%97}%;top:${(i*43+10)%86}%;--n:${14+i%4*4}px;--lag:-${i*1.17}s"><svg viewBox="-18 -18 36 36" aria-hidden="true">${i%4===2?spark:symbol}</svg></span>`);
}
