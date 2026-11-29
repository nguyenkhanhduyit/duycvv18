import { useWebsiteData } from './hooks/useWebsiteData.js';
import { resolveRedirectTarget } from '../lib/redirectMatch.js';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import BlogCategoryRedirect from './components/routing/BlogCategoryRedirect.jsx';
const BlogPage = lazy(() => import('./pages/BlogPage.jsx'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage.jsx'));
import NotFoundPage from './pages/NotFoundPage.jsx';
import { LocaleBootstrap, LocaleUrlSync } from './components/routing/LocaleRouting.jsx';
import { isPublicHomePath } from './i18n/localePaths.js';
import { PREFIXED_LOCALES } from './i18n/localePaths.js';

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminBlogEditorPage = lazy(() => import('./pages/admin/AdminBlogEditorPage.jsx'));
const SiteIntegrations = lazy(() => import('./components/layout/SiteIntegrations.jsx'));
const SiteInspectGuard = lazy(() => import('./components/layout/SiteInspectGuard.jsx'));
import {
  getHomeLastSection,
  HOME_SECTION_HASH_IDS,
  rememberHomeSection,
  scrollToSectionWhenReady,
} from './utils/scrollToSection.js';
import { stripHashFromUrl } from './utils/stripHash.js';

function ScrollManager() {
  const { pathname, hash, state } = useLocation();
  const navigate = useNavigate();
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    const hashSection = hash?.replace('#', '') || '';
    const stateSection = state?.scrollTo || '';
    const pathChanged = prevPathRef.current !== pathname;
    const navType = performance.getEntriesByType('navigation')[0]?.type;
    const isReload = navType === 'reload';

    prevPathRef.current = pathname;

    if (hashSection && isPublicHomePath(pathname) && HOME_SECTION_HASH_IDS.has(hashSection)) {
      return scrollToSectionWhenReady(
        hashSection,
        () => {
          rememberHomeSection(hashSection);
          stripHashFromUrl();
        },
        { behavior: 'auto' }
      );
    }

    if (stateSection && isPublicHomePath(pathname) && HOME_SECTION_HASH_IDS.has(stateSection)) {
      return scrollToSectionWhenReady(
        stateSection,
        () => {
          rememberHomeSection(stateSection);
          navigate(pathname, { replace: true, state: {} });
        },
        { behavior: 'auto' }
      );
    }

    const savedSection = getHomeLastSection();
    if (
      !pathChanged &&
      isReload &&
      !hashSection &&
      !stateSection &&
      savedSection &&
      isPublicHomePath(pathname) &&
      HOME_SECTION_HASH_IDS.has(savedSection)
    ) {
      return scrollToSectionWhenReady(savedSection, () => rememberHomeSection(savedSection), {
        behavior: 'auto',
      });
    }

    if (pathChanged) {
      window.scrollTo(0, 0);
    }

    return undefined;
  }, [pathname, hash, state?.scrollTo, navigate]);

  return null;
}

function PublicRedirects(){const {pathname,search,hash}=useLocation();const {data,fromApi}=useWebsiteData();useEffect(()=>{if(!fromApi)return;const target=resolveRedirectTarget(window.location.href,data?.redirects);if(target)window.location.replace(target);},[pathname,search,hash,data,fromApi]);return null;}
function PublicRedirectGate(){const {pathname}=useLocation();return /^\/admin(?:\/|$)/i.test(pathname)?null:<PublicRedirects/>;}
function LocaleRoute({children}) {
  const { locale } = useParams();
  return PREFIXED_LOCALES.includes(locale) ? children : <NotFoundPage />;
}
export default function App() {
  return (
    <BrowserRouter>
      <PublicRedirectGate />
      <LocaleBootstrap />
      <LocaleUrlSync />
      <ScrollManager />
      <Suspense fallback={null}>
        <SiteIntegrations />
      </Suspense>
      <Suspense fallback={null}>
        <SiteInspectGuard />
      </Suspense>
      <Suspense fallback={<div className="route-loading" role="status" aria-label="Loading" />} >
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/category/:categorySlug" element={<BlogCategoryRedirect />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/:locale" element={<LocaleRoute><HomePage /></LocaleRoute>} />
        <Route path="/:locale/blog" element={<LocaleRoute><BlogPage /></LocaleRoute>} />
        <Route path="/:locale/blog/category/:categorySlug" element={<LocaleRoute><BlogCategoryRedirect /></LocaleRoute>} />
        <Route path="/:locale/blog/:slug" element={<LocaleRoute><BlogPostPage /></LocaleRoute>} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={null}>
              <AdminLoginPage />
            </Suspense>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <Suspense fallback={null}>
              <AdminDashboardPage />
            </Suspense>
          }
        />
        <Route
          path="/admin/dashboard/blog/:id"
          element={
            <Suspense fallback={null}>
              <AdminBlogEditorPage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
