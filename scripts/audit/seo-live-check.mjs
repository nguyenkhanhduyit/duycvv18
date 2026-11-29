/** Read-only public deployment audit. Usage: node scripts/audit/seo-live-check.mjs https://example.com 12 */
import assert from 'node:assert/strict';
const origin=new URL(process.argv[2]||'https://www.nguyenkhanhduyit.site').origin;
const limit=Math.max(1,Math.min(50,Number(process.argv[3])||12));
let pass=0,fail=0;
const check=(ok,label,detail='')=>{console.log(`${ok?'PASS':'FAIL'} ${label}${detail?' — '+detail:''}`);ok?pass++:fail++;};
const fetchPublic=async url=>fetch(url,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{Accept:'text/html,application/xml,text/plain,*/*','User-Agent':'Duy-SEO-ReadOnly-Audit/1.0'}});
const read=async path=>{const u=new URL(path,origin);const r=await fetchPublic(u);return {r,text:await r.text(),url:u.href}};
const decode=s=>String(s).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
try{
 const robots=await read('/robots.txt');check(robots.r.status===200,'robots.txt HTTP 200');check(!/^\s*Disallow:\s*\/\s*$/mi.test(robots.text),'robots.txt not globally blocked');check(robots.text.includes(`${origin}/sitemap.xml`),'robots sitemap points to submitted origin');
 const sm=await read('/sitemap.xml');check(sm.r.status===200&&/<urlset\b/.test(sm.text),'sitemap HTTP 200 with XML URL set');
 const urls=[...new Set([...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1])))];check(urls.length>0,'sitemap includes URLs',`${urls.length}`);check(urls.every(v=>{try{return new URL(v).origin===origin&&!/^\/(admin|api)(\/|$)/.test(new URL(v).pathname)}catch{return false}}),'sitemap same-origin and public only');
 const candidates=[...new Set([origin+'/',origin+'/blog',...urls])].slice(0,limit);
 for(const url of candidates){if(new URL(url).origin!==origin)continue;try{
  const {r,text}=await read(url);check(r.status===200,`${url} HTTP 200`,String(r.status));if(r.status!==200)continue;
  const body=text.split(/<body[^>]*>/i)[1]?.split('</body>')[0]||'';const canonical=[...text.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi)].map(m=>decode(m[1]));
  check(canonical.length===1&&canonical[0]===url,`${url} self-canonical`,canonical.join(', '));
  check(!/noindex/i.test(r.headers.get('x-robots-tag')||'')&&!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(text),`${url} indexable directives`);
  check(/<title>[^<]+<\/title>/i.test(text)&&/<meta\s+name="description"\s+content="[^"]+/i.test(text),`${url} metadata`);
  check(body.includes('class="server-readable"')&&(body.match(/<h1(?:\s|>)/gi)||[]).length===1,`${url} initial HTML has readable content and one H1`);
  const schema=[...text.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];let valid=schema.length>0;for(const m of schema)try{JSON.parse(m[1])}catch{valid=false}check(valid,`${url} JSON-LD parses`);
 }catch(e){check(false,url,e.message)}}
 const missing=await read('/__seo-audit-missing-2026-11-28');check(missing.r.status===404,'unknown URL returns HTTP 404',String(missing.r.status));
 console.log(`\n${pass} PASS / ${fail} FAIL. Technical HTTP checks only: not Google indexing or ranking evidence.`);
 if(fail)process.exitCode=1;
}catch(e){console.error('BLOCKED',e.message);process.exitCode=2;}
