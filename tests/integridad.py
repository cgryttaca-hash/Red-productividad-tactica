from pathlib import Path
import re,json,hashlib,collections,posixpath
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
app=Path(__file__).resolve().parents[1]
dist=app/'dist'

def sha(data):return hashlib.sha256(data).hexdigest()
release=json.loads((dist/'release.json').read_bytes())
assert release['version']=='6.1.12'
assert sha(json.dumps({'version':release['version'],'assets':release['assets']},ensure_ascii=False,separators=(',',':')).encode())==release['digest']
assert (dist/'sw.js').read_bytes().startswith(b'const RELEASE = '+(dist/'release.json').read_bytes()+b';\n')
paths={r['path']:r['sha256'] for r in release['assets']}
assert len(paths)==len(release['assets']) and all(sha((dist/n).read_bytes())==h for n,h in paths.items())
count=collections.Counter()
missing=[]
controls=collections.defaultdict(list)
def check(n,v,kind):
    u=urlsplit(v);v=unquote(u.path)
    if u.scheme or u.netloc or not v or v.startswith('/') or ('$'+'{') in v:return
    path=posixpath.normpath(posixpath.join(posixpath.dirname(n),v))
    count[kind]+=1
    if not (dist/path).exists():missing.append((n,v))
class Parser(HTMLParser):
    def handle_starttag(self,t,a):
        a=dict(a)
        if a.get('id'):
            assert a['id'] not in self.seen,(self.n,a['id'])
            self.seen.add(a['id'])
        for attr in ('href','src','action'):
            if a.get(attr):check(self.n,a[attr],'HTML')
        if t in ['button','select','input','textarea','form']:controls[self.n].append(dict(tipo=t,id=a.get('id','')))
for n in paths:
    p=dist/n
    if p.suffix in ['.html','.htm']:
        parser=Parser();parser.n=n;parser.seen=set();parser.feed(p.read_text('utf-8'))
    if p.suffix=='.css':
        css=p.read_text('utf-8')
        assert css.count('{')==css.count('}'),n
        for m in re.findall(r"""url\(\s*['"]?([^'")]+)""",css):check(n,m,'CSS')
    if p.suffix=='.js' and not n.endswith('.min.js'):
        for m in re.findall(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"](\.{1,2}/[^'"]+)['"]""",p.read_text('utf-8')):check(n,m,'módulos JS')
    if p.suffix=='.webmanifest':
        m=json.loads(p.read_bytes())
        for v in [m['start_url'],*[i['src'] for i in m['icons']],*[i['url'] for i in m.get('shortcuts',[])]]:check(n,v,'PWA')
print('Referencias',dict(count),'faltantes',missing)
assert not missing
secrets=[b'-----BEGIN PRIVATE KEY-----',b'-----BEGIN RSA PRIVATE KEY-----']
for n in list(paths)+['sw.js','release.json']:
    data=(dist/n).read_bytes()
    assert not any(signature in data for signature in secrets),n
    assert not re.search(rb'"type"\s*:\s*"service_account"|sk-(?:proj-)?[A-Za-z0-9_-]{35,}',data),n
assert not [n for n in paths if any(x in n for x in ['backend-','tests/','.env','node_modules/'])]
print('Integridad verificada',len(paths))
