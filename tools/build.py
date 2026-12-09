"""Construcción reproducible sin dependencias. Solo dist/ se publica."""
from pathlib import Path
import json,hashlib,shutil,re
app=Path(__file__).resolve().parent.parent
sha=lambda b:hashlib.sha256(b).hexdigest()
version='6.0.0';date='2026-12-08'
system=app/'js/system-version.js'
system.write_text("export const SYSTEM_VERSION = '6.0.0';\nexport const RELEASE_DATE = '2026-12-08';\nexport const RELEASE_NAME = 'Enterprise Operations System';\nexport const PROTECTED_MODULES = Object.freeze({});\nexport function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}\n",encoding='utf-8')
(app/'js/release-info.js').write_text("export const RELEASE_VERSION='6.0.0';\n",encoding='utf-8')
# Source is the original verifier; only the generated release descriptor changes.
sw=(app/'sw.js').read_text(encoding='utf-8');worker=(app/'js/release-worker.js').read_text(encoding='utf-8')
tail=sw[sw.index('function notificationUrl'):]
allowed=[p for p in app.rglob('*') if p.is_file() and p.relative_to(app).parts[0] in ['js','css','assets','data']]
allowed=[p for p in allowed if p.suffix.lower() not in ['.xlsx','.xls','.csv'] and p.name!='eventos_publicos.json']
allowed+=[p for p in app.iterdir() if p.is_file() and (p.suffix in ['.html','.webmanifest'] or p.name in ['.nojekyll','.gitattributes','release-history.json'])]
assets=[{'path':p.relative_to(app).as_posix(),'sha256':sha(p.read_bytes())} for p in sorted(allowed,key=lambda p:p.relative_to(app).as_posix())]
release={'version':version,'assets':assets};digest=sha(json.dumps(release,separators=(',',':'),ensure_ascii=False).encode());release['digest']=digest
(app/'release.json').write_text(json.dumps(release,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
(app/'sw.js').write_text('const RELEASE = '+json.dumps(release,ensure_ascii=False,separators=(',',':'))+';\n'+worker+'\n'+tail,encoding='utf-8')
dist=app/'dist';dist.mkdir(exist_ok=True)
# All generated targets are resolved under dist; obsolete files are not published.
targets={entry['path'] for entry in assets}|{'release.json','sw.js','data/eventos_publicos.json'}
for p in dist.rglob('*'):
 if p.is_file() and p.relative_to(dist).as_posix() not in targets:p.unlink()
for name in targets:
 target=dist/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(app/name,target)
print(json.dumps({'version':version,'resources':len(assets),'digest':digest,'publicFiles':len(targets)},ensure_ascii=False))
