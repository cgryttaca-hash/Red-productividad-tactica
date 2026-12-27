// Composición vectorial local. Solo se construye el mes solicitado.
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const at=(x,y,s,body,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${body}</g>`;
const path=(d,c='currentColor',a=1)=>`<path fill="${c}" opacity="${a}" d="${d}"/>`;
const line=(d,c='#fff3cf',w=1,a=1)=>`<path stroke="${c}" stroke-width="${w}" opacity="${a}" stroke-linecap="round" d="${d}"/>`;
const dot=(x,y,r,c='currentColor',o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
const float=(s,cls='drift')=>'<g class="s-'+cls+'">'+s+'</g>';
const ivory='#fff6da',gold='#ffcc74',coral='#ff805e',mint='#94b469',ink='#082b45';
const spark=path('M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13');
const glints=(n,seed=0)=>many(n,i=>at(42+(i*89+seed*53)%413,17+(i*57+seed*23)%161,.28+i%4*.19,i%3===0?dot(0,0,2.7):spark));
const star=path('M0-24L7-7L23-7L10 4L14 21L0 12L-14 21L-10 4L-23-7L-7-7Z',gold)+path('M0-24V0L-23-7H-7ZM0 0L14 21L10 4L23-7Z',ivory,.8);
const halo=(x,y,r,c=gold)=>dot(x,y,r*1.52,c,.07)+dot(x,y,r*1.21,c,.1)+dot(x,y,r,c,.19);
const leaf=(x,y,s,angle,c=mint)=>at(x,y,s,path('M0 0Q-37-54 0-94Q49-48 0 0',c)+path('M0 0Q-10-44 0-94Q49-48 0 0',ink,.19)+line('M0-2Q-6-43 0-80',ivory,1.3,.67),angle);
function burst(x,y,s,c){
 return at(x,y,s,many(16,i=>at(0,0,i%2?.74:1,line('M0-16Q-6-56 0-77',i%4?c:ivory,2.5)+dot(1,-87,2.8,c)+dot(1,-97,1.4,ivory),i*22.5))+spark);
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
 return at(x,y,s,path('M-5 0H5V-22H-5',ink)+many(4,i=>at(0,-14-i*31,1-i*.16,path('M0-71L-62 0Q0 15 62 0Z',c)+path('M0-71V7Q34 8 62 0Z',ink,.21)+line('M-53-8Q-28 8 34-31',gold,2.3)+many(5,j=>dot(-42+j*18,[-4,-5,-10,-18,-27][j],3.6,j%2?ivory:gold)))));
}
function box(x,y,s,c){
 return at(x,y,s,path('M-34-45H34V0H-34Z',c)+path('M0-45H34V0H0Z',ink,.24)+path('M-38-55H38V-40H-38Z',ivory)+line('M0 0V-55',gold,10)+line('M0-56C-47-58-24-93 0-56C18-95 44-56 0-56',gold,5));
}
const bat=path('M-37-12Q-13-17-5 0L-3-8L0-4L5-9L6 0Q21-17 37-9Q23-9 23 6Q9 2 0 17Q-8 3-23 6Q-23-9-37-12','#18142f');

const skies=[
 ['#081b39','#234773','#e0a963'],['#113747','#733a38','#ba603e'],['#3e705c','#edce8a','#fff4cd'],
 ['#365976','#83adba','#cad3b3'],['#ad5436','#f6ba68','#ffedc0'],['#06253b','#095261','#e0a157'],
 ['#245c81','#76b4c4','#fff5bc'],['#1179ad','#67bddd','#e7efe4'],['#062b41','#116066','#155563'],
 ['#0c193b','#4e3868','#d77737'],['#434f5b','#d0894b','#ffe09a'],['#081933','#165265','#739e9e']
];
const band=(d,c,o)=>path(d+'V245H0Z',c,o);
const light=(x,y,r,id)=>dot(x,y,r,'url(#'+id+'-light)');
const shine=(x,y,s)=>at(x,y,s,spark);
const disc=(x,y,r,id)=>light(x,y,r*3.2,id)+dot(x,y,r,ivory);
const dust=(seed)=>float(glints(23,seed),'twinkle');
const pennant=['#ffcf39','#194a97','#d83836'];
const fir=(x,y,s,c)=>at(x,y,s,path('M-3 0V-12H-35L-17-34H-28L-11-58H-18L0-96L18-58H11L28-34H17L35-12H3V0Z',c));
const confetti=(n)=>many(n,i=>at(31+i*93%449,25+i*137%187,.8,path('M-3-8H3V7H-3Z',[gold,'#db8351',ivory,'#69c1b8'][i%4]),i*39));
const festoon=(y,depth,id)=>line(`M0 ${y}Q250 ${y+depth*2} 500 ${y}`,'#08283d',2)+float(many(17,i=>{
 const x=i*30+10,h=y+4*depth*x/500*(1-x/500);
 return line(`M${x} ${h}v7`,ink,2)+light(x,h+9,14,id)+dot(x,h+9,3.4,ivory);
}),'glow');
const arc=(d,c,w,o=1)=>line(d,c,w,o);
function january(id){
 const city=many(22,i=>{
  const h=31+(i*31)%51+(i===10?31:0);
  return at(i*24,185,1,path(`M0 0v-${h}h22v${h}Z`,i%3?'#112944':'#182f52')+
   (i%4?'':line(`M11 -${h}v-15`,ink,2)+dot(11,-h-16,1.5,gold))+
   path(many(Math.floor(h/9),j=>`M${3+(j+i)%3*6} -${j*9+5}h3v-4h-3z`),i%2?ivory:gold,.87));
 });
 return light(260,159,192,id)+dust(1)+float(burst(140,80,.65,gold)+burst(377,63,.4,ivory),'burst')+
  float(burst(281,63,.62,'#ffb953'),'twinkle')+city+band('M0 182H500','#0b2941')+
  many(27,i=>line(`M${i*43%482} ${190+i*23%50}h${9+i%6*3}`,i%4?'#5094a6':gold,2,.54))+
  path('M0 159Q120 218 250 165Q380 214 500 157V166Q380 223 250 174Q120 227 0 168Z','#091831')+
  line('M0 159Q120 218 250 165Q380 214 500 157',gold,2);
}
function february(id){
 const link=(c,d)=>arc('M-28-37H28A37 37 0 0 1 28 37H-28A37 37 0 0 1-28-37',c,22)+arc('M-34-43H28A43 43 0 0 1 71 0',d,3);
 return path('M0 0H217L0 217Z','#12313e')+path('M500 245H185L500-70Z','#682c35')+
  many(7,i=>line(`M${i*24-100} 245l260-260M${275+i*24} 245l260-260`,'#fac98f',1,.29))+
  light(240,115,160,id)+at(250,122,1.11,at(-43,0,1,link('#e08752','#ffcf8a'))+at(43,0,1,link('#ffcb80',ivory))+
  arc('M-14-37A37 37 0 0 1 22 0','#e08752',22)+arc('M-14-43A43 43 0 0 1 28 0','#ffcf8a',3),-33)+
  float(confetti(14),'glow')+dust(2);
}
function march(id){
 return disc(273,101,42,id)+float(light(273,98,111,id),'glow')+
  band('M0 157L112 47L187 124L225 102L294 146L368 60L500 149','#709268')+
  path('M112 47L187 124L145 102L124 113L107 78L63 97Z M368 60L344 117L324 106L294 146Z','#c7c778')+
  band('M0 99Q62 74 193 154Q320 210 500 98','#456e45')+
  band('M0 233Q133 154 269 159T500 118','#9faa55')+
  path('M213 245Q366 205 263 186Q208 176 302 159Q241 176 283 180Q409 202 310 245Z','#eedb98')+
  path('M0 136Q89 165 174 245H0ZM500 131Q441 193 361 245H500Z','#164d40')+
  float(many(10,i=>leaf(i%2?440+i*5:80-i*6,256,.6+i%4*.15,i%2?-i*7:i*8,['#567936','#7f9d47','#abc068'][i%3])),'flutter');
}
function april(){
 return band('M0 175L96 72L180 149L222 112L294 167L392 74L500 136','#507681')+
  cloud(58,65,.87,'#aec8cb')+cloud(415,38,1.11,'#c8d9dd')+cloud(347,63,.5,'#94b6c2')+
  band('M0 136Q120 212 251 168T500 139','#27656b')+
  band('M0 180Q96 170 207 208T500 181','#154648')+
  float(many(52,i=>line(`M${i*71%502} ${i*103%210}l-5 13`,'#d0edfa',1.5,.62)),'rain')+
  at(250,128,1,line('M0-88V65a15 15 0 0 1-30 0',ivory,6)+
   path('M-122 10C-99-100 99-100 122 10Q92-9 60 10Q31-9 0 10Q-29-9-60 10Q-89-9-122 10Z','#dc772e')+
   path('M-60 10Q-51-72 0-72Q-12-56 0 10Q-29-9-60 10ZM0-72Q51-72 60 10Q31-9 0 10Z','#ffcb58')+
   line('M-120 5C-90-96 90-96 120 5','#ffdc8f',3),-14)+
  many(6,i=>at(i*96+10,208+i%3*10,1,line('M-23 0q23 4 46 0q-23-4-46 0','#76b7b6',1.3)));
}
function may(id){
 const laurel=many(2,i=>'<g transform="scale('+(i?-1:1)+' 1)">'+line('M-6 80Q-86 61-79-35',gold,3)+
  many(6,j=>leaf(-19-j*22+j*j*2.1,77-j*11-j*j*1.7,.33,-90+j*14,ivory))+'</g>');
 return light(250,102,215,id)+many(17,i=>at(250,101,1,path('M0 0L-17-205H17Z',ivory,.1),i*21.18))+
  band('M0 96Q107 75 219 184Q332 218 500 83','#be713b')+
  band('M0 200Q125 127 240 187T500 119','#995132')+band('M0 166Q95 185 171 230Q322 263 500 157','#673b2c')+
  at(250,111,1,path('M-44 20L-65 96L-33 83L-12 104L0 38L12 104L33 83L65 96L44 20Z','#873a24')+
  dot(0,0,60,'#b26127')+dot(0,0,56,'#ffdc8c')+dot(0,0,49,'#b06c2c')+dot(0,0,45,'#995426')+
  at(0,0,1.47,star)+laurel)+float(glints(22,4),'drift');
}
function june(id){
 return dust(6)+light(250,152,180,id)+band('M0 108Q103 176 227 159T500 100','#12505a')+
  band('M0 137L119 172L238 163L355 176L500 123','#0d3948')+
  band('M0 176H500','#082e40')+
  many(35,i=>line(`M${[100,220,347][i%3]+i*29%50} ${179+i*17%66}h${8+i%7*4}`,i%2?'#269aac':gold,2,.73))+
  festoon(-20,55,id)+float(lantern(123,79,.61,'#cc692e')+lantern(364,66,.63,'#f99637'),'drift')+
  lantern(247,104,1.14,'#ee9635')+float(light(247,104,78,id),'glow');
}
function july(id){
 const palm=(x,y,s)=>at(x,y,s,line('M0 0Q11-71 0-158','#143f40',5)+many(9,i=>at(0,-158,1,path('M0 0Q-37-10-39 29Q-27 9 0 0',i%2?'#143f40':'#296451'),15+i*33)));
 return disc(371,96,27,id)+band('M0 139L82 59L170 150L239 101L311 161L428 69L500 149','#4a887c')+
  band('M0 137Q110 212 233 159Q351 108 500 152','#86a651')+path('M0 144Q162 146 272 245H0ZM500 163Q386 149 258 245H500Z','#236857')+
  band('M0 185Q261 253 500 181','#0d4c47')+palm(78,223,.73)+palm(417,219,.93)+palm(382,214,.52)+
  line('M164 211V58',ivory,5)+dot(164,55,6,gold)+
  at(165,68,1,path('M0 0C57-41 123 38 187-4V103C125 145 57 66 0 107Z',pennant[2])+
   path('M0 0C57-41 123 38 187-4V76C125 118 57 39 0 80Z',pennant[1])+
   path('M0 0C57-41 123 38 187-4V49C125 91 57 12 0 53Z',pennant[0])+
   path('M65-4Q100 5 126 8V115L65 103Z',ink,.1))+
  float(line('M0-15Q250 52 500-15',ivory)+many(21,i=>at(i*24,18-((i-10)**2)*.33,1,path('M-10 0H10L0 18Z',pennant[i%3]),14-i*1.4)),'flutter');
}
function august(){
 return cloud(52,101,.7,'#f2fbf8')+cloud(431,71,.59,'#e4f1f1')+
  many(3,i=>line(`M0 ${68+i*22}C185 ${9+i*35} 291 ${258+i*6} 500 ${45+i*25}`,'white',1.7,.6))+
  band('M0 195L97 123L160 176L219 128L350 207L420 119L500 167','#438fa3')+
  band('M0 175Q166 216 300 187T500 155','#24687b')+band('M0 224Q120 175 247 219T500 194','#15495f')+
  float(kite(122,76,.46,-32,'#135981')+kite(378,111,.57,20,'#2b6780'),'drift')+
  float(kite(236,86,1.19,21,'#ec683d'),'flutter')+shine(169,48,.63);
}
function september(id){
 const hoop=(x,y,r,c)=>dot(x,y,r,c,.09)+`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="9"/>`;
 return many(7,i=>line(`M-55 ${98+i*23}Q245 ${320-i*13} 555 ${94+i*23}`,'#9ad1c1',1,.3))+
  light(255,128,180,id)+festoon(-30,65,id)+festoon(-9,28,id)+
  hoop(216,139,63,'#e29052')+hoop(287,139,63,'#feca73')+
  line('M207 76A63 63 0 0 1 270 106','#e29052',9)+
  float(shine(252,139,1.6)+shine(314,111,.6)+shine(185,167,.54),'glow')+
  float(confetti(20),'drift')+dust(7);
}
function october(id){
 return disc(312,90,63,id)+dot(336,65,10,'#db9f69',.17)+dot(328,83,6,'#db9f69',.17)+dust(10)+
  path('M-5 80Q56 89 173 64Q110 89 151 95H-5M500 108H326L398 93L500 88Z','#785878',.5)+
  band('M0 130Q83 98 181 167Q308 197 500 125','#362747')+
  many(12,i=>fir(i*46,207,.48+i*5%7*.09,'#1a1937'))+band('M0 171Q182 223 500 159','#14162e')+
  float(at(206,66,.87,bat,22)+at(326,81,.56,bat,-15)+at(134,111,.37,bat,9),'flutter')+
  float(light(250,181,112,id),'glow')+squash(162,178,.71,-13)+squash(343,183,.64,10)+squash(251,155,1.41,6);
}
function november(id){
 const oak=path('M0 39L-11 14L-32 11L-26 2L-49-18L-25-15L-32-39L-12-23L0-59L13-23L33-38L25-15L50-19L27 3L33 11L10 14Z','#d95f29')+
   path('M0-59V36L10 14L33 11L27 3L50-19L25-15L33-38L13-23Z','#eca343')+line('M0 62V-32M0 12L-26-10M0 4L28-17',ivory,2);
 return disc(175,105,48,id)+band('M0 155Q79 97 202 163Q311 78 500 93','#a65b30')+
  band('M0 174Q147 122 257 168T500 121','#733f2a')+
  band('M0 170L188 185L329 175L500 192','#d68536')+
  path('M159 183H193L262 245H78Z',gold,.8)+band('M0 191Q91 219 335 195T500 154','#4b3630')+
  many(3,i=>line(`M8 ${89+i*11}C266 ${225+i*6} 251 ${43+i*17} 496 ${55+i*7}`,ivory,1.5,.67))+
  float(leaf(101,128,.58,-41,gold)+leaf(376,163,.67,53,'#f8ab4a')+at(219,147,.44,oak,-66),'drift')+
  float(at(281,99,1.12,oak,27)+at(399,51,.3,oak,61),'flutter');
}
function december(id){
 return dust(12)+disc(137,93,33,id)+band('M0 129L85 83L193 160L353 91L500 143','#336272')+
  many(14,i=>fir(i*39,200,.68+i*3%5*.1,i%2?'#103c47':'#0c343d'))+band('M0 186Q112 166 232 193T500 164','#a9cfcf')+
  band('M0 224Q173 180 282 207T500 187','#e7f1ec')+
  light(254,116,131,id)+pine(254,217,1.11,'#107057')+
  float(at(254,45,.92,star)+light(254,43,32,id)+many(9,i=>shine(230+i*47%57,86+i*13,.49)),'glow')+
  box(157,212,.8,'#a34226')+box(324,218,.92,'#a95126')+box(369,220,.57,'#cb8c33')+
  float(many(36,i=>dot(i*31%496,16+i*97%192,i%3+1,'white',.78)),'rain');
}
// Un segundo plano propio de cada paisaje, calculado solo para el mes visible.
const birds=(x,y,s)=>at(x,y,s,line('M-19 0Q-8-5 0 6Q8-5 19 0',ink,2,.74));
const wave=(x,y,s,c)=>at(x,y,s,line('M-46 0Q-22-5 0 0T46 0',c,1.5,.55));
const accents=[
 ()=>many(5,i=>at(85+i*78,209+(i%3)*9,.5+i*.12,line('M-12 0H12M-7 5H8M-3 10H4',gold,1.4,.68))),
 ()=>many(4,i=>at(75+i*117,49+(i%2)*147,.65,line('M-18 0H18M0-18V18',ivory,3,.5),45)),
 ()=>birds(149,42,.66)+birds(183,32,.49)+birds(198,54,.38),
 ()=>many(5,i=>at(89+i*79,210+i*37%27,.7+i*.17,'<ellipse rx="17" ry="3" stroke="#d8f1ef" opacity=".58"/>')),
 ()=>many(2,i=>at(250,115,1,'<circle r="'+(99+i*6)+'" stroke="#ffe5a9" stroke-dasharray="'+(i?'2 9':'34 11')+'" opacity=".48"/>')),
 ()=>many(8,i=>at(48+i*57,201+i*17%28,.52,halo(0,0,6)+dot(0,0,2.5,ivory))),
 ()=>birds(291,39,.77)+birds(323,56,.42)+birds(258,52,.45),
 ()=>wave(81,49,.92,ivory)+wave(102,57,.61,ivory)+wave(404,128,1.23,ivory),
 ()=>many(7,i=>at(51+i*65,28+i*37%54,.5,path('M-6 0H6V18L0 12L-6 18Z',i%2?gold:coral),i*38)),
 ()=>many(3,i=>at(211+i*36,46+i*23%30,.6+i*.17,path('M-18-5Q-8-6-2 0L-2-4L0-2L3-5V0Q9-6 19-5Q12-1 11 5Q4 2 0 9Q-4 2-11 5Q-12-1-18-5',ink),i*16-12)),
 ()=>leaf(102,94,.27,-49,gold)+leaf(414,65,.34,63,'#eb984a')+leaf(371,194,.19,105,ivory),
 ()=>many(5,i=>at(92+i*79,50+i*61%94,.4+i%3*.18,many(3,j=>at(0,0,1,line('M0-12V12M-4-8L0-5L4-8M-4 8L0 5L4 8',ivory,1.3,.9),j*60))))
];
const scenes=[january,february,march,april,may,june,july,august,september,october,november,december];
export const signs=['','✴','◇','❧','☂','✧','✦','☀','✧','◎','☾','❧','❄'];
let instance=0;
export function landscape(m){
 if(!scenes[m-1])return '';
 const [top,mid,bottom]=skies[m-1],id='s-sky-'+(++instance);
 return `<svg viewBox="0 0 500 245" class="season-scene" aria-hidden="true" focusable="false" fill="none" color="var(--shine)">
 <defs><linearGradient id="${id}" x2=".12" y2="1"><stop stop-color="${top}"/><stop offset=".54" stop-color="${mid}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
 <radialGradient id="${id}-light"><stop stop-color="#ffedb9" stop-opacity=".7"/><stop offset="1" stop-color="#ffbe5b" stop-opacity="0"/></radialGradient></defs>
 <rect width="500" height="245" fill="url(#${id})"/>${scenes[m-1](id)}${accents[m-1]()}</svg>`;
}
export function decoration(m,effect,soft=false){
 if(effect==='none')return '';
 const motifs={3:()=>leaf(0,11,.26,37,mint),4:()=>line('M-2 8L3-9','#bbe4ff',2),6:()=>dot(0,0,6,gold),7:()=>path('M-10-9H10L0 11Z',pennant[0]),8:()=>at(0,-6,.12,kite(0,0,1,0,'#4a92ba')),10:()=>at(0,0,.4,bat),11:()=>leaf(0,11,.27,37,gold)};
 const symbol=effect==='snow'?many(3,i=>at(0,0,1,line('M0-14V14M-5-10L0-6L5-10M-5 10L0 6L5 10','white',1.8),i*60)):
 effect==='confetti'?path('M-4-9H4V9H-4Z',gold):effect==='leaves'&&m!==10?leaf(0,11,.27,37,gold):motifs[m]?.()||spark;
 return many(soft?4:10,i=>`<span style="left:${(i*73+4)%97}%;top:${(i*43+10)%86}%;--n:${14+i%4*4}px;--lag:-${i*1.17}s"><svg viewBox="-18 -18 36 36" fill="none" aria-hidden="true">${i%4===2?spark:symbol}</svg></span>`);
}
