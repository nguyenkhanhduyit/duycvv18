import { normalizeBlogSlug } from './blogSlug.js';
import { articleLocales, articlePathForLocale } from './seoPolicy.js';
import { isPublicBlogPost } from './formatRobotsMeta.js';
import { findRedirectRule, validateRedirects, resolveRedirectTarget } from './redirectMatch.js';

/** Preserve already published URLs when an existing post's stable ID changes slug.
 * Explicit user redirects are never silently replaced. A conflict blocks the rename
 * before persistence, so the editor can fix the rule without losing an indexed URL.
 */
export function preservePublishedBlogUrls(previous, next, rules, origin) {
  const current = Array.isArray(rules) ? rules : [];
  if (!Array.isArray(previous) || !Array.isArray(next)) return current;
  const byId = new Map(next.filter(p=>p?.id!=null).map(p=>[String(p.id),p]));
  const canonicalPaths = new Set(next.filter(isPublicBlogPost).flatMap(p=>articleLocales(p).map(l=>articlePathForLocale(p,l))));
  const output = current.map(r=>({...r}));
  for (const before of previous) {
    if (!isPublicBlogPost(before) || before.id==null) continue;
    const after=byId.get(String(before.id));
    if(!isPublicBlogPost(after))continue;
    const oldSlug=normalizeBlogSlug(before.slug),newSlug=normalizeBlogSlug(after.slug);
    if(!oldSlug||!newSlug||oldSlug===newSlug)continue;
    for (const locale of articleLocales(after)) {
      const path=articlePathForLocale(after,locale);
      if(findRedirectRule(path,output))throw new Error(`URL mới ${path} đang là URL chuyển hướng. Hãy sửa quy tắc tại Điều hướng link trước khi đổi slug.`);
    }
    for(const locale of articleLocales(before)){
      const from=articlePathForLocale(before,locale),to=articlePathForLocale(after,locale);
      if(canonicalPaths.has(from))throw new Error(`URL cũ ${from} đang được sử dụng bởi bài viết khác. Không thể tạo chuyển hướng an toàn.`);
      const existing=findRedirectRule(from,output);
      if(existing){
        const expected=new URL(to,origin).href;
        if(resolveRedirectTarget(new URL(from,origin).href,output)!==expected)throw new Error(`URL cũ ${from} đã có quy tắc khác. Hãy kiểm tra Điều hướng link.`);
        continue;
      }
      output.push({from,to,type:301});
    }
  }
  return validateRedirects(output,origin);
}
