"""做分享圖：python3 tools/share.py [代號…]（不寫代號就全部做）。讀 theme.photos.json，輸出 tools/share/<代號>.jpg（1200×630）。
已存在的不重做，換照片時先刪掉舊的分享圖。"""
import json,os,sys
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))+'/';os.makedirs(R+'share',exist_ok=True)
for k in json.load(open(R+'theme.photos.json')):
    if sys.argv[1:] and k not in sys.argv[1:]:continue
    o=R+f'share/{k}.jpg'
    if os.path.exists(o):continue
    im=Image.open(R+f'photo/{k}.webp').convert('RGB');im=im.crop((0,40,800,460))
    im.resize((1200,630),Image.LANCZOS).save(o,quality=74,optimize=True,progressive=True)
