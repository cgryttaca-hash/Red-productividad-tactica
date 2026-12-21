// Ilustraciones vectoriales del portal. Solo se compone la escena seleccionada.
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const at=(x,y,s,content,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${content}</g>`;
const line=(d,c='currentColor',w=1)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const shape=(d,c='currentColor',o=1)=>`<path d="${d}" fill="${c}" opacity="${o}"/>`;
const dot=(x,y,r,c='currentColor',o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
const pale='#fff5da',gold='#ffc86d',pink='#ffc9d4';
const star=shape('M0-11 Q1-1 8 0 Q1 1 0 11 Q-1 1-8 0 Q-1-1 0-11');
const heart=shape('M0 10C-28-7 -5-18 0-8C7-18 26-7 0 10');
function flake(){
 return repeat(6,i=>at(0,0,1,line('M0 0V-17M-4-13L0-9L4-13M-4-8L0-4L4-8','currentColor',1.4),60*i));
}
function tree(x,y,size,c,snow){
 const pine=shape('M0-115L-18-77H-10L-27-48L-15-50L-35-17L-23-18L-40 0H40L23-18L35-17L15-50L27-48L10-77H18Z',c);
 return at(x,y,size,pine+(snow?shape('M0-115L-18-77L-7-84L-15-63L4-88L13-81ZM-35-17L-13-46L-16-36L-7-38L-21-23Z','#f3fffa',.78):''));
}
function house(x,y,s,c){
 return at(x,y,s,shape('M-44 0V-40L-13-65L13-40V0Z',c)+shape('M13-40H53V0H13Z','#112335')+shape('M-51-38L-14-73H26L60-38H8L-14-60L-44-34Z',pale)+shape('M-26 0V-27H-9V0M21-31H31V-16H21M37-31H46V-16H37',gold)+line('M-18-27V0M-26-14H-9',c,2)+dot(-15,-45,4,gold));
}
function bursts(x,y,s){
 return at(x,y,s,repeat(22,i=>at(0,0,i%3?.86:1.2,line('M0-18Q-10-42 0-67',i%2?pale:gold,1.7)+dot(2,-76,2,gold)+dot(-6,-51,1.2,pale),i*360/22))+star);
}
function balloon(x,y,s,col,tilt){
 return at(x,y,s,line('M-20 27L-5 55M20 27L5 55M0 37V54',pale,1.5)+shape('M-8 54H8L6 65H-6Z',gold)+shape('M0 43C-22 22-66-7-44-39C-30-58-6-48 0-34C10-56 43-54 48-33C56-9 32 14 0 43',col)+shape('M0-34C-38-39-16 18 0 43C-29 12-44-35-22-45Q-6-47 0-34',pale,.56)+shape('M0-34C20-51 44-12 0 43C28-18 6-21 0-34',pink,.48)+line('M-28-34Q-36-25-31-17',pale,4),tilt);
}
function flower(x,y,s,col,n=8){
 return at(x,y,s,repeat(n,i=>at(0,0,1,shape('M0 4C-41-36-13-51 0-46C18-47 28-28 0 4',i%2?col:pale,.94),i*360/n))+dot(0,0,12,gold)+dot(0,0,5,'#b26722'));
}
function branch(x,y,s,rot){
 return at(x,y,s,line('M0 0Q-6-94 30-165',pale,2)+repeat(5,i=>at(.86*i*i,-i*27-24,1-i*.05,shape('M0 0Q-48-1-39-48Q-7-44 0 0','#89cf9b')+shape('M0-9Q12-62 55-54Q47-12 0-9','#dce699'))),rot);
}
function kite(x,y,s){
 return at(x,y,s,line('M0 40Q-15 90 33 107T15 169',pale,2)+shape('M0-62L60-10L0 55L-60-10Z',gold)+shape('M0-62L60-10H0L0 55L-60-10H0Z','#ed745f')+line('M0-62V55M-60-10H60',pale,2)+repeat(3,i=>at([0,18,46][i],70+i*27,1,shape('M-9-8L9 8V-8L-9 8Z',i%2?gold:pale))),20);
}
function gift(x,y,s,col){
 return at(x,y,s,shape('M-42-65H42V0H-42Z',col)+shape('M-47-70H47V-54H-47Z',pale)+line('M0 0V-77',gold,12)+line('M0-72C-70-90-22-125 0-72C54-117 56-68 0-72',gold,6));
}
function lantern(x,y,s){
 return at(x,y,s,line('M0-205V-50',gold,1.5)+shape('M-16-50H16L27-28L16 20H-16L-27-28Z','#fa9743')+shape('M0-50L13-29L8 20H-8L-13-29Z',pale)+line('M-19-49H19M-17 20H17M0 21V44',gold,4)+dot(0,46,4,gold));
}
function city(){
 return repeat(14,i=>{const h=18+(i*29)%62;return at(i*34,238,1,shape(`M0 0V-${h}H29V0`,'var(--ridge)')+repeat(3,j=>dot(6+j*8,8-h,1.45,gold)))});
}
function boat(x,y,s){
 return at(x,y,s,shape('M-68 0H68L43 17H-36Z','#072c49')+shape('M-56-6L-3-110V-6Z',pale)+shape('M5-6V-87L53-6Z',gold)+line('M0 0V-116',pale,2)+shape('M0-116H27L0-101','#ee584b'));
}
function scenes(m){
 switch(m){
  case 1:return city()+bursts(250,80,.8)+bursts(398,127,.45)+bursts(114,94,.42);
  case 2:return balloon(138,124,.53,'#ffb0ad',-12)+balloon(385,81,.62,'#ea4b64',17)+balloon(265,94,1.36,'#ff5c79',-4)+at(349,161,.65,heart,-18);
  case 3:return branch(153,243,1.14,-25)+branch(301,225,1.12,30)+branch(266,228,1,-28)+flower(220,105,.75,'#ffad54',6)+flower(365,167,.57,'#ffb64c',6);
  case 4:return branch(170,252,.92,25)+flower(327,110,1.23,'#ec97cc')+flower(206,141,1,'#ab9efd')+flower(259,61,.45,'#ffabda')+flower(398,160,.54,'#ffd594');
  case 5:return gift(204,200,1.12,'#dc4377')+gift(312,203,1.56,'#f2979f')+gift(408,212,.84,'#aa5565')+flower(107,134,.57,'#f5cd78');
  case 6:return repeat(4,i=>line(`M40 ${185+i*14}Q105 ${167+i*15} 168 ${185+i*14}T300 ${185+i*14}T480 ${185+i*14}`,'#9cdaf0',2))+boat(294,165,1.1)+boat(120,159,.5);
  case 7:return city()+line('M60 125Q209 15 450 106M60 150Q230 28 450 133','#ffd45a',12)+line('M60 143Q230 20 450 123','#2e8ddd',8)+line('M60 159Q230 34 450 144','#ef6254',7)+bursts(335,63,.5);
  case 8:return kite(178,72,.62)+kite(305,90,1.05)+kite(399,117,.43)+line('M30 50Q78 80 119 50T155 43',pale,1.5);
  case 9:return shape('M158 93H369V211H158Z','#ffe1ca')+shape('M158 93L264 169L369 93','#ff9486')+shape('M158 211L260 138L369 211',pale)+at(260,107,4,heart)+at(165,68,1.35,heart,-19)+at(353,51,1.8,heart,18);
  case 10:return at(203,214,1,shape('M0 0V-74L-15-71L15-134L49-80L40-82V-57H65V-95H55L94-169L131-97L120-99V-45H138V-70L157-103L175-70V0Z','#160e26')+shape('M10-49H24V-69H10M87-95H100V-116H87M83 0V-36Q94-55 106-36V0',gold))+repeat(3,i=>at(118+i*43,62+i*22,1-i*.1,shape('M-24-8Q-7-12 0 0Q12-13 24-8L14 4L6 3L0 10L-8 2L-15 5Z','#251930')));
  case 11:return lantern(140,110,.7)+lantern(244,105,1.26)+lantern(336,145,.8)+lantern(418,69,.65);
  case 12:return tree(140,196,.8,'#216151',true)+house(208,202,.94,'#cd4341')+tree(436,200,1.47,'#095146',true)+tree(377,212,1.05,'#257766',true)+tree(311,210,1.52,'#0d604e',true)+at(311,35,1.3,star)+repeat(4,i=>at(311,82+i*30,1,line(`M-${14+i*7} 0q${14+i*7} 16 ${28+i*14} 0`,gold,1.35)+repeat(4,j=>dot((j-1.5)*(8+i*5),j===0||j===3?2:8,3,j%2?'#ff6f52':gold))));
  default:return city()+line('M20 163L146 97L211 123L306 60L430 124',gold,1.5)+repeat(4,i=>dot([146,211,306,430][i],[97,123,60,124][i],4,gold));
 }
}
export const signs=['✦','✴','♥','❧','✿','❀','≈','✶','✧','♥','☾','✦','❄'];
export function landscape(m){
 const moon=({2:'#ffb6b4',6:'#ffcf74',10:'#ffc774',12:'#ffe4a4'})[m]||'#fff0bf';
 return `<svg viewBox="0 0 500 245" fill="none" aria-hidden="true" class="season-scene" focusable="false">
 <g color="var(--shine)">${dot(358,83,83,moon,.07)+dot(358,83,61,moon,.12)+dot(358,83,46,moon,.92)}
 ${repeat(16,i=>at(25+i*29,12+((i*67)%130),.2+i%3*.14,m===12&&i%4===0?flake():star))}
 ${shape('M0 212L117 119L151 139L205 104L296 166L405 111L500 155V245H0Z','var(--ridge)',.5)}
 ${shape('M0 225Q91 148 210 172T500 139V245H0Z','var(--ridge)',.9)}
 ${scenes(m)}
 ${shape('M0 246Q125 190 240 207T500 180V245Z',m===12?'#dcf9f4':'var(--land)',.94)}
 ${shape('M0 246Q119 194 264 224T500 201V245Z',m===12?'#a1d8ce':'var(--ground)',.8)}
 ${m===12?tree(85,222,.83,'#0b433d',true)+tree(120,234,.55,'#246654',true)+tree(469,232,1.08,'#083d38',true):''}</g></svg>`;
}
export function decoration(m,effect){
 if(effect==='none')return '';
 const sign=m===2||m===9?'♥':effect==='snow'?'❄':effect==='leaves'?'❧':effect==='confetti'?'◆':signs[m]||'✦';
 return repeat(17,i=>`<span style="left:${(i*73+5)%99}%;top:${(i*43+8)%93}%;--n:${12+i%4*5}px;--lag:-${i*1.17}s">${i%3===1?'✦':sign}</span>`);
}
