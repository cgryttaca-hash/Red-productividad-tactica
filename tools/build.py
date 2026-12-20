"""Construcción reproducible. Calcular SHA-256 sobre los bytes finales LF."""
from pathlib import Path
import json,hashlib,shutil,re

app=Path(__file__).resolve().parent.parent
import runpy
runpy.run_path(str(app/'tools/catalog.py'))
TEXT_SUFFIXES={'.html','.htm','.css','.js','.json','.webmanifest','.svg','.txt','.xml','.map'}
TEXT_NAMES={'.gitattributes','.nojekyll'}
sha=lambda data:hashlib.sha256(data).hexdigest()

def utf8(path,text):
    # write_text() usa CRLF por defecto en Windows; no dejar que cambie el artefacto.
    path.write_bytes(text.replace('\r\n','\n').replace('\r','\n').encode('utf-8'))

def normalize(path):
    if path.suffix.lower() not in TEXT_SUFFIXES and path.name not in TEXT_NAMES:
        return
    original=path.read_bytes()
    original.decode('utf-8')
    canonical=original.replace(b'\r\n',b'\n').replace(b'\r',b'\n')
    if canonical!=original:path.write_bytes(canonical)

version=json.loads((app/'package.json').read_bytes())['version']
if not re.fullmatch(r'\d+\.\d+\.\d+',version):raise ValueError('Versión no válida.')
history=json.loads((app/'release-history.json').read_bytes())
if history['releases'][0]['version']!=version:raise ValueError('La versión y el historial no coinciden.')
labels={r['version']:r['displayVersion'] for r in history['releases'] if 'displayVersion' in r}
display=json.loads((app/'package.json').read_bytes())['displayVersion']
if labels.get(version)!=display:raise ValueError('Revisa la versión comercial del historial.')
date=history['releases'][0]['date']
protected_paths=['eventos.html','js/eventos.js','css/eventos.css','minuta.html','js/minuta.js','css/minuta.css']
for name in protected_paths:normalize(app/name)
protected={name:sha((app/name).read_bytes()) for name in protected_paths}
utf8(app/'js/system-version.js',f"export const SYSTEM_VERSION = '{display}';\nexport const RELEASE_DATE = '{date}';\nexport const RELEASE_NAME = {json.dumps(history['releases'][0]['title'],ensure_ascii=False)};\nexport const PROTECTED_MODULES = Object.freeze("+json.dumps(protected,indent=2)+");\nexport function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}\n")
utf8(app/'js/release-info.js',f"export const RELEASE_VERSION='{version}';\nconst labels={json.dumps(labels)};\nexport const displayRelease=value=>labels[value]||value;\nexport const rememberLabel=(build,label)=>labels[build]=label;\n")

# Sincronizar las reglas de programación entre el navegador y el servicio.
push=app/'backend-avisos/functions'
if push.is_dir():
    normalize(app/'js/food-alerts-core.js')
    shutil.copyfile(app/'js/food-alerts-core.js',push/'food-alerts-core.mjs')
sw=(app/'sw.js').read_bytes().decode('utf-8')
worker=(app/'js/release-worker.js').read_bytes().decode('utf-8')
tail=sw[sw.index('function notificationUrl'):]
allowed=[p for folder in ['js','css','assets','data','consulta'] for p in (app/folder).rglob('*') if p.is_file()]
allowed=[p for p in allowed if p.suffix.lower() not in ['.xlsx','.xls','.csv'] and p.name not in {'eventos_publicos.json','release-worker.js'}]
allowed += [p for p in app.iterdir() if p.is_file() and (p.suffix in ['.html','.htm','.webmanifest'] or p.name=='release-history.json')]
allowed=sorted(allowed,key=lambda p:p.relative_to(app).as_posix())
if len({p.relative_to(app).as_posix() for p in allowed})!=len(allowed):raise ValueError('Recurso duplicado.')
for path in allowed:normalize(path)
assets=[{'path':p.relative_to(app).as_posix(),'sha256':sha(p.read_bytes())} for p in allowed]
previous=history['releases'][1] if len(history['releases'])>1 else None
if previous and tuple(map(int,version.split('.')))<=tuple(map(int,previous['version'].split('.'))):
    raise ValueError('La compilación debe ser posterior a la anterior.')
if not re.fullmatch(r'\d+\.\d+(?:\.\d+)?',display):raise ValueError('Versión comercial no válida.')
if previous and previous.get('displayVersion'):
    semver=lambda value:tuple((list(map(int,value.split('.')))+[0])[:3])
    if semver(display)<semver(previous['displayVersion']):raise ValueError('La versión comercial no puede retroceder.')
release={'version':version,'assets':assets}
release['digest']=sha(json.dumps(release,separators=(',',':'),ensure_ascii=False).encode('utf-8'))
descriptor=json.dumps(release,separators=(',',':'),ensure_ascii=False)
utf8(app/'release.json',descriptor)
utf8(app/'sw.js','const RELEASE = '+descriptor+';\n'+worker+'\n'+tail)

dist=app/'dist';dist.mkdir(exist_ok=True)
targets={entry['path'] for entry in assets}|{'.nojekyll','.gitattributes','release.json','sw.js','data/eventos_publicos.json'}
for path in dist.rglob('*'):
    if path.is_file() and path.relative_to(dist).as_posix() not in targets:path.unlink()
for name in sorted(targets):
    source=app/name
    normalize(source)
    target=dist/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(source,target)
# La copia nunca puede modificar los bytes verificados.
for item in assets:
    if sha((dist/item['path']).read_bytes())!=item['sha256']:raise RuntimeError('El artefacto cambió después de calcular su huella: '+item['path'])
print(json.dumps({'version':version,'resources':len(assets),'digest':release['digest'],'publicFiles':len(targets)},ensure_ascii=False))
