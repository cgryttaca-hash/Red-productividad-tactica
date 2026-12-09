from pathlib import Path
import hashlib,json,re,sys
app=Path(__file__).resolve().parent.parent;dist=app/'dist'
release=json.loads((dist/'release.json').read_text(encoding='utf-8'))
assert release['version']=='6.0.0'
for item in release['assets']:
 name,digest=item['path'],item['sha256']
 assert '..' not in Path(name).parts and not name.startswith('/')
 assert hashlib.sha256((dist/name).read_bytes()).hexdigest()==digest,name
canonical=json.dumps({'version':release['version'],'assets':release['assets']},ensure_ascii=False,separators=(',',':')).encode()
assert hashlib.sha256(canonical).hexdigest()==release['digest']
for name in ['functions','tests','tools','node_modules','.env.demo-rpt6']:
 assert not list(dist.rglob(name)),name
assert 'Admin2026' not in ''.join(p.read_text(encoding='utf-8') for p in dist.rglob('*.js'))
if '--production' in sys.argv:
 config=(dist/'js/enterprise-config.js').read_text(encoding='utf-8')
 assert re.search(r"apiBaseUrl\s*:\s*['\"]https://[^'\"]+",config),'Configura y prueba la API antes de publicar.'
 check=(dist/'js/firebase-config.js').read_text(encoding='utf-8')
 assert not re.search(r"FIREBASE_APP_CHECK_SITE_KEY\s*=\s*['\"]['\"]",check),'Configura App Check antes de publicar.'
print(json.dumps({'version':release['version'],'verifiedAssets':len(release['assets']),'digest':release['digest'],'productionGate':'checked' if '--production' in sys.argv else 'not-requested'}))
