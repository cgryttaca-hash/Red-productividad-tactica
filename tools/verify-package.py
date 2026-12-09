from pathlib import Path
import hashlib
root=Path(__file__).resolve().parent.parent
entries=(root/'SHA256SUMS.txt').read_text(encoding='utf-8').splitlines()
for entry in entries:
 digest,name=entry.split('  ',1);target=(root/name).resolve()
 assert root in target.parents,name
 assert hashlib.sha256(target.read_bytes()).hexdigest()==digest,name
print(f'{len(entries)} archivos del proyecto verificados.')
