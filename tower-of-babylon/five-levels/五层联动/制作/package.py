from pathlib import Path
import zipfile
base=Path(__file__).resolve().parents[1]
dest=base/'巴别塔-借日-五层离线试玩.zip'
with zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as bundle:
 for f in sorted((base/'试玩').rglob('*')):
  if f.is_file() and not f.name.startswith('.'):
   bundle.write(f,Path('巴别塔·借日')/f.relative_to(base/'试玩'))
with zipfile.ZipFile(dest) as z:
 assert not z.testzip()
 assert all('巴别塔·借日/塔/'+str(i)+'.js' in z.namelist() for i in range(1,6))
 print('ok',len(z.namelist()),dest.stat().st_size)
