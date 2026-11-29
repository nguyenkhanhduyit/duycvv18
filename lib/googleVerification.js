/** Only accept the explicit GSC token or the named Google meta tag. */
export function extractGoogleVerification(raw, { metaOnly=false } = {}) {
  if (typeof raw !== 'string') return '';
  const text=raw.trim();
  const valid=value=>/^[A-Za-z0-9_-]{8,256}$/.test(value||'')?value:'';
  for (const tag of text.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^'"<>])*?>/gi)) {
    const attrs=Object.create(null);
    for(const m of tag[0].matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[m[1].toLowerCase()]=m[2]??m[3]??m[4];
    if(String(attrs.name||'').toLowerCase()==='google-site-verification')return valid(String(attrs.content||'').trim());
  }
  return metaOnly?'':valid(text);
}
export function buildGoogleVerificationMeta(code) {
  const safe=extractGoogleVerification(code);
  return safe?`<meta name="google-site-verification" content="${safe}" />`:'';
}
