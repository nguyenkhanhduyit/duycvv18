import {localeDirection} from '../../lib/languageCatalog.js';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { blogPageNumber, blogPagePath, BLOG_PAGE_SIZE, articlePathForLocale } from '../../lib/seoPolicy.js';
import BackToTop from '../components/layout/BackToTop.jsx';
import Footer from '../components/layout/Footer.jsx';
import Header from '../components/layout/Header.jsx';
import LoadingScreen from '../components/layout/LoadingScreen.jsx';
import ScrollProgress from '../components/layout/ScrollProgress.jsx';
import SiteLockGuard from '../components/layout/SiteLockGuard.jsx';
import WebsiteWidgets from '../components/widgets/WebsiteWidgets.jsx';
import BrandThemeProvider from '../components/BrandThemeProvider.jsx';
import { useBuildLocalizedPath } from '../hooks/useLocalizedPath.js';
import { useSeo, mergePageSeo } from '../hooks/useSeo.js';
import { useBlogData } from '../hooks/useBlogData.js';
import { getPaginationRange, paginateItems } from '../utils/pagination.js';
import MobileCarousel from '../components/common/MobileCarousel.jsx';
import { assetUrl } from '../utils/assetUrl.js';
import { useSiteLocale } from '../hooks/useSiteLocale.js';
import { formatSiteDate } from '../i18n/localeConfig.js';
import { tSite } from '../i18n/siteI18n.js';

function BlogPagination({ currentPage, totalPages, locale, toLocalized }) {
  if (totalPages <= 1) return null;
  const {startPage,endPage}=getPaginationRange(currentPage,totalPages);
  const link=(page,label,active=false)=><Link key={page} to={toLocalized(blogPagePath(page))} className={`pagination-btn${active?' active':''}`} aria-current={active?'page':undefined}>{label}</Link>;
  return <nav className="blog-pagination" aria-label={tSite(locale,'pagination.blogAria')}>
    {currentPage>1?link(currentPage-1,<i className="fas fa-chevron-left" aria-label="Trang trước"/>):<span className="pagination-btn" aria-disabled="true">‹</span>}
    {startPage>1?link(1,1):null}{startPage>2?<span className="pagination-info">…</span>:null}
    {Array.from({length:endPage-startPage+1},(_,i)=>startPage+i).map(page=>link(page,page,page===currentPage))}
    {endPage<totalPages-1?<span className="pagination-info">…</span>:null}{endPage<totalPages?link(totalPages,totalPages):null}
    {currentPage<totalPages?link(currentPage+1,<i className="fas fa-chevron-right" aria-label="Trang sau"/>):<span className="pagination-btn" aria-disabled="true">›</span>}
  </nav>;
}

export default function BlogPage() {
  const { data, loading, automatic, translated } = useBlogData();
  const { locale } = useSiteLocale();
  const [searchParams] = useSearchParams();
  const page=blogPageNumber(searchParams.toString());

  const blog = data?.blog || {};
  const posts = useMemo(() => {
    return (blog.posts || []).filter((p) => p.status === 'published' && p.visible !== false);
  }, [blog.posts]);

  const toLocalized = useBuildLocalizedPath();
  const validPage=page!==null && page<=Math.max(1,Math.ceil(posts.length/BLOG_PAGE_SIZE));
  const seo = useMemo(() => {if(!data)return null;const meta=mergePageSeo(data,'blog',locale);if(!validPage)return {...meta,robots:'noindex, follow',title:`${meta.title} | 404`,canonicalUrl:''};return page>1?{...meta,title:`${meta.title} | ${page}`,canonicalUrl:''}:meta;}, [data,locale,page,validPage]);

  useSeo(seo, {
    path: toLocalized(blogPagePath(page)),
    data,
    breadcrumbs: [
      { name: data?.seo?.siteName || tSite(locale, 'common.home'), path: toLocalized('/') },
      { name: blog.title || tSite(locale, 'blog.title'), path: toLocalized('/blog') },
    ],
  });

  const sortedPosts = useMemo(
    () => [...posts].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)),
    [posts]
  );

  const paginated = useMemo(
    () => validPage?paginateItems(sortedPosts, page, BLOG_PAGE_SIZE):{items:[],totalPages:0,currentPage:page},
    [sortedPosts, page, validPage]
  );

  const brandName = data?.footer?.brandName || 'Nguyễn Khánh Duy';
  const brandIcon = data?.footer?.brandIcon || '';
  const pageTitle = validPage?(blog.title || tSite(locale, 'blog.title')):tSite(locale,'blog.notFound');

  return (
    <SiteLockGuard data={data}>
      <LoadingScreen loading={loading} />
      {!loading && !data ? <main className="container blog-post-page" role="status"><h1>{locale === 'vi' ? 'Chưa thể tải nội dung' : 'Content unavailable'}</h1><button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{locale === 'vi' ? 'Thử lại' : 'Retry'}</button></main> : null}
      {!loading && data ? (
        <>
          <BrandThemeProvider data={data} />
          <ScrollProgress />
          <Header brandName={brandName} brandIcon={brandIcon} brandIconEnabled={data?.footer?.brandIconEnabled !== false} variant="blog" />
          <main className="blog-page" lang={automatic&&translated?locale:'vi'} dir={automatic&&translated?localeDirection(locale):'ltr'}>
            <div className="container">
              <section className="blog-hero">
                <h1 className="section-title blog-hero-title">{pageTitle}</h1>
                {validPage && blog.description ? <p className="section-description">{blog.description}</p> : null}
              </section>

              <MobileCarousel className="blog-grid" id="blog-grid" label="Danh sách bài viết" resetKey={page}>
                {!paginated.items.length ? (
                  <div className="blog-empty" style={{ gridColumn: '1/-1' }}>
                    <i className="fas fa-newspaper blog-empty-icon" />
                    <p>{tSite(locale, 'blog.empty')}</p>
                    <Link to={toLocalized('/')} className="btn btn-primary">
                      {tSite(locale, 'blog.backHome')}
                    </Link>
                  </div>
                ) : (
                  paginated.items.map((post) => {
                    const date = post.publishedAt ? formatSiteDate(post.publishedAt, locale) : '';
                    return (
                      <article key={post.slug} className="blog-card-4d">
                        <Link to={automatic?toLocalized(`/blog/${encodeURIComponent(post.slug)}`):articlePathForLocale(post,locale)} className="blog-card-link">
                          <div className="blog-card-image">
                            <img src={assetUrl(post.image)} alt={post.title} loading="lazy" />
                          </div>
                          <div className="blog-card-body">
                            <h2 className="blog-card-title">{post.title}</h2>
                            <p>{post.excerpt || ''}</p>
                            {date ? (
                              <div className="blog-card-meta">
                                <span>
                                  <i className="far fa-calendar" /> {date}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        </Link>
                      </article>
                    );
                  })
                )}
              </MobileCarousel>

              <BlogPagination
                currentPage={paginated.currentPage}
                totalPages={paginated.totalPages}
                toLocalized={toLocalized}
                locale={locale}
              />
            </div>
          </main>
          <Footer footer={data.footer} company={data.company} services={data.services} />
          <BackToTop />
          <WebsiteWidgets data={data} />
        </>
      ) : null}
    </SiteLockGuard>
  );
}
