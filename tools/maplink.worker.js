// 解開 Google 地圖分享短連結，只回傳轉址後的網址。不存任何資料。
const OK = ['https://jptripmap.com', 'https://www.jptripmap.com'];
const SHORT = /^https:\/\/(maps\.app\.goo\.gl\/[\w-]+|goo\.gl\/maps\/[\w-]+)$/;
const FULL = h => /^((www|maps)\.)?google\.(com|co\.jp|com\.tw|com\.hk)$/.test(h);
export default {
  async fetch(req) {
    const o = req.headers.get('Origin') || '';
    const H = { 'Content-Type': 'application/json; charset=utf-8', 'Vary': 'Origin', 'X-Content-Type-Options': 'nosniff' };
    if (OK.includes(o)) H['Access-Control-Allow-Origin'] = o;
    const out = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });
    if (req.method !== 'GET' || !OK.includes(o)) return out({ e: 'origin' }, 403);
    let u = (new URL(req.url).searchParams.get('u') || '').split('?')[0];
    if (!SHORT.test(u)) return out({ e: 'link' }, 400);
    try {
      for (let i = 0; i < 4; i++) {
        const r = await fetch(u, { redirect: 'manual', headers: { 'Accept-Language': 'zh-TW,ja;q=0.8' } });
        const l = r.headers.get('Location');
        if (!l) break;
        const n = new URL(l, u);
        if (n.protocol !== 'https:') break;
        if (FULL(n.hostname) && n.pathname.startsWith('/maps')) return out({ u: n.href });
        if (!SHORT.test(n.origin + n.pathname)) break;
        u = n.origin + n.pathname;
      }
    } catch (e) {}
    return out({ e: 'resolve' }, 502);
  }
};
