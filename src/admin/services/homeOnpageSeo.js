import { analyzeHomeSeo, truncateSerpText } from '../../utils/homeSeoAnalysis.js';
import { getEditableSection, getEditableSeoHome } from './adminI18n.js';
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
  const home = getEditableSeoHome(data);
  const seo = data?.seo || {};
  return {
    metaTitle: el('seopage-home-title')?.value?.trim() || home.title || '',
    metaDescription: el('seopage-home-desc')?.value?.trim() || home.description || '',
    metaKeywords: el('seopage-home-keywords')?.value?.trim() || home.keywords || '',
    focusKeyword: el('seopage-focus-keyword')?.value?.trim() || seo.focusKeyword || '',
    ogImage: el('seopage-og-image')?.value?.trim() || seo.ogImage || '',
    siteUrl: seo.siteUrl || el('seo-site-url')?.value?.trim() || '',
    hero: getEditableSection(data, 'hero'),
    services: getEditableSection(data, 'services'),
    portfolio: getEditableSection(data, 'portfolio'),
    benefits: getEditableSection(data, 'benefits'),
  };
}

function renderChecklist(checks) {
  const list = el('home-onpage-checklist');
  if (!list) return;
  list.innerHTML = checks
    .map(
      (c) =>
        `<li class="${c.ok ? 'ok' : 'bad'}"><i class="fas ${c.ok ? 'fa-check-circle' : 'fa-times-circle'}"></i><span>${c.hint || c.label}</span></li>`
    )
    .join('');
}

function renderScore(score) {
  const ring = el('home-onpage-score');
  if (!ring) return;
  const tier = score >= 70 ? 'good' : score >= 40 ? 'warn' : 'bad';
  ring.className = `seo-score-ring seo-score-${tier}`;
  ring.innerHTML = `<span class="seo-score-num">${score}</span><span class="seo-score-max">/100</span>`;
}

function displayUrl(siteUrl) {
  const raw = (siteUrl || window.location.hostname || 'yourdomain.com')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  return raw || 'yourdomain.com';
}

function updatePreviewPanels(analysis, siteUrl) {
  const url = displayUrl(siteUrl);
  const { desktop, mobile, social } = analysis.previews;

  const dTitle = el('home-serp-desktop-title');
  const dDesc = el('home-serp-desktop-desc');
  const dUrl = el('home-serp-desktop-url');
  if (dTitle) dTitle.textContent = truncateSerpText(desktop.title, desktop.titleMax);
  if (dDesc) dDesc.textContent = truncateSerpText(desktop.description, desktop.descMax);
  if (dUrl) dUrl.textContent = url;

  const mTitle = el('home-serp-mobile-title');
  const mDesc = el('home-serp-mobile-desc');
  const mUrl = el('home-serp-mobile-url');
  if (mTitle) mTitle.textContent = truncateSerpText(mobile.title, mobile.titleMax);
  if (mDesc) mDesc.textContent = truncateSerpText(mobile.description, mobile.descMax);
  if (mUrl) mUrl.textContent = url;

  const sTitle = el('home-og-preview-title');
  const sDesc = el('home-og-preview-desc');
  const sImg = el('home-og-preview-image');
  const sUrl = el('home-og-preview-url');
  if (sTitle) sTitle.textContent = truncateSerpText(social.title, 70);
  if (sDesc) sDesc.textContent = truncateSerpText(social.description, 160);
  if (sImg) sImg.src = social.image || '/img/logo.jpg';
  if (sUrl) sUrl.textContent = url;
}

export function refreshHomeOnpageSeo(data = cachedSiteData) {
  if (data) cachedSiteData = data;
  if (!cachedSiteData) return;

  const input = collectFormInput(cachedSiteData);
  const analysis = analyzeHomeSeo(input);

  setCharCounter('seopage-home-title-counter', input.metaTitle.length, 60, 70);
  setCharCounter('seopage-home-desc-counter', input.metaDescription.length, 160, 170);
  setCharCounter('seopage-home-desc-mobile-counter', input.metaDescription.length, 120, 140);

  renderScore(analysis.score);
  renderChecklist(analysis.checks);
  updatePreviewPanels(analysis, input.siteUrl);
}

export function initHomeOnpageSeo() {
  if (bound) return;
  bound = true;

  const fields = [
    'seopage-home-title',
    'seopage-home-desc',
    'seopage-home-keywords',
    'seopage-focus-keyword',
    'seopage-og-image',
  ];

  fields.forEach((id) => {
    const node = el(id);
    if (!node) return;
    node.addEventListener('input', () => refreshHomeOnpageSeo());
    node.addEventListener('change', () => refreshHomeOnpageSeo());
  });

  bindOnpagePreviewDeviceTabs();
}
