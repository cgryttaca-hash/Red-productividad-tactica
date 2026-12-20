import {today,media,esc} from './cloud.js';
export const themes={normal:'Institucional',enero:'Nuevos comienzos',febrero:'Amistad',marzo:'Naturaleza',abril:'Primavera',mayo:'Reconocimiento',junio:'Innovación',julio:'Encuentros',agosto:'Colombia',septiembre:'Amor y Amistad',halloween:'Halloween',noviembre:'Luces de fin de año',navidad:'Navidad',pascua:'Semana Santa y Pascua'};
const lines=['','Un nuevo año para construir juntos.','Celebramos los lazos que nos unen.','Cada proyecto es una semilla.','Tiempo de florecer.','Gracias por hacer posible cada encuentro.','Las ideas también nos reúnen.','Somos parte de un mismo equipo.','Celebramos nuestra diversidad.','Gracias por la amistad que compartimos.','Un octubre lleno de historias.','Un año de recuerdos compartidos.','¡Feliz Navidad para todo el equipo!','Un tiempo para compartir y renovar.'];
const tints=['#dabb7b','#7edcf5','#ffb2b5','#8be1bb','#cac2ff','#ffd692','#70dae3','#9cbffe','#ffd454','#ffb6d1','#ffb254','#ffd1a2','#f7d295','#e0c5ff'];
const glyphs=[
'M-15 0h30M0-15v30','M0-19Q1 0 16 0Q1 1 0 19Q-1 1-16 0Q-1 0 0-19Z',
'M0 13L-12 1Q-20-13-7-12Q-2-12 0-7Q4-16 12-10Q19-4 12 2Z',
'M-12 11Q-16-11 14-14Q14 12-12 11M-12 11L6-6',
'M0 0C-24-20-20 10 0 0C-20 24 20 24 0 0C20 10 24-20 0 0C20-24-20-24 0 0Z',
'M0-17L5-5L17-4L8 4L11 16L0 9L-11 16L-8 4L-17-4L-5-5Z',
'M0-16L14-8V8L0 16L-14 8V-8Z M-14-8L0 0L14-8 M0 0V16',
'M0-16L16 0L0 16L-16 0Z M0-9L9 0L0 9L-9 0Z',
'M-15-5Q-8-11 0-5T15-5M-15 0Q-8-6 0 0T15 0M-15 5Q-8-1 0 5T15 5',
'M0 5C-26-20-24 20 0-5C24-20 26 20 0 5Z',
'M-21-9Q-12-10 0-1Q12-10 21-9Q16-5 18 4Q9-1 0 10Q-9-1-18 4Q-16-5-21-9Z',
'M0-16L11 0L0 16L-11 0Z M0-9V9 M-6 0H6',
'M0-16V16M-14-8L14 8M-14 8L14-8M-5-13L0-8L5-13M-5 13L0 8L5 13M-13-2L-7-4L-8-10M13 2L7 4L8 10M-13 2L-7 4L-8 10M13-2L7-4L8-10',
'M0-16C-12-16-20 15 0 15C20 15 12-16 0-16Z M-11-2L-6 2L0-2L6 2L11-2 M-10 6H10'];
export function easter(y){
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;
 return Date.UTC(y,Math.floor(n/31)-1,n%31+1);
}
export function matches(record,now){
 if(record.draft||!record.active)return false;
 const date=today(now),day=record.yearly?date.slice(5):date;
 const a=record.yearly?record.start?.slice(5):record.start,b=record.yearly?record.end?.slice(5):record.end;
 const time=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit'}).format(now);
 const between=(v,x,y)=>x&&y&&x>y?v>=x||v<=y:(!x||x<=v)&&(!y||v<=y);
 return between(day,a,b)&&between(time,record.from,record.to);
}
export function current(visual={},now=Date.now()){
 const opts=visual.options||{},day=today(now),month=Number(day.slice(5,7)),sunday=easter(Number(day.slice(0,4))),time=Date.parse(day);
 const special=visual.seasons?.filter(x=>matches(x,now)).sort((a,b)=>b.priority-a.priority)[0];
 const theme=opts.enabled===false?'normal':opts.manual||special?.theme||((time>=sunday-7*86400000&&time<=sunday)&&!opts.calendar?.[month-1]?'pascua':opts.calendar?.[month-1]||Object.keys(themes)[month]);
 const i=Object.keys(themes).indexOf(theme);
 return {theme,name:themes[theme],message:lines[i],accent:tints[i],...(!opts.manual&&opts.enabled!==false?special:{}),reduce:opts.reduce||localStorage.rptReduce==='1'};
}
function particles(n,color,flavor){
 let out='';
 for(let i=0;i<26;i++){
  const x=25+(i*127%480),y=20+(i*83%205),size=(i%4+1)*.17;
  out+='<g transform="translate('+x+' '+y+') scale('+size+')"><path class="r-drift" style="animation-delay:-'+i*.7+'s;animation-duration:'+(6+(i+n)%9)+'s" d="'+glyphs[n]+'" stroke="'+color+'" stroke-width="2" opacity="'+(.25+i%5*.12)+'" fill="none"/></g>';
 }
 return '<svg aria-hidden="true" viewBox="0 0 530 246" class="r-particles '+flavor+'">'+out+'</svg>';
}
const palettes=['#10283F','#122e50','#40223c','#0e3832','#302b50','#392843','#0f354e','#153957','#153957','#422a4d','#252343','#172b48','#112e49','#362e51'];
function emblem(n,accent){
 if(!n||n===10||n===12)return '';
 const sweep=(count,item)=>Array.from({length:count},(_,i)=>'<g transform="rotate('+i*360/count+')">'+item+'</g>').join('');
 const star='<path d="'+glyphs[1]+'" fill="'+accent+'" stroke="none"/>';
 const motifs={
  1:sweep(16,'<path d="M0 -16V-52M0-61V-73"/><circle cy="-84" r="2"/>')+star,
  2:'<g transform="translate(-22 -8) scale(3.5)"><path d="'+glyphs[2]+'"/></g><g transform="translate(18 18) scale(3.5)" stroke="#ffcb98"><path d="'+glyphs[2]+'"/></g>',
  3:'<path d="M-52 66Q18 18 45-57M-50 61Q-83-48 71-76Q82 63-50 61Z M-18 30L-23-15M-18 30L36 17M16-9L15-42M16-9L51-21"/>',
  4:sweep(8,'<ellipse cy="-45" rx="18" ry="36"/>')+'<circle r="11" fill="#ffdf91"/>',
  5:'<path d="M-40 19L-70 82L-31 73L-13 94L0 48L17 94L36 73L69 82L38 18"/><circle cy="-17" r="55"/><path transform="translate(0 -17) scale(2.3)" d="'+glyphs[5]+'"/>',
  6:sweep(3,'<path d="M0 0V-80L69-40V40L0 80M0 0L69-40M0-40L34-20V20"/>')+'<circle r="6" fill="'+accent+'"/>',
  7:sweep(4,'<rect x="-45" y="-78" width="90" height="90" rx="25"/>')+star,
  8:['#ffe083','#6db9ff','#ff8071'].map((c,i)=>'<path stroke="'+c+'" stroke-width="'+(i?18:32)+'" transform="translate(0 '+(i*24-25)+')" d="M-99 5C-45-55 45 55 99-5"/>').join(''),
  9:sweep(6,'<path transform="translate(0 -54) scale(1.9)" d="'+glyphs[2]+'"/>')+star,
  11:sweep(6,'<path d="M-30-52L0-85L30-52L0-32Z"/><circle cy="-85" r="3"/>')+star,
  13:'<path d="M0-86C-48-86-110 82 0 82C110 82 48-86 0-86ZM-56 12L-28-5L0 12L28-5L56 12M-53 34L-28 19L0 34L28 19L53 34"/><g transform="translate(0 -40)">'+star+'</g>'
 };
 return '<svg aria-hidden="true" class="ornament r-emblem" viewBox="0 0 530 246"><g transform="translate(315 123)" fill="none" stroke="'+accent+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle r="106" stroke-dasharray="2 11" opacity=".52"/><circle r="118" opacity=".2"/><g class="r-crest">'+motifs[n]+'</g></g></svg>';
}

export function decorate(host,style){
 if(!host)return;
 const n=Math.max(0,Object.keys(themes).indexOf(style.theme)),accent=/^#[a-f0-9]{6}$/i.test(style.accent)?style.accent:tints[n];
 host.style.setProperty('--tone',accent);host.style.setProperty('--shade',style.color||palettes[n]);
 const asset=media(style.background)||'assets/operations/auditorio.webp';
 host.style.setProperty('--photo','url("'+asset+'")');
 host.dataset.art=style.theme;
 let visual=host.querySelector('.r-art');if(!visual){visual=document.createElement('div');visual.className='r-art';host.append(visual)}
 const still=style.animation==='none'||style.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
 host.classList.toggle('still',!!still);
 const overlay=style.theme==='navidad'?'cristales':style.theme==='halloween'?'luna':'';
 visual.innerHTML=(!media(style.image)&&overlay?'<img class="ornament" alt="" src="assets/operations/'+overlay+'.svg">':'')+
  (n||style.animation&&style.animation!=='none'?particles(({snow:12,lights:1,fireworks:5})[style.animation]||n||1,accent,'motion-'+(style.animation==='snow'?0:n%4)):'')+
  (media(style.image)?'<img alt="" class="ornament r-selected" src="'+media(style.image)+'">':emblem(n,accent));
}
let ticker,frame;
export function stopScene(){clearInterval(ticker);cancelAnimationFrame(frame)}
export function clockText(target,now){
 const seconds=Math.max(0,Math.ceil((target-now)/1000));
 return [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0'));
}
function fireworks(canvas,accent){
 const ctx=canvas.getContext('2d'),dots=[];let count=0,last=0;
 function draw(t){
  frame=requestAnimationFrame(draw);if(t-last<34||document.hidden)return;last=t;
  if(!canvas.isConnected){cancelAnimationFrame(frame);return}
  const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.clearRect(0,0,w,h);
  if(count++%30===0){
   const x=(Math.random()>.5?.83:.17)*w,y=h*(.13+Math.random()*.5);
   for(let i=0;i<64;i++){
    const a=i*Math.PI/32,r=1+Math.random()*3.3;
    dots.push({x,y,vx:r*Math.cos(a),vy:r*Math.sin(a),life:1});
   }
  }
  for(let i=dots.length-1;i>=0;i--){
   const d=dots[i];ctx.globalAlpha=d.life;ctx.strokeStyle=i%3?accent:'#dcf7ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(d.x,d.y);
   d.x+=d.vx;d.y+=d.vy;d.vy+=.045;d.vx*=.984;ctx.lineTo(d.x,d.y);ctx.stroke();
   d.life-=.018;if(d.life<0)dots.splice(i,1);
  }
 }
 frame=requestAnimationFrame(draw);
}
export function screen(host,d,now){
 stopScene();const accent=d.accent||'#f1d399';
 host.innerHTML='<section class="r-renew"><canvas aria-hidden="true"></canvas><div class="r-night"><div class="r-sigil">RED DE PRODUCTIVIDAD TÁCTICA</div>'+(media(d.image)?'<img class="r-custom" alt="" src="'+media(d.image)+'">':'')+'<small>'+esc(d.subtitle)+'</small><h1>'+esc(d.title||'Acceso temporalmente suspendido')+'</h1><p>'+esc(d.message)+'</p><div class="r-timer"></div><p>'+esc(d.secondary)+'</p><strong>'+esc(d.signature)+'</strong><p class="return"></p><small>'+esc(d.footer)+'</small></div></section>';
 const section=host.firstElementChild;section.classList.toggle('annual',!!d.renewal);section.style.setProperty('--tone',accent);section.style.setProperty('--shade',d.color||'#10283f');section.style.fontFamily=d.font+',system-ui,sans-serif';
 if(media(d.background))section.style.setProperty('--photo','url("'+media(d.background)+'")');
 if(d.end&&d.reopen&&!d.manual)section.querySelector('.return').textContent='Reapertura · '+new Date(d.end).toLocaleString('es-CO',{timeZone:d.zone||'America/Bogota',dateStyle:'long',timeStyle:'short'})+' · '+d.zone;
 const counter=section.querySelector('.r-timer');
 function tick(){counter.innerHTML=clockText(d.target,now()).map((v,i)=>'<span>'+v+'<small>'+['Días','Horas','Min','Seg'][i]+'</small></span>').join('')}
 if(d.counter&&d.target){tick();ticker=setInterval(tick,1000)}else counter.remove();
 if(!d.reduce&&d.animation!=='none'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&localStorage.rptReduce!=='1'){
  if(d.renewal)section.insertAdjacentHTML('afterbegin',particles(1,accent,'motion-1'));
  if(d.animation==='fireworks')fireworks(section.querySelector('canvas'),accent);
  else section.insertAdjacentHTML('afterbegin',particles(d.animation==='snow'?12:1,accent,'motion-1'));
 }
}
