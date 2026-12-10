import {foodFields} from './food-alerts-core.js';
import {eventWindow} from './agenda-operations.js';

export function sourceFoodRows(record) {
  const pairs = [];
  for (const {schedule, description} of foodFields(record)) {
    if (!schedule.trim() && !description.trim()) continue;
    const times = schedule.split('\n'), descriptions = description.split('\n');
    if (times.length === descriptions.length) {
      times.forEach((time, index) => pairs.push({time, description: descriptions[index]}));
    } else {
      // Un número desigual de líneas no establece una correspondencia por servicio.
      pairs.push({time: schedule, description});
    }
  }
  return pairs;
}
export function chronological(a,b) {
  const dateOrder = (a.fechaISO || '9999').localeCompare(b.fechaISO || '9999');
  return dateOrder || eventWindow(a).start - eventWindow(b).start || 0;
}
const colombia = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'});
export const bogotaDate = (instant = Date.now()) => colombia.format(instant);
export function uniqueRows(rows) {
  const seen = new Set();
  return rows.filter(row => {
    if (!row.id && !row.__EVENT_ID) return true;
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function sourceDate(value) {
  if (value instanceof Date || typeof value==='string' && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/i.test(value)) {
    const date=new Date(value);
    return Number.isFinite(date.getTime())?bogotaDate(date):'';
  }
  if (typeof value==='number' && value>0 && value<100000) {
    return new Date(Date.UTC(1899,11,30)+Math.floor(value)*86400000).toISOString().slice(0,10);
  }
  const text=String(value??'').trim();
  const iso=/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/.exec(text);
  const local=/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  if(!iso&&!local)return '';
  const [year,month,day]=iso?iso.slice(1):[local[3],local[2],local[1]];
  const date=new Date(Date.UTC(+year,+month-1,+day));
  return date.getUTCFullYear()===+year && date.getUTCMonth()===+month-1 && date.getUTCDate()===+day ? date.toISOString().slice(0,10) : '';
}
