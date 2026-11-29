/** Blog slug normalization and duplicate detection. */

export function slugifyText(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function normalizeBlogSlug(raw) {
  const slug = slugifyText(String(raw || '').trim());
  if (!slug) return '';
  const trimmed = slug.length > 50 ? slug.slice(0, 50).replace(/-$/, '') : slug;
  if (trimmed === 'category') return '';
  return trimmed;
}

function postIdKey(id) {
  if (id == null || id === '') return null;
  return String(id).trim() || null;
}

export function createBlogPostId() {
  return `post-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Normalize blog posts before save; returns errors for duplicate slugs / ids. */
export function prepareBlogPostsForSave(posts, { assignMissingIds = true } = {}) {
  const prepared = [];
  const errors = [];
  const seenIds = new Map();

  for (const post of posts || []) {
    if (!post || typeof post !== 'object') continue;

    const title = (post.title || '').trim();
    if (!title) continue;

    let id = postIdKey(post.id);
    if (!id && assignMissingIds) {
      id = createBlogPostId();
    }
    if (!id) {
      errors.push(`"${title}" thiếu mã bài viết (id).`);
      continue;
    }

    if (seenIds.has(id)) {
      errors.push(`Mã bài viết "${id}" bị trùng giữa "${seenIds.get(id)}" và "${title}".`);
      continue;
    }
    seenIds.set(id, title);

    const slug = normalizeBlogSlug(post.slug);
    if (!slug) {
      errors.push(`"${title}" thiếu đường dẫn (slug) hợp lệ.`);
      continue;
    }

    prepared.push({ ...post, id, slug });
  }

  const slugErrors = validateBlogPostsUnique(prepared);
  return { posts: prepared, errors: [...errors, ...slugErrors] };
}

export function findBlogSlugConflict(posts, slug, excludeId = null) {
  const normalized = normalizeBlogSlug(slug);
  if (!normalized) {
    return { conflict: true, reason: 'empty', slug: '' };
  }

  const excludeKey = postIdKey(excludeId);
  const matches = (posts || []).filter(
    (post) => post && normalizeBlogSlug(post.slug) === normalized
  );

  if (!matches.length) {
    return { conflict: false, slug: normalized };
  }

  const others = excludeKey
    ? matches.filter((post) => postIdKey(post.id) !== excludeKey)
    : matches;

  if (others.length > 0) {
    return { conflict: true, reason: 'duplicate', slug: normalized, post: others[0] };
  }

  return { conflict: false, slug: normalized };
}

export function validateBlogPostsUnique(posts) {
  const errors = [];
  const seen = new Map();

  for (const post of posts || []) {
    if (!post) continue;
    const title = (post.title || '').trim() || post.id || 'Bài viết';
    const normalized = normalizeBlogSlug(post.slug);

    if (!normalized) {
      errors.push(`"${title}" thiếu đường dẫn (slug) hợp lệ.`);
      continue;
    }

    if (seen.has(normalized)) {
      errors.push(
        `Đường dẫn "/blog/${normalized}" bị trùng giữa "${seen.get(normalized)}" và "${title}".`
      );
      continue;
    }

    seen.set(normalized, title);
    post.slug = normalized;
  }

  return errors;
}

export function collectDuplicateBlogSlugs(posts) {
  const buckets = new Map();

  for (const post of posts || []) {
    const slug = normalizeBlogSlug(post?.slug);
    if (!slug) continue;
    if (!buckets.has(slug)) buckets.set(slug, []);
    buckets.get(slug).push(post);
  }

  return [...buckets.entries()].filter(([, items]) => items.length > 1);
}
