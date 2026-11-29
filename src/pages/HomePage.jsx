import {localeDirection} from '../../lib/languageCatalog.js';
import { normalizeHomeTheme, homeThemeStyle } from '../../lib/homeTheme.js';
import '../styles/home-theme.css';
import { useEffect, useMemo, useState } from 'react';
import BackToTop from '../components/layout/BackToTop.jsx';
import CompanyMap from '../components/layout/CompanyMap.jsx';
import Footer from '../components/layout/Footer.jsx';
import Header from '../components/layout/Header.jsx';
import { readHomeBootstrap } from '../utils/dataService.js';
import { localizeWebsiteData } from '../utils/localizeData.js';
import { useNearViewportAssets } from '../hooks/useNearViewportAssets.js';
import ScrollProgress from '../components/layout/ScrollProgress.jsx';
import SiteLockGuard from '../components/layout/SiteLockGuard.jsx';
import WebsiteWidgets from '../components/widgets/WebsiteWidgets.jsx';
import BenefitsSection from '../components/home/BenefitsSection.jsx';
import BlogPreviewSection from '../components/home/BlogPreviewSection.jsx';
import HeroSection from '../components/home/HeroSection.jsx';
import PortfolioSection from '../components/home/PortfolioSection.jsx';
import ServicesSection from '../components/home/ServicesSection.jsx';
import TestimonialsSection from '../components/home/TestimonialsSection.jsx';
import BrandThemeProvider from '../components/BrandThemeProvider.jsx';
import { useLocalizedPath } from '../hooks/useLocalizedPath.js';
import { useSeo, mergePageSeo } from '../hooks/useSeo.js';
import { useLocalizedWebsiteData } from '../hooks/useLocalizedWebsiteData.js';


function HomeViewportController({ data }) {
  useNearViewportAssets(true, data);
  return null;
}

export default function HomePage() {
  const { data: fetched, loading, locale, fromApi, automatic, translated } = useLocalizedWebsiteData();
  const [snapshot] = useState(readHomeBootstrap);
  const initial = useMemo(() => snapshot ? localizeWebsiteData(snapshot, locale) : null, [snapshot, locale]);
  const localDev = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
  const data = fromApi ? fetched : initial || (localDev ? fetched : null);
  const unavailable = !loading && !data;
  const localizedPath = useLocalizedPath();
  const seo = useMemo(() => (data ? mergePageSeo(data, 'home', locale) : null), [data, locale]);

  useSeo(seo, { path: localizedPath,data });



  const theme = normalizeHomeTheme(data?.homeTheme, data?.hero?.titleGradient);
  const brandName = data?.footer?.brandName || 'Nguyễn Khánh Duy';
  const brandIcon = data?.footer?.brandIcon || '';

  return (
    <SiteLockGuard data={data}>
      {data ? (
        <div className={theme.enabled ? "home-custom-theme" : "home-default-theme"} style={homeThemeStyle(theme)}>
          <HomeViewportController data={data} />
          <BrandThemeProvider data={data} />
          <ScrollProgress />
          <Header brandName={brandName} brandIcon={brandIcon} brandIconEnabled={data?.footer?.brandIconEnabled !== false} variant="home" />
          <main id="main-content" className="home-3d" lang={automatic&&translated?locale:'vi'} dir={automatic&&translated?localeDirection(locale):'ltr'}>
            <HeroSection hero={data.hero} customTheme={theme.enabled} />
            <ServicesSection services={data.services} />
            <BenefitsSection benefits={data.benefits} />
            <PortfolioSection portfolio={data.portfolio} />
            <TestimonialsSection testimonials={data.testimonials} />
            <BlogPreviewSection blog={data.blog} automatic={automatic} />
            <CompanyMap mapEmbed={data.company?.mapEmbed} />
          </main>
          <Footer footer={data.footer} company={data.company} services={data.services} variant="full" />
          <BackToTop />
          <WebsiteWidgets data={data} />
        </div>
      ) : (
        <>
          <Header brandName={brandName} variant="home" />
          <main id="main-content" className="home-loading-shell" aria-busy={loading}>
            <div className="container home-loading-inner" role="status">
              {unavailable ? <div className="home-load-error"><h1>{locale === 'vi' ? 'Chưa thể tải nội dung' : 'Content unavailable'}</h1><p>{locale === 'vi' ? 'Vui lòng thử lại sau ít phút.' : 'Please try again shortly.'}</p><button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>{locale === 'vi' ? 'Thử lại' : 'Retry'}</button></div> : <><div className="home-loading-copy" aria-hidden="true"><span /><span /><span /><span /></div><div className="home-loading-avatar" aria-hidden="true" /><span className="home-loading-label">{locale === 'vi' ? 'Đang tải nội dung…' : 'Loading…'}</span></>}
            </div>
          </main>
        </>
      )}
    </SiteLockGuard>
  );
}
