import { PORTFOLIO_FILTER_SLUGS } from '../config/portfolioCategories.js';
import { getSiteI18nValue } from '../i18n/siteI18n.js';

export function getItemsPerPage() {
  if (typeof window !== 'undefined' && window.innerWidth <= 768) {
    return 3;
  }
  return 6;
}

/** One row on grid layouts; mobile keeps the native horizontal carousel. */
export function getPortfolioItemsPerPage(width = 1440) {
  if (width <= 768) return null;
  return width <= 1024 ? 2 : 3;
}

/** Filter before paging and clamp after a CMS deletion or layout change. */
export function getPortfolioPage(items, category, requestedPage, pageSize) {
  const filtered = filterItems(items, category);
  if (pageSize == null) return { items: filtered, totalItems: filtered.length, totalPages: 1, currentPage: 1, paginated: false };
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.max(1, Math.min(totalPages, Math.trunc(Number(requestedPage)) || 1));
  return { ...paginateItems(filtered, currentPage, pageSize), totalPages, currentPage, paginated: true };
}

export function categoryToSlug(category) {
  if (!category) return 'other';
  const slug = category
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .split(/\s+/)[0];
  return slug || 'other';
}

/** Filter tabs: fixed category list + any extra slugs from CMS items. */
export function getPortfolioFilterCategories(items = []) {
  const extra = new Set();
  items.forEach((item) => {
    const slug = item.categorySlug || categoryToSlug(item.category);
    if (slug && slug !== 'other' && !PORTFOLIO_FILTER_SLUGS.includes(slug)) {
      extra.add(slug);
    }
  });
  return ['all', ...PORTFOLIO_FILTER_SLUGS, ...Array.from(extra)];
}

/** @deprecated use getPortfolioFilterCategories */
export function getUniqueCategories(items) {
  return getPortfolioFilterCategories(items);
}

export function filterItems(items, category) {
  if (category === 'all') return items;
  return items.filter((item) => {
    const itemSlug = item.categorySlug || categoryToSlug(item.category);
    return itemSlug === category;
  });
}

export function paginateItems(items, page, itemsPerPage) {
  const start = (page - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return {
    items: items.slice(start, end),
    totalPages: Math.ceil(items.length / itemsPerPage),
    currentPage: page,
    totalItems: items.length,
  };
}

export function getCategoryDisplayName(slug, portfolioItems = [], locale = 'vi') {
  const categories = getSiteI18nValue(locale, 'portfolio.categories') || {};
  if (categories[slug]) return categories[slug];
  const item = portfolioItems.find((i) => {
    const itemSlug = i.categorySlug || categoryToSlug(i.category);
    return itemSlug === slug;
  });
  if (item?.category) {
    const firstWord = item.category.split(/[&\s]+/)[0];
    return firstWord || slug.charAt(0).toUpperCase() + slug.slice(1);
  }
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function getPaginationRange(currentPage, totalPages, maxVisible = 5) {
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);

  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  return { startPage, endPage };
}

export function getPaginationInfo(currentPage, itemsPerPage, totalItems) {
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);
  return { startItem, endItem };
}

export function generateTestimonialsSkeleton(count = 6) {
  return Array(count)
    .fill(0)
    .map(
      () => `
        <div class="skeleton-card">
            <div class="skeleton-content">
                <div class="skeleton-title" style="width: 40%; height: 20px; margin-bottom: 1rem;"></div>
                <div class="skeleton-text"></div>
                <div class="skeleton-text"></div>
                <div class="skeleton-text" style="width: 70%;"></div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem; align-items: center;">
                    <div style="width: 50px; height: 50px; border-radius: 50%; background: var(--bg-secondary); animation: skeleton-loading 1.5s ease-in-out infinite;"></div>
                    <div style="flex: 1;">
                        <div class="skeleton-text" style="width: 50%; margin-bottom: 0.5rem;"></div>
                        <div class="skeleton-text" style="width: 40%;"></div>
                    </div>
                </div>
            </div>
        </div>
    `
    )
    .join('');
}
