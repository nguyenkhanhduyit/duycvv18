import { analyzeBlogPageSeo } from '../../utils/blogSeoAnalysis.js';
import { truncateSerpText } from '../../utils/homeSeoAnalysis.js';
import { getEditableSection, getEditableSeoBlog } from './adminI18n.js';
import { bindOnpagePreviewDeviceTabs } from './onpagePreviewDevice.js';

let cachedSiteData = null;
let bound = false;

function el(id) {
  return document.getElementById(id);
}

function setCharCounter(counterId, len, goodMax, warnMax) {
  const node = el(counterId);
  if (!node) return;
  const status =
    window.SeoUtils?.getSeoCharStatus?.(len, goodMax, warnMax) ||
    (len <= goodMax ? 'good' : len <= warnMax ? 'warn' : 'bad');
  node.textContent = `${len}/${goodMax}`;
  node.className = `char-counter char-${status}`;
}

function collectFormInput(data) {
  const blogMeta = getEditableSeoBlog(data);
  const seo = data?.seo || {};
  return {
    metaTitle: el('seopage-blog-title')?.value?.trim() || blogMeta.title || '',
    metaDescription: el('seopage-blog-desc')?.value?.trim() || blogMeta.description || '',
    metaKeywords: el('seopage-blog-keywords')?.value?.trim() || blogMeta.keywords || '',
    focusKeyword: el('seopage-focus-keyword')?.value?.trim() || seo.focusKeyword || '',
    ogImage:
      el('seopage-blog-og-image')?.value?.trim() ||
      getEditableSeoBlog(data).ogImage ||
      el('seopage-og-image')?.value?.trim() ||
      seo.ogImage ||
      '',
    siteUrl: seo.siteUrl || el('seo-site-url')?.value?.trim() || '',
    blog: getEditableSection(data, 'blog'),
  };
}

function renderChecklist(checks) {
  const list = el('blog-onpage-checklist');
  if (!list) return;
  list.innerHTML = checks
    .map(
      (c) =>
        `<li class="${c.ok ? 'ok' : 'bad'}"><i class="fas ${c.ok ? 'fa-check-circle' : 'fa-times-circle'}"></i><span>${c.hint || c.label}</span></li>`
    )
    .join('');
}

function renderScore(score) {
  const ring = el('blog-onpage-score');
  if (!ring) return;
  const tier = score >= 70 ? 'good' : score >= 40 ? 'warn' : 'bad';
  ring.className = `seo-score-ring seo-score-${tier}`;
  ring.innerHTML = `<span class="seo-score-num">${score}</span><span class="seo-score-max">/100</span>`;
}

function displayUrl(siteUrl) {
  const raw = (siteUrl || window.location.hostname || 'yourdomain.com')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  return `${raw}/blog`;
}

function updatePreviewPanels(analysis, siteUrl) {
  const url = displayUrl(siteUrl);
  const { desktop, mobile, social } = analysis.previews;

  const dTitle = el('blog-serp-desktop-title');
  const dDesc = el('blog-serp-desktop-desc');
  const dUrl = el('blog-serp-desktop-url');
  if (dTitle) dTitle.textContent = truncateSerpText(desktop.title, desktop.titleMax);
  if (dDesc) dDesc.textContent = truncateSerpText(desktop.description, desktop.descMax);
  if (dUrl) dUrl.textContent = url;

  const mTitle = el('blog-serp-mobile-title');
  const mDesc = el('blog-serp-mobile-desc');
  const mUrl = el('blog-serp-mobile-url');
  if (mTitle) mTitle.textContent = truncateSerpText(mobile.title, mobile.titleMax);
  if (mDesc) mDesc.textContent = truncateSerpText(mobile.description, mobile.descMax);
  if (mUrl) mUrl.textContent = url;

  const sTitle = el('blog-og-preview-title');
  const sDesc = el('blog-og-preview-desc');
  const sImg = el('blog-og-preview-image');
  const sUrl = el('blog-og-preview-url');
  if (sTitle) sTitle.textContent = truncateSerpText(social.title, 70);
  if (sDesc) sDesc.textContent = truncateSerpText(social.description, 160);
  if (sImg) sImg.src = social.image || '/img/logo.jpg';
  if (sUrl) sUrl.textContent = url;
}

export function refreshBlogOnpageSeo(data = cachedSiteData) {
  if (data) cachedSiteData = data;
  if (!cachedSiteData) return;

  const input = collectFormInput(cachedSiteData);
  const analysis = analyzeBlogPageSeo(input);

  setCharCounter('seopage-blog-title-counter', input.metaTitle.length, 60, 70);
  setCharCounter('seopage-blog-desc-counter', input.metaDescription.length, 160, 170);
  setCharCounter('seopage-blog-desc-mobile-counter', input.metaDescription.length, 120, 140);

  renderScore(analysis.score);
  renderChecklist(analysis.checks);
  updatePreviewPanels(analysis, input.siteUrl);
}

export function initBlogOnpageSeo() {
  if (bound) return;
  bound = true;

  ['seopage-blog-title', 'seopage-blog-desc', 'seopage-blog-keywords', 'seopage-focus-keyword', 'seopage-blog-og-image'].forEach(
    (id) => {
      const node = el(id);
      if (!node) return;
      node.addEventListener('input', () => refreshBlogOnpageSeo());
      node.addEventListener('change', () => refreshBlogOnpageSeo());
    }
  );

  bindOnpagePreviewDeviceTabs();
}
