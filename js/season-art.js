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
function scene(m){
 switch(m){
 case 1:return float(burst(252,99,.89,gold)+burst(391,103,.49,'#9cc9ff')+burst(111,121,.41,ivory),'glow')+many(12,i=>at(47+i*35,237,1,path(`M0 0V-${28+i*37%56}H31V0`,i%2?'#234871':ink)+path('M5-24H8V-18H5M16-24H19V-18H16M16-14H19V-8H16',gold)))+ribbon(239,ink,.91)+float(at(252,98,.83,star));
 case 2:return line('M47 174C49 89 450 30 452 97C454 162 73 249 47 174',gold,2,.75)+line('M80 62C173 125 263 220 432 171',ivory,1,.57)+heart(132,135,.54,-20,'#fda7a9')+heart(387,86,.57,22,'#ff867c')+float(heart(259,117,1.32,-6,'#ff6979'))+at(341,174,.6,star);
 case 3:return halo(262,123,76,mint)+line('M188 230Q180 152 245 68M232 224Q226 165 351 106',mint,4)+leaf(170,229,1.3,-51)+leaf(211,213,1.04,-25,teal)+leaf(256,209,1.43,66)+leaf(314,152,1.29,29,teal)+leaf(242,116,.78,24)+float(bloom(201,100,.99,ivory,'#ffe599',6))+bloom(317,157,.73,'#ff9681','#ffd4ae')+ribbon(241,'#155d55',.75);
 case 4:return cloud(323,70,.87,'#adbde6')+float(cloud(205,91,1.08,'#e6f3ff'))+float(many(14,i=>at(98+i*23,115+i*47%78,.58+i%3*.1,path('M0-11Q-15 9 0 10Q14 9 0-11','#a7deff'),18)),'rain')+at(300,151,.94,line('M0-66V57C0 79-25 75-22 59',gold,5)+path('M-104 0Q-77-104 0-62Q80-94 104 0Q79-18 51 0Q25-18 0 0Q-25-18-51 0Q-78-18-104 0',coral)+path('M-51 0Q-45-53 0-62Q44-56 51 0Q25-18 0 0Q-25-18-51 0',gold),13);
 case 5:return leaf(224,150,1.38,-62)+leaf(275,124,1.13,52)+leaf(282,170,1.23,71,teal)+leaf(246,149,1.39,-14,teal)+path('M168 114L238 230H278L354 108L250 145Z','#f0be89')+path('M168 114L276 230H238Z',ivory)+line('M218 194H296',coral,8)+float(bloom(179,101,.81,'#f9a7bc','#f85a77',9)+bloom(271,71,.88,'#ffb491','#ff775c',10)+bloom(323,123,.7,ivory,'#ffcbb2',5)+bloom(232,131,.66,'#ffdba0','#fff4d6',8));
 case 6:return line('M24 0Q268 167 473-7',gold,1.6)+float(many(11,i=>dot(58+37*i,23+59*Math.sin(i*Math.PI/10),4.2,i%2?gold:ivory)),'glow')+lantern(104,112,.62,'#ffa359')+lantern(393,98,.72,'#ed8a54')+float(lantern(232,126,1.11,'#ffa33f')+lantern(326,153,.54,'#ff7049'));
 case 7:return halo(307,105,75)+dot(307,105,68,'#ffca5a')+path('M0 143H500V245H0Z','#2bacc8')+many(7,i=>line(`M${250+i*9} ${150+i*7}h${95-i*10}`,ivory,3,.72))+path('M18 210Q209 144 363 221L500 245H0Z','#ffda93')+line('M143 207Q147 131 207 80','#764647',12)+many(6,i=>at(209,83,i%2?.94:1.15,path('M0 0Q-34-38 9-82Q21-58 9-42L3-44L12-35Z',i%2?mint:teal),-125+i*49))+float(at(372,176,.67,path('M-54 0H54L39 15H-33Z',ink)+path('M-44-7L0-102V-7Z',ivory)+path('M6-80V-7H47Z',coral)))+ribbon(235,ink,.62);
 case 8:return many(3,i=>line(`M10 ${91+i*37}Q109 ${39+i*67} 214 ${102+i*37}T479 ${32+i*37}`,ivory,1.6,.47))+kite(131,111,.6,-15,'#87d4f6')+kite(395,95,.51,25,'#ff9887')+float(kite(263,76,1.12,20,'#ec6057'));
 case 9:return line('M68 180Q140 232 223 145Q286 78 438 136',mint,3)+leaf(142,193,.97,-38)+leaf(278,120,.92,62)+leaf(367,116,.77,30)+bloom(130,155,.7,ivory,'#ffa693',8)+bloom(214,165,.87,'#ff819d','#ffd7c5',5)+bloom(374,116,.55,'#feaf96',ivory)+float(at(280,70,1.06,many(2,i=>'<g transform="scale('+(i?-1:1)+' 1)">'+path('M0 6C-46-75-88-43-52-9L-30 3C-71 40-25 65 0 6','#ffb154')+path('M-4 3L-54-29Q-46 1-4 3M-6 10L-41 21Q-33 43-6 10','#ed5d4c')+'</g>')+line('M0-6V21',ink,5)+line('M-13-23L0-4L15-23',ink,2),-18));
 case 10:return halo(303,94,68)+dot(303,94,62,'#ffe1a4')+float(many(3,i=>at(156+i*81,59+(i%2)*23,.57+i*.22,path('M-32-13Q-14-15-4 0L0-8L5 0Q15-13 32-11Q19-6 20 4Q7 1 0 14Q-8 1-21 4Q-17-5-32-13',ink),15-i*14)))+ribbon(205,'#201839',.88)+squash(153,174,.74,-16)+squash(370,185,.79,13)+squash(255,164,1.4,-3)+ribbon(242,'#201633',.95);
 case 11:return line('M40 170Q197 235 393 47M204 170L148 95M272 134L380 147',gold,3)+leaf(129,191,1.13,-36,gold)+leaf(196,167,1.32,-16,coral)+leaf(273,136,1.56,98,'#cb5b3c')+leaf(318,104,1.12,43,gold)+float(at(258,108,1.28,path('M0 52L-5 20L-36 27L-31 14L-59-12L-43-14L-42-34L-19-22L-25-55L-10-50L0-76L12-50L27-55L19-22L42-34L43-14L60-12L31 14L36 27L4 20L4 52Z','#ff8951')+path('M0-76V20L34 25L29 12L60-12L43-14L42-34L18-20L27-55L12-50Z','#ffc26c')+line('M0 42V-61M-36-15L0 13L38-14M-15-40L0-20L17-40',ivory,1.35),13));
 case 12:return halo(262,96,66)+ribbon(214,'#9fd2c5',.7)+pine(135,207,.66,'#2f8c72')+pine(390,210,.88,'#277c66')+pine(267,218,1.11,'#279b72')+float(at(267,35,.86,star),'glow')+box(178,217,.82,'#ce424a')+box(334,224,1.08,'#e75143')+box(391,220,.62,'#eea052')+ribbon(248,'#e5fff9',.9);
 default:return '';
 }
}
export const signs=['','✴','♥','❧','✧','❀','✦','☀','✧','✿','☾','❧','❄'];
export function landscape(m){
 if(!m)return '';
 return `<svg viewBox="0 0 500 245" fill="none" class="season-scene" aria-hidden="true" focusable="false" color="var(--shine)">${float(glints(12,m),'twinkle')}${scene(m)}</svg>`;
}
export function decoration(m,effect){
 if(effect==='none')return '';
 const symbol={snow:'❄',leaves:'❧',confetti:'◆'}[effect]||signs[m];
 return many(10,i=>`<span style="left:${(i*73+5)%99}%;top:${(i*43+8)%93}%;--n:${12+i%4*4}px;--lag:-${i*1.17}s">${i%3===1?'✦':symbol}</span>`);
}
