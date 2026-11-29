import { safeImageUrl } from '../../../lib/socialLinks.js';
import AdminIcon from './AdminIcon.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminTheme } from '../../hooks/useAdminTheme.js';
import { activateAdminSection, getAdminDataCache } from '../../admin/services/adminCore.js';

/** Định dạng ngày ngắn gọn cho danh sách thông báo. */
function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

const SHORTCUTS = [
  { id: 'overview', icon: 'ti-chart-bar', title: 'Tổng quan', desc: 'Thống kê & tổng quan' },
  { id: 'blog', icon: 'ti-news', title: 'Quản lý bài viết', desc: 'Viết & xuất bản' },
  { id: 'media', icon: 'ti-photo-video', title: 'Thư viện media', desc: 'Hình ảnh & video' },
  { id: 'languages', icon: 'ti-globe', title: 'Ngôn ngữ', desc: 'Ngôn ngữ hiển thị website' },
  { id: 'settings', icon: 'ti-settings', title: 'Cấu hình', desc: 'Thông tin hệ thống' },
];

const THEME_OPTIONS = [
  { id: 'light', icon: 'ti-sun', label: 'Light' },
  { id: 'dark', icon: 'ti-moon', label: 'Dark' },
  { id: 'system', icon: 'ti-device-desktop', label: 'System' },
];



function AdminAvatar({url}){const src=safeImageUrl(url);const [failed,setFailed]=useState('');return src&&failed!==src?<img className="nas-admin-avatar-img" src={src} alt="" onError={()=>setFailed(src)}/>:<AdminIcon name="user"/>;}
export default function AdminHeader({ children, onNavigateSection, activeSection = 'overview' }) {
  const { theme, setTheme } = useAdminTheme();
  const [themeOpen, setThemeOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [data, setData] = useState(() => getAdminDataCache());
  const userRef = useRef(null);
  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const shortcutRef = useRef(null);
  const themeRef = useRef(null);

  /* Lấy dữ liệu website để đổ badge thông báo (bài nháp / bài mới). */
  useEffect(() => {
    const onLoaded = (e) => {
      setData(e?.detail || getAdminDataCache());
    };
    window.addEventListener('admin-data-loaded', onLoaded);
    setData(getAdminDataCache());
    return () => window.removeEventListener('admin-data-loaded', onLoaded);
  }, []);

  const notifications = useMemo(() => {
    const posts = Array.isArray(data?.blog?.posts) ? data.blog.posts : [];
    const drafts = posts.filter((p) => p.status === 'draft' || p.visible === false);
    const items = posts
      .slice()
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        title: p.title || 'Bài viết chưa có tiêu đề',
        date: formatDate(p.publishedAt || p.updatedAt),
        draft: p.status === 'draft' || p.visible === false,
      }));
    return { items, draftCount: drafts.length, total: posts.length };
  }, [data]);

  /* Đóng dropdown khi click ra ngoài. */
  useEffect(() => {
    if (!userOpen && !notifOpen && !shortcutsOpen && !themeOpen) return undefined;

    const onDocClick = (e) => {
      if (userOpen && userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (shortcutsOpen && shortcutRef.current && !shortcutRef.current.contains(e.target)) {
        setShortcutsOpen(false);
      }
      if (themeOpen && themeRef.current && !themeRef.current.contains(e.target)) {
        setThemeOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setUserOpen(false);
        setNotifOpen(false);
        setShortcutsOpen(false);
        setThemeOpen(false);
      }
    };

    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userOpen, notifOpen, shortcutsOpen, themeOpen]);

  /* Đóng ô tìm kiếm khi click ra ngoài + phím tắt Ctrl+/ */
  useEffect(() => {
    if (searchOpen) document.getElementById('vip-admin-search')?.focus();
    else {
      const input = document.getElementById('vip-admin-search');
      if (input && input.value) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); }
    }

    const onDocClick = (e) => {
      if (searchOpen && searchRef.current && !searchRef.current.contains(e.target) && !e.target.closest?.('#admin-sidebar')) {
        setSearchOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
      if (e.key === '/' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => {
          document.getElementById('vip-admin-search')?.focus();
        }, 0);
      }
    };

    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen]);

  const closeAll = useCallback(() => {
    setUserOpen(false);
    setNotifOpen(false);
    setShortcutsOpen(false);
    setThemeOpen(false);
  }, []);

  /**
   * Mở/đóng một dropdown mà vẫn giữ đúng trạng thái "toggle":
   * click lần 1 mở, click lần 2 thu lại (không bị reset rồi đảo ngược).
   * Các dropdown khác luôn được đóng lại để không bị chồng lên nhau.
   */
  const toggleDropdown = useCallback((which) => {
    setUserOpen((v) => (which === 'user' ? !v : false));
    setNotifOpen((v) => (which === 'notif' ? !v : false));
    setShortcutsOpen((v) => (which === 'shortcuts' ? !v : false));
    setThemeOpen((v) => (which === 'theme' ? !v : false));
  }, []);

  /** Chuyển tới section tương ứng rồi đóng mọi dropdown. */
  const goToSection = useCallback(
    (sectionId) => {
      closeAll();
      if (onNavigateSection) onNavigateSection(sectionId);
      else window.setTimeout(() => activateAdminSection(sectionId), 0);
    },
    [closeAll, onNavigateSection]
  );

  return (
    <header className="admin-header">
      <div className="admin-header-content">
        <div className="admin-header__left">
          <div className="layout-menu-toggle">
            <button
              type="button"
              className="nav-item nav-link admin-header-menu-toggle"
              id="admin-header-menu-toggle"
              aria-label="Mở menu quản trị"
              aria-expanded="false"
              aria-controls="admin-sidebar"
            >
              <AdminIcon name="menu-2"/>
            </button>
          </div>

          <span className="v3-header-context"><AdminIcon name="user"/> <strong>Xin chào: Admin</strong></span>

          <div className="admin-header__search-wrap" ref={searchRef}>
            <div className="navbar-search-wrapper">
              <button
                type="button"
                className="nav-item nav-link search-toggler"
                onClick={() => setSearchOpen((v) => !v)}
                aria-expanded={searchOpen}
              >
                <AdminIcon name="search"/>
                <span className="admin-header__search-label">Tìm kiếm (Ctrl+/)</span>
              </button>
            </div>

            <div className={`search-input-wrapper${searchOpen ? ' is-open' : ''}`}>
              <div className="twitter-typeahead">
                <input
                  type="search"
                  id="vip-admin-search"
                  placeholder="Tìm menu (Ctrl+/)"
                  aria-label="Tìm menu quản trị"
                  aria-describedby="vip-admin-search-status"
                />
                <button
                  type="button"
                  className="search-toggler admin-header__search-close"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Đóng tìm kiếm"
                ><AdminIcon name="x"/></button>
              </div>
              <div id="vip-admin-search-status" role="status" aria-live="polite" style={{ fontSize: '.75rem', padding: '0 .5rem' }} />
            </div>
          </div>
        </div>

        <div className="admin-header__right">


          {children}

          <div className="nav-item me-2 me-xl-0">
            <a
              href="/"
              className="nav-link admin-header__icon-btn"
              target="_blank"
              rel="noopener noreferrer"
              title="Xem website"
              aria-label="Xem website"
            >
              <AdminIcon name="globe"/>
            </a>
          </div>

          {/* Bật/tắt giao diện sáng - tối - theo hệ thống */}
          <div className="nav-item dropdown admin-header__theme" ref={themeRef}>
            <button
              type="button"
              className="nav-link dropdown-toggle hide-arrow admin-header__icon-btn"
              aria-haspopup="menu"
              aria-expanded={themeOpen}
              title="Đổi giao diện"
              onClick={(e) => {
                e.stopPropagation();
                toggleDropdown('theme');
              }}
            >
              {/* Bản tham chiếu luôn hiển thị icon mặt trăng cho nút đổi giao diện */}
              <AdminIcon name="moon"/>
            </button>

            <ul
              className={`admin-header__dropdown admin-header__dropdown--theme dropdown-menu dropdown-menu-end${themeOpen ? ' show' : ''}`}
              role="menu"
            >
              {THEME_OPTIONS.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    className={`dropdown-item admin-header__theme-item${
                      theme === option.id ? ' active' : ''
                    }`}
                    role="menuitem"
                    onClick={() => {
                      setTheme(option.id);
                      setThemeOpen(false);
                    }}
                  >
                    <span className="align-middle">
                      <AdminIcon name={option.icon} className="me-2"/>
                      {option.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Liên kết nhanh */}
          <div className="nav-item dropdown admin-header__shortcuts" ref={shortcutRef}>
            <button
              type="button"
              className="nav-link dropdown-toggle hide-arrow admin-header__icon-btn"
              aria-haspopup="menu"
              aria-label="Liên kết nhanh"
              aria-expanded={shortcutsOpen}
              onClick={(e) => {
                e.stopPropagation();
                toggleDropdown('shortcuts');
              }}
            >
              <AdminIcon name="layout-grid-add"/>
            </button>

            <div
              className={`admin-header__dropdown admin-header__dropdown--shortcuts dropdown-menu dropdown-menu-end${shortcutsOpen ? ' show' : ''}`}
            >
              <div className="dropdown-menu-header border-bottom">
                <div className="dropdown-header d-flex align-items-center py-3">
                  <h5 className="text-body mb-0 me-auto">Liên kết nhanh</h5>
                </div>
              </div>
              <div className="admin-header__shortcuts-list">
                {SHORTCUTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="admin-header__shortcut"
                    onClick={() => goToSection(item.id)}
                  >
                    <span className="admin-header__shortcut-icon">
                      <AdminIcon name={item.icon}/>
                    </span>
                    <span className="admin-header__shortcut-text">
                      <span className="admin-header__shortcut-title">{item.title}</span>
                      <span className="admin-header__shortcut-desc">{item.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Thông báo */}
          <div className="nav-item dropdown admin-header__notif" ref={notifRef}>
            <button
              type="button"
              className="nav-link dropdown-toggle hide-arrow admin-header__icon-btn"
              aria-haspopup="menu"
              aria-label="Thông báo"
              aria-expanded={notifOpen}
              onClick={(e) => {
                e.stopPropagation();
                toggleDropdown('notif');
              }}
            >
              <AdminIcon name="bell"/>
              {notifications.draftCount > 0 ? (
                <span className="admin-header__icon-badge">{notifications.draftCount}</span>
              ) : null}
            </button>

            <ul
              className={`admin-header__dropdown admin-header__dropdown--notif dropdown-menu dropdown-menu-end${notifOpen ? ' show' : ''}`}
              role="menu"
            >
              <li className="dropdown-menu-header border-bottom">
                <div className="dropdown-header d-flex align-items-center py-3">
                  <h5 className="text-body mb-0 me-auto">Thông báo</h5>
                  <span className="admin-header__dropdown-meta">
                    {notifications.total} bài viết
                  </span>
                </div>
              </li>
              <li className="admin-header__notif-list">
                {notifications.items.length === 0 ? (
                  <p className="admin-header__notif-empty">Chưa có thông báo nào.</p>
                ) : (
                  notifications.items.map((item) => (
                    <Link
                      key={item.id}
                      to={`/admin/dashboard/blog/${item.id}`}
                      className="admin-header__notif-item"
                      role="menuitem"
                      onClick={() => setNotifOpen(false)}
                    >
                      <span className="admin-header__notif-icon">
                        <AdminIcon name="bell"/>
                      </span>
                      <span className="admin-header__notif-copy">
                        <span className="admin-header__notif-title">{item.title}</span>
                        <span className="admin-header__notif-sub">
                          {item.draft ? 'Bản nháp' : 'Đã xuất bản'} · {item.date}
                        </span>
                      </span>
                    </Link>
                  ))
                )}
              </li>
            </ul>
          </div>

          {/* Tài khoản */}
          <div className="nav-item dropdown admin-header__user" ref={userRef}>
            <button
              type="button"
              className="nav-link dropdown-toggle hide-arrow admin-header__user-toggle"
              aria-haspopup="menu"
              aria-expanded={userOpen}
              onClick={(e) => {
                e.stopPropagation();
                toggleDropdown('user');
              }}
            >
              <span className="avatar avatar-online">
                <AdminAvatar url={data?.settings?.adminAvatar}/>
              </span>
            </button>

            <ul
              className={`admin-header__dropdown dropdown-menu dropdown-menu-end${userOpen ? ' show' : ''}`}
              role="menu"
            >
              <li>
                <a className="dropdown-item admin-header__dropdown-user" href="/admin/dashboard" role="menuitem">
                  <span className="admin-header__dropdown-avatar">
                    <span className="avatar avatar-online">
                      <AdminAvatar url={data?.settings?.adminAvatar}/>
                    </span>
                  </span>
                  <span className="admin-header__dropdown-user-text">
                    <span className="fw-medium d-block text-capitalize">Administrator</span>
                  </span>
                </a>
              </li>
              <li>
                <div className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => goToSection('widgets-hotline')}
                  role="menuitem"
                >
                  <AdminIcon name="phone"/>{' '}
                  <span className="align-middle">Cấu hình điện thoại</span>
                </button>
              </li>
              <li>
                <div className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => goToSection('widgets-social')}
                  role="menuitem"
                >
                  <AdminIcon name="social"/>{' '}
                  <span className="align-middle">Cấu hình mạng xã hội</span>
                </button>
              </li>
              <li>
                <div className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => goToSection('widgets-popup')}
                  role="menuitem"
                >
                  <AdminIcon name="device-camera-phone"/>{' '}
                  <span className="align-middle">Cấu hình popup</span>
                </button>
              </li>
              <li>
                <div className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => goToSection('settings')}
                  role="menuitem"
                >
                  <AdminIcon name="settings"/>{' '}
                  <span className="align-middle">Cấu hình chung</span>
                </button>
              </li>
              <li>
                <div className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => goToSection('media')}
                  role="menuitem"
                >
                  <AdminIcon name="photo"/>{' '}
                  <span className="align-middle">Quản lý file, hình ảnh</span>
                </button>
              </li>
              <li>
                <div className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item admin-header__dropdown-item--danger"
                  id="logout-btn"
                  role="menuitem"
                >
                  <AdminIcon name="logout"/>{' '}
                  <span className="align-middle">Đăng xuất</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}
