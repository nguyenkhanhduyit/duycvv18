/** Normalize robots meta from string or CMS object { index, nofollow, ... }. */
export function formatRobotsMeta(robots, fallback = 'index, follow') {
  if (!robots) return fallback;
  if (typeof robots === 'string' && robots.trim()) return robots.trim().replace(/(?:^|[\s,])none(?=$|[\s,])/gi, match => match.replace(/none/i, 'noindex, nofollow'));

  if (typeof robots === 'object') {
    const parts = [robots.index === false ? 'noindex' : 'index'];
    parts.push(robots.nofollow ? 'nofollow' : 'follow');
    if (robots.noarchive) parts.push('noarchive');
    if (robots.noimageindex) parts.push('noimageindex');
    if (robots.nosnippet) parts.push('nosnippet');
    return parts.join(', ');
  }

  return fallback;
}

export function isPublicBlogPost(post) {
  if (!post || post.status !== 'published') return false;
  return post.visible !== false;
}

/** Published, visible, and not explicitly noindex — safe for sitemap/RSS. */
export function isIndexableBlogPost(post, siteRobotsFallback = 'index, follow') {
  if (!isPublicBlogPost(post) || !String(post.slug || '').trim()) return false;
  if (/noindex/i.test(formatRobotsMeta(siteRobotsFallback))) return false;
  const robots = formatRobotsMeta(post.robots, formatRobotsMeta(siteRobotsFallback));
  return !/noindex/i.test(robots);
}

/** Large preview eligibility is optional; never override explicit image/snippet restrictions. */
export function formatPublicRobots(robots, fallback='index, follow') {
  const value=formatRobotsMeta(robots,fallback);
  if (/(?:^|[\s,])(?:noindex|noimageindex|nosnippet|max-snippet\s*:\s*0)(?=$|[\s,])/i.test(value) || /max-image-preview\s*:/i.test(value)) return value;
  return `${value}, max-image-preview:large`;
}

/** Add noindex without relaxing nofollow, nosnippet or other explicit restrictions. */
export function restrictToNoindex(robots){
 const parts=formatRobotsMeta(robots).split(',').map(x=>x.trim()).filter(x=>x&&!/^index$/i.test(x));
 if(!parts.some(x=>/^noindex$/i.test(x)))parts.unshift('noindex');
 if(parts.some(x=>/^nofollow$/i.test(x)))return parts.filter(x=>!/^follow$/i.test(x)).join(', ');
 return parts.join(', ');
}
