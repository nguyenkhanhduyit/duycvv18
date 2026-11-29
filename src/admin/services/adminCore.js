import { showRevisionStatus } from './cmsRevisionStatus.js';
import {normalizeTranslation} from '../../../lib/translationConfig.js';
import {setAdminTranslationMode} from '../../utils/localeSync.js';
import {readTranslationForm,writeTranslationForm} from './translationForm.js';
import { normalizeSocialList, normalizeSocialItem, validateSocialList, safeImageUrl, SOCIAL_TYPES } from '../../../lib/socialLinks.js';
import { normalizeHomeTheme, appearanceEditorTheme, applySharedBrandGradient } from '../../../lib/homeTheme.js';
import { writeHomeThemeForm, readHomeThemeForm, bindHomeThemeForm } from './homeThemeForm.js';
import { normalizeBrandColors } from '../../../lib/brandColors.js';
import { renderNasaniRecordList } from '../components/nasaniRecordList.js';
import { renderNasaniPagination, pageSize } from '../components/nasaniPagination.js';
import {
    normalizeBlogPostCategory,
    normalizeCategoryItems,
} from '../../../lib/blogCategories.js';
import { prepareBlogPostsForSave } from '../../../lib/blogSlug.js';
import { DEFAULT_PORTFOLIO_SECTION } from '../../../lib/defaultPortfolioItems.js';
import { normalizeSiteLock } from '../../../lib/siteLockStore.js';
import {
    PORTFOLIO_CATEGORY_VI,
    PORTFOLIO_FILTER_SLUGS,
} from '../../config/portfolioCategories.js';
import { normalizeSearch } from '../components/moduleCatalog.js';
import { clearWebsiteDataCache, publishWebsiteDataChange } from '../../utils/dataService.js';
import {
    applySectionSave,
    getEditableSection,
    getEditingLocale,
    getHeroStatLabelsForLocale,
} from './adminI18n.js';
import { getLocaleLabel } from '../../i18n/localeConfig.js';
import { buildAdminMediaFieldHtml, initAdminImagePreviews } from './adminImagePreview.js';
import { initMediaPicker, openMediaPicker } from './mediaPicker.js';
import { notifySaveSuccess, notifySaveSuccessNoReload } from './saveReloadModal.js';
import {
    clearLocalLockout,
    fetchAdminLoginLockStatus,
    formatLockoutDuration,
    recordLocalFailedAttempt,
    submitAdminLoginRequest,
} from '../../utils/adminLoginLockoutClient.js';

// ========================================
// ADMIN AUTHENTICATION (SECURE VERSION)
// ========================================

const DEFAULT_ADMIN_CREDENTIALS = {
    username: 'admin',
    password: ''
};

const ADMIN_SESSION_KEY = 'admin_session';
export const ADMIN_SECTION_CHANGED_EVENT = 'admin-section-changed';
export const ADMIN_DATA_LOADED_EVENT = 'admin-data-loaded';

/** Phát sự kiện khi dữ liệu website được nạp xong (header dùng để cập nhật badge). */
function notifyAdminDataLoaded(data) {
    setAdminTranslationMode(normalizeTranslation(data?.translation).mode);
    try {
        window.dispatchEvent(new CustomEvent(ADMIN_DATA_LOADED_EVENT, { detail: data }));
    } catch (e) {
        /* ignore */
    }
}
const ADMIN_ACTIVE_SECTION_KEY = 'adminActiveSection';

export function readAdminActiveSection() {
    try {
        const saved = sessionStorage.getItem(ADMIN_ACTIVE_SECTION_KEY);
        // Chuỗi rỗng = đang ở trạng thái "đã thu gọn" (không mở section nào).
        if (saved === '') return 'overview';
        if (saved && typeof saved === 'string') return saved;
    } catch (e) {
        console.warn('Could not read active admin section:', e);
    }
    return 'overview';
}

let _adminNavigate = null;

export function setAdminNavigate(fn) {
    _adminNavigate = fn;
}

export function adminNavigate(path) {
    if (_adminNavigate) {
        _adminNavigate(path);
    } else {
        window.location.href = path;
    }
}

function redirectToLogin() {
    if (_adminNavigate) _adminNavigate('/admin');
    else window.location.href = '/admin';
}

function redirectToDashboard() {
    if (_adminNavigate) _adminNavigate('/admin/dashboard');
    else window.location.href = '/admin/dashboard';
}

// Legacy helper retained for compatibility; no browser-side credential verification.
function createSessionSignature() { return null; }
async function getCurrentAdminPassword() { return null; }
async function isAdminAuthenticated() {
    try {
        const response = await fetch('/api/admin-login?session=1', { cache: 'no-store' });
        if (!response.ok) return false;
        const result = await response.json();
        return result?.authenticated === true;
    } catch {
        return false;
    }
}

function showLoginError(message, persistent = false) {
    const errorMessage = document.getElementById('error-message');
    if (!errorMessage) return;
    errorMessage.textContent = String(message || 'Đăng nhập thất bại.');
    errorMessage.style.display = 'flex';
    if (!persistent) {
        window.clearTimeout(showLoginError._hideTimer);
        showLoginError._hideTimer = window.setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 6000);
    }
}

function setLoginFormDisabled(disabled) {
    const form = document.getElementById('login-form');
    if (!form) return;
    form.querySelectorAll('input, button[type="submit"]').forEach((el) => {
        el.disabled = disabled;
    });
}

async function refreshLoginLockStatus(hooks = {}) {
    const status = await fetchAdminLoginLockStatus();
    hooks.onLockChange?.(status);
    if (status.locked) {
        setLoginFormDisabled(true);
        showLoginError(
            `Đăng nhập tạm khóa. Thử lại sau ${status.remainingLabel || formatLockoutDuration(status.remainingMs)}.`,
            true
        );
    } else {
        setLoginFormDisabled(false);
        const errorMessage = document.getElementById('error-message');
        if (errorMessage?.textContent?.includes('tạm khóa')) {
            errorMessage.style.display = 'none';
        }
    }
    return status;
}

function persistAdminSession(username) {
    const session = {
        username,
        timestamp: Date.now(),
    };
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    clearLocalLockout();
    redirectToDashboard();
}

// Login handler — server lockout + reset on success
function initLogin(hooks = {}) {
    const loginForm = document.getElementById('login-form');
    if (!loginForm) return;

    refreshLoginLockStatus(hooks);

    if (loginForm.dataset.loginBound === '1') {
        return;
    }
    loginForm.dataset.loginBound = '1';

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('username')?.value.trim();
        const password = document.getElementById('password')?.value;

        hooks.onSubmitStart?.();

        try {
            const lockStatus = await refreshLoginLockStatus(hooks);
            if (lockStatus.locked) {
                return;
            }

            const result = await submitAdminLoginRequest(username, password);

            if (result.ok) {
                persistAdminSession(username);
                return;
            }

            if (result.locked) {
                hooks.onLockChange?.({
                    locked: true,
                    remainingMs: result.remainingMs || 0,
                    remainingLabel: result.remainingLabel || formatLockoutDuration(result.remainingMs || 0),
                    remainingClock: result.remainingClock || '',
                    attemptsRemaining: 0,
                    failedCount: result.failedCount || 5,
                    maxAttempts: result.maxAttempts || 5,
                });
                showLoginError(
                    result.error ||
                        `Đăng nhập tạm khóa. Thử lại sau ${result.remainingLabel || formatLockoutDuration(result.remainingMs || 0)}.`,
                    true
                );
                setLoginFormDisabled(true);
                await refreshLoginLockStatus(hooks);
                return;
            }

            if (result.error) {
                showLoginError(result.error, !!result.locked);
            }
            const status = await refreshLoginLockStatus(hooks);
            if (!status.locked && typeof result.attemptsRemaining === 'number') {
                hooks.onLockChange?.({
                    ...status,
                    attemptsRemaining: result.attemptsRemaining,
                });
            }
        } finally {
            hooks.onSubmitEnd?.();
        }
    });
}

// Cross-tab hint only; server cookie revocation is authoritative.
function broadcastAdminSessionChange() {
    try { localStorage.setItem('admin-session-changed',String(Date.now())); }
    catch (error) { console.warn('Session broadcast unavailable',error); }
}
function initLogout() {
    if (!window.__adminSessionChangeBound) {
        window.__adminSessionChangeBound=true;
        window.addEventListener('storage', async event=>{
            if(event.key==='admin-session-changed' && location.pathname.startsWith('/admin/dashboard') && !await isAdminAuthenticated()) {
                showNotification('Phiên quản trị đã kết thúc. Sao chép nội dung chưa lưu trước khi đăng nhập lại.','warning');
            }
        });
    }
    const btn = document.getElementById('logout-btn');
    if (!btn) return;

    btn.onclick = async () => {
        if (confirm('Đăng xuất?')) {
            try {
                const response=await fetch('/api/admin-logout', { method: 'POST' });
                if (!response.ok) throw new Error('Không thể đăng xuất an toàn. Vui lòng thử lại.');
            } catch (error) { showNotification(error.message,'error'); return; }
            broadcastAdminSessionChange();
            try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (error) { console.warn('Session storage unavailable',error); }
            redirectToLogin();
        }
    };
}


// ========================================
// ADMIN PASSWORD CHANGE
// ========================================

async function changeAdminPassword(event) {
    event?.preventDefault();
    event?.stopPropagation();
    const current = document.getElementById('admin-current-password');
    const next = document.getElementById('admin-new-password');
    const confirm = document.getElementById('admin-confirm-password');
    const btn = document.getElementById('btn-change-password');
    if (!current || !next || !confirm) return;
    if (next.value.length < 12 || next.value !== confirm.value || next.value === current.value) {
        alert('Mật khẩu mới cần khác mật khẩu cũ, có ít nhất 12 ký tự và khớp phần xác nhận.');
        return;
    }
    if (btn) btn.disabled = true;
    try {
        const response = await fetch('/api/admin-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword: current.value, newPassword: next.value }),
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || 'Không thể đổi mật khẩu.');
        current.value = '';
        next.value = '';
        confirm.value = '';
        broadcastAdminSessionChange();
        try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (error) { console.warn('Session storage unavailable',error); }
        alert('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
        redirectToLogin();
    } catch (error) {
        alert(error.message || 'Không thể đổi mật khẩu.');
    } finally {
        if (btn) btn.disabled = false;
    }
}

// ========================================
// DATA MANAGEMENT - API Integration
// ========================================

const API_BASE_URL = window.location.origin;
const ADMIN_TOKEN = ''; // Deprecated. Server uses signed HttpOnly admin cookies.

let adminWebsiteDataCache = null;
let dashboardFormRevision = null;


let adminDataVerified = false;

export function invalidateAdminDataCache() {
    adminWebsiteDataCache = null;
    adminDataVerified = false;
    clearWebsiteDataCache();
}

/**
 * Phát tín hiệu tới các tab/window khác khi admin thay đổi siteLock.
 * Dùng localStorage làm kênh broadcast (storage event chỉ fire ở tab khác).
 */
async function broadcastSiteLockChange(siteLock) {
    if (typeof window === 'undefined') return;
    try {
        const normalized = normalizeSiteLock(siteLock);
        // storage event chỉ phát tới tab khác (không tab hiện tại).
        window.localStorage.setItem(
            'site-lock:broadcast:v1',
            JSON.stringify({ enabled: normalized.enabled, ts: Date.now() })
        );
        // Custom event cho cùng tab (vd. admin đè lên trang chủ ở cùng window).
        window.dispatchEvent(
            new CustomEvent('site-lock:changed', { detail: JSON.stringify({ enabled: normalized.enabled, ts: Date.now() }) })
        );
    } catch (e) {
        console.warn('Không broadcast được siteLock change:', e);
    }
}

// Load website data from API (không dùng localStorage, chỉ cache trong RAM)
async function loadWebsiteData(force = false, { strict = false } = {}) {
    if (!force && adminWebsiteDataCache && (!strict || adminDataVerified)) {
        return adminWebsiteDataCache;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/data?admin=1`, { cache: 'no-store', credentials: 'same-origin' });
        if (response.ok) {
            const result = await response.json();
            if (result.success && result.admin === true && result.data) {
                adminDataVerified = true;
                adminWebsiteDataCache = result.data;
                notifyAdminDataLoaded(adminWebsiteDataCache);
                return adminWebsiteDataCache;
            }
        }
    } catch (error) {
        console.warn('API not available, dùng dữ liệu cache trong RAM hoặc default:', error);
    }

    adminDataVerified = false;
    if (strict) throw new Error('Không tải được dữ liệu thật từ server. Đã chặn lưu để bảo vệ dữ liệu.');
    if (adminWebsiteDataCache) {
        return adminWebsiteDataCache;
    }

    adminWebsiteDataCache = getDefaultData();
    return adminWebsiteDataCache;
}

// Sanitize string input to prevent XSS
function sanitizeString(str) {
    if (typeof str !== 'string') return '';
    // Remove potentially dangerous characters but keep valid URLs and text
    return str.trim();
}

// Validate URL
function isValidUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
        // Allow relative URLs (starting with ./ or /) and absolute URLs
        if (url.startsWith('./') || url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://')) {
            return true;
        }
        return false;
    } catch {
        return false;
    }
}

// Validate and sanitize portfolio item
function sanitizePortfolioItem(item) {
    if (!item || typeof item !== 'object') return null;
    const category = sanitizeString(item.category || '');
    let categorySlug = sanitizeString(item.categorySlug || '');
    if (!categorySlug && category) {
        categorySlug = category
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }
    return {
        image: sanitizeString(item.image || ''),
        category,
        categorySlug,
        title: sanitizeString(item.title || ''),
        description: sanitizeString(item.description || ''),
        link: sanitizeString(item.link || '')
    };
}

// Validate and sanitize service item
function sanitizeServiceItem(item) {
    if (!item || typeof item !== 'object') return null;
    return {
        icon: sanitizeString(item.icon || ''),
        title: sanitizeString(item.title || ''),
        description: sanitizeString(item.description || ''),
        features: Array.isArray(item.features) ? item.features.map(f => sanitizeString(f)).filter(f => f) : [],
        featured: Boolean(item.featured)
    };
}

// Validate and sanitize benefit item
function sanitizeBenefitItem(item) {
    if (!item || typeof item !== 'object') return null;
    return {
        icon: sanitizeString(item.icon || ''),
        title: sanitizeString(item.title || ''),
        description: sanitizeString(item.description || '')
    };
}

function getDefaultSeoData() {
    if (typeof window !== 'undefined' && window.SeoUtils?.getDefaultSeo) {
        return window.SeoUtils.getDefaultSeo();
    }
    return {
        title: 'Nguyễn Khánh Duy - Website & Marketing Consultant | Tăng Doanh Số Từ Digital',
        description: 'Chuyên gia tư vấn Website & Marketing - Giúp doanh nghiệp tăng trưởng doanh số thông qua SEO, Social Media và Website chuyên nghiệp',
        keywords: 'thiết kế website, SEO, social media marketing, tư vấn marketing, digital marketing',
        focusKeyword: 'tư vấn marketing digital',
        author: 'Nguyễn Khánh Duy',
        robots: 'index, follow',
        canonicalUrl: '',
        siteName: 'Nguyễn Khánh Duy - Digital Growth',
        siteUrl: '',
        locale: 'vi_VN',
        language: 'vi',
        ogImage: '/img/logo.jpg',
        ogType: 'website',
        twitterCard: 'summary_large_image',
        twitterSite: '',
        googleSiteVerification: '',
        googleAnalyticsId: '',
        googleTagManagerId: '',
        facebookPixelId: '',
        headScripts: '',
        bodyScripts: '',
        schema: {
            type: 'ProfessionalService',
            name: 'Nguyễn Khánh Duy',
            jobTitle: 'Website & Marketing Consultant',
            image: '/img/logo.jpg',
            telephone: '0332672619',
            email: 'nguyenkhanhduyit.nasani@gmail.com',
            address: 'Lầu 1 Tòa nhà Saigon ICT, Lô 46 Công viên phần mềm Quang Trung, Phường Trung Mỹ Tây, TP Hồ Chí Minh, Việt Nam',
            url: '',
            sameAs: ['https://www.facebook.com'],
            priceRange: '$$',
            openingHours: 'Mo-Sa 08:00-20:00',
            geoLatitude: '10.8505',
            geoLongitude: '106.7717'
        },
        sitemap: { enabled: true, changefreq: 'weekly', priority: '1.0' }
    };
}

function sanitizeSeoData(seo, defaults) {
    const d = defaults || getDefaultSeoData();
    if (!seo || typeof seo !== 'object') return d;

    const sameAsRaw = seo.schema?.sameAs;
    let sameAs = d.schema.sameAs;
    if (Array.isArray(sameAsRaw)) {
        sameAs = sameAsRaw.map(s => sanitizeString(s)).filter(Boolean);
    } else if (typeof sameAsRaw === 'string') {
        sameAs = sameAsRaw.split('\n').map(s => sanitizeString(s)).filter(Boolean);
    }

    return {
        title: sanitizeString(seo.title || d.title),
        description: sanitizeString(seo.description || d.description),
        keywords: sanitizeString(seo.keywords || d.keywords),
        focusKeyword: sanitizeString(seo.focusKeyword || d.focusKeyword),
        author: sanitizeString(seo.author || d.author),
        robots: sanitizeString(seo.robots || d.robots),
        canonicalUrl: sanitizeString(seo.canonicalUrl || ''),
        siteName: sanitizeString(seo.siteName || d.siteName),
        siteUrl: sanitizeString(seo.siteUrl || ''),
        locale: sanitizeString(seo.locale || d.locale),
        language: sanitizeString(seo.language || d.language),
        ogImage: sanitizeString(seo.ogImage || d.ogImage),
        ogType: sanitizeString(seo.ogType || d.ogType),
        twitterCard: sanitizeString(seo.twitterCard || d.twitterCard),
        twitterSite: sanitizeString(seo.twitterSite || ''),
        googleSiteVerification: sanitizeString(seo.googleSiteVerification || ''),
        googleAnalyticsId: sanitizeString(seo.googleAnalyticsId || ''),
        googleTagManagerId: sanitizeString(seo.googleTagManagerId || ''),
        facebookPixelId: sanitizeString(seo.facebookPixelId || ''),
        headScripts: typeof seo.headScripts === 'string' ? seo.headScripts.trim() : '',
        bodyScripts: typeof seo.bodyScripts === 'string' ? seo.bodyScripts.trim() : '',
        schema: {
            type: sanitizeString(seo.schema?.type || d.schema.type),
            name: sanitizeString(seo.schema?.name || d.schema.name),
            jobTitle: sanitizeString(seo.schema?.jobTitle || d.schema.jobTitle),
            image: sanitizeString(seo.schema?.image || d.schema.image),
            telephone: sanitizeString(seo.schema?.telephone || d.schema.telephone),
            email: sanitizeString(seo.schema?.email || d.schema.email),
            address: sanitizeString(seo.schema?.address || d.schema.address),
            url: sanitizeString(seo.schema?.url || ''),
            sameAs,
            priceRange: sanitizeString(seo.schema?.priceRange || d.schema.priceRange),
            openingHours: sanitizeString(seo.schema?.openingHours || d.schema.openingHours),
            geoLatitude: sanitizeString(seo.schema?.geoLatitude || d.schema.geoLatitude),
            geoLongitude: sanitizeString(seo.schema?.geoLongitude || d.schema.geoLongitude)
        },
        sitemap: {
            enabled: seo.sitemap?.enabled !== false,
            changefreq: sanitizeString(seo.sitemap?.changefreq || d.sitemap.changefreq),
            priority: sanitizeString(seo.sitemap?.priority || d.sitemap.priority)
        }
    };
}

function schemaNameFromSiteName(siteName, fallback = '') {
    if (!siteName) return fallback;
    const dash = siteName.indexOf(' - ');
    return dash > 0 ? siteName.slice(0, dash).trim() : siteName;
}

function companyContactFromForm(el, baseSchema = {}) {
    const phone = el('company-phone')?.value?.trim() || el('company-hotline')?.value?.trim() || '';
    const email = el('company-email')?.value?.trim() || '';
    const address = el('company-address')?.value?.trim() || '';
    const hours = el('company-hours')?.value?.trim() || '';
    return {
        telephone: phone || baseSchema.telephone || '',
        email: email || baseSchema.email || '',
        address: address || baseSchema.address || '',
        openingHours: hours || baseSchema.openingHours || '',
    };
}

function collectSeoFromForm(existingSeo = {}) {
    const el = (id) => document.getElementById(id);
    const base = existingSeo && typeof existingSeo === 'object' ? existingSeo : {};
    const sameAsText = el('seo-schema-sameas')?.value || '';
    const sameAs = sameAsText.split('\n').map((s) => s.trim()).filter(Boolean);
    const siteUrl = el('seo-site-url')?.value?.trim() || base.siteUrl || '';
    const siteName = el('seo-site-name')?.value?.trim() || base.siteName || '';
    const contact = companyContactFromForm(el, base.schema || {});
    const ogImage =
        el('seopage-og-image')?.value ||
        el('seopage-blog-og-image')?.value ||
        base.ogImage ||
        '/img/logo.jpg';

    return {
        title: el('seopage-home-title')?.value || base.title || '',
        description: el('seopage-home-desc')?.value || base.description || '',
        keywords: el('seopage-home-keywords')?.value || base.keywords || '',
        focusKeyword: el('seopage-focus-keyword')?.value || base.focusKeyword || '',
        author: base.author || '',
        robots: el('seo-robots')?.value || base.robots || 'index, follow',
        canonicalUrl: base.canonicalUrl || '',
        siteName,
        siteUrl,
        locale: base.locale || 'vi_VN',
        language: base.language || 'vi',
        ogImage,
        ogType: base.ogType || 'website',
        twitterCard: base.twitterCard || 'summary_large_image',
        twitterSite: base.twitterSite || '',
        googleSiteVerification: el('company-gwt')?.value || base.googleSiteVerification || '',
        googleAnalyticsId: el('company-ga')?.value || base.googleAnalyticsId || '',
        googleTagManagerId: el('company-gtm')?.value || base.googleTagManagerId || '',
        facebookPixelId: el('company-fb-pixel')?.value || base.facebookPixelId || '',
        headScripts: el('company-head-js')?.value || base.headScripts || '',
        bodyScripts: el('company-body-js')?.value || base.bodyScripts || '',
        schema: {
            ...(base.schema || {}),
            type: el('seo-schema-type')?.value || base.schema?.type || 'ProfessionalService',
            name: schemaNameFromSiteName(siteName, base.schema?.name || ''),
            jobTitle: el('seo-schema-job')?.value || base.schema?.jobTitle || '',
            image: ogImage,
            telephone: contact.telephone,
            email: contact.email,
            address: contact.address,
            url: siteUrl || base.schema?.url || '',
            sameAs: sameAs.length ? sameAs : base.schema?.sameAs || [],
            priceRange: el('seo-schema-price')?.value || base.schema?.priceRange || '$$',
            openingHours: contact.openingHours,
            geoLatitude: el('seo-schema-lat')?.value || base.schema?.geoLatitude || '',
            geoLongitude: el('seo-schema-lng')?.value || base.schema?.geoLongitude || '',
        },
        sitemap: {
            enabled: base.sitemap?.enabled !== false,
            changefreq: base.sitemap?.changefreq || 'weekly',
            priority: base.sitemap?.priority || '1.0',
        },
    };
}

// Validate and sanitize testimonial item
function sanitizeTestimonialItem(item) {
    if (!item || typeof item !== 'object') return null;
    return {
        text: sanitizeString(item.text || ''),
        author: sanitizeString(item.author || ''),
        role: sanitizeString(item.role || ''),
        avatar: sanitizeString(item.avatar || '')
    };
}

// Save website data to API (không dùng localStorage)
async function saveWebsiteData(data) {
    if (location.pathname.replace(/\/$/,'') === '/admin/dashboard' && dashboardFormRevision !== null && data?._cmsRevision !== dashboardFormRevision) { showRevisionStatus(data?._cmsRevision,true); return {success:false,warning:true,conflict:true,message:'Dữ liệu đã đổi từ khi mở biểu mẫu. Giữ nội dung chưa lưu và tải lại để đối chiếu.'}; }
    if (!adminDataVerified) return { success: false, message: 'Dữ liệu server chưa được xác minh. Hãy tải lại trang trước khi lưu.' };
    if (!data || typeof data !== 'object') {
        return { success: false, message: 'Dữ liệu không hợp lệ!' };
    }
    
    const defaults = getDefaultData();
    
    // Sanitize and validate all data before saving
    const completeData = {
        _cmsRevision: data._cmsRevision,
        translation:normalizeTranslation(data.translation),
        ...(data.homeTheme ? {homeTheme: normalizeHomeTheme(data.homeTheme, data.hero?.titleGradient)} : {}),
        hero: data.hero ? {
            ...(data.hero.titleGradient ? {titleGradient: normalizeBrandColors(data.hero.titleGradient)} : {}),
            badge: sanitizeString(data.hero.badge || ''),
            title1: sanitizeString(data.hero.title1 || ''),
            title2: sanitizeString(data.hero.title2 || ''),
            subtitle: sanitizeString(data.hero.subtitle || ''),
            typedTexts: Array.isArray(data.hero.typedTexts) ? data.hero.typedTexts.map(t => sanitizeString(t)).filter(t => t) : [],
            statLabels: {
                projects: sanitizeString(data.hero.statLabels?.projects || defaults.hero.statLabels?.projects || 'Dự Án Thành Công'),
                satisfaction: sanitizeString(data.hero.statLabels?.satisfaction || defaults.hero.statLabels?.satisfaction || '% Hài Lòng'),
                years: sanitizeString(data.hero.statLabels?.years || defaults.hero.statLabels?.years || 'Năm Kinh Nghiệm'),
            },
            stats: {
                projects: Math.max(0, parseInt(data.hero.stats?.projects) || 0),
                satisfaction: Math.max(0, Math.min(100, parseInt(data.hero.stats?.satisfaction) || 0)),
                years: Math.max(0, parseInt(data.hero.stats?.years) || 0)
            },
            profile: {
                image: sanitizeString(data.hero.profile?.image || ''),
                title: sanitizeString(data.hero.profile?.title || ''),
                experience: sanitizeString(data.hero.profile?.experience || ''),
                zaloLink: sanitizeString(data.hero.profile?.zaloLink || '')
            }
        } : defaults.hero,
        services: data.services ? {
            badge: sanitizeString(data.services.badge || ''),
            title: sanitizeString(data.services.title || ''),
            description: sanitizeString(data.services.description || ''),
            items: Array.isArray(data.services.items) ? data.services.items.map(sanitizeServiceItem).filter(item => item !== null) : []
        } : defaults.services,
        benefits: data.benefits ? {
            badge: sanitizeString(data.benefits.badge || ''),
            title: sanitizeString(data.benefits.title || ''),
            description: sanitizeString(data.benefits.description || ''),
            items: Array.isArray(data.benefits.items) ? data.benefits.items.map(sanitizeBenefitItem).filter(item => item !== null) : []
        } : defaults.benefits,
        portfolio: data.portfolio ? {
            badge: sanitizeString(data.portfolio.badge || ''),
            title: sanitizeString(data.portfolio.title || ''),
            description: sanitizeString(data.portfolio.description || ''),
            items: Array.isArray(data.portfolio.items) ? data.portfolio.items.map(sanitizePortfolioItem).filter(item => item !== null) : []
        } : defaults.portfolio,
        testimonials: data.testimonials ? {
            badge: sanitizeString(data.testimonials.badge || ''),
            title: sanitizeString(data.testimonials.title || ''),
            description: sanitizeString(data.testimonials.description || ''),
            items: Array.isArray(data.testimonials.items) ? data.testimonials.items.map(sanitizeTestimonialItem).filter(item => item !== null) : []
        } : defaults.testimonials,
        footer: data.footer ? {
            description: sanitizeString(data.footer.description || ''),
            phone: sanitizeString(data.footer.phone || ''),
            email: sanitizeString(data.footer.email || ''),
            address: sanitizeString(data.footer.address || ''),
            brandName: sanitizeString(data.footer.brandName || ''),
            brandIcon: safeImageUrl(data.footer.brandIcon),
            brandIconEnabled: data.footer.brandIconEnabled !== false,
            brandColor: normalizeBrandColors(data.footer.brandColor),
            copyrightYear: sanitizeString(data.footer.copyrightYear || ''),
            socials: normalizeSocialList(data.footer.socials)
        } : defaults.footer,
        settings: data.settings ? {
            adminAvatar: safeImageUrl(data.settings.adminAvatar),
            adminPassword: sanitizeString(data.settings.adminPassword || defaults.settings.adminPassword),
            cloudinary: {
                cloudName: sanitizeString(data.settings.cloudinary?.cloudName || ''),
                uploadPreset: sanitizeString(data.settings.cloudinary?.uploadPreset || '')
            }
        } : defaults.settings,
        mediaLibrary: Array.isArray(data.mediaLibrary) ? data.mediaLibrary.filter(item => item && typeof item === 'object') : defaults.mediaLibrary,
        seo: sanitizeSeoData(data.seo, defaults.seo),
        blog: data.blog ? {
            badge: sanitizeString(data.blog.badge || defaults.blog.badge),
            title: sanitizeString(data.blog.title || ''),
            description: sanitizeString(data.blog.description || ''),
            showOnHome: data.blog.showOnHome !== false,
            categoryItems: normalizeCategoryItems(data.blog.categoryItems || data.blog.categories).map((item) => ({
                id: sanitizeString(item.id),
                slug: sanitizeString(item.slug),
                label: sanitizeString(item.label),
                description: sanitizeString(item.description || ''),
                image: sanitizeString(item.image || ''),
                visible: item.visible !== false,
            })),
            categories: normalizeCategoryItems(data.blog.categoryItems || data.blog.categories).map((c) => sanitizeString(c.label)),
            posts: Array.isArray(data.blog.posts)
                ? data.blog.posts
                      .filter((p) => p && p.title && p.slug)
                      .map((p) =>
                          normalizeBlogPostCategory(p, normalizeCategoryItems(data.blog.categoryItems))
                      )
                : []
        } : defaults.blog,
        company: data.company ? { ...defaults.company, ...data.company } : defaults.company,
        widgets: data.widgets ? { ...defaults.widgets, ...data.widgets } : defaults.widgets,
        seoPages: data.seoPages && typeof data.seoPages === 'object' ? data.seoPages : defaults.seoPages,
        redirects: Array.isArray(data.redirects) ? data.redirects.filter(r => r?.from && r?.to) : [],
        i18n: data.i18n,
        siteLock: data.siteLock && typeof data.siteLock === 'object' ? {
            enabled: Boolean(data.siteLock.enabled),
            title: sanitizeString(data.siteLock.title || defaults.siteLock?.title || ''),
            message: sanitizeString(data.siteLock.message || defaults.siteLock?.message || ''),
            lockedAt: Number(data.siteLock.lockedAt) || 0,
        } : (defaults.siteLock || { enabled: false, title: '', message: '', lockedAt: 0 }),
    };
    
    if (completeData.blog?.posts) {
        const { posts: blogPosts, errors: blogPostErrors } = prepareBlogPostsForSave(
            completeData.blog.posts
        );
        if (blogPostErrors.length) {
            return { success: false, message: blogPostErrors[0], errors: blogPostErrors };
        }
        completeData.blog.posts = blogPosts;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/data`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(completeData)
        });
        
        if (response.status === 401) {
            return { success: false, message: 'Phiên đăng nhập Admin đã hết hạn. Vui lòng đăng nhập lại.' };
        }
        
        // Parse response
        let result;
        try {
            result = await response.json();
        } catch (e) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        if (response.status === 409) {showRevisionStatus(result.revision,true);return { success:false, warning:true, conflict:true, message:result.error || 'Xung đột dữ liệu. Sao chép nội dung đang sửa trước khi tải lại.' };}
        if (!response.ok) {
            throw new Error(result.error || `HTTP ${response.status}: ${response.statusText}`);
        }
        
        if (result.success) {
            if(Array.isArray(result.redirects)) completeData.redirects=result.redirects;
            if(dashboardFormRevision === completeData._cmsRevision) dashboardFormRevision = result.revision;
            completeData._cmsRevision = result.revision;
            data._cmsRevision = result.revision;
            showRevisionStatus(result.revision);
            adminWebsiteDataCache = completeData;
            notifyAdminDataLoaded(adminWebsiteDataCache);
            publishWebsiteDataChange();
            // Site lock has its own API; unrelated saves must not broadcast stale state.
            return {
                success: true,
                message: result.message || 'Đã lưu thành công lên server!',
                warning: result.warning || false,
            };
        } else {
            throw new Error(result.error || 'Failed to save');
        }
    } catch (error) {
        console.error('Error saving to API:', error);
        const errorMessage = error.message || 'Lỗi không xác định';
        return {
            success: false,
            message: `Không thể lưu lên server: ${errorMessage}`,
            warning: true,
        };
    }
}

// Get default data structure
function getDefaultData() {
    return {
        hero: {
            badge: 'Chuyên Gia Marketing Số 1',
            title1: 'Giúp Doanh Nghiệp Có Thêm',
            title2: 'Khách Hàng Từ Website & Google',
            subtitle: 'Tăng doanh số bền vững với chiến lược',
            typedTexts: ['SEO chuyên nghiệp', 'Website bán hàng', 'Facebook Marketing', 'Google Ads hiệu quả', 'Content Marketing'],
            statLabels: {
                projects: 'Dự Án Thành Công',
                satisfaction: '% Hài Lòng',
                years: 'Năm Kinh Nghiệm',
            },
            stats: {
                projects: 50,
                satisfaction: 98,
                years: 2
            },
            profile: {
                image: '/img/logo.jpg',
                title: 'Chuyên Gia Marketing',
                experience: '2+ năm kinh nghiệm',
                zaloLink: 'https://zalo.me/nguyenkhanhduyit'
            }
        },
        services: {
            badge: 'Dịch Vụ Của Chúng Tôi',
            title: 'Giải Pháp Tăng Trưởng Toàn Diện',
            description: 'Chiến lược marketing đa kênh giúp doanh nghiệp của bạn phát triển bền vững',
            items: [
                {
                    icon: 'fas fa-laptop-code',
                    title: 'Thiết Kế Website',
                    description: 'Website chuyên nghiệp, tối ưu chuyển đổi, thân thiện mobile và tốc độ cao',
                    features: ['Responsive Design', 'Tối ưu SEO chuẩn', 'Tốc độ tải nhanh', 'Bảo mật cao cấp'],
                    featured: false
                },
                {
                    icon: 'fas fa-search',
                    title: 'SEO Marketing',
                    description: 'Đưa website lên TOP Google, thu hút khách hàng tiềm năng liên tục 24/7',
                    features: ['Nghiên cứu từ khóa', 'Tối ưu On-page', 'Link Building chất lượng', 'Báo cáo chi tiết'],
                    featured: true
                },
                {
                    icon: 'fas fa-thumbs-up',
                    title: 'Social Media Marketing',
                    description: 'Xây dựng thương hiệu mạnh mẽ trên Facebook, Instagram, TikTok',
                    features: ['Quản lý Fanpage', 'Quảng cáo Facebook Ads', 'Content sáng tạo', 'Tương tác cộng đồng'],
                    featured: false
                },
                {
                    icon: 'fas fa-chart-bar',
                    title: 'Tối Ưu Landing Page',
                    description: 'Tăng tỷ lệ chuyển đổi từ khách truy cập thành khách hàng thực sự',
                    features: ['A/B Testing', 'CRO Strategy', 'UX/UI Optimization', 'Analytics Setup'],
                    featured: false
                }
            ]
        },
        benefits: {
            badge: 'Tại Sao Chọn Chúng Tôi',
            title: 'Lợi Ích Vượt Trội Cho Doanh Nghiệp',
            description: 'Không chỉ là dịch vụ, chúng tôi là đối tác tăng trưởng của bạn',
            items: [
                {
                    icon: 'fas fa-rocket',
                    title: 'Tăng Trưởng Nhanh Chóng',
                    description: 'Chiến lược đã được kiểm chứng giúp doanh số tăng trưởng 200-300% chỉ sau 3-6 tháng'
                },
                {
                    icon: 'fas fa-dollar-sign',
                    title: 'ROI Tối Ưu',
                    description: 'Mỗi đồng chi cho marketing đều được theo dõi và tối ưu để mang lại hiệu quả cao nhất'
                },
                {
                    icon: 'fas fa-chart-line',
                    title: 'Kết Quả Đo Lường',
                    description: 'Báo cáo chi tiết, minh bạch mọi chỉ số: traffic, leads, conversion, doanh số'
                },
                {
                    icon: 'fas fa-headset',
                    title: 'Hỗ Trợ 24/7',
                    description: 'Đội ngũ luôn sẵn sàng tư vấn, giải đáp thắc mắc và xử lý vấn đề kịp thời'
                },
                {
                    icon: 'fas fa-shield-alt',
                    title: 'Cam Kết Chất Lượng',
                    description: 'Đảm bảo kết quả hoặc hoàn tiền - chúng tôi tự tin với chất lượng dịch vụ'
                },
                {
                    icon: 'fas fa-users-cog',
                    title: 'Đội Ngũ Chuyên Nghiệp',
                    description: 'Công ty Nasani với 15+ năm kinh nghiệm, chứng chỉ Google & Facebook, hiểu sâu thị trường Việt Nam'
                }
            ]
        },
        portfolio: { ...DEFAULT_PORTFOLIO_SECTION },
        testimonials: {
            badge: 'Khách Hàng Nói Gì',
            title: 'Đánh Giá Từ Khách Hàng',
            description: 'Sự hài lòng của khách hàng là thành công của chúng tôi',
            items: [
                {
                    text: '"Doanh số cửa hàng tăng gấp 2 lần sau 3 tháng làm việc với team. Website đẹp, chạy nhanh, khách hàng vào xem rất nhiều. Đặc biệt là SEO rất hiệu quả, giờ tìm kiếm sản phẩm là thấy shop mình ở top đầu."',
                    author: 'chị Ngân',
                    role: 'Chủ tiệm nail',
                    avatar: '/img/customer/duna-chu.png'
                }
            ]
        },
        footer: {
            description: 'Đối tác tăng trưởng digital đáng tin cậy cho doanh nghiệp Việt Nam',
            phone: '033 267 2619',
            email: 'nguyenkhanhduyit.nasani@gmail.com',
            address: 'Lầu 1 Tòa nhà Saigon ICT, Lô 46 Công viên phần mềm Quang Trung, Phường Trung Mỹ Tây, TP Hồ Chí Minh, Việt Nam',
            socials: [
                {
                    icon: 'fab fa-facebook',
                    url: 'https://www.facebook.com'
                }
            ],
            brandName: 'Nguyễn Khánh Duy',
            copyrightYear: '2025',
        },
        settings: {
            adminPassword: DEFAULT_ADMIN_CREDENTIALS.password,
            cloudinary: {
                cloudName: '',
                uploadPreset: ''
            }
        },
        mediaLibrary: [],
        seo: getDefaultSeoData(),
        blog: {
            badge: 'Blog',
            title: 'Kiến Thức SEO & Marketing',
            description: 'Bài viết chuyên sâu tối ưu từ khóa Google',
            showOnHome: true,
            categories: ['SEO', 'Marketing', 'Website', 'Tin tức'],
            posts: typeof getSampleBlogPosts === 'function' ? getSampleBlogPosts() : []
        },
        company: {
            seoTitle: '',
            address: '',
            email: '',
            hotline: '',
            phone: '',
            website: '',
            fanpage: '',
            mapCoords: '',
            mapLink: '',
            mapEmbed: '',
            workingHours: '',
            googleAnalytics: '',
            googleWebmaster: '',
            headJs: '',
            bodyJs: ''
        },
        widgets: {
            hotline: {
                enabled: true,
                title: 'Hotline',
                phones: '033 267 2619',
                colors: { icon: '#C9A962', bar: '#9A7B3C', text: '#1A1208' },
                desktop: { enabled: true, left: 40, right: 0, bottom: 40 },
                mobile: { enabled: false, left: 15, right: 0, bottom: 40 }
            },
            socialBar: {
                enabled: true,
                background: '#C9A962',
                desktop: { enabled: true, left: 0, right: 20, bottom: 95 },
                mobile: { enabled: false, left: 0, right: 15, bottom: 10 },
                items: []
            },
            popup: { enabled: false, repeat: false, title: '', content: '', link: '', image: '' }
        },
        seoPages: { home: {}, blog: {} },
        redirects: [],
        siteLock: {
            enabled: false,
            title: 'Website tạm thời đang được bảo trì',
            message:
                'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.',
            lockedAt: 0,
        },
    };
}

// ========================================
// SEO EDITOR & SERP PREVIEW
// ========================================

function populateSeoForm(seo, company) {
    const merged = window.SeoUtils?.getDefaultSeo
        ? window.SeoUtils.getDefaultSeo(seo)
        : sanitizeSeoData(seo, getDefaultSeoData());
    const c = company || {};
    const el = (id) => document.getElementById(id);
    const schema = merged.schema || {};

    if (el('seopage-focus-keyword')) el('seopage-focus-keyword').value = merged.focusKeyword || '';
    if (el('seo-robots')) el('seo-robots').value = merged.robots || 'index, follow';
    if (el('seo-site-url')) el('seo-site-url').value = merged.siteUrl || '';
    if (el('seo-site-name')) el('seo-site-name').value = merged.siteName || '';
    if (el('seopage-og-image')) el('seopage-og-image').value = merged.ogImage || '';
    if (el('company-ga')) el('company-ga').value = c.googleAnalytics || merged.googleAnalyticsId || '';
    if (el('company-gtm')) el('company-gtm').value = merged.googleTagManagerId || '';
    if (el('company-fb-pixel')) el('company-fb-pixel').value = merged.facebookPixelId || '';
    if (el('company-gwt')) {
        el('company-gwt').value = c.googleWebmaster || merged.googleSiteVerification || '';
    }
    if (el('company-head-js')) el('company-head-js').value = c.headJs || merged.headScripts || '';
    if (el('company-body-js')) el('company-body-js').value = c.bodyJs || merged.bodyScripts || '';
    if (el('seo-schema-type')) el('seo-schema-type').value = schema.type || 'ProfessionalService';
    if (el('seo-schema-job')) el('seo-schema-job').value = schema.jobTitle || '';
    if (el('seo-schema-price')) el('seo-schema-price').value = schema.priceRange || '';
    if (el('seo-schema-lat')) el('seo-schema-lat').value = schema.geoLatitude || '';
    if (el('seo-schema-lng')) el('seo-schema-lng').value = schema.geoLongitude || '';
    if (el('seo-schema-sameas')) {
        el('seo-schema-sameas').value = Array.isArray(schema.sameAs) ? schema.sameAs.join('\n') : '';
    }
}

function initSeoEditor() {
    /* SERP preview lives in SEO Onpage; Google kỹ thuật ở Cấu Hình Chung */
}

// ========================================
// ADMIN DASHBOARD INITIALIZATION
// ========================================

let dashboardInitialized = false;

async function initDashboard(signal) {
    if (dashboardInitialized) return;
    const data = await loadWebsiteData(true,{strict:true});
    if(signal?.aborted)return;
    dashboardInitialized = true;
    await populateForms(data);
    if(signal?.aborted)return;
    const savedSection = readAdminActiveSection();
    if(!switchAdminSection(savedSection)) switchAdminSection('overview');
    initLogout();
    initAdminHeaderScroll();
    initStickySaveButtons();
    requestAnimationFrame(() => {
        updateAdminHeaderOffset();
        initStickySaveButtons();
    });
    initSeoEditor();
    initMediaLibraryToolbar();
    import('./siteLockControl.js').then((m) => m.initSiteLockControl()).catch(() => {});
}

function readHeroStatsFromForm() {
    const el = (id) => document.getElementById(id);
    return {
        projects: el('hero-stat-projects')?.value ?? '',
        satisfaction: el('hero-stat-satisfaction')?.value ?? '',
        years: el('hero-stat-years')?.value ?? '',
    };
}

function writeHeroStatsToForm(stats) {
    const el = (id) => document.getElementById(id);
    if (el('hero-stat-projects')) el('hero-stat-projects').value = stats.projects;
    if (el('hero-stat-satisfaction')) el('hero-stat-satisfaction').value = stats.satisfaction;
    if (el('hero-stat-years')) el('hero-stat-years').value = stats.years;
}

function writeHeroStatLabelsToForm(statLabels) {
    const el = (id) => document.getElementById(id);
    if (el('hero-stat-label-projects')) el('hero-stat-label-projects').value = statLabels?.projects || '';
    if (el('hero-stat-label-satisfaction')) el('hero-stat-label-satisfaction').value = statLabels?.satisfaction || '';
    if (el('hero-stat-label-years')) el('hero-stat-label-years').value = statLabels?.years || '';
}

function populateHeroStatLabels(data, locale) {
    writeHeroStatLabelsToForm(getHeroStatLabelsForLocale(data, locale));
    updateHeroStatsLocaleBadge(locale);
}

function collectHeroFormPayload() {
    const el = (id) => document.getElementById(id);
    return {
        badge: el('hero-badge')?.value || '',
        title1: el('hero-title-1')?.value || '',
        title2: el('hero-title-2')?.value || '',
        subtitle: el('hero-subtitle')?.value || '',
        typedTexts: (el('hero-typed-texts')?.value || '').split('\n').filter((t) => t.trim()),
        statLabels: {
            projects: el('hero-stat-label-projects')?.value || '',
            satisfaction: el('hero-stat-label-satisfaction')?.value || '',
            years: el('hero-stat-label-years')?.value || '',
        },
        stats: {
            projects: Math.max(0, parseInt(el('hero-stat-projects')?.value, 10) || 0),
            satisfaction: Math.min(100, Math.max(0, parseInt(el('hero-stat-satisfaction')?.value, 10) || 0)),
            years: Math.min(99, Math.max(0, parseInt(el('hero-stat-years')?.value, 10) || 0)),
        },
        profile: {
            image: el('hero-profile-image')?.value || '',
            title: el('hero-profile-title')?.value || '',
            experience: el('hero-profile-experience')?.value || '',
            zaloLink: el('hero-zalo-link')?.value || '',
        },
    };
}

function flushHeroFormToCache(data, locale) {
    if (!document.getElementById('hero-title-1')) return data;
    const heroPayload = collectHeroFormPayload();
    let savedGradient = data.hero?.titleGradient;
    applySectionSave(data, 'hero', heroPayload, locale);
    data.hero = data.hero || {};
    data.hero.stats = heroPayload.stats;
    if(savedGradient) data.hero.titleGradient = savedGradient;
    data.hero.profile = {
        ...(data.hero.profile || {}),
        image: heroPayload.profile.image,
        zaloLink: heroPayload.profile.zaloLink,
    };
    adminWebsiteDataCache = data;
    return data;
}

function updateHeroStatsLocaleBadge(locale) {
    const badge = document.getElementById('hero-stat-labels-locale');
    if (badge) badge.textContent = getLocaleLabel(locale);
}

let adminHeaderScrollBound = false;
let dashboardEvents = new AbortController();

function initAdminHeaderScroll() {
    if (adminHeaderScrollBound) return;
    const adminHeader = document.querySelector('.admin-header');
    if (!adminHeader) return;

    adminHeaderScrollBound = true;
    window.addEventListener('scroll', function() {
        if (window.pageYOffset > 50) {
            adminHeader.classList.add('scrolled');
        } else {
            adminHeader.classList.remove('scrolled');
        }
    },{signal:dashboardEvents.signal});
}

// Populate all forms with current data
async function populateForms(data) {
    if (!data) {
        data = await loadWebsiteData();
    }

    dashboardFormRevision=data._cmsRevision;
    showRevisionStatus(dashboardFormRevision);
    writeTranslationForm(data.translation);
    resetAdminListSectionsHydrated();
    
    const hero = getEditableSection(data, 'hero');
    if (hero) {
        const el = id => document.getElementById(id);
        writeHomeThemeForm(appearanceEditorTheme(data));
        if (el('hero-badge')) el('hero-badge').value = hero.badge || '';
        if (el('hero-title-1')) el('hero-title-1').value = hero.title1 || '';
        if (el('hero-title-2')) el('hero-title-2').value = hero.title2 || '';
        if (el('hero-subtitle')) el('hero-subtitle').value = hero.subtitle || '';
        if (el('hero-typed-texts')) el('hero-typed-texts').value = (hero.typedTexts || []).join('\n');
        const rootStats = data.hero?.stats || {};
        if (el('hero-stat-projects')) el('hero-stat-projects').value = rootStats.projects ?? '';
        if (el('hero-stat-satisfaction')) el('hero-stat-satisfaction').value = rootStats.satisfaction ?? '';
        if (el('hero-stat-years')) el('hero-stat-years').value = rootStats.years ?? '';
        populateHeroStatLabels(data, getEditingLocale());
        if (el('hero-profile-image')) el('hero-profile-image').value = data.hero?.profile?.image || hero.profile?.image || '';
        if (el('hero-profile-title')) el('hero-profile-title').value = hero.profile?.title || '';
        if (el('hero-profile-experience')) el('hero-profile-experience').value = hero.profile?.experience || '';
        if (el('hero-zalo-link')) el('hero-zalo-link').value = data.hero?.profile?.zaloLink || '';
    }

    const services = getEditableSection(data, 'services');
    if (services) {
        const el = id => document.getElementById(id);
        if (el('services-badge')) el('services-badge').value = services.badge || '';
        if (el('services-title')) el('services-title').value = services.title || '';
        if (el('services-description')) el('services-description').value = services.description || '';
    }

    const benefits = getEditableSection(data, 'benefits');
    if (benefits) {
        const el = id => document.getElementById(id);
        if (el('benefits-badge')) el('benefits-badge').value = benefits.badge || '';
        if (el('benefits-title')) el('benefits-title').value = benefits.title || '';
        if (el('benefits-description')) el('benefits-description').value = benefits.description || '';
    }

    const portfolio = getEditableSection(data, 'portfolio');
    if (portfolio) {
        const el = id => document.getElementById(id);
        if (el('portfolio-badge')) el('portfolio-badge').value = portfolio.badge || '';
        if (el('portfolio-title')) el('portfolio-title').value = portfolio.title || '';
        if (el('portfolio-description')) el('portfolio-description').value = portfolio.description || '';
    }

    const testimonials = getEditableSection(data, 'testimonials');
    if (testimonials) {
        const el = id => document.getElementById(id);
        if (el('testimonials-badge')) el('testimonials-badge').value = testimonials.badge || '';
        if (el('testimonials-title')) el('testimonials-title').value = testimonials.title || '';
        if (el('testimonials-description')) el('testimonials-description').value = testimonials.description || '';
    }

    const footerEdit = getEditableSection(data, 'footer');
    if (data.footer) {
        const el = id => document.getElementById(id);
        if (el('footer-description')) el('footer-description').value = footerEdit.description || '';
        if (el('footer-phone')) el('footer-phone').value = data.footer.phone || '';
        if (el('footer-email')) el('footer-email').value = data.footer.email || '';
        if (el('footer-address')) el('footer-address').value = data.footer.address || '';
        if (el('footer-brand-name')) el('footer-brand-name').value = data.footer.brandName || 'Nguyễn Khánh Duy';
        if (el('footer-brand-icon')) el('footer-brand-icon').value = data.footer.brandIcon || '';
        if (el('footer-brand-icon-enabled')) el('footer-brand-icon-enabled').checked = data.footer.brandIconEnabled !== false;
        refreshBrandIconPreview();
        if (el('footer-copyright-year')) {
            el('footer-copyright-year').value =
                data.footer.copyrightYear || String(new Date().getFullYear());
        }
        renderFooterSocialsList(data.footer.socials || []);
    }

    // Settings (Cloudinary)
    if (data.settings) {
        const el = id => document.getElementById(id);
        if (el('admin-avatar')) el('admin-avatar').value = data.settings.adminAvatar || '';
        refreshAdminAvatarPreview();
        if (el('cloudinary-cloud-name')) el('cloudinary-cloud-name').value = data.settings.cloudinary?.cloudName || '';
        if (el('cloudinary-upload-preset')) el('cloudinary-upload-preset').value = data.settings.cloudinary?.uploadPreset || '';
    }

    // Site lock — ưu tiên draft người dùng vừa gõ > localStorage > server > default.
    // Tránh trường hợp KV fail / reload làm mất content admin vừa gõ.
    {
        const el = id => document.getElementById(id);
        const {fetchSiteLockState} = await import('./siteLockAdmin.js');
        const serverLock = await fetchSiteLockState() || normalizeSiteLock(data.siteLock);
        let localSnapshot = null;
        try {
            const raw = window.localStorage.getItem('site-lock:state:v1');
            if (raw) localSnapshot = normalizeSiteLock(JSON.parse(raw));
        } catch {
            /* ignore */
        }
        let draft = null;
        try {
            const { readSiteLockDraft } = await import('../../../lib/siteLockStore.js');
            draft = readSiteLockDraft();
        } catch {
            /* ignore */
        }

        const merged = {
            enabled: Boolean(serverLock.enabled),
            title: '',
            message: '',
        };
        // Resolve title: draft > localStorage (nếu không default) > server (nếu không default) > default.
        const isCustom = (v) => typeof v === 'string' && v.trim() && v.trim() !== 'Website tạm thời đang được bảo trì';
        const isDefaultMsg = (v) => typeof v === 'string' && v.trim() === 'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.';
        if (draft?.title?.trim()) merged.title = draft.title;
        else if (!serverLock.title && isCustom(localSnapshot?.title)) merged.title = localSnapshot.title;
        else if (isCustom(serverLock.title)) merged.title = serverLock.title;
        else merged.title = serverLock.title || '';

        if (draft?.message?.trim()) merged.message = draft.message;
        else if (!serverLock.message && localSnapshot?.message) merged.message = localSnapshot.message;
        else if (!isDefaultMsg(serverLock.message) && serverLock.message) merged.message = serverLock.message;
        else merged.message = serverLock.message || '';

        const enabledEl = el('site-lock-enabled');
        if (enabledEl) enabledEl.checked = Boolean(merged.enabled);
        if (el('site-lock-title')) el('site-lock-title').value = merged.title || '';
        if (el('site-lock-message')) el('site-lock-message').value = merged.message || '';
    }

    populateSeoForm(data.seo || getDefaultSeoData(), data.company);

    // Media library
    if (Array.isArray(data.mediaLibrary)) {
        renderMediaLibrary(data.mediaLibrary);
    }

    initAdminImagePreviews();
    refreshBrandIconPreview();
    bindBrandColorLivePreview();

    // Cross-tab sync: nếu tab admin khác vừa thay đổi siteLock, cập nhật toggle ngay.
    bindSiteLockCrossTabSync();
}

/**
 * Lắng nghe storage event để đồng bộ site-lock giữa các tab admin.
 * Không dùng cho tab public (đã có useSiteLock hook lo).
 */
function bindSiteLockCrossTabSync() {
    if (typeof window === 'undefined') return;
    if (window.__siteLockCrossTabBound) return;
    window.__siteLockCrossTabBound = true;
    window.addEventListener('storage', (event) => {
        if (
            event.key !== 'site-lock:state:v1' &&
            event.key !== 'site-lock:broadcast:v1'
        ) {
            return;
        }
        try {
            const raw = window.localStorage.getItem('site-lock:state:v1');
            if (!raw) return;
            const state = normalizeSiteLock(JSON.parse(raw));
            const el = id => document.getElementById(id);
            const enabledEl = el('site-lock-enabled');
            if (enabledEl) enabledEl.checked = Boolean(state.enabled);
            if (el('site-lock-title')) el('site-lock-title').value = state.title || '';
            if (el('site-lock-message')) el('site-lock-message').value = state.message || '';
        } catch {
            /* ignore */
        }
    });
}

function refreshBrandIconPreview() {
    const input = document.getElementById('footer-brand-icon');
    const preview = document.getElementById('footer-brand-icon-preview');
    if (!input || !preview) return;
    preview.replaceChildren();
    if(document.getElementById('footer-brand-icon-enabled')?.checked===false){preview.textContent='Ẩn';return;}
    const value=safeImageUrl(input.value);if(value){const img=document.createElement('img');img.src=value;img.alt='Icon thương hiệu';preview.append(img);}else{preview.textContent='♛';}

}

let brandColorLiveBound = false;
function bindBrandColorLivePreview() {
    if (brandColorLiveBound) return;
    brandColorLiveBound = true;
    bindHomeThemeForm(dashboardEvents.signal);
}

function resolveEditorSectionId(sectionId) {
    if (sectionId === 'blog-categories') return 'blog-categories';
    if (sectionId === 'blog') return 'blog';
    if (typeof sectionId === 'string' && sectionId.startsWith('blog-cat-')) return 'blog';
    return sectionId;
}

function applyBlogCategoryFilter(sectionId) {
    import('./adminVip.js').then((mod) => mod.setBlogCategoryFilter(sectionId));
}

/**
 * Thu gọn section đang mở (trả về trạng thái "không mở section nào").
 * Dùng cho hành vi toggle hai chiều: click lần 2 vào cùng một mục sidebar
 * sẽ đóng lại thay vì giữ nguyên nội dung đang hiển thị.
 */
function collapseAdminSection(sectionId) {
    const editorId = resolveEditorSectionId(sectionId);
    const targetSection = document.getElementById(`editor-${editorId}`);
    if (!targetSection) return false;

    try {
        sessionStorage.setItem(ADMIN_ACTIVE_SECTION_KEY, '');
    } catch (e) {
        console.warn('Could not clear active section:', e);
    }

    document.querySelectorAll('.editor-section.active').forEach((el) => {
        el.classList.remove('active');
    });

    window.dispatchEvent(
        new CustomEvent(ADMIN_SECTION_CHANGED_EVENT, { detail: { sectionId: '' } })
    );
    return true;
}

/**
 * Bật/tắt một section từ sidebar (toggle hai chiều).
 * Click lần 1 mở section, click lần 2 thu gọn lại về trạng thái tổng quan.
 */
export function toggleAdminSection(sectionId) {
    if (!sectionId) return false;

    return switchAdminSection(sectionId);
}

function switchAdminSection(sectionId) {
    if (!sectionId) return false;

    const editorId = resolveEditorSectionId(sectionId);
    const targetSection = document.getElementById(`editor-${editorId}`);

    if (!targetSection) return false;

    ensureAdminListSectionHydrated(editorId);
    applyBlogCategoryFilter(sectionId);

    try {
        sessionStorage.setItem(ADMIN_ACTIVE_SECTION_KEY, sectionId);
    } catch (e) {
        console.warn('Could not save active section:', e);
    }

    if (window.innerWidth <= 1199) {
        closeAdminSidebar();
    } else {
        syncMobileAdminNavState();
    }

    window.dispatchEvent(
        new CustomEvent(ADMIN_SECTION_CHANGED_EVENT, { detail: { sectionId } })
    );
    return true;
}

// Navigation handler
export function activateAdminSection(sectionId) {
    if (!switchAdminSection(sectionId)) return;
    const editorId = resolveEditorSectionId(sectionId);
    const targetSection = document.getElementById(`editor-${editorId}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
}

function syncMobileAdminNavState() {
    const adminSidebar = document.getElementById('admin-sidebar');
    const isMobile = window.innerWidth <= 1199;
    const isOpen = isMobile && adminSidebar?.classList.contains('active');
    document.body.classList.toggle('admin-mobile-nav-open', Boolean(isOpen));

    const expanded = isOpen ? 'true' : 'false';
    const label = isOpen ? 'Đóng menu quản trị' : 'Mở menu quản trị';
    ['admin-header-menu-toggle', 'admin-sidebar-toggle'].forEach((id) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.setAttribute('aria-expanded', expanded);
        btn.setAttribute('aria-label', label);
    });
}

function toggleAdminSidebar() {
    const adminSidebar = document.getElementById('admin-sidebar');
    if (!adminSidebar) return;
    adminSidebar.classList.toggle('active');
    syncMobileAdminNavState();
}

function closeAdminSidebar() {
    const adminSidebar = document.getElementById('admin-sidebar');
    if (!adminSidebar) return;
    adminSidebar.classList.remove('active');
    syncMobileAdminNavState();
}

function isAdminNavClickOutside(target) {
    const adminSidebar = document.getElementById('admin-sidebar');
    const toggleBtn = document.getElementById('admin-sidebar-toggle');
    const headerMenuBtn = document.getElementById('admin-header-menu-toggle');
    if (adminSidebar?.contains(target)) return false;
    if (toggleBtn?.contains(target)) return false;
    if (headerMenuBtn?.contains(target)) return false;
    return true;
}

let adminNavigationBound = false;
let adminNavResizeBound = false;
let adminNavOutsideClickBound = false;
let adminNavEscBound = false;

function initNavigation() {
    const adminNav = document.querySelector('#admin-sidebar .admin-nav');
    const adminSidebar = document.getElementById('admin-sidebar');

    if (adminNav && !adminNavigationBound) {
        adminNavigationBound = true;
        adminNav.addEventListener('click', (e) => {
            const item = e.target.closest('.nav-item[data-section]');
            if (!item) return;
            e.preventDefault();
            const sectionId = item.getAttribute('data-section');
            if (!sectionId) return;
            activateAdminSection(sectionId);
            if (window.innerWidth <= 1199) {
                closeAdminSidebar();
            }
            if (window.location.hash) {
                window.history.replaceState(null, '', window.location.pathname);
            }
        });
    }

    if (adminSidebar) {
        const toggleBtn = document.getElementById('admin-sidebar-toggle');
        const headerMenuBtn = document.getElementById('admin-header-menu-toggle');

        [toggleBtn, headerMenuBtn].forEach((btn) => {
            if (!btn || btn.dataset.bound === '1') return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                toggleAdminSidebar();
            });
        });

        if (!adminNavResizeBound) {
            adminNavResizeBound = true;
            window.addEventListener('resize', () => {
                if (window.innerWidth > 1199) {
                    closeAdminSidebar();
                }
                syncMobileAdminNavState();
            },{signal:dashboardEvents.signal});
        }

        if (!adminNavOutsideClickBound) {
            adminNavOutsideClickBound = true;
            document.addEventListener('click', (e) => {
                if (
                    window.innerWidth <= 1199 &&
                    adminSidebar.classList.contains('active') &&
                    isAdminNavClickOutside(e.target)
                ) {
                    closeAdminSidebar();
                }
            },{signal:dashboardEvents.signal});
        }

        if (!adminNavEscBound) {
            adminNavEscBound = true;
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && adminSidebar.classList.contains('active')) {
                    closeAdminSidebar();
                }
            },{signal:dashboardEvents.signal});
        }

        // Quick-nav (info-box) trên đầu nội dung -> chuyển section tương ứng.
        document.querySelectorAll('[data-quicknav-section]').forEach((box) => {
            if (box.dataset.quicknavBound === '1') return;
            box.dataset.quicknavBound = '1';
            box.addEventListener('click', (e) => {
                e.preventDefault();
                const sectionId = box.dataset.quicknavSection;
                if (!sectionId) return;
                const isCollapsing = readAdminActiveSection() === sectionId;
                toggleAdminSection(sectionId);
                if (isCollapsing) {
                    document.querySelector('.admin-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                    const editorId = resolveEditorSectionId(sectionId);
                    document.getElementById(`editor-${editorId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                if (window.location.hash) {
                    window.history.replaceState(null, '', window.location.pathname);
                }
            });
        });

        syncMobileAdminNavState();
    }
}

export { initNavigation, syncMobileAdminNavState };

// ========================================
// SAVE CONTENT
// ========================================

async function saveContent(section) {
    const saveBtn = document.querySelector(`#editor-${section} .btn-save`);
    const originalText = saveBtn?.innerHTML;

    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang lưu...';
    }

    // site-lock KHÔNG cần reload: thay đổi đã broadcast qua storage event
    // để các tab public tự cập nhật, và admin UI không bị ảnh hưởng.
    const skipReload = section === 'site-lock';
    let siteLockOnly = section === 'site-lock';
    let siteLockState = null;
    let siteLockPrevEnabled = false;

    try {
        sessionStorage.setItem(ADMIN_ACTIVE_SECTION_KEY, section);
    } catch (e) {
        console.warn('Could not persist active section before save:', e);
    }

    try {
        // Validate authentication before saving
        const isAuthenticated = await isAdminAuthenticated();
        if (!isAuthenticated) {
            showNotification('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'error');
            setTimeout(() => {
                redirectToLogin();
            }, 2000);
            return;
        }

        // Preserve pending edits cached when switching the hero editing language.
        const existingData = await loadWebsiteData(false,{strict:true});
        if(section !== 'site-lock' && dashboardFormRevision !== null && existingData._cmsRevision !== dashboardFormRevision){showRevisionStatus(existingData._cmsRevision,true);showNotification('Dữ liệu đã thay đổi sau khi mở biểu mẫu. Giữ nội dung chưa lưu và tải lại để đối chiếu.','warning');return;}
        const data = structuredClone(existingData);

        const el = id => document.getElementById(id);

        switch(section) {
            case 'hero': {
                const heroPayload = {
                    badge: el('hero-badge')?.value || '',
                    title1: el('hero-title-1')?.value || '',
                    title2: el('hero-title-2')?.value || '',
                    subtitle: el('hero-subtitle')?.value || '',
                    typedTexts: (el('hero-typed-texts')?.value || '').split('\n').filter(t => t.trim()),
                    statLabels: {
                        projects: el('hero-stat-label-projects')?.value || '',
                        satisfaction: el('hero-stat-label-satisfaction')?.value || '',
                        years: el('hero-stat-label-years')?.value || '',
                    },
                    stats: {
                        projects: Math.max(0, parseInt(el('hero-stat-projects')?.value, 10) || 0),
                        satisfaction: Math.min(100, Math.max(0, parseInt(el('hero-stat-satisfaction')?.value, 10) || 0)),
                        years: Math.min(99, Math.max(0, parseInt(el('hero-stat-years')?.value, 10) || 0)),
                    },
                    profile: {
                        image: el('hero-profile-image')?.value || '',
                        title: el('hero-profile-title')?.value || '',
                        experience: el('hero-profile-experience')?.value || '',
                        zaloLink: el('hero-zalo-link')?.value || '',
                    },
                };
                applySectionSave(data, 'hero', heroPayload);
                data.hero = data.hero || {};
                data.hero.profile = {
                    ...(data.hero.profile || {}),
                    image: heroPayload.profile.image,
                    zaloLink: heroPayload.profile.zaloLink,
                };
                data.hero.stats = heroPayload.stats;
                if (existingData.hero?.titleGradient) data.hero.titleGradient = existingData.hero.titleGradient;
                Object.assign(data, applySharedBrandGradient(data, readHomeThemeForm(appearanceEditorTheme(existingData))));
                break;
            }

            case 'services':
                applySectionSave(data, 'services', {
                    badge: el('services-badge')?.value || '',
                    title: el('services-title')?.value || '',
                    description: el('services-description')?.value || '',
                    items: collectServicesItems(),
                });
                break;

            case 'benefits':
                applySectionSave(data, 'benefits', {
                    badge: el('benefits-badge')?.value || '',
                    title: el('benefits-title')?.value || '',
                    description: el('benefits-description')?.value || '',
                    items: collectBenefitsItems(),
                });
                break;

            case 'portfolio':
                applySectionSave(data, 'portfolio', {
                    badge: el('portfolio-badge')?.value || '',
                    title: el('portfolio-title')?.value || '',
                    description: el('portfolio-description')?.value || '',
                    items: collectPortfolioItems(),
                });
                break;

            case 'testimonials':
                applySectionSave(data, 'testimonials', {
                    badge: el('testimonials-badge')?.value || '',
                    title: el('testimonials-title')?.value || '',
                    description: el('testimonials-description')?.value || '',
                    items: collectTestimonialsItems(),
                });
                break;

            case 'footer': {
                applySectionSave(data, 'footer', {
                    description: el('footer-description')?.value || '',
                });
                data.footer = {
                    ...(existingData.footer || {}),
                    ...(data.footer || {}),
                    socials: validateSocialList(collectFooterSocialsItems()),
                    brandIconEnabled: Boolean(el('footer-brand-icon-enabled')?.checked),
                    brandColor: normalizeBrandColors(existingData.footer?.brandColor),
                };
                if (getEditingLocale() === 'vi') {
                    data.footer.phone = el('footer-phone')?.value || '';
                    data.footer.email = el('footer-email')?.value || '';
                    data.footer.address = el('footer-address')?.value || '';
                    data.footer.brandName = el('footer-brand-name')?.value || 'Nguyễn Khánh Duy';
                    data.footer.brandIcon = el('footer-brand-icon')?.value?.trim() || '';
                    data.footer.copyrightYear =
                        el('footer-copyright-year')?.value?.trim() ||
                        String(new Date().getFullYear());

                }
                break;
            }

            case 'languages':
                data.translation=readTranslationForm();
                break;

            case 'settings':
                // Giữ lại mật khẩu hiện tại nếu có + cho phép cập nhật Cloudinary config.
                const existingSettings = existingData?.settings || getDefaultData().settings;
                const avatarInput = el('admin-avatar')?.value?.trim() || '';
                if (avatarInput && !safeImageUrl(avatarInput)) throw new Error('URL ảnh đại diện không hợp lệ.');
                data.settings = {
                    ...existingSettings,
                    adminAvatar: safeImageUrl(avatarInput),
                    adminPassword: existingSettings.adminPassword || DEFAULT_ADMIN_CREDENTIALS.password,
                    cloudinary: {
                        cloudName: el('cloudinary-cloud-name')?.value.trim() || '',
                        uploadPreset: el('cloudinary-upload-preset')?.value.trim() || ''
                    }
                };
                break;

            case 'site-lock': {
                // Site lock được lưu độc lập qua /api/site-lock (KV key riêng) để:
                //  - Critical infra state không lẫn với content data.
                //  - Không bị mất khi saveWebsiteData fail.
                //  - Có thể cập nhật mà không cần reload admin.
                // Form chỉ có: enabled, title, message. Không có contact* hay note.
                const {fetchSiteLockState}=await import('./siteLockAdmin.js');
                const existingSiteLock = await fetchSiteLockState();
                if(!existingSiteLock) throw new Error('Không đọc được trạng thái khóa từ server. Vui lòng thử lại.');
                const prevEnabled = Boolean(existingSiteLock.enabled);
                siteLockState = {
                    enabled: Boolean(el('site-lock-enabled')?.checked),
                    title: el('site-lock-title')?.value.trim() || existingSiteLock.title,
                    message: el('site-lock-message')?.value.trim() || existingSiteLock.message,
                    lockedAt: Number(existingSiteLock.lockedAt) || 0,
                };
                // Cập nhật cache luôn để UI khác của admin hiển thị đúng.
                data.siteLock = siteLockState;
                // Lưu reference vào outer scope để saveSiteLockState biết transition.
                siteLockPrevEnabled = prevEnabled;
                break;
            }

            case 'seo': {
                const { extractGoogleVerification, mergeCompanyIntoSeo } = await import('../../utils/seoUtils.js');
                data.seo = sanitizeSeoData(
                    { ...(data.seo || {}), ...collectSeoFromForm(data.seo) },
                    getDefaultSeoData()
                );
                const gscCode = extractGoogleVerification(data.seo.googleSiteVerification || '');
                if (gscCode) data.seo.googleSiteVerification = gscCode;
                if (data.company) data.seo = mergeCompanyIntoSeo(data.seo, data.company);
                break;
            }

            case 'blog': {
                const { collectBlogSettings } = await import('./adminVip.js');
                const blogSettings = collectBlogSettings(data.blog || {});
                data.blog = {
                    ...(data.blog || {}),
                    ...blogSettings,
                };
                break;
            }

            case 'company': {
                data.company = (await import('./adminVip.js')).collectCompanyForm();
                const { extractGoogleVerification, mergeCompanyIntoSeo } = await import('../../utils/seoUtils.js');
                data.seo = sanitizeSeoData(
                    { ...(data.seo || {}), ...collectSeoFromForm(data.seo) },
                    getDefaultSeoData()
                );
                const gwtCode = extractGoogleVerification(
                    data.company?.googleWebmaster || data.seo.googleSiteVerification || ''
                );
                if (gwtCode) {
                    data.company.googleWebmaster = gwtCode;
                    data.seo.googleSiteVerification = gwtCode;
                }
                if (data.company.googleAnalytics?.trim()) {
                    data.seo.googleAnalyticsId = data.company.googleAnalytics.trim();
                }
                data.seo = mergeCompanyIntoSeo(data.seo, data.company);
                break;
            }

            case 'widgets':
                data.widgets = (await import('./adminVip.js')).collectWidgetsForm();
                break;

            case 'seo-pages':
                data.seoPages = (await import('./adminVip.js')).collectSeoPagesForm();
                break;

            case 'seo-onpage': {
                const { applySeoHomeSave, applySeoBlogSave } = await import('./adminI18n.js');
                const homePayload = {
                    title: el('seopage-home-title')?.value || '',
                    keywords: el('seopage-home-keywords')?.value || '',
                    description: el('seopage-home-desc')?.value || '',
                };
                applySeoHomeSave(data, homePayload);
                data.seoPages = data.seoPages || {};
                if (getEditingLocale() === 'vi') {
                    data.seoPages.home = homePayload;
                }
                data.seo = sanitizeSeoData(
                    { ...(data.seo || {}), ...collectSeoFromForm(data.seo) },
                    getDefaultSeoData()
                );
                applySeoBlogSave(data, {
                    title: el('seopage-blog-title')?.value || '',
                    keywords: el('seopage-blog-keywords')?.value || '',
                    description: el('seopage-blog-desc')?.value || '',
                    ogImage: el('seopage-blog-og-image')?.value || '',
                });
                const savedHome = getEditingLocale() === 'vi' ? data.seoPages.home : homePayload;
                if (savedHome.title) data.seo.title = savedHome.title;
                if (savedHome.description) data.seo.description = savedHome.description;
                if (savedHome.keywords) data.seo.keywords = savedHome.keywords;
                break;
            }

            case 'redirects':
                data.redirects = (await import('./adminVip.js')).collectRedirects();
                break;
        }
        
        const result = siteLockOnly && siteLockState
            ? await (async () => {
                const { saveSiteLockState } = await import('./siteLockAdmin.js');
                const r = await saveSiteLockState(siteLockState, {
                    token: undefined,
                    showNotification,
                    prevEnabled: siteLockPrevEnabled,
                });
                if (r.ok && r.data) {
                    adminWebsiteDataCache = data;
                    clearWebsiteDataCache();
                    broadcastSiteLockChange(r.data);
                }
                return {
                    success: r.ok,
                    warning: r.warning,
                    message: r.message || 'Đã lưu cấu hình khoá trang chủ!',
                };
            })()
            : await saveWebsiteData(data);

        if (result.warning) {
            showNotification(result.message, 'warning');
        } else if (result.success) {
            if (skipReload) {
                notifySaveSuccessNoReload(
                    result.message || 'Đã lưu cấu hình khoá trang chủ!',
                    {
                        section,
                        enabled: siteLockState ? Boolean(siteLockState.enabled) : undefined,
                    }
                );
            } else {
                notifySaveSuccess(result.message || 'Cập nhật dữ liệu thành công');
            }
        } else {
            showNotification(result.message || 'Lỗi khi lưu dữ liệu!', 'error');
        }
    } catch (error) {
        console.error('Error saving content:', error);
        const errorMessage = error.message || 'Lỗi không xác định';
        showNotification('Đã xảy ra lỗi khi lưu: ' + errorMessage, 'error');
        
        // If authentication error, redirect to login
        if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
            setTimeout(() => {
                redirectToLogin();
            }, 2000);
        }
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalText;
        }
    }
}

// ========================================
// SERVICES MANAGEMENT
// ========================================

// Tab navigation for admin lists (one item per tab)
const ADMIN_TAB_PREFIX = {
    services: 'Dịch vụ',
    benefits: 'Ưu điểm',
    portfolio: 'Dự án',
    testimonials: 'Đánh giá',
    'footer-socials': 'MXH',
};

const ADMIN_LIST_TABS_PER_PAGE = 6;

let currentAdminListPage = {};
let currentAdminListTabBarPage = {};
let currentAdminListItems = {};

const LAZY_LIST_SECTIONS = new Set(['services', 'benefits', 'portfolio', 'testimonials']);
let adminListSectionsHydrated = new Set();

function resetAdminListSectionsHydrated() {
    adminListSectionsHydrated = new Set();
}

function ensureAdminListSectionHydrated(sectionId) {
    if (!LAZY_LIST_SECTIONS.has(sectionId)) return;
    if (adminListSectionsHydrated.has(sectionId)) return;

    const data = getAdminDataCache();
    if (!data) return;

    switch (sectionId) {
        case 'services': {
            const section = getEditableSection(data, 'services');
            if (section) renderServicesList(section.items || []);
            break;
        }
        case 'benefits': {
            const section = getEditableSection(data, 'benefits');
            if (section) renderBenefitsList(section.items || []);
            break;
        }
        case 'portfolio': {
            const section = getEditableSection(data, 'portfolio');
            if (section) renderPortfolioList(section.items || []);
            break;
        }
        case 'testimonials': {
            const section = getEditableSection(data, 'testimonials');
            if (section) renderTestimonialsList(section.items || []);
            break;
        }
        default:
            break;
    }

    adminListSectionsHydrated.add(sectionId);
}

function getAdminTabLabel(listType, item, index) {
    const prefix = ADMIN_TAB_PREFIX[listType] || 'Mục';
    const name = (item?.title || item?.author || item?.category || '').trim();
    return name ? `${prefix}: ${name}` : `${prefix} ${index + 1}`;
}

function syncAdminListFromDom(listType) {
    switch (listType) {
        case 'services':
            currentAdminListItems.services = collectServicesItems();
            break;
        case 'benefits':
            currentAdminListItems.benefits = collectBenefitsItems();
            break;
        case 'portfolio':
            currentAdminListItems.portfolio = collectPortfolioItems();
            break;
        case 'testimonials':
            currentAdminListItems.testimonials = collectTestimonialsItems();
            break;
        case 'footer-socials':
            currentAdminListItems['footer-socials'] = collectFooterSocialsItems();
            break;
        default:
            break;
    }
}

function renderServicesList(services) {
    const container = document.getElementById('services-list');
    if (!container) return;
    
    currentAdminListItems.services = services || [];
    if (currentAdminListPage.services == null) currentAdminListPage.services = 0;
    
    renderAdminListWithTabs('services', services, container, createServiceItem, 'services-tabs');
}

function createServiceItem(service, index) {
    const div = document.createElement('div');
    div.className = 'editable-item';
    div.setAttribute('data-index', index);
    div.innerHTML = `
        <div class="item-header">
            <h4>Dịch Vụ ${index + 1}</h4>
            <button type="button" class="btn-delete" onclick="deleteService(${index})" title="Xóa dịch vụ">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="item-content">
        <div class="form-group">
            <label>Icon (Font Awesome class)</label>
            <input type="text" class="service-icon" value="${(service.icon || '').replace(/"/g, '&quot;')}" placeholder="fas fa-laptop-code">
        </div>
        <div class="form-group">
            <label>Tiêu Đề</label>
            <input type="text" class="service-title" value="${(service.title || '').replace(/"/g, '&quot;')}" placeholder="Thiết Kế Website">
        </div>
        <div class="form-group">
            <label>Mô Tả</label>
            <textarea class="service-description" rows="2" placeholder="Website chuyên nghiệp...">${(service.description || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
        </div>
        <div class="form-group">
            <label>Tính Năng (mỗi dòng một tính năng)</label>
            <textarea class="service-features" rows="4" placeholder="Responsive Design&#10;Tối ưu SEO">${(service.features || []).join('\n').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
        </div>
        <div class="form-group form-group--featured-toggle">
            <label class="admin-toggle-chip" title="Hiển thị badge Phổ biến nhất trên trang chủ">
                <input type="checkbox" class="service-featured" ${service.featured ? 'checked' : ''}>
                <span>Dịch vụ nổi bật</span>
            </label>
        </div>
        </div>
    `;
    return div;
}

function collectServicesItems() {
    // CRITICAL FIX: Use currentAdminListItems instead of DOM to avoid data loss with pagination
    const allItems = currentAdminListItems.services || [];
    const items = [];
    
    const containers = document.querySelectorAll('#services-list .editable-item');
    const visibleIndices = new Map();
    
    containers.forEach(container => {
        const dataIndex = parseInt(container.getAttribute('data-index'));
        if (isNaN(dataIndex)) return;
        
        const iconEl = container.querySelector('.service-icon');
        const titleEl = container.querySelector('.service-title');
        const descEl = container.querySelector('.service-description');
        const featuresEl = container.querySelector('.service-features');
        const featuredEl = container.querySelector('.service-featured');
        
        if (iconEl && titleEl && descEl && featuresEl) {
            visibleIndices.set(dataIndex, {
                icon: iconEl.value.trim(),
                title: titleEl.value.trim(),
                description: descEl.value.trim(),
                features: featuresEl.value.split('\n').filter(f => f.trim()),
                featured: featuredEl ? featuredEl.checked : false
            });
        }
    });
    
    // Merge: use updated values from visible items, keep original values for non-visible items
    for (let i = 0; i < allItems.length; i++) {
        if (visibleIndices.has(i)) {
            items.push(visibleIndices.get(i));
        } else {
            items.push({
                icon: allItems[i].icon || '',
                title: allItems[i].title || '',
                description: allItems[i].description || '',
                features: allItems[i].features || [],
                featured: allItems[i].featured || false
            });
        }
    }
    
    return items;
}

async function addService() {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để thêm bản ghi gốc.','warning');return;}
    let data;
    try {data=structuredClone(await loadWebsiteData(false,{strict:true}));}catch(error){showNotification(error.message,'error');return;}
    if (!data.services) data.services = getDefaultData().services;
    if (!data.services.items) data.services.items = [];
    
    data.services.items.push({
        icon: 'fas fa-star',
        title: 'Dịch Vụ Mới',
        description: 'Mô tả dịch vụ',
        features: ['Tính năng 1', 'Tính năng 2'],
        featured: false
    });
    
    const result=await saveWebsiteData(data);
    if(!result?.success){showNotification(result?.message || 'Không thể thêm mới.','error');return;}
    currentAdminListItems.services = data.services.items;
    currentAdminListPage.services = data.services.items.length;
    renderServicesList(data.services.items);
}

async function deleteService(index) {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để xóa bản ghi gốc.','warning');return;}
    const expected = JSON.stringify(getAdminDataCache()?.services?.items?.[index] ?? null);
    const item = currentAdminListItems.services?.[index];
    const itemTitle = item?.title || `Dịch vụ ${index + 1}`;
    
    if (!confirm(`Bạn có chắc muốn xóa "${itemTitle}"?\n\nHành động này không thể hoàn tác.`)) {
        return;
    }
    
    try {
        const data = structuredClone(await loadWebsiteData(false,{strict:true}));
        if(expected==='null' || JSON.stringify(data.services?.items?.[index] ?? null)!==expected){showNotification('Danh sách đã thay đổi. Hãy tải lại trước khi xóa.','warning');return;}
        if (data.services && data.services.items) {
            data.services.items.splice(index, 1);
            const result = await saveWebsiteData(data);
            
            if (result.success) {
                showNotification(`Đã xóa "${itemTitle}" thành công.`, 'success');
                if (currentAdminListPage.services > data.services.items.length) {
                    currentAdminListPage.services = Math.max(1, data.services.items.length);
                }
                currentAdminListItems.services = data.services.items;
                renderServicesList(data.services.items);
            } else {
                showNotification('Không thể xóa dịch vụ. Vui lòng thử lại.', 'error');
            }
        }
    } catch (error) {
        console.error('Error deleting service:', error);
        showNotification('Đã xảy ra lỗi khi xóa dịch vụ: ' + error.message, 'error');
    }
}

// ========================================
// BENEFITS MANAGEMENT
// ========================================

function renderBenefitsList(benefits) {
    const container = document.getElementById('benefits-list');
    if (!container) return;
    
    currentAdminListItems.benefits = benefits || [];
    if (currentAdminListPage.benefits == null) currentAdminListPage.benefits = 0;
    
    renderAdminListWithTabs('benefits', benefits, container, createBenefitItem, 'benefits-tabs');
}

function createBenefitItem(benefit, index) {
    const div = document.createElement('div');
    div.className = 'editable-item';
    div.setAttribute('data-index', index);
    div.innerHTML = `
        <div class="item-header">
            <h4>Ưu Điểm ${index + 1}</h4>
            <button type="button" class="btn-delete" onclick="deleteBenefit(${index})" title="Xóa ưu điểm">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="item-content">
        <div class="form-group">
            <label>Icon (Font Awesome class)</label>
            <input type="text" class="benefit-icon" value="${(benefit.icon || '').replace(/"/g, '&quot;')}" placeholder="fas fa-rocket">
        </div>
        <div class="form-group">
            <label>Tiêu Đề</label>
            <input type="text" class="benefit-title" value="${(benefit.title || '').replace(/"/g, '&quot;')}" placeholder="Tăng Trưởng Nhanh Chóng">
        </div>
        <div class="form-group">
            <label>Mô Tả</label>
            <textarea class="benefit-description" rows="3" placeholder="Chiến lược đã được kiểm chứng...">${(benefit.description || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
        </div>
        </div>
    `;
    return div;
}

function collectBenefitsItems() {
    // CRITICAL FIX: Use currentAdminListItems instead of DOM to avoid data loss with pagination
    const allItems = currentAdminListItems.benefits || [];
    const items = [];
    
    const containers = document.querySelectorAll('#benefits-list .editable-item');
    const visibleIndices = new Map();
    
    containers.forEach(container => {
        const dataIndex = parseInt(container.getAttribute('data-index'));
        if (isNaN(dataIndex)) return;
        
        const iconEl = container.querySelector('.benefit-icon');
        const titleEl = container.querySelector('.benefit-title');
        const descEl = container.querySelector('.benefit-description');
        
        if (iconEl && titleEl && descEl) {
            visibleIndices.set(dataIndex, {
                icon: iconEl.value.trim(),
                title: titleEl.value.trim(),
                description: descEl.value.trim()
            });
        }
    });
    
    // Merge: use updated values from visible items, keep original values for non-visible items
    for (let i = 0; i < allItems.length; i++) {
        if (visibleIndices.has(i)) {
            items.push(visibleIndices.get(i));
        } else {
            items.push({
                icon: allItems[i].icon || '',
                title: allItems[i].title || '',
                description: allItems[i].description || ''
            });
        }
    }
    
    return items;
}

async function addBenefit() {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để thêm bản ghi gốc.','warning');return;}
    let data;
    try {data=structuredClone(await loadWebsiteData(false,{strict:true}));}catch(error){showNotification(error.message,'error');return;}
    if (!data.benefits) data.benefits = getDefaultData().benefits;
    if (!data.benefits.items) data.benefits.items = [];
    
    data.benefits.items.push({
        icon: 'fas fa-star',
        title: 'Ưu Điểm Mới',
        description: 'Mô tả ưu điểm'
    });
    
    const result=await saveWebsiteData(data);
    if(!result?.success){showNotification(result?.message || 'Không thể thêm mới.','error');return;}
    currentAdminListItems.benefits = data.benefits.items;
    currentAdminListPage.benefits = data.benefits.items.length;
    renderBenefitsList(data.benefits.items);
}

async function deleteBenefit(index) {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để xóa bản ghi gốc.','warning');return;}
    const expected = JSON.stringify(getAdminDataCache()?.benefits?.items?.[index] ?? null);
    const item = currentAdminListItems.benefits?.[index];
    const itemTitle = item?.title || `Ưu điểm ${index + 1}`;
    
    if (!confirm(`Bạn có chắc muốn xóa "${itemTitle}"?\n\nHành động này không thể hoàn tác.`)) {
        return;
    }
    
    try {
        const data = structuredClone(await loadWebsiteData(false,{strict:true}));
        if(expected==='null' || JSON.stringify(data.benefits?.items?.[index] ?? null)!==expected){showNotification('Danh sách đã thay đổi. Hãy tải lại trước khi xóa.','warning');return;}
        if (data.benefits && data.benefits.items) {
            data.benefits.items.splice(index, 1);
            const result = await saveWebsiteData(data);
            
            if (result.success) {
                showNotification(`Đã xóa "${itemTitle}" thành công.`, 'success');
                if (currentAdminListPage.benefits > data.benefits.items.length) {
                    currentAdminListPage.benefits = Math.max(1, data.benefits.items.length);
                }
                currentAdminListItems.benefits = data.benefits.items;
                renderBenefitsList(data.benefits.items);
            } else {
                showNotification('Không thể xóa ưu điểm. Vui lòng thử lại.', 'error');
            }
        }
    } catch (error) {
        console.error('Error deleting benefit:', error);
        showNotification('Đã xảy ra lỗi khi xóa ưu điểm: ' + error.message, 'error');
    }
}

// ========================================
// PORTFOLIO MANAGEMENT
// ========================================

function renderPortfolioList(portfolio) {
    const container = document.getElementById('portfolio-list');
    if (!container) return;
    
    currentAdminListItems.portfolio = portfolio || [];
    if (currentAdminListPage.portfolio == null) currentAdminListPage.portfolio = 0;
    
    renderAdminListWithTabs('portfolio', portfolio, container, createPortfolioItem, 'portfolio-tabs');
}

function buildPortfolioCategorySlugOptions(selectedSlug) {
    const slug = selectedSlug || 'other';
    const options = PORTFOLIO_FILTER_SLUGS.map(
        (key) =>
            `<option value="${key}"${slug === key ? ' selected' : ''}>${PORTFOLIO_CATEGORY_VI[key] || key}</option>`
    );
    options.push(`<option value="other"${slug === 'other' ? ' selected' : ''}>Khác</option>`);
    return options.join('');
}

function createPortfolioItem(item, index) {
    const div = document.createElement('div');
    div.className = 'editable-item';
    div.setAttribute('data-index', index);
    const categorySlug = item.categorySlug || 'other';
    div.innerHTML = `
        <div class="item-header">
            <h4>Dự Án ${index + 1}</h4>
            <button type="button" class="btn-delete" onclick="deletePortfolio(${index})" title="Xóa dự án">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="item-content">
        <div class="form-group form-group--media-field">
            <label>URL Ảnh</label>
            ${buildAdminMediaFieldHtml({
                variant: 'portfolio-image',
                inputClass: 'portfolio-image',
                value: item.image || '',
                placeholder: 'https://res.cloudinary.com/...',
                uploadTarget: 'portfolio-image',
            })}
        </div>
        <div class="form-group">
            <label>Loại dự án (bộ lọc)</label>
            <select class="portfolio-category-slug admin-select">${buildPortfolioCategorySlugOptions(categorySlug)}</select>
        </div>
        <div class="form-group">
            <label>Nhãn danh mục (hiển thị)</label>
            <input type="text" class="portfolio-category" value="${(item.category || '').replace(/"/g, '&quot;')}" placeholder="Nail & Hair Wash">
        </div>
        <div class="form-group">
            <label>Tiêu Đề</label>
            <input type="text" class="portfolio-title" value="${(item.title || '').replace(/"/g, '&quot;')}" placeholder="Duna Nail Hair Wash">
        </div>
        <div class="form-group">
            <label>Mô Tả</label>
            <textarea class="portfolio-description" rows="2" placeholder="81/14 Nguyễn Hữu Cầu...">${(item.description || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
        </div>
        <div class="form-group">
            <label>Link Website</label>
            <input type="text" class="portfolio-link" value="${(item.link || '').replace(/"/g, '&quot;')}" placeholder="http://dunanailhairwash.com">
        </div>
        </div>
    `;
    return div;
}

function collectPortfolioItems() {
    // CRITICAL FIX: Use currentAdminListItems instead of DOM to avoid data loss with pagination
    // Get all items from memory, not just what's visible on current page
    const allItems = currentAdminListItems.portfolio || [];
    const items = [];
    
    // Also collect from DOM to get updated values from currently visible items
    const containers = document.querySelectorAll('#portfolio-list .editable-item');
    const visibleIndices = new Map(); // Track which items are visible and their updated values
    
    containers.forEach(container => {
        const dataIndex = parseInt(container.getAttribute('data-index'));
        if (isNaN(dataIndex)) return;
        
        const imageEl = container.querySelector('.portfolio-image');
        const slugEl = container.querySelector('.portfolio-category-slug');
        const categoryEl = container.querySelector('.portfolio-category');
        const titleEl = container.querySelector('.portfolio-title');
        const descEl = container.querySelector('.portfolio-description');
        const linkEl = container.querySelector('.portfolio-link');
        
        if (imageEl && categoryEl && titleEl && descEl && linkEl) {
            const categorySlug = (slugEl?.value || allItems[dataIndex]?.categorySlug || 'other').trim();
            const category =
                categoryEl.value.trim() ||
                PORTFOLIO_CATEGORY_VI[categorySlug] ||
                categorySlug;
            visibleIndices.set(dataIndex, {
                image: imageEl.value.trim(),
                category,
                categorySlug,
                title: titleEl.value.trim(),
                description: descEl.value.trim(),
                link: linkEl.value.trim()
            });
        }
    });
    
    // Merge: use updated values from visible items, keep original values for non-visible items
    for (let i = 0; i < allItems.length; i++) {
        if (visibleIndices.has(i)) {
            // Use updated value from DOM
            items.push(visibleIndices.get(i));
        } else {
            // Keep original value from memory
            items.push({
                image: allItems[i].image || '',
                category: allItems[i].category || '',
                categorySlug: allItems[i].categorySlug || '',
                title: allItems[i].title || '',
                description: allItems[i].description || '',
                link: allItems[i].link || ''
            });
        }
    }
    
    return items;
}

async function addPortfolio() {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để thêm bản ghi gốc.','warning');return;}
    let data;
    try {data=structuredClone(await loadWebsiteData(false,{strict:true}));}catch(error){showNotification(error.message,'error');return;}
    if (!data.portfolio) data.portfolio = getDefaultData().portfolio;
    if (!data.portfolio.items) data.portfolio.items = [];
    
    data.portfolio.items.push({
        image: '/img/customer/default.png',
        category: PORTFOLIO_CATEGORY_VI.spa,
        categorySlug: 'spa',
        title: 'Dự Án Mới',
        description: 'Mô tả dự án',
        link: ''
    });
    
    const result=await saveWebsiteData(data);
    if(!result?.success){showNotification(result?.message || 'Không thể thêm mới.','error');return;}
    currentAdminListItems.portfolio = data.portfolio.items;
    currentAdminListPage.portfolio = data.portfolio.items.length;
    renderPortfolioList(data.portfolio.items);
}

async function deletePortfolio(index) {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để xóa bản ghi gốc.','warning');return;}
    const expected = JSON.stringify(getAdminDataCache()?.portfolio?.items?.[index] ?? null);
    const item = currentAdminListItems.portfolio?.[index];
    const itemTitle = item?.title || `Dự án ${index + 1}`;
    
    if (!confirm(`Bạn có chắc muốn xóa "${itemTitle}"?\n\nHành động này không thể hoàn tác.`)) {
        return;
    }
    
    try {
        const data = structuredClone(await loadWebsiteData(false,{strict:true}));
        if(expected==='null' || JSON.stringify(data.portfolio?.items?.[index] ?? null)!==expected){showNotification('Danh sách đã thay đổi. Hãy tải lại trước khi xóa.','warning');return;}
        if (data.portfolio && data.portfolio.items) {
            data.portfolio.items.splice(index, 1);
            const result = await saveWebsiteData(data);
            
            if (result.success) {
                showNotification(`Đã xóa "${itemTitle}" thành công.`, 'success');
                const portfolioCount = data.portfolio.items.length;
                if (!portfolioCount) {
                    currentAdminListPage.portfolio = 0;
                } else if (currentAdminListPage.portfolio > portfolioCount) {
                    currentAdminListPage.portfolio = portfolioCount;
                }
                currentAdminListItems.portfolio = data.portfolio.items;
                renderPortfolioList(data.portfolio.items);
            } else {
                showNotification('Không thể xóa dự án. Vui lòng thử lại.', 'error');
            }
        }
    } catch (error) {
        console.error('Error deleting portfolio:', error);
        showNotification('Đã xảy ra lỗi khi xóa dự án: ' + error.message, 'error');
    }
}

// ========================================
// TESTIMONIALS MANAGEMENT
// ========================================

function renderTestimonialsList(testimonials) {
    const container = document.getElementById('testimonials-list');
    if (!container) return;
    
    currentAdminListItems.testimonials = testimonials || [];
    if (currentAdminListPage.testimonials == null) currentAdminListPage.testimonials = 0;
    
    renderAdminListWithTabs('testimonials', testimonials, container, createTestimonialItem, 'testimonials-tabs');
}

function createTestimonialItem(item, index) {
    const div = document.createElement('div');
    div.className = 'editable-item';
    div.setAttribute('data-index', index);
    div.innerHTML = `
        <div class="item-header">
            <h4>Đánh Giá ${index + 1}</h4>
            <button type="button" class="btn-delete" onclick="deleteTestimonial(${index})" title="Xóa đánh giá">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="item-content">
        <div class="form-group">
            <label>Nội Dung Đánh Giá</label>
            <textarea class="testimonial-text" rows="4" placeholder="Doanh số cửa hàng tăng...">${(item.text || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
        </div>
        <div class="form-group">
            <label>Tên Khách Hàng</label>
            <input type="text" class="testimonial-author" value="${(item.author || '').replace(/"/g, '&quot;')}" placeholder="chị Ngân">
        </div>
        <div class="form-group">
            <label>Chức Danh</label>
            <input type="text" class="testimonial-role" value="${(item.role || '').replace(/"/g, '&quot;')}" placeholder="Chủ tiệm nail">
        </div>
        <div class="form-group form-group--media-field">
            <label>URL Ảnh Đại Diện</label>
            ${buildAdminMediaFieldHtml({
                variant: 'testimonial-avatar',
                inputClass: 'testimonial-avatar',
                value: item.avatar || '',
                placeholder: 'https://res.cloudinary.com/...',
                uploadTarget: 'testimonial-avatar',
            })}
        </div>
        </div>
    `;
    return div;
}

function collectTestimonialsItems() {
    // CRITICAL FIX: Use currentAdminListItems instead of DOM to avoid data loss with pagination
    const allItems = currentAdminListItems.testimonials || [];
    const items = [];
    
    const containers = document.querySelectorAll('#testimonials-list .editable-item');
    const visibleIndices = new Map();
    
    containers.forEach(container => {
        const dataIndex = parseInt(container.getAttribute('data-index'));
        if (isNaN(dataIndex)) return;
        
        const textEl = container.querySelector('.testimonial-text');
        const authorEl = container.querySelector('.testimonial-author');
        const roleEl = container.querySelector('.testimonial-role');
        const avatarEl = container.querySelector('.testimonial-avatar');
        
        if (textEl && authorEl && roleEl && avatarEl) {
            visibleIndices.set(dataIndex, {
                text: textEl.value.trim(),
                author: authorEl.value.trim(),
                role: roleEl.value.trim(),
                avatar: avatarEl.value.trim()
            });
        }
    });
    
    // Merge: use updated values from visible items, keep original values for non-visible items
    for (let i = 0; i < allItems.length; i++) {
        if (visibleIndices.has(i)) {
            items.push(visibleIndices.get(i));
        } else {
            items.push({
                text: allItems[i].text || '',
                author: allItems[i].author || '',
                role: allItems[i].role || '',
                avatar: allItems[i].avatar || ''
            });
        }
    }
    
    return items;
}

async function addTestimonial() {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để thêm bản ghi gốc.','warning');return;}
    let data;
    try {data=structuredClone(await loadWebsiteData(false,{strict:true}));}catch(error){showNotification(error.message,'error');return;}
    if (!data.testimonials) data.testimonials = getDefaultData().testimonials;
    if (!data.testimonials.items) data.testimonials.items = [];
    
    data.testimonials.items.push({
        text: 'Đánh giá mới',
        author: 'Khách Hàng',
        role: 'Chức danh',
        avatar: '/img/customer/default.png'
    });
    
    const result=await saveWebsiteData(data);
    if(!result?.success){showNotification(result?.message || 'Không thể thêm mới.','error');return;}
    currentAdminListItems.testimonials = data.testimonials.items;
    currentAdminListPage.testimonials = data.testimonials.items.length;
    renderTestimonialsList(data.testimonials.items);
}

async function deleteTestimonial(index) {
    if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để xóa bản ghi gốc.','warning');return;}
    const expected = JSON.stringify(getAdminDataCache()?.testimonials?.items?.[index] ?? null);
    const item = currentAdminListItems.testimonials?.[index];
    const itemAuthor = item?.author || `Đánh giá ${index + 1}`;
    
    if (!confirm(`Bạn có chắc muốn xóa đánh giá của "${itemAuthor}"?\n\nHành động này không thể hoàn tác.`)) {
        return;
    }
    
    try {
        const data = structuredClone(await loadWebsiteData(false,{strict:true}));
        if(expected==='null' || JSON.stringify(data.testimonials?.items?.[index] ?? null)!==expected){showNotification('Danh sách đã thay đổi. Hãy tải lại trước khi xóa.','warning');return;}
        if (data.testimonials && data.testimonials.items) {
            data.testimonials.items.splice(index, 1);
            const result = await saveWebsiteData(data);
            
            if (result.success) {
                showNotification(`Đã xóa đánh giá của "${itemAuthor}" thành công.`, 'success');
                if (currentAdminListPage.testimonials > data.testimonials.items.length) {
                    currentAdminListPage.testimonials = Math.max(1, data.testimonials.items.length);
                }
                currentAdminListItems.testimonials = data.testimonials.items;
                renderTestimonialsList(data.testimonials.items);
            } else {
                showNotification('Không thể xóa đánh giá. Vui lòng thử lại.', 'error');
            }
        }
    } catch (error) {
        console.error('Error deleting testimonial:', error);
        showNotification('Đã xảy ra lỗi khi xóa đánh giá: ' + error.message, 'error');
    }
}

// ========================================
// ADMIN LIST TABS
// ========================================

function getAdminListTabBarPage(listType, activeTab, itemCount) {
    const totalTabPages = Math.max(1, Math.ceil(itemCount / ADMIN_LIST_TABS_PER_PAGE));
    let tabBarPage = currentAdminListTabBarPage[listType] || 1;
    tabBarPage = Math.min(Math.max(1, tabBarPage), totalTabPages);

    const pageStart = (tabBarPage - 1) * ADMIN_LIST_TABS_PER_PAGE + 1;
    const pageEnd = tabBarPage * ADMIN_LIST_TABS_PER_PAGE;
    if (activeTab > 0 && (activeTab < pageStart || activeTab > pageEnd)) {
        tabBarPage = Math.ceil(activeTab / ADMIN_LIST_TABS_PER_PAGE) || 1;
    }

    currentAdminListTabBarPage[listType] = tabBarPage;
    return tabBarPage;
}

function renderAdminListTabPagination(listType, tabBarPage, totalTabPages, totalItems, activeTab) {
    const prefix = ADMIN_TAB_PREFIX[listType] || 'Mục';
    const prevDisabled = activeTab <= 1 ? ' disabled' : '';
    const nextDisabled = activeTab >= totalItems ? ' disabled' : '';
    const info =
        activeTab > 0
            ? `${prefix} <strong>${activeTab}</strong> / ${totalItems}`
            : `Chưa chọn / ${totalItems}`;

    let html = '<div class="admin-list-tabs-pagination__nav">';
    html += `<button type="button" class="admin-pagination-btn admin-list-tabs-pagination__arrow"${prevDisabled} onclick="changeAdminListItemStep('${listType}', -1)" title="Mục trước"><i class="fas fa-chevron-left"></i></button>`;
    html += `<span class="admin-list-tabs-pagination__info">${info}</span>`;
    html += `<button type="button" class="admin-pagination-btn admin-list-tabs-pagination__arrow"${nextDisabled} onclick="changeAdminListItemStep('${listType}', 1)" title="Mục sau"><i class="fas fa-chevron-right"></i></button>`;
    html += '</div>';

    if (totalTabPages <= 1) return html;

    html += '<div class="admin-list-tabs-pagination__pages">';
    html += `<button type="button" class="admin-pagination-btn admin-list-tabs-pagination__arrow"${tabBarPage <= 1 ? ' disabled' : ''} onclick="changeAdminListTabBarPage('${listType}', ${tabBarPage - 1})"><i class="fas fa-angle-double-left"></i></button>`;

    for (let p = 1; p <= totalTabPages; p += 1) {
        if (p === 1 || p === totalTabPages || Math.abs(p - tabBarPage) <= 1) {
            html += `<button type="button" class="admin-pagination-btn${p === tabBarPage ? ' active' : ''}" onclick="changeAdminListTabBarPage('${listType}', ${p})">${p}</button>`;
        } else if (p === tabBarPage - 2 || p === tabBarPage + 2) {
            html += '<span class="admin-pagination-dots">…</span>';
        }
    }

    html += `<button type="button" class="admin-pagination-btn admin-list-tabs-pagination__arrow"${tabBarPage >= totalTabPages ? ' disabled' : ''} onclick="changeAdminListTabBarPage('${listType}', ${tabBarPage + 1})"><i class="fas fa-angle-double-right"></i></button>`;
    html += '</div>';

    return html;
}

const nasaniListStates = Object.create(null);
const nasaniListTypes = new Set(['services','benefits','portfolio','testimonials']);
function renderNasaniContentList(listType,items,container,createItemFn,tabsId){
    currentAdminListItems[listType]=items;
    const active=Math.min(items.length,Math.max(0,currentAdminListPage[listType]||0));
    currentAdminListPage[listType]=active;
    let host=document.getElementById(tabsId);
    if(!host){host=document.createElement('div');host.id=tabsId;container.parentNode.insertBefore(host,container);}
    const oldPager=document.getElementById(`${tabsId}-pagination`);if(oldPager)oldPager.remove();
    const state=nasaniListStates[listType] ||= {query:'',page:1,limit:10};
    const add={services:addService,benefits:addBenefit,portfolio:addPortfolio,testimonials:addTestimonial}[listType];
    const del={services:deleteService,benefits:deleteBenefit,portfolio:deletePortfolio,testimonials:deleteTestimonial}[listType];
    // The base data uses index-aligned translations; changes to the base list remain available in VI only.
    const guard=async(fn)=>{
      if(getEditingLocale()!=='vi'){showNotification('Chuyển về Tiếng Việt để thêm hoặc xóa bản ghi gốc.','warning');return;}
      if(!confirm('Thao tác sẽ cập nhật danh sách máy chủ. Hãy lưu các chỉnh sửa hiện tại trước khi tiếp tục. Tiếp tục?'))return;
      await fn();
    };
    renderNasaniRecordList(host,items,state,{active,onAdd:()=>guard(add),onDelete:index=>guard(()=>del(index)),onEdit:index=>{
        syncAdminListFromDom(listType);currentAdminListPage[listType]=index;rerenderAdminList(listType);container.scrollIntoView({block:'nearest',behavior:'auto'});
    }});
    container.replaceChildren();
    if(!active){const p=document.createElement('p');p.className='admin-empty-msg';p.textContent='Chọn một mục trong bảng để chỉnh sửa.';container.append(p);return;}
    const close=document.createElement('button');close.type='button';close.className='nas-btn nas-delete nas-back-list';close.textContent='← Quay lại danh sách';close.onclick=()=>{syncAdminListFromDom(listType);currentAdminListPage[listType]=0;rerenderAdminList(listType);host.scrollIntoView({block:'nearest'});};container.append(close);
    container.append(createItemFn(items[active-1],active-1));initAdminImagePreviews(container);
}

function renderAdminListWithTabs(listType, items, container, createItemFn, tabsId) {
    if(nasaniListTypes.has(listType)){renderNasaniContentList(listType,Array.isArray(items)?items:[],container,createItemFn,tabsId);return;}
    if (!items || !Array.isArray(items)) items = [];

    currentAdminListItems[listType] = items;

    let activeTab = currentAdminListPage[listType];
    if (activeTab == null) activeTab = 0;
    if (activeTab > 0 && activeTab > items.length) activeTab = Math.max(1, items.length);
    if (items.length === 0) activeTab = 0;
    currentAdminListPage[listType] = activeTab;

    const needsTabPagination = items.length > ADMIN_LIST_TABS_PER_PAGE;
    const totalTabPages = Math.max(1, Math.ceil(items.length / ADMIN_LIST_TABS_PER_PAGE));
    const tabBarPage = needsTabPagination
        ? getAdminListTabBarPage(listType, activeTab, items.length)
        : 1;
    const tabStart = needsTabPagination ? (tabBarPage - 1) * ADMIN_LIST_TABS_PER_PAGE : 0;
    const tabEnd = needsTabPagination ? Math.min(tabBarPage * ADMIN_LIST_TABS_PER_PAGE, items.length) : items.length;

    let tabsEl = document.getElementById(tabsId);
    if (!tabsEl && container?.parentNode) {
        tabsEl = document.createElement('div');
        tabsEl.id = tabsId;
        tabsEl.className = 'admin-item-tabs';
        container.parentNode.insertBefore(tabsEl, container);
    }

    let paginationEl = document.getElementById(`${tabsId}-pagination`);
    if (!paginationEl && tabsEl?.parentNode) {
        paginationEl = document.createElement('div');
        paginationEl.id = `${tabsId}-pagination`;
        paginationEl.className = 'admin-list-tabs-pagination';
        tabsEl.parentNode.insertBefore(paginationEl, tabsEl.nextSibling);
    }

    if (tabsEl) {
        let tabsHtml = '';
        for (let index = tabStart; index < tabEnd; index += 1) {
            const item = items[index];
            const tabIndex = index + 1;
            const label = getAdminTabLabel(listType, item, index);
            const active = tabIndex === activeTab && activeTab > 0 ? ' active' : '';
            tabsHtml += `<button type="button" class="admin-item-tab${active}" onclick="changeAdminListPage('${listType}', ${tabIndex})">${label}</button>`;
        }
        tabsEl.innerHTML = tabsHtml;
        tabsEl.style.display = items.length ? 'flex' : 'none';
        tabsEl.classList.toggle('admin-item-tabs--paginated', needsTabPagination);
    }

    if (paginationEl) {
        if (!needsTabPagination || !items.length) {
            paginationEl.innerHTML = '';
            paginationEl.hidden = true;
        } else {
            paginationEl.hidden = false;
            paginationEl.innerHTML = renderAdminListTabPagination(
                listType,
                tabBarPage,
                totalTabPages,
                items.length,
                activeTab
            );
        }
    }

    container.innerHTML = '';
    if (!items.length) {
        container.innerHTML = '<p class="admin-empty-msg">Chưa có mục nào. Nhấn "Thêm" để tạo mục đầu tiên.</p>';
        return;
    }

    if (!activeTab) {
        container.innerHTML =
            '<p class="admin-empty-msg admin-list-pick-msg">Chọn một mục ở danh sách phía trên để chỉnh sửa.</p>';
        return;
    }

    const activeIndex = activeTab - 1;
    container.appendChild(createItemFn(items[activeIndex], activeIndex));
    initAdminImagePreviews(container);
}

function rerenderAdminList(listType) {
    const items = currentAdminListItems[listType] || [];
    let container;
    let createFn;
    let tabsId;

    switch (listType) {
        case 'services':
            container = document.getElementById('services-list');
            createFn = createServiceItem;
            tabsId = 'services-tabs';
            break;
        case 'benefits':
            container = document.getElementById('benefits-list');
            createFn = createBenefitItem;
            tabsId = 'benefits-tabs';
            break;
        case 'portfolio':
            container = document.getElementById('portfolio-list');
            createFn = createPortfolioItem;
            tabsId = 'portfolio-tabs';
            break;
        case 'testimonials':
            container = document.getElementById('testimonials-list');
            createFn = createTestimonialItem;
            tabsId = 'testimonials-tabs';
            break;
        case 'footer-socials':
            container = document.getElementById('footer-socials-list');
            createFn = createFooterSocialItem;
            tabsId = 'footer-socials-tabs';
            break;
        default:
            return;
    }

    if (!container) return;
    renderAdminListWithTabs(listType, items, container, createFn, tabsId);
}

/**
 * Đổi tab của danh sách (Dịch Vụ / Ưu Điểm / Dự Án / Đánh Giá / MXH).
 *
 * Hỗ trợ "toggle hai chiều": click tab đang active sẽ thu gọn lại
 * về trạng thái danh sách (tab 0) thay vì giữ nguyên nội dung đang mở.
 */
function changeAdminListPage(listType, tabIndex) {
    syncAdminListFromDom(listType);

    const nextIndex = Number(tabIndex) || 0;
    const isSameTab = currentAdminListPage[listType] === nextIndex && nextIndex > 0;
    const targetIndex = isSameTab ? 0 : nextIndex;

    currentAdminListPage[listType] = targetIndex;
    const items = currentAdminListItems[listType] || [];
    if (targetIndex > 0 && items.length > ADMIN_LIST_TABS_PER_PAGE) {
        currentAdminListTabBarPage[listType] = Math.ceil(targetIndex / ADMIN_LIST_TABS_PER_PAGE) || 1;
    }
    rerenderAdminList(listType);
}

function changeAdminListTabBarPage(listType, page) {
    syncAdminListFromDom(listType);
    const items = currentAdminListItems[listType] || [];
    const totalTabPages = Math.max(1, Math.ceil(items.length / ADMIN_LIST_TABS_PER_PAGE));
    const tabBarPage = Math.min(Math.max(1, page), totalTabPages);
    currentAdminListTabBarPage[listType] = tabBarPage;

    const activeTab = currentAdminListPage[listType] || 0;
    const pageStart = (tabBarPage - 1) * ADMIN_LIST_TABS_PER_PAGE + 1;
    const pageEnd = tabBarPage * ADMIN_LIST_TABS_PER_PAGE;
    if (activeTab > 0 && (activeTab < pageStart || activeTab > pageEnd)) {
        currentAdminListPage[listType] = pageStart;
    }

    rerenderAdminList(listType);
}

function changeAdminListItemStep(listType, delta) {
    syncAdminListFromDom(listType);
    const items = currentAdminListItems[listType] || [];
    if (!items.length) return;

    const current = currentAdminListPage[listType] || 0;
    const next = Math.min(Math.max(0, current + delta), items.length);
    currentAdminListPage[listType] = next;
    if (items.length > ADMIN_LIST_TABS_PER_PAGE) {
        currentAdminListTabBarPage[listType] = Math.ceil(next / ADMIN_LIST_TABS_PER_PAGE) || 1;
    }
    rerenderAdminList(listType);
}

let stickySaveObservers = [];
let stickyResizeBound = false;
let stickyResizeTimer = null;

function updateAdminHeaderOffset() {
    const adminHeader = document.querySelector('.admin-header');
    const height = adminHeader?.offsetHeight || 72;
    document.documentElement.style.setProperty('--admin-header-offset', `${height}px`);
    return height;
}

function onStickyLayoutChange() {
    updateAdminHeaderOffset();
    if (stickyResizeTimer) clearTimeout(stickyResizeTimer);
    stickyResizeTimer = setTimeout(() => initStickySaveButtons(), 80);
}

function initStickySaveButtons() {
    // Đã tắt sticky save buttons - giữ chức năng no-op để không phá các chỗ gọi.
    stickySaveObservers.forEach((o) => o.disconnect());
    stickySaveObservers = [];
    document.querySelectorAll('.section-header.is-stuck').forEach((el) => el.classList.remove('is-stuck'));
}

// ========================================
// NOTIFICATION
// ========================================

let notificationTimer;
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    if (!notification) {
        // Create notification element if it doesn't exist
        const newNotification = document.createElement('div');
        newNotification.id = 'notification';
        newNotification.className = `notification notification-${type}`;
        document.body.appendChild(newNotification);
        return showNotification(message, type);
    }
    
    notification.textContent = message;
    notification.setAttribute('role',type==='error'?'alert':'status');
    notification.className = `notification notification-${type} show`;
    
    // Auto-hide after delay
    const delay = type === 'error' ? 6000 : type === 'warning' ? 5000 : 3000;
    clearTimeout(notificationTimer);
    notificationTimer=setTimeout(() => {
        if (notification) notification.classList.remove('show');
    }, delay);
}

// ========================================
// CLOUDINARY UPLOAD
// ========================================

async function getCloudinaryConfig() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/cloudinary-sign`, {
            headers: {
                'Accept': 'application/json'
            }
        });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const result = await response.json();
        if (!result.success) {
            throw new Error(result.error || 'Cloudinary sign error');
        }
        return result;
    } catch (e) {
        console.error('Không lấy được cấu hình Cloudinary từ server:', e);
        alert('Không lấy được cấu hình Cloudinary từ server. Vui lòng kiểm tra lại cấu hình trên hosting.');
        return null;
    }
}

function ensureMediaPickerReady() {
    initMediaPicker({
        loadWebsiteData,
        saveWebsiteData,
        showNotification,
        renderMediaLibrary,
        getCloudinaryConfig,
    });
}

async function openCloudinaryUpload(buttonEl, target, onUploaded, options = {}) {
    ensureMediaPickerReady();
    return openMediaPicker({ buttonEl, target, onSelect: onUploaded, ...options });
}

function openMediaLibraryUpload(kind = 'image') {
    ensureMediaPickerReady();
    return openMediaPicker({ mode: 'upload', uploadKind: kind === 'video' ? 'video' : 'image' });
}

// ========================================
// FOOTER SOCIALS MANAGEMENT
// ========================================

function createFooterSocialItem(item, index) {
    const div = document.createElement('div');
    div.className = 'editable-item vip-social-item nas-social-card';
    const normalized=normalizeSocialItem(item);
    div.innerHTML = `<div class="item-header"><h4>Mạng xã hội ${index+1}</h4><button type="button" class="btn-delete" aria-label="Xóa mạng xã hội">Xóa</button></div>
      <div class="nas-social-fields"><label>Loại kênh<select class="footer-social-type"></select></label><label>Tên hiển thị<input class="footer-social-label" type="text"></label></div>
      <label class="nas-social-url">Đường dẫn<input class="footer-social-url" type="url" placeholder="https://..."></label>
      <div class="social-bar-icon-row"><div class="social-bar-icon-preview" data-role="footer-preview"></div><div class="social-bar-icon-actions"><label>Ảnh tùy chỉnh (không bắt buộc)<input class="footer-social-icon" type="text" placeholder="URL ảnh"></label><button type="button" class="btn-add footer-social-pick-image">Chọn ảnh</button></div></div>
      <div class="nas-social-checks"><label><input type="checkbox" class="footer-social-enabled"> Hiển thị</label><label><input type="checkbox" class="footer-social-newtab"> Mở tab mới</label></div>`;
    const q=sel=>div.querySelector(sel),type=q('.footer-social-type'),label=q('.footer-social-label'),icon=q('.footer-social-icon');
    for(const [value,name] of Object.entries(SOCIAL_TYPES)){const option=document.createElement('option');option.value=value;option.textContent=name;type.append(option);}
    type.value=normalized.type;label.value=item.label||normalized.label;q('.footer-social-url').value=item.url||'';icon.value=normalized.image;
    q('.footer-social-enabled').checked=normalized.enabled;q('.footer-social-newtab').checked=normalized.openNewTab;
    const preview=()=>{const box=q('[data-role="footer-preview"]');box.replaceChildren();const url=safeImageUrl(icon.value);if(url){const img=document.createElement('img');img.src=url;img.alt='';box.append(img);}else{const span=document.createElement('span');span.textContent=SOCIAL_TYPES[type.value].slice(0,2).toUpperCase();box.append(span);}};
    icon.addEventListener('input',preview);type.addEventListener('change',()=>{label.value=SOCIAL_TYPES[type.value];preview();});preview();
    q('.btn-delete').onclick=()=>deleteFooterSocial(index);
    q('.footer-social-pick-image').onclick=e=>openCloudinaryUpload(e.currentTarget,null,url=>{if(url){icon.value=url;preview();}});
    return div;
}
function renderFooterSocialsList(socials) {
    const container=document.getElementById('footer-socials-list');if(!container)return;
    document.getElementById('footer-socials-tabs')?.remove();
    const items=Array.isArray(socials)?socials:[];container.replaceChildren();
    if(!items.length){const p=document.createElement('p');p.className='admin-empty-msg';p.textContent='Chưa có mục nào. Nhấn Thêm để tạo mục đầu tiên.';container.append(p);}
    items.forEach((item,i)=>container.append(createFooterSocialItem(item,i)));
}
function collectFooterSocialsItems(){return Array.from(document.querySelectorAll('#footer-socials-list .editable-item'),row=>({type:row.querySelector('.footer-social-type').value,label:row.querySelector('.footer-social-label').value.trim(),url:row.querySelector('.footer-social-url').value.trim(),image:row.querySelector('.footer-social-icon').value.trim(),enabled:row.querySelector('.footer-social-enabled').checked,openNewTab:row.querySelector('.footer-social-newtab').checked}));}
function addFooterSocial(){const items=collectFooterSocialsItems();items.push({type:'facebook',label:'Facebook',url:'',image:'',enabled:true,openNewTab:true});renderFooterSocialsList(items);document.querySelector('#footer-socials-list .editable-item:last-child .footer-social-url')?.focus();}
function deleteFooterSocial(index){if(!confirm('Xóa kênh này khỏi danh sách? Nhấn Lưu để áp dụng.'))return;const items=collectFooterSocialsItems();items.splice(index,1);renderFooterSocialsList(items);}
export function refreshAdminAvatarPreview(){const box=document.getElementById('admin-avatar-preview');if(!box)return;box.replaceChildren();const url=safeImageUrl(document.getElementById('admin-avatar')?.value);if(url){const img=document.createElement('img');img.src=url;img.alt='Ảnh đại diện';box.append(img);}else box.textContent='AD';}

// ========================================
// MEDIA LIBRARY MANAGEMENT
// ========================================

const mediaLibraryState = { filter: 'image', page: 1, pageSize: 10, query: '', sort: 'newest', view: 'grid' };
let mediaLibraryCache = [];

function getMediaItemKind(item) {
    const rt = (item?.resourceType || '').toLowerCase();
    if (rt === 'video' || rt === 'audio') return 'video';
    if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(item?.url || '')) return 'video';
    return 'image';
}

function mediaTitle(item) {
    return item.title || item.originalFilename || item.publicId?.split('/').pop() || (item.url || '').split('?')[0].split('/').pop() || 'Tài nguyên';
}
function getFilteredMedia() {
    const q = normalizeSearch(mediaLibraryState.query);
    const items = mediaLibraryCache.filter(item => getMediaItemKind(item) === mediaLibraryState.filter && (!q || normalizeSearch([mediaTitle(item),item.publicId,item.url].join(' ')).includes(q)));
    if (mediaLibraryState.sort === 'name') return items.sort((a,b)=>mediaTitle(a).localeCompare(mediaTitle(b),'vi'));
    const date = item => Date.parse(item.createdAt || '') || 0;
    return items.sort((a,b)=>mediaLibraryState.sort === 'oldest' ? date(a)-date(b) : date(b)-date(a));
}
function mediaSafeUrl(value) {
    if(typeof value!=='string'||!value.trim())return '';
    try { const u = new URL(value, window.location.href); return ['http:','https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
}
function makeMediaNode(tag, className, text) {
    const node = document.createElement(tag); if(className) node.className = className; if(text != null) node.textContent = text; return node;
}
function setMediaLibraryFilter(filter) {
    mediaLibraryState.filter = filter === 'video' ? 'video' : 'image';
    mediaLibraryState.page = 1;
    document.querySelectorAll('.media-library-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.filter === mediaLibraryState.filter);
    });
    renderMediaLibrary(mediaLibraryCache);
}

function setMediaLibraryPage(page) {
    const filtered = getFilteredMedia();
    const totalPages = Math.max(1, Math.ceil(filtered.length / mediaLibraryState.pageSize));
    mediaLibraryState.page = Math.min(Math.max(1, page), totalPages);
    renderMediaLibrary(mediaLibraryCache);
}

function renderMediaLibraryPagination(totalItems) {
    renderNasaniPagination(document.getElementById('media-library-pagination'),totalItems,mediaLibraryState.page,mediaLibraryState.pageSize,setMediaLibraryPage,size=>{mediaLibraryState.pageSize=pageSize(size);setMediaLibraryPage(1);});
}

function initMediaLibraryToolbar() {
    const bind = (id,event,fn) => { const el=document.getElementById(id); if(!el || el.dataset.bound === '1') return; el.dataset.bound='1'; el.addEventListener(event,fn); };
    document.querySelectorAll('.media-library-tab').forEach(btn => {
        if(btn.dataset.bound === '1') return; btn.dataset.bound='1';
        btn.addEventListener('click',()=>setMediaLibraryFilter(btn.dataset.filter));
    });
    bind('v3-media-search','input',e=>{mediaLibraryState.query=e.target.value;mediaLibraryState.page=1;renderMediaLibrary(mediaLibraryCache);});
    bind('v3-media-clear','click',()=>{const input=document.getElementById('v3-media-search');if(input)input.value='';const sort=document.getElementById('v3-media-sort');if(sort)sort.value='newest';mediaLibraryState.sort='newest';mediaLibraryState.query='';mediaLibraryState.page=1;renderMediaLibrary(mediaLibraryCache);});
    bind('v3-media-sort','change',e=>{mediaLibraryState.sort=e.target.value;mediaLibraryState.page=1;renderMediaLibrary(mediaLibraryCache);});
    ['grid','list'].forEach(view=>bind(`v3-media-${view}`,'click',()=>{mediaLibraryState.view=view;renderMediaLibrary(mediaLibraryCache);}));
    bind('v3-media-refresh','click',async e=>{ const btn=e.currentTarget;btn.disabled=true;try {const data=await loadWebsiteData(true,{strict:true});renderMediaLibrary(data.mediaLibrary || []);showNotification('Đã tải lại thư viện.','success');} catch(err){showNotification(err.message,'error');}finally{btn.disabled=false;} });
}

// Generate optimized thumbnail URL for Cloudinary images
function getThumbnailUrl(url, width = 300) {
    if (!url) return url;
    
    // Check if it's a Cloudinary URL
    if (/^https:\/\/res\.cloudinary\.com\//i.test(url)) {
        // Insert transformation before file extension
        const urlParts = url.split('/upload/');
        if (urlParts.length === 2) {
            return `${urlParts[0]}/upload/w_${width},h_${width},c_fit,f_auto,q_auto/${urlParts[1]}`;
        }
    }
    
    // For non-Cloudinary URLs, return original
    return url;
}

function renderMediaLibrary(mediaItems) {
    const container = document.getElementById('media-library-list');
    if (!container) return;
    mediaLibraryCache = Array.isArray(mediaItems) ? [...mediaItems] : [];
    const filtered = getFilteredMedia();
    const totalPages = Math.max(1,Math.ceil(filtered.length/mediaLibraryState.pageSize));
    mediaLibraryState.page = Math.min(Math.max(1,mediaLibraryState.page),totalPages);
    const offset=(mediaLibraryState.page-1)*mediaLibraryState.pageSize;
    const pageItems=filtered.slice(offset,offset+mediaLibraryState.pageSize);
    const summary=document.getElementById('media-library-summary');
    if(summary)summary.textContent=`${filtered.length} tài nguyên · ${filtered.length?offset+1:0}–${Math.min(offset+pageItems.length,filtered.length)} đang hiển thị`;
    container.replaceChildren();container.removeAttribute('data-empty-filter');
    container.classList.toggle('v3-media-list',mediaLibraryState.view==='list');
    ['grid','list'].forEach(view=>document.getElementById(`v3-media-${view}`)?.setAttribute('aria-pressed',String(mediaLibraryState.view===view)));
    document.querySelectorAll('.media-library-tab').forEach(btn=>{const on=btn.dataset.filter===mediaLibraryState.filter;btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on));});
    renderMediaLibraryPagination(filtered.length,totalPages);
    if (!pageItems.length) {container.append(makeMediaNode('p','v3-media-empty',mediaLibraryState.query?'Không tìm thấy tài nguyên phù hợp.':'Chưa có tài nguyên thuộc loại này.'));return;}
    for(const item of pageItems) {
        const url=mediaSafeUrl(item.url);const video=getMediaItemKind(item)==='video';const title=mediaTitle(item);
        const card=makeMediaNode('article','v3-media-card');const thumb=makeMediaNode('button','v3-media-thumb');thumb.type='button';thumb.disabled=!url;thumb.setAttribute('aria-label',`Xem ${title}`);thumb.addEventListener('click',()=>previewMedia(url,video?'video':'image'));
        if(video || !url){thumb.append(makeMediaNode('span','',video?'▶ Video':'Không có ảnh'));}
        else {const img=makeMediaNode('img','');img.alt=title;img.loading='lazy';img.decoding='async';img.src=mediaSafeUrl(getThumbnailUrl(url,420)) || url;img.addEventListener('error',()=>{if(!img.dataset.fallback && img.getAttribute('src')!==url){img.dataset.fallback='1';img.src=url;}else img.replaceWith(makeMediaNode('span','','Ảnh không tải được'));});thumb.append(img);}
        const body=makeMediaNode('div','v3-media-body');const name=makeMediaNode('strong','',title);name.title=title;body.append(name);
        const dimensions=item.width && item.height ? ` · ${item.width} × ${item.height}`:'';
        const size=item.bytes>0 ? ` · ${(item.bytes/1024/1024).toFixed(2)} MB`:'';
        body.append(makeMediaNode('small','',`${video?'Video':'Ảnh'}${dimensions}${size}`));
        if(item.createdAt)body.append(makeMediaNode('small','',new Date(item.createdAt).toLocaleDateString('vi-VN')));
        const actions=makeMediaNode('div','v3-media-actions');
        for(const [label,kind,handler] of [['Xem','view',()=>previewMedia(url,video?'video':'image')],['Sao chép','copy',()=>copyMediaUrl(item.url)],['Gỡ','remove',()=>deleteMediaItem(item.url)]]){const b=makeMediaNode('button',`nas-media-action nas-media-action--${kind}`,label);b.type='button';b.title=kind==='remove'?'Gỡ khỏi danh sách (không xóa trên Cloudinary)':kind==='copy'?'Sao chép URL':'Xem tài nguyên';b.setAttribute('aria-label',`${b.title}: ${title}`);b.disabled=!url && kind!=='remove';b.addEventListener('click',handler);actions.append(b);}
        card.append(thumb,body,actions);container.append(card);
    }
}

// Preview media in full size
function previewMedia(url,type='image') {
    url=mediaSafeUrl(url);if(!url)return;
    document.getElementById('media-preview-modal')?.remove();
    const previous=document.activeElement;
    const dialog=makeMediaNode('dialog','v3-media-preview');dialog.id='media-preview-modal';dialog.setAttribute('aria-label','Xem tài nguyên');
    const close=makeMediaNode('button','v3-preview-close','Đóng ×');close.type='button';close.addEventListener('click',()=>dialog.close());
    const isVideo=type==='video'||/\.(mp4|webm|mov|m4v)([?#]|$)/i.test(url)||url.includes('/video/upload/');
    const isAudio=type==='audio'||/\.(mp3|wav|m4a)([?#]|$)/i.test(url);
    const asset=makeMediaNode(isAudio?'audio':isVideo?'video':'img','');asset.src=url;
    if(isVideo||isAudio){asset.controls=true;asset.preload='metadata';}else asset.alt='Ảnh xem trước';
    dialog.append(close,asset);dialog.addEventListener('close',()=>{dialog.remove();previous?.focus?.();},{once:true});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});document.body.append(dialog);dialog.showModal();close.focus();
}

async function copyMediaUrl(url) {
    if (!url) return;
    try {
        await navigator.clipboard.writeText(url);
        showNotification('Đã copy link ảnh vào clipboard.', 'success');
    } catch (e) {
        console.warn('Clipboard API không khả dụng:', e);
        showNotification('Không copy được link. Vui lòng chọn và copy thủ công.', 'warning');
    }
}

async function deleteMediaItem(itemUrl) {
    if (!itemUrl || !confirm('Bạn có chắc muốn xoá mục này khỏi thư viện? (File vẫn còn trên Cloudinary)')) return;
    try {
        const original = await loadWebsiteData(true, { strict: true });
        const data = { ...original, mediaLibrary: [...(original.mediaLibrary || [])] };
        const idx = typeof itemUrl === 'number' ? itemUrl : data.mediaLibrary.findIndex((item) => item.url === itemUrl);
        if (idx < 0 || idx >= data.mediaLibrary.length) {
            showNotification('Không tìm thấy mục cần xóa.', 'warning');
            return;
        }
        data.mediaLibrary.splice(idx, 1);
        const result = await saveWebsiteData(data);
        if (!result?.success) {
            showNotification(result?.message || 'Không lưu được thay đổi thư viện.', 'error');
            return;
        }
        renderMediaLibrary(data.mediaLibrary);
        showNotification('Đã xoá khỏi thư viện.', 'success');
    } catch (e) {
        console.error('Lỗi khi xoá khỏi thư viện:', e);
        showNotification('Không xoá được khỏi thư viện.', 'error');
    }
}

function changeMediaLibraryPage(page) {
    setMediaLibraryPage(page);
}

export function getVerifiedAdminData() { return adminDataVerified ? adminWebsiteDataCache : null; }

export function getAdminDataCache() {
    return adminWebsiteDataCache;
}

export {
    ADMIN_TOKEN,
    ADMIN_SESSION_KEY,
    DEFAULT_ADMIN_CREDENTIALS,
    createSessionSignature,
    getCurrentAdminPassword,
    isAdminAuthenticated,
    initLogin,
    initLogout,
    changeAdminPassword,
    loadWebsiteData,
    saveWebsiteData,
    showNotification,
    notifySaveSuccess,
    initDashboard,
    saveContent,
    addService,
    deleteService,
    addBenefit,
    deleteBenefit,
    addPortfolio,
    deletePortfolio,
    addTestimonial,
    deleteTestimonial,
    addFooterSocial,
    deleteFooterSocial,
    openCloudinaryUpload,
    openMediaLibraryUpload,
    getCloudinaryConfig,
    renderMediaLibrary,
    previewMedia,
    copyMediaUrl,
    deleteMediaItem,
    changeMediaLibraryPage,
    setMediaLibraryFilter,
    changeAdminListPage,
    changeAdminListTabBarPage,
    changeAdminListItemStep,
    redirectToLogin,
    redirectToDashboard,
    refreshBrandIconPreview,
};

export function resetAdminInitGuards() {
    dashboardEvents.abort();dashboardEvents=new AbortController();
    dashboardInitialized = false;
    dashboardFormRevision = null;
    document.getElementById('cms-revision-status')?.remove();
    adminNavigationBound = false;
    adminNavResizeBound = false;
    adminNavOutsideClickBound = false;
    adminNavEscBound = false;
    adminHeaderScrollBound = false;
    brandColorLiveBound = false;
    stickyResizeBound = false;
}

