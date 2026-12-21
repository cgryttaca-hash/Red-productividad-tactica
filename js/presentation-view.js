import {counter,escapeHTML as esc,themeColor,photo,styles} from './presentation-model.js';
export function artwork(item,animate=true){
 const icon={snow:'❄',stars:'✦',leaves:'❧',confetti:'◆'}[item.effect];
 if(!animate||!icon||!Object.hasOwn(styles,item.effect))return '';
 return '<span aria-hidden="true" class="rp-art rp-'+item.effect+'">'+Array.from({length:15},(_,i)=>`<i style="--x:${(i*37)%99}%;--y:${i*23%88}%;--d:-${i*.73}s;--size:${12+i*13%17}px">${icon}</i>`).join('')+'</span>';
}
export function card(item,{label='',time=false,art=true}={}){
 const src=photo(item.image),title=item.message||item.title||item.name||'';
 return `<section class="rp-banner ${time?'rp-time':''} ${item.layout==='center'?'rp-center':''}" style="--tone:${themeColor(item.color)};--spark:${themeColor(item.accent)}">
 ${src?`<img class="rp-bg" alt="" src="${src}">`:''}
 ${artwork(item,art)}
 <div class="rp-copy"><span class="rp-kicker">${esc(label)}</span><h2>${esc(title)}</h2>${item.subtitle?`<p>${esc(item.subtitle)}</p>`:''}</div>
 ${time?'<div class="rp-numbers" role="timer"></div>':''}</section>`;
}
export function tick(){
 if(!document.querySelector('.rp-numbers'))return;
 for(const el of document.querySelectorAll('.rp-numbers')){
  const {year,values}=counter();
  const box=el.closest('.rp-banner').querySelector('.rp-kicker');
  box.textContent='AÑO NUEVO · '+year;
  if(!el.children.length)el.innerHTML=['Días','Horas','Minutos','Segundos'].map(n=>`<span><b></b><small>${n}</small></span>`).join('');
  values.forEach((n,i)=>{const s=String(n).padStart(2,'0'),field=el.children[i].firstChild;if(field.textContent!==s)field.textContent=s});
 }
}
