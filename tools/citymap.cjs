/* 城市頁與親子主題頁小地圖的底圖。用大地圖的立體引擎往正下方拍，只在新增城市或想換取景時重跑。
   用法：node tools/citymap.cjs [城市代號或 kids-主題代號 …]（需要 playwright 與 Chrome）；輸出 tools/citymap/<代號>.png（再轉成 webp）與 frame.json（中心 x、y 與半高，單位同 map.js） */
const fs=require('fs'),path=require('path'),vm=require('vm'),http=require('http'),ROOT=path.join(__dirname,'..'),OUT=path.join(__dirname,'citymap');
const rd=f=>fs.readFileSync(path.join(ROOT,f+'.js'),'utf8'),box={window:{},document:{}};
const C=vm.runInNewContext(['map','data','more','guide','trip','food','kid2','metro','city2','slug'].map(rd).join('\n;')+'\n;C',box),SLUG=box.window.SLUG;
const mc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI,P=(la,lo)=>[(lo-127)*50,(mc(46)-mc(la))*50];
const frame=c=>{const o=P(c.lat,c.lon),d=c.s.filter(s=>s[2]).map(s=>P(s[2],s[3])).map(p=>[Math.hypot(p[0]-o[0],p[1]-o[1]),p]).sort((a,b)=>a[0]-b[0]).filter(e=>e[0]<45),p=[o,...d.slice(0,Math.ceil(d.length*.8)).map(e=>e[1])];
 const X=p.map(e=>e[0]),Y=p.map(e=>e[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 return[(x0+x1)/2,(y0+y1)/2,Math.max(4,(y1-y0)/2*1.3,(x1-x0)/2*.75*1.28)].map(v=>+v.toFixed(2))};
/* 主題頁：取景要框住那一頁的全部景點 */
const{PL,TH}=require('./theme.data.cjs'),tframe=t=>{const p=t.l.map(e=>PL[e[0]]).filter(e=>e.la).map(e=>P(e.la,e.lo)),X=p.map(e=>e[0]),Y=p.map(e=>e[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);return[(x0+x1)/2,(y0+y1)/2,Math.max(2,(y1-y0)/2*1.3,(x1-x0)/2*.75*1.28)].map(v=>+v.toFixed(2))};
(async()=>{let pw;for(const n of['playwright','/opt/node-tools/node_modules/playwright'])try{pw=require(n);break}catch(e){}
 const html=`<!DOCTYPE html><style>body{margin:0;overflow:hidden}#m{position:relative}.gl{position:absolute;inset:0;width:100%;height:100%}.fall{display:none}</style><div id="m"></div><script src="map.js"></script><script src="map3d.js"></script><script>
const RG=i=>i===1?1:i<8?2:i<15?3:i<24?4:i<31?5:i<36?6:i<40?7:i<47?8:9;window.init=async(w,h,e)=>{const m=document.getElementById('m');m.style.width=w+'px';m.style.height=h+'px';window.z=await Map3D(m,PREF,RG);z.theme({kind:'grass'});z.resize(w,h);z.rot(0,e-z.el)}</script>`;
 const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/_cap.html')return s.end(html);const f=path.join(ROOT,path.normalize(u));fs.readFile(f,(e,b)=>{if(e){s.statusCode=404;return s.end()}if(f.endsWith('.js'))s.setHeader('content-type','text/javascript');s.end(b)})}).listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));
 fs.mkdirSync(OUT,{recursive:true});const ff=path.join(OUT,'frame.json'),F=fs.existsSync(ff)?JSON.parse(fs.readFileSync(ff)):{},only=process.argv.slice(2),todo=[...C.map(c=>[SLUG[c.id],frame(c)]),...TH.map(t=>['kids-'+t.s,tframe(t)])].filter(e=>!only.length||only.includes(e[0]));
 const exe='/usr/bin/google-chrome',b=await pw.chromium.launch({...(fs.existsSync(exe)?{executablePath:exe}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const one=async()=>{const p=await b.newPage({viewport:{width:960,height:720}});await p.route('**/cloud.webp',r=>r.abort());await p.goto(`http://127.0.0.1:${srv.address().port}/_cap.html`);await p.evaluate(()=>init(960,720,1.5607));
  for(let e;e=todo.shift();){const[n,f]=e;F[n]=f;await p.evaluate(([x,y,k])=>z.fly([x,y],k,0,1),[f[0],f[1],360/f[2]]);await p.waitForLoadState('networkidle');await p.waitForTimeout(1300);fs.writeFileSync(path.join(OUT,n+'.png'),await p.screenshot())}};
 await Promise.all([one(),one(),one()]);
 if(!only.length||only.includes('japan')){const p=await b.newPage({viewport:{width:1600,height:760}});await p.route('**/cloud.webp',r=>r.abort());await p.goto(`http://127.0.0.1:${srv.address().port}/_cap.html`);await p.evaluate(()=>init(1600,760,1.02));await p.evaluate(()=>z.fly([-35,640],.72,0,1));await p.waitForTimeout(2500);fs.writeFileSync(path.join(OUT,'japan.png'),await p.screenshot())}
 fs.writeFileSync(ff,JSON.stringify(F));await b.close();srv.close()})();
