import { Link } from 'react-router-dom';
import SiteLockGuard from '../components/layout/SiteLockGuard.jsx';
import { useSeo } from '../hooks/useSeo.js';
import { useSiteLocale } from '../hooks/useSiteLocale.js';
import { useLocalizedWebsiteData } from '../hooks/useLocalizedWebsiteData.js';
import { buildLocalizedPath } from '../i18n/localePaths.js';
import { getDefaultSeo } from '../utils/seoUtils.js';
import '../styles/not-found-404.css';

/**
 * Trang 404 — bản tham chiếu:
 *   https://suaxediennangluongxanh.com/khong-ton-tai-xyz
 *
 * Bố cục:
 *   section.page_404
 *     └ div.container
 *         └ div.row
 *             └ div.col-sm-12
 *                 └ div.col-sm-10.col-sm-offset-1.text-center
 *                     ├ div.four_zero_four_bg   (ảnh nền + số 404)
 *                     └ div.contant_box_404     (tiêu đề + mô tả + nút)
 */
export default function NotFoundPage() {
  const { locale } = useSiteLocale();
  const homePath = buildLocalizedPath('/', locale);
  const { data } = useLocalizedWebsiteData();

  useSeo(
    {
      ...getDefaultSeo(),
      title: `404 | ${getDefaultSeo().siteName}`,
      robots: 'noindex, follow',
      language: locale,
    },
    { path: typeof window !== 'undefined' ? window.location.pathname : '/', schema: false }
  );

  return (
    <SiteLockGuard data={data}>
      <section className="page_404">
        <div className="container">
          <div className="row">
            <div className="col-sm-12">
              <div className="col-sm-10 col-sm-offset-1 text-center">
                <div className="four_zero_four_bg">
                  <h1 className="text-center">404</h1>
                </div>
                <div className="contant_box_404">
                  <h3 className="h2">Look like you're lost</h3>
                  <p>the page you are looking for not avaible!</p>
                  <Link to={homePath} className="link_404">
                    Go to Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteLockGuard>
  );
}
