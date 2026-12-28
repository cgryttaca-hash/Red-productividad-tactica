let dataRows = [];
let currentFilter = 'Actuales';

function showPreloader(){
  document.getElementById('agendaPreloader')?.classList.remove('preloader-hide');
}

function hidePreloader(){
  document.getElementById('agendaPreloader')?.classList.add('preloader-hide');
  window.RPTPageLoad?.ready();
}

function showToast(message, type='success'){
  const container = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = 'toast ' + (type === 'error' ? 'error' : type === 'info' ? 'info' : 'success');
  t.textContent = message;
  container.appendChild(t);
  setTimeout(()=>{ if(t.parentNode) t.remove(); }, 3000);
}

function startOfDay(d){ const x = new Date(d); x.setHours(0,0,0,0); return x; }
function endOfDay(d){ const x = new Date(d); x.setHours(23,59,59,999); return x; }

function parseExcelDate(v){
  return window.RPTEventQuery.parseExcelDate(v);
}

function parseInputDate(value){
  if(!value) return null;
  const [y,m,d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function normalizeEstado(v){
  if(!v) return '';
  const s = String(v).toLowerCase();
  if(s.includes('confirmado')) return 'Confirmado';
  if(s.includes('tentativo') || s.includes('pendiente')) return 'Tentativo o pendiente';
  if(s.includes('program')) return 'Programado';
  if(s.includes('curso')) return 'En curso';
  if(s.includes('ejecut')) return 'Ejecutado';
  if(s.includes('final')) return 'Finalizado';
  if(s.includes('cancel')) return 'Cancelado';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const eventDateLabel = new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});
const roomOrder = new Intl.Collator('es',{sensitivity:'base',numeric:true});
function formatDate(d){
  if(!(d instanceof Date)) return '';
  return Number.isFinite(d.getTime()) ? eventDateLabel.format(d) : 'Invalid Date';
}

function escapeHtml(s){
  if(!s && s!==0) return '';
  return String(s).replace(/[&<>"'`=\/]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;','=':'&#61;','/':'&#47;'}[c]));
}

function text(value){
  return value === undefined || value === null ? '' : String(value);
}

function highlightText(text){
  if(!text) return '';
  return text
    .replace(/(tercer piso)/gi, '<span class="hl-tercer">Tercer piso</span>')
    .replace(/(salon\s*\d*|\bsalon\b)/gi, '<span class="hl-salon">$1</span>');
}

function foodLines(schedule,description){
  const split=value=>normalizeMultilineText(String(value??'').replace(/_x000D_(?:_x000A_|\r?\n)/gi,'\n')).split('\n');
  const times=split(schedule),details=split(description);
  let html='';
  for(let i=0;i<Math.max(times.length,details.length);i++){
    html+='<div class="event-food-line"><span class="horario-ayb multi-line-item">'+escapeHtml(times[i]||'')+'</span><span class="desc-food multi-line-item">'+escapeHtml(details[i]||'')+'</span></div>';
  }
  return html;
}

function normalizeMultilineText(value){
  return text(value)
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/_x000D_/gi, '\n')
    .replace(/_x000A_/gi, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u2028|\u2029/g, '\n');
}

function formatCenteredCell(value, useHighlight = false){
  const normalized = normalizeMultilineText(value);
  if(!normalized.trim()) return '';

  return normalized.split('\n').map(line => {
    const cleanLine = line.replace(/	+/g, ' ').replace(/\s{2,}/g, ' ').trim();
    const safeLine = cleanLine ? escapeHtml(cleanLine) : '&nbsp;';
    return `<div class="center-line">${useHighlight ? highlightText(safeLine) : safeLine}</div>`;
  }).join('');
}


// Excel supplies calendar dates. An ISO timestamp stored by an older import
// has to be read before the display parser converts it to the device's midnight.
const eventDateInstants = new WeakMap();
const dayLength = 86400000;
const colombianClock = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Bogota', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
});

function colombianTime(date){
  const parts = Object.fromEntries(colombianClock.formatToParts(date).map(p => [p.type,p.value]));
  return {
    day:Date.UTC(+parts.year, +parts.month-1, +parts.day) / dayLength,
    elapsed:((+parts.hour*60 + +parts.minute)*60 + +parts.second)*1000 + date.getMilliseconds()
  };
}

function eventDayForColor(row){
  if(eventDateInstants.has(row)) return eventDateInstants.get(row);
  const date = row.FECHA;
  if(!(date instanceof Date) || !Number.isFinite(date.getTime())) return null;
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayLength;
}

function paintEventDate(tr, today){
  const difference = Number(tr.dataset.eventDay) - today;
  const background = difference < 0 ? '#e5e7eb' : difference === 0 ? '#fff3cd'
    : difference <= 5 ? '#dbeafe' : '#dcfce7';
  tr.style.setProperty('background-color', background, 'important');
  tr.style.color = difference < 0 ? '#6b7280' : '';
  tr.style.fontWeight = difference === 0 ? '700' : '';
}

let coloredDay, midnightTimer;
function checkColorDate(){
  clearTimeout(midnightTimer);
  const now = colombianTime(new Date());
  if(coloredDay !== now.day){
    for(const tr of document.querySelectorAll('#dataTable tr[data-event-day], #previewDataTable tr[data-event-day]')){
      paintEventDate(tr, now.day);
    }
    coloredDay = now.day;
    if(dataRows.length && currentFilter === 'Actuales') applyFilters();
  }
  midnightTimer = setTimeout(checkColorDate, dayLength - now.elapsed + 1);
}
window.addEventListener('pageshow', checkColorDate);
window.addEventListener('pagehide', () => clearTimeout(midnightTimer));
document.addEventListener('visibilitychange', () => { if(!document.hidden) checkColorDate(); });

function renderTable(rows){
  const tbody = document.getElementById('tbody'); tbody.innerHTML = '';
  if(dataRows.length === 0){ showToast('Carga un archivo para continuar', 'error'); syncPreviewTable(); return; }
  if(rows.length === 0){ showToast('No hay eventos que coincidan con los filtros', 'info'); syncPreviewTable(); return; }

  const today = colombianTime(new Date()).day;
  coloredDay = today;
  const fragment = document.createDocumentFragment();
  // Reutilizar únicamente el texto escapado durante este dibujo de la tabla.
  // Al cambiar un filtro o el Excel se descarta todo el mapa.
  const normalCells=new Map(),scenarios=new Map(),dates=new Map();
  const cell=(value,highlight=false)=>{
    const cache=highlight?scenarios:normalCells;
    if(!cache.has(value))cache.set(value,formatCenteredCell(value,highlight));
    return cache.get(value);
  };
  const dateCell=date=>{
    const key=date instanceof Date?date.getTime():null;
    if(!dates.has(key))dates.set(key,cell(formatDate(date)));
    return dates.get(key);
  };
  rows.forEach(r => {
    const tr = document.createElement('tr');
    const eventDay = eventDayForColor(r);
    if(eventDay !== null){
      tr.dataset.eventDay = String(eventDay);
      paintEventDate(tr, today);
    }

    tr.innerHTML = `
<td class="date-cell center-wrap">${dateCell(r.FECHA)}</td>
<td class="scenario-cell center-wrap">${cell(r['ESCENARIO ASIGNADO'], true)}</td>
<td class="event-time-cell center-wrap">${cell(r['HORARIO DEL EVENTO'])}</td>
<td class="company-cell center-wrap">${cell(r['NOMBRE DE LA EMPRESA'])}</td>
<td class="people-cell center-wrap">${cell(r['CANTIDAD DE PERSONAS'])}</td>
<td colspan="2" class="event-food" aria-label="Horario AYB y descripción de alimentación">${foodLines(r['HORARIO AYB'],r['DESCRIPCION ALIMENTACION'])}</td>
<td class="accommodation-cell center-wrap">${cell(r['ACOMODACION'])}</td>
<td class="service-mode-cell center-wrap">${cell(r['MODALIDAD DE SERVICIO'])}</td>
<td class="payment-cell center-wrap">${cell(r['MEDIO DE PAGO'])}</td>
<td class="obs-cell">${escapeHtml(r['OBSERVACION'])}</td>
`;
    fragment.appendChild(tr);
  });
  tbody.appendChild(fragment);
  syncPreviewTable();
  window.__RPT_VISIBLE_EVENT_ROWS__=rows;
  window.dispatchEvent(new CustomEvent('rptEventRowsRendered', { detail: { rows } }));
}

function updateDashboard(rows){
  const dash = document.getElementById('dashboard');
  if(!dash) return;
  dash.innerHTML = '';

  if(!rows.length){
    dash.textContent = 'Sin eventos para los filtros seleccionados';
    return;
  }

  const total = rows.length;
  const pax = rows.reduce((sum, row) => sum + (parseInt(row['CANTIDAD DE PERSONAS'], 10) || 0), 0);
  const medios = {};

  rows.forEach(row => {
    const medio = text(row['MEDIO DE PAGO']).trim() || 'N/A';
    medios[medio] = (medios[medio] || 0) + 1;
  });

  const items = [
    ['Total eventos', total.toLocaleString('es-CO')],
    ['Personas', pax.toLocaleString('es-CO')]
  ];

  Object.entries(medios)
    .sort((a,b) => a[0].localeCompare(b[0], 'es', {sensitivity:'base'}))
    .forEach(([medio, cantidad]) => {
      items.push([medio, cantidad.toLocaleString('es-CO')]);
    });

  const totalFacturado = rows.reduce((sum, row) => sum + getInvoiceAmount(row), 0);
  if(totalFacturado > 0){
    items.push(['Facturado', totalFacturado.toLocaleString('es-CO', {style:'currency', currency:'COP', maximumFractionDigits:0})]);
  }

  dash.innerHTML = items.map(([label, value], index) => {
    const separator = index === 0 ? '' : '<span class="summary-separator">|</span>';
    return `${separator}<span class="summary-item"><strong>${escapeHtml(label)}:</strong>&nbsp;${escapeHtml(value)}</span>`;
  }).join('');
}
function getScenarioSortRank(row){
  const esc = normalizeText(row?.['ESCENARIO ASIGNADO'] || '');
  if(esc.includes('SALON') && !esc.includes('TERCER PISO')) return 1;
  if(esc.includes('TERCER PISO')) return 2;
  if(esc.includes('ZONA SOCIAL')) return 4;
  return 3;
}

function getScenarioSortName(row){
  return normalizeText(row?.['ESCENARIO ASIGNADO'] || '');
}

function getDateSortKey(row, index){
  return row?.FECHA instanceof Date ? String(startOfDay(row.FECHA).getTime()) : `sin-fecha-${index}`;
}

function sortScenarioGroup(group){
  return group
    .map((row, index) => ({row,index,rank:getScenarioSortRank(row),name:getScenarioSortName(row)}))
    .sort((a,b) => {
      if(a.rank !== b.rank) return a.rank - b.rank;
      if(a.rank === 3) return a.index - b.index;
      const nameCompare = roomOrder.compare(a.name,b.name);
      if(nameCompare !== 0) return nameCompare;

      return a.index - b.index;
    })
    .map(item => item.row);
}

const bySchedule = new Intl.Collator('es',{numeric:true});
function chronologicalRows(rows){
  return rows.sort((a,b)=>{
    const difference=(a.FECHA?.getTime()||0)-(b.FECHA?.getTime()||0);
    return difference || bySchedule.compare(text(a['HORARIO DEL EVENTO']),text(b['HORARIO DEL EVENTO']));
  });
}

function sortRowsByScenarioWithinDate(rows){
  if(!Array.isArray(rows) || rows.length < 2) return rows;

  const sortedRows = [];
  let group = [];
  let currentKey = null;

  const flushGroup = () => {
    if(group.length) sortedRows.push(...sortScenarioGroup(group));
    group = [];
  };

  rows.forEach((row, index) => {
    const key = getDateSortKey(row, index);
    if(group.length && key !== currentKey) flushGroup();
    group.push(row);
    currentKey = key;
  });

  flushGroup();
  return sortedRows;
}

const searchIndex = new WeakMap();
let lastResult;
function matchesEventSearch(row, query, field){
  if(!searchIndex.has(row)){
    searchIndex.set(row, {
      company:normalizeText(row['NOMBRE DE LA EMPRESA']),
      room:normalizeText(row['ESCENARIO ASIGNADO'])
    });
  }
  const item = searchIndex.get(row);
  return field ? item[field].includes(query) : item.company.includes(query) || item.room.includes(query);
}

function applyFilters(){
  const s = normalizeText(document.getElementById('search').value);
  const field = document.getElementById('searchBy').value;
  const df = document.getElementById('dateFrom').value ? startOfDay(parseInputDate(document.getElementById('dateFrom').value)) : null;
  const dt = document.getElementById('dateTo').value ? endOfDay(parseInputDate(document.getElementById('dateTo').value)) : null;
  const hoy = parseInputDate(new Date(colombianTime(new Date()).day * dayLength).toISOString().slice(0,10));
  const hasCustomDateRange = Boolean(df || dt);
  const hideNoFood = document.getElementById('hideNoFood')?.checked;
  const paymentFilter = normalizeText(document.getElementById('paymentFilter')?.value || '');
  const floorFilter = document.getElementById('floorFilter')?.value || '';

  let rows = dataRows.filter(r=>{
    let ok = true;
    const fechaOk = r.FECHA instanceof Date;

    if(s && !matchesEventSearch(r,s,field)) return false;
    if(df) ok = ok && fechaOk && r.FECHA >= df;
    if(dt) ok = ok && fechaOk && r.FECHA <= dt;

    ok = ok && window.RPTEventQuery.matchesCategory(r,currentFilter,{hasCustomDateRange,now:hoy});
    if(paymentFilter) ok = ok && normalizeText(r['MEDIO DE PAGO']).includes(paymentFilter);
    if(floorFilter) ok = ok && getFloorLabel(r) === floorFilter;
    if(!ok) return false;
    if(hideNoFood){
      const alimentacionText = normalizeText(`${r['HORARIO AYB'] || ''} ${r['DESCRIPCION ALIMENTACION'] || ''}`);
      if(alimentacionText.includes('SIN ALIMENTACION')) ok = false;
    }
    return ok;
  });

  if(lastResult && rows.length === lastResult.length && rows.every((row,i)=>row===lastResult[i])) return;
  const visualRows = sortRowsByScenarioWithinDate(rows);

  renderTable(visualRows);
  lastResult = rows;
  updateDashboard(rows);
  document.getElementById('captionFiltro').textContent = buildFilterSummary(rows);
}

function setActiveFilter(filterName){
  currentFilter = filterName;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  document.querySelector(`.chip[data-filter="${filterName}"]`)?.classList.add('active');
}

function normalizeText(value){
  return text(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

function updatePaymentOptions(){
  const select = document.getElementById('paymentFilter');
  if(!select) return;

  const currentValue = select.value;
  const medios = [...new Set(dataRows
    .map(row => text(row['MEDIO DE PAGO']).trim())
    .filter(Boolean))]
    .sort((a,b) => a.localeCompare(b, 'es', {sensitivity:'base'}));

  select.innerHTML = '<option value="">Todos los medios de pago</option>' +
    medios.map(medio => `<option value="${escapeHtml(medio)}">${escapeHtml(medio)}</option>`).join('');

  if(medios.some(medio => medio === currentValue)){
    select.value = currentValue;
  }
}

function getFloorLabel(row){
  const esc = normalizeText(row?.['ESCENARIO ASIGNADO'] || row || '');
  if(!esc) return '';

  const pisoMap = [
    {label:'Primer piso', words:['PRIMER PISO','PISO 1','PISO UNO']},
    {label:'Segundo piso', words:['SEGUNDO PISO','PISO 2','PISO DOS']},
    {label:'Tercer piso', words:['TERCER PISO','TERCERO PISO','PISO 3','PISO TRES']},
    {label:'Cuarto piso', words:['CUARTO PISO','PISO 4','PISO CUATRO']},
    {label:'Quinto piso', words:['QUINTO PISO','PISO 5','PISO CINCO']},
    {label:'Sexto piso', words:['SEXTO PISO','PISO 6','PISO SEIS']},
    {label:'Séptimo piso', words:['SEPTIMO PISO','PISO 7','PISO SIETE']},
    {label:'Octavo piso', words:['OCTAVO PISO','PISO 8','PISO OCHO']},
    {label:'Noveno piso', words:['NOVENO PISO','PISO 9','PISO NUEVE']},
    {label:'Décimo piso', words:['DECIMO PISO','PISO 10','PISO DIEZ']}
  ];

  const detected = pisoMap.find(piso => piso.words.some(word => esc.includes(word)));
  if(detected) return detected.label;

  // Mantiene el criterio que ya usaba la aplicación: salones sin marca de tercer piso se tratan como segundo piso.
  if(esc.includes('SALON')) return 'Segundo piso';

  return 'Sin piso definido';
}

function updateFloorOptions(){
  const select = document.getElementById('floorFilter');
  if(!select) return;

  const currentValue = select.value;
  const pisos = [...new Set(dataRows
    .map(row => getFloorLabel(row))
    .filter(Boolean))]
    .sort((a,b) => a.localeCompare(b, 'es', {sensitivity:'base'}));

  select.innerHTML = '<option value="">Todos los pisos</option>' +
    pisos.map(piso => `<option value="${escapeHtml(piso)}">${escapeHtml(piso)}</option>`).join('');

  if(pisos.some(piso => piso === currentValue)){
    select.value = currentValue;
  }
}

function parseMoneyValue(value){
  if(value === undefined || value === null || value === '') return 0;
  if(typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const raw = String(value).trim();
  if(!raw) return 0;
  const cleaned = raw
    .replace(/[^\d,.-]/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getInvoiceAmount(row){
  const keys = Object.keys(row || {});
  const candidates = keys.filter(key => {
    const k = normalizeText(key);
    return k === 'VALOR' ||
      k === 'TOTAL' ||
      k.includes('VALOR FACTURADO') ||
      k.includes('TOTAL FACTURADO') ||
      (k.includes('VALOR') && (k.includes('TOTAL') || k.includes('FACT')));
  });

  return candidates.reduce((sum, key) => sum + parseMoneyValue(row[key]), 0);
}

function buildFilterSummary(rows){
  const total = rows.length;
  const pax = rows.reduce((sum, row) => sum + (parseInt(row['CANTIDAD DE PERSONAS'], 10) || 0), 0);
  const medios = {};

  rows.forEach(row => {
    const medio = text(row['MEDIO DE PAGO']).trim() || 'Sin medio de pago';
    medios[medio] = (medios[medio] || 0) + 1;
  });

  const parts = [
    `Total eventos: ${total.toLocaleString('es-CO')}`,
    `Personas: ${pax.toLocaleString('es-CO')}`
  ];

  Object.entries(medios)
    .sort((a,b) => a[0].localeCompare(b[0], 'es', {sensitivity:'base'}))
    .forEach(([medio, cantidad]) => {
      parts.push(`${medio}: ${cantidad.toLocaleString('es-CO')}`);
    });

  const totalFacturado = rows.reduce((sum, row) => sum + getInvoiceAmount(row), 0);
  if(totalFacturado > 0){
    parts.push(`Facturado: ${totalFacturado.toLocaleString('es-CO', {style:'currency', currency:'COP', maximumFractionDigits:0})}`);
  }

  return parts.join(' | ');
}

function canonicalHeader(header){
  const h = normalizeText(header);

  if(h === 'FECHA' || h.includes('FECHA DEL EVENTO') || h === 'DIA') return 'FECHA';
  if(h.includes('ESCENARIO')) return 'ESCENARIO ASIGNADO';
  if(h.includes('HORARIO') && h.includes('EVENTO')) return 'HORARIO DEL EVENTO';
  if(h.includes('NOMBRE') && h.includes('EMPRESA')) return 'NOMBRE DE LA EMPRESA';
  if(h === 'EMPRESA') return 'NOMBRE DE LA EMPRESA';
  if(h.includes('CANTIDAD') && h.includes('PERSONAS')) return 'CANTIDAD DE PERSONAS';
  if(h.includes('PAX')) return 'CANTIDAD DE PERSONAS';
  if(h.includes('HORARIO') && (h.includes('AYB') || h.includes('A&B') || h.includes('A Y B'))) return 'HORARIO AYB';
  if(h.includes('DESCRIPCION') && h.includes('ALIMENTACION')) return 'DESCRIPCION ALIMENTACION';
  if(h.includes('ALIMENTACION')) return 'DESCRIPCION ALIMENTACION';
  if(h.includes('ACOMODACION')) return 'ACOMODACION';
  if(h.includes('MODALIDAD') && h.includes('SERVICIO')) return 'MODALIDAD DE SERVICIO';
  if(h.includes('MODALIDAD')) return 'MODALIDAD DE SERVICIO';
  if(h.includes('MEDIO') && h.includes('PAGO')) return 'MEDIO DE PAGO';
  if(h.includes('OBSERVACION')) return 'OBSERVACION';
  if(h.includes('ESTADO') || h.includes('STATUS')) return 'ESTADO';

  return h;
}

function isKnownMonthSheet(sheetName){
  const nombre = normalizeText(sheetName);
  const meses = [
    'ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO',
    'JULIO','AGOSTO','SEPTIEMBRE','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'
  ];
  return meses.some(mes => nombre.includes(mes));
}

function findHeaderRowIndex(rows){
  return rows.findIndex(row => {
    const headers = row.map(canonicalHeader);
    return headers.includes('FECHA') &&
      headers.includes('ESCENARIO ASIGNADO') &&
      headers.includes('NOMBRE DE LA EMPRESA');
  });
}

function normalizeWorkbookRow(row, headers, sheetName){
  const obj = {};
  headers.forEach((header, index) => {
    if(!header) return;
    obj[header] = row[index] ?? '';
  });

  const fecha = parseExcelDate(obj['FECHA']);

  return {
    ...obj,
    HOJA_ORIGEN: sheetName,
    FECHA: fecha,
    ESTADO: normalizeEstado(obj['ESTADO'])
  };
}

function rowHasUsefulData(rowObj){
  return Boolean(
    rowObj.FECHA ||
    text(rowObj['NOMBRE DE LA EMPRESA']).trim() ||
    text(rowObj['ESCENARIO ASIGNADO']).trim()
  );
}

let loadedSheetNames = [];

function processWorkbook(workbook){
  const rowsFromWorkbook = [];
  const loaded = [];
  const ignored = [];

  workbook.SheetNames.forEach(nombreHoja => {
    const sheet = workbook.Sheets[nombreHoja];
    const datos = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: '',
      raw: true,
      blankrows: false
    });

    if(!datos.length){
      ignored.push(nombreHoja);
      return;
    }

    const headerIndex = findHeaderRowIndex(datos);
    const isMonth = isKnownMonthSheet(nombreHoja);

    // Se cargan todas las hojas que tengan encabezados de agenda.
    // Si una hoja mensual tiene filas vacías arriba, también se detecta por encabezados.
    if(headerIndex === -1){
      ignored.push(nombreHoja);
      return;
    }

    const headers = datos[headerIndex].map(canonicalHeader);
    const sheetRows = datos
      .slice(headerIndex + 1)
      .filter(row => row.some(cell => text(cell).trim() !== ''))
      .map(row => normalizeWorkbookRow(row, headers, nombreHoja))
      .filter(rowHasUsefulData);

    if(sheetRows.length){
      rowsFromWorkbook.push(...sheetRows);
      loaded.push(nombreHoja);
    }else if(isMonth){
      // La hoja mensual existe, pero no tiene eventos útiles todavía.
      loaded.push(nombreHoja);
    }else{
      ignored.push(nombreHoja);
    }
  });

  if(rowsFromWorkbook.length === 0){
    throw new Error('No se encontraron eventos válidos en las hojas del archivo. Verifica que las hojas tengan FECHA, ESCENARIO ASIGNADO y NOMBRE DE LA EMPRESA.');
  }

  dataRows = chronologicalRows(rowsFromWorkbook.slice());
  loadedSheetNames = [...new Set(loaded)];
  updatePaymentOptions();
  updateFloorOptions();

  localStorage.setItem('eventData', JSON.stringify(rowsFromWorkbook));
  localStorage.setItem('eventDataSheets', JSON.stringify(loadedSheetNames));
  localStorage.setItem('eventDataUpdatedAt', new Date().toISOString());
  window.dispatchEvent(new Event('rptAgendaDocumentos'));

  setActiveFilter('Actuales');
  applyFilters();

  const mensajeHojas = loadedSheetNames.length ? ` Hojas cargadas: ${loadedSheetNames.join(', ')}.` : '';
  showToast(`Archivo actualizado: ${dataRows.length} eventos.${mensajeHojas}`, 'success');
}

function loadWorkbookFromArrayBuffer(buffer){
  if(!window.RPTAdminAccess?.hasAccess()){showToast('Acción restringida.','info');return;}
  const data = new Uint8Array(buffer);
  const wb = XLSX.read(data, { type: 'array', cellDates: false, cellText: false });
  processWorkbook(wb);
}

// Carga y procesamiento de archivos Excel
document.getElementById('fileInput').addEventListener('change', e => {
  if(!window.RPTAdminAccess?.hasAccess()){e.target.value='';showToast('Acción restringida.','info');return;}
  const f = e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  showPreloader();
  reader.onload = async ev => {
    try {
      await window.ExcelFileSync.ensureReader();
      loadWorkbookFromArrayBuffer(ev.target.result);
      showToast('Archivo cargado correctamente');
    } catch (err) {
      console.error(err);
      showToast(err?.message || 'Error al leer el archivo', 'error');
    } finally {
      setTimeout(hidePreloader, 350);
    }
  };
  reader.readAsArrayBuffer(f);
  e.target.value = '';
});

// Eventos de interfaz
function syncPreviewTable(opening=false){
  // Solo se necesita una segunda tabla mientras la vista previa está abierta.
  if(!opening && !document.getElementById('previewModal')?.classList.contains('open'))return;
  const sourceTable = document.getElementById('dataTable');
  const previewHost = document.getElementById('previewTableHost');
  if(!sourceTable || !previewHost) return;

  const clonedTable = sourceTable.cloneNode(true);
  clonedTable.id = 'previewDataTable';
  previewHost.innerHTML = '';
  previewHost.appendChild(clonedTable);
}

function openPreviewModal(){
  const modal = document.getElementById('previewModal');
  if(!modal) return;
  syncPreviewTable(true);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('preview-open');
}

function closePreviewModal(){
  const modal = document.getElementById('previewModal');
  if(!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('preview-open');
  document.getElementById('previewTableHost')?.replaceChildren();
}

function syncFilterPanelButton(){
  const panel = document.getElementById('filterPanel');
  const btn = document.getElementById('toggleFiltersBtn');
  if(!panel || !btn) return;
  const isCollapsed = panel.classList.contains('filters-collapsed');
  btn.textContent = isCollapsed ? 'Mostrar filtros' : 'Ocultar filtros';
  btn.setAttribute('aria-expanded', String(!isCollapsed));
}

function toggleFilterPanel(){
  const panel = document.getElementById('filterPanel');
  if(!panel) return;
  panel.classList.toggle('filters-collapsed');
  syncFilterPanelButton();
}

function syncFoodFilterStatus(){
  const chk = document.getElementById('hideNoFood');
  const status = document.getElementById('foodFilterStatus');
  if(!chk || !status) return;
  status.textContent = chk.checked ? 'Ocultando sin alimentación' : 'Todos visibles';
}


document.getElementById('search').addEventListener('input',applyFilters);
document.getElementById('searchBy').addEventListener('change', applyFilters);
function shiftDates(delta){
  const from = document.getElementById('dateFrom');
  const to = document.getElementById('dateTo');
  const anchor = from.valueAsDate || to.valueAsDate || new Date(colombianTime(new Date()).day * dayLength);
  const end = to.valueAsDate || anchor;
  from.valueAsDate = new Date(anchor.getTime() + delta * dayLength);
  to.valueAsDate = new Date(end.getTime() + delta * dayLength);
  applyDateRangeFilter();
}
document.getElementById('prevDate').addEventListener('click', ()=>shiftDates(-1));
document.getElementById('nextDate').addEventListener('click', ()=>shiftDates(1));
document.getElementById('toggleFiltersBtn')?.addEventListener('click', toggleFilterPanel);
document.getElementById('btnPreview')?.addEventListener('click', openPreviewModal);
document.getElementById('closePreview')?.addEventListener('click', closePreviewModal);
document.getElementById('previewModal')?.addEventListener('click', event => {
  if(event.target?.id === 'previewModal') closePreviewModal();
});
document.addEventListener('keydown', event => {
  if(event.key === 'Escape') closePreviewModal();
});
document.getElementById('hideNoFood')?.addEventListener('change', () => {
  syncFoodFilterStatus();
  applyFilters();
});
function applyDateRangeFilter(){
  const hasDate = Boolean(
    document.getElementById('dateFrom')?.value ||
    document.getElementById('dateTo')?.value
  );

  // Al escoger fechas, se abandona el filtro predeterminado de futuros para
  // permitir consultar cualquier día anterior o posterior.
  if(hasDate && currentFilter === 'Actuales') setActiveFilter('Todos');
  applyFilters();
}

document.getElementById('dateFrom').addEventListener('change', applyDateRangeFilter);
document.getElementById('dateTo').addEventListener('change', applyDateRangeFilter);
document.getElementById('paymentFilter')?.addEventListener('change', applyFilters);
document.getElementById('floorFilter')?.addEventListener('change', applyFilters);
document.getElementById('resetBtn').addEventListener('click',()=>{
  document.getElementById('search').value='';
  document.getElementById('searchBy').value='';
  document.getElementById('dateFrom').value='';
  document.getElementById('dateTo').value='';
  const paymentSelect = document.getElementById('paymentFilter');
  if(paymentSelect) paymentSelect.value='';
  const floorSelect = document.getElementById('floorFilter');
  if(floorSelect) floorSelect.value='';
  const chk=document.getElementById('hideNoFood');
  if(chk) chk.checked=false;
  syncFoodFilterStatus();
  setActiveFilter('Actuales');
  applyFilters();
  showToast('Filtros restablecidos correctamente.', 'success');
});

document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{
  document.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));
  c.classList.add('active'); currentFilter=c.dataset.filter; applyFilters();
}));

async function refreshRowsFromSharedStorage(showMessage=false){
  const guardado = localStorage.getItem('eventData');
  if(!guardado){
    lastResult = null;
    dataRows = [];
    renderTable([]);
    return false;
  }

  // Las instalaciones antiguas pueden tener fechas numéricas de Excel.
  if(!window.XLSX&&/"FECHA"\s*:\s*\d/.test(guardado)){
    try{await window.ExcelFileSync.ensureReader()}
    catch(error){window.RPTPageLoad?.fail(error.message);return null}
    if(localStorage.getItem('eventData')!==guardado)return refreshRowsFromSharedStorage(showMessage);
  }
  try{
    const savedDateDays = new Map();
    const loaded = JSON.parse(guardado).map(record => {
      const row = {...record, FECHA:record.FECHA ? parseExcelDate(record.FECHA) : null};
      if(typeof record.FECHA === 'string' && /T.*(?:Z|[+-]\d\d:?\d\d)$/i.test(record.FECHA)){
        if(!savedDateDays.has(record.FECHA)){
          const instant = new Date(record.FECHA);
          savedDateDays.set(record.FECHA, Number.isFinite(instant.getTime()) ? colombianTime(instant).day : null);
        }
        const day = savedDateDays.get(record.FECHA);
        eventDateInstants.set(row, day);
        if(day!==null) row.FECHA = parseInputDate(new Date(day * dayLength).toISOString().slice(0,10));
      }
      return row;
    });
    const sheets = JSON.parse(localStorage.getItem('eventDataSheets') || '[]');
    dataRows = chronologicalRows(loaded);
    loadedSheetNames = sheets;
    updatePaymentOptions();
    updateFloorOptions();
    applyFilters();
    if(showMessage) showToast(`Datos actualizados automáticamente: ${dataRows.length} eventos.`, 'success');
    return true;
  }catch(error){
    console.error(error);
    showToast('No fue posible abrir la copia guardada. Comprueba el Archivo Maestro.', 'error');
    return false;
  }
}

window.addEventListener('DOMContentLoaded',async()=>{
  syncFoodFilterStatus();
  syncFilterPanelButton();
  const result=await refreshRowsFromSharedStorage(false);
  if(result===null)return;
  if(result) showToast('Datos cargados del historial');
  hidePreloader();
});

window.addEventListener('eventDataUpdated', () => refreshRowsFromSharedStorage(true));

document.getElementById('btnLoad').addEventListener('click', () => {
  if(!window.RPTAdminAccess?.hasAccess()){showToast('Acción restringida.','info');return;}
  if(window.ExcelFileSync) window.ExcelFileSync.chooseFile();
  else document.getElementById('fileInput').click();
});

document.getElementById('btnLoadSample')?.addEventListener('click', async () => {
  try {
    showToast('Cargando base incluida...');
    const response = await fetch('data/MIN_PRODUCTIVIDAD_TACTICA_34.xlsx');
    if(!response.ok) throw new Error('No se pudo abrir el archivo incluido');
    const buffer = await response.arrayBuffer();
    await window.ExcelFileSync.ensureReader();
    loadWorkbookFromArrayBuffer(buffer);
    showToast('Base incluida cargada correctamente');
  } catch (err) {
    console.error(err);
    showToast(err?.message || 'Abre el proyecto con Live Server para cargar la base incluida', 'error');
  }
});


/* Botones adicionales y regreso automático al inicio */
const HOME_URL = 'index.html';
const INACTIVITY_LIMIT_MS = 5 * 60 * 1000; // 5 minutos de inactividad

let inactivityTimer = null;

function volverAlInicio(){
  if(window.RPTAgendaDialog?.hasPendingChanges()&&!confirm('Hay una observación sin guardar. ¿Quieres volver al inicio y descartarla?'))return;
  window.location.href = HOME_URL;
}

function resetInactivityTimer(){
  clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(()=>{if(window.RPTAgendaDialog?.hasPendingChanges())resetInactivityTimer();else volverAlInicio();}, INACTIVITY_LIMIT_MS);
}

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnInicio')?.addEventListener('click', volverAlInicio);
  document.getElementById('btnPrint')?.addEventListener('click', () => window.print());

  ['click','mousemove','keydown','scroll','touchstart','input','change'].forEach(eventName => {
    document.addEventListener(eventName, resetInactivityTimer, { passive: true });
  });

  resetInactivityTimer();
});
