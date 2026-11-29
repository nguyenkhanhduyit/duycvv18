/** CMS redirects are exact URL paths; full HTTP(S) source URLs are accepted for the site. */
export function normalizeRedirectPath(value) {
  let raw=String(value||'').trim();
  if (/^https?:\/\//i.test(raw)) {try {raw=new URL(raw).pathname;} catch{return '';}}
  raw=raw.split(/[?#]/)[0];
  if (!raw || raw.startsWith('//') || /[\\\s\x00-\x1f]/.test(raw)) return '';
  if (!raw.startsWith('/')) raw='/'+raw;
  return raw.replace(/\/+$/,'')||'/';
}
export function matchRedirectPath(pathname,from){const a=normalizeRedirectPath(pathname),b=normalizeRedirectPath(from);return Boolean(a&&b&&a===b);}
export function findRedirectRule(pathname,redirects){return Array.isArray(redirects)?redirects.find(r=>r?.from&&r?.to&&matchRedirectPath(pathname,r.from))||null:null;}
export function isSameRedirectUrl(currentHref,targetHref){try{const a=new URL(currentHref),b=new URL(targetHref,currentHref);return a.origin===b.origin&&normalizeRedirectPath(a.pathname)===normalizeRedirectPath(b.pathname)&&a.search===b.search;}catch{return false;}}
export function safeRedirectTarget(value,base){const s=String(value||'').trim();if(!s||s.startsWith('//')||/[\\\x00-\x20]/.test(s)||(!s.startsWith('/')&&!/^https?:\/\//i.test(s)))return null;try{const u=new URL(s,base);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u:null;}catch{return null;}}
const reserved=p=>/^\/(?:admin|api|assets|img)(?:\/|$)/i.test(p);
export function validateRedirects(rules,origin='https://example.invalid'){
 if(!Array.isArray(rules))throw new Error('Danh sách chuyển hướng không hợp lệ.');
 let base;try{base=new URL(origin);if(!['http:','https:'].includes(base.protocol))throw new Error('Invalid site origin');}catch{base=new URL('https://example.invalid');}const seen=new Set(),out=[];
 const sameSite=u=>u.hostname.replace(/^www\./i,'')===base.hostname.replace(/^www\./i,'');
 for(const [i,r] of rules.entries()){
  const source=String(r?.from||'').trim(),to=String(r?.to||'').trim();if(!source&&!to)continue;
  const from=normalizeRedirectPath(source),target=safeRedirectTarget(to,base);
  if(!from||!target||(!source.startsWith('/')&&!/^https?:\/\//i.test(source))||reserved(from)||(/[?#]/.test(source)))throw new Error(`Redirect ${i+1}: URL cũ/mới không hợp lệ.`);
  if(/^https?:\/\//i.test(source)&&!sameSite(new URL(source)))throw new Error(`Redirect ${i+1}: URL cũ phải thuộc website.`);
  if(seen.has(from))throw new Error(`Redirect ${i+1}: trùng URL nguồn.`);seen.add(from);
  if(sameSite(target)&&normalizeRedirectPath(target.pathname)===from)throw new Error(`Redirect ${i+1}: URL nguồn và đích trùng nhau.`);
  out.push({from,to,type:301});
 }
 const map=new Map(out.map(r=>[r.from,r]));
 for(const r of out){const visited=new Set();let cur=r;while(cur){if(visited.has(cur.from))throw new Error('Phát hiện vòng lặp chuyển hướng.');visited.add(cur.from);const t=safeRedirectTarget(cur.to,base);cur=t&&sameSite(t)?map.get(normalizeRedirectPath(t.pathname)):null;}}
 return out;
}
export function resolveRedirectTarget(href,rules){try{const u=new URL(href);if(reserved(u.pathname))return null;let cur=u;const seen=new Set();for(let i=0;i<50;i++){const rule=findRedirectRule(cur.pathname,rules);if(!rule)return cur.href===u.href?null:cur.href;const next=safeRedirectTarget(rule.to,cur);if(!next||isSameRedirectUrl(cur.href,next.href)||seen.has(next.href))return null;seen.add(cur.href);if(next.origin!==u.origin)return next.href;cur=next;}return null;}catch{return null;}}
