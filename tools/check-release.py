from pathlib import Path
import hashlib,json,re,sys
app=Path(__file__).resolve().parent.parent;dist=app/'dist'
release=json.loads((dist/'release.json').read_text(encoding='utf-8'))
assert release['version']==json.loads((app/'package.json').read_bytes())['version']
for item in release['assets']:
 name,digest=item['path'],item['sha256']
 assert '..' not in Path(name).parts and not name.startswith('/')
 assert hashlib.sha256((dist/name).read_bytes()).hexdigest()==digest,name
 if Path(name).suffix.lower() in {'.html','.css','.js','.json','.webmanifest','.svg','.txt','.xml','.map'} or name in {'.gitattributes','.nojekyll'}:
  assert b'\r' not in (dist/name).read_bytes(),'Finales de línea distintos de LF: '+name
canonical=json.dumps({'version':release['version'],'assets':release['assets']},ensure_ascii=False,separators=(',',':')).encode()
assert hashlib.sha256(canonical).hexdigest()==release['digest']
embedded=(dist/'sw.js').read_bytes().split(b'\n',1)[0]
assert embedded.startswith(b'const RELEASE = ') and embedded.endswith(b';')
assert json.loads(embedded[len(b'const RELEASE = '):-1])==release,'sw.js y release.json no coinciden'
for name in ['functions','tests','tools','node_modules','.env.demo-rpt6']:
 assert not list(dist.rglob(name)),name
assert 'Admin2026' not in ''.join(p.read_text(encoding='utf-8') for p in dist.rglob('*.js'))
if '--production' in sys.argv:
 config=(dist/'js/enterprise-config.js').read_text(encoding='utf-8')
 assert re.search(r"apiBaseUrl\s*:\s*['\"]https://[^'\"]+",config),'Configura y prueba la API antes de publicar.'
 check=(dist/'js/firebase-config.js').read_text(encoding='utf-8')
 assert not re.search(r"FIREBASE_APP_CHECK_SITE_KEY\s*=\s*['\"]['\"]",check),'Configura App Check antes de publicar.'
print(json.dumps({'version':release['version'],'verifiedAssets':len(release['assets']),'digest':release['digest'],'productionGate':'checked' if '--production' in sys.argv else 'not-requested'}))
