import { Link } from 'react-router-dom';
import SectionHeading from '../common/SectionHeading.jsx';
import MobileCarousel from '../common/MobileCarousel.jsx';
import { useBuildLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import { tSite } from '../../i18n/siteI18n.js';
import { assetUrl } from '../../utils/assetUrl.js';
import { articlePathForLocale } from '../../../lib/seoPolicy.js';

export default function BlogPreviewSection({ blog, automatic=false }) {
  const { locale } = useSiteLocale();
  const toLocalized = useBuildLocalizedPath();

  if (!blog || blog.showOnHome === false) return null;

  const posts = (blog.posts || [])
    .filter((p) => p.status === 'published' && p.visible !== false && p.featured)
    .slice(0, 3);
  if (!posts.length) return null;

  return (
    <section id="blog-preview" className="section blog-preview">
      <div className="container">
        <SectionHeading
          typing
          badge={blog.badge || tSite(locale, 'blogPreview.badge')}
          title={blog.title || tSite(locale, 'blogPreview.title')}
          description={blog.description || tSite(locale, 'blogPreview.description')}
        />
        <MobileCarousel className={`blog-preview-grid blog-preview-grid--${posts.length}`} label="Kiến Thức SEO & Marketing">
          {posts.map((post) => (
            <article key={post.slug} className="blog-card-4d">
              <Link to={automatic?toLocalized(`/blog/${encodeURIComponent(post.slug)}`):articlePathForLocale(post,locale)} className="blog-card-link">
                <div className="blog-card-image">
                  <img src={assetUrl(post.image)} alt={post.title} loading="lazy" decoding="async" />
                </div>
                <div className="blog-card-body">
                  <h3>{post.title}</h3>
                  <p>{post.excerpt || ''}</p>
                </div>
              </Link>
            </article>
          ))}
        </MobileCarousel>
        <div className="blog-preview-cta">
          <Link to={toLocalized('/blog')} className="btn btn-primary">
            {blog.cta || tSite(locale, 'blogPreview.cta')}
          </Link>
        </div>
      </div>
    </section>
  );
}
