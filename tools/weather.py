# 抓 ECMWF 開放資料（天氣、海流、積雪）與向日葵 9 號雲圖，產生 weather.json、sea.png 流場、snow.png、cloud.webp
# 用法: python3 weather.py <含 data.js、relief.png、pref.json 的資料夾> <輸出資料夾>
import time,sys,json,os,math,bz2,re,struct,subprocess,datetime as dt,collections
import numpy as np,eccodes
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
SRC,OUT=sys.argv[1:3];os.makedirs('raw',exist_ok=True)
UTC=dt.timezone.utc;now=dt.datetime.now(UTC)
def curl(a,**k):return subprocess.run(['curl','-sf','--retry','3','-m','120',*a],capture_output=True,**k)
B='https://storage.googleapis.com/ecmwf-open-data'  # 官方在 Google Cloud 的鏡像，比 AWS 穩
for h in range(4):   # 找最近一次有 240 小時的 00z/12z
    t=now-dt.timedelta(hours=12*h);run=t.replace(hour=0 if t.hour<12 else 12,minute=0,second=0,microsecond=0)
    base=f'{B}/{run:%Y%m%d}/{run:%H}z/ifs/0p25/oper/{run:%Y%m%d%H}0000'
    if any(curl([base+'-240h-oper-fc.index']).returncode==0 or time.sleep(2) for _ in range(2)):break
else:sys.exit('no run')
print('run',run)
steps=list(range(0,145,3))+list(range(150,241,6))
want={'2t','mx2t3','mn2t3','mx2t6','mn2t6','tp','sf','tcc','10u','10v','2d'}
import time
def scan():
    jobs=[]
    for s in steps:
        ix=f'raw/{run:%Y%m%d%H}_{s}.idx'
        if not os.path.exists(ix) or os.path.getsize(ix)<999:open(ix,'wb').write(curl([f'{base}-{s}h-oper-fc.index']).stdout)
        for l in open(ix):
            j=json.loads(l)
            if j['levtype']=='sfc' and (j['param'] in want or (s in(12,24) and j['param'] in('sd','rsn','sve','svn'))):
                f=f"raw/{run:%Y%m%d%H}_{s}_{j['param']}.grib"
                if not os.path.exists(f) or os.path.getsize(f)!=j['_length']:jobs.append(f'url="{base}-{s}h-oper-fc.grib2"\nrange="{j["_offset"]}-{j["_offset"]+j["_length"]-1}"\noutput="{f}"\n')
    return jobs
for r in range(8):   # 來源偶爾回 503，缺的隔幾秒補抓
    jobs=scan();print('fields to get',len(jobs),flush=True)
    if not jobs:break
    if r:time.sleep(3*r)
    ps=[]
    for i in range(8):
        if jobs[i::8]:open(f'raw/c{i}','w').write('next\n'.join(jobs[i::8]));ps.append(subprocess.Popen(['curl','-s','-K',f'raw/c{i}']))
    for p in ps:p.wait()
else:sys.exit('download incomplete')
def fld(s,p):
    f=f'raw/{run:%Y%m%d%H}_{s}_{p}.grib'
    if not os.path.exists(f):return None
    with open(f,'rb') as h:g=eccodes.codes_grib_new_from_file(h)
    eccodes.codes_set(g,'missingValue',-9999);a=eccodes.codes_get_values(g).reshape(721,1440);lo0=eccodes.codes_get(g,'longitudeOfFirstGridPointInDegrees');eccodes.codes_release(g)
    a=np.roll(a,-int(((100-lo0)%360)*4),axis=1)     # 第 0 欄=100E，第 0 列=90N
    return a[120:320,40:260].copy()                  # 60N..10N、110E..165E
L0,A0=110,60
def at(a,la,lo,o=1):return map_coordinates(a,[np.atleast_1d((A0-np.asarray(la))*4),np.atleast_1d((np.asarray(lo)-L0)*4)],order=o,mode='nearest')
C=json.loads(subprocess.run(['node','-e','const s=require("fs").readFileSync(process.argv[1],"utf8");console.log(JSON.stringify(eval(s+";C").map(c=>[c.id,c.lat,c.lon])))',f'{SRC}/data.js'],capture_output=True,text=True,check=True).stdout)
la=np.array([c[1] for c in C]);lo=np.array([c[2] for c in C])
S={p:{} for p in('t','mx','mn','tp','sf','cc','ws','u','v','d')}
for s in steps:
    g=lambda p:(lambda a:None if a is None else at(a,la,lo))(fld(s,p))
    S['t'][s]=g('2t')-273.15;S['cc'][s]=g('tcc');S['u'][s]=g('10u');S['v'][s]=g('10v');S['ws'][s]=np.hypot(S['u'][s],S['v'][s]);S['d'][s]=g('2d')-273.15
    S['tp'][s]=g('tp')*1000 if s else la*0;S['sf'][s]=g('sf')*1000 if s else la*0
    x=g('mx2t3') ;x=x if x is not None else g('mx2t6');n=g('mn2t3');n=n if n is not None else g('mn2t6')
    S['mx'][s]=(x-273.15) if x is not None else S['t'][s];S['mn'][s]=(n-273.15) if n is not None else S['t'][s]
if max(S['cc'][24])>1.5:S['cc']={k:v/100 for k,v in S['cc'].items()}
J=dt.timezone(dt.timedelta(hours=9));days=collections.OrderedDict()
for a,b in zip(steps,steps[1:]):
    mid=(run+dt.timedelta(hours=(a+b)/2)).astimezone(J);days.setdefault(f'{mid:%Y-%m-%d}',[]).append((a,b,mid.hour))
W={}
for i,(id,_,_) in enumerate(C):
    W[id]=[]
    for d,iv in days.items():
        if sum(b-a for a,b,_ in iv)<12:continue
        day=[(a,b) for a,b,h in iv if 6<=h<18] or [(a,b) for a,b,_ in iv]
        tp=sum(max(0,S['tp'][b][i]-S['tp'][a][i]) for a,b,_ in iv);sf=sum(max(0,S['sf'][b][i]-S['sf'][a][i]) for a,b,_ in iv)
        cc=np.mean([S['cc'][b][i] for a,b in day]);ws=max(S['ws'][b][i] for _,b,_ in iv)
        k='snow' if sf>=.5 and sf>.5*tp else 'sleet' if sf>=.5 and tp>=1 else 'rain' if tp>=5 else 'shower' if tp>=1 else 'cloud' if cc>.8 else 'part' if cc>.35 else 'sun'
        W[id].append([d,k,round(max(S['mx'][b][i] for _,b,_ in iv)),round(min(S['mn'][b][i] for _,b,_ in iv)),round(float(tp),1),round(float(sf),1),round(float(ws))])
# 逐 3 小時（往後 72 小時）：[起始時刻, 圖示, 氣溫, 體感, 雨 mm, 雪 cm, 風速, 風向(來向度), 濕度]
H3={}
for i,(id,_,_) in enumerate(C):
    H3[id]=[]
    for a,b in zip(steps,steps[1:]):
        t1=run+dt.timedelta(hours=b)
        if b-a!=3 or t1<=now or t1>now+dt.timedelta(hours=72):continue
        T_=S['t'][b][i];tp=max(0,S['tp'][b][i]-S['tp'][a][i]);sf=max(0,S['sf'][b][i]-S['sf'][a][i]);cc=S['cc'][b][i];w=S['ws'][b][i]
        es=lambda x:6.112*np.exp(17.62*x/(243.12+x));rh=min(100,100*es(S['d'][b][i])/es(T_));ap=T_+.33*es(T_)*rh/100-.7*w-4
        k='snow' if sf>=.15 and sf>.5*tp else 'sleet' if sf>=.15 and tp>=.3 else 'rain' if tp>=2 else 'shower' if tp>=.3 else 'cloud' if cc>.8 else 'part' if cc>.35 else 'sun'
        H3[id].append([f'{(run+dt.timedelta(hours=b)).astimezone(J):%Y-%m-%dT%H}',k,round(float(T_)),round(float(ap)),round(float(tp),1),round(float(sf),1),round(float(w)),round(float(np.degrees(np.arctan2(-S['u'][b][i],-S['v'][b][i]))%360)),round(float(rh))])
# ---- 圖層 ----
m=lambda a:np.log(np.tan(np.pi/4+np.asarray(a)*np.pi/360))*180/np.pi
inv=lambda y:(np.arctan(np.exp(y*np.pi/180))-np.pi/4)*360/np.pi
off=float(m(43.3)-m(27.9))
def grid(x0,x1,y0,y1,st):
    xx,yy=np.meshgrid(np.arange(x0,x1,st)+st/2,np.arange(y0,y1,st)+st/2)
    lon=127+xx/50;lat=inv(m(46)-yy/50)
    k=np.zeros(xx.shape,bool);return xx,yy,lat,lon,k
EX=(-700,1500,-300,1800)
# 海流：R=東向 G=北向（128 為 0，每單位 0.02 m/s），B=有海
s0=12;u,v=fld(s0,'sve'),fld(s0,'svn');sea=(u>-900)&(np.abs(u)<20)
idx=distance_transform_edt(~sea,return_distances=False,return_indices=True);u,v=u[tuple(idx)],v[tuple(idx)]
xx,yy,la2,lo2,k=grid(*EX,5);U=at(u,la2.ravel(),lo2.ravel()).reshape(la2.shape);V=at(v,la2.ravel(),lo2.ravel()).reshape(la2.shape)
print('current max',np.hypot(U,V).max())
Image.fromarray(np.dstack([np.clip(U/.02+128,0,255),np.clip(V/.02+128,0,255),np.where((at(sea.astype(float),la2.ravel(),lo2.ravel()).reshape(la2.shape)>.6)&~k,255,0)]).astype(np.uint8)).save(f'{OUT}/flow.png',optimize=True)
# 積雪深 cm（依高度細化）：與地圖同格 1360x1420
sd=fld(24,'sd');rs=fld(24,'rsn');dep=np.where(sd>0,sd*1000/np.clip(rs,80,500)*100,0)
rel=np.asarray(Image.open(f'{SRC}/relief.png').convert('RGB')).astype(np.float32);E=rel[...,0]*16;land=rel[...,1]>0
xx,yy,la2,lo2,k=grid(-260,1100,0,1420,1);D=at(dep,la2.ravel(),lo2.ravel()).reshape(la2.shape)
w=gaussian_filter(land.astype(np.float32),13)+1e-3;Em=gaussian_filter(E*land,13)/w
D=np.clip(D*np.clip(1+(E-Em)/600,.25,2.2),0,500)*land
print('snow max',D.max(),'land>10cm',((D>10)&land).sum()/land.sum())
Image.fromarray(np.clip(D/2,0,255).astype(np.uint8)).save(f'{OUT}/snow.png',optimize=True)
# 向日葵 9 號：最新一張整點或半點全景。白天用可見光，夜間用紅外線
for h in range(1,12):
    t=(now-dt.timedelta(minutes=30*h)).replace(second=0,microsecond=0);t=t.replace(minute=t.minute//30*30)
    r=curl(['-I',f'https://noaa-himawari9.s3.amazonaws.com/AHI-L1b-FLDK/{t:%Y/%m/%d/%H%M}/HS_H09_{t:%Y%m%d_%H%M}_B13_FLDK_R20_S0410.DAT.bz2'])
    if r.returncode==0:break
else:sys.exit('no satellite image')
print('satellite',t)
def ahi(b,res,segs):
    ln={10:1100,20:550}[res];cols=ln*10;im=np.full((ln*4,cols),np.nan,np.float32);H=None
    for sg in segs:
        n=f'HS_H09_{t:%Y%m%d}_{t:%H%M}_{b}_FLDK_R{res}_S{sg:02d}10.DAT.bz2';f='raw/'+n
        if not os.path.exists(f):
            r=curl([f'https://noaa-himawari9.s3.amazonaws.com/AHI-L1b-FLDK/{t:%Y/%m/%d/%H%M}/{n}']);assert r.returncode==0,n;open(f,'wb').write(r.stdout)
        d=bz2.decompress(open(f,'rb').read());o=0;bl={}
        for _ in range(11):
            no,le=struct.unpack_from('<BH',d,o);bl[no]=o;o+=le
        c,l,=struct.unpack_from('<HH',d,bl[2]+5);p=bl[3]+3;sub,cf,lf,co,loff=struct.unpack_from('<dIIff',d,p)
        q=bl[5]+3;_,_,_,er,ou,gn,cn=struct.unpack_from('<HdHHHdd',d,q)
        a=np.frombuffer(d,'<u2',c*l,o).reshape(l,c).astype(np.float32);bad=a>=min(er,ou);a=a*gn+cn;a[bad]=np.nan
        wl=struct.unpack_from('<d',d,q+2)[0];extra=struct.unpack_from('<9d',d,q+35-0) if 0 else None
        im[(sg-1)*ln:sg*ln]=a;H=(sub,cf,lf,co,loff,wl,struct.unpack_from('<d',d,q+32)[0])
    return im,H
def geo(im,H,lat,lon):
    sub,cf,lf,co,lof=H[:5];f=np.radians(lat);l=np.radians(lon-sub)
    ph=np.arctan(.993305616*np.tan(f));re=6356.7523/np.sqrt(1-.00669438444*np.cos(ph)**2)
    r1=42164-re*np.cos(ph)*np.cos(l);r2=-re*np.cos(ph)*np.sin(l);r3=re*np.sin(ph);rn=np.sqrt(r1**2+r2**2+r3**2)
    x=np.degrees(np.arctan2(-r2,r1));y=np.degrees(np.arcsin(-r3/rn))
    c=co+x*2**-16*cf-1;ln=lof+y*2**-16*lf-1
    return map_coordinates(np.nan_to_num(im),[ln,c],order=1,mode='nearest')
xx,yy,la2,lo2,k=grid(*EX,1.25)
ir,hi=ahi('B13',20,[1,2,3,4]);q=geo(ir,hi,la2,lo2)
wl=hi[5]*1e-6;q=np.maximum(q,.05)*1e6;bt=1.438777e-2/(wl*np.log(1.191043e-16/(wl**5*q)+1))
dn=t.timetuple().tm_yday;dec=np.radians(-23.44*np.cos(2*np.pi*(dn+10)/365));ha=np.radians(lo2+15*(t.hour+t.minute/60)-180-.7)
mu=np.sin(np.radians(la2))*np.sin(dec)+np.cos(np.radians(la2))*np.cos(dec)*np.cos(ha);day=np.clip((mu-.12)/.16,0,1);day=day*day*(3-2*day);r=bt*0
if day.max()>.2:v4,h4=ahi('B04',10,[1,2,3,4]);r=geo(v4,h4,la2,lo2)*h4[6]/np.clip(mu,.2,1);cf=h4[6]
ref=gaussian_filter(np.percentile(bt,96,axis=1),40)[:,None]
print('day',day.max(),'bt',np.percentile(bt,[2,50,98]),'wl',hi[5])

lx,ly=np.clip((xx+260).astype(int),0,1359),np.clip(yy.astype(int),0,1419);isl=land[ly,lx]&(xx>-260)&(xx<1100)&(yy>0)&(yy<1420)
isl=gaussian_filter(isl.astype(np.float32),2)>.02
night=np.clip((ref-9-bt)/40,0,1)**.8;dry=np.clip((r-.10)/.55,0,1)**.8;cold=np.clip((272-bt)/32,0,1);al=np.where(isl,np.minimum(cold,np.clip((r-.25)/.4,0,1)),dry)*day+np.where(isl,cold,night)*(1-day)
al=np.where(isl,gaussian_filter(al,2),al)
fx=np.minimum(xx-EX[0],EX[1]-xx)/220;fy=np.minimum(yy-EX[2],EX[3]-yy)/220;al=al*np.clip(np.minimum(fx,fy),0,1)
sh=(210+45*np.clip(r*day+night*(1-day),0,1)).astype(np.uint8)
Image.fromarray(np.dstack([sh,sh,sh,(al*235).astype(np.uint8)])).save(f'{OUT}/cloud.webp',quality=60,method=6)
json.dump({'run':f'{run.astimezone(J):%Y-%m-%d %H:%M}','sat':f'{t.astimezone(J):%Y-%m-%d %H:%M}','city':W,'h3':H3},open(f'{OUT}/weather.json','w'),ensure_ascii=False,separators=(',',':'))
for c in('nrt','cts','fuk','oka'):print(c,W[c][:4])
