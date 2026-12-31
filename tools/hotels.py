# 用 SerpApi 查 Google 上各訂房網的房價，寫進 hp.json。只在手動執行時跑，不排程。
# 環境變數：SERPAPI_KEY、IN、OUT_DATE（YYYY-MM-DD）、PAX、CITIES（城市中文名，用頓號、逗號或空白分開）
import datetime as dt,json,math,os,re,sys,time,urllib.error,urllib.parse,urllib.request
ROOT=sys.argv[1] if len(sys.argv)>1 else '.';BASE=os.environ.get('SERPAPI_BASE','https://serpapi.com');KEY=os.environ.get('SERPAPI_KEY','').strip()
MAX=45  # 免費方案每小時 50 次
def stop(s):print('::error::'+s);sys.exit(1)
if not KEY:stop('還沒有設定 SERPAPI_KEY。請到 Settings > Secrets and variables > Actions 新增。')
try:a,b=(dt.date.fromisoformat(os.environ[k].strip()) for k in('IN','OUT_DATE'));pax=int(os.environ.get('PAX')or 2)
except ValueError:stop('日期請寫成 2027-03-05 這種格式，人數請填數字。')
today=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=9)).date()
if not today<=a<b or not 1<=pax<=9 or(b-a).days>30:stop('入住日要在今天以後、退房日要晚於入住日且 30 晚以內，人數 1 到 9 人。')
C={m[2]:(m[1],float(m[3]),float(m[4])) for m in re.finditer(r"\{id:'(\w+)',n:'([^']+)'.*?lat:([\d.]+),lon:([\d.]+)",open(f'{ROOT}/data.js',encoding='utf8').read())}
want=list(dict.fromkeys(x for x in re.split(r'[\s、,，;；]+',os.environ.get('CITIES','')) if x))
if want==['全部']:want=list(C)
bad=[x for x in want if x not in C];want=[x for x in want if x in C]
if bad:print('::warning::大地圖沒有這些城市：'+'、'.join(bad))
if not want:stop('沒有可查的城市。可用的名稱：'+'、'.join(C))
def get(path,**q):
    try:
        with urllib.request.urlopen(BASE+path+'?'+urllib.parse.urlencode({**q,'api_key':KEY}),timeout=60) as r:return json.load(r)
    except urllib.error.HTTPError as e:
        try:m=json.load(e).get('error','')
        except Exception:m=''
        return {'error':f'HTTP {e.code} {m}'.replace(KEY,'***')}
    except Exception as e:return {'error':type(e).__name__}   # 不印網址，網址裡有金鑰
left=get('/account.json').get('total_searches_left');lim=min(MAX,left) if isinstance(left,int) else MAX
print('本月剩餘次數',left)
if lim<1:stop('這個月的免費次數用完了。')
if len(want)>lim:print('::warning::這次只查前 %d 個城市，沒查：%s'%(lim,'、'.join(want[lim:])));want=want[:lim]
def rate(r):
    for k in('extracted_after_taxes_fees','extracted_lowest','extracted_display_price'):
        v=(r or {}).get(k)
        if isinstance(v,(int,float)) and 300<=v<300000:return round(v)
res={}
for n in want:
    i,la,lo=C[n];j=get('/search.json',engine='google_hotels',q=f'日本 {n} 飯店',check_in_date=a,check_out_date=b,adults=pax,currency='TWD',gl='tw',hl='zh-tw')
    if j.get('error'):
        print(f'::warning::{n} 沒查到：{j["error"]}')
        if re.match('HTTP 401',j['error']):stop('金鑰不正確，請重新複製 SerpApi 的 API Key。')
        continue
    o=[]
    for p in j.get('properties',[]):
        g=p.get('gps_coordinates') or {};x,y=g.get('latitude'),g.get('longitude')
        if x is not None and y is not None and math.hypot((x-la)*111,(y-lo)*111*math.cos(math.radians(la)))>60:continue   # 同名地點
        s={}
        for e in p.get('prices') or []:
            v=rate(e.get('rate_per_night'));k=str(e.get('source',''))[:30]
            if v and k and 'booking' not in k.lower():s[k]=min(v,s.get(k,v))   # 不列 Booking.com
        s=sorted(s.items(),key=lambda e:e[1])[:5]
        v=s[0][1] if s else None if p.get('prices') else rate(p.get('rate_per_night'))
        if v and p.get('name'):o.append([p['name'][:60],v,p.get('overall_rating') or 0,p.get('reviews') or 0,s])
    print(n,len(o),'間')
    if o:res[i]=o
    time.sleep(.2)
if not res:stop('一間都沒有查到，保留原本的資料。')
f=f'{ROOT}/hp.json'
try:S=json.load(open(f,encoding='utf8'))['sets']
except Exception:S=[]
k=dict(zip(('in','out','pax'),(str(a),str(b),pax)));at=f'{dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=8):%Y/%m/%d %H:%M}'
S=[e for e in S if e['out']>str(today)];old=next((e for e in S if all(e[x]==k[x] for x in k)),None)
if old:S.remove(old)
new={i:{'at':at,'h':h} for i,h in res.items()};S=[{**k,'c':{**(old or {'c':{}})['c'],**new}}]+S
json.dump({'sets':S[:12]},open(f,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
