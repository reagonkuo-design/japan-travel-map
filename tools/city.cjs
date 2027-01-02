/* 由現有資料產生城市頁。用法：node tools/city.cjs <網站網址> <輸出資料夾>
   產生 <輸出>/city/index.html、city/<代號>/index.html，並把網址加進 <輸出>/sitemap.xml。
   內容全部來自 data.js、city2.js、kid2.js、kid3.js、ktrip.js、food.js、live.json 等檔案，改資料後重新部署就會更新。 */
const crypto=require('crypto'),fs=require('fs'),vm=require('vm'),path=require('path');
const TM=require('./theme.cjs');
const ROOT=path.join(__dirname,'..'),BASE=(process.argv[2]||'').replace(/\/+$/,''),OUT=process.argv[3];
if(!/^https:\/\//.test(BASE)||!OUT)throw Error('用法：node tools/city.cjs https://網址 輸出資料夾');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const src=['map','data','more','art','guide','trip','cam','food','kid2','metro','city2','kid3','ktrip','trip4','slug'].map(f=>rd(f+'.js')).join('\n;');
const box={window:{},document:{}};
const D=vm.runInNewContext(src+'\n;({PREF,C,DUR,HR,HOT,DISH,DCAT,G,SAKURA,MOMIJI,SKI,FEST,FX2,FX3,FRT,KS,KD,TRIP,TK,AX,PASS,KID,KID2,KF})',box),SLUG=box.window.SLUG,L=JSON.parse(rd('live.json'));
const C=D.C,by=id=>C.find(c=>c.id===id);
const miss=C.filter(c=>!/^[a-z-]+$/.test(SLUG[c.id]||''));if(miss.length)throw Error('slug.js 缺城市代號：'+miss.map(c=>c.id+' '+c.n));
if(new Set(C.map(c=>SLUG[c.id])).size!==C.length)throw Error('slug.js 有重複的代號');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const today=new Date(Date.now()+288e5).toISOString().slice(0,10),md=d=>d.slice(5).split('-').map(Number).join('/');
const km=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const mc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI,P=(la,lo)=>[(lo-127)*50,(mc(46)-mc(la))*50];
const gm=s=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s);
const a=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const RN={中國:'中國地方'},reg=c=>RN[c.r]||c.r,REG=[...new Set(C.map(c=>c.r))];
const join=(A,n)=>A.slice(0,n).join('、');
/* 連到大地圖：#代號/頁籤/名稱，沒收錄在大地圖的地點加 @緯度,經度。頁籤：kid see plan eat bed traf */
const mapu=(up,c,t='see',n='',la=0,lo=0)=>`${up}../#${c.id}/${t}${n?'/'+encodeURIComponent(n)+(la?`@${la},${lo}`:''):''}`;
const pin=(c,t,s,la,lo)=>`<a class="pl" href="${esc(mapu('../',c,t,s.n,la,lo))}" title="在大地圖上看">${esc(s.n)}</a>`;
const ic=(k,w=1.9)=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="${w}" d="${D.G[k]||D.G.pin}"/></svg>`;
const kic=k=>`<span class="kic" style="background:${D.KD[k]?.[1]||'#4a6a7d'}">${ic(D.KD[k]?k:D.G[k]?k:'pin')}</span>`;
const dish=t=>{const d=D.DISH[D.DCAT(t)];return d?`<svg class="dish" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${d[0]}"/>${d[1]}</svg>`:''};
/* 段落標題：圖示、標題、右側小字。顏色由 section 的 --c 決定 */
const head=(icon,t,sub='')=>`<header class="sh"><span class="si">${ic(icon,1.7)}</span><div><h2>${esc(t)}</h2>${sub?`<p>${sub}</p>`:''}</div></header>`;
const FR=(()=>{const f=path.join(__dirname,'citymap/frame.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):{}})();
const nolink=s=>(s||'').replace(/[，、]?票價請查連結/g,'').trim();

const kids=c=>[...(D.KID[c.id]||[]),...(D.KID2[c.id]||[])].map(e=>{const[n,j,k,io,age,d,xy]=e.split('|'),[la,lo]=(xy||'').split(',').map(Number);return{n,j,k,io,age,d,la,lo}})
 .filter((s,i,A)=>!A.slice(0,i).some(o=>o.j===s.j||o.n===s.n||(s.la&&o.la&&o.k===s.k&&Math.hypot(o.la-s.la,o.lo-s.lo)<.0035)));
const spots=c=>{const h=(D.HR[c.id]||'').split(',').map(Number),k=(D.KS[c.id]||'').split('|').map(e=>e.trim().split(' '));
 return[...c.s.map((s,i)=>({n:s[0],d:s[1],la:s[2],lo:s[3],h:h[i],k:k[0]?.[i]})),...(D.HOT[c.id]||[]).map((s,i)=>({n:s[0],d:s[1],h:s[2],la:s[3],lo:s[4],k:k[1]?.[i],x:1}))].filter((s,i,A)=>!A.slice(0,i).some(o=>o.n===s.n))};
const foods=c=>{const f=[...c.f,...(D.FX2[c.id]||[])].map((e,i)=>({n:e[0],j:e[1],t:e[2],r:e[3]||D.FRT[c.id]?.[i]||0,b:e[4]})),seen=new Set(f.map(e=>e.j));
 return[f.slice(0,8),(D.FX3[c.id]||[]).map(e=>({n:e[0],j:e[1],t:e[2],r:e[3],b:e[4]})).filter(e=>!seen.has(e.j)).slice(0,10)]};
const hotels=c=>{const z=L.hotels[c.id]||{h:[]};return[...z.h,...(L.gh?.[c.id]||[])].filter((h,i,A)=>!A.slice(0,i).some(o=>o[1]===h[1])).slice(0,16).map(h=>({n:h[0],j:h[1],a:h[2],r:h[3]?(z.tr?`Trip.com ${(h[3]*2).toFixed(1)}／10`:`樂天旅遊 ${h[3].toFixed(2)}／5`):''}))};

const trip=(c,t,open)=>`<details${open?' open':''}><summary><b>${esc(t.n)}</b><span>${esc(t.t)}</span></summary>${t.m?`<p class="m">${esc(t.m)}</p>`:''}<ol class="t">${t.s.map(s=>{const p=s.split('|');
 return p[0][0]==='>'?`<li class="mv">${ic((D.TK[p[0][1]]||['walk'])[0])}<span>${esc((D.TK[p[0][1]]||['',''])[1])}${p[1]?'，'+esc(p[1]):''}</span></li>`:`<li><time>${esc(p[0])}</time>${kic(p[1]==='market'?'food':p[1])}<div><b>${esc(p[2])}</b>${p[3]&&!/^\d+\.\d+,/.test(p[3])?`<p>${esc(p[3].replace(/適合 所有年齡/,'所有年齡都適合'))}</p>`:''}</div></li>`}).join('')}</ol><p><a class="btn" href="${esc(mapu('../',c,'plan',t.n))}">在大地圖上看這條路線</a></p></details>`;
const food=c=>f=>`<li>${dish(f.t)}<div><h3>${pin(c,'eat',f)}</h3>${f.j!==f.n?`<span class="jp" lang="ja">${esc(f.j)}</span>`:''}<p class="f">${[esc(f.t),esc(f.b)].filter(Boolean).join('，')}</p></div>${f.r?`<span class="sc"><b>${f.r.toFixed(2)}</b>食べログ</span>`:''}</li>`;

/* 小地圖：底圖是大地圖引擎拍的地形（tools/citymap），上面疊景點圖示、名稱、比例尺 */
const tw0=t=>t.length+6.5;
const map=(c,S)=>{const f=FR[SLUG[c.id]];if(!f)return'';const W=480,H=360,k=H/2/f[2],at=(la,lo)=>{const[x,y]=P(la,lo);return[(x-f[0])*k+W/2,(y-f[1])*k+H/2]},[cx,cy]=at(c.lat,c.lon),B=[[cx-20,cy-34,40,40],[W-58,8,50,54],[10,H-44,150,36],[W-50-tw0(c.n)*15,H-56,50+tw0(c.n)*15,56]],hit=(x,y,w,h)=>B.some(b=>x<b[0]+b[2]&&b[0]<x+w&&y<b[1]+b[3]&&b[1]<y+h);
 const q=S.filter(s=>s.la).map(s=>({s,p:at(s.la,s.lo)})).filter(({p})=>p[0]>14&&p[0]<W-14&&p[1]>14&&p[1]<H-14);
 const tw=(t,z)=>[...t].reduce((n,e)=>n+(e>'\u2e80'?z:z*.58),0),nw=tw(c.n,21),nx=Math.min(W-nw/2-8,Math.max(nw/2+8,cx));B.push([nx-nw/2,cy+4,nw,26]);
 const big=[],dot=[];for(const e of q){const[x,y]=e.p;hit(x-12,y-12,24,24)?dot.push(e):(B.push([x-13,y-13,26,26]),big.push(e))}
 let lab='',n=0;for(const e of big){if(n>=7)break;const[x,y]=e.p,w=tw(e.s.n,13.5);for(const[lx,ly,an]of[[x+17,y+5,'start'],[x-17,y+5,'end'],[x,y+29,'middle'],[x,y-18,'middle']]){const bx=an==='start'?lx:an==='end'?lx-w:lx-w/2;if(bx<6||bx+w>W-6||ly<16||ly>H-8||hit(bx-2,ly-14,w+4,18))continue;B.push([bx-2,ly-14,w+4,18]);lab+=`<text class="o" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${an}">${esc(e.s.n)}</text>`;n++;break}}
 const u=111.32*Math.cos(c.lat*Math.PI/180)/50/k,sk=[1,2,3,5,10,20,30,50].filter(v=>v/u<=110).pop()||1,sw=sk/u;
 return`<figure class="map"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.n)}與周邊景點的位置圖"><image class="bg" href="../map/${SLUG[c.id]}.webp" width="${W}" height="${H}"/>${dot.map(({p})=>`<circle class="d" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5"/>`).join('')}${big.map(({s,p})=>`<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><circle class="b" r="11.5" fill="${D.KD[s.k]?.[1]||'#4a6a7d'}"/><g transform="translate(-7.5 -7.5) scale(.625)"><path class="i" d="${D.G[s.k]||D.G.pin}"/></g></g>`).join('')}${lab}<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><path class="p" d="M0 3C-12-9-15-14-15-21A15 15 0 0 1 15-21C15-14 12-9 0 3Z"/><circle r="5.5" cy="-21" fill="#fff"/></g><text class="n" x="${nx.toFixed(1)}" y="${(cy+24).toFixed(1)}" text-anchor="middle">${esc(c.n)}</text><g transform="translate(${W-33} 34)"><circle class="k" r="20"/><path d="M0-14L5 2H-5Z" fill="#c8402c"/><path d="M0 14L5 2H-5Z" fill="#8a7566"/></g><g transform="translate(16 ${H-16})"><path class="k2" d="M0-5V0H${sw.toFixed(1)}V-5"/><path class="k3" d="M0-5V0H${sw.toFixed(1)}V-5"/><text class="o" x="${(sw+7).toFixed(1)}" y="2">${sk} 公里</text></g></svg><a class="ov" href="${mapu('../',c)}"><span class="btn">打開大地圖看${esc(c.n)}</span></a></figure>`};

const ICON="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 46 46'%3E%3Crect width='46' height='46' rx='11' fill='%23c8402c'/%3E%3Cpath d='M7 34q11-4 16-19 5 15 16 19z' fill='%23fff'/%3E%3C/svg%3E";
/* 更新日期：tools/lastmod.json 記每頁內容的指紋與日期。改完內容後加 --stamp 跑一次，只有內容真的變的頁面會換日期；平常部署沿用舊日期 */
const LMF=path.join(__dirname,'lastmod.json'),LM=fs.existsSync(LMF)?JSON.parse(fs.readFileSync(LMF)):{},STAMP=process.argv.includes('--stamp');
const upd=(url,txt)=>{const k=url.slice(BASE.length+1),h=crypto.createHash('sha1').update(txt).digest('hex').slice(0,10);if(STAMP&&LM[k]?.[0]!==h)LM[k]=[h,today];if(!LM[k]){console.warn('lastmod.json 沒有 '+(k||'首頁')+'，先用資料整理日期；請在本機加 --stamp 跑一次');LM[k]=[h,L.updated]}return LM[k][1]};
const page=o=>{const d=upd(o.url,[o.title,o.desc,o.body].join('\n'));return html({...o,d,body:o.body.replace('</h1>',`</h1><p class="upd">更新日期：<time datetime="${d}">${d.replace(/-0?/g,'/')}</time></p>`)}).replaceAll('@@UPD@@',d)};
const html=({title,desc,url,up,ld,body,css,img,alt,d})=>`<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="zh_TW"><meta property="og:site_name" content="日本旅遊大地圖"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}/${img||'share.png'}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">${alt?`<meta property="og:image:alt" content="${esc(alt)}">`:''}<meta property="og:updated_time" content="${d}"><meta name="robots" content="max-image-preview:large"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ICON}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@500;700;900&amp;family=Noto+Serif+TC:wght@900&amp;display=swap"><link rel="stylesheet" href="${up}city.css">${css?`<link rel="stylesheet" href="${css}">`:''}
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':ld}).replace(/</g,'\\u003c')}</script></head><body>
<div class="bar"><div class="in"><a class="br" href="${up}../"><svg viewBox="0 0 46 46" aria-hidden="true"><rect width="46" height="46" rx="11" fill="#c8402c"/><path d="M7 34q11-4 16-19 5 15 16 19z" fill="#fff"/></svg>日本旅遊大地圖</a><nav aria-label="主要連結"><a href="${up}../kids/">親子主題</a><a href="${up}">全部城市</a><a class="btn" href="${up}../">打開大地圖</a><button type="button" class="mbx" data-mb="1">會員登入</button></nav></div></div>
${body}
<footer><div class="in"><p>資料整理日期 ${esc(L.updated)}。營業時間、票價與班次會變動，出發前請以官方公告為準。</p><p><a href="${up}../">日本旅遊大地圖</a>是免費的日本自由行地圖，收錄 ${C.length} 個城市的景點、親子、美食、飯店與交通。</p></div></footer></body></html>
`;
const crumb=(A)=>({'@type':'BreadcrumbList',itemListElement:A.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))});

/* 六大城市：標題與比較表加強「城市名＋親子景點」 */
const LEAD={nrt:['tdl','ueno','sumi','kaha'],kix:['usj','kai','tnj','kids'],cts:['shiro','maru','aoao','moere'],oka:['chu','pine','okz'],fuk:['mwu','uki','fzo','fsc'],yok:['cny','zoor','hak','mmt'],ngo:['higa','lin','naq','lgj'],uky:['krm','kaq','eiga','umek'],ukb:['dou','suma','ank','rokf'],sdj:['umi','yagi','mich','sdsc'],hij:['miya','asaz','miyaq','kodo']},TOP=new Set(Object.keys(LEAD)),HOT=new Set(['nrt','kix','cts','oka','fuk','yok']);
const city=c=>{const S=spots(c),K=kids(c),[F1,F2]=foods(c),H=hotels(c),T=D.TRIP.filter(t=>t.c===c.id),KT=T.filter(t=>t.kid),GT=T.filter(t=>!t.kid),n=c.n,url=`${BASE}/city/${SLUG[c.id]}/`;
 const fl=(c.fl||'').split(';').filter(Boolean).map(e=>e.split('|')),from=[...new Set(fl.map(e=>e[0]))].map(o=>`${o}出發有${[...new Set(fl.filter(e=>e[0]===o).map(e=>e[1]))].join('、')}`);
 const nr=C.filter(o=>o!==c).map(o=>[km([c.lat,c.lon],[o.lat,o.lon]),o]).sort((a,b)=>a[0]-b[0]).slice(0,8);
 const X=TM.tools({C,SLUG,L,FR,D,esc,a,km,mapu,ic,kids,spots}),Q=[...new Set([...(LEAD[c.id]||[]),...X.inCity(c)])],QP=Q.filter(k=>TM.PHO[k]),top=TOP.has(c.id),K2=K.filter(k=>!Q.some(q=>X.same(k,TM.PL[q]))),nk=Q.length+K2.length,PL=TM.PL;
 const nm=A=>A.slice(0,6).map(k=>X.pin(PL[k])).join('、'),low=k=>PL[k].age==='所有年齡'?0:+(PL[k].age.match(/\d+/)||[9])[0];
 const pick=[['下雨、下雪天',Q.filter(k=>/^室內/.test(PL[k].io)&&PL[k].io!=='室內外都有'),'都在室內或以室內為主'],['2 歲前後的幼兒',Q.filter(k=>low(k)<=2),'2 歲就能玩，更小的請看各景點標的年齡'],['小學生',Q.filter(k=>low(k)>=4),'4 歲以上比較玩得起來'],['想省門票',Q.filter(k=>PL[k].fee&&PL[k].fee[1]===0&&!PL[k].fee[2]),'5 歲小孩免費']].filter(e=>e[1].length);
 const title=top?`${n}親子景點推薦 ${nk} 個：照片、票價、年齡比較與行程｜日本旅遊大地圖`:`${n}親子景點、美食、住宿與行程推薦｜日本旅遊大地圖`;
 const desc=top?`${n}帶小孩去哪裡？整理 ${nk} 個親子景點，有${join(QP.map(k=>PL[k].n),4)}，附照片、1 大 1 小票價、適合年齡、休館日，再加上雨天備案、親子行程、美食與住宿。`:`${n}自由行整理：親子景點有${join(K.map(k=>k.n),2)}，必去景點有${join(S.map(s=>s.n),3)}，在地美食有${join(c.dish.split('、'),3)}，再加上一日行程、住宿與機場交通。`;
 const sk=D.SAKURA[c.id],mo=D.MOMIJI[c.id],ski=D.SKI[c.id],fe=(D.FEST[c.id]||[]).filter(f=>f[2]>=today);
 const tile=(k,t,d)=>`<li>${kic(k)}<div><h3>${esc(t)}</h3><p>${d}</p></div></li>`;
 const season=[sk&&tile('flower','櫻花',`${/^\d/.test(sk[0])?`2027 年預測 ${esc(sk[0])} 開花${sk[1]?`、${esc(sk[1])} 滿開`:''}`:esc(sk[0])}${sk[2]?`。賞櫻地點：${esc(sk[2])}`:''}`),
  mo&&tile('forest','楓葉',`${/^\d/.test(mo[0])?`2026 年預測 ${esc(mo[0])} 前後最紅，可當下一季參考`:esc(mo[0])}${mo[1]?`。賞楓地點：${esc(mo[1])}`:''}`),
  ski&&tile('snow','滑雪',ski.map(s=>esc(s[0])+(s[2]?`（${esc(s[2])}）`:'')).join('、')),
  ...fe.map(f=>tile('fest',f[0],`${f[1].slice(0,4)} 年 ${md(f[1])}${f[2]!==f[1]?` 到 ${md(f[2])}`:''}${f[3]?`，${esc(f[3])}`:''}`))].filter(Boolean);
 const ax=(D.AX[c.id]||[]).map(e=>{const[k,w,to,y,m,fq,nt]=e.split('|');return`<li><span class="kic">${ic({T:'train',B:'bus',S:'ship',C:'car',W:'walk',F:'fly',R:'rope'}[k]||'traf')}</span><div><h3>${esc(w)}</h3><p>${[to?`到${/^[A-Za-z]/.test(to)?' ':''}${esc(to)}`:'',+y?`¥${(+y).toLocaleString('en')}`:''].filter(Boolean).join('，')}</p>${[fq,nolink(nt)].filter(Boolean).map(s=>`<p class="f">${esc(s)}</p>`).join('')}</div>${+m?`<span class="sc"><b>${m}</b>分鐘</span>`:''}</li>`});
 const ps=D.PASS.map(e=>e.split('|')).filter(e=>(e[4]||'').split(',').includes(c.id)).slice(0,4);
 const th=TM.themesOf(c.id),TL=t=>`<a href="../../kids/${t.s}/">${esc(t.b)}</a>`;
 const sec=[['kids','kid',`${n}親子景點`,(Q.length+K2.length)&&`${top?`<ul class="pick">${pick.map(([x,A,w])=>`<li><b>${x}</b><span>${nm(A)}。${w}。</span></li>`).join('')}</ul>`:''}${top&&th.length?`<h3 class="h">依情況選${esc(n)}親子主題</h3><div class="rg">${th.filter(t=>!/^japan-/.test(t.s)).map(TL).join('')}</div>${th.some(t=>/^japan-/.test(t.s))?`<details><summary><b>和全日本比較</b><span>${th.filter(t=>/^japan-/.test(t.s)).length} 篇</span></summary><div class="rg">${th.filter(t=>/^japan-/.test(t.s)).map(TL).join('')}</div></details>`:''}`:''}${Q.length?`${top?`<h3 class="h">${esc(n)}熱門親子景點</h3>`:''}<ul class="ps mini">${[...QP,...Q.filter(k=>!TM.PHO[k])].map(X.mini).join('')}</ul>`:''}${top?`<h3 class="h">${esc(n)}親子景點票價與休館日比較</h3>${X.table(Q)}<p class="m">票價查證日期 ${Q.map(k=>PL[k].ck).sort()[0].replace(/-/g,'/')}，適合年齡是參考建議。出發前請再看一次官網。</p>`:''}${K2.length?`${Q.length?`<h3 class="h">更多${esc(n)}親子景點</h3>`:''}<ul class="g cards">${K2.map(k=>`<li>${kic(k.k)}<div><h3>${pin(c,'kid',k)}</h3>${k.j!==k.n?`<span class="jp" lang="ja">${esc(k.j)}</span>`:''}<p>${esc(k.d)}</p><p class="tags">${[k.io,k.age].filter(Boolean).map(s=>`<span>${esc(s)}</span>`).join('')}</p></div></li>`).join('')}</ul>`:''}${KT.length?`<h3 class="h">${esc(n)}親子行程</h3>${KT.map((t,i)=>trip(c,t,!i)).join('')}`:''}`,'親子','標明室內外和適合年齡，點名稱可在大地圖上看位置。'],
 ['spots','see',`${n}必去景點`,S.length&&`<ol class="g spots">${S.map(s=>{const d=s.la?km([c.lat,c.lon],[s.la,s.lo]):0;return`<li>${kic(s.k)}<div><h3>${pin(c,'see',s,s.x?s.la:0,s.lo)}</h3><p>${esc(s.d)}</p><p class="f">${[esc(D.KD[s.k]?.[0]||''),s.h?(s.h>=6?'建議排一整天':s.h<1?`建議停留 ${Math.round(s.h*12)*5} 分鐘`:`建議停留 ${s.h} 小時`):'',d>=3?`離市中心直線約 ${Math.round(d)} 公里`:''].filter(Boolean).join('，')}</p></div></li>`}).join('')}</ol>`,'景點',`${S.length} 個景點，附建議停留時間和離市中心的距離。`],
 ['trips','plan',`${n}一日行程`,GT.length&&GT.map((t,i)=>trip(c,t,!i)).join(''),'行程','時間標「估」的是依距離估算，出發前請再查時刻。'],
 ['food','eat',`${n}美食推薦`,(F1.length+F2.length)&&`<p class="lead">來${esc(n)}可以吃${esc(c.dish)}。${D.KF[c.id]&&D.KF[c.id]!==c.dish?`帶小孩可以點${esc(D.KF[c.id])}。`:''}</p>${F1.length?`<ul class="g rows">${F1.map(food(c)).join('')}</ul>`:''}${F2.length?`${F1.length?'<h3 class="h">食べログ評分高的店</h3>':''}<ul class="g rows">${F2.map(food(c)).join('')}</ul>`:''}`,'美食',`${c.fs?`來源：${esc(c.fs)}。`:'來源：食べログ排行。'}評分會變動，去之前先確認營業日。`],
 ['stay','bed',`${n}住宿推薦`,H.length&&`<ul class="g rows">${H.map(h=>`<li><span class="kic">${ic('bed')}</span><div><h3>${pin(c,'bed',h)}</h3>${h.j!==h.n?`<span class="jp" lang="ja">${esc(h.j)}</span>`:''}${h.a?`<p class="f">${esc(h.a)}</p>`:''}</div>${h.r?`<span class="sc"><b>${h.r.split(' ')[1].split('／')[0]}</b>${h.r.split(' ')[0]}</span>`:''}</li>`).join('')}</ul>`,'住宿',`房價每天不同，到<a href="${mapu('../',c,'bed')}">大地圖的飯店頁</a>可以看大約價位，再查入住當天的價格。`],
 ['access','traf',`怎麼去${n}`,`${from.length?`<p class="lead">${c.via?'部分日期有直飛':'台灣有直飛航班'}：${esc(from.join('；'))}。${D.DUR[c.id]?`從桃園飛約 ${Math.floor(D.DUR[c.id]/60)} 小時${D.DUR[c.id]%60?` ${D.DUR[c.id]%60} 分`:''}。`:''}</p>`:''}${c.via?`<p class="lead">${esc(c.via)}</p>`:''}${ax.length?`<ul class="g rows">${ax.join('')}</ul>`:''}${ps.length?`<h3 class="h">可以用的周遊券</h3><ul class="g rows">${ps.map(p=>`<li><span class="kic">${ic('tk')}</span><div><h3>${esc(p[0])}</h3><p>${esc(p[1])}</p><p class="f">${esc(nolink(p[2]).replace(/日 (\d{4,6})/g,(_,v)=>`日 ¥${(+v).toLocaleString('en')}`))}</p></div></li>`).join('')}</ul>`:''}`,'交通',''],
 ['season','flower',`${n}什麼時候去`,season.length&&`<ul class="g cards">${season.join('')}</ul>`,'季節','']].filter(s=>s[3]);
 const intro=`這頁整理${n}的 ${nk} 個親子景點、${S.length} 個必去景點、${T.length} 條一日行程，還有在地餐廳和住宿。${c.via||(from.length?'從台灣可以直飛。':'')}`;
 const body=`<main><div class="in"><nav class="crumb" aria-label="目前位置"><a href="../../">首頁</a> › <a href="../">全部城市</a> › ${esc(n)}</nav>
<div class="top"><div><h1>${esc(n)}親子景點${top?'推薦':'、美食'}與行程</h1><p>${esc(intro)}</p><p class="dishes">${[...new Set(c.dish.split('、'))].map(d=>`<span>${esc(d)}</span>`).join('')}</p><a class="btn big" href="${mapu('../',c)}">${ic('pin')}在大地圖上看${esc(n)}</a></div>${map(c,S)}</div></div>
<nav class="toc" aria-label="本頁內容"><div class="in">${sec.map(s=>`<a class="s-${s[0]}" href="#${s[0]}"><span class="si">${ic(s[1])}</span>${s[4]}</a>`).join('')}</div></nav>
${sec.map(s=>`<section id="${s[0]}" class="sec s-${s[0]}"><div class="in">${head(s[1],s[2],s[5])}${s[3]}</div></section>`).join('\n')}
<div class="in">${th.length&&!top?`<section><h2>${esc(n)}親子主題</h2><p class="m">依情境整理，附票價與休館日。</p><div class="rg">${th.map(t=>`<a href="../../kids/${t.s}/">${esc(t.b)}</a>`).join('')}</div></section>`:''}<section><h2>${esc(n)}附近還可以去</h2><p class="m">括號是直線距離。</p><div class="rg">${nr.map(([d,o])=>`<a href="../${SLUG[o.id]}/">${esc(o.n)}（${Math.round(d)} 公里）</a>`).join('')}</div></section></div></main>`;
 const sh=QP[0];
 return page({title,desc,url,up:'../',body,...(Q.length?{css:'../../kids/theme.css'}:{}),...(sh?{img:TM.shared(sh),alt:TM.PHO[sh].alt||PL[sh].n}:{}),ld:[crumb([['日本旅遊大地圖',BASE+'/'],['全部城市',BASE+'/city/'],[n,url]]),{'@type':'TouristDestination',name:n,url,description:desc,geo:{'@type':'GeoCoordinates',latitude:c.lat,longitude:c.lon},includesAttraction:S.slice(0,10).map(s=>({'@type':'TouristAttraction',name:s.n,description:s.d})),...(sh?{image:BASE+'/'+TM.shared(sh)}:{})},...(Q.length?[{'@type':'ItemList',name:n+'親子景點',itemListElement:Q.map((k,i)=>({'@type':'ListItem',position:i+1,name:PL[k].n}))}]:[]),{'@type':'WebPage',name:title,url,inLanguage:'zh-Hant',dateModified:'@@UPD@@'},...TM.imgLd(BASE,QP)]})};

const out=path.join(OUT,'city');fs.mkdirSync(out,{recursive:true});
fs.copyFileSync(path.join(__dirname,'city.css'),path.join(out,'city.css'));
fs.cpSync(path.join(__dirname,'citymap'),path.join(out,'map'),{recursive:true,filter:f=>!f.endsWith('.json')});
const nomap=C.filter(c=>!FR[SLUG[c.id]]||!fs.existsSync(path.join(out,'map',SLUG[c.id]+'.webp')));if(nomap.length)throw Error('缺小地圖底圖，請跑 tools/citymap.cjs：'+nomap.map(c=>SLUG[c.id]));
for(const c of C){const d=path.join(out,SLUG[c.id]);fs.mkdirSync(d,{recursive:true});const h=city(c);if(/undefined|NaN|\[object/.test(h))throw Error(c.n+' 的頁面有缺資料');fs.writeFileSync(path.join(d,'index.html'),h)}
const t=`日本 ${C.length} 個城市旅遊指南：親子景點、美食、住宿與行程｜日本旅遊大地圖`,ds=`從北海道到沖繩，${C.length} 個日本城市各有一頁：親子景點、必去景點、一日行程、在地美食、住宿與交通，全繁體中文。`;
fs.writeFileSync(path.join(out,'index.html'),page({title:t,desc:ds,url:BASE+'/city/',up:'./',ld:[crumb([['日本旅遊大地圖',BASE+'/'],['全部城市',BASE+'/city/']])],body:`<main><div class="hero"><img src="map/japan.webp" width="1600" height="760" alt="大地圖的日本全圖"><div class="in"><nav class="crumb" aria-label="目前位置"><a href="../">首頁</a> › 全部城市</nav><h1>日本 ${C.length} 個城市旅遊指南</h1><p>${esc(ds)}</p><a class="btn big" href="../">${ic('pin')}打開日本旅遊大地圖</a><p class="sm">可縮放的立體地圖，景點、美食、飯店、機票和交通都在上面。</p></div></div><div class="in"><p class="hotk"><span class="rg">${[...HOT].map(by).map(c=>`<a class="hot" href="${SLUG[c.id]}/"><span aria-hidden="true">★</span>${esc(c.n)}</a>`).join('')}</span><span>標 ★ 的 ${HOT.size} 個城市是重點加強的親子城市，景點有照片、票價與休館日比較表。</span></p>${REG.map(r=>`<section><h2>${RN[r]||r}<small>${C.filter(c=>c.r===r).length} 個城市</small></h2><div class="rg">${C.filter(c=>c.r===r).map(c=>`<a${HOT.has(c.id)?' class="hot"':''} href="${SLUG[c.id]}/">${HOT.has(c.id)?'<span aria-hidden="true">★</span>':''}${esc(c.n)}</a>`).join('')}</div></section>`).join('')}</div></main>`}));
const sm=path.join(OUT,'sitemap.xml'),x=fs.readFileSync(sm,'utf8');
fs.writeFileSync(sm,x.replace('</urlset>',['city/',...C.map(c=>`city/${SLUG[c.id]}/`)].map(u=>`  <url><loc>${BASE}/${u}</loc></url>\n`).join('')+'</urlset>'));
TM.build({OUT,BASE,C,SLUG,L,FR,D,esc,a,km,P,page,crumb,mapu,ic,head,kids,spots});
/* 連到大地圖的連結共用同一個分頁（視窗名稱 jpmap）：第一次開新分頁，之後更新同一頁 */
const TABJS=`<script>window.name='jpguide';document.addEventListener('click',e=>{const a=e.target.closest('a[target=jpmap]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const w=open(a.href,'jpmap');w?w.focus():location.href=a.href})</script>`;
for(const k of ['city','kids'])for(const f of fs.readdirSync(path.join(OUT,k),{recursive:true}).filter(f=>/(^|[\\/])index\.html$/.test(f))){const q=path.join(OUT,k,f),dir=path.dirname(q),h=fs.readFileSync(q,'utf8');fs.writeFileSync(q,h.replace(/href="([a-z.\/]*\/)(#[^"]*)?"/g,(m,u,x)=>path.resolve(dir,u)===path.resolve(OUT)&&!u.startsWith('/')?`href="${u}${x||'#'}" target="jpmap"`:m).replace('</body>',TABJS+`<script src="${path.relative(dir,OUT)}/member.config.js"></script><script src="${path.relative(dir,OUT)}/member.js"></script></body>`))}
upd(BASE+'/',rd('index.html'));
fs.writeFileSync(sm,fs.readFileSync(sm,'utf8').replace(/<loc>([^<]+)<\/loc>/g,(m,u)=>{const e=LM[u.slice(BASE.length+1)];return e?`${m}<lastmod>${e[1]}</lastmod>`:m}));
if(STAMP)fs.writeFileSync(LMF,'{\n'+Object.keys(LM).sort().map(k=>JSON.stringify(k)+':'+JSON.stringify(LM[k])).join(',\n')+'\n}\n');
console.log(`城市頁 ${C.length} 頁`);
