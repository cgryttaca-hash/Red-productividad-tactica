"""Inventario de accesos generado durante la construcción."""
from pathlib import Path
import json, re
from html import unescape
app=Path(__file__).resolve().parents[1]
pages=dict(index='Centro Operativo',eventos='Agenda de Eventos',calendario='Calendario de Eventos',minuta='Minuta',agenda_movil='Agenda Móvil',agendas='Agendas',cumpleanos='Cumpleaños')
permissions={}
def add(id,label,admin=False):
 permissions.setdefault(id,dict(id=id,label=label,admin=admin))
for p,l in pages.items():add(p,l)
add('control','Control M · Publicaciones')
add('master','Archivo Maestro · Publicación del propietario',True)
for p in ('minuta','agendas','eventos','calendario','cumpleanos','agenda_movil'):add(p+'.print',pages[p]+' · Imprimir')
add('minuta.edit','Minuta · Editar Coworking')
add('eventos.export','Agenda · Exportar Excel')
add('agendas.contacts','Agendas · Editar el contacto del ejecutivo')
add('agendas.shortcut','Agendas · Atajo Ctrl + A')
alias={'btnLoad':'import','exportAgendaExcel':'export','btnPrint':'print','addCoworkRow':'edit','row-delete':'edit','btnPreview':'print'}
for path in sorted(app.glob('*.html')):
 p=path.stem
 if p in ['404','login','mantenimiento','offline']:continue
 if p not in pages:add(p,p.capitalize(),True)
 def button(m):
  attrs,body=m.groups()
  attr=lambda name: (re.search(r'\b'+name+r'="([^"]+)"',attrs) or [None,''])[1]
  name=attr('id') or ('row-delete' if 'row-delete' in attrs else '')
  if name in ['btnInicio','btnBack','logoutButton','closeNextEventsModal','closePreview','mobileCloseDetail','editBirthday'] or p=='index':return m[0]
  label=attr('aria-label') or attr('title') or unescape(re.sub('<[^>]*>','',body)).strip()[:60] or name
  if not name and (not label or any(s in attrs for s in ['data-step','data-view','data-filter','data-agendas-filter']) or 'Cerrar' in label):return m[0]
  code=attr('data-policy') or (p+'.'+alias.get(name,name or re.sub(r'\W+','_',label)))
  add(code,pages.get(p,p.capitalize())+' · '+label,p not in pages or name=='btnLoad')
  if p not in pages or attr('data-policy'):return m[0]
  return '<button data-policy="'+code+'"'+attrs+'>'+body+'</button>'
 s=path.read_text(encoding='utf8')
 out=re.sub(r'<button\b([^>]*)>(.*?)</button>',button,s,flags=re.S)
 if s!=out:path.write_bytes(out.encode())
for path in sorted((app/'js').glob('*.js')):
 s=path.read_text(encoding='utf8')
 for id in re.findall(r'''(?:data-policy=|\.can\()['"]([a-zA-Z0-9_.-]+)['"]''',s):add(id,id)
 for fn in re.findall(r'(?:^|\n)export\s+(?:async\s+)?function\s+(\w+)',s):add('internal.'+path.stem+'.'+fn,path.stem+' · '+fn,True)
(app/'functions/permissions.json').write_bytes((json.dumps(list(permissions.values()),ensure_ascii=False,indent=1)+'\n').encode())
web_key=re.search(r'''apiKey\s*:\s*['"]([^'"]+)''',(app/'js/firebase-config.js').read_text(encoding='utf8'))[1]
(app/'functions/auth-config.json').write_bytes(json.dumps({'webKey':web_key}).encode())
owner=json.loads((app/'functions/version.json').read_bytes())['owner']
(app/'tests/emuladores/firestore.rules').write_bytes((app/'firestore.rules').read_bytes().replace(owner.encode(),b'demo-rpt-owner'))

for secondary in ['backend-avisos','backend-consulta']:
 for common in ['permissions.json','policy.js','version.json','access.js']:
  (app/secondary/'functions'/common).write_bytes((app/'functions'/common).read_bytes())
