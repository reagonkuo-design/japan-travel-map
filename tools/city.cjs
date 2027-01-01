/* 由現有資料產生城市頁。用法：node tools/city.cjs <網站網址> <輸出資料夾>
   產生 <輸出>/city/index.html、city/<代號>/index.html，並把網址加進 <輸出>/sitemap.xml。
   內容全部來自 data.js、city2.js、kid2.js、kid3.js、ktrip.js、food.js、live.json 等檔案，改資料後重新部署就會更新。 */
const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT=path.join(__dirname,'..'),BASE=(process.argv[2]||'').replace(/\/+$/,''),OUT=process.argv[3];
if(!/^https:\/\//.test(BASE)||!OUT)throw Error('用法：node tools/city.cjs https://網址 輸出資料夾');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const src=['map','data','more','art','guide','trip','cam','food','kid2','metro','city2','kid3','ktrip','slug'].map(f=>rd(f+'.js')).join('\n;');
const box={window:{},document:{}};
const D=vm.runInNewContext(src+'\n;({PREF,C,DUR,HR,HOT,SAKURA,MOMIJI,SKI,FEST,FX2,FX3,FRT,KS,KD,TRIP,TK,AX,PASS,KID,KID2,KF})',box),SLUG=box.window.SLUG,L=JSON.parse(rd('live.json'));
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
const nolink=s=>(s||'').replace(/[，、]?票價請查連結/g,'').trim();

const kids=c=>[...(D.KID[c.id]||[]),...(D.KID2[c.id]||[])].map(e=>{const[n,j,k,io,age,d,xy]=e.split('|'),[la,lo]=(xy||'').split(',').map(Number);return{n,j,k,io,age,d,la,lo}})
 .filter((s,i,A)=>!A.slice(0,i).some(o=>o.j===s.j||o.n===s.n||(s.la&&o.la&&o.k===s.k&&Math.hypot(o.la-s.la,o.lo-s.lo)<.0035)));
const spots=c=>{const h=(D.HR[c.id]||'').split(',').map(Number),k=(D.KS[c.id]||'').split('|').map(e=>e.trim().split(' '));
 return[...c.s.map((s,i)=>({n:s[0],d:s[1],la:s[2],lo:s[3],h:h[i],k:k[0]?.[i]})),...(D.HOT[c.id]||[]).map((s,i)=>({n:s[0],d:s[1],h:s[2],la:s[3],lo:s[4],k:k[1]?.[i]}))].filter((s,i,A)=>!A.slice(0,i).some(o=>o.n===s.n))};
const foods=c=>{const f=[...c.f,...(D.FX2[c.id]||[])].map((e,i)=>({n:e[0],j:e[1],t:e[2],r:e[3]||D.FRT[c.id]?.[i]||0,b:e[4]})),seen=new Set(f.map(e=>e.j));
 return[f.slice(0,8),(D.FX3[c.id]||[]).map(e=>({n:e[0],j:e[1],t:e[2],r:e[3],b:e[4]})).filter(e=>!seen.has(e.j)).slice(0,10)]};
const hotels=c=>{const z=L.hotels[c.id]||{h:[]};return[...z.h,...(L.gh?.[c.id]||[])].filter((h,i,A)=>!A.slice(0,i).some(o=>o[1]===h[1])).slice(0,16).map(h=>({n:h[0],j:h[1],a:h[2],r:h[3]?(z.tr?`Trip.com ${(h[3]*2).toFixed(1)}／10`:`樂天旅遊 ${h[3].toFixed(2)}／5`):''}))};

const trip=(t,open)=>`<details${open?' open':''}><summary>${esc(t.n)}<span>${esc(t.t)}</span></summary>${t.m?`<p class="m">${esc(t.m)}</p>`:''}<ol class="t">${t.s.map(s=>{const p=s.split('|');
 return p[0][0]==='>'?`<li class="mv"><span>${esc((D.TK[p[0][1]]||['',''])[1])}${p[1]?'，'+esc(p[1]):''}</span></li>`:`<li><time>${esc(p[0])}</time><div><b>${esc(p[2])}</b>${p[3]?'<br>'+esc(p[3].replace(/適合 所有年齡/,'所有年齡都適合')):''}</div></li>`}).join('')}</ol></details>`;
const food=f=>`<li><h3>${a(gm(f.j),f.n)}</h3>${f.j!==f.n?`<span class="jp" lang="ja">${esc(f.j)}</span>`:''}<p class="f">${[esc(f.t),f.r?`食べログ <b>${f.r.toFixed(2)}</b>`:'',esc(f.b)].filter(Boolean).join('，')}</p></li>`;

const map=(c,S)=>{const[x,y]=P(c.lat,c.lon),q=S.filter(s=>s.la).map(s=>P(s.la,s.lo)).filter(([u,v])=>Math.abs(u-x)<80&&Math.abs(v-y)<60),
 h=Math.min(60,Math.max(18,...q.map(([u,v])=>Math.max(Math.abs(v-y),Math.abs(u-x)*.75)*1.15))),k=300/(2*h),X=u=>((u-x)*k+400/2).toFixed(1),Y=v=>((v-y)*k+150).toFixed(1);
 const put=[[200,150,c.n.length*17]],ok=(u,v,w)=>u>w/2+6&&u<394-w/2&&v>20&&v<286&&!put.some(o=>Math.abs(o[0]-u)<(o[2]+w)/2+8&&Math.abs(o[1]-v)<30)&&put.push([u,v,w]);
 const near=C.filter(o=>o!==c).map(o=>({o,p:P(o.lat,o.lon)})).sort((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)-Math.hypot(b.p[0]-x,b.p[1]-y)).filter(({o,p})=>ok(+X(p[0]),+Y(p[1]),o.n.length*14)).slice(0,6);
 return`<figure class="map"><svg viewBox="0 0 400 300" role="img" aria-label="${esc(c.n)}與周邊景點的相對位置"><image href="../japan.svg" x="${X(-260)}" y="${Y(0)}" width="${(1360*k).toFixed(1)}" height="${(1420*k).toFixed(1)}"/>${q.map(([u,v])=>`<circle class="s" cx="${X(u)}" cy="${Y(v)}" r="4.5"/>`).join('')}${near.map(({o,p})=>`<text class="o" x="${X(p[0])}" y="${Y(p[1])}" text-anchor="middle">${esc(o.n)}</text>`).join('')}<circle class="c" cx="200" cy="150" r="8"/><text x="200" y="134" text-anchor="middle">${esc(c.n)}</text></svg><figcaption>紅點是${esc(c.n)}，白點是這頁列出的景點。</figcaption></figure>`};

const ICON="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 46 46'%3E%3Crect width='46' height='46' rx='11' fill='%23c8402c'/%3E%3Cpath d='M7 34q11-4 16-19 5 15 16 19z' fill='%23fff'/%3E%3C/svg%3E";
const page=({title,desc,url,up,ld,body})=>`<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="zh_TW"><meta property="og:site_name" content="日本旅遊大地圖"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}/share.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ICON}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@500;700;900&amp;family=Noto+Serif+TC:wght@900&amp;display=swap"><link rel="stylesheet" href="${up}city.css">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':ld}).replace(/</g,'\\u003c')}</script></head><body>
<div class="bar"><div class="in"><a class="br" href="${up}../"><svg viewBox="0 0 46 46" aria-hidden="true"><rect width="46" height="46" rx="11" fill="#c8402c"/><path d="M7 34q11-4 16-19 5 15 16 19z" fill="#fff"/></svg>日本旅遊大地圖</a><a href="${up}">全部城市</a></div></div>
${body}
<footer><div class="in"><p>資料整理日期 ${esc(L.updated)}。營業時間、票價與班次會變動，出發前請以官方公告為準。</p><p><a href="${up}../">日本旅遊大地圖</a>是免費的日本自由行地圖，收錄 ${C.length} 個城市的景點、親子、美食、飯店與交通。</p></div></footer></body></html>
`;
const crumb=(A)=>({'@type':'BreadcrumbList',itemListElement:A.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))});

const city=c=>{const S=spots(c),K=kids(c),[F1,F2]=foods(c),H=hotels(c),T=D.TRIP.filter(t=>t.c===c.id),KT=T.filter(t=>t.kid),GT=T.filter(t=>!t.kid),n=c.n,url=`${BASE}/city/${SLUG[c.id]}/`;
 const fl=(c.fl||'').split(';').filter(Boolean).map(e=>e.split('|')),from=[...new Set(fl.map(e=>e[0]))].map(o=>`${o}出發有${[...new Set(fl.filter(e=>e[0]===o).map(e=>e[1]))].join('、')}`);
 const nr=C.filter(o=>o!==c).map(o=>[km([c.lat,c.lon],[o.lat,o.lon]),o]).sort((a,b)=>a[0]-b[0]).slice(0,8);
 const title=`${n}親子景點、美食、住宿與行程推薦｜日本旅遊大地圖`;
 const desc=`${n}自由行整理：親子景點有${join(K.map(k=>k.n),2)}，必去景點有${join(S.map(s=>s.n),3)}，在地美食有${join(c.dish.split('、'),3)}，再加上一日行程、住宿與機場交通。`;
 const sk=D.SAKURA[c.id],mo=D.MOMIJI[c.id],ski=D.SKI[c.id],fe=(D.FEST[c.id]||[]).filter(f=>f[2]>=today);
 const season=[sk&&`<li><h3>櫻花</h3><p>${/^\d/.test(sk[0])?`2027 年預測 ${esc(sk[0])} 開花${sk[1]?`、${esc(sk[1])} 滿開`:''}`:esc(sk[0])}${sk[2]?`。賞櫻地點：${esc(sk[2])}`:''}</p></li>`,
  mo&&`<li><h3>楓葉</h3><p>${/^\d/.test(mo[0])?`2026 年預測 ${esc(mo[0])} 前後最紅，可當下一季參考`:esc(mo[0])}${mo[1]?`。賞楓地點：${esc(mo[1])}`:''}</p></li>`,
  ski&&`<li><h3>滑雪</h3><p>${ski.map(s=>esc(s[0])+(s[2]?`（${esc(s[2])}）`:'')).join('、')}</p></li>`,
  ...fe.map(f=>`<li><h3>${esc(f[0])}</h3><p>${f[1].slice(0,4)} 年 ${md(f[1])}${f[2]!==f[1]?` 到 ${md(f[2])}`:''}${f[3]?`，${esc(f[3])}`:''}</p></li>`)].filter(Boolean);
 const ax=(D.AX[c.id]||[]).map(e=>{const[,w,to,y,m,fq,nt]=e.split('|');return`<li><h3>${esc(w)}</h3><p>${[to?`到${/^[A-Za-z]/.test(to)?' ':''}${esc(to)}`:'',+m?`約 ${m} 分鐘`:'',+y?`¥${(+y).toLocaleString('en')}`:''].filter(Boolean).join('，')}</p>${[fq,nolink(nt)].filter(Boolean).map(s=>`<p class="f">${esc(s)}</p>`).join('')}</li>`});
 const ps=D.PASS.map(e=>e.split('|')).filter(e=>(e[4]||'').split(',').includes(c.id)).slice(0,4);
 const sec=[['kids',`${n}親子景點`,K.length&&`<p class="m">標明室內或室外和適合年齡，下雨天也找得到備案。</p><ul class="g">${K.map(k=>`<li><h3>${a(gm(k.j),k.n)}</h3>${k.j!==k.n?`<span class="jp" lang="ja">${esc(k.j)}</span>`:''}<p>${esc(k.d)}</p><p class="f">${[k.io,k.age].filter(Boolean).map(esc).join('，')}</p></li>`).join('')}</ul>${KT.length?`<h3>${esc(n)}親子行程</h3>${KT.map((t,i)=>trip(t,!i)).join('')}`:''}`,'親子'],
 ['spots',`${n}必去景點`,S.length&&`<ul class="g">${S.map(s=>{const d=s.la?km([c.lat,c.lon],[s.la,s.lo]):0;return`<li><h3>${a(gm(s.n.split('・')[0]+' '+n.split('・')[0]),s.n)}</h3><p>${esc(s.d)}</p><p class="f">${[esc(D.KD[s.k]?.[0]||''),s.h?(s.h>=6?'建議排一整天':s.h<1?`建議停留 ${Math.round(s.h*12)*5} 分鐘`:`建議停留 ${s.h} 小時`):'',d>=3?`離市中心直線約 ${Math.round(d)} 公里`:''].filter(Boolean).join('，')}</p></li>`}).join('')}</ul>`,'景點'],
 ['trips',`${n}一日行程`,GT.length&&`<p class="m">時間標「估」的是依距離估算，出發前請再查時刻。</p>${GT.map((t,i)=>trip(t,!i)).join('')}`,'行程'],
 ['food',`${n}美食推薦`,(F1.length+F2.length)&&`<p>來${esc(n)}可以吃${esc(c.dish)}。${D.KF[c.id]&&D.KF[c.id]!==c.dish?`帶小孩可以點${esc(D.KF[c.id])}。`:''}</p>${F1.length?`<ul class="g">${F1.map(food).join('')}</ul>`:''}${F2.length?`${F1.length?'<h3>食べログ評分高的店</h3>':''}<ul class="g">${F2.map(food).join('')}</ul>`:''}<p class="m">${c.fs?`來源：${esc(c.fs)}。`:'來源：食べログ排行。'}評分會變動，去之前先確認營業日。</p>`,'美食'],
 ['stay',`${n}住宿推薦`,H.length&&`<ul class="g">${H.map(h=>`<li><h3>${a(gm(h.j),h.n)}</h3>${h.j!==h.n?`<span class="jp" lang="ja">${esc(h.j)}</span>`:''}<p class="f">${[esc(h.a),h.r].filter(Boolean).join('，')}</p></li>`).join('')}</ul><p class="m">房價每天不同，到<a href="../../#${c.id}">大地圖</a>選「飯店」，可以看大約價位，再查入住當天的價格。</p>`,'住宿'],
 ['access',`怎麼去${n}`,`${from.length?`<p>${c.via?'部分日期有直飛':'台灣有直飛航班'}：${esc(from.join('；'))}。${D.DUR[c.id]?`從桃園飛約 ${Math.floor(D.DUR[c.id]/60)} 小時${D.DUR[c.id]%60?` ${D.DUR[c.id]%60} 分`:''}。`:''}</p>`:''}${c.via?`<p>${esc(c.via)}</p>`:''}${ax.length?`<ul class="g">${ax.join('')}</ul>`:''}${ps.length?`<h3>可以用的周遊券</h3><ul class="g">${ps.map(p=>`<li><h3>${esc(p[0])}</h3><p>${esc(p[1])}</p><p class="f">${esc(nolink(p[2]).replace(/日 (\d{4,6})/g,(_,v)=>`日 ¥${(+v).toLocaleString('en')}`))}</p></li>`).join('')}</ul>`:''}`,'交通'],
 ['season',`${n}什麼時候去`,season.length&&`<ul class="g">${season.join('')}</ul>`,'季節']].filter(s=>s[2]);
 const intro=`這頁整理${n}的 ${K.length} 個親子景點、${S.length} 個必去景點、${T.length} 條一日行程，還有在地餐廳和住宿。${c.via||(from.length?'從台灣可以直飛。':'')}`;
 const body=`<main><div class="in"><nav class="crumb" aria-label="目前位置"><a href="../../">首頁</a> › <a href="../">全部城市</a> › ${esc(n)}</nav>
<div class="top"><div><h1>${esc(n)}親子景點、美食與行程</h1><p>${esc(intro)}</p><p>在地名物：${esc(c.dish)}。</p><a class="cta" href="../../#${c.id}">在大地圖上看${esc(n)}</a></div>${map(c,S)}</div></div>
<nav class="toc" aria-label="本頁內容"><div class="in">${sec.map(s=>`<a href="#${s[0]}">${s[3]}</a>`).join('')}</div></nav><div class="in">
${sec.map(s=>`<section id="${s[0]}"><h2>${esc(s[1])}</h2>${s[2]}</section>`).join('\n')}
<section><h2>${esc(n)}附近還可以去</h2><p class="m">括號是直線距離。</p><div class="rg">${nr.map(([d,o])=>`<a href="../${SLUG[o.id]}/">${esc(o.n)}（${Math.round(d)} 公里）</a>`).join('')}</div></section></div></main>`;
 return page({title,desc,url,up:'../',body,ld:[crumb([['日本旅遊大地圖',BASE+'/'],['全部城市',BASE+'/city/'],[n,url]]),{'@type':'TouristDestination',name:n,url,description:desc,geo:{'@type':'GeoCoordinates',latitude:c.lat,longitude:c.lon},includesAttraction:S.slice(0,10).map(s=>({'@type':'TouristAttraction',name:s.n,description:s.d}))}]})};

const out=path.join(OUT,'city');fs.mkdirSync(out,{recursive:true});
fs.copyFileSync(path.join(__dirname,'city.css'),path.join(out,'city.css'));
fs.writeFileSync(path.join(out,'japan.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-260 0 1360 1420" width="1360" height="1420"><path fill="#9cc563" stroke="#fffaf0" stroke-width=".35" d="${D.PREF.map(p=>p[2]).join('')}"/></svg>`);
for(const c of C){const d=path.join(out,SLUG[c.id]);fs.mkdirSync(d,{recursive:true});const h=city(c);if(/undefined|NaN|\[object/.test(h))throw Error(c.n+' 的頁面有缺資料');fs.writeFileSync(path.join(d,'index.html'),h)}
const t=`日本 ${C.length} 個城市旅遊指南：親子景點、美食、住宿與行程｜日本旅遊大地圖`,ds=`從北海道到沖繩，${C.length} 個日本城市各有一頁：親子景點、必去景點、一日行程、在地美食、住宿與交通，全繁體中文。`;
fs.writeFileSync(path.join(out,'index.html'),page({title:t,desc:ds,url:BASE+'/city/',up:'./',ld:[crumb([['日本旅遊大地圖',BASE+'/'],['全部城市',BASE+'/city/']])],body:`<main class="in"><nav class="crumb" aria-label="目前位置"><a href="../">首頁</a> › 全部城市</nav><h1>日本 ${C.length} 個城市旅遊指南</h1><p>${esc(ds)}</p>${REG.map(r=>`<section><h2>${RN[r]||r}</h2><div class="rg">${C.filter(c=>c.r===r).map(c=>`<a href="${SLUG[c.id]}/">${esc(c.n)}</a>`).join('')}</div></section>`).join('')}</main>`}));
const sm=path.join(OUT,'sitemap.xml'),x=fs.readFileSync(sm,'utf8');
fs.writeFileSync(sm,x.replace('</urlset>',['city/',...C.map(c=>`city/${SLUG[c.id]}/`)].map(u=>`  <url><loc>${BASE}/${u}</loc></url>\n`).join('')+'</urlset>'));
console.log(`城市頁 ${C.length} 頁`);
