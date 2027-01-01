import * as T from 'three';
const TOP=9,VE=6.2,EX=[-700,1500,-300,1800],X0=-260;
const load=async s=>{const i=new Image();i.src=s;await i.decode();return i};
const px=i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height).data};
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const ramp=(st,v)=>{if(v<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(v<=st[i][0]){const a=st[i-1],b=st[i],f=(v-a[0])/(b[0]-a[0]);return a[1].map((c,j)=>c+(b[1][j]-c)*f)}return st[st.length-1][1]};
const R_=o=>o.map(([v,c])=>[v,hex(c)]);
const GR=R_([[0,'#a5cd68'],[120,'#94c25d'],[450,'#74aa50'],[1000,'#578d47'],[1600,'#6c8650'],[2100,'#93906e'],[2700,'#c9c2ae']]);
const SK=R_([[-40,'#c6c6a0'],[-16,'#dccbb4'],[-7,'#f3cdd0'],[0,'#f7b4c8'],[5,'#f884ae'],[10,'#fb9dbd'],[15,'#fbc6d6'],[21,'#d3d3a6'],[30,'#9dcb70']]);
const MO=R_([[-45,'#76a551'],[-28,'#98b04f'],[-18,'#d3bd49'],[-9,'#f0a23a'],[-2,'#e2632f'],[4,'#c62f28'],[11,'#a83a2c'],[20,'#94664c'],[32,'#9d8a74']]);
const SN=R_([[0,'#96a27c'],[4,'#b7c1ae'],[25,'#e0e8ec'],[70,'#f3f8fb'],[140,'#ffffff'],[260,'#cfe8ff'],[400,'#a4d2fb']]);
window.Map3D=async(el,PREF,RG)=>{
 const [ri,si,fi,sni]=await Promise.all(['relief.png','sea.webp','flow.png','snow.png'].map(load)),GW=ri.width,GH=ri.height,rp=px(ri),fp=px(fi),sp=px(sni),FW=fi.width,FH=fi.height,FS=(EX[1]-EX[0])/FW;
 const R=new T.WebGLRenderer({antialias:true,alpha:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;
 R.domElement.className='gl';R.domElement.setAttribute('aria-hidden','true');el.prepend(R.domElement);const fall=document.createElement('canvas');fall.className='gl fall';R.domElement.after(fall);const fx=fall.getContext('2d');
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(28,1,10,9000);
 const amb=new T.HemisphereLight(0xffffff,0xe6eed8,1.6),sun=new T.DirectionalLight(0xfff6e8,2.1);sun.position.set(-70,-250,900);sun.target.position.set(420,-700,0);sun.castShadow=true;
 sun.shadow.mapSize.setScalar(innerWidth<900?2048:4096);Object.assign(sun.shadow.camera,{left:-900,right:900,top:900,bottom:-900,near:100,far:2400});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;sun.shadow.radius=3;sc.add(amb,sun,sun.target);
 const E=(x,y)=>{x=Math.round(x)-X0;y=Math.round(y);return x<0||y<0||x>=GW||y>=GH?0:rp[(y*GW+x)*4]*16},rz=h=>h>110?(h-110)/1000*VE:0,ID=(x,y)=>(x-=X0,x<0||y<0||x>=GW||y>=GH?0:rp[(y*GW+x)*4+1]);
 const N=(x,y)=>new T.Vector3(rz(E(x-1,y))-rz(E(x+1,y)),rz(E(x,y+1))-rz(E(x,y-1)),2).normalize();
 /* 地表顏色貼圖 */
 const cc=document.createElement('canvas');cc.width=GW;cc.height=GH;const c2=cc.getContext('2d'),im=c2.createImageData(GW,GH),tex=new T.CanvasTexture(cc);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 let TH={kind:'grass'},DF=null,dfKey='';const DW=136,DH=142;
 const field=pts=>{const f=new Float32Array(DW*DH);for(let j=0;j<DH;j++)for(let i=0;i<DW;i++){let a=0,b=0;for(const p of pts){const d=(p[0]-X0-i*10)**2+(p[1]-j*10)**2+60,w=1/(d*d);a+=w*p[2];b+=w}f[j*DW+i]=a/b}return f};
 const dfAt=(x,y)=>{const u=Math.min(DW-1.01,x/10),v=Math.min(DH-1.01,y/10),i=u|0,j=v|0,p=u-i,q=v-j,k=j*DW+i;return (DF[k]*(1-p)+DF[k+1]*p)*(1-q)+(DF[k+DW]*(1-p)+DF[k+DW+1]*p)*q};
 const W3=[255,255,253],SC={};
 const skin=()=>{const d=im.data,K=TH.kind;if(TH.pts){const k=K+TH.pts.length;if(k!==dfKey){DF=field(TH.pts);dfKey=k}}
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const o=(y*GW+x)*4,h=rp[o]*16,id=rp[o+1];let c,s=0;const cold=y<270?1500:y<620?2000:2600;
   if(K==='sakura'){c=ramp(SK,TH.day-dfAt(x,y)-h*.012);s=h>cold-300?Math.min(1,(h-cold+300)/500):0}
   else if(K==='momiji'){c=ramp(MO,TH.day-dfAt(x,y)+h*.024);s=h>cold+300?Math.min(1,(h-cold-300)/500):0}
   else if(K==='snow')c=ramp(SN,sp[o]*2);
   else{c=ramp(GR,h);const g=1+((RG(PREF_ID[id]||1)%3)-1)*.035;c=[c[0]*g,c[1]*g,c[2]*g];s=h>cold?Math.min(1,(h-cold)/450):0}
   if(y>1180&&K==='grass'&&h<200){c[0]+=8;c[1]+=8}d[o]=c[0]+(W3[0]-c[0])*s;d[o+1]=c[1]+(W3[1]-c[1])*s;d[o+2]=c[2]+(W3[2]-c[2])*s;d[o+3]=255}
  c2.putImageData(im,0,0);tex.needsUpdate=true};
 const PREF_ID=[0,...PREF.map(p=>p[0])];
 const G=[],side=new T.MeshLambertMaterial({color:'#93714a'}),line=new T.LineBasicMaterial({transparent:true,opacity:.6,color:'#fffdf0'}),uv=(g)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=(p.getX(i)-X0)/GW;u[i*2+1]=1+p.getY(i)/GH}g.setAttribute('uv',new T.BufferAttribute(u,2))};
 const cells=PREF.map(()=>[]);for(let y=1;y<GH-1;y++)for(let x=X0+1;x<X0+GW-1;x++){const i=ID(x,y);if(i&&(E(x,y)>110||E(x+1,y)>110||E(x,y+1)>110||E(x+1,y+1)>110))cells[i-1].push(x,y)}
 PREF.forEach((p,i)=>{const g=new T.Group(),shapes=[],lp=[];
  for(const r of p[2].split('Z')){const c=[...r.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m=>new T.Vector2(+m[1],-m[2]));if(c.length<3)continue;shapes.push(new T.Shape(c));
   c.forEach((a,j)=>{const b=c[(j+1)%c.length],n=Math.max(1,Math.ceil(a.distanceTo(b)/1.5));for(let k=0;k<n;k++)for(const t of[k/n,(k+1)/n]){const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;lp.push(x,y,TOP+rz(E(x,-y))+.35)}})}
  const top=new T.MeshLambertMaterial({map:tex}),eg=new T.ExtrudeGeometry(shapes,{depth:TOP,bevelEnabled:false});uv(eg);const ex=new T.Mesh(eg,[top,side]);ex.castShadow=ex.receiveShadow=true;
  const pos=[],nor=[],idx=[],mp=new Map(),vt=(x,y)=>{const k=y*GW+x-X0;let v=mp.get(k);if(v===undefined){v=pos.length/3;mp.set(k,v);const h=E(x,y),n=N(x,y);pos.push(x,-y,h>110?TOP+rz(h):TOP-.5);nor.push(n.x,n.y,n.z)}return v};
  const c=cells[i];for(let j=0;j<c.length;j+=2){const x=c[j],y=c[j+1],a=vt(x,y),b=vt(x+1,y),d=vt(x,y+1),e=vt(x+1,y+1);idx.push(a,d,b,b,d,e)}
  g.add(ex);if(idx.length){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('normal',new T.Float32BufferAttribute(nor,3));q.setIndex(idx);uv(q);const mt=new T.Mesh(q,top);mt.castShadow=mt.receiveShadow=true;g.add(mt)}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));g.add(new T.LineSegments(lg,line));sc.add(g);G.push({g,top,id:p[0]})});
 /* 海面、海流、雲 */
 const pl=(t,z,o)=>{t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(EX[1]-EX[0],EX[3]-EX[2]),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.position.set((EX[0]+EX[1])/2,-(EX[2]+EX[3])/2,z);m.renderOrder=o;sc.add(m);return m};
 const st=new T.Texture(si);st.needsUpdate=true;const sea=pl(st,-.5,-3);
 const sh=new T.Mesh(new T.PlaneGeometry(6000,6000),new T.ShadowMaterial({opacity:.22,depthWrite:false}));sh.position.set(420,-700,0);sh.receiveShadow=true;sh.renderOrder=-2;sc.add(sh);
 const vel=(x,y)=>{const i=Math.floor((x-EX[0])/FS),j=Math.floor((y-EX[2])/FS);if(i<0||j<0||i>=FW||j>=FH)return null;const o=(j*FW+i)*4;return fp[o+2]<128||ID(Math.round(x),Math.round(y))?null:[(fp[o]-128)*.02,(fp[o+1]-128)*.02]};
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,fpz=[],fs=[],fa=[];
 for(let t=0,n=0;t<26000&&n<2700;t++){let x=EX[0]+120+rnd()*1960,y=EX[2]+120+rnd()*1860,v=vel(x,y);if(!v)continue;const sp0=Math.hypot(...v);if(sp0<.08||rnd()>sp0*1.9+.06)continue;n++;const ph=rnd(),L=24;let ok=[[x,y]];for(let i=0;i<L;i++){v=vel(x,y);if(!v)break;const s=Math.hypot(...v)||1e-6,l=2+Math.min(4,s*4);x+=v[0]/s*l;y-=v[1]/s*l;ok.push([x,y])}if(ok.length<8)continue;for(let i=1;i<ok.length;i++)for(const k of[i-1,i]){fpz.push(ok[k][0],-ok[k][1],.6);fs.push(k/(ok.length-1),ph);fa.push(Math.min(1,.28+sp0*.75))}}
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fpz,3));fg.setAttribute('s',new T.Float32BufferAttribute(fs,2));fg.setAttribute('a',new T.Float32BufferAttribute(fa,1));
 const fm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:.4}},vertexShader:'attribute vec2 s;attribute float a;varying vec2 v;varying float w;void main(){v=s;w=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec2 v;varying float w;void main(){float h=fract(t*(.5+w*.6)+v.y)*1.5-.25;float d=h-v.x;float g=smoothstep(.45,0.,d)*step(0.,d);float e=smoothstep(0.,.15,v.x)*smoothstep(1.,.85,v.x);gl_FragColor=vec4(.88,.98,1.,(g*.85+.1)*e*w);}'});
 const fl=new T.LineSegments(fg,fm);fl.renderOrder=-1;sc.add(fl);
 let cloud=null;load('cloud.webp').then(i=>{const t=new T.Texture(i);t.needsUpdate=true;cloud=pl(t,13,5);upd()}).catch(()=>{});
 let W=1,H=1,tx=420,ty=-690,dist=2000,tz=0,az=0,el0=.98,on=null,raf=0,anim=0;const API={};
 const F=()=>H/(2*Math.tan(cam.fov*Math.PI/360));
 const hh=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,z=(m,o)=>rz(E(m,o));return z(X,Y)*(1-f)*(1-g)+z(X+1,Y)*f*(1-g)+z(X,Y+1)*(1-f)*g+z(X+1,Y+1)*f*g};const cset=()=>{const c=Math.cos(el0),q=Math.min(1,Math.max(0,(700-dist)/500));tz=q*(TOP+hh(tx,-ty));cam.near=Math.max(.1,dist*.06);cam.far=dist*6+900;cam.updateProjectionMatrix();cam.position.set(tx+dist*c*Math.sin(az),ty-dist*c*Math.cos(az),tz+dist*Math.sin(el0));if(el0>1.55)cam.up.set(-Math.sin(az),Math.cos(az),0);else cam.up.set(0,0,1);cam.lookAt(tx,ty,tz);cam.updateMatrixWorld()};
 const v=new T.Vector3(),PX=(x,y,z=0)=>{v.set(x,-y,z).project(cam);return[(v.x+1)*W/2,(1-v.y)*H/2]};
 const ground=(a,b)=>{v.set(a/W*2-1,1-b/H*2,.5).unproject(cam).sub(cam.position);const t=(tz-cam.position.z)/v.z;return t>0&&t<9000?[cam.position.x+v.x*t,cam.position.y+v.y*t]:null};
 const clampT=()=>{tx=Math.min(1150,Math.max(-300,tx));ty=Math.max(-1460,Math.min(20,ty));dist=Math.min(4200,Math.max(2.2,dist));el0=Math.min(1.5607,Math.max(.6,el0))};
 /* 細部圖磚：道路、鐵路、水域、市街，拉近才載入 */
 const TI=await fetch('t/index.json').then(r=>r.json()).catch(()=>null),HAS={1:new Set(TI?.[1]||[]),2:new Set(TI?.[2]||[]),3:new Set(Object.keys(TI?.[3]||{}))},SZ={1:40,2:10,3:2.5},pool=new Map(),opa={1:{value:0},2:{value:0},3:{value:0}},pk=new Map(),getT=async key=>{const[L,a,b]=key.split('_').map(Number),d=L===1?4:5,f=L===3?`p3_${TI[3][a+'_'+b]}`:`q${L}_${Math.floor(a/d)}_${Math.floor(b/d)}`;let q=pk.get(f);if(!q){q=fetch(`t/${f}.json`).then(r=>{if(!r.ok)throw 0;return r.json()});q.catch(()=>pk.delete(f))}pk.delete(f);pk.set(f,q);if(pk.size>(innerWidth<900?10:24))pk.delete(pk.keys().next().value);const t=new T.Texture(await load('data:image/webp;base64,'+(await q)[key]));t.needsUpdate=true;return t};let tt=0,want=new Set(),busy=0;
 const patch=(L,i,j)=>{const s=SZ[L],x0=i*s,y0=j*s,p=[],n=[],u=[],b=[],ix=[],st=L===1?1:L===2?.5:.25,q=s/st;for(let a=0;a<=q;a++)for(let c=0;c<=q;c++){const x=x0+c*st,y=y0+a*st,h=hh(x,y);p.push(x,-y,TOP+h+[0,.06,.1,.12][L]);n.push(0,0,1);u.push(c/q,1-a/q);b.push((x-X0)/GW,1-y/GH);if(a<q&&c<q){const k=a*(q+1)+c;ix.push(k,k+q+1,k+1,k+1,k+q+1,k+q+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('ub',new T.Float32BufferAttribute(b,2));g.setIndex(ix);return g};
 const seaTex=(()=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='rgb(76,163,184)';x.fillRect(0,0,2,2);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 const addTile=async key=>{const[L,i,j]=key.split('_').map(Number),h=HAS[L].has(i+'_'+j);if(!h&&L>1)return;const o={L,mesh:null,used:performance.now()};pool.set(key,o);let t=seaTex;if(h){busy++;try{t=await getT(key);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8}catch(e){busy--;pool.delete(key);return}busy--}if(!pool.has(key)){if(h)t.dispose();return}
  const m=new T.MeshLambertMaterial({map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-L,polygonOffsetUnits:-L});m.onBeforeCompile=s=>{s.uniforms.bt={value:tex};s.uniforms.op=opa[L];s.uniforms.th=themed;s.vertexShader='attribute vec2 ub;varying vec2 vB;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvB=ub;');s.fragmentShader='uniform sampler2D bt;uniform float op,th;varying vec2 vB;\n'+s.fragmentShader.replace('#include <map_fragment>','vec3 d=texture2D(map,vMapUv).rgb;vec3 b=texture2D(bt,vB).rgb;float g=clamp((d.g-max(d.r,d.b)*1.02)*9.,0.,1.);float l=dot(d,vec3(.3,.6,.1))/.47;diffuseColor.rgb=mix(d,b*min(l,1.35),g*th);diffuseColor.a=op;')};
  const ms=new T.Mesh(patch(L,i,j),m);ms.renderOrder=1+L;sc.add(ms);o.mesh=ms;draw()};
 const themed={value:.35};
 const tiles=()=>{if(!TI)return;const k=F()/dist;opa[1].value=Math.min(1,Math.max(0,(k-4.2)/2.6));opa[2].value=Math.min(1,Math.max(0,(k-30)/12));opa[3].value=Math.min(1,Math.max(0,(k-105)/45));for(const o of pool.values())if(o.mesh)o.mesh.visible=opa[o.L].value>0;clearTimeout(tt);tt=setTimeout(()=>{if(F()/dist<3.6)return;const c=[[0,0],[W,0],[0,H],[W,H],[W/2,0],[W/2,H/2]].map(q=>ground(...q)).filter(Boolean),x0=Math.min(...c.map(a=>a[0])),x1=Math.max(...c.map(a=>a[0])),y0=Math.min(...c.map(a=>-a[1])),y1=Math.max(...c.map(a=>-a[1])),now=performance.now();
   for(const L of F()/dist>95?[1,2,3]:F()/dist>28?[1,2]:[1]){const s=SZ[L],l=[];for(let i=Math.floor(x0/s);i<=Math.floor(x1/s);i++)for(let j=Math.floor(y0/s);j<=Math.floor(y1/s);j++)l.push([Math.hypot((i+.5)*s-tx,(j+.5)*s+ty),`${L}_${i}_${j}`]);l.sort((a,b)=>a[0]-b[0]);for(const[,key]of l.slice(0,innerWidth<900?26:44)){const o=pool.get(key);o?o.used=now:addTile(key)}}
   const old=[...pool].filter(([,o])=>o.mesh&&o.used<now-10).sort((a,b)=>a[1].used-b[1].used);while(pool.size>(innerWidth<900?44:90)&&old.length){const[key,o]=old.shift();sc.remove(o.mesh);o.mesh.geometry.dispose();if(o.mesh.material.map!==seaTex)o.mesh.material.map.dispose();o.mesh.material.dispose();pool.delete(key)}},140)};
 const draw=()=>{if(cloud){const o=TH.kind==='grass'?Math.min(.92,Math.max(0,(F()/dist<.35?1:(dist-420)/900))):0;cloud.material.opacity=o;cloud.visible=o>.02}fl.visible=dist>260;line.opacity=dist>200?.6:.25;R.render(sc,cam)};
 const upd=()=>{clampT();cset();tiles();if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()});API.onchange&&API.onchange()};
 const paint=()=>{for(const o of G){const s=o.id===on;o.top.emissive.set(s?'#ffb400':'#000');o.top.emissiveIntensity=s?.17:0}const dk=API.dark?.62:1;sea.material.color.setScalar(dk);amb.intensity=API.dark?1.05:1.6;sun.intensity=API.dark?1.5:2.1;side.color.set({sakura:'#a87c72',momiji:'#86563c',snow:'#8794a0'}[TH.kind]||'#93714a');R.shadowMap.needsUpdate=true};
 /* 動態：海流流動與花瓣、落葉、雪花。跑不動或使用者要求減少動態時停止 */
 const still=matchMedia('(prefers-reduced-motion:reduce)');let last=0,slow=0,cnt=0,dead=false;const P=[...Array(34)].map(()=>({x:Math.random(),y:Math.random(),s:.6+Math.random()*.8,r:Math.random()*6.28,v:.5+Math.random()}));
 const leaf={sakura(c){c.fillStyle='#ffc2d6';c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-7,1,-5,-6,-1,-6);c.lineTo(0,-4);c.lineTo(1,-6);c.bezierCurveTo(5,-6,7,1,0,6);c.fill()},momiji(c,i){c.fillStyle=['#d8412c','#ee8a33','#f0b53f'][i%3];c.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+(k-4.5)*.5,r=k%2?3:8.5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.lineTo(.6,8);c.lineTo(-.6,8);c.fill()},snow(c){c.fillStyle='#ffffffdd';c.beginPath();c.arc(0,0,2.4,0,7);c.fill()}};
 const tick=n=>{if(dead)return;requestAnimationFrame(tick);if(still.matches||n-last<42)return;const dt=Math.min(.1,(n-last)/1000);last=n;const t0=performance.now();fm.uniforms.t.value=(n/9000)%1000;draw();
  const L=leaf[TH.kind];if(L){fx.setTransform(fall.width/W,0,0,fall.height/H,0,0);fx.clearRect(0,0,W,H);P.forEach((p,i)=>{p.y+=dt*.045*p.v*(TH.kind==='snow'?1.2:1);p.x+=dt*.02*Math.sin(n/1500+i);p.r+=dt*p.v*.7;if(p.y>1.03){p.y=-.03;p.x=Math.random()}fx.save();fx.translate(p.x*W,p.y*H);fx.rotate(p.r);fx.scale(p.s,p.s*(.55+.45*Math.abs(Math.cos(p.r*1.3))));fx.globalAlpha=.9;L(fx,i);fx.restore()})}
  cnt++;const g=R.getContext();if(cnt%12===0){const q=performance.now();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));if(performance.now()-t0>70)slow++;else slow=0;if(slow>2){dead=true;fx.clearRect(0,0,W,H)}}};
 const go=(t,ms=650)=>{cancelAnimationFrame(anim);const s=[tx,ty,Math.log(dist),az,el0],e=[t.x??tx,t.y??ty,Math.log(t.d??dist),t.az??az,t.el??el0];const set=f=>{[tx,ty,,az,el0]=s.map((a,i)=>a+(e[i]-a)*f);dist=Math.exp(s[2]+(e[2]-s[2])*f);upd()};if(still.matches||!ms)return set(1);const t0=performance.now(),st=n=>{const f=Math.min(1,Math.max(0,(n-t0)/ms));set(f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2);if(f<1)anim=requestAnimationFrame(st)};anim=requestAnimationFrame(st)};
 Object.assign(API,{onchange:null,dark:false,at:([x,y])=>PX(x,y,TOP+hh(x,y)),sea:([x,y])=>PX(x,y,0),paint(){paint();upd()},select(id){if(id===on)return;on=id;paint();upd()},
  theme(t){const same=JSON.stringify([t.kind,t.day])===JSON.stringify([TH.kind,TH.day]);TH=t;themed.value=t.kind==='grass'?.35:1;if(same)return;fx.clearRect(0,0,fall.width,fall.height);skin();paint();upd()},
  resize(w,h){W=w;H=h;const r=Math.min(2,devicePixelRatio||1);R.setPixelRatio(r);R.setSize(w,h,false);fall.width=w*r;fall.height=h*r;cam.aspect=w/h;cam.updateProjectionMatrix();R.shadowMap.needsUpdate=true;upd()},
  stop(){cancelAnimationFrame(anim)},pan(a,b){const g=ground(...a),h=ground(...b);if(g&&h){tx+=g[0]-h[0];ty+=g[1]-h[1];upd()}},
  zoom(f,a=W/2,b=H/2){const g=ground(a,b);dist/=f;clampT();cset();const h=ground(a,b);if(g&&h){tx+=g[0]-h[0];ty+=g[1]-h[1]}upd()},
  rot(da,de){az+=da;el0+=de;upd()},
  fit(pts,ms,e){const pad=W<600?46:0,s=[tx,ty,dist,az,el0];const s3=Math.atan2(Math.sin(az),Math.cos(az));az=0;if(e)el0=e;for(let i=0;i<30;i++){clampT();cset();const q=pts.map(p=>PX(p[0],p[1],0)),xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),g=ground((x0+x1)/2,(y0+y1)/2+pad/2);if(g){tx=g[0];ty=g[1]}dist*=Math.max((x1-x0)/(W*.95),(y1-y0)/((H-pad)*.93))}const t={x:tx,y:ty,d:dist,az:0,el:el0};[tx,ty,dist]=s;az=s3;el0=s[4];go(t,ms)},
  fly([x,y],k,ms,ex){go({x,y:-y,d:ex?F()/k:Math.min(dist,F()/k)},ms)},view(){const c=[[0,0],[W,0],[0,H],[W,H]].map(q=>ground(...q)).filter(Boolean);return c.length<4?[-700,1500,-300,1800]:[Math.min(...c.map(a=>a[0])),Math.max(...c.map(a=>a[0])),Math.min(...c.map(a=>-a[1])),Math.max(...c.map(a=>-a[1]))]}});Object.defineProperties(API,{k:{get:()=>F()/dist},el:{get:()=>el0}});
 skin();paint();requestAnimationFrame(tick);return API};
