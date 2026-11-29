import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { initAdminDashboard, cleanupAdminDashboard } from '../../admin/services/adminBridge.js';
import {
  activateAdminSection,
  ADMIN_SECTION_CHANGED_EVENT,
  readAdminActiveSection,
  syncMobileAdminNavState,
} from '../../admin/services/adminCore.js';
import { stripHashFromUrl } from '../../utils/stripHash.js';
import AdminDashboardBody from './AdminDashboardBody.jsx';
import '../../styles/admin.css';
import '../../styles/admin-vip.css';
import '../../styles/admin-save-reload.css';
import '../../styles/admin-dashboard-layout.css';
import '../../styles/admin-ux-pro.css';
import '../../styles/admin-tabler-icons.css';
import '../../styles/admin-reference-layout.css';
import '../../styles/admin-v3.css';
import '../../styles/admin-nasani.css';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState(readAdminActiveSection);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [attempt,setAttempt] = useState(0);
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

    useEffect(() => {
        stripHashFromUrl();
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

    const controller = new AbortController();
    setReady(false);setLoadError('');
    // Delay boot until StrictMode's simulated first mount has cleaned up.
    const timer=window.setTimeout(async()=>{
      try {
        const ok=await initAdminDashboard((...args)=>navigateRef.current(...args),controller.signal);
        if(!controller.signal.aborted && ok) setReady(true);
      } catch(error) {
        if(!controller.signal.aborted) setLoadError(error.message || 'Không tải được dữ liệu quản trị.');
      }
    },0);
    return () => {
      controller.abort();window.clearTimeout(timer);
      cleanupAdminDashboard();
      document.body.classList.remove('admin-luxury','admin-mobile-nav-open');
    };
  }, [attempt]);

  useEffect(() => {
    const onSectionChanged = (event) => {
      const sectionId = event.detail?.sectionId;
      // sectionId rỗng = đã thu gọn (không mở section nào) → phải cập nhật
      // để React gỡ class `active` khỏi section đang hiển thị.
      setActiveSection(sectionId || 'overview');
    };
    window.addEventListener(ADMIN_SECTION_CHANGED_EVENT, onSectionChanged);
    return () => window.removeEventListener(ADMIN_SECTION_CHANGED_EVENT, onSectionChanged);
  }, []);

  useEffect(() => {
    // React re-render can drop sidebar `.active` while body overlay class remains — sync to unblock clicks.
    syncMobileAdminNavState();
  }, [activeSection]);

  useEffect(() => {
    const section = location.state?.section;
    if (!ready || !section) return undefined;
    setActiveSection(section);
    try {
      sessionStorage.setItem('adminActiveSection', section);
    } catch {
      /* ignore */
    }
    const timer = window.setTimeout(() => {
      activateAdminSection(section);
      navigate(location.pathname, { replace: true, state: {} });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [ready, location.state?.section, location.pathname, navigate]);

  return (
    <div className="admin-luxury-root admin-v3">
      {!ready && <div className="v3-init-cover" role={loadError?'alert':'status'}><div><h2>{loadError?'Không tải được dữ liệu quản trị':'Đang mở không gian quản trị…'}</h2><p>{loadError || 'Đang xác minh phiên đăng nhập và đọc dữ liệu từ máy chủ.'}</p>{loadError && <><button type="button" className="v3-primary-link" onClick={()=>setAttempt(n=>n+1)}>Thử lại</button><a className="v3-outline-link" href="/admin">Đăng nhập lại</a></>}</div></div>}
      <div inert={!ready} aria-busy={!ready}><AdminDashboardBody activeSection={activeSection} /></div>
    </div>
  );
}
