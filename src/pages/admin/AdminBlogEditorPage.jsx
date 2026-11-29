import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  DEFAULT_BLOG_CATEGORIES,
  getBlogCategoryBySlug,
  isReservedBlogPathSlug,
  normalizeCategoryItems,
} from '../../utils/blogCategories.js';
import AdminHeader from '../../components/admin/AdminHeader.jsx';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';
import RichTextEditor from '../../components/admin/RichTextEditor.jsx';
import { formatSiteDateTime } from '../../i18n/localeConfig.js';
import {
  isAdminAuthenticated,
  initLogout,
  invalidateAdminDataCache,
  loadWebsiteData,
  openCloudinaryUpload,
  saveWebsiteData,
  showNotification,
} from '../../admin/services/adminCore.js';
import { notifySaveSuccessNoReload } from '../../admin/services/saveReloadModal.js';
import { CONTENT_LOCALES } from '../../i18n/localeConfig.js';
import { resolveAdminImageUrl } from '../../admin/services/adminImagePreview.js';
import { ensureBlogData, initVipSearch } from '../../admin/services/adminVip.js';
import { useAdminLocale } from '../../hooks/useAdminLocale.js';
import { analyzeBlogSeo } from '../../utils/blogSeoAnalysis.js';
import { schemaToJson } from '../../utils/blogPostSchema.js';
import {
  createBlogPostId,
  findBlogSlugConflict,
  normalizeBlogSlug,
  prepareBlogPostsForSave,
  slugifyText,
} from '../../../lib/blogSlug.js';
import { getSiteOrigin } from '../../utils/seoUtils.js';
import '../../styles/admin.css';
import '../../styles/admin-vip.css';
import '../../styles/admin-blog-editor.css';
import '../../styles/admin-save-reload.css';
import '../../styles/admin-tabler-icons.css';
import '../../styles/admin-reference-layout.css';
import '../../styles/admin-v3.css';
import '../../styles/admin-nasani.css';

const EMPTY_POST = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  image: '/img/logo.jpg',
  focusKeyword: '',
  metaTitle: '',
  metaKeywords: '',
  metaDescription: '',
  robots: {
    index: true,
    nofollow: false,
    noarchive: false,
    noimageindex: false,
    nosnippet: false,
  },
  schemaJson: '',
  status: 'published',
  visible: true,
  categorySlug: DEFAULT_BLOG_CATEGORIES[0]?.slug || 'tuyen-dung',
  category: DEFAULT_BLOG_CATEGORIES[0]?.label || 'Tuyển Dụng',
};

function normalizePost(raw) {
  if (!raw) return { ...EMPTY_POST };
  return {
    ...EMPTY_POST,
    ...raw,
    robots: { ...EMPTY_POST.robots, ...(raw.robots || {}) },
    status: raw.status === 'draft' || (raw.visible === false && !raw.featured) ? 'draft' : 'published',
  };
}

const EMPTY_LOCALE = {
  title: '',
  excerpt: '',
  content: '',
  metaTitle: '',
  metaDescription: '',
};

function buildEmptyLocaleForms() {
  return Object.fromEntries(CONTENT_LOCALES.map((loc) => [loc, { ...EMPTY_LOCALE }]));
}

function CharLabel({ label, value, max }) {
  const len = (value || '').length;
  const over = len > max;
  return (
    <label>
      {label}: <span className={over ? 'char-over' : 'char-ok'}>{len}/{max} ký tự</span>
    </label>
  );
}

export default function AdminBlogEditorPage() {
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const postRouteId = routeId || (location.pathname.endsWith('/blog/new') ? 'new' : null);
  const isNew = postRouteId === 'new';
  const navigate = useNavigate();
  const { t } = useAdminLocale();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [loadError, setLoadError] = useState('');
  const [postId, setPostId] = useState(null);
  const [slugManual, setSlugManual] = useState(false);
  const [slugAuto, setSlugAuto] = useState(true);
  const [seoTab, setSeoTab] = useState('seo');
  const [form, setForm] = useState(EMPTY_POST);
  const [localeForms, setLocaleForms] = useState(buildEmptyLocaleForms);
  const [publishedAt, setPublishedAt] = useState(null);
  const [blogCategories, setBlogCategories] = useState(DEFAULT_BLOG_CATEGORIES);
  const [allPosts, setAllPosts] = useState([]);
  const revisionRef = useRef(null);
  const initialRef = useRef(null);
  const origin = useMemo(() => getSiteOrigin(), []);

  const patch = useCallback((updates) => {
    setForm((prev) => ({ ...prev, ...updates }));
  }, []);

  const patchRobots = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, robots: { ...prev.robots, [key]: value } }));
  }, []);

  const analysis = useMemo(() => analyzeBlogSeo(form, origin), [form, origin]);

  const slugConflict = useMemo(() => {
    const normalized = normalizeBlogSlug(form.slug);
    if (!normalized) return null;
    if (isReservedBlogPathSlug(normalized, blogCategories)) {
      return 'Slug trùng với danh mục blog hoặc không hợp lệ.';
    }
    const check = findBlogSlugConflict(allPosts, normalized, postId);
    if (check.conflict) {
      if (check.reason === 'duplicate') {
        return `Đường dẫn đã được dùng bởi "${check.post?.title || 'bài viết khác'}".`;
      }
      return 'Đường dẫn (slug) không hợp lệ.';
    }
    return null;
  }, [form.slug, allPosts, postId, blogCategories]);

  useEffect(() => {
    document.body.classList.add('admin-luxury');

   // Bản tham chiếu (trang quản trị) KHÔNG nạp font Public Sans mà để hệ thống
   // fallback về Segoe UI — giữ nguyên metrics chữ để layout khớp tuyệt đối.
   document.getElementById('admin-luxury-fonts')?.remove();

    if (!document.getElementById('fa-admin')) {
      const link = document.createElement('link');
      link.id = 'fa-admin';
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
      document.head.appendChild(link);
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    (async () => {
      const ok = await isAdminAuthenticated();
      if (!ok) {
        if (!cancelled) setLoading(false);
        navigate('/admin');
        return;
      }
      if (cancelled) return;

      invalidateAdminDataCache();
      const data = await loadWebsiteData(true, { strict: true });
      if (cancelled) return;
      ensureBlogData(data);
      revisionRef.current = data._cmsRevision;
      const categories = normalizeCategoryItems(data.blog?.categoryItems);
      setBlogCategories(categories);
      setAllPosts(data.blog?.posts || []);

      if (!isNew) {
        const found = (data.blog?.posts || []).find((p) => String(p.id) === String(postRouteId));
        if (!found) {
          showNotification('Không tìm thấy bài viết.', 'error');
          navigate('/admin/dashboard', { state: { section: 'blog' } });
          return;
        }
        const normalized = normalizePost(found);
        const loadedLocales = buildEmptyLocaleForms();
        CONTENT_LOCALES.forEach((loc) => {
          const block = found.locales?.[loc] || {};
          loadedLocales[loc] = { ...EMPTY_LOCALE, ...block };
        });
        setPostId(found.id);
        setForm(normalized);
        setLocaleForms(loadedLocales);
        setSlugManual(true);
        setSlugAuto(false);
        setPublishedAt(found.publishedAt || null);
        initialRef.current = { vi: normalized, locales: loadedLocales };
      } else {
        const presetSlug = searchParams.get('category');
        const presetCat = presetSlug ? getBlogCategoryBySlug(presetSlug, categories) : null;
        const defaultCat = categories[0] || DEFAULT_BLOG_CATEGORIES[0];
        const fresh = normalizePost({
          ...EMPTY_POST,
          id: createBlogPostId(),
          categorySlug: presetCat?.slug || defaultCat?.slug || EMPTY_POST.categorySlug,
          category: presetCat?.label || defaultCat?.label || EMPTY_POST.category,
        });
        setPublishedAt(null);
        setPostId(fresh.id);
        setForm(fresh);
        setLocaleForms(buildEmptyLocaleForms());
        setSlugAuto(true);
        setSlugManual(false);
        initialRef.current = { vi: fresh, locales: buildEmptyLocaleForms() };
      }

      if (!cancelled) setLoading(false);
    })().catch((err) => {
      console.error(err);
      if (!cancelled) {
        setLoadError('Không tải được dữ liệu bài viết từ server. Vui lòng thử lại.');
        showNotification('Không tải được trang chỉnh sửa bài viết.', 'error');
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      document.body.classList.remove('admin-luxury');
    };
  }, [postRouteId, isNew, navigate]);

  useEffect(() => {
    if (loading || loadError) return undefined;
    initLogout(); initVipSearch();
    const sidebar = document.getElementById('admin-sidebar');
    const open = document.getElementById('admin-header-menu-toggle');
    const close = document.getElementById('admin-sidebar-toggle');
    const setOpen = (value) => {
      sidebar?.classList.toggle('active', value);
      document.body.classList.toggle('admin-mobile-nav-open', value && window.innerWidth <= 1199);
      open?.setAttribute('aria-expanded', String(value));
    };
    const toggle = () => setOpen(!sidebar?.classList.contains('active'));
    const hide = () => setOpen(false);
    const outside = (e) => { if (!sidebar?.contains(e.target) && !open?.contains(e.target)) hide(); };
    const escape = (e) => { if (e.key === 'Escape') hide(); };
    open?.addEventListener('click', toggle);
    close?.addEventListener('click', hide);
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape);
    return () => {
      hide(); open?.removeEventListener('click', toggle); close?.removeEventListener('click', hide);
      document.removeEventListener('click', outside); document.removeEventListener('keydown', escape);
    };
  }, [loading, loadError, postRouteId]);

  useEffect(() => {
    if (!slugAuto || slugManual) return;
    patch({ slug: normalizeBlogSlug(slugifyText(form.title)) });
  }, [form.title, slugAuto, slugManual, patch]);

  const handleTitleChange = (title) => {
    patch({ title });
    if (slugAuto && !slugManual) {
      patch({ slug: normalizeBlogSlug(slugifyText(title)) });
    }
  };

  const buildPostPayload = (existingPost) => {
    const now = new Date().toISOString();
    const firstPublish = existingPost?.publishedAt || publishedAt || (form.status === 'draft' ? null : now);
    const visible = form.status === 'draft' ? false : (existingPost?.status === 'published' ? existingPost.visible !== false : true);
    const featured = existingPost ? Boolean(existingPost.featured) : false;

    return {
      id: postId,
      title: form.title.trim(),
      slug: form.slug.trim(),
      excerpt: form.excerpt.trim(),
      content: form.content,
      image: form.image || '/img/logo.jpg',
      focusKeyword: form.focusKeyword.trim(),
      metaTitle: form.metaTitle.trim() || form.title.trim(),
      metaKeywords: form.metaKeywords.trim(),
      metaDescription: form.metaDescription.trim() || form.excerpt.trim(),
      featured,
      visible,
      status: form.status === 'draft' ? 'draft' : 'published',
      robots: form.robots,
      schemaJson: form.schemaJson,
      locales: Object.fromEntries(
        CONTENT_LOCALES.map((loc) => {
          const block = localeForms[loc] || EMPTY_LOCALE;
          return [
            loc,
            {
              title: block.title.trim(),
              excerpt: block.excerpt.trim(),
              content: block.content,
              metaTitle: block.metaTitle.trim() || block.title.trim(),
              metaDescription: block.metaDescription.trim() || block.excerpt.trim(),
            },
          ];
        })
      ),
      categorySlug: form.categorySlug,
      category: form.category,
      publishedAt: firstPublish,
      updatedAt: now,
    };
  };

  const handleCategoryChange = (slug) => {
    const cat = getBlogCategoryBySlug(slug, blogCategories);
    if (!cat) return;
    patch({ categorySlug: cat.slug, category: cat.label });
  };

  const savePost = async (stay = false, { schemaJson: schemaOverride, successMessage } = {}) => {
    if (savingRef.current || loadError || !postId) return false;
    savingRef.current = true;
    setSaving(true);
    try {
    invalidateAdminDataCache();
    const previewData = await loadWebsiteData(true, { strict: true });
    if (previewData._cmsRevision !== revisionRef.current) { showNotification('Dữ liệu đã thay đổi ở phiên khác. Hãy sao chép nội dung chưa lưu trước khi tải lại.', 'error'); return false; }
    const existingPost = (previewData?.blog?.posts || []).find((p) => String(p.id) === String(postId));
    const payload = buildPostPayload(existingPost);
    if (!payload.title || !payload.slug) {
      showNotification('Vui lòng nhập tiêu đề và đường dẫn.', 'error');
      return false;
    }

    payload.slug = normalizeBlogSlug(payload.slug);
    if (!payload.slug) {
      showNotification('Đường dẫn (slug) không hợp lệ.', 'error');
      return false;
    }

    const categoryItems = normalizeCategoryItems(previewData?.blog?.categoryItems);
    if (isReservedBlogPathSlug(payload.slug, categoryItems)) {
      showNotification('Slug bài viết trùng với danh mục hoặc không hợp lệ.', 'error');
      return false;
    }

    const slugCheck = findBlogSlugConflict(previewData?.blog?.posts || [], payload.slug, payload.id);
    if (slugCheck.conflict) {
      const otherTitle = slugCheck.post?.title || 'bài viết khác';
      const msg =
        slugCheck.reason === 'duplicate'
          ? `Đường dẫn "/blog/${slugCheck.slug}" đã được dùng bởi "${otherTitle}". Vui lòng đổi slug.`
          : 'Đường dẫn (slug) không hợp lệ.';
      showNotification(msg, 'error');
      return false;
    }

    if (schemaOverride !== undefined) {
      payload.schemaJson = schemaOverride;
    }

      // One verified snapshot per save. Never write the fallback dataset.
      const data = { ...previewData, blog: { ...previewData.blog, posts: [...(previewData.blog?.posts || [])] } };
      ensureBlogData(data);

      const idx = data.blog.posts.findIndex((p) => String(p.id) === String(payload.id));
      if (idx >= 0) {
        if (data.blog.posts[idx].publishedAt) {
          payload.publishedAt = data.blog.posts[idx].publishedAt;
        }
        data.blog.posts[idx] = {
          ...data.blog.posts[idx],
          ...payload,
          locales: {
            ...(data.blog.posts[idx].locales || {}),
            ...(payload.locales || {}),
          },
        };
      } else {
        const dupIdx = data.blog.posts.findIndex(
          (p) => normalizeBlogSlug(p.slug) === payload.slug
        );
        if (dupIdx >= 0) {
          const otherTitle = data.blog.posts[dupIdx]?.title || 'bài viết khác';
          showNotification(
            `Đường dẫn "/blog/${payload.slug}" đã được dùng bởi "${otherTitle}". Vui lòng đổi slug.`,
            'error'
          );
          return false;
        }
        data.blog.posts.unshift(payload);
      }

      const { posts: preparedPosts, errors: blogPostErrors } = prepareBlogPostsForSave(data.blog.posts);
      if (blogPostErrors.length) {
        showNotification(blogPostErrors[0], 'error');
        return false;
      }
      data.blog.posts = preparedPosts;

      const result = await saveWebsiteData(data);
      if (!result?.success) {
        showNotification(result?.message || 'Lưu thất bại.', 'error');
        return false;
      }

      revisionRef.current = data._cmsRevision;
      setAllPosts(data.blog.posts);

      const savedPost = normalizePost(payload);
      setForm(savedPost);
      const savedLocales = buildEmptyLocaleForms();
      CONTENT_LOCALES.forEach((loc) => {
        savedLocales[loc] = { ...EMPTY_LOCALE, ...(payload.locales?.[loc] || {}) };
      });
      setLocaleForms(savedLocales);
      setPublishedAt(payload.publishedAt);
      initialRef.current = { vi: savedPost, locales: savedLocales };
      setPostId(payload.id);

      notifySaveSuccessNoReload(successMessage || 'Cập nhật dữ liệu thành công');
      if (!stay) {
        navigate('/admin/dashboard', { state: { section: 'blog' } });
      } else if (isNew) {
        navigate(`/admin/dashboard/blog/${encodeURIComponent(payload.id)}`, { replace: true });
      }
      return true;
    } catch (e) {
      showNotification(e.message || 'Lỗi khi lưu bài viết.', 'error');
      console.error(e);
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (savingRef.current) return;
    if (initialRef.current?.vi && window.confirm('Khôi phục nội dung lần lưu gần nhất? Các thay đổi chưa lưu sẽ bị bỏ.')) {
      setForm({ ...initialRef.current.vi });
      setLocaleForms({ ...buildEmptyLocaleForms(), ...(initialRef.current.locales || {}) });
      setSlugManual(!isNew);
      setSlugAuto(isNew);
    }
  };

  const handleGenerateSeo = () => {
    patch({
      metaTitle: form.metaTitle || form.title,
      metaDescription: form.metaDescription || form.excerpt,
    });
    showNotification('Đã điền SEO từ tiêu đề và mô tả.', 'success');
  };

  const handleGenerateSchema = async () => {
    if (!form.title.trim() || !form.slug.trim()) {
      showNotification('Vui lòng nhập tiêu đề và đường dẫn trước khi tạo schema.', 'error');
      return;
    }
    if (savingRef.current) return;
    try {
      const data = await loadWebsiteData(true, { strict: true });
      const existingPost = (data?.blog?.posts || []).find((p) => String(p.id) === String(postId));
      const json = schemaToJson(buildPostPayload(existingPost), data.seo || {}, origin);
      patch({ schemaJson: json });
      showNotification('Đã tạo Schema JSON. Nhấn Lưu để áp dụng.', 'success');
    } catch (error) {
      showNotification(error.message || 'Không tạo được schema.', 'error');
    }
  };

  const isDirty = Boolean(initialRef.current && (JSON.stringify(form) !== JSON.stringify(initialRef.current.vi) || JSON.stringify(localeForms) !== JSON.stringify(initialRef.current.locales)));
  useEffect(() => {
    if (!isDirty) return undefined;
    const onUnload = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [isDirty]);

  const confirmLeave = (event) => {
    if (savingRef.current || (isDirty && !window.confirm('Bài viết chưa lưu. Bạn có muốn rời trang?'))) {
      event?.preventDefault();
      return false;
    }
    return true;
  };

  if (loading) {
    return (
      <div className="admin-luxury-root blog-editor-loading">
        <p>Đang tải...</p>
      </div>
    );
  }

  if (loadError) return (
    <main className="admin-luxury-root blog-editor-loading" role="alert">
      <p>{loadError}</p>
      <button type="button" onClick={() => window.location.reload()}>Thử lại</button>{' '}
      <Link to="/admin/dashboard" state={{ section: 'blog' }}>Quay lại Blog</Link>
    </main>
  );

  const postThumbUrl = resolveAdminImageUrl(form.image);

  return (
    <div className="admin-luxury-root admin-v3 blog-editor-page">
      <AdminHeader activeSection="blog" onNavigateSection={(section) => { if (confirmLeave()) navigate('/admin/dashboard', { state: { section } }); }}>
        <Link to="/admin/dashboard" className="btn-preview" state={{ section: 'blog' }} data-section-link="blog" onClick={confirmLeave}>
          <i className="fas fa-arrow-left" /> Danh sách bài
        </Link>
      </AdminHeader>

      <main className="admin-main blog-editor-main-wrap">
        <div className="admin-container">
          <div className="blog-editor-sidebar-guard" style={{ display: 'contents' }} onClickCapture={(event) => { if (event.target.closest('a[href]')) { if (!confirmLeave(event)) event.stopPropagation(); } }}>
            <AdminSidebar activeSection="blog" useLinks />
          </div>
          <div className="admin-content blog-editor-admin-content">
            <div className="nas-page-title"><h4><span>Quản lý Blog</span><span className="nas-title-separator" aria-hidden="true"/>{isNew ? 'Thêm mới' : 'Chỉnh sửa'}</h4></div>
            <div className="blog-editor-sticky-bar">
              <div className="blog-editor-toolbar" role="toolbar" aria-label="Thao tác bài viết">
                <button
                  type="button"
                  className="btn-toolbar btn-save"
                  disabled={saving || Boolean(slugConflict)}
                  onClick={() => savePost(false)}
                >
                  <i className="fas fa-save" />
                  <span>{t('save')}</span>
                </button>
                <button
                  type="button"
                  className="btn-toolbar btn-save-stay"
                  disabled={saving || Boolean(slugConflict)}
                  onClick={() => savePost(true)}
                >
                  <i className="fas fa-check" />
                  <span>{t('saveStay')}</span>
                </button>
                <button type="button" className="btn-toolbar btn-reset" disabled={saving} onClick={handleReset}>
                  <i className="fas fa-undo" />
                  <span>{t('reset')}</span>
                </button>
                <button type="button" className="btn-toolbar btn-exit" onClick={(event) => { if (confirmLeave(event)) navigate('/admin/dashboard', { state: { section: 'blog' } }); }}>
                  <i className="fas fa-times" />
                  <span>{t('exit')}</span>
                </button>
              </div>
              <span className={`v3-state ${isDirty ? 'v3-state-draft' : 'v3-state-live'}`} role="status">{saving ? 'Đang lưu…' : isDirty ? 'Chưa lưu' : 'Không có thay đổi'}</span>
            </div>
            <fieldset disabled={saving} className="blog-editor-grid" style={{ border: 0, margin: 0, minWidth: 0 }}>
          <div className="blog-editor-col-main">
            <section className="blog-editor-card">
              <h2 className="blog-editor-card-title">
                {t('slug')} <small>({t('slugHint')})</small>
              </h2>
              <label className="checkbox-label blog-slug-auto">
                <input
                  type="checkbox"
                  checked={slugAuto}
                  onChange={(e) => {
                    setSlugAuto(e.target.checked);
                    if (e.target.checked) setSlugManual(false);
                  }}
                />
                {t('slugAuto')}
              </label>
              <div className="lang-tab active">{t('langVi')}</div>
              <p className="sample-url">
                {t('sampleUrl')}: <code>{analysis.sampleUrl}</code>
              </p>
              <input
                type="text"
                className={`blog-input${slugConflict ? ' blog-input--error' : ''}`}
                value={form.slug}
                onChange={(e) => {
                  setSlugManual(true);
                  patch({ slug: e.target.value });
                }}
                placeholder="rang-su-cercon-ht-tham-my-binh-loi-trung"
              />
              {slugConflict ? <p className="blog-slug-error">{slugConflict}</p> : <small className="helper-text">Khi đổi slug của bài đã xuất bản, hệ thống giữ URL cũ bằng chuyển hướng 301 nếu không có xung đột. Giữ nguyên URL nếu chỉ chỉnh tiêu đề.</small>}
            </section>

            <section className="blog-editor-card">
              <div className="blog-editor-card-head">
                <h2 className="blog-editor-card-title">{t('newsInfo')}</h2>
                <span className="translation-source-badge">VI · Nội dung gốc</span>
              </div>

                  <div className="form-group">
                    <label>Danh mục blog (cấp 1) *</label>
                    <select
                      className="blog-input"
                      value={form.categorySlug}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                    >
                      {blogCategories.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{t('title')} *</label>
                    <input
                      type="text"
                      className="blog-input"
                      value={form.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>{t('excerpt')}</label>
                    <textarea
                      className="blog-input"
                      rows={3}
                      value={form.excerpt}
                      onChange={(e) => patch({ excerpt: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>{t('content')}</label>
                    <RichTextEditor
                      key="vi"
                      disabled={saving}
                      value={form.content}
                      onChange={(html) => patch({ content: html })}
                      placeholder="Nhập nội dung bài viết..."
                      minHeight={510}
                    />
                  </div>

            </section>

            <section className="blog-editor-card">
              <div className="blog-editor-card-head">
                <h2 className="blog-editor-card-title">{t('seoContent')}</h2>
                <button type="button" className="btn-seo-auto" onClick={handleGenerateSeo}>
                  Tạo seo
                </button>
              </div>
              <div className="blog-seo-tabs">
                <button
                  type="button"
                  className={seoTab === 'seo' ? 'active' : ''}
                  onClick={() => setSeoTab('seo')}
                >
                  {t('seoTab')}
                </button>
                <button
                  type="button"
                  className={seoTab === 'advanced' ? 'active' : ''}
                  onClick={() => setSeoTab('advanced')}
                >
                  {t('advanced')}
                </button>
              </div>

              {seoTab === 'seo' ? (
                <div className="blog-seo-panel">
                  <div className="form-group">
                    <CharLabel label="SEO Title" value={form.metaTitle || form.title} max={70} />
                    <input
                      type="text"
                      className="blog-input"
                      value={form.metaTitle}
                      onChange={(e) => patch({ metaTitle: e.target.value })}
                      placeholder={form.title}
                    />
                  </div>
                  <div className="form-group">
                    <CharLabel label="SEO Keywords" value={form.metaKeywords} max={70} />
                    <input
                      type="text"
                      className="blog-input"
                      value={form.metaKeywords}
                      onChange={(e) => patch({ metaKeywords: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <CharLabel label="SEO Description" value={form.metaDescription || form.excerpt} max={160} />
                    <textarea
                      className="blog-input"
                      rows={3}
                      value={form.metaDescription}
                      onChange={(e) => patch({ metaDescription: e.target.value })}
                      placeholder={form.excerpt}
                    />
                  </div>

                  <div className="focus-kw-block">
                    <h3>{t('focusKw')}</h3>
                    <input
                      type="text"
                      className="blog-input"
                      value={form.focusKeyword}
                      onChange={(e) => patch({ focusKeyword: e.target.value })}
                      placeholder="Răng sứ cercon ht thẩm mỹ Bình Lợi Trung"
                    />
                    <div className={`seo-score-ring seo-score-${analysis.score >= 70 ? 'good' : analysis.score >= 40 ? 'warn' : 'bad'}`}>
                      <span className="seo-score-num">{analysis.score}</span>
                      <span className="seo-score-max">/100</span>
                    </div>
                    <p className="helper-text">Chọn từ khóa theo ý định tìm kiếm. Điểm checklist nội bộ, không phải điểm xếp hạng của Google.</p>
                    <ul className="seo-checklist">
                      {analysis.checks.map((c) => (
                        <li key={c.id} className={c.ok ? 'ok' : 'bad'}>
                          <i className={`fas ${c.ok ? 'fa-check-circle' : 'fa-times-circle'}`} />
                          <span>{c.hint || c.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="blog-seo-panel">
                  <h3 className="sub-section-title">Robots Meta</h3>
                  <div className="robots-grid">
                    <label className="checkbox-label">
                      <input
                        type="radio"
                        name="robots-index"
                        checked={form.robots.index}
                        onChange={() => patchRobots('index', true)}
                      />
                      Index
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="radio"
                        name="robots-index"
                        checked={!form.robots.index}
                        onChange={() => patchRobots('index', false)}
                      />
                      No Index
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={form.robots.nofollow}
                        onChange={(e) => patchRobots('nofollow', e.target.checked)}
                      />
                      No Follow
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={form.robots.noarchive}
                        onChange={(e) => patchRobots('noarchive', e.target.checked)}
                      />
                      No Archive
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={form.robots.noimageindex}
                        onChange={(e) => patchRobots('noimageindex', e.target.checked)}
                      />
                      No Image Index
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={form.robots.nosnippet}
                        onChange={(e) => patchRobots('nosnippet', e.target.checked)}
                      />
                      No Snippet
                    </label>
                  </div>
                </div>
              )}
            </section>

            <section className="blog-editor-card">
              <div className="blog-editor-card-head">
                <h2 className="blog-editor-card-title">
                  {t('schema')} <a href="https://schema.org/BlogPosting" target="_blank" rel="noopener noreferrer" className="schema-ref">{t('schemaRef')}</a>
                </h2>
                <button
                  type="button"
                  className="btn-seo-auto"
                  disabled={saving || Boolean(slugConflict)}
                  onClick={handleGenerateSchema}
                >
                  {t('schemaAuto')}
                </button>
              </div>
              <div className="lang-tab active">{t('langVi')}</div>
              <textarea
                className="blog-input blog-schema-json"
                rows={14}
                value={form.schemaJson}
                onChange={(e) => patch({ schemaJson: e.target.value })}
                spellCheck={false}
              />
            </section>
          </div>

          <aside className="blog-editor-sidebar">
            <section className="blog-editor-card blog-editor-card--media">
              <h3 className="blog-editor-card-title">Ảnh đại diện</h3>
              <div
                className={`blog-post-image-field${postThumbUrl ? ' has-image' : ''}`}
              >
                <div className="blog-post-image-preview">
                  {postThumbUrl ? (
                    <img src={postThumbUrl} alt="" className="blog-post-image-preview__img" />
                  ) : (
                    <div className="blog-post-image-preview__empty">
                      <i className="fas fa-image" aria-hidden="true" />
                      <span>Chưa có ảnh</span>
                    </div>
                  )}
                </div>
                <input type="hidden" id="blog-post-image" value={form.image || ''} readOnly />
                <button
                  type="button"
                  className="btn-vip-save btn-pick-media blog-post-image-pick"
                  onClick={(e) =>
                    openCloudinaryUpload(e.currentTarget, 'blog-post-image', (url) => patch({ image: url }))
                  }
                >
                  <i className="fas fa-images" /> Chọn từ thư viện
                </button>
                {postThumbUrl ? (
                  <button
                    type="button"
                    className="btn-preview blog-post-image-clear"
                    onClick={() => patch({ image: '' })}
                  >
                    Gỡ ảnh
                  </button>
                ) : null}
              </div>
              <p className="helper-text">Khuyến nghị 380×217px · jpg, png, webp</p>
            </section>

            <section className="blog-editor-card">
              <h3 className="blog-editor-card-title">Xuất bản</h3>
              <label htmlFor="blog-publish-status">Trạng thái bài viết</label>
              <select id="blog-publish-status" className="blog-input" value={form.status} onChange={(e) => patch({ status: e.target.value })}>
                <option value="published">Xuất bản</option>
                <option value="draft">Bản nháp (không công khai)</option>
              </select>
              <p className="helper-text">Trạng thái chỉ thay đổi sau khi nhấn Lưu. Bài nháp không hiển thị công khai.</p>
              {publishedAt ? (
                <p className="helper-text publish-date">
                  <i className="far fa-calendar" /> Đăng lúc:{' '}
                  {formatSiteDateTime(publishedAt, 'vi')}
                </p>
              ) : (
                <p className="helper-text">Ngày đăng sẽ được thiết lập khi xuất bản lần đầu.</p>
              )}
            </section>
          </aside>
            </fieldset>
          </div>
        </div>
      </main>
    </div>
  );
}
