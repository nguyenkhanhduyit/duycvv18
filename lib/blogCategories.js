/** Blog category level 1 — stored in data.blog.categoryItems (CMS-managed). */

import { slugifyText } from './blogSlug.js';

export const BLOG_CATEGORIES_UPDATED_EVENT = 'admin-blog-categories-updated';
/** Admin dashboard section id — quản lý danh mục (không public). */
export const BLOG_CATEGORIES_SECTION_ID = 'blog-categories';

export const DEFAULT_BLOG_CATEGORIES = [
  {
    id: 'cat-tuyen-dung',
    slug: 'tuyen-dung',
    label: 'Tuyển Dụng',
    description: 'Tin tuyển dụng, cơ hội việc làm và thông tin tuyển dụng mới nhất.',
    labels: { vi: 'Tuyển Dụng', en: 'Recruitment', zh: '招聘', ja: '採用', ko: '채용' },
  },
  {
    id: 'cat-quang-cao',
    slug: 'quang-cao',
    label: 'Quảng Cáo',
    description: 'Bài viết quảng cáo, marketing và truyền thông thương hiệu.',
    labels: { vi: 'Quảng Cáo', en: 'Advertising', zh: '广告', ja: '広告', ko: '광고' },
  },
];

export function normalizeCategorySlug(raw) {
  const slug = slugifyText(String(raw || '').trim());
  if (!slug || slug === 'category') return '';
  return slug.length > 40 ? slug.slice(0, 40).replace(/-$/, '') : slug;
}

export function normalizeCategoryItem(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const label = raw.trim();
    if (!label) return null;
    const slug = normalizeCategorySlug(label);
    if (!slug) return null;
    return { id: `cat-${slug}`, slug, label, description: '' };
  }
  const label = String(raw.label || '').trim();
  if (!label) return null;
  const slug = normalizeCategorySlug(raw.slug || label);
  if (!slug) return null;
  return {
    id: String(raw.id || `cat-${slug}`),
    slug,
    label,
    description: String(raw.description || '').trim(),
    image: String(raw.image || '').trim(),
    visible: raw.visible !== false,
    labels: raw.labels && typeof raw.labels === 'object' ? raw.labels : undefined,
  };
}

export function normalizeCategoryItems(rawList) {
  const source = Array.isArray(rawList) ? rawList : [];
  if (!source.length) {
    return DEFAULT_BLOG_CATEGORIES.map((item) => ({ ...item }));
  }
  const seen = new Set();
  const unique = [];
  for (const entry of source) {
    const item = normalizeCategoryItem(entry);
    if (!item || seen.has(item.slug)) continue;
    seen.add(item.slug);
    unique.push(item);
  }
  return unique.length
    ? unique
    : DEFAULT_BLOG_CATEGORIES.map((item) => ({ ...item }));
}

export function getBlogCategoriesFromData(data) {
  const blog = data?.blog || {};
  return normalizeCategoryItems(blog.categoryItems || blog.categories);
}

export function getBlogCategoryBySlug(slug, categories) {
  if (!slug) return null;
  const cats = normalizeCategoryItems(categories);
  return cats.find((c) => c.slug === slug) || null;
}

export function getBlogCategoryLabel(category, locale = 'vi', categories = null) {
  if (!category) return '';
  const cats = categories ? normalizeCategoryItems(categories) : null;
  const bySlug = typeof category === 'string' ? getBlogCategoryBySlug(category, cats) : null;
  if (bySlug) {
    return bySlug.labels?.[locale] || bySlug.label;
  }
  if (typeof category === 'object' && category.label) {
    return category.labels?.[locale] || category.label;
  }
  if (cats) {
    const byLabel = cats.find((c) => c.label.toLowerCase() === String(category).toLowerCase());
    if (byLabel) return byLabel.labels?.[locale] || byLabel.label;
  }
  return String(category);
}

export function resolvePostCategorySlug(post, categories) {
  if (!post) return '';
  const cats = normalizeCategoryItems(categories);
  if (post.categorySlug && cats.some((c) => c.slug === post.categorySlug)) {
    return post.categorySlug;
  }
  const byLabel = cats.find((c) => c.label === post.category);
  if (byLabel) return byLabel.slug;
  return cats[0]?.slug || '';
}

export function resolvePostCategory(post, categories) {
  const cats = normalizeCategoryItems(categories);
  const slug = resolvePostCategorySlug(post, cats);
  const cat = getBlogCategoryBySlug(slug, cats) || cats[0];
  if (!cat) return { slug: '', label: '' };
  return { slug: cat.slug, label: cat.label };
}

export function normalizeBlogPostCategory(post, categories) {
  if (!post || typeof post !== 'object') return post;
  const resolved = resolvePostCategory(post, categories);
  return {
    ...post,
    category: resolved.label,
    categorySlug: resolved.slug,
  };
}

export function filterPostsByCategorySlug(posts, categorySlug, categories) {
  if (!categorySlug) return posts || [];
  const cats = normalizeCategoryItems(categories);
  return (posts || []).filter((p) => resolvePostCategorySlug(p, cats) === categorySlug);
}

export function blogCategoryPath(slug) {
  return `/blog/category/${slug}`;
}

export function isBlogNavSection(sectionId) {
  return sectionId === 'blog' || sectionId === BLOG_CATEGORIES_SECTION_ID;
}

/** @deprecated use isBlogNavSection */
export function isBlogCategorySection(sectionId) {
  return isBlogNavSection(sectionId);
}

export function sectionIdToCategorySlug(sectionId) {
  if (sectionId === 'blog') return null;
  const prefix = 'blog-cat-';
  if (typeof sectionId === 'string' && sectionId.startsWith(prefix)) {
    return sectionId.slice(prefix.length);
  }
  return null;
}

export function blogCategorySectionId(slug) {
  return `blog-cat-${slug}`;
}

export function isReservedBlogPathSlug(slug, categories) {
  if (!slug) return true;
  if (slug === 'category') return true;
  const cats = normalizeCategoryItems(categories);
  return cats.some((c) => c.slug === slug);
}

export function createBlogCategoryId(slug) {
  return `cat-${slug}-${Date.now()}`;
}
