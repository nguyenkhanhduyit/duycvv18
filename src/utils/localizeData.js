import { articleLocales } from '../../lib/seoPolicy.js';
import { getDefaultPortfolioItems } from '../i18n/contentCatalog.js';
import { CONTENT_LOCALES } from '../i18n/localeConfig.js';
import { getDefaultLocaleContent } from '../i18n/defaultLocaleContent.js';
import { getSiteI18nValue } from '../i18n/siteI18n.js';
import { localizeListItem, localizePortfolioItemFull } from './localizeListItem.js';
import { categoryToSlug } from './pagination.js';

function mergeItems(baseItems, patchItems) {
  if (!Array.isArray(baseItems)) return baseItems;
  if (!Array.isArray(patchItems)) return baseItems;
  return baseItems.map((item, index) => {
    const patch = patchItems[index];
    if (!patch || typeof patch !== 'object') return item;
    return { ...item, ...patch };
  });
}

function mergeSection(base, patch, { skipStatLabels = false } = {}) {
  if (!base) return patch || base;
  if (!patch) return base;
  const out = { ...base };
  Object.keys(patch).forEach((key) => {
    if (key === 'items') {
      out.items = mergeItems(base.items, patch.items);
    } else if (key === 'stats' && patch.stats) {
      out.stats = { ...base.stats, ...patch.stats };
    } else if (key === 'profile' && patch.profile) {
      out.profile = { ...base.profile, ...patch.profile };
    } else if (key === 'statLabels' && patch.statLabels && !skipStatLabels) {
      out.statLabels = { ...(patch.statLabels || {}) };
    } else if (patch[key] !== undefined) {
      out[key] = patch[key];
    }
  });
  return out;
}

function statLabelsMatch(a, b) {
  if (!a || !b) return false;
  return a.projects === b.projects && a.satisfaction === b.satisfaction && a.years === b.years;
}

/** Nhãn thống kê hero bị lưu nhầm từ locale khác vào root (vi). */
function isPollutedViStatLabels(labels) {
  if (!labels) return false;
  const text = `${labels.projects || ''}${labels.satisfaction || ''}${labels.years || ''}`;
  return /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(text);
}

function getUiStatLabels(locale) {
  return {
    projects: String(getSiteI18nValue(locale, 'hero.statProjects') || ''),
    satisfaction: String(getSiteI18nValue(locale, 'hero.statSatisfaction') || ''),
    years: String(getSiteI18nValue(locale, 'hero.statYears') || ''),
  };
}

export function resolveHeroStatLabels(hero, locale, i18n) {
  const ui = getUiStatLabels(locale);

  if (locale === 'vi') {
    const root = hero?.statLabels || {};
    const pollutedByI18n = CONTENT_LOCALES.some((loc) =>
      statLabelsMatch(root, i18n?.[loc]?.hero?.statLabels)
    );
    const pollutedByDefaults = CONTENT_LOCALES.some((loc) =>
      statLabelsMatch(root, getDefaultLocaleContent(loc)?.hero?.statLabels)
    );

    if (pollutedByI18n || pollutedByDefaults || isPollutedViStatLabels(root)) {
      return ui;
    }

    return {
      projects: root.projects || ui.projects,
      satisfaction: root.satisfaction || ui.satisfaction,
      years: root.years || ui.years,
    };
  }

  const defaults = getDefaultLocaleContent(locale)?.hero?.statLabels || {};
  const patch = i18n?.[locale]?.hero?.statLabels || {};

  return {
    projects: patch.projects || defaults.projects || ui.projects,
    satisfaction: patch.satisfaction || defaults.satisfaction || ui.satisfaction,
    years: patch.years || defaults.years || ui.years,
  };
}

function localizeHero(hero, locale, i18n) {
  if (!hero) return hero;

  const statLabels = resolveHeroStatLabels(hero, locale, i18n);

  if (locale === 'vi') {
    return { ...hero, statLabels };
  }

  const localePatch = {
    ...getDefaultLocaleContent(locale)?.hero,
    ...i18n?.[locale]?.hero,
  };
  delete localePatch.statLabels;
  delete localePatch.stats;

  const merged = mergeSection(hero, localePatch, { skipStatLabels: true });
  merged.statLabels = statLabels;
  merged.stats = hero.stats;
  merged.titleGradient = hero.titleGradient;

  if (hero.profile) {
    merged.profile = {
      ...hero.profile,
      ...(localePatch.profile || {}),
      image: hero.profile.image,
      zaloLink: hero.profile.zaloLink,
    };
  }

  return merged;
}

function localizePost(post, locale) {
  if (!post || locale === 'vi' || !articleLocales(post).includes(locale)) return post;
  const loc = post.locales?.[locale];
  if (!loc) return post;
  return {
    ...post,
    title: loc.title || post.title,
    excerpt: loc.excerpt || post.excerpt,
    content: loc.content || post.content,
    metaTitle: loc.metaTitle || loc.title || post.metaTitle,
    metaDescription: loc.metaDescription || loc.excerpt || post.metaDescription,
  };
}

function localizePortfolio(portfolio, locale, localePatch) {
  if (!portfolio) return portfolio;
  const patch = localePatch?.portfolio || {};
  const merged = mergeSection(portfolio, patch);
  if (!Array.isArray(merged.items)) return merged;

  const categories = getSiteI18nValue(locale, 'portfolio.categories') || {};
  const defaultRows = getDefaultPortfolioItems(locale);
  const adminPatches = patch?.items || [];
  const effectivePatches = merged.items.map((_, index) => ({
    ...(defaultRows[index] || {}),
    ...(adminPatches[index] || {}),
  }));

  return {
    ...merged,
    items: merged.items.map((item, index) => {
      const slug = item.categorySlug || categoryToSlug(item.category);
      return {
        ...localizePortfolioItemFull(
          item,
          index,
          locale,
          effectivePatches,
          defaultRows,
          categories
        ),
        categorySlug: slug || item.categorySlug,
      };
    }),
  };
}

function localizeTestimonials(testimonials, locale, localePatch) {
  if (!testimonials) return testimonials;
  const patch = localePatch?.testimonials || {};
  const merged = mergeSection(testimonials, patch);
  if (!Array.isArray(merged.items)) return merged;

  const defaultRows = getDefaultLocaleContent(locale)?.testimonials?.items || [];
  const adminPatches = patch?.items || [];
  const effectivePatches = merged.items.map((_, index) => ({
    ...(defaultRows[index] || {}),
    ...(adminPatches[index] || {}),
  }));

  return {
    ...merged,
    items: merged.items.map((item, index) =>
      localizeListItem(item, index, locale, effectivePatches, {
        defaultRows,
        fields: ['text', 'author', 'role'],
      })
    ),
  };
}

function localizeListSection(section, locale, localePatch, sectionKey) {
  if (!section) return section;
  const patch = localePatch?.[sectionKey] || {};
  const merged = mergeSection(section, patch);
  if (!Array.isArray(merged.items)) return merged;

  const defaultRows = getDefaultLocaleContent(locale)?.[sectionKey]?.items || [];
  const adminPatches = patch?.items || [];
  const effectivePatches = merged.items.map((_, index) => ({
    ...(defaultRows[index] || {}),
    ...(adminPatches[index] || {}),
  }));

  return {
    ...merged,
    items: merged.items.map((item, index) =>
      localizeListItem(item, index, locale, effectivePatches, {
        defaultRows,
        fields: ['title', 'description'],
        features: true,
      })
    ),
  };
}

function localizeWidgets(widgets, locale) {
  if (!widgets || locale === 'vi') return widgets;
  const hotlineTitle = getSiteI18nValue(locale, 'widgets.hotlineTitle');
  const out = { ...widgets };
  if (out.hotline && hotlineTitle) {
    out.hotline = { ...out.hotline, title: hotlineTitle };
  }
  return out;
}

export function localizeWebsiteData(data, locale = 'vi') {
  if (!data) return data;

  // Disabling Google never restores legacy manual translations.
  locale='vi';
  const hero = localizeHero(data.hero, locale, data.i18n);

  if (locale === 'vi') {
    return { ...data, hero };
  }

  const localePatch = {
    ...getDefaultLocaleContent(locale),
    ...(data.i18n?.[locale] || {}),
  };

  let blog = data.blog;
  if (data.blog) {
    const { posts: _defaultPosts, cta, ...blogFields } = localePatch.blog || {};
    blog = {
      ...mergeSection(data.blog, blogFields),
      ...(cta ? { cta } : {}),
      posts: (data.blog.posts || []).map(post=>localizePost(post,locale)),
    };
  }

  return {
    ...data,
    hero,
    services: localizeListSection(data.services, locale, localePatch, 'services'),
    benefits: localizeListSection(data.benefits, locale, localePatch, 'benefits'),
    portfolio: localizePortfolio(data.portfolio, locale, localePatch),
    testimonials: localizeTestimonials(data.testimonials, locale, localePatch),
    footer: data.footer?.brandColor ? {...mergeSection(data.footer,localePatch.footer),brandColor:data.footer.brandColor} : mergeSection(data.footer, localePatch.footer),
    widgets: localizeWidgets(data.widgets, locale),
    blog,
    seo: mergeSection(data.seo, localePatch.seo),
    seoPages: mergeSection(data.seoPages, localePatch.seoPages),
  };
}

export function localizeBlogPost(post, locale = 'vi') {
  return localizePost(post, locale);
}
