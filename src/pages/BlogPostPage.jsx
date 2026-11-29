import {localeDirection} from '../../lib/languageCatalog.js';
import { Link, useParams } from 'react-router-dom';
import BackToTop from '../components/layout/BackToTop.jsx';
import Footer from '../components/layout/Footer.jsx';
import Header from '../components/layout/Header.jsx';
import LoadingScreen from '../components/layout/LoadingScreen.jsx';
import ScrollProgress from '../components/layout/ScrollProgress.jsx';
import SiteLockGuard from '../components/layout/SiteLockGuard.jsx';
import WebsiteWidgets from '../components/widgets/WebsiteWidgets.jsx';
import BrandThemeProvider from '../components/BrandThemeProvider.jsx';
import { useBuildLocalizedPath } from '../hooks/useLocalizedPath.js';
import { useArticleSeo } from '../hooks/useSeo.js';
import { assetUrl } from '../utils/assetUrl.js';
import { sanitizeHtml } from '../utils/sanitizeHtml.js';
import { useSiteLocale } from '../hooks/useSiteLocale.js';
import { useBlogData } from '../hooks/useBlogData.js';
import { useBlogView } from '../hooks/useBlogView.js';
import { formatSiteDate } from '../i18n/localeConfig.js';
import { tSite } from '../i18n/siteI18n.js';
import { normalizeBlogSlug } from '../../lib/blogSlug.js';
import { articleLocales, articlePathForLocale } from '../../lib/seoPolicy.js';
export default function BlogPostPage() {

  const { slug } = useParams();
  const { data, loading, dataReady, automatic, translated } = useBlogData();
  const { locale } = useSiteLocale();
  const toLocalized = useBuildLocalizedPath();

  const isPublicPost = (p) => p.status === 'published' && p.visible !== false;

  const posts = (data?.blog?.posts || []).filter(isPublicPost);
  const post = posts.find((p) => normalizeBlogSlug(p.slug) === normalizeBlogSlug(slug));
  useBlogView(post?.slug, Boolean(post && !loading && dataReady));
  useArticleSeo(post, data?.seo, data?.company, locale, {
    slug,
    loading,
    dataReady: !loading && dataReady,
    blogTitle: data?.blog?.title,
    redirects: data?.redirects,
    translation: data?.translation,
    notFoundTitle: tSite(locale, 'blog.notFound'),
    homePath: toLocalized('/'),
    blogPath: toLocalized('/blog'),
  });

  const brandName = data?.footer?.brandName || 'Nguyễn Khánh Duy';
  const brandIcon = data?.footer?.brandIcon || '';

  return (
    <SiteLockGuard data={data}>
      <LoadingScreen loading={loading} />
      {!loading && !data ? <main className="container blog-post-page" role="status"><h1>{locale === 'vi' ? 'Chưa thể tải nội dung' : 'Content unavailable'}</h1><button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{locale === 'vi' ? 'Thử lại' : 'Retry'}</button></main> : null}
      {!loading && data ? (
        <>
          <BrandThemeProvider data={data} />
          <ScrollProgress />
          <Header brandName={brandName} brandIcon={brandIcon} brandIconEnabled={data?.footer?.brandIconEnabled !== false} variant="blog-post" />
          <main className="container blog-post-page" id="blog-post-root" lang={automatic&&translated?locale:'vi'} dir={automatic&&translated?localeDirection(locale):'ltr'}>
            <p className="blog-breadcrumb">
              <Link to={toLocalized('/')}>{tSite(locale, 'blog.breadcrumbHome')}</Link>
              <span className="blog-breadcrumb-sep">/</span>
              <Link to={toLocalized('/blog')}>{tSite(locale, 'nav.blog')}</Link>
              <span className="blog-breadcrumb-sep">/</span>
              <span id="breadcrumb-title">{post ? post.title : tSite(locale, 'blog.notFound')}</span>
            </p>

            {!post ? (
              <article id="blog-post-article" className="blog-not-found">
                <div className="blog-post-header">
                  <h1 id="post-title">{tSite(locale, 'blog.notFound')}</h1>
                  <p>{tSite(locale, 'blog.notFoundDesc')}</p>
                  <Link to={toLocalized('/blog')} className="btn btn-primary">
                    {tSite(locale, 'blog.backBlog')}
                  </Link>
                </div>
              </article>
            ) : (
              <>
                <article id="blog-post-article" lang={automatic&&translated?locale:'vi'}>
                  <div className="blog-post-header">
                    <h1 id="post-title">{post.title}</h1>
                    <div className="blog-card-meta" id="post-meta">
                      {post.author ? (
                        <span className="blog-post-author" itemProp="author">
                          <i className="far fa-user" aria-hidden="true" />{' '}
                          {tSite(locale, 'blog.authorBy')} {post.author}
                        </span>
                      ) : null}
                      {post.publishedAt ? (
                        <time dateTime={post.publishedAt} itemProp="datePublished">
                          <i className="far fa-calendar" aria-hidden="true" />{' '}
                          {formatSiteDate(post.publishedAt, locale)}
                        </time>
                      ) : null}
                      {post.updatedAt &&
                      post.publishedAt &&
                      formatSiteDate(post.updatedAt, locale) !== formatSiteDate(post.publishedAt, locale) ? (
                        <time dateTime={post.updatedAt} className="blog-post-updated">
                          <i className="far fa-clock" aria-hidden="true" />{' '}
                          {formatSiteDate(post.updatedAt, locale)}
                        </time>
                      ) : null}
                    </div>
                  </div>
                  {post.image ? (
                    <div className="blog-post-featured" id="post-featured">
                      <img
                        src={assetUrl(post.image)}
                        alt={post.title}
                        width={1200}
                        height={630}
                        loading="eager"
                        fetchPriority="high"
                      />
                    </div>
                  ) : null}
                  <div
                    className="blog-post-content"
                    id="post-content"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(post.content || post.excerpt || '', {demoteH1:true}),
                    }}
                  />
                  {post.tags?.length ? (
                    <div className="blog-post-tags" id="post-tags">
                      {post.tags.map((tag) => (
                        <span key={tag} className="blog-tag">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
                {posts
                  .filter(
                    (p) =>
                      p.slug !== slug &&
                      (p.tags || []).some((t) => (post.tags || []).includes(t))
                  )
                  .slice(0, 3).length > 0 ? (
                  <section className="blog-related" id="blog-related">
                    <h2>{tSite(locale, 'blog.related')}</h2>
                    <div className="blog-grid" id="related-grid">
                      {posts
                        .filter(
                          (p) =>
                            p.slug !== slug &&
                            (p.tags || []).some((t) => (post.tags || []).includes(t))
                        )
                        .slice(0, 3)
                        .map((p) => (
                          <article key={p.slug} className="blog-card-4d">
                            <Link to={automatic?toLocalized(`/blog/${encodeURIComponent(p.slug)}`):articlePathForLocale(p,locale)} className="blog-card-link">
                              <div className="blog-card-image">
                                <img src={assetUrl(p.image)} alt={p.title} loading="lazy" />
                              </div>
                              <div className="blog-card-body">
                                <h3>{p.title}</h3>
                                <p>{p.excerpt || ''}</p>
                              </div>
                            </Link>
                          </article>
                        ))}
                    </div>
                  </section>
                ) : null}
              </>
            )}
          </main>
          <Footer footer={data.footer} company={data.company} services={data.services} />
          <BackToTop />
          <WebsiteWidgets data={data} />
        </>
      ) : null}
    </SiteLockGuard>
  );
}
