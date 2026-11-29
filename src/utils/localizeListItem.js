import { getPortfolioCatalogEntry } from '../i18n/contentCatalog.js';
import {
  isLikelyVietnameseText,
  translatePortfolioField,
} from '../i18n/contentPatterns.js';
import { categoryToSlug } from './pagination.js';

function usePatchValue(value, locale) {
  if (!value) return false;
  if (locale === 'vi') return true;
  return !isLikelyVietnameseText(value);
}

/**
 * Merge CMS list item with locale patch, catalog, and pattern fallbacks.
 */
export function localizeListItem(item, index, locale, patchItems, options = {}) {
  if (!item || locale === 'vi') return item;

  const patch = patchItems?.[index] || {};
  const catalog = options.getCatalog?.(item, locale) || null;
  const defaultRow = options.defaultRows?.[index] || {};
  const itemCtx = options.itemContext || item;

  const pick = (field) => {
    if (patch[field] && usePatchValue(patch[field], locale)) return patch[field];
    if (catalog?.[field] && usePatchValue(catalog[field], locale)) return catalog[field];
    if (defaultRow[field] && usePatchValue(defaultRow[field], locale)) return defaultRow[field];
    if (options.translateField) {
      const translated = options.translateField(item[field], locale, field, itemCtx);
      if (translated && translated !== item[field]) return translated;
    }
    return item[field];
  };

  const out = { ...item };
  (options.fields || ['title', 'description', 'category', 'text', 'author', 'role']).forEach((field) => {
    if (item[field] !== undefined || patch[field] || catalog?.[field] || defaultRow[field]) {
      out[field] = pick(field);
    }
  });

  if (options.features && Array.isArray(item.features)) {
    const patchRow = patchItems?.[index] || {};
    const defRow = options.defaultRows?.[index] || {};
    out.features = patchRow.features || defRow.features || item.features;
  }

  return out;
}

export function localizePortfolioItemFull(item, index, locale, patchItems, defaultRows, categories) {
  const catalog = getPortfolioCatalogEntry(item, locale);
  const slug = item.categorySlug || categoryToSlug(item.category);
  const localized = localizeListItem(item, index, locale, patchItems, {
    getCatalog: () => catalog,
    defaultRows,
    itemContext: item,
    fields: ['title', 'description', 'category'],
    translateField: translatePortfolioField,
  });

  const description =
    isLikelyVietnameseText(localized.description) && locale !== 'vi'
      ? translatePortfolioField(item.description, locale, 'description', item)
      : localized.description;

  const title =
    isLikelyVietnameseText(localized.title) && locale !== 'vi'
      ? translatePortfolioField(item.title, locale, 'title', item)
      : localized.title;

  return {
    ...localized,
    title,
    description,
    category:
      localized.category ||
      (slug && categories?.[slug]) ||
      item.category,
  };
}
