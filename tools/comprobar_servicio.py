"""Verificar el destino antes de publicar en GitHub Pages, sin enviar credenciales."""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import json,re,sys
root=Path(__file__).resolve().parents[1]
project=re.search(r'''projectId\s*:\s*["']([^"']+)''',(root/'js/firebase-config.js').read_text('utf8'))[1]
origin='https://cgryttaca-hash.github.io'
url='https://us-central1-'+project+'.cloudfunctions.net/rptPortal'
def main():
    print('Servicio de acceso',url)
    for method in ['OPTIONS','POST']:
        headers={'Origin':origin,'Content-Type':'application/json'}
        if method=='OPTIONS':
            headers.update({'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type,x-rpt-grant'})
        req=Request(url,method=method,headers=headers,data=b'{"action":"serviceStatus"}' if method=='POST' else None)
        with urlopen(req,timeout=18) as res:
            if res.headers.get('Access-Control-Allow-Origin')!=origin:
                raise ValueError('La función no autoriza el origen de GitHub Pages.')
            if method=='POST':
                data=json.load(res)
                release=json.loads((root/'package.json').read_bytes())['version']
                if data.get('version')!=release or data.get('auth')!='firebase':
                    raise ValueError('El servicio no corresponde a la versión del paquete.')
    print('La función responde y coincide con el paquete. Comprueba también el ingreso, las reglas y la cuenta propietaria en una prueba controlada.')
if __name__=='__main__':
    try:main()
    except (HTTPError,URLError,ValueError,TimeoutError) as ex:
        print('No publiques la web todavía.',ex);sys.exit(1)
