import { validateRedirects } from '../../../lib/redirectMatch.js';
import { normalizeSocialItem, validateSocialList, safeImageUrl, SOCIAL_TYPES } from '../../../lib/socialLinks.js';
import { renderNasaniPagination, pageSize } from '../components/nasaniPagination.js';
import { filterAdminBlogPosts, normalizeSearch } from '../components/moduleCatalog.js';
/**
 * Admin extensions — Blog, Công ty, Widgets, SEO trang
 */
import {
    getAdminDataCache,
    loadWebsiteData,
    saveWebsiteData,
    adminNavigate,
    showNotification,
    notifySaveSuccess,
} from './adminCore.js';
import { initAdminImagePreviews } from './adminImagePreview.js';
import { openCloudinaryUpload } from './adminCore.js';
import {
    BLOG_CATEGORIES_SECTION_ID,
    BLOG_CATEGORIES_UPDATED_EVENT,
    createBlogCategoryId,
    filterPostsByCategorySlug,
    getBlogCategoryBySlug,
    normalizeBlogPostCategory,
    normalizeCategoryItems,
    normalizeCategorySlug,
    sectionIdToCategorySlug,
} from '../../../lib/blogCategories.js';
import {
    collectDuplicateBlogSlugs,
    findBlogSlugConflict,
    normalizeBlogSlug,
    prepareBlogPostsForSave,
} from '../../../lib/blogSlug.js';
import { formatSiteDate } from '../../i18n/localeConfig.js';
import { getEditableSeoBlog, getEditableSeoHome } from './adminI18n.js';
import { initBlogOnpageSeo, refreshBlogOnpageSeo } from './blogOnpageSeo.js';
import { initHomeOnpageSeo, refreshHomeOnpageSeo } from './homeOnpageSeo.js';
import { SOCIAL_ICONS } from '../../utils/widgets.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, '&#39;');
}

const SOCIAL_BAR_TYPES = Object.entries(SOCIAL_TYPES).map(([value,label])=>({value,label}));

function getSampleBlogPosts() {
    const now = new Date().toISOString().split('T')[0];
    return [
        {
            id: 'post-seo-1',
            slug: 'seo-website-len-top-google-2025',
            title: 'SEO Website 2025: 10 Bước Đưa Từ Khóa Lên Top Google',
            excerpt: 'Hướng dẫn tối ưu SEO on-page, technical SEO và content strategy cho doanh nghiệp Việt Nam muốn tăng traffic organic.',
            content: `<h2>1. Nghiên cứu từ khóa chính xác</h2><p>Sử dụng Google Keyword Planner, Ahrefs hoặc Ubersuggest để tìm từ khóa có lượng tìm kiếm và độ cạnh tranh phù hợp.</p>
<h2>2. Tối ưu Title và Meta Description</h2><p>Title 50-60 ký tự, chứa từ khóa chính ở đầu. Meta description 150-160 ký tự, có CTA rõ ràng.</p>
<h2>3. Cấu trúc heading H1-H3</h2><p>Mỗi trang một H1 duy nhất. Phân cấp nội dung logic giúp Google hiểu chủ đề.</p>
<h2>4. Tốc độ tải trang</h2><p>Core Web Vitals ảnh hưởng trực tiếp thứ hạng. Nén ảnh WebP, lazy load, CDN.</p>
<h2>5. Schema.org và sitemap</h2><p>Khai báo dữ liệu có cấu trúc, submit sitemap lên Google Search Console.</p>`,
            image: '/img/logo.jpg',
            category: 'Tuyển Dụng',
            categorySlug: 'tuyen-dung',
            tags: ['seo', 'google', 'website', 'từ khóa'],
            focusKeyword: 'seo website lên top google',
            metaTitle: 'SEO Website 2025: 10 Bước Lên Top Google | Hướng Dẫn',
            metaDescription: 'Cẩm nang SEO website 2025: nghiên cứu từ khóa, on-page, technical SEO. Giúp doanh nghiệp Việt Nam tăng traffic Google bền vững.',
            author: 'Nguyễn Khánh Duy',
            status: 'published',
            publishedAt: now,
            updatedAt: now,
            readTime: 8,
            views: 0
        },
        {
            id: 'post-mkt-2',
            slug: 'marketing-digital-cho-spa-salon',
            title: 'Marketing Digital Cho Spa & Salon: Thu Hút Khách Từ Google Maps',
            excerpt: 'Chiến lược Local SEO, Google Business Profile và quảng cáo Facebook cho ngành làm đẹp tại Cần Thơ, TP.HCM.',
            content: `<h2>Google Business Profile là bắt buộc</h2><p>Cập nhật địa chỉ, giờ mở cửa, ảnh chất lượng cao và nhận review tích cực.</p>
<h2>Nội dung blog theo từ khóa địa phương</h2><p>Ví dụ: "gội đầu dưỡng sinh Ninh Kiều", "massage body Cần Thơ".</p>
<h2>Ảnh trước/sau và video TikTok</h2><p>Tăng trust signal và thời gian ở lại trang.</p>`,
            image: '/img/logo.jpg',
            category: 'Quảng Cáo',
            categorySlug: 'quang-cao',
            tags: ['spa', 'salon', 'local seo', 'google maps'],
            focusKeyword: 'marketing digital spa salon',
            metaTitle: 'Marketing Digital Spa Salon | Local SEO Google Maps',
            metaDescription: 'Tăng khách spa salon với Local SEO, Google Maps và content marketing. Case study thực tế ngành làm đẹp.',
            author: 'Nguyễn Khánh Duy',
            status: 'published',
            publishedAt: now,
            updatedAt: now,
            readTime: 6,
            views: 0
        },
        {
            id: 'post-web-3',
            slug: 'thiet-ke-website-chuyen-doi-cao',
            title: 'Thiết Kế Website Chuyển Đổi Cao: UX/UI & Landing Page Chuẩn SEO',
            excerpt: 'Nguyên tắc thiết kế website bán hàng: tốc độ, mobile-first, CTA rõ ràng và tích hợp tracking GA4.',
            content: `<h2>Mobile-first không thể thiếu</h2><p>Trên 70% traffic từ điện thoại tại Việt Nam.</p>
<h2>CTA và form liên hệ</h2><p>Hotline nổi, Zalo, form đặt lịch — giảm friction tối đa.</p>
<h2>Tích hợp Analytics</h2><p>GA4 + Search Console để đo lường từ khóa và conversion.</p>`,
            image: '/img/logo.jpg',
            category: 'Tuyển Dụng',
            categorySlug: 'tuyen-dung',
            tags: ['thiết kế website', 'landing page', 'ux'],
            focusKeyword: 'thiết kế website chuyển đổi',
            metaTitle: 'Thiết Kế Website Chuyển Đổi Cao | UX UI SEO',
            metaDescription: 'Bí quyết website chuyển đổi cao: UX/UI, landing page, mobile-first và SEO kỹ thuật cho doanh nghiệp SME.',
            author: 'Nguyễn Khánh Duy',
            status: 'published',
            publishedAt: now,
            updatedAt: now,
            readTime: 7,
            views: 0
        }
    ];
}

function syncBlogCategoryFields(blog) {
    const items = normalizeCategoryItems(blog.categoryItems || blog.categories);
    blog.categoryItems = items;
    blog.categories = items.map((c) => c.label);
    return items;
}

function ensureBlogData(data) {
    if (!data.blog) {
        data.blog = {
            badge: 'Blog',
            title: 'Kiến Thức SEO & Marketing',
            description: 'Bài viết chuyên sâu tối ưu từ khóa Google',
            showOnHome: true,
            categoryItems: normalizeCategoryItems(),
            categories: [],
            posts: [],
        };
    }
    if (!Array.isArray(data.blog.posts)) data.blog.posts = [];
    const cats = syncBlogCategoryFields(data.blog);
    data.blog.posts = data.blog.posts.map((post) => normalizeBlogPostCategory(post, cats));
    return data.blog;
}

function notifyBlogCategoriesUpdated(items) {
    window.dispatchEvent(new CustomEvent(BLOG_CATEGORIES_UPDATED_EVENT, { detail: items }));
}

let editingBlogCategoryId = null;
let blogCategorySearchTerm = '';
let BLOG_CATEGORIES_PER_PAGE = 10;
let blogCategoryPage = 1;

function hideBlogCategoryFormPanel() {
    const panel = document.getElementById('blog-category-form-panel');
    if (panel) panel.hidden = true;
}

function showBlogCategoryFormPanel() {
    const panel = document.getElementById('blog-category-form-panel');
    if (panel) {
        panel.hidden = false;
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function updateBlogCatImagePreview(url) {
    const preview = document.getElementById('blog-cat-image-preview');
    const removeBtn = document.getElementById('blog-cat-remove-image');
    if (!preview) return;
    if (url) {
        preview.innerHTML = `<img src="${escapeAttr(url)}" alt="" class="blog-cat-image-preview__img" loading="lazy" />`;
        if (removeBtn) removeBtn.hidden = false;
    } else {
        preview.innerHTML = `<div class="blog-cat-image-preview__empty"><i class="fas fa-image" aria-hidden="true"></i><span>Chưa chọn</span></div>`;
        if (removeBtn) removeBtn.hidden = true;
    }
}

function resetBlogCategoryForm() {
    editingBlogCategoryId = null;
    const labelEl = document.getElementById('blog-cat-label');
    const slugEl = document.getElementById('blog-cat-slug');
    const imageEl = document.getElementById('blog-cat-image');
    const saveBtn = document.getElementById('blog-cat-save-btn');
    const titleEl = document.getElementById('blog-category-form-title');
    if (labelEl) labelEl.value = '';
    if (slugEl) slugEl.value = '';
    if (imageEl) imageEl.value = '';
    updateBlogCatImagePreview('');
    if (saveBtn) saveBtn.innerHTML = '<i class="fas fa-plus"></i> Thêm danh mục';
    if (titleEl) titleEl.textContent = 'Thêm danh mục mới';
    hideBlogCategoryFormPanel();
}

function fillBlogCategoryForm(item) {
    editingBlogCategoryId = item.id;
    const labelEl = document.getElementById('blog-cat-label');
    const slugEl = document.getElementById('blog-cat-slug');
    const imageEl = document.getElementById('blog-cat-image');
    const saveBtn = document.getElementById('blog-cat-save-btn');
    const titleEl = document.getElementById('blog-category-form-title');
    if (labelEl) labelEl.value = item.label || '';
    if (slugEl) slugEl.value = item.slug || '';
    if (imageEl) imageEl.value = item.image || '';
    updateBlogCatImagePreview(item.image || '');
    if (saveBtn) saveBtn.innerHTML = '<i class="fas fa-save"></i> Cập nhật danh mục';
    if (titleEl) titleEl.textContent = `Sửa: ${item.label || ''}`;
    showBlogCategoryFormPanel();
}

function filterBlogCategoriesForDisplay(items) {
    const q = normalizeSearch(blogCategorySearchTerm);
    if (!q) return items;
    return items.filter(
        (cat) =>
            normalizeSearch([cat.label,cat.slug,cat.description].join(' ')).includes(q)
    );
}

function renderBlogCategoryThumb(image) {
    if (image) {
        return `<img src="${escapeAttr(image)}" alt="" class="blog-cat-thumb__img" loading="lazy" />`;
    }
    return `<span class="blog-cat-thumb__empty"><i class="fas fa-image"></i><small>Chưa có</small></span>`;
}

function renderBlogCategoryPagination(totalItems, page) {
    renderNasaniPagination(document.getElementById('blog-category-pagination'),totalItems,page,BLOG_CATEGORIES_PER_PAGE,changeBlogCategoryPage,size=>{BLOG_CATEGORIES_PER_PAGE=pageSize(size);changeBlogCategoryPage(1);});
}

function changeBlogCategoryPage(page) {
    const items = getAdminDataCache()?.blog?.categoryItems || [];
    const visibleItems = filterBlogCategoriesForDisplay(items);
    const totalPages = Math.max(1, Math.ceil(visibleItems.length / BLOG_CATEGORIES_PER_PAGE));
    blogCategoryPage = Math.min(Math.max(1, page), totalPages);
    renderBlogCategoryTable(items);
}

function renderBlogCategoryTable(items) {
    const tbody = document.getElementById('blog-category-tbody');
    if (!tbody) return;

    const visibleItems = filterBlogCategoriesForDisplay(items);
    const totalItems = visibleItems.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / BLOG_CATEGORIES_PER_PAGE));
    if (blogCategoryPage > totalPages) blogCategoryPage = totalPages;
    if (blogCategoryPage < 1) blogCategoryPage = 1;
    const pageStart = (blogCategoryPage - 1) * BLOG_CATEGORIES_PER_PAGE;
    const pageItems = visibleItems.slice(pageStart, pageStart + BLOG_CATEGORIES_PER_PAGE);
    renderBlogCategoryPagination(totalItems, blogCategoryPage);
    const all=document.getElementById('blog-cat-select-all');if(all){all.checked=false;all.indeterminate=false;}

    if (!totalItems) {
        tbody.innerHTML = `<tr><td colspan="6" class="helper-text">${
            items.length ? 'Không tìm thấy danh mục phù hợp.' : 'Chưa có danh mục. Bấm Thêm mới.'
        }</td></tr>`;
        return;
    }

    tbody.innerHTML = pageItems
        .map((cat, index) => {
            const postCount = (getAdminDataCache()?.blog?.posts || []).filter(
                (p) => p.categorySlug === cat.slug
            ).length;
            const isVisible = cat.visible !== false;
            return `<tr data-cat-id="${escapeAttr(cat.id)}">
        <td class="blog-cat-col-check"><input type="checkbox" class="blog-cat-row-check" value="${escapeAttr(cat.id)}" aria-label="Chọn ${escapeAttr(cat.label)}" /></td>
        <td class="blog-cat-col-stt">${pageStart + index + 1}</td>
        <td class="blog-cat-col-title">
          <span class="blog-cat-name">${escapeHtml(cat.label)}</span>
          <span class="blog-cat-meta">/${escapeHtml(cat.slug)} · ${postCount} bài</span>
        </td>
        <td class="blog-cat-col-thumb"><div class="blog-cat-thumb">${renderBlogCategoryThumb(cat.image)}</div></td>
        <td class="blog-cat-col-visible">
          <label class="admin-toggle-chip admin-toggle-chip--compact" title="Dùng khi gán bài viết">
            <input type="checkbox" ${isVisible ? 'checked' : ''} onchange="toggleBlogCategoryVisible('${escapeAttr(cat.id)}', this.checked)" />
            <span>${isVisible ? 'Bật' : 'Tắt'}</span>
          </label>
        </td>
        <td class="blog-cat-col-actions">
          <div class="blog-cat-row-actions">
            <button type="button" class="btn-add btn-action-edit" onclick="editBlogCategory('${escapeAttr(cat.id)}')" title="Sửa"><i class="fas fa-edit"></i></button>
            <button type="button" class="btn-add btn-action-copy" onclick="copyBlogCategory('${escapeAttr(cat.id)}')" title="Sao chép"><i class="fas fa-copy"></i></button>
            <button type="button" class="btn-delete btn-action-delete" onclick="deleteBlogCategory('${escapeAttr(cat.id)}')" title="Xóa"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>`;
        })
        .join('');
}

function renderBlogPostsFilter(categories, activeSlug = null) {
    const filterEl = document.getElementById('blog-posts-filter');
    if (!filterEl) return;

    const cats = normalizeCategoryItems(categories);
    filterEl.innerHTML = `
      <nav class="admin-blog-filter-nav" aria-label="Lọc danh mục bài viết">
        <button type="button" class="admin-blog-filter-pill${!activeSlug ? ' is-active' : ''}" data-filter-slug="">Tất cả</button>
        ${cats
            .map(
                (cat) =>
                    `<button type="button" class="admin-blog-filter-pill${activeSlug === cat.slug ? ' is-active' : ''}" data-filter-slug="${escapeAttr(cat.slug)}">${escapeHtml(cat.label)}</button>`
            )
            .join('')}
      </nav>
    `;

    if (!filterEl.dataset.bound) {
        filterEl.dataset.bound = '1';
        filterEl.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-filter-slug]');
            if (!btn) return;
            const slug = btn.getAttribute('data-filter-slug') || null;
            applyBlogTableFilter(slug || null);
        });
    }
}

function applyBlogTableFilter(categorySlug, categories, options = {}) {
    blogTableCategorySlug = categorySlug || null;
    if (!options.keepPage) blogPostsPage = 1;
    const data = getAdminDataCache();
    const cats = normalizeCategoryItems(categories || data?.blog?.categoryItems);
    const posts = data?.blog?.posts || [];
    renderBlogPostsFilter(cats, blogTableCategorySlug);
    renderBlogPostsTable(filterPostsByCategorySlug(posts, blogTableCategorySlug, cats), {
        categorySlug: blogTableCategorySlug,
        categories: cats,
    });
    updateBlogPanelHeading(blogTableCategorySlug, cats);
}

async function persistBlogCategoryItems(items) {
    const data = await loadWebsiteData();
    const blog = ensureBlogData(data);
    const normalized = normalizeCategoryItems(items);
    blog.categoryItems = normalized;
    blog.categories = normalized.map((c) => c.label);
    blog.posts = (blog.posts || []).map((post) => normalizeBlogPostCategory(post, normalized));

    const result = await saveWebsiteData(data);
    if (!result?.success) {
        showNotification(result?.message || 'Không lưu được danh mục.', 'error');
        return false;
    }

    notifyBlogCategoriesUpdated(normalized);
    renderBlogCategoryTable(normalized);
    applyBlogTableFilter(blogTableCategorySlug, normalized);
    return true;
}

export async function saveBlogCategoryForm() {
    const label = document.getElementById('blog-cat-label')?.value?.trim();
    const slugRaw = document.getElementById('blog-cat-slug')?.value?.trim();
    const image = document.getElementById('blog-cat-image')?.value?.trim() || '';

    if (!label) {
        showNotification('Vui lòng nhập tên danh mục.', 'error');
        return;
    }

    const slug = normalizeCategorySlug(slugRaw || label);
    if (!slug) {
        showNotification('Slug danh mục không hợp lệ.', 'error');
        return;
    }

    const data = await loadWebsiteData();
    const blog = ensureBlogData(data);
    const items = [...(blog.categoryItems || [])];

    if (editingBlogCategoryId) {
        const idx = items.findIndex((c) => c.id === editingBlogCategoryId);
        if (idx < 0) {
            showNotification('Không tìm thấy danh mục cần sửa.', 'error');
            return;
        }
        const duplicate = items.find((c) => c.slug === slug && c.id !== editingBlogCategoryId);
        if (duplicate) {
            showNotification(`Slug "${slug}" đã được dùng bởi "${duplicate.label}".`, 'error');
            return;
        }
        const oldSlug = items[idx].slug;
        items[idx] = { ...items[idx], label, slug, image };
        blog.posts = (blog.posts || []).map((post) =>
            post.categorySlug === oldSlug
                ? { ...post, categorySlug: slug, category: label }
                : post
        );
    } else {
        if (items.some((c) => c.slug === slug)) {
            showNotification(`Slug "${slug}" đã tồn tại.`, 'error');
            return;
        }
        items.push({
            id: createBlogCategoryId(slug),
            slug,
            label,
            description: '',
            image,
            visible: true,
        });
    }

    blog.categoryItems = items;
    const ok = await persistBlogCategoryItems(items);
    if (ok) {
        showNotification(editingBlogCategoryId ? 'Đã cập nhật danh mục.' : 'Đã thêm danh mục.', 'success');
        resetBlogCategoryForm();
    }
}

export function editBlogCategory(id) {
    const data = getAdminDataCache();
    const items = normalizeCategoryItems(data?.blog?.categoryItems);
    const item = items.find((c) => c.id === id);
    if (!item) {
        showNotification('Không tìm thấy danh mục.', 'error');
        return;
    }
    fillBlogCategoryForm(item);
}

export function showNewBlogCategoryForm() {
    editingBlogCategoryId = null;
    const labelEl = document.getElementById('blog-cat-label');
    const slugEl = document.getElementById('blog-cat-slug');
    const imageEl = document.getElementById('blog-cat-image');
    const saveBtn = document.getElementById('blog-cat-save-btn');
    const titleEl = document.getElementById('blog-category-form-title');
    if (labelEl) labelEl.value = '';
    if (slugEl) slugEl.value = '';
    if (imageEl) imageEl.value = '';
    updateBlogCatImagePreview('');
    if (saveBtn) saveBtn.innerHTML = '<i class="fas fa-plus"></i> Thêm danh mục';
    if (titleEl) titleEl.textContent = 'Thêm danh mục mới';
    showBlogCategoryFormPanel();
}

export async function copyBlogCategory(id) {
    const data = getAdminDataCache();
    const items = normalizeCategoryItems(data?.blog?.categoryItems);
    const source = items.find((c) => c.id === id);
    if (!source) {
        showNotification('Không tìm thấy danh mục.', 'error');
        return;
    }
    let slug = `${source.slug}-copy`;
    let n = 2;
    while (items.some((c) => c.slug === slug)) {
        slug = `${source.slug}-copy-${n}`;
        n += 1;
    }
    fillBlogCategoryForm({
        ...source,
        id: '',
        slug,
        label: `${source.label} (bản sao)`,
    });
    editingBlogCategoryId = null;
    const saveBtn = document.getElementById('blog-cat-save-btn');
    if (saveBtn) saveBtn.innerHTML = '<i class="fas fa-plus"></i> Thêm danh mục';
    document.getElementById('blog-category-form-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export async function toggleBlogCategoryVisible(id, visible) {
    const data = await loadWebsiteData();
    const blog = ensureBlogData(data);
    const items = [...(blog.categoryItems || [])];
    const idx = items.findIndex((c) => c.id === id);
    if (idx < 0) return;
    items[idx] = { ...items[idx], visible: Boolean(visible) };
    await persistBlogCategoryItems(items);
}

export async function deleteSelectedBlogCategories() {
    const checked = [...document.querySelectorAll('.blog-cat-row-check:checked')].map((el) => el.value);
    if (!checked.length) {
        showNotification('Chọn ít nhất một danh mục để xóa.', 'error');
        return;
    }
    if (!confirm(`Xóa ${checked.length} danh mục đã chọn?`)) return;
    for (const id of checked) {
        await deleteBlogCategory(id, { skipConfirm: true, silent: true });
    }
    showNotification('Đã xóa danh mục đã chọn.', 'success');
}

export async function deleteBlogCategory(id, options = {}) {
    const data = await loadWebsiteData();
    const blog = ensureBlogData(data);
    const items = [...(blog.categoryItems || [])];
    const target = items.find((c) => c.id === id);
    if (!target) {
        if (!options.silent) showNotification('Không tìm thấy danh mục.', 'error');
        return;
    }
    if (items.length <= 1) {
        if (!options.silent) showNotification('Phải giữ ít nhất một danh mục Blog cấp 1.', 'error');
        return;
    }

    const usedCount = (blog.posts || []).filter((p) => p.categorySlug === target.slug).length;
    const fallback = items.find((c) => c.id !== id);
    const msg =
        usedCount > 0
            ? `Xóa "${target.label}"? ${usedCount} bài sẽ chuyển sang "${fallback?.label}".`
            : `Xóa danh mục "${target.label}"?`;
    if (!options.skipConfirm && !confirm(msg)) return;

    const nextItems = items.filter((c) => c.id !== id);
    blog.posts = (blog.posts || []).map((post) =>
        post.categorySlug === target.slug
            ? normalizeBlogPostCategory(
                  { ...post, categorySlug: fallback.slug, category: fallback.label },
                  nextItems
              )
            : post
    );

    if (blogTableCategorySlug === target.slug) {
        blogTableCategorySlug = null;
    }

    blog.categoryItems = nextItems;
    const ok = await persistBlogCategoryItems(nextItems);
    if (ok && !options.silent) {
        showNotification('Đã xóa danh mục.', 'success');
        if (editingBlogCategoryId === id) resetBlogCategoryForm();
    }
}

export function cancelBlogCategoryForm() {
    resetBlogCategoryForm();
}

function initBlogCategoriesSection(blog) {
    const items = syncBlogCategoryFields(blog);
    const searchField=document.getElementById('blog-cat-search');if(searchField)searchField.value=blogCategorySearchTerm;
    renderBlogCategoryTable(items);
    hideBlogCategoryFormPanel();

    const labelInput = document.getElementById('blog-cat-label');
    const slugInput = document.getElementById('blog-cat-slug');
    if (labelInput && slugInput && !labelInput.dataset.bound) {
        labelInput.dataset.bound = '1';
        labelInput.addEventListener('input', () => {
            if (editingBlogCategoryId) return;
            slugInput.value = normalizeCategorySlug(labelInput.value);
        });
    }

    const saveBtn = document.getElementById('blog-cat-save-btn');
    if (saveBtn && !saveBtn.dataset.bound) {
        saveBtn.dataset.bound = '1';
        saveBtn.addEventListener('click', () => saveBlogCategoryForm());
    }

    const cancelBtn = document.getElementById('blog-cat-cancel-btn');
    if (cancelBtn && !cancelBtn.dataset.bound) {
        cancelBtn.dataset.bound = '1';
        cancelBtn.addEventListener('click', () => cancelBlogCategoryForm());
    }

    const addBtn = document.getElementById('blog-cat-add-btn');
    if (addBtn && !addBtn.dataset.bound) {
        addBtn.dataset.bound = '1';
        addBtn.addEventListener('click', () => showNewBlogCategoryForm());
    }

    const deleteSelectedBtn = document.getElementById('blog-cat-delete-selected-btn');
    if (deleteSelectedBtn && !deleteSelectedBtn.dataset.bound) {
        deleteSelectedBtn.dataset.bound = '1';
        deleteSelectedBtn.addEventListener('click', () => deleteSelectedBlogCategories());
    }

    const searchInput = document.getElementById('blog-cat-search');
    const runSearch = () => {
        blogCategorySearchTerm = searchInput?.value || '';
        blogCategoryPage = 1;
        renderBlogCategoryTable(getAdminDataCache()?.blog?.categoryItems || items);
    };
    if (searchInput && !searchInput.dataset.bound) {
        searchInput.dataset.bound = '1';
        searchInput.addEventListener('input', runSearch);
    }
    const pickImageBtn = document.getElementById('blog-cat-pick-image');
    if (pickImageBtn && !pickImageBtn.dataset.bound) {
        pickImageBtn.dataset.bound = '1';
        pickImageBtn.addEventListener('click', (e) => {
            openCloudinaryUpload(e.currentTarget, 'blog-cat-image', (url) => {
                const imageEl = document.getElementById('blog-cat-image');
                if (imageEl) imageEl.value = url || '';
                updateBlogCatImagePreview(url || '');
            });
        });
    }

    const removeImageBtn = document.getElementById('blog-cat-remove-image');
    if (removeImageBtn && !removeImageBtn.dataset.bound) {
        removeImageBtn.dataset.bound = '1';
        removeImageBtn.addEventListener('click', () => {
            const imageEl = document.getElementById('blog-cat-image');
            if (imageEl) imageEl.value = '';
            updateBlogCatImagePreview('');
        });
    }

    const closeBtn = document.getElementById('blog-cat-close-btn');
    if (closeBtn && !closeBtn.dataset.bound) {
        closeBtn.dataset.bound = '1';
        closeBtn.addEventListener('click', () => cancelBlogCategoryForm());
    }

    const selectAll = document.getElementById('blog-cat-select-all');
    if (selectAll && !selectAll.dataset.bound) {
        selectAll.dataset.bound = '1';
        selectAll.addEventListener('change', () => {
            document.querySelectorAll('.blog-cat-row-check').forEach((el) => {
                el.checked = selectAll.checked;
            });
        });
    }
}

let nasBlogState = {};
try { nasBlogState=JSON.parse(sessionStorage.getItem('nasani-blog-list') || '{}') || {}; } catch {}
let blogTableCategorySlug = typeof nasBlogState.category==='string' ? nasBlogState.category : null;
let BLOG_POSTS_PER_PAGE = pageSize(nasBlogState.limit);
let blogPostsPage = Math.max(1, Number(nasBlogState.page)||1);
function rememberBlogList(){
    nasBlogState={category:blogTableCategorySlug,page:blogPostsPage,limit:BLOG_POSTS_PER_PAGE,query:document.getElementById('v3-blog-search')?.value||'',status:document.getElementById('v3-blog-status')?.value||'all'};
    try {sessionStorage.setItem('nasani-blog-list',JSON.stringify(nasBlogState));}catch{}
}

function renderBlogPostsPagination(totalItems, page) {
    renderNasaniPagination(document.getElementById('blog-posts-pagination'),totalItems,page,BLOG_POSTS_PER_PAGE,changeBlogPostsPage,size=>{BLOG_POSTS_PER_PAGE=pageSize(size);changeBlogPostsPage(1);});
}

function changeBlogPostsPage(page) {
    const data = getAdminDataCache();
    const cats = normalizeCategoryItems(data?.blog?.categoryItems);
    const posts = filterPostsByCategorySlug(data?.blog?.posts || [], blogTableCategorySlug, cats);
    blogPostsPage = Math.max(1, Number(page)||1);
    renderBlogPostsTable(posts, {
        categorySlug: blogTableCategorySlug,
        categories: cats,
    });
}

function updateBlogPanelHeading(categorySlug, categories) {
    const heading = document.querySelector('#editor-blog .section-header h2');
    if (!heading) return;
    const cats = normalizeCategoryItems(categories || getAdminDataCache()?.blog?.categoryItems);
    const cat = categorySlug ? getBlogCategoryBySlug(categorySlug, cats) : null;
    heading.innerHTML = cat
        ? `<i class="fas fa-newspaper"></i> Blog — ${escapeHtml(cat.label)}`
        : '<i class="fas fa-newspaper"></i> Quản Lý Blog';
}

export function setBlogCategoryFilter(sectionId) {
    if (sectionId === BLOG_CATEGORIES_SECTION_ID) return;
    // Initial dashboard boot restores the remembered search inputs in initVipAdmin.
    if(!document.getElementById('v3-blog-search')?.dataset.bound){const initial=sectionIdToCategorySlug(sectionId);if(initial)blogTableCategorySlug=initial;return;}
    if (sectionId === 'blog') {
        applyBlogTableFilter(blogTableCategorySlug, undefined, {keepPage:true});
        return;
    }
    const categorySlug = sectionIdToCategorySlug(sectionId);
    if (!categorySlug) return;
    const data = getAdminDataCache();
    if (data?.blog?.posts) {
        applyBlogTableFilter(categorySlug, data.blog.categoryItems);
        return;
    }
    loadWebsiteData().then((loaded) => {
        if (!loaded?.blog?.posts) return;
        applyBlogTableFilter(categorySlug, loaded.blog.categoryItems);
    });
}

function initVipAdmin(data) {
    const blog = ensureBlogData(data);
    populateBlogSettings(blog);
    populateCompanyForm(data.company, data.seo);
    populateWidgetsForms(data.widgets, data.footer);
    populateSeoPagesForm(data);
    const cats = syncBlogCategoryFields(blog);
    initBlogCategoriesSection(blog);
    const search=document.getElementById('v3-blog-search'),status=document.getElementById('v3-blog-status');
    if(search)search.value=String(nasBlogState.query || '');
    if(status)status.value=['all','published','draft'].includes(nasBlogState.status)?nasBlogState.status:'all';
    if(blogTableCategorySlug&&!cats.some(c=>c.slug===blogTableCategorySlug))blogTableCategorySlug=null;
    applyBlogTableFilter(blogTableCategorySlug, cats, {keepPage:true});
    const duplicateSlugs = collectDuplicateBlogSlugs(blog.posts);
    if (duplicateSlugs.length) {
        const [slug, items] = duplicateSlugs[0];
        showNotification(
            `Phát hiện slug trùng "/blog/${slug}" (${items.length} bài). Vui lòng sửa trước khi lưu blog.`,
            'warning'
        );
    }
    renderRedirectsList(data.redirects || []);
    initVipToggles();
    initVipSearch();
    initV3BlogFilters();
    initHomeOnpageSeo();
    initBlogOnpageSeo();
    refreshHomeOnpageSeo(data);
    refreshBlogOnpageSeo(data);
}

export function refreshVipAdminForms(data) {
    if (!data) return;
    const blog = ensureBlogData(data);
    populateBlogSettings(blog);
    populateCompanyForm(data.company, data.seo);
    populateWidgetsForms(data.widgets, data.footer);
    populateSeoPagesForm(data);
    if (data.blog?.posts) {
        const cats = normalizeCategoryItems(data.blog.categoryItems);
        applyBlogTableFilter(blogTableCategorySlug, cats, {keepPage:true});
        renderBlogCategoryTable(cats);
    }
    renderRedirectsList(data.redirects || []);
    initVipToggles();
    initAdminImagePreviews();
    refreshHomeOnpageSeo(data);
    refreshBlogOnpageSeo(data);
}

function initV3BlogFilters() {
    const search=document.getElementById('v3-blog-search'), status=document.getElementById('v3-blog-status'), clear=document.getElementById('v3-blog-clear');
    const update=()=>applyBlogTableFilter(blogTableCategorySlug);
    const all=document.getElementById('nas-post-select-all'),body=document.getElementById('blog-posts-tbody'),del=document.getElementById('nas-delete-posts');
    const checks=()=>[...(body?.querySelectorAll('.nas-post-check')||[])];
    if(all&&!all.dataset.bound){all.dataset.bound='1';all.addEventListener('change',()=>{all.indeterminate=false;checks().forEach(el=>{el.checked=all.checked;});});}
    if(body&&!body.dataset.nasBound){body.dataset.nasBound='1';body.addEventListener('change',e=>{if(!e.target.matches('.nas-post-check')||!all)return;const list=checks(),n=list.filter(el=>el.checked).length;all.checked=n>0&&n===list.length;all.indeterminate=n>0&&n<list.length;});}
    if(del&&!del.dataset.bound){del.dataset.bound='1';del.addEventListener('click',()=>{const ids=checks().filter(el=>el.checked).map(el=>el.value);if(ids.length)deleteBlogPosts(ids);else showNotification('Vui lòng chọn bài viết cần xóa.','warning');});}
    const table=document.getElementById('nas-blog-table-wrap');
    const view=(mode)=>{table?.classList.toggle('nas-grid-view',mode==='grid');for(const key of ['table','grid'])document.getElementById('nas-blog-'+key)?.setAttribute('aria-pressed',String(key===mode));};
    for(const key of ['table','grid']){const el=document.getElementById('nas-blog-'+key);if(el&&!el.dataset.bound){el.dataset.bound='1';el.addEventListener('click',()=>view(key));}}
    if(table&&!table.dataset.viewReady){table.dataset.viewReady='1';view(window.matchMedia('(max-width: 767px)').matches?'grid':'table');}

    if(search && !search.dataset.bound){search.dataset.bound='1';search.addEventListener('input',update);}
    if(status && !status.dataset.bound){status.dataset.bound='1';status.addEventListener('change',update);}
    if(clear && !clear.dataset.bound){clear.dataset.bound='1';clear.addEventListener('click',()=>{if(search)search.value='';if(status)status.value='all';applyBlogTableFilter(blogTableCategorySlug);});}
}

function initVipSearch() {
    const input = document.getElementById('vip-admin-search');
    if (!input || input.dataset.searchBound === '1') return;
    input.dataset.searchBound = '1';
    const normalize = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
    const filter = () => {
        const q = normalize(input.value);
        const matches = [];
        document.querySelectorAll('#admin-sidebar .menu-body > .menu-item').forEach((li) => {
            const item = li.querySelector('.nav-item');
            if (!item) return;
            const visible = !q || normalize(item.textContent).includes(q);
            li.style.display = visible ? '' : 'none';
            if (visible) matches.push(item);
        });
        document.querySelectorAll('#admin-sidebar .menu-header').forEach((header) => {
            const items = [...header.querySelectorAll('.menu-body > .menu-item')];
            header.style.display = !q || items.some((li) => li.style.display !== 'none') ? '' : 'none';
        });
        const status = document.getElementById('vip-admin-search-status');
        if (status) status.textContent = q ? (matches.length ? `${matches.length} mục phù hợp. Nhấn Enter nếu chỉ có một kết quả.` : 'Không tìm thấy mục phù hợp.') : '';
        return matches;
    };
    input.addEventListener('input', filter);
    input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        const matches = filter();
        if (normalize(input.value) && matches.length === 1) {
            const target = matches[0];
            input.value = '';
            filter();
            target.click();
        }
    });
}

function initVipToggles() {
    document.querySelectorAll('[data-toggle-target]').forEach((wrap) => {
        const targetId = wrap.dataset.toggleTarget;
        const input = document.getElementById(targetId);
        const toggle = wrap.querySelector('.vip-toggle');
        if (!input || !toggle) return;

        let statusEl = wrap.querySelector('.vip-toggle-status');
        if (!statusEl) {
            statusEl = document.createElement('span');
            statusEl.className = 'vip-toggle-status';
            toggle.parentNode.insertBefore(statusEl, toggle);
        }

        const sync = () => {
            const on = Boolean(input.checked);
            toggle.classList.toggle('on', on);
            wrap.classList.toggle('is-on', on);
            wrap.classList.toggle('is-off', !on);
            statusEl.textContent = on ? 'Bật' : 'Tắt';
            statusEl.classList.toggle('is-on', on);
            statusEl.classList.toggle('is-off', !on);
        };

        if (!toggle.dataset.bound) {
            toggle.dataset.bound = '1';
            toggle.addEventListener('click', () => {
                input.checked = !input.checked;
                sync();
            });
        }

        sync();
    });
}

function populateCompanyForm(c, seo) {
    c = c || {};
    const map = {
        'company-address': c.address,
        'company-email': c.email,
        'company-hotline': c.hotline,
        'company-phone': c.phone,
        'company-website': c.website,
        'company-fanpage': c.fanpage,
        'company-map-coords': c.mapCoords,
        'company-map-link': c.mapLink,
        'company-map-embed': c.mapEmbed,
        'company-hours': c.workingHours,
        'company-head-js': c.headJs,
        'company-body-js': c.bodyJs
    };
    Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el && val != null) el.value = val;
    });
}

function collectCompanyForm() {
    const el = (id) => document.getElementById(id);
    return {
        address: el('company-address')?.value || '',
        email: el('company-email')?.value || '',
        hotline: el('company-hotline')?.value || '',
        phone: el('company-phone')?.value || '',
        website: el('company-website')?.value || '',
        fanpage: el('company-fanpage')?.value || '',
        mapCoords: el('company-map-coords')?.value || '',
        mapLink: el('company-map-link')?.value || '',
        mapEmbed: el('company-map-embed')?.value || '',
        workingHours: el('company-hours')?.value || '',
        googleAnalytics: el('company-ga')?.value || '',
        googleWebmaster: el('company-gwt')?.value || '',
        headJs: el('company-head-js')?.value || '',
        bodyJs: el('company-body-js')?.value || ''
    };
}

function populateWidgetsForms(w, footer) {
    w = w || {};
    const h = w.hotline || {};
    const s = w.socialBar || {};
    const p = w.popup || {};

    setVal('widget-hotline-enabled', h.enabled);
    setVal('widget-hotline-title', h.title || '');
    setVal('widget-hotline-phones', h.phones || footer?.phone || '033 267 2619');
    setDeviceFields('hotline-desktop', h.desktop);
    setDeviceFields('hotline-mobile', h.mobile);

    setVal('widget-social-enabled', s.enabled);
    setVal('widget-social-icon-size', s.iconSize ?? 44);
    setVal('widget-social-gap', s.gap ?? 8);
    setVal('widget-social-padding', s.padding ?? 8);
    setVal('widget-social-radius', s.borderRadius || '1rem');
    setDeviceFields('social-desktop', s.desktop);
    setDeviceFields('social-mobile', s.mobile);
    renderSocialBarItemsList(s.items || []);

    setVal('widget-popup-enabled', p.enabled);
    setVal('widget-popup-repeat', p.repeat);
    setVal('widget-popup-title', p.title);
    setVal('widget-popup-content', p.content);
    setVal('widget-popup-link', p.link);
    setVal('widget-popup-image', p.image);
}

function setVal(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!val;
    else el.value = val ?? '';
}

function setDeviceFields(prefix, d) {
    d = d || { enabled: true, left: 0, right: 0, bottom: 40 };
    setVal(`${prefix}-enabled`, d.enabled !== false);
    setVal(`${prefix}-left`, d.left ?? 0);
    setVal(`${prefix}-right`, d.right ?? 0);
    setVal(`${prefix}-bottom`, d.bottom ?? 40);
}

function collectDeviceFields(prefix) {
    return {
        enabled: document.getElementById(`${prefix}-enabled`)?.checked !== false,
        left: parseInt(document.getElementById(`${prefix}-left`)?.value, 10) || 0,
        right: parseInt(document.getElementById(`${prefix}-right`)?.value, 10) || 0,
        bottom: Number.isFinite(parseInt(document.getElementById(`${prefix}-bottom`)?.value, 10)) ? parseInt(document.getElementById(`${prefix}-bottom`).value, 10) : 40
    };
}

function createSocialBarItem(item, index) {
    const div = document.createElement('div');
    div.className = 'editable-item vip-social-item nas-social-card';
    div.setAttribute('data-index', index);

    const type = normalizeSocialItem(item).type;
    const typeOptions = SOCIAL_BAR_TYPES.map(
        (t) => `<option value="${t.value}"${t.value === type ? ' selected' : ''}>${t.label}</option>`
    ).join('');

    const previewImage = normalizeSocialItem(item).image;


    div.innerHTML = `
        <div class="item-header">
            <h4>Kênh MXH ${index + 1}</h4>
            <button type="button" class="btn-delete" onclick="deleteSocialBarItem(${index})" aria-label="Xóa kênh mạng xã hội">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>
            </button>
        </div>
        <div class="nas-social-fields">
            <div class="form-group">
                <label>Loại</label>
                <select class="social-bar-type">${typeOptions}</select>
            </div>
            <div class="form-group">
                <label>Nhãn (aria-label)</label>
                <input type="text" class="social-bar-label" value="${escapeAttr(item.label)}" placeholder="Facebook, Zalo...">
            </div>
        </div>
        <div class="nas-social-checks"><label><input type="checkbox" class="social-bar-enabled"${item.enabled !== false ? ' checked' : ''}> Hiển thị</label><label><input type="checkbox" class="social-bar-newtab"${item.openNewTab !== false ? ' checked' : ''}> Mở tab mới</label></div>
        <div class="form-group">
            <label>Link (URL hoặc tel:)</label>
            <input type="text" class="social-bar-url" value="${escapeAttr(item.url)}" placeholder="https://... hoặc tel:033...">
        </div>
        <div class="form-group social-bar-icon-input-wrap">
            <label>Icon / Hình ảnh đại diện</label>
            <div class="social-bar-icon-row">
                <div class="social-bar-icon-preview" data-role="preview">
                    ${previewImage
                        ? `<img src="${escapeAttr(previewImage)}" alt="" />`
                        : '<span class="social-bar-icon-preview__empty">Ảnh</span>'}
                </div>
                <div class="social-bar-icon-actions">
                    <input type="text" class="social-bar-icon" value="${escapeAttr(previewImage)}" placeholder="URL ảnh hoặc để trống sẽ dùng icon mặc định" />
                    <button type="button" class="btn-add social-bar-pick-image">
                        Chọn ảnh
                    </button>
                </div>
            </div>
        </div>
    `;

    const typeInput=div.querySelector('.social-bar-type');
    typeInput?.addEventListener('change',()=>{const label=div.querySelector('.social-bar-label');if(label)label.value=SOCIAL_TYPES[typeInput.value]||'';});
    const pickBtn = div.querySelector('.social-bar-pick-image');
    const iconInput = div.querySelector('.social-bar-icon');
    const previewEl = div.querySelector('[data-role="preview"]');
    if (iconInput && previewEl) iconInput.addEventListener('input',()=>{const url=safeImageUrl(iconInput.value);previewEl.replaceChildren();if(url){const img=document.createElement('img');img.src=url;img.alt='';previewEl.append(img);}else previewEl.textContent='Ảnh';});
    if (pickBtn && iconInput) {
        pickBtn.addEventListener('click', (e) => {
            openCloudinaryUpload(e.currentTarget, null, (url) => {
                if (!url) return;
                iconInput.value = url;
                previewEl.innerHTML = `<img src="${escapeAttr(url)}" alt="" />`;
            });
        });
    }
    return div;
}

function renderSocialBarItemsList(items) {
    const container = document.getElementById('widget-social-items-list');
    if (!container) return;

    container.innerHTML = '';
    if (!items.length) {
        container.innerHTML = '<p class="admin-empty-msg">Chưa có kênh riêng. Thêm bên dưới hoặc để trống — hệ thống tự lấy Zalo/Phone/Facebook từ Footer.</p>';
        return;
    }

    items.forEach((item, index) => {
        container.appendChild(createSocialBarItem(item, index));
    });
}

function collectSocialBarItems() {
    const items = [];
    document.querySelectorAll('#widget-social-items-list .editable-item').forEach((row) => {
        const type = row.querySelector('.social-bar-type')?.value || 'custom';
        const url = row.querySelector('.social-bar-url')?.value?.trim();
        const iconValue = row.querySelector('.social-bar-icon')?.value?.trim() || '';
        items.push({
            type,
            url,
            icon: '', // không còn dùng font-awesome
            image: iconValue,
            label: row.querySelector('.social-bar-label')?.value?.trim() || '',
            enabled: row.querySelector('.social-bar-enabled')?.checked !== false,
            openNewTab: row.querySelector('.social-bar-newtab')?.checked !== false,
        });
    });
    return items;
}

function addSocialBarItem() {
    const items = collectSocialBarItems();
    items.push({
        type: 'facebook',
        url: '',
        icon: '',
        image: '',
        label: 'Facebook',
        enabled: true,
        openNewTab: true,
    });
    renderSocialBarItemsList(items);
}

function deleteSocialBarItem(index) {
    if (!confirm('Bạn có chắc muốn xóa kênh MXH này?')) return;
    const items = collectSocialBarItems();
    items.splice(index, 1);
    renderSocialBarItemsList(items);
}

function collectWidgetsForm() {
    return {
        hotline: {
            enabled: document.getElementById('widget-hotline-enabled')?.checked,
            title: document.getElementById('widget-hotline-title')?.value?.trim() || '',
            phones: document.getElementById('widget-hotline-phones')?.value || '',
            colors: { icon: '#C9A962', bar: '#9A7B3C', text: '#1A1208' },
            desktop: collectDeviceFields('hotline-desktop'),
            mobile: collectDeviceFields('hotline-mobile')
        },
        socialBar: {
            enabled: document.getElementById('widget-social-enabled')?.checked,
            background: 'rgba(255, 252, 247, 0.94)',
            iconSize: parseInt(document.getElementById('widget-social-icon-size')?.value, 10) || 44,
            gap: Math.min(24,Math.max(0,Number(document.getElementById('widget-social-gap')?.value ?? 8))),
            padding: Math.min(24,Math.max(0,Number(document.getElementById('widget-social-padding')?.value ?? 8))),
            borderRadius: document.getElementById('widget-social-radius')?.value?.trim() || '1rem',
            desktop: collectDeviceFields('social-desktop'),
            mobile: collectDeviceFields('social-mobile'),
            items: validateSocialList(collectSocialBarItems())
        },
        popup: {
            enabled: document.getElementById('widget-popup-enabled')?.checked,
            repeat: document.getElementById('widget-popup-repeat')?.checked,
            title: document.getElementById('widget-popup-title')?.value || '',
            content: document.getElementById('widget-popup-content')?.value || '',
            link: document.getElementById('widget-popup-link')?.value || '',
            image: document.getElementById('widget-popup-image')?.value || ''
        }
    };
}

function populateSeoPagesForm(data) {
    const pages = data?.seoPages || {};
    const home = getEditableSeoHome(data);
    const blog = getEditableSeoBlog(data);
    const seo = data?.seo || {};
    setVal('seopage-home-title', home.title);
    setVal('seopage-home-keywords', home.keywords);
    setVal('seopage-home-desc', home.description);
    setVal('seopage-focus-keyword', seo.focusKeyword);
    setVal('seopage-og-image', seo.ogImage);
    setVal('seopage-blog-title', blog.title);
    setVal('seopage-blog-keywords', blog.keywords);
    setVal('seopage-blog-desc', blog.description);
    setVal('seopage-blog-og-image', blog.ogImage || data?.seoPages?.blog?.ogImage || '');
}

function collectSeoPagesForm() {
    return {
        home: {
            title: document.getElementById('seopage-home-title')?.value || '',
            keywords: document.getElementById('seopage-home-keywords')?.value || '',
            description: document.getElementById('seopage-home-desc')?.value || ''
        },
        blog: {
            title: document.getElementById('seopage-blog-title')?.value || '',
            keywords: document.getElementById('seopage-blog-keywords')?.value || '',
            description: document.getElementById('seopage-blog-desc')?.value || '',
            ogImage: document.getElementById('seopage-blog-og-image')?.value || '',
        }
    };
}

function populateBlogSettings(blog) {
    setVal('blog-badge', blog.badge);
    setVal('blog-title', blog.title);
    setVal('blog-description', blog.description);
    setVal('blog-show-home', blog.showOnHome !== false);
}

export function collectBlogSettings(existing = {}) {
    return {
        badge: document.getElementById('blog-badge')?.value || 'Blog',
        title: document.getElementById('blog-title')?.value || '',
        description: document.getElementById('blog-description')?.value || '',
        showOnHome: document.getElementById('blog-show-home')?.checked !== false,
        categoryItems: normalizeCategoryItems(existing.categoryItems || existing.categories),
        categories: normalizeCategoryItems(existing.categoryItems || existing.categories).map((c) => c.label),
        posts: existing.posts || [],
    };
}

let editingPostId = null;

function renderBlogPostsTable(posts, options = {}) {
    const tbody = document.getElementById('blog-posts-tbody');
    if (!tbody) return;

    const filteredPosts = filterAdminBlogPosts(posts || getAdminDataCache()?.blog?.posts || [],document.getElementById('v3-blog-search')?.value,document.getElementById('v3-blog-status')?.value || 'all');
    const totalItems = filteredPosts.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / BLOG_POSTS_PER_PAGE));
    if (blogPostsPage > totalPages) blogPostsPage = totalPages;
    if (blogPostsPage < 1) blogPostsPage = 1;
    const pageStart = (blogPostsPage - 1) * BLOG_POSTS_PER_PAGE;
    const pagePosts = filteredPosts.slice(pageStart, pageStart + BLOG_POSTS_PER_PAGE);
    renderBlogPostsPagination(totalItems, blogPostsPage);
    rememberBlogList();
    const duplicateSlugs = new Set(
        collectDuplicateBlogSlugs(getAdminDataCache()?.blog?.posts || []).map(([slug]) => slug)
    );
    const categorySlug = options.categorySlug || null;
    const newPostHref = categorySlug
        ? `/admin/dashboard/blog/new?category=${encodeURIComponent(categorySlug)}`
        : '/admin/dashboard/blog/new';

    const newPostLink = document.getElementById('blog-new-post-link');
    if (newPostLink) {
        newPostLink.setAttribute('href', newPostHref);
        newPostLink.onclick=(e)=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();adminNavigate(newPostHref);};
    }

    const selectAll=document.getElementById('nas-post-select-all');if(selectAll){selectAll.checked=false;selectAll.indeterminate=false;}
    if(!pagePosts.length){tbody.innerHTML='<tr><td colspan="10" class="v3-empty">Không có bài viết phù hợp.</td></tr>';return;}
    tbody.innerHTML = pagePosts
        .map((post, index) => {
            const cats = normalizeCategoryItems(options.categories || getAdminDataCache()?.blog?.categoryItems);
            const normalized = normalizeBlogPostCategory(post, cats);
            const slugNorm = normalizeBlogSlug(normalized.slug);
            const slugDup = duplicateSlugs.has(slugNorm);
            const score = window.SeoUtils?.scoreBlogPost ? window.SeoUtils.scoreBlogPost(normalized) : 0;
            const scoreClass = score >= 70 ? 'good' : score >= 40 ? 'warn' : 'bad';
            const published = normalized.publishedAt ? formatSiteDate(normalized.publishedAt, 'vi') : '—';
            const isVisible = normalized.visible !== false && normalized.status !== 'draft';
            const isFeatured = Boolean(normalized.featured);
            const cat = cats.find(c=>c.slug===normalized.categorySlug);
            const image = String(normalized.image || '');
            const imageOk = /^(https?:\/\/|\/(?!\/))/.test(image);
            return `<tr class="${slugDup ? 'blog-post-row--dup-slug' : ''}">
                <td class="nas-check"><input type="checkbox" class="nas-post-check" value="${escapeAttr(normalized.id)}" aria-label="Chọn bài viết" /></td>
                <td class="nas-stt">${pageStart+index+1}</td>
                <td class="nas-title"><button class="nas-title-link" type="button" data-edit-post="${escapeAttr(normalized.id)}">${escapeHtml(normalized.title)}</button><br><small class="${slugDup ? 'blog-slug-dup' : ''}">/${escapeHtml(normalized.slug)}${slugDup ? ' — trùng đường dẫn' : ''}</small></td>
                <td>${escapeHtml(cat?.label || normalized.categorySlug || '—')}</td>
                <td class="nas-thumb">${imageOk ? `<img src="${escapeAttr(image)}" alt="" loading="lazy" />` : '—'}</td>
                <td>
                    <label class="admin-toggle-chip" title="Hiện trong danh sách /blog">
                        <input type="checkbox" ${isVisible ? 'checked' : ''} data-post-visible="${escapeAttr(normalized.id)}" />
                        <span>${isVisible ? 'Bật' : 'Tắt'}</span>
                    </label>
                </td>
                <td>
                    <label class="admin-toggle-chip admin-toggle-chip--home" title="Hiện ở khối blog trang chủ">
                        <input type="checkbox" ${isFeatured ? 'checked' : ''} data-post-featured="${escapeAttr(normalized.id)}" />
                        <span>${isFeatured ? 'Trang chủ' : 'Tắt'}</span>
                    </label>
                </td>
                <td><span class="seo-score-badge seo-score-${scoreClass}">${score}% SEO</span></td>
                <td><span class="blog-post-date">${published}</span></td>
                <td>
                    <div class="blog-post-actions">
                        <button type="button" class="btn-add btn-action-edit" data-edit-post="${escapeAttr(normalized.id)}" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>
                        <button type="button" class="btn-delete btn-action-delete" data-delete-post="${escapeAttr(normalized.id)}" title="Xóa"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>`;
        })
        .join('');
    const all=document.getElementById('nas-post-select-all');if(all){all.checked=false;all.indeterminate=false;}
    tbody.querySelectorAll('[data-edit-post]').forEach(el=>el.addEventListener('click',()=>editBlogPost(el.dataset.editPost)));
    tbody.querySelectorAll('[data-delete-post]').forEach(el=>el.addEventListener('click',()=>deleteBlogPost(el.dataset.deletePost)));
    tbody.querySelectorAll('[data-post-visible]').forEach(el=>el.addEventListener('change',()=>toggleBlogPostVisible(el.dataset.postVisible,el.checked)));
    tbody.querySelectorAll('[data-post-featured]').forEach(el=>el.addEventListener('change',()=>toggleBlogPostFeatured(el.dataset.postFeatured,el.checked)));
}

async function updateBlogPostFlags(id, patch) {
    let original;
    try { original=await loadWebsiteData(false,{strict:true}); } catch(error){showNotification(error.message,'error');applyBlogTableFilter(blogTableCategorySlug);return;}
    const data={...original,blog:{...original.blog,posts:[...(original.blog?.posts || [])]}};
    ensureBlogData(data);
    const idx = data.blog.posts.findIndex((p) => p.id === id);
    if (idx < 0) {
        showNotification('Không tìm thấy bài viết.', 'error');
        return;
    }
    data.blog.posts[idx] = { ...data.blog.posts[idx], ...patch };
    const { errors: blogPostErrors } = prepareBlogPostsForSave(data.blog.posts);
    if (blogPostErrors.length) {
        showNotification(blogPostErrors[0], 'error');
        return;
    }
    const result = await saveWebsiteData(data);
    if (result?.success) {
        const cats = normalizeCategoryItems(data.blog.categoryItems);
        renderBlogPostsTable(filterPostsByCategorySlug(data.blog.posts, blogTableCategorySlug, cats), {
            categorySlug: blogTableCategorySlug,
            categories: cats,
        });
        showNotification('Đã cập nhật bài viết.', 'success');
    } else {
        showNotification(result?.message || 'Cập nhật thất bại.', 'error');
        renderBlogPostsTable(
            filterPostsByCategorySlug(original.blog.posts || [], blogTableCategorySlug, normalizeCategoryItems(original.blog.categoryItems)),
            { categorySlug: blogTableCategorySlug, categories: normalizeCategoryItems(original.blog.categoryItems) }
        );
    }
}

async function toggleBlogPostVisible(id, visible) {
    await updateBlogPostFlags(id, {
        visible,
        status: visible ? 'published' : 'draft',
    });
}

async function toggleBlogPostFeatured(id, featured) {
    await updateBlogPostFlags(id, { featured: Boolean(featured) });
}

function bindBlogEditorEvents() {
    const titleInput = document.getElementById('blog-post-title');
    if (titleInput) {
        titleInput.addEventListener('input', () => {
            const slugEl = document.getElementById('blog-post-slug');
            if (slugEl && !slugEl.dataset.manual) {
                slugEl.value = window.SeoUtils?.slugify(titleInput.value) || '';
            }
            updateBlogPostSeoScore();
        });
    }
    ['blog-post-slug', 'blog-post-excerpt', 'blog-post-content', 'blog-post-focus-kw', 'blog-post-meta-title', 'blog-post-meta-desc'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', updateBlogPostSeoScore);
    });
    document.getElementById('blog-post-slug')?.addEventListener('change', function () {
        this.dataset.manual = '1';
    });
}

function updateBlogPostSeoScore() {
    const post = collectBlogPostFromForm();
    const score = window.SeoUtils?.scoreBlogPost ? window.SeoUtils.scoreBlogPost(post) : 0;
    const el = document.getElementById('blog-post-seo-score');
    if (el) {
        el.textContent = `Điểm checklist SEO: ${score}/100`;
        el.className = `seo-score-badge seo-score-${score >= 70 ? 'good' : score >= 40 ? 'warn' : 'bad'}`;
    }
}

function collectBlogPostFromForm() {
    return {
        id: editingPostId || `post-${Date.now()}`,
        title: document.getElementById('blog-post-title')?.value || '',
        slug: document.getElementById('blog-post-slug')?.value || '',
        excerpt: document.getElementById('blog-post-excerpt')?.value || '',
        content: document.getElementById('blog-post-content')?.value || '',
        image: document.getElementById('blog-post-image')?.value || '/img/logo.jpg',
        category: document.getElementById('blog-post-category')?.value || 'Tin tức',
        tags: (document.getElementById('blog-post-tags')?.value || '').split(',').map((t) => t.trim()).filter(Boolean),
        focusKeyword: document.getElementById('blog-post-focus-kw')?.value || '',
        metaTitle: document.getElementById('blog-post-meta-title')?.value || '',
        metaDescription: document.getElementById('blog-post-meta-desc')?.value || '',
        author: document.getElementById('blog-post-author')?.value || 'Nguyễn Khánh Duy',
        status: document.getElementById('blog-post-status')?.value || 'draft',
        publishedAt: document.getElementById('blog-post-date')?.value || new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
        readTime: parseInt(document.getElementById('blog-post-read-time')?.value, 10) || 5
    };
}

function showBlogEditor(post) {
    const panel = document.getElementById('blog-editor-panel');
    if (panel) panel.style.display = 'block';
    editingPostId = post?.id || null;
    setVal('blog-post-title', post?.title);
    setVal('blog-post-slug', post?.slug);
    const slugEl = document.getElementById('blog-post-slug');
    if (slugEl) slugEl.dataset.manual = post?.slug ? '1' : '';
    setVal('blog-post-excerpt', post?.excerpt);
    setVal('blog-post-content', post?.content);
    setVal('blog-post-image', post?.image);
    setVal('blog-post-category', post?.category);
    setVal('blog-post-tags', (post?.tags || []).join(', '));
    setVal('blog-post-focus-kw', post?.focusKeyword);
    setVal('blog-post-meta-title', post?.metaTitle);
    setVal('blog-post-meta-desc', post?.metaDescription);
    setVal('blog-post-author', post?.author);
    setVal('blog-post-status', post?.status || 'draft');
    setVal('blog-post-date', post?.publishedAt);
    setVal('blog-post-read-time', post?.readTime || 5);
    updateBlogPostSeoScore();
    panel?.scrollIntoView({ behavior: 'smooth' });
}

function newBlogPost() {
    adminNavigate('/admin/dashboard/blog/new');
}

async function editBlogPost(id) {
    adminNavigate(`/admin/dashboard/blog/${encodeURIComponent(id)}`);
}

async function saveBlogPost() {
    const post = collectBlogPostFromForm();
    if (!post.title || !post.slug) {
        alert('Vui lòng nhập tiêu đề và slug.');
        return;
    }
    post.slug = normalizeBlogSlug(post.slug);
    if (!post.slug) {
        alert('Slug không hợp lệ.');
        return;
    }
    const data = await loadWebsiteData();
    ensureBlogData(data);
    const slugCheck = findBlogSlugConflict(data.blog.posts, post.slug, post.id);
    if (slugCheck.conflict) {
        const otherTitle = slugCheck.post?.title || 'bài viết khác';
        alert(`Slug "/blog/${slugCheck.slug}" đã được dùng bởi "${otherTitle}".`);
        return;
    }
    const idx = data.blog.posts.findIndex((p) => p.id === post.id);
    if (idx >= 0) {
        data.blog.posts[idx] = post;
    } else {
        data.blog.posts.unshift(post);
    }
    Object.assign(data.blog, collectBlogSettings(data.blog));
    const { errors: blogPostErrors } = prepareBlogPostsForSave(data.blog.posts);
    if (blogPostErrors.length) {
        alert(blogPostErrors[0]);
        return;
    }
    const result = await saveWebsiteData(data);
    if (result?.success) {
        notifySaveSuccess('Đã lưu bài viết blog.');
    } else {
        showNotification(result?.message || 'Lưu bài viết thất bại.', 'error');
    }
}

let deletingPosts=false;
async function deleteBlogPosts(ids) {
    if(deletingPosts || !ids.length || !confirm(`Xóa ${ids.length} bài viết đã chọn?`))return;
    deletingPosts=true;
    try {
        const original=await loadWebsiteData(false,{strict:true});
        const data={...original,blog:{...original.blog,posts:[...(original.blog?.posts||[])]}};
        ensureBlogData(data);
        const selected=new Set(ids.map(String));
        data.blog.posts=data.blog.posts.filter(p=>!selected.has(String(p.id)));
        const result=await saveWebsiteData(data);
        if(!result?.success)throw new Error(result?.message || 'Xóa bài viết thất bại.');
        const cats=normalizeCategoryItems(data.blog.categoryItems);
        renderBlogPostsTable(filterPostsByCategorySlug(data.blog.posts,blogTableCategorySlug,cats),{categorySlug:blogTableCategorySlug,categories:cats});
        showNotification('Đã xóa bài viết.','success');
    }catch(error){showNotification(error.message || 'Xóa bài viết thất bại.','error');}finally{deletingPosts=false;}
}
async function deleteBlogPost(id){return deleteBlogPosts([id]);}

function cancelBlogEditor() {
    document.getElementById('blog-editor-panel').style.display = 'none';
    editingPostId = null;
}

function escapeRedirectAttr(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;');
}

function renderRedirectsList(redirects) {
    const list = document.getElementById('redirects-list');
    if (!list) return;
    const rows = redirects || [];
    if (!rows.length) {
        list.innerHTML = '<p class="admin-redirects-empty">Chưa có redirect. Bấm <strong>Thêm redirect</strong> để tạo.</p>';
        return;
    }
    list.innerHTML = rows
        .map(
            (r, i) => `
        <div class="admin-redirect-row editable-item" data-index="${i}">
            <input type="text" class="redirect-from" value="${escapeRedirectAttr(r.from)}" placeholder="/duong-dan-cu" aria-label="Từ URL" />
            <span class="admin-redirect-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></span>
            <input type="text" class="redirect-to" value="${escapeRedirectAttr(r.to)}" placeholder="/duong-dan-moi" aria-label="Đến URL" />
            <button type="button" class="btn-delete admin-redirect-delete" onclick="removeRedirectRow(${i})" aria-label="Xóa redirect"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
        </div>
    `
        )
        .join('');
    // Khởi tạo lại vip-toggle cho các input event bound tới section này.
    if (typeof window.initVipTogglesInline === 'function') {
        window.initVipTogglesInline(list);
    }
}

function collectRedirectDrafts() {
    const items = [];
    document.querySelectorAll('#redirects-list .editable-item').forEach((row) => {
        const from = row.querySelector('.redirect-from')?.value?.trim();
        const to = row.querySelector('.redirect-to')?.value?.trim();
        items.push({ from, to, type: 301 });
    });
    return items;
}

function collectRedirects() {return validateRedirects(collectRedirectDrafts(), getAdminDataCache()?.seo?.siteUrl || window.location.origin);}
function addRedirectRow(){const rows=collectRedirectDrafts();rows.push({from:'',to:'',type:301});renderRedirectsList(rows);document.querySelector('#redirects-list .admin-redirect-row:last-child .redirect-from')?.focus();}
function removeRedirectRow(index){if(!confirm('Xóa chuyển hướng này? Nhấn Lưu để áp dụng.'))return;const rows=collectRedirectDrafts();rows.splice(index,1);renderRedirectsList(rows);}

export {
    initVipAdmin,
    initVipSearch,
    ensureBlogData,
    collectCompanyForm,
    collectWidgetsForm,
    collectSeoPagesForm,
    collectRedirects,
    newBlogPost,
    editBlogPost,
    saveBlogPost,
    deleteBlogPost,
    cancelBlogEditor,
    toggleBlogPostVisible,
    toggleBlogPostFeatured,
    changeBlogPostsPage,
    changeBlogCategoryPage,
    addRedirectRow,
    removeRedirectRow,
    addSocialBarItem,
    deleteSocialBarItem,
};
