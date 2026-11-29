// Validate the existing full-document CMS contract before any write. No defaults on writes.
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const listOfRecords = value => Array.isArray(value) && value.every(record);
export function validateCmsWrite(data) {
  if (!record(data)) return 'Dữ liệu CMS phải là một object.';
  for (const key of ['hero','services','benefits','portfolio','testimonials','footer','settings','seo','blog','company','widgets','seoPages']) {
    if (!record(data[key])) return `Thiếu hoặc sai kiểu dữ liệu CMS: ${key}.`;
  }
  for (const key of ['services','benefits','portfolio','testimonials']) {
    if (!listOfRecords(data[key].items)) return `Danh sách ${key} không hợp lệ.`;
  }
  if (!listOfRecords(data.blog.posts)) return 'Danh sách bài viết không hợp lệ.';
  for (const post of data.blog.posts) {
    if (typeof post.title !== 'string' || !post.title.trim() || typeof post.slug !== 'string' || !post.slug.trim()) return 'Bài viết thiếu tiêu đề hoặc đường dẫn hợp lệ.';
    if (post.tags !== undefined && (!Array.isArray(post.tags) || post.tags.some(tag => typeof tag !== 'string'))) return 'Thẻ bài viết không hợp lệ.';
  }
  for (const key of ['mediaLibrary','redirects']) if (!listOfRecords(data[key])) return `Danh sách ${key} không hợp lệ.`;
  if (![data.hero.title1,data.hero.title2].some(v => typeof v === 'string' && v.trim())) return 'Trang chủ cần có tiêu đề.';
  return null;
}
export function validSiteLockWrite(body) {
  return record(body) && typeof body.enabled === 'boolean' && ['title','message'].every(k => body[k] === undefined || typeof body[k] === 'string') && (body.lockedAt === undefined || (typeof body.lockedAt === 'number' && Number.isFinite(body.lockedAt) && body.lockedAt >= 0));
}
