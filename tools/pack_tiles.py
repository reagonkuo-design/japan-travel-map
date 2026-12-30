# 把單張圖磚合併成 JSON（base64，畫質不變）：道路層每 2x2 一檔，街區層依 4x4 一檔。用法 python3 pack.py 輸入資料夾 輸出資料夾
import sys,os,json,base64,shutil
from collections import defaultdict
S,O=sys.argv[1:3];ix=json.load(open(f'{S}/index.json'));g=defaultdict(dict)
for L in '12':
    d=2 if L=='1' else 4
    for t in sorted(ix[L]):
        a,b=map(int,t.split('_'));g[f'{L}_{a//d}_{b//d}'][f'{L}_{t}']=base64.b64encode(open(f'{S}/{L}_{t}.webp','rb').read()).decode()
shutil.rmtree(O,ignore_errors=True);os.makedirs(O)
for k,v in g.items():json.dump(v,open(f'{O}/p{k}.json','w'),separators=(',',':'))
json.dump({'1':ix['1'],'2':ix['2']},open(f'{O}/index.json','w'),separators=(',',':'))
z=[os.path.getsize(f'{O}/{f}') for f in os.listdir(O)];print(len(z),sum(z)/1e6,max(z)/1e6)
