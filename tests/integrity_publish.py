"""Regresión de los bytes que GitHub publica; no se normaliza al verificar."""
from pathlib import Path
import unittest,tempfile,subprocess,shutil,json,hashlib,zipfile,sys

ROOT=Path(__file__).resolve().parent.parent
ARTIFACTS=ROOT/'tests/artifacts'
ARTIFACTS.mkdir(parents=True,exist_ok=True)
TEXT={'.html','.css','.js','.json','.webmanifest','.svg','.txt','.xml','.map'}
sha=lambda data:hashlib.sha256(data).hexdigest()

def verify(folder):
    release=json.loads((folder/'release.json').read_bytes())
    for item in release['assets']:
        assert sha((folder/item['path']).read_bytes())==item['sha256'],item['path']
    canonical=json.dumps({'version':release['version'],'assets':release['assets']},ensure_ascii=False,separators=(',',':')).encode()
    assert sha(canonical)==release['digest']
    first=(folder/'sw.js').read_bytes().split(b'\n',1)[0]
    assert json.loads(first[len(b'const RELEASE = '):-1])==release
    return release

def git(folder,*args):
    run=subprocess.run(['git','-c','core.longpaths=true',*args],cwd=folder,capture_output=True,text=True,check=True)
    return run.stdout.strip()

class PublicationIntegrity(unittest.TestCase):
    def temporary(self):
        owner=tempfile.TemporaryDirectory(prefix='rpt-lf-',dir=ARTIFACTS)
        location=Path(owner.name).resolve()
        self.assertTrue(location.is_relative_to(ARTIFACTS.resolve()))
        self.addCleanup(owner.cleanup)
        return location

    def fixture(self,folder):
        for name in ['js','css','assets','data','tools']:
            shutil.copytree(ROOT/name,folder/name)
        for file in ROOT.iterdir():
            if file.is_file() and (file.suffix in ['.html','.json','.webmanifest'] or file.name in ['.gitattributes','.nojekyll','sw.js']):
                shutil.copyfile(file,folder/file.name)
        for file in folder.rglob('*'):
            if file.is_file() and (file.suffix.lower() in TEXT or file.name in ['.gitattributes','.nojekyll']):
                file.write_bytes(file.read_bytes().replace(b'\r\n',b'\n').replace(b'\n',b'\r\n'))

    def test_windows_inputs_are_normalized_before_hashing(self):
        folder=self.temporary();self.fixture(folder)
        before=(folder/'asistente.html').read_bytes()
        self.assertIn(b'\r\n',before)
        subprocess.run([sys.executable,str(folder/'tools/build.py')],check=True,capture_output=True)
        descriptor=verify(folder/'dist')
        after=(folder/'dist/asistente.html').read_bytes()
        self.assertEqual(after,before.replace(b'\r\n',b'\n'))
        self.assertEqual((folder/'asistente.html').read_bytes(),after)
        self.assertNotIn(b'\r',after)
        self.assertEqual(descriptor['version'],json.loads((ROOT/'package.json').read_bytes())['version'])
        self.assertEqual((folder/'dist/assets/agenda-brand/icon-512.png').read_bytes(),(ROOT/'assets/agenda-brand/icon-512.png').read_bytes())
        for item in descriptor['assets']:
            if Path(item['path']).suffix.lower() in TEXT:self.assertNotIn(b'\r',(folder/'dist'/item['path']).read_bytes(),item['path'])

    def test_git_autocrlf_does_not_change_any_published_hash(self):
        evidence=[]
        for mode in ['true','false']:
            with self.subTest(core_autocrlf=mode):
                folder=self.temporary();published=folder/'site';shutil.copytree(ROOT/'dist',published)
                git(published,'init','--quiet');git(published,'config','core.autocrlf',mode)
                git(published,'add','--all');tree=git(published,'write-tree')
                archive=folder/'git-publication.zip';git(published,'archive','--format=zip','--output',str(archive),tree)
                with zipfile.ZipFile(archive) as bundle:
                    descriptor=json.loads(bundle.read('release.json'))
                    for item in descriptor['assets']:
                        self.assertEqual(sha(bundle.read(item['path'])),item['sha256'],item['path'])
                    self.assertEqual(bundle.read('asistente.html'),(ROOT/'dist/asistente.html').read_bytes())
                    self.assertEqual(json.loads(bundle.read('sw.js').split(b'\n',1)[0][len(b'const RELEASE = '):-1]),descriptor)
                    self.assertIsNone(bundle.testzip())
                    if mode=='true':
                        candidate=Path(tempfile.mkdtemp(prefix='git-site-',dir=ARTIFACTS)).resolve()
                        self.assertTrue(candidate.is_relative_to(ARTIFACTS.resolve()))
                        for entry in bundle.infolist():
                            target=(candidate/entry.filename).resolve()
                            self.assertTrue(target.is_relative_to(candidate))
                            if entry.is_dir():target.mkdir(parents=True,exist_ok=True)
                            else:target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(bundle.read(entry))
                        verify(candidate)
                        (ARTIFACTS/'git-candidate.txt').write_bytes(str(candidate).encode('utf-8'))
                evidence.append({'core.autocrlf':mode,'resources':len(descriptor['assets']),'verified':True,'digest':descriptor['digest']})
        (ARTIFACTS/'git-publication-results.json').write_bytes(json.dumps(evidence,indent=2).encode())

    def test_rebuilding_is_byte_identical(self):
        before={path.relative_to(ROOT/'dist').as_posix():sha(path.read_bytes()) for path in (ROOT/'dist').rglob('*') if path.is_file()}
        subprocess.run([sys.executable,str(ROOT/'tools/build.py')],check=True,capture_output=True)
        after={path.relative_to(ROOT/'dist').as_posix():sha(path.read_bytes()) for path in (ROOT/'dist').rglob('*') if path.is_file()}
        self.assertEqual(before,after)
        verify(ROOT/'dist')

    def test_modified_content_remains_rejected(self):
        folder=self.temporary();shutil.copytree(ROOT/'dist',folder/'site')
        target=folder/'site/asistente.html';target.write_bytes(target.read_bytes()+b'<!-- QA changed -->')
        with self.assertRaises(AssertionError):verify(folder/'site')

if __name__=='__main__':unittest.main(verbosity=2)
