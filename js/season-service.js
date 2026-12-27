// La escena es decorativa. No interviene en disponibilidad ni en la validación de acceso.
import {season,seasonView,visible} from './presentation-model.js';
import {landscape} from './season-art.js';
import {followSeason} from './season-design.js';
const host=document.querySelector('.service-scene');
if(host)followSeason(host,(config,day)=>{
 const current=seasonView(season(config,day));
 const month=current?.show&&visible(config,'banners')&&visible(config,'art')&&config.seasonArt!==false?current.month:0;
 if(host.dataset.month===String(month))return;
 host.dataset.month=String(month);
 host.innerHTML=month?landscape(month):'';
 host.hidden=!host.firstElementChild;
}).catch(()=>{host.hidden=true});
