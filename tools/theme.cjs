/* 親子主題頁：由 tools/city.cjs 呼叫，產生 <輸出>/kids/index.html 與 kids/<代號>/index.html。
   內容在 theme.data.cjs。PL 是景點（票價、時間都來自官網，ck 是查證日期），TH 是各主題。 */
const fs=require('fs'),path=require('path');
const {PL,TH}=require('./theme.data.cjs'),PHO=require('./theme.photos.json');
const themesOf=id=>TH.filter(t=>t.c.includes(id));
/* 分享圖：tools/share/<代號>.jpg（1200×630），只用該頁有放的照片，作者與授權在該頁標示 */
const shared=k=>{if(!fs.existsSync(path.join(__dirname,'share',k+'.jpg')))throw Error('缺分享圖 tools/share/'+k+'.jpg，做法見 UPDATE.md 第 24 節');return`kids/share/${k}.jpg`};
/* 照片的結構化資料，讓 Google 圖片顯示作者與授權 */
const imgLd=(BASE,ks)=>ks.filter(k=>PHO[k]).map(k=>{const f=PHO[k];return{'@type':'ImageObject',contentUrl:`${BASE}/kids/photo/${k}.webp`,name:f.alt||PL[k].n,creditText:f.by,acquireLicensePage:f.pg,...(f.lu?{license:f.lu}:{})}});
function tools({C,SLUG,L,FR,D,esc,a,km,mapu,ic,kids,spots}){
 const by=id=>C.find(c=>c.id===id),up='../../city/',yen=n=>'¥'+n.toLocaleString('en'),nt=n=>'約 NT$'+(Math.round(n*L.fx/10)*10).toLocaleString('en');
 const pl=k=>{if(!PL[k])throw Error('theme.data.cjs 沒有景點 '+k);return PL[k]};
 const fam=p=>{const n=p.fee[0]+p.fee[1];return n?yen(n)+(p.fee[2]?' 起':''):'免費'};
 const tx=s=>s.split(/(\[[^\]]+\]\([a-z0-9-]+\))/).map(x=>{const m=x.match(/^\[(.+)\]\((.+)\)$/);if(!m)return esc(x);if(!TH.some(t=>t.s===m[2]))throw Error('沒有主題 '+m[2]);return`<a href="../${m[2]}/">${esc(m[1])}</a>`}).join('');
 /* 連到大地圖：大地圖有收錄就開那張卡片，沒收錄就用座標放標記 */
 const key=s=>s.replace(/[\s・！!〜~]/g,'').toLowerCase(),same=(s,p)=>key(s.j||'')===key(p.j)||s.n===p.n||s.la&&p.la&&km([s.la,s.lo],[p.la,p.lo])<.35&&(key(s.j||s.n).includes(key(p.j).slice(0,5))||key(p.j).includes(key(s.j||s.n).slice(0,5)));
 const toMap=p=>{const c=by(p.m),k=kids(c).find(s=>same(s,p)),v=!k&&spots(c).find(s=>same(s,p));return k?mapu(up,c,'kid',k.n):v?mapu(up,c,'see',v.n):p.la?mapu(up,c,'kid',p.n,p.la,p.lo):mapu(up,c,'kid')};
 const pin=p=>`<a class="pl" href="${esc(toMap(p))}" title="在大地圖上看">${esc(p.n)}</a>`;
 const icon=p=>{const c=by(p.m);return kids(c).find(s=>same(s,p))?.k||'kid'};
 /* 照片：theme.photos.json 記作者、授權與來源頁，圖檔在 tools/photo/<代號>.webp，沒有合適照片的景點不放 */
 const photo=(k,p,b='../')=>{const f=PHO[k];if(!f)return'';if(!fs.existsSync(path.join(__dirname,'photo',k+'.webp')))throw Error('缺照片 '+k);return`<figure class="pf"><img src="${b}photo/${k}.webp" width="800" height="500" loading="lazy" decoding="async" alt="${esc(f.alt||p.n)}"><figcaption>${f.alt?esc(f.alt)+'。':''}照片：<a href="${esc(f.pg)}" target="_blank" rel="noopener">${esc(f.by)}</a>，${f.lu?`<a href="${esc(f.lu)}" target="_blank" rel="noopener license">${esc(f.lic)}</a>`:esc(f.lic)}，經裁切縮小</figcaption></figure>`};
 /* 城市頁用：有照片的卡片，big 為六大城市的完整版，含票價、休館日與比較表 */
 const inCity=c=>Object.keys(PL).filter(k=>PL[k].m===c.id&&!/獨角獸/.test(PL[k].n));
 const mini=k=>{const p=PL[k],n=p.fee&&p.fee[0]+p.fee[1];return`<li${PHO[k]?'':' class="np"'}>${photo(k,p,'../../kids/')}<h3>${pin(p)}</h3><p class="tags"><span>${esc(p.io)}</span><span>${esc(p.age)}</span><span>${p.fee?`1 大 1 小 ${fam(p)}${n?`（${nt(n)}${p.fee[2]?' 起':''}）`:''}`:'票價看官網'}</span></p>${p.st?`<p class="f">${esc(p.st)}</p>`:''}</li>`};
 const table=ks=>`<div class="tw" tabindex="0" role="region" aria-label="比較表，可左右捲動"><table><thead><tr><th scope="col">地點</th><th scope="col">室內外</th><th scope="col">適合年齡</th><th scope="col">1 大 1 小（5 歲）</th><th scope="col">固定休館</th></tr></thead><tbody>${ks.map(k=>{const p=PL[k];return`<tr><th scope="row">${pin(p)}</th><td>${esc(p.io)}</td><td>${esc(p.age)}</td><td>${p.fee?fam(p):'看官網'}</td><td>${esc(p.of||p.off||'看官網')}</td></tr>`}).join('')}</tbody></table></div>`;
 return{by,up,yen,nt,pl,fam,tx,same,toMap,pin,icon,photo,inCity,mini,table}}
function build(X){const{OUT,BASE,C,SLUG,L,FR,D,esc,a,km,P,page,crumb,mapu,ic,head,kids,spots}=X,{by,up,yen,nt,pl,fam,tx,same,toMap,pin,icon,photo}=tools(X);
 const map=t=>{const f=FR['kids-'+t.s];if(!f)throw Error('缺主題頁小地圖，請跑 node tools/citymap.cjs kids-'+t.s);const W=480,H=360,k=H/2/f[2],at=(la,lo)=>{const[x,y]=P(la,lo);return[(x-f[0])*k+W/2,(y-f[1])*k+H/2]};
  const m=t.l.map(([e],i)=>({i:i+1,p:pl(e)})).filter(o=>o.p.la).map(o=>{const[x,y]=at(o.p.la,o.p.lo);return{...o,x,y}});
  for(let n=0;n<80;n++)for(const u of m)for(const v of m)if(u!==v){let dx=u.x-v.x||.1,dy=u.y-v.y||.1,d=Math.hypot(dx,dy);if(d<31){const g=(31-d)/2/d;u.x+=dx*g;u.y+=dy*g;v.x-=dx*g;v.y-=dy*g}}
  const B=[],hit=(x,y,w,h)=>B.some(b=>x<b[0]+b[2]&&b[0]<x+w&&y<b[1]+b[3]&&b[1]<y+h),tw=s=>[...s].reduce((n,e)=>n+(e>'\u2e80'?13.5:8),0);
  for(const o of m){o.x=Math.min(W-18,Math.max(18,o.x));o.y=Math.min(H-18,Math.max(18,o.y));B.push([o.x-16,o.y-16,32,32])}
  let lab='';for(const o of m){const w=tw(o.p.n);for(const[lx,ly,an]of[[o.x+20,o.y+5,'start'],[o.x-20,o.y+5,'end'],[o.x,o.y+32,'middle'],[o.x,o.y-21,'middle']]){const bx=an==='start'?lx:an==='end'?lx-w:lx-w/2;if(bx<6||bx+w>W-6||ly<16||ly>H-8||hit(bx-2,ly-14,w+4,18))continue;B.push([bx-2,ly-14,w+4,18]);lab+=`<text class="o" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${an}">${esc(o.p.n)}</text>`;break}}
  return`<figure class="map"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(t.h)}的位置圖"><image class="bg" href="${up}map/kids-${t.s}.webp" width="${W}" height="${H}"/>${lab}${m.map(o=>`<a href="#p${o.i}" aria-label="${o.i}，${esc(o.p.n)}"><circle class="p" cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="14.5"/><text class="no" x="${o.x.toFixed(1)}" y="${(o.y+5.5).toFixed(1)}" text-anchor="middle">${o.i}</text></a>`).join('')}</svg></figure>`};
 const card=([k,note],i)=>{const p=pl(k),r=(x,v)=>v?`<div><dt>${x}</dt><dd>${v}</dd></div>`:'',n=p.fee&&p.fee[0]+p.fee[1];
  return`<li id="p${i+1}"${PHO[k]?'':' class="np"'}>${photo(k,p)}<div class="ph"><span class="no">${i+1}</span><div><h3>${pin(p)}</h3>${p.j!==p.n?`<span class="jp" lang="ja">${esc(p.j)}</span>`:''}</div></div><p class="tags"><span>${esc(p.io)}</span><span>${esc(p.age)}</span>${p.fee?`<span>1 大 1 小 ${fam(p)}${n?`（${nt(n)}${p.fee[2]?' 起':''}）`:''}</span>`:''}</p><p>${tx(note)}</p>${p.w?`<p class="warn">${esc(p.w)}</p>`:''}<dl>${r('票價',p.f&&esc(p.f)+(p.sub?'（查自旅遊資訊網站，請以官網為準）':''))}${r('時間',p.h&&esc(p.h))}${r('休館',p.off&&esc(p.off))}${r('交通',p.st&&esc(p.st))}</dl>${p.f?'':'<p class="m">票價和開放時間請看官方網站。</p>'}<p class="lk"><a class="btn" href="${esc(toMap(p))}">${ic('pin')}在大地圖上看</a>${p.u?a(p.u,'官方網站'):a('https://www.google.com/search?q='+encodeURIComponent(p.j+' 公式サイト'),'搜尋官方網站')}</p></li>`};
 const plan=t=>`${t.pi?`<p class="lead">${tx(t.pi)}</p>`:''}<div class="days">${t.plan.map((d,i)=>`<div class="day"><h3>第 ${i+1} 天：${esc(d[0])}</h3><ol class="t">${d.slice(1).map(([w,x,y],n,A)=>{const p=PL[x],b=n&&PL[A[n-1][1]],s=p?.la&&b?.la?km([b.la,b.lo],[p.la,p.lo]):0,g=p?icon(p):0;return`${s?`<li class="mv">${ic(t.car?'car':s<1.2?'walk':'train')}<span>直線約 ${s<1.2?Math.max(1,Math.round(s*10))*100+' 公尺':Math.round(s)+' 公里'}</span></li>`:''}<li><time>${esc(w)}</time><span class="kic" style="background:${g&&D.KD[g]?.[1]||'#4a6a7d'}">${ic(g&&D.G[g]?g:'pin')}</span><div><b>${p?pin(p):esc(x)}</b><p>${tx(y)}</p></div></li>`}).join('')}</ol></div>`).join('')}</div>`;
 const out=path.join(OUT,'kids');fs.mkdirSync(out,{recursive:true});
 fs.cpSync(path.join(__dirname,'photo'),path.join(out,'photo'),{recursive:true});
 fs.copyFileSync(path.join(__dirname,'theme.css'),path.join(out,'theme.css'));
 fs.cpSync(path.join(__dirname,'share'),path.join(out,'share'),{recursive:true});const usedS=new Set();
 for(const t of TH){const url=`${BASE}/kids/${t.s}/`,ks=t.l.map(x=>x[0]),cs=t.c.map(by);if(cs.some(c=>!c))throw Error(t.s+' 的城市代號有誤');
  const ck=ks.map(k=>pl(k).ck).sort()[0],rel=[...TH.filter(x=>x!==t&&x.c.some(c=>t.c.includes(c))),...TH.filter(x=>x!==t&&!x.c.some(c=>t.c.includes(c))&&x.g===t.g)].slice(0,6);
  const P1=t.plan&&['trips','plan',t.pt||'行程安排',plan(t),'行程',''],sec=[
   ['food','kid','先看這裡：怎麼選',`<ul class="pick">${t.q.map(([x,y])=>`<li><b>${esc(x)}</b><span>${tx(y)}</span></li>`).join('')}</ul>`,'怎麼選',''],t.pf&&P1,
   ['spots','tk','票價與休館日比較',`<div class="tw" tabindex="0" role="region" aria-label="比較表，可左右捲動"><table><thead><tr><th scope="col">地點</th><th scope="col">室內外</th><th scope="col">適合年齡</th><th scope="col">1 大 1 小（5 歲）</th><th scope="col">固定休館</th></tr></thead><tbody>${ks.map((k,i)=>{const p=pl(k);return`<tr><th scope="row"><a href="#p${i+1}">${esc(p.n)}</a></th><td>${esc(p.io)}</td><td>${esc(p.age)}</td><td>${p.fee?fam(p):'看官網'}</td><td>${esc(p.of||p.off||'看官網')}</td></tr>`}).join('')}</tbody></table></div>`,'比較表',`票價以官網為主，查證日期 ${ck.replace(/-/g,'/')}。有「起」的會依日期變動。`],
   ['kids','see',t.lt||'逐一介紹',`<ul class="ps">${t.l.map(card).join('')}</ul>`,'景點','點名稱會打開大地圖，直接看到位置和附近的店。'],!t.pf&&P1,
   ['access','info','出發前注意',`<ul class="tip">${t.t.map(x=>`<li>${tx(x)}</li>`).join('')}</ul>`,'注意事項','']].filter(Boolean);
  const body=`<main><div class="in"><nav class="crumb" aria-label="目前位置"><a href="../../">首頁</a> › <a href="../">親子主題</a> › ${esc(t.b)}</nav>
<div class="top"><div><h1>${esc(t.h)}</h1>${t.i.map(x=>`<p>${tx(x)}</p>`).join('')}<a class="btn big" href="${esc(mapu(up,cs[0],'kid'))}">${ic('pin')}在大地圖上看${t.g==='全日本主題比較'?'':esc(cs[0].n)}親子景點</a></div>${map(t)}</div></div>
<nav class="toc" aria-label="本頁內容"><div class="in">${sec.map(s=>`<a class="s-${s[0]}" href="#${s[0]}"><span class="si">${ic(s[1])}</span>${s[4]}</a>`).join('')}</div></nav>
${sec.map(s=>`<section id="${s[0]}" class="sec s-${s[0]}"><div class="in">${head(s[1],s[2],s[5])}${s[3]}</div></section>`).join('\n')}
<div class="in"><p class="m src">適合年齡是參考建議，實際限制以官網為準。台幣用 1 日圓約 ${L.fx.toFixed(3)} 換算。票價和營業日會變動，出發前請再看一次官網。</p><section><h2>相關主題</h2><div class="rg">${rel.map(r=>`<a href="../${r.s}/">${esc(r.b)}</a>`).join('')}</div></section>
<section><h2>城市旅遊指南</h2><p class="m">有更多親子景點、餐廳、住宿和機場交通。</p><div class="rg">${cs.map(c=>`<a href="${up}${SLUG[c.id]}/">${esc(c.n)}</a>`).join('')}</div></section></div></main>`;
  const wp=ks.filter(k=>PHO[k]),sk=wp.find(k=>!usedS.has(k))||wp[0];usedS.add(sk);
  const html=page({title:t.t1+'｜日本旅遊大地圖',desc:t.d,url,up,body,css:'../theme.css',img:shared(sk),alt:PHO[sk].alt||pl(sk).n,ld:[crumb([['日本旅遊大地圖',BASE+'/'],['親子主題',BASE+'/kids/'],[t.b,url]]),{'@type':'ItemList',name:t.h,itemListElement:ks.map((k,i)=>({'@type':'ListItem',position:i+1,name:pl(k).n}))},{'@type':'Article',headline:t.h,description:t.d,url,inLanguage:'zh-Hant',dateModified:'@@UPD@@',image:[BASE+'/'+shared(sk)],author:{'@type':'Organization',name:'日本旅遊大地圖',url:BASE+'/'},publisher:{'@type':'Organization',name:'日本旅遊大地圖',url:BASE+'/'}},...imgLd(BASE,ks)]});
  if(/undefined|NaN|\[object/.test(html))throw Error(t.s+' 主題頁有缺資料');
  const d=path.join(out,t.s);fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,'index.html'),html)}
 const ds=`從北海道到沖繩的 ${TH.length} 個日本親子主題：下雨天去哪、幼兒景點、動物園、恐龍、玩雪、幾天幾夜怎麼排，附票價、休館日與適合年齡。`;
 fs.writeFileSync(path.join(out,'index.html'),page({title:`日本親子旅遊主題 ${TH.length} 選：全日本景點、雨天備案、行程｜日本旅遊大地圖`,desc:ds,url:BASE+'/kids/',up:'../city/',css:'theme.css',ld:[crumb([['日本旅遊大地圖',BASE+'/'],['親子主題',BASE+'/kids/']])],body:require('./theme.index.cjs')({TH,PREF:D.PREF,esc,pl,city:id=>by(id).n})}));
 const sm=path.join(OUT,'sitemap.xml');
 fs.writeFileSync(sm,fs.readFileSync(sm,'utf8').replace('</urlset>',['kids/',...TH.map(t=>`kids/${t.s}/`)].map(u=>`  <url><loc>${BASE}/${u}</loc></url>\n`).join('')+'</urlset>'));
 console.log(`親子主題頁 ${TH.length} 頁`)}
module.exports={build,themesOf,tools,shared,imgLd,PHO,PL,TH};
