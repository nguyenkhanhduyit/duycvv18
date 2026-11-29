import TranslationSettings from '../../components/admin/TranslationSettings.jsx';
import { refreshAdminAvatarPreview } from '../../admin/services/adminCore.js';
import HomeThemeFields from '../../components/admin/HomeThemeFields.jsx';
import { Link } from 'react-router-dom';
import AdminOverview, { AdminPageContext } from '../../components/admin/AdminOverview.jsx';
import AdminHeader from '../../components/admin/AdminHeader.jsx';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';

function editorSectionClass(sectionId, activeSection) {
  if (sectionId === 'blog') {
    const isActive =
      activeSection === 'blog' ||
      (typeof activeSection === 'string' && activeSection.startsWith('blog-cat-'));
    return `editor-section${isActive ? ' active' : ''}`;
  }
  if (sectionId === 'blog-categories') {
    const isActive =
      activeSection === 'blog-categories';
    return `editor-section${isActive ? ' active' : ''}`;
  }
  return `editor-section${activeSection === sectionId ? ' active' : ''}`;
}

/* eslint-disable jsx-a11y/anchor-is-valid */
export default function AdminDashboardBody({ activeSection = 'overview' }) {
  const sectionCls = (id) => editorSectionClass(id, activeSection);

  return (
    <>
          <AdminHeader activeSection={activeSection} />

          <main className="admin-main">
              <div className="admin-container">
                  <AdminSidebar activeSection={activeSection} />


                  <div className="admin-content">
                      <AdminPageContext section={activeSection} />
                      <section id="editor-overview" className={sectionCls('overview')}><AdminOverview /></section>
                      <section id="editor-hero" className={sectionCls('hero')}>
                          <div className="section-header">
                              <h2><i className="fas fa-home"></i> Chỉnh Sửa Trang Chủ</h2>
                              <button className="btn-save" onClick={() => window.saveContent('hero')}>
                                  <i className="fas fa-save"></i> Lưu Thay Đổi
                              </button>
                          </div>
      
                          <div className="editor-form">
                              <div className="form-group">
                                  <label>Badge Text</label>
                                  <input type="text" id="hero-badge" />
                              </div>
      
                              <div className="form-group">
                                  <label>Tiêu Đề Chính (Dòng 1)</label>
                                  <input type="text" id="hero-title-1" />
                              </div>
      
                              <div className="form-group">
                                  <label>Tiêu Đề Chính (Dòng 2 - Gradient)</label>
                                  <input type="text" id="hero-title-2" />
                              </div>
      
                              <div className="form-group">
                                  <label>Mô Tả</label>
                                  <textarea id="hero-subtitle" rows="3"></textarea>
                              </div>
      
                              <div className="form-group">
                                  <label>Danh Sách Từ Khóa Typing (mỗi dòng một từ khóa)</label>
                                  <textarea id="hero-typed-texts" rows="5"></textarea>
                              </div>
      
                              <h3 className="sub-section-title">Giao diện &amp; màu thương hiệu</h3>
                              <HomeThemeFields />
                              <h3 className="sub-section-title">Thống Kê</h3>
                              <div className="admin-stats-panel">
                                  <div className="admin-stats-panel__block admin-stats-panel__block--shared">
                                      <p className="admin-stats-panel__heading">
                                          Số liệu chung
                                          <span className="admin-stats-panel__badge">Mọi ngôn ngữ</span>
                                      </p>
                                      <p className="admin-stats-panel__hint">Con số hiển thị giống nhau trên site — chỉnh một lần, áp dụng VI / EN / 中文 / 日本語 / 한국어.</p>
                                      <div className="form-row form-row--stats">
                                          <div className="form-group">
                                              <label>Số Dự Án</label>
                                              <input type="number" id="hero-stat-projects" min="0" max="9999" />
                                          </div>
                                          <div className="form-group">
                                              <label>% Hài Lòng</label>
                                              <input type="number" id="hero-stat-satisfaction" min="0" max="100" />
                                          </div>
                                          <div className="form-group">
                                              <label>Số Năm Kinh Nghiệm</label>
                                              <input type="number" id="hero-stat-years" min="0" max="99" step="1" />
                                          </div>
                                      </div>
                                  </div>
                                  <div className="admin-stats-panel__block admin-stats-panel__block--labels">
                                      <p className="admin-stats-panel__heading">
                                          Nhãn hiển thị
                                          <span id="hero-stat-labels-locale" className="admin-stats-panel__badge admin-stats-panel__badge--locale">Tiếng Việt</span>
                                      </p>
                                      <p className="admin-stats-panel__hint">Đổi theo tab ngôn ngữ phía trên — ví dụ 中文: 成功项目, % 满意度, 年经验.</p>
                                      <div className="form-row form-row--stats">
                                          <div className="form-group">
                                              <label>Nhãn Dự Án</label>
                                              <input type="text" id="hero-stat-label-projects" placeholder="Dự Án Thành Công" />
                                          </div>
                                          <div className="form-group">
                                              <label>Nhãn Hài Lòng</label>
                                              <input type="text" id="hero-stat-label-satisfaction" placeholder="% Hài Lòng" />
                                          </div>
                                          <div className="form-group">
                                              <label>Nhãn Kinh Nghiệm</label>
                                              <input type="text" id="hero-stat-label-years" placeholder="Năm Kinh Nghiệm" />
                                          </div>
                                      </div>
                                  </div>
                              </div>
      
                              <h3 className="sub-section-title">Thông Tin Profile</h3>
                              <div className="form-group">
                                  <label>URL Ảnh Logo</label>
                                  <input type="text" id="hero-profile-image" className="media-url-readonly" readOnly placeholder="Chọn từ thư viện ảnh" />
                                  <button type="button" className="btn-add btn-cloudinary" onClick={(e) => window.openCloudinaryUpload(e.currentTarget, 'hero-profile-image')}>
                                      <i className="fas fa-images"></i> Chọn từ thư viện
                                  </button>
                              </div>
                              <div className="form-group">
                                  <label>Tên Chức Danh</label>
                                  <input type="text" id="hero-profile-title" />
                              </div>
                              <div className="form-group">
                                  <label>Kinh Nghiệm</label>
                                  <input type="text" id="hero-profile-experience" />
                              </div>
                              <div className="form-group">
                                  <label>Link Zalo</label>
                                  <input type="text" id="hero-zalo-link" />
                              </div>
                          </div>
                      </section>
      
                      
                      <section id="editor-services" className={sectionCls('services')}>
                          <div className="section-header">
                              <h2><i className="fas fa-briefcase"></i> Chỉnh Sửa Dịch Vụ</h2>
                              <button className="btn-save" onClick={() => window.saveContent('services')}>
                                  <i className="fas fa-save"></i> Lưu Thay Đổi
                              </button>
                          </div>
      
                          <div className="editor-form">
                              <div className="form-group">
                                  <label>Badge</label>
                                  <input type="text" id="services-badge" />
                              </div>
                              <div className="form-group">
                                  <label>Tiêu Đề</label>
                                  <input type="text" id="services-title" />
                              </div>
                              <div className="form-group">
                                  <label>Mô Tả</label>
                                  <textarea id="services-description" rows="2"></textarea>
                              </div>
      
                              <h3 className="sub-section-title">Danh Sách Dịch Vụ</h3>
                              <div id="services-list"></div>
                          </div>
                      </section>
      
                      
                      <section id="editor-benefits" className={sectionCls('benefits')}>
                          <div className="section-header">
                              <h2><i className="fas fa-star"></i> Chỉnh Sửa Ưu Điểm</h2>
                              <button className="btn-save" onClick={() => window.saveContent('benefits')}>
                                  <i className="fas fa-save"></i> Lưu Thay Đổi
                              </button>
                          </div>
      
                          <div className="editor-form">
                              <div className="form-group">
                                  <label>Badge</label>
                                  <input type="text" id="benefits-badge" />
                              </div>
                              <div className="form-group">
                                  <label>Tiêu Đề</label>
                                  <input type="text" id="benefits-title" />
                              </div>
                              <div className="form-group">
                                  <label>Mô Tả</label>
                                  <textarea id="benefits-description" rows="2"></textarea>
                              </div>
      
                              <h3 className="sub-section-title">Danh Sách Ưu Điểm</h3>
                              <div id="benefits-list"></div>
                          </div>
                      </section>
      
                      
                      <section id="editor-portfolio" className={sectionCls('portfolio')}>
                          <div className="section-header">
                              <h2><i className="fas fa-folder-open"></i> Chỉnh Sửa Dự Án</h2>
                              <button className="btn-save" onClick={() => window.saveContent('portfolio')}>
                                  <i className="fas fa-save"></i> Lưu Thay Đổi
                              </button>
                          </div>
      
                          <div className="editor-form">
                              <div className="form-group">
                                  <label>Badge</label>
                                  <input type="text" id="portfolio-badge" />
                              </div>
                              <div className="form-group">
                                  <label>Tiêu Đề</label>
                                  <input type="text" id="portfolio-title" />
                              </div>
                              <div className="form-group">
                                  <label>Mô Tả</label>
                                  <textarea id="portfolio-description" rows="2"></textarea>
                              </div>
      
                              <h3 className="sub-section-title">Danh Sách Dự Án</h3>
                              <div id="portfolio-list"></div>
                          </div>
                      </section>
      
                      
                      <section id="editor-testimonials" className={sectionCls('testimonials')}>
                          <div className="section-header">
                              <h2><i className="fas fa-comments"></i> Chỉnh Sửa Đánh Giá</h2>
                              <button className="btn-save" onClick={() => window.saveContent('testimonials')}>
                                  <i className="fas fa-save"></i> Lưu Thay Đổi
                              </button>
                          </div>
      
                          <div className="editor-form">
                              <div className="form-group">
                                  <label>Badge</label>
                                  <input type="text" id="testimonials-badge" />
                              </div>
                              <div className="form-group">
                                  <label>Tiêu Đề</label>
                                  <input type="text" id="testimonials-title" />
                              </div>
                              <div className="form-group">
                                  <label>Mô Tả</label>
                                  <textarea id="testimonials-description" rows="2"></textarea>
                              </div>
      
                              <h3 className="sub-section-title">Danh Sách Đánh Giá</h3>
                              <div id="testimonials-list"></div>
                          </div>
                      </section>
      
                      
                      <section id="editor-footer" className={sectionCls('footer')}>
                          <div className="section-header">
                              <h2><i className="fas fa-info-circle"></i> Chỉnh Sửa Footer</h2>
                              <button className="btn-save" onClick={() => window.saveContent('footer')}>
                                  <i className="fas fa-save"></i> Lưu Thay Đổi
                              </button>
                          </div>
      
                          <div className="editor-form">
                              <div className="form-group">
                                  <label>Mô Tả Công Ty</label>
                                  <textarea id="footer-description" rows="2"></textarea>
                              </div>
                              <div className="form-group">
                                  <label>Tên Thương Hiệu / Slogan (hiển thị trên header & footer)</label>
                                  <input type="text" id="footer-brand-name" />
                              </div>
                              <div className="form-group">
                                  <label>Icon Thương Hiệu (vương miện) — Tùy chỉnh</label>
                                  <label className="nas-inline-check"><input type="checkbox" id="footer-brand-icon-enabled" defaultChecked onChange={() => window.refreshBrandIconPreview?.()} /> Hiển thị icon thương hiệu</label>
                                  <input type="text" id="footer-brand-icon" className="media-url-readonly" readOnly placeholder="Chọn ảnh PNG/SVG trong thư viện" />
                                  <div className="brand-icon-admin-row">
                                      <div id="footer-brand-icon-preview" className="brand-icon-admin-preview" aria-hidden="true">
                                          <i className="fas fa-crown" />
                                      </div>
                                      <button type="button" className="btn-add btn-cloudinary" onClick={(e) => window.openCloudinaryUpload(e.currentTarget, 'footer-brand-icon', () => window.refreshBrandIconPreview && window.refreshBrandIconPreview())}>
                                          <i className="fas fa-images"></i> Chọn ảnh từ thư viện
                                      </button>
                                      <button type="button" className="btn-reset" onClick={() => {
                                          document.getElementById('footer-brand-icon').value = '';
                                          if (window.refreshBrandIconPreview) window.refreshBrandIconPreview();
                                      }}>
                                          <i className="fas fa-undo"></i> Dùng icon mặc định
                                      </button>
                                  </div>
                                  <p className="helper-text">Tải lên logo/icon riêng để thay thế vương miệng mặc định. Nên dùng ảnh vuông (PNG trong suốt).</p>
                              </div>
                              <div className="form-group">
                                  <label>Năm bản quyền (footer)</label>
                                  <input type="text" id="footer-copyright-year" inputMode="numeric" maxLength={4} placeholder="2025" />
                                  <p className="helper-text">Hiển thị trong dòng © Bản quyền [năm] … All rights reserved.</p>
                              </div>
      
                              <h3 className="sub-section-title">Thông Tin Liên Hệ</h3>
                              <div className="form-group">
                                  <label>Số Điện Thoại</label>
                                  <input type="text" id="footer-phone" />
                              </div>
                              <div className="form-group">
                                  <label>Email</label>
                                  <input type="email" id="footer-email" />
                              </div>
                              <div className="form-group">
                                  <label>Địa Chỉ</label>
                                  <textarea id="footer-address" rows="2"></textarea>
                              </div>
      
                              <h3 className="sub-section-title">Mạng Xã Hội</h3>
                              <p className="helper-text">Thêm các mạng xã hội hiển thị ở footer (Facebook, Zalo, TikTok...).</p>
                              <div id="footer-socials-list"></div>
                              <button type="button" className="btn-add" onClick={() => window.addFooterSocial()}>
                                  <i className="fas fa-plus"></i> Thêm Mạng Xã Hội
                              </button>
                          </div>
                      </section>
      
                      
                      <section id="editor-blog" className={sectionCls('blog')}>
                          <div className="section-header">
                              <h2><i className="fas fa-newspaper"></i> Quản Lý Blog</h2>
                              <button className="btn-save" onClick={() => window.saveContent('blog')}>
                                  <i className="fas fa-save"></i> Lưu
                              </button>
                          </div>
                          <div className="editor-form admin-blog-layout">
                              <div className="nas-list-toolbar button-man-card">
                                  <div className="nas-list-actions">
                                      <Link id="blog-new-post-link" to="/admin/dashboard/blog/new" className="nas-btn nas-add"><i className="fas fa-plus"/> Thêm mới</Link>
                                      <button id="nas-delete-posts" type="button" className="nas-btn nas-delete"><i className="fas fa-trash"/> Xóa đã chọn</button>
                                  </div>
                                  <div className="v3-filter-bar nas-list-filters"><div className="nas-search-field"><input id="v3-blog-search" className="v3-filter-control" type="search" placeholder="Tìm kiếm…" aria-label="Tìm bài viết"/></div><select id="v3-blog-status" className="v3-filter-control" aria-label="Trạng thái bài viết"><option value="all">Mọi trạng thái</option><option value="published">Đã xuất bản</option><option value="draft">Bản nháp / ẩn</option></select><button type="button" id="v3-blog-clear" className="nas-btn nas-neutral">Đặt lại</button><div className="nas-view-switch"><button type="button" id="nas-blog-table" aria-label="Dạng bảng" title="Dạng bảng">☷</button><button type="button" id="nas-blog-grid" aria-label="Dạng lưới" title="Dạng lưới">▦</button></div></div>
                              </div>
                              <div className="admin-panel nas-list-card">
                                  <div id="blog-posts-filter" className="admin-blog-filter" aria-label="Lọc theo danh mục" />
                                  <div className="admin-table-scroll" id="nas-blog-table-wrap">
                                      <table className="blog-posts-table">
                                          <thead>
                                              <tr>
                                                  <th className="nas-check"><input type="checkbox" id="nas-post-select-all" aria-label="Chọn tất cả trên trang"/></th><th>STT</th><th>Tiêu đề</th><th>Danh mục</th><th>Hình ảnh</th>
                                                  <th>Trên Blog</th>
                                                  <th>Trang chủ</th>
                                                  <th>SEO</th>
                                                  <th>Ngày đăng</th>
                                                  <th>Thao tác</th>
                                              </tr>
                                          </thead>
                                          <tbody id="blog-posts-tbody"></tbody>
                                      </table>
                                  </div>
                              </div>
                              <div id="blog-posts-pagination" className="blog-posts-pagination" aria-label="Phân trang danh sách bài viết" />
                              <details className="admin-panel nas-blog-settings">
                                  <summary className="admin-panel__title">Cài đặt trang Blog</summary>
                                  <div className="admin-form-grid">
                                      <div className="form-group">
                                          <label>Badge</label>
                                          <input type="text" id="blog-badge" />
                                      </div>
                                      <div className="form-group">
                                          <label>Tiêu đề</label>
                                          <input type="text" id="blog-title" />
                                      </div>
                                      <div className="form-group form-group--full">
                                          <label>Mô tả</label>
                                          <textarea id="blog-description" rows="2"></textarea>
                                      </div>
                                      <div className="form-group form-group--full">
                                          <div className="vip-toggle-row" data-toggle-target="blog-show-home">
                                              <span>Hiển thị khối blog trên trang chủ</span>
                                              <input type="checkbox" id="blog-show-home" defaultChecked hidden />
                                              <span className="vip-toggle on" />
                                          </div>
                                      </div>
                                  </div>
                                  <p className="helper-text helper-text--panel" style={{ marginTop: '1rem' }}>
                                      <strong>Trên Blog</strong> = hiện trong /blog · <strong>Trang chủ</strong> = hiện ở khối blog trên trang chủ.
                                      SEO từng bài chỉnh trong trang sửa riêng.
                                  </p>
                              </details>

                          </div>
                      </section>

                      <section id="editor-blog-categories" className={sectionCls('blog-categories')}>
                          <div className="section-header">
                              <h2><i className="fas fa-folder"></i> Quản lý / Danh mục cấp 1</h2>
                              <button className="btn-save" onClick={() => window.saveContent('blog')}>
                                  <i className="fas fa-save"></i> Lưu
                              </button>
                          </div>
                          <div className="editor-form blog-categories-layout">
                              <p className="helper-text helper-text--panel">
                                  Phân loại bài viết <strong>chỉ trong admin</strong> — không hiển thị trên trang /blog công khai.
                              </p>
                              <div className="blog-cat-top-bar">
                                  <div className="blog-cat-top-bar__actions">
                                      <button type="button" className="btn-vip-save" id="blog-cat-add-btn">
                                          <i className="fas fa-plus"></i> Thêm mới
                                      </button>
                                      <button type="button" className="btn-delete" id="blog-cat-delete-selected-btn">
                                          <i className="fas fa-trash"></i> Xóa đã chọn
                                      </button>
                                  </div>
                                  <label className="blog-cat-search" htmlFor="blog-cat-search">
                                      <i className="fas fa-search" aria-hidden="true" />
                                      <input type="search" id="blog-cat-search" placeholder="Tìm kiếm danh mục..." />
                                  </label>
                              </div>
                              <div className="admin-table-scroll blog-category-table-wrap">
                                  <table className="admin-table blog-category-table">
                                      <thead>
                                          <tr>
                                              <th className="blog-cat-col-check">
                                                  <input type="checkbox" id="blog-cat-select-all" aria-label="Chọn tất cả" />
                                              </th>
                                              <th>STT</th>
                                              <th>Tiêu đề</th>
                                              <th>Hình ảnh</th>
                                              <th>Hiển thị</th>
                                              <th>Thao tác</th>
                                          </tr>
                                      </thead>
                                      <tbody id="blog-category-tbody" />
                                  </table>
                              </div>
                              <div id="blog-category-pagination" className="blog-posts-pagination" aria-label="Phân trang danh mục" />
                              <div className="admin-panel blog-category-form-panel" id="blog-category-form-panel" hidden>
                                  <div className="blog-category-form-panel__head">
                                      <h3 className="admin-panel__title" id="blog-category-form-title">Thêm danh mục mới</h3>
                                      <button type="button" className="blog-category-form-panel__close" id="blog-cat-close-btn" aria-label="Đóng form">
                                          <i className="fas fa-times" />
                                      </button>
                                  </div>
                                  <div className="admin-form-grid blog-category-form">
                                      <div className="form-group">
                                          <label htmlFor="blog-cat-label">Tên danh mục</label>
                                          <input type="text" id="blog-cat-label" placeholder="VD: Tuyển Dụng" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="blog-cat-slug">Mã phân loại (slug)</label>
                                          <input type="text" id="blog-cat-slug" placeholder="tuyen-dung" />
                                      </div>
                                      <div className="form-group form-group--full">
                                          <label>Hình ảnh</label>
                                          <div className="blog-cat-image-field">
                                              <div className="blog-cat-image-preview" id="blog-cat-image-preview">
                                                  <div className="blog-cat-image-preview__empty">
                                                      <i className="fas fa-image" aria-hidden="true" />
                                                      <span>Chưa có ảnh</span>
                                                  </div>
                                              </div>
                                              <input type="hidden" id="blog-cat-image" />
                                              <button type="button" className="btn-vip-save btn-pick-media" id="blog-cat-pick-image">
                                                  <i className="fas fa-images" /> Chọn từ thư viện
                                              </button>
                                          </div>
                                      </div>
                                      <div className="form-group form-group--full blog-category-form__actions">
                                          <button type="button" className="btn-vip-save" id="blog-cat-save-btn">
                                              <i className="fas fa-plus"></i> Thêm danh mục
                                          </button>
                                          <button type="button" className="btn-preview" id="blog-cat-cancel-btn">
                                              Hủy
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </section>

                      <section id="editor-seo-onpage" className={sectionCls('seo-onpage')}>
                          <div className="section-header">
                              <h2><i className="fas fa-file-alt"></i> SEO Onpage</h2>
                              <button className="btn-save" onClick={() => window.saveContent('seo-onpage')}><i className="fas fa-save"></i> Lưu</button>
                          </div>
                          <div className="editor-form onpage-editor">
                              <p className="helper-text">Tối ưu meta + nội dung hiển thị trang chủ. Xem trước Desktop / Mobile / Mạng xã hội theo thời gian thực.</p>

                              <div className="onpage-home-layout">
                                  <div className="onpage-home-form">
                                      <h3 className="sub-section-title">Trang chủ — Meta &amp; từ khóa</h3>
                                      <div className="form-group">
                                          <label>Meta Title <span className="char-counter" id="seopage-home-title-counter">0/60</span></label>
                                          <input type="text" id="seopage-home-title" maxLength={120} />
                                      </div>
                                      <div className="form-group">
                                          <label>Focus Keyword</label>
                                          <input type="text" id="seopage-focus-keyword" placeholder="VD: thiết kế website Đà Nẵng" />
                                      </div>
                                      <div className="form-group">
                                          <label>Keywords (phụ)</label>
                                          <input type="text" id="seopage-home-keywords" />
                                      </div>
                                      <div className="form-group">
                                          <label>Meta Description — Desktop <span className="char-counter" id="seopage-home-desc-counter">0/160</span></label>
                                          <textarea id="seopage-home-desc" rows="3" maxLength={320}></textarea>
                                          <p className="helper-text">Mobile SERP: <span className="char-counter" id="seopage-home-desc-mobile-counter">0/120</span> (khuyến nghị ≤120 ký tự)</p>
                                      </div>
                                      <div className="form-group">
                                          <label>Ảnh chia sẻ (OG Image) — 1200×630px</label>
                                          <input type="text" id="seopage-og-image" className="media-url-readonly" readOnly placeholder="Chọn từ thư viện ảnh" />
                                          <button type="button" className="btn-add btn-cloudinary" onClick={(e) => window.openCloudinaryUpload(e.currentTarget, 'seopage-og-image', () => window.refreshHomeOnpageSeo?.())}>
                                              <i className="fas fa-images"></i> Chọn từ thư viện
                                          </button>
                                      </div>

                                      <div className="home-onpage-analysis">
                                          <h3 className="sub-section-title">Điểm Onpage trang chủ</h3>
                                          <p className="helper-text">Phân tích meta và nội dung theo ngôn ngữ đang sửa. Điểm checklist nội bộ, không phải điểm xếp hạng của Google.</p>
                                          <div id="home-onpage-score" className="seo-score-ring seo-score-warn">
                                              <span className="seo-score-num">0</span><span className="seo-score-max">/100</span>
                                          </div>
                                          <ul id="home-onpage-checklist" className="seo-checklist"></ul>
                                      </div>
                                  </div>

                                  <aside className="onpage-preview-panel" aria-label="Xem trước SEO trang chủ">
                                      <div className="onpage-device-tabs onpage-home-device-tabs" role="tablist">
                                          <button type="button" className="active" data-device="desktop" role="tab"><i className="fas fa-desktop"></i> Desktop</button>
                                          <button type="button" data-device="mobile" role="tab"><i className="fas fa-mobile-alt"></i> Mobile</button>
                                          <button type="button" data-device="social" role="tab"><i className="fas fa-share-alt"></i> Social</button>
                                      </div>

                                      <div id="home-preview-desktop" className="onpage-preview onpage-preview--desktop">
                                          <p className="onpage-preview-label">Google Search — Desktop</p>
                                          <div className="serp-card serp-card--desktop">
                                              <p className="serp-url" id="home-serp-desktop-url">yourdomain.com</p>
                                              <p className="serp-title" id="home-serp-desktop-title">Tiêu đề trang chủ...</p>
                                              <p className="serp-desc" id="home-serp-desktop-desc">Mô tả meta...</p>
                                          </div>
                                      </div>

                                      <div id="home-preview-mobile" className="onpage-preview onpage-preview--mobile" hidden>
                                          <p className="onpage-preview-label">Google Search — Mobile</p>
                                          <div className="serp-card serp-card--mobile">
                                              <p className="serp-url" id="home-serp-mobile-url">yourdomain.com</p>
                                              <p className="serp-title" id="home-serp-mobile-title">Tiêu đề trang chủ...</p>
                                              <p className="serp-desc" id="home-serp-mobile-desc">Mô tả meta...</p>
                                          </div>
                                      </div>

                                      <div id="home-preview-social" className="onpage-preview onpage-preview--social" hidden>
                                          <p className="onpage-preview-label">Xem trước khi chia sẻ MXH</p>
                                          <div className="og-card">
                                              <div className="og-card-image-wrap">
                                                  <img id="home-og-preview-image" src="/img/logo.jpg" alt="" />
                                              </div>
                                              <div className="og-card-body">
                                                  <p className="og-card-url" id="home-og-preview-url">yourdomain.com</p>
                                                  <p className="og-card-title" id="home-og-preview-title">Tiêu đề</p>
                                                  <p className="og-card-desc" id="home-og-preview-desc">Mô tả</p>
                                              </div>
                                          </div>
                                      </div>
                                  </aside>
                              </div>

                              <h3 className="sub-section-title onpage-blog-section-title">Trang Blog — Meta &amp; Onpage</h3>
                              <p className="helper-text">Tối ưu meta trang /blog. Xem trước Desktop / Mobile theo thời gian thực.</p>

                              <div className="onpage-home-layout onpage-blog-layout">
                                  <div className="onpage-home-form">
                                      <div className="form-group">
                                          <label>Meta Title Blog <span className="char-counter" id="seopage-blog-title-counter">0/60</span></label>
                                          <input type="text" id="seopage-blog-title" maxLength={120} />
                                      </div>
                                      <div className="form-group">
                                          <label>Keywords (phụ) — Blog</label>
                                          <input type="text" id="seopage-blog-keywords" />
                                      </div>
                                      <div className="form-group">
                                          <label>Meta Description Blog — Desktop <span className="char-counter" id="seopage-blog-desc-counter">0/160</span></label>
                                          <textarea id="seopage-blog-desc" rows="3" maxLength={320} />
                                          <p className="helper-text">Mobile SERP: <span className="char-counter" id="seopage-blog-desc-mobile-counter">0/120</span> (khuyến nghị ≤120 ký tự)</p>
                                      </div>
                                      <div className="form-group">
                                          <label>Ảnh chia sẻ Blog (OG) — 1200×630px</label>
                                          <p className="helper-text">Riêng cho trang /blog — khác ảnh trang chủ phía trên. Dùng khi share link /blog lên mạng xã hội.</p>
                                          <input type="text" id="seopage-blog-og-image" className="admin-media-url" placeholder="https://..." />
                                          <button type="button" className="btn-add btn-cloudinary" onClick={(e) => window.openCloudinaryUpload(e.currentTarget, 'seopage-blog-og-image', () => window.refreshBlogOnpageSeo?.())}>
                                              <i className="fas fa-images"></i> Chọn từ thư viện
                                          </button>
                                      </div>

                                      <div className="home-onpage-analysis blog-onpage-analysis">
                                          <h4 className="onpage-analysis-title">Điểm Onpage trang Blog</h4>
                                          <p className="helper-text">Phân tích meta và nội dung Blog. Điểm checklist nội bộ, không phải điểm xếp hạng của Google.</p>
                                          <div id="blog-onpage-score" className="seo-score-ring seo-score-warn">
                                              <span className="seo-score-num">0</span><span className="seo-score-max">/100</span>
                                          </div>
                                          <ul id="blog-onpage-checklist" className="seo-checklist" />
                                      </div>
                                  </div>

                                  <aside className="onpage-preview-panel" aria-label="Xem trước SEO trang Blog">
                                      <div className="onpage-device-tabs onpage-blog-device-tabs" role="tablist">
                                          <button type="button" className="active" data-device="desktop" role="tab"><i className="fas fa-desktop"></i> Desktop</button>
                                          <button type="button" data-device="mobile" role="tab"><i className="fas fa-mobile-alt"></i> Mobile</button>
                                          <button type="button" data-device="social" role="tab"><i className="fas fa-share-alt"></i> Social</button>
                                      </div>

                                      <div id="blog-preview-desktop" className="onpage-preview onpage-preview--desktop">
                                          <p className="onpage-preview-label">Google Search — Desktop (/blog)</p>
                                          <div className="serp-card serp-card--desktop">
                                              <p className="serp-url" id="blog-serp-desktop-url">yourdomain.com/blog</p>
                                              <p className="serp-title" id="blog-serp-desktop-title">Tiêu đề trang Blog...</p>
                                              <p className="serp-desc" id="blog-serp-desktop-desc">Mô tả meta Blog...</p>
                                          </div>
                                      </div>

                                      <div id="blog-preview-mobile" className="onpage-preview onpage-preview--mobile" hidden>
                                          <p className="onpage-preview-label">Google Search — Mobile (/blog)</p>
                                          <div className="serp-card serp-card--mobile">
                                              <p className="serp-url" id="blog-serp-mobile-url">yourdomain.com/blog</p>
                                              <p className="serp-title" id="blog-serp-mobile-title">Tiêu đề trang Blog...</p>
                                              <p className="serp-desc" id="blog-serp-mobile-desc">Mô tả meta Blog...</p>
                                          </div>
                                      </div>

                                      <div id="blog-preview-social" className="onpage-preview onpage-preview--social" hidden>
                                          <p className="onpage-preview-label">Xem trước khi chia sẻ MXH</p>
                                          <div className="og-card">
                                              <div className="og-card-image-wrap">
                                                  <img id="blog-og-preview-image" src="/img/logo.jpg" alt="" />
                                              </div>
                                              <div className="og-card-body">
                                                  <p className="og-card-url" id="blog-og-preview-url">yourdomain.com/blog</p>
                                                  <p className="og-card-title" id="blog-og-preview-title">Tiêu đề trang Blog...</p>
                                                  <p className="og-card-desc" id="blog-og-preview-desc">Mô tả meta Blog...</p>
                                              </div>
                                          </div>
                                      </div>
                                  </aside>
                              </div>
                          </div>
                      </section>
      
                      
                      <section id="editor-company" className={sectionCls('company')}>
                          <div className="section-header">
                              <h2><i className="fas fa-building"></i> Thông Tin Công Ty &amp; Tracking</h2>
                              <button className="btn-save" onClick={() => window.saveContent('company')}><i className="fas fa-save"></i> Lưu</button>
                          </div>
                          <div className="editor-form company-config-form">
                              <p className="helper-text company-config-intro">
                                  Các trường Meta title/description và phân tích SEO nằm tại mục <strong>SEO Onpage</strong>. Thông tin dưới đây dùng cho Schema.org, footer và các tích hợp khác.
                              </p>

                              <div className="company-config-stack">
                                  <div className="vip-card company-config-card">
                                      <h3 className="sub-section-title">Liên hệ &amp; địa chỉ</h3>
                                      <p className="helper-text">Áp dụng cho Footer, Google Maps và Schema.org.</p>
                                      <div className="form-group"><label htmlFor="company-address">Địa chỉ</label><textarea id="company-address" rows="2" /></div>
                                      <div className="form-group"><label htmlFor="company-email">Email</label><input type="email" id="company-email" /></div>
                                      <div className="form-group"><label htmlFor="company-hotline">Hotline</label><input type="text" id="company-hotline" /></div>
                                      <div className="form-group"><label htmlFor="company-phone">Điện thoại</label><input type="text" id="company-phone" /></div>
                                      <div className="form-group"><label htmlFor="company-website">Website</label><input type="url" id="company-website" /></div>
                                      <div className="form-group"><label htmlFor="company-fanpage">Fanpage Facebook</label><input type="url" id="company-fanpage" /></div>
                                      <div className="form-group"><label htmlFor="company-hours">Giờ làm việc</label><input type="text" id="company-hours" placeholder="Mo-Sa 08:00-20:00" /></div>
                                  </div>

                                  <div className="vip-card company-config-card">
                                      <h3 className="sub-section-title">Xác minh &amp; công cụ đo lường</h3>
                                      <div className="form-group">
                                          <label htmlFor="company-gwt">Google Search Console</label>
                                          <input type="text" id="company-gwt" placeholder="Mã google-site-verification hoặc thẻ meta đầy đủ" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-site-url">URL gốc của site</label>
                                          <input type="url" id="seo-site-url" placeholder="https://yourdomain.com" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-robots">Chỉ thị Robots</label>
                                          <select id="seo-robots">
                                              <option value="index, follow">index, follow</option>
                                              <option value="noindex, follow">noindex, follow</option>
                                              <option value="index, nofollow">index, nofollow</option>
                                              <option value="noindex, nofollow">noindex, nofollow</option>
                                          </select>
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="company-ga">Google Analytics 4 (GA4)</label>
                                          <input type="text" id="company-ga" placeholder="G-XXXXXXXXXX" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="company-gtm">Google Tag Manager (GTM)</label>
                                          <input type="text" id="company-gtm" placeholder="GTM-XXXXXXX" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="company-fb-pixel">Facebook Pixel</label>
                                          <input type="text" id="company-fb-pixel" placeholder="Tùy chọn" />
                                      </div>
                                  </div>

                                  <div className="vip-card company-config-card">
                                      <h3 className="sub-section-title">Bản đồ Google Maps</h3>
                                      <div className="form-group">
                                          <label htmlFor="company-map-embed">Mã iframe nhúng</label>
                                          <textarea id="company-map-embed" rows="4" placeholder={'<iframe src="https://www.google.com/maps/embed?pb=..." ...></iframe>'} />
                                      </div>
                                  </div>

                                  <div className="vip-card company-config-card">
                                      <h3 className="sub-section-title">Dữ liệu Schema.org</h3>
                                      <p className="helper-text">Tên, SĐT, email, địa chỉ, giờ mở cửa tự động lấy từ mục <strong>Liên hệ &amp; địa chỉ</strong>.</p>
                                      <div className="form-group">
                                          <label htmlFor="seo-schema-type">Loại doanh nghiệp</label>
                                          <select id="seo-schema-type">
                                              <option value="ProfessionalService">ProfessionalService</option>
                                              <option value="LocalBusiness">LocalBusiness</option>
                                              <option value="Person">Person</option>
                                              <option value="Organization">Organization</option>
                                              <option value="BeautySalon">BeautySalon</option>
                                          </select>
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-schema-job">Chức danh / Ngành nghề</label>
                                          <input type="text" id="seo-schema-job" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-site-name">Tên site (og:site_name)</label>
                                          <input type="text" id="seo-site-name" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-schema-price">Khoảng giá</label>
                                          <input type="text" id="seo-schema-price" placeholder="$$" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-schema-lat">Vĩ độ (latitude)</label>
                                          <input type="text" id="seo-schema-lat" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-schema-lng">Kinh độ (longitude)</label>
                                          <input type="text" id="seo-schema-lng" />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="seo-schema-sameas">Mạng xã hội liên kết (mỗi URL một dòng)</label>
                                          <textarea id="seo-schema-sameas" rows="3" />
                                      </div>
                                  </div>

                                  <div className="vip-card company-config-card">
                                      <h3 className="sub-section-title">Mã nhúng tùy chỉnh</h3>
                                      <p className="helper-text">Mã JS/HTML chèn trực tiếp vào site — dùng cho chatbot, pixel bổ sung, A/B testing…</p>
                                      <div className="form-group">
                                          <label htmlFor="company-head-js">Head (trước khi đóng thẻ &lt;/head&gt;)</label>
                                          <textarea id="company-head-js" rows="4" placeholder={'<script>...</script>'} />
                                      </div>
                                      <div className="form-group">
                                          <label htmlFor="company-body-js">Body (trước khi đóng thẻ &lt;/body&gt;)</label>
                                          <textarea id="company-body-js" rows="4" placeholder={'<script>...</script>'} />
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </section>
      
                      
                      <section id="editor-redirects" className={sectionCls('redirects')}>
                          <div className="section-header">
                              <h2><i className="fas fa-route"></i> Điều Hướng Link (301)</h2>
                              <button className="btn-save" onClick={() => window.saveContent('redirects')}><i className="fas fa-save"></i> Lưu</button>
                          </div>
                          <div className="editor-form">
                              <p className="helper-text">Chuyển hướng 301: URL cũ → URL mới. Nhập đường dẫn bắt đầu bằng / hoặc URL đầy đủ thuộc website ở cột nguồn. Nhấn Lưu để áp dụng.</p>
                              <div className="admin-redirects">
                                  <div className="admin-redirects-head" aria-hidden="true">
                                      <span>Từ URL</span>
                                      <span aria-hidden="true" />
                                      <span>Đến URL</span>
                                      <span />
                                  </div>
                                  <div id="redirects-list" className="admin-redirects-body" />
                              </div>
                              <button type="button" className="btn-add" onClick={() => window.addRedirectRow()}><i className="fas fa-plus"></i> Thêm redirect</button>
                          </div>
                      </section>
      
                      
                      <section id="editor-widgets-hotline" className={sectionCls('widgets-hotline')}>
                          <div className="section-header">
                              <h2><i className="fas fa-phone"></i> Cấu Hình Hotline</h2>
                              <button className="btn-save" onClick={() => window.saveContent('widgets')}><i className="fas fa-save"></i> Lưu</button>
                          </div>
                          <div className="editor-form vip-card-grid">
                              <div className="vip-card">
                                  <div className="vip-toggle-row" data-toggle-target="widget-hotline-enabled">
                                      <span>Hiển thị Hotline</span>
                                      <input type="checkbox" id="widget-hotline-enabled" hidden />
                                      <span className="vip-toggle"></span>
                                  </div>
                                  <div className="form-group"><label>Số điện thoại (nhiều số cách nhau bằng -)</label><input type="text" id="widget-hotline-phones" /></div>
                                  <div className="form-group">
                                      <label>Nhãn trợ năng (ẩn — không hiển thị trên site)</label>
                                      <input type="text" id="widget-hotline-title" placeholder="Để trống = chỉ hiện icon" />
                                  </div>
                                  <p className="helper-text">Icon điện thoại lắc lắc — màu luxury cố định (vàng champagne). Không hiển thị chữ &quot;Hotline&quot;.</p>
                              </div>
                              <div className="vip-card">
                                  <h4>Desktop</h4>
                                  <div className="vip-toggle-row" data-toggle-target="hotline-desktop-enabled"><span>Bật</span><input type="checkbox" id="hotline-desktop-enabled" defaultChecked hidden /><span className="vip-toggle on"></span></div>
                                  <div className="form-row">
                                      <div className="form-group"><label>Trái (px)</label><input type="number" id="hotline-desktop-left" value="40" /></div>
                                      <div className="form-group"><label>Phải (px)</label><input type="number" id="hotline-desktop-right" value="0" /></div>
                                      <div className="form-group"><label>Bottom (px)</label><input type="number" id="hotline-desktop-bottom" value="40" /></div>
                                  </div>
                              </div>
                              <div className="vip-card">
                                  <h4>Mobile</h4>
                                  <div className="vip-toggle-row" data-toggle-target="hotline-mobile-enabled"><span>Bật</span><input type="checkbox" id="hotline-mobile-enabled" hidden /><span className="vip-toggle"></span></div>
                                  <div className="form-row">
                                      <div className="form-group"><label>Trái (px)</label><input type="number" id="hotline-mobile-left" value="15" /></div>
                                      <div className="form-group"><label>Phải (px)</label><input type="number" id="hotline-mobile-right" value="0" /></div>
                                      <div className="form-group"><label>Bottom (px)</label><input type="number" id="hotline-mobile-bottom" value="40" /></div>
                                  </div>
                              </div>
                          </div>
                      </section>
      
                      
                      <section id="editor-widgets-social" className={sectionCls('widgets-social')}>
                          <div className="section-header">
                              <h2><i className="fas fa-share-alt"></i> Thanh Tiện Ích MXH</h2>
                              <button className="btn-save" onClick={() => window.saveContent('widgets')}><i className="fas fa-save"></i> Lưu</button>
                          </div>
                          <div className="editor-form vip-card-grid">
                              <div className="vip-card vip-card-span-full widget-social-main">
                                  <div className="widget-social-head">
                                      <label className="nas-inline-check"><input type="checkbox" id="widget-social-enabled" /> Hiển thị thanh tiện ích MXH</label>
                                      <p className="helper-text">Tone luxury cố định — màu nút theo loại kênh (vàng champagne).</p>
                                  </div>
                                  <div className="form-row">
                                      <div className="form-group">
                                          <label>Kích thước icon (px)</label>
                                          <input type="number" id="widget-social-icon-size" min="32" max="72" defaultValue="44" />
                                      </div>
                                      <div className="form-group">
                                          <label>Khoảng cách nút (px)</label>
                                          <input type="number" id="widget-social-gap" min="0" max="24" defaultValue="8" />
                                      </div>
                                      <div className="form-group">
                                          <label>Padding thanh (px)</label>
                                          <input type="number" id="widget-social-padding" min="0" max="24" defaultValue="8" />
                                      </div>
                                      <div className="form-group">
                                          <label>Bo góc thanh</label>
                                          <input type="text" id="widget-social-radius" placeholder="1rem" defaultValue="1rem" />
                                      </div>
                                  </div>
                                  <div className="widget-position-grid">
                                      <div className="widget-position-block">
                                          <h4>Desktop</h4>
                                          <label className="nas-inline-check"><input type="checkbox" id="social-desktop-enabled" defaultChecked /> Hiển thị trên Desktop</label>
                                          <div className="form-row form-row--compact">
                                              <div className="form-group"><label>Trái</label><input type="number" id="social-desktop-left" defaultValue="0" /></div>
                                              <div className="form-group"><label>Phải</label><input type="number" id="social-desktop-right" defaultValue="20" /></div>
                                              <div className="form-group"><label>Bottom</label><input type="number" id="social-desktop-bottom" defaultValue="95" /></div>
                                          </div>
                                      </div>
                                      <div className="widget-position-block">
                                          <h4>Mobile</h4>
                                          <label className="nas-inline-check"><input type="checkbox" id="social-mobile-enabled" /> Hiển thị trên Mobile</label>
                                          <div className="form-row form-row--compact">
                                              <div className="form-group"><label>Trái</label><input type="number" id="social-mobile-left" defaultValue="0" /></div>
                                              <div className="form-group"><label>Phải</label><input type="number" id="social-mobile-right" defaultValue="15" /></div>
                                              <div className="form-group"><label>Bottom</label><input type="number" id="social-mobile-bottom" defaultValue="10" /></div>
                                          </div>
                                      </div>
                                  </div>
                              </div>
                              <div className="vip-card vip-card-span-full">
                                  <h4>Danh sách kênh MXH</h4>
                                  <p className="helper-text">Tùy chỉnh từng nút: loại, link, icon, nhãn. Để trống — hệ thống dùng Zalo / Phone / Facebook từ Footer.</p>
                                  <div id="widget-social-items-list" />
                                  <button type="button" className="btn-add" onClick={() => window.addSocialBarItem()}>
                                      <i className="fas fa-plus" /> Thêm Kênh MXH
                                  </button>
                              </div>
                          </div>
                      </section>
      
                      
                      <section id="editor-widgets-popup" className={sectionCls('widgets-popup')}>
                          <div className="section-header">
                              <h2><i className="fas fa-window-restore"></i> Popup Quảng Cáo</h2>
                              <button className="btn-save" onClick={() => window.saveContent('widgets')}><i className="fas fa-save"></i> Lưu</button>
                          </div>
                          <div className="editor-form vip-card-grid">
                              <div className="vip-card">
                                  <h3 className="sub-section-title">Hiển thị</h3>
                                  <div className="vip-toggle-grid">
                                      <div className="vip-toggle-row" data-toggle-target="widget-popup-enabled">
                                          <div>
                                              <strong>Bật popup</strong>
                                              <p className="helper-text">Hiển thị popup khi khách truy cập vào site.</p>
                                          </div>
                                          <input type="checkbox" id="widget-popup-enabled" hidden />
                                          <span className="vip-toggle"></span>
                                      </div>
                                      <div className="vip-toggle-row" data-toggle-target="widget-popup-repeat">
                                          <div>
                                              <strong>Lặp lại mỗi phiên</strong>
                                              <p className="helper-text">Bật thì popup sẽ hiện lại khi khách tải lại trang.</p>
                                          </div>
                                          <input type="checkbox" id="widget-popup-repeat" hidden />
                                          <span className="vip-toggle"></span>
                                      </div>
                                  </div>
                              </div>

                              <div className="vip-card vip-card-span-full">
                                  <h3 className="sub-section-title">Nội dung popup</h3>
                                  <div className="form-group">
                                      <label>Tiêu đề</label>
                                      <input type="text" id="widget-popup-title" />
                                  </div>
                                  <div className="form-group">
                                      <label>Nội dung (hỗ trợ xuống dòng)</label>
                                      <textarea id="widget-popup-content" rows="4"></textarea>
                                  </div>
                                  <div className="form-group">
                                      <label>Liên kết (khi bấm nút)</label>
                                      <input type="url" id="widget-popup-link" placeholder="https://..." />
                                  </div>
                                  <div className="form-group">
                                      <label>Ảnh popup</label>
                                      <input type="text" id="widget-popup-image" className="media-url-readonly" readOnly placeholder="Chọn từ thư viện media" />
                                      <button type="button" className="btn-add btn-cloudinary" onClick={(e) => window.openCloudinaryUpload(e.currentTarget, 'widget-popup-image')}>
                                          <i className="fas fa-images"></i> Chọn từ thư viện
                                      </button>
                                      <p className="helper-text">Tỉ lệ khuyến nghị 16:9 — ảnh sẽ hiển thị phía trên nội dung popup.</p>
                                  </div>
                              </div>
                          </div>
                      </section>
      
                      
                      <section id="editor-media" className={sectionCls('media')}>
                          <div className="section-header section-header-static">
                              <h2><i className="fas fa-photo-video"></i> Thư Viện Media (Cloudinary)</h2>
                          </div>
      
                          <div className="editor-form">
                              <p className="helper-text">
                                  Ảnh &amp; video dùng trên website được chọn từ thư viện này. Chỉ upload ảnh hoặc video — không file khác.
                              </p>
                              <div className="media-library-toolbar">
                                  <div className="media-library-tabs" role="tablist">
                                      <button type="button" className="media-library-tab active" data-filter="image">
                                          <i className="fas fa-image" /> Ảnh
                                      </button>
                                      <button type="button" className="media-library-tab" data-filter="video">
                                          <i className="fas fa-video" /> Video
                                      </button>
                                  </div>
                                  <div className="media-library-upload-actions">
                                      <button type="button" className="btn-add btn-media-upload" onClick={() => window.openMediaLibraryUpload('image')}>
                                          <i className="fas fa-cloud-upload-alt" /> Tải ảnh
                                      </button>
                                      <button type="button" className="btn-add btn-media-upload" onClick={() => window.openMediaLibraryUpload('video')}>
                                          <i className="fas fa-film" /> Tải video
                                      </button>
                                  </div>
                              </div>
                              <div className="v3-filter-bar"><div className="nas-search-field"><input id="v3-media-search" className="v3-filter-control" type="search" placeholder="Tìm tên file, URL, Public ID…" aria-label="Tìm tài nguyên media"/></div><select id="v3-media-sort" className="v3-filter-control" aria-label="Sắp xếp tài nguyên"><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="name">Tên A–Z</option></select><button type="button" id="v3-media-grid" aria-pressed="true">Lưới</button><button type="button" id="v3-media-list" aria-pressed="false">Danh sách</button><button type="button" id="v3-media-clear">Đặt lại</button><button type="button" id="v3-media-refresh">Tải lại</button></div>
                              <p id="media-library-summary" className="nas-media-summary" role="status" aria-live="polite" />
                              <div id="media-library-list" />
                              <div id="media-library-pagination" />
                          </div>
                      </section>
      
      
                      
<section id="editor-languages" className={sectionCls('languages')}>
    <div className="section-header"><h2>Ngôn Ngữ Website</h2><button type="button" className="btn-save" onClick={() => window.saveContent('languages')}>Lưu Cấu Hình</button></div>
    <div className="editor-form"><TranslationSettings /></div>
</section>

<section id="editor-settings" className={sectionCls('settings')}>
                          <div className="section-header">
                              <h2><i className="fas fa-cog"></i> Cấu Hình Hệ Thống</h2>
                              <button className="btn-save" onClick={() => window.saveContent('settings')}>
                                  <i className="fas fa-save"></i> Lưu Cấu Hình
                              </button>
                          </div>

                          <div className="editor-form">
                              <h3 className="sub-section-title">Ảnh đại diện quản trị</h3>
                              <div className="nas-admin-avatar-field"><div id="admin-avatar-preview" className="nas-admin-avatar-preview">AD</div><div className="nas-admin-avatar-actions"><label htmlFor="admin-avatar">URL ảnh đại diện</label><input type="text" id="admin-avatar" placeholder="https://... hoặc /img/..." onInput={refreshAdminAvatarPreview}/><div className="nas-avatar-buttons"><button type="button" className="btn-add" onClick={e=>window.openCloudinaryUpload(e.currentTarget,'admin-avatar',refreshAdminAvatarPreview)}>Chọn ảnh</button><button type="button" className="btn-reset" onClick={()=>{document.getElementById('admin-avatar').value='';refreshAdminAvatarPreview();}}>Khôi phục</button></div></div></div>
                              <p className="helper-text">Nhấn Lưu Cấu Hình để cập nhật ảnh ở thanh quản trị.</p>
                              <h3 className="sub-section-title">Đổi Mật Khẩu Admin</h3>
                              <form onSubmit={(e) => { e.preventDefault(); window.changeAdminPassword(e); }} className="settings-form">
                                  <div className="form-group">
                                      <label>Mật Khẩu Hiện Tại</label>
                                      <input type="password" id="admin-current-password" />
                                  </div>
                                  <div className="form-group">
                                      <label>Mật Khẩu Mới</label>
                                      <input type="password" id="admin-new-password" />
                                  </div>
                                  <div className="form-group">
                                      <label>Nhập Lại Mật Khẩu Mới</label>
                                      <input type="password" id="admin-confirm-password" />
                                  </div>
                                  <button type="submit" id="btn-change-password" className="btn-save">
                                      <i className="fas fa-key"></i> Đổi Mật Khẩu
                                  </button>
                              </form>

                              <div className="settings-note">
                                  <p><strong>Lưu ý bảo mật:</strong> Mật khẩu mới được lưu trên server (KV Database) cùng với dữ liệu website, không lưu trong trình duyệt.</p>
                              </div>

                              <h3 className="sub-section-title">Cloudinary — Lưu Trữ Ảnh</h3>
                              <p className="helper-text">
                                  Thông tin kết nối tham khảo. Upload thực tế dùng API ký phía server và biến môi trường Cloudinary.
                              </p>
                              <div className="form-group">
                                  <label htmlFor="cloudinary-cloud-name">Cloud Name</label>
                                  <input type="text" id="cloudinary-cloud-name" placeholder="Ví dụ: nasani" />
                              </div>
                              <div className="form-group">
                                  <label htmlFor="cloudinary-upload-preset">Upload Preset (Unsigned)</label>
                                  <input type="text" id="cloudinary-upload-preset" placeholder="Ví dụ: unsigned_preset" />
                              </div>
                              <p className="helper-text">
                                  Bạn cần tạo một <strong>Unsigned Upload Preset</strong> trong Cloudinary (cho phép upload từ client) và dán tên + preset vào hai ô trên.
                              </p>
                          </div>
                      </section>


                      <section id="editor-site-lock" className={sectionCls('site-lock')}>
                          <div className="section-header">
                              <h2><i className="fas fa-lock"></i> Khoá Trang Chủ</h2>
                              <button className="btn-save" onClick={() => window.saveContent('site-lock')}>
                                  <i className="fas fa-save"></i> Lưu Cấu Hình Khoá
                              </button>
                          </div>

                          <div className="editor-form">
                              <div className="site-lock-control-card" data-state="off" id="site-lock-control-card">
                                  <div className="site-lock-control-card__header">
                                      <div className="site-lock-control-card__icon">
                                          <i className="fas fa-shield-halved" />
                                      </div>
                                      <div className="site-lock-control-card__heading">
                                          <div className="site-lock-control-card__title">Chế độ bảo trì</div>
                                          <div className="site-lock-control-card__subtitle">
                                              Khoá toàn bộ trang chủ + blog, hiển thị thông báo bảo trì
                                          </div>
                                      </div>
                                      <div className="site-lock-control-card__status" id="site-lock-status-badge">
                                          <span className="site-lock-control-card__status-dot" aria-hidden="true" />
                                          <span className="site-lock-control-card__status-label">Đang mở</span>
                                      </div>
                                  </div>

                                  <button
                                      type="button"
                                      className="site-lock-cta"
                                      id="site-lock-cta"
                                      onClick={() => {
                                          const input = document.getElementById('site-lock-enabled');
                                          if (input) {
                                              input.checked = !input.checked;
                                              input.dispatchEvent(new Event('change', { bubbles: true }));
                                          }
                                      }}
                                  >
                                      <span className="site-lock-cta__icon" aria-hidden="true">
                                          <i className="fas fa-lock site-lock-cta__icon-off" />
                                          <i className="fas fa-lock-open site-lock-cta__icon-on" />
                                      </span>
                                      <span className="site-lock-cta__body">
                                          <span className="site-lock-cta__title">Bật / Tắt chế độ bảo trì</span>
                                          <span className="site-lock-cta__hint">
                                              Đổi trạng thái, sau đó nhấn Lưu để áp dụng
                                          </span>
                                      </span>
                                      <span className="site-lock-cta__indicator" aria-hidden="true">
                                          <span className="site-lock-cta__knob" />
                                      </span>
                                  </button>
                              </div>

                              <input
                                  type="checkbox"
                                  id="site-lock-enabled"
                                  className="site-lock-hidden-input"
                                  aria-hidden="true"
                                  tabIndex={-1}
                              />

                              <div className="form-group">
                                  <label htmlFor="site-lock-title">Tiêu đề thông báo</label>
                                  <input type="text" id="site-lock-title" placeholder="Website tạm thời đang được bảo trì" />
                              </div>
                              <div className="form-group">
                                  <label htmlFor="site-lock-message">Nội dung thông báo</label>
                                  <textarea id="site-lock-message" rows="4" placeholder="Mô tả lý do bảo trì..."></textarea>
                              </div>

                              <div className="settings-note">
                                  <p><i className="fas fa-info-circle"></i> Sau khi lưu, mọi tab đang mở trang chủ/blog sẽ tự động khoá trong vòng vài giây. Khoá sẽ duy trì cho đến khi bạn tắt.</p>
                              </div>
                          </div>
                      </section>
                  </div>
              </div>
          </main>
      
          
          <div id="notification" className="notification"></div>
    </>
  );
}
