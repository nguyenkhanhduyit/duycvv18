import { useEffect, useState } from 'react';
import { tSite,getSiteI18nValue } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import SectionHeading from '../common/SectionHeading.jsx';
import MobileCarousel from '../common/MobileCarousel.jsx';
import { assetUrl } from '../../utils/assetUrl.js';
import { categoryToSlug, getCategoryDisplayName, getPortfolioFilterCategories, getPortfolioItemsPerPage, getPortfolioPage, getPaginationRange } from '../../utils/pagination.js';

const paginationCopy = {
  vi: ['Phân trang dự án', 'Trang trước', 'Trang sau', 'Trang', 'dự án'],
  en: ['Project pagination', 'Previous page', 'Next page', 'Page', 'projects'],
  zh: ['项目分页', '上一页', '下一页', '第', '个项目'],
  ja: ['プロジェクトのページ送り', '前のページ', '次のページ', 'ページ', '件'],
  ko: ['프로젝트 페이지', '이전 페이지', '다음 페이지', '페이지', '개 프로젝트'],
};

function usePortfolioPageSize() {
  const read = () => getPortfolioItemsPerPage(typeof window === 'undefined' ? 1440 : window.innerWidth);
  const [size, setSize] = useState(read);
  useEffect(() => {
    const queries = [window.matchMedia('(max-width: 768px)'), window.matchMedia('(max-width: 1024px)')];
    const update = () => setSize(read());
    queries.forEach(q => q.addEventListener('change', update));
    update();
    return () => queries.forEach(q => q.removeEventListener('change', update));
  }, []);
  return size;
}

export default function PortfolioSection({ portfolio }) {
  const { locale } = useSiteLocale();
  const items = portfolio?.items || [];
  const [currentFilter, setCurrentFilter] = useState('all');
  const categories = getPortfolioFilterCategories(items);

  const [requestedPage, setRequestedPage] = useState(1);
  const pageSize = usePortfolioPageSize();
  const page = getPortfolioPage(items, currentFilter, requestedPage, pageSize);
  const { currentPage, totalPages, totalItems } = page;
  const { startPage, endPage } = getPaginationRange(currentPage, totalPages);
  const [paginationLabel, previous, next, pageLabel, projectsLabel] = paginationCopy[locale] || getSiteI18nValue(locale,'portfolioPager') || paginationCopy.vi;
  useEffect(() => { setRequestedPage(1); }, [pageSize]);
  useEffect(() => { setRequestedPage(old => Math.min(old, totalPages)); }, [totalPages]);
  const handleFilterChange = (category) => {
    setCurrentFilter(category);
    setRequestedPage(1);
  };

  const projectLabel = tSite(locale, 'common.project');
  const viewWebsite = tSite(locale, 'portfolio.viewWebsite');

  return (
    <section id="portfolio" className="portfolio section">
      <div className="container">
        <SectionHeading
          typing
          badge={portfolio?.badge || tSite(locale, 'portfolio.badge')}
          title={portfolio?.title || tSite(locale, 'portfolio.title')}
          description={portfolio?.description || tSite(locale, 'portfolio.description')}
        />

        <MobileCarousel className="portfolio-filters" id="portfolio-filters" label={tSite(locale, 'portfolio.title')} compact>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-btn${cat === currentFilter ? ' active' : ''}`}
              data-category={cat}
              aria-pressed={cat === currentFilter}
              onClick={() => handleFilterChange(cat)}
            >
              {getCategoryDisplayName(cat, items, locale)}
            </button>
          ))}
        </MobileCarousel>

        <MobileCarousel className="portfolio-grid" id="portfolio-grid" label={tSite(locale, 'portfolio.title')} resetKey={`${currentFilter}:${pageSize}:${currentPage}`}>
          {page.items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <i className="fas fa-folder-open"></i>
              </div>
              <h3 className="empty-state-title">{tSite(locale, 'portfolio.emptyTitle')}</h3>
              <p className="empty-state-text">{tSite(locale, 'portfolio.emptyText')}</p>
            </div>
          ) : (
            page.items.map((item, index) => {
              const categorySlug = item.categorySlug || categoryToSlug(item.category);
              const categoryLabel = getCategoryDisplayName(categorySlug, items, locale);
              return (
              <div key={`${item.id || item.link || item.title}-${pageSize == null ? index : (currentPage - 1) * pageSize + index}`} className="portfolio-card">
                <div className="portfolio-image">
                  <img
                    src={assetUrl(item.image, '/img/customer/default.png')}
                    alt={item.title || projectLabel}
                    loading="lazy" decoding="async"
                    width="600"
                    height="400"
                  />
                  {item.link ? (
                    <div className="portfolio-overlay">
                      <a
                        href={item.link}
                        className="portfolio-link"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${tSite(locale, 'portfolio.viewSiteAria')} ${item.title || projectLabel}`}
                      >
                        <i className="fas fa-external-link-alt"></i>
                      </a>
                    </div>
                  ) : null}
                </div>
                <div className="portfolio-content">
                  <div className="portfolio-category">{categoryLabel || item.category || projectLabel}</div>
                  <h3 className="portfolio-title">{item.title || projectLabel}</h3>
                  <p className="portfolio-description">{item.description || ''}</p>
                  {item.link ? (
                    <a href={item.link} className="portfolio-cta" target="_blank" rel="noopener noreferrer">
                      {viewWebsite} <i className="fas fa-arrow-right"></i>
                    </a>
                  ) : null}
                </div>
              </div>
            );
            })
          )}
        </MobileCarousel>
        {page.paginated && totalPages > 1 && (
          <nav className="portfolio-pagination portfolio-pagination--home" aria-label={paginationLabel}>
            <div className="portfolio-page-buttons">
              <button type="button" className="pagination-btn" aria-label={previous} aria-controls="portfolio-grid"
                disabled={currentPage === 1} onClick={() => setRequestedPage(currentPage - 1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>
              </button>
              {startPage > 1 && <><button type="button" className="pagination-btn" aria-label={`${pageLabel} 1`} onClick={() => setRequestedPage(1)}>1</button>{startPage > 2 && <span aria-hidden="true">…</span>}</>}
              {Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index).map(number => (
                <button key={number} type="button" className={`pagination-btn${number === currentPage ? ' active' : ''}`}
                  aria-label={`${pageLabel} ${number}`} aria-current={number === currentPage ? 'page' : undefined}
                  aria-controls="portfolio-grid" onClick={() => setRequestedPage(number)}>{number}</button>
              ))}
              {endPage < totalPages && <>{endPage < totalPages - 1 && <span aria-hidden="true">…</span>}<button type="button" className="pagination-btn" aria-label={`${pageLabel} ${totalPages}`} onClick={() => setRequestedPage(totalPages)}>{totalPages}</button></>}
              <button type="button" className="pagination-btn" aria-label={next} aria-controls="portfolio-grid"
                disabled={currentPage === totalPages} onClick={() => setRequestedPage(currentPage + 1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>
              </button>
            </div>
            <span className="pagination-info" role="status">{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, totalItems)} / {totalItems} {projectsLabel}</span>
          </nav>
        )}
      </div>
    </section>
  );
}
