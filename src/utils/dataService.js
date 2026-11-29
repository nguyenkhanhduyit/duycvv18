import { DEFAULT_PORTFOLIO_SECTION } from '../../lib/defaultPortfolioItems.js';
import { getDefaultSeo } from './seoUtils.js';
import { blogPageNumber, blogPagePath } from '../../lib/seoPolicy.js';
import { buildLocalizedPath, parsePathname } from '../../lib/localePaths.js';

const API_BASE_URL = typeof window !== 'undefined' ? window.location.origin : '';

let websiteDataCache = null;
const trustedResults = new WeakSet();
let websiteDataRequest = null;
let cacheGeneration = 0;

export function clearWebsiteDataCache() {
  cacheGeneration++;
  websiteDataRequest = null;
  websiteDataCache = null;
}

export const WEBSITE_DATA_CHANGED='website-data:changed:v1';
export function publishWebsiteDataChange(){
  clearWebsiteDataCache();
  if(typeof window==='undefined')return;
  try{window.localStorage.setItem(WEBSITE_DATA_CHANGED,`${Date.now()}-${Math.random()}`);}catch{/* storage may be unavailable */}
  window.dispatchEvent(new Event(WEBSITE_DATA_CHANGED));
}
if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key===WEBSITE_DATA_CHANGED){clearWebsiteDataCache();window.dispatchEvent(new Event(WEBSITE_DATA_CHANGED));}
});

export function isWebsiteDataFromApi(result = websiteDataCache) {
  return Boolean(result && trustedResults.has(result));
}

function readPageBootstrap() {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('page-data-bootstrap');
  if (!el?.textContent?.trim()) return null;
  try {
    return JSON.parse(el.textContent);
  } catch {
    return null;
  }
}

export function mergeWebsiteDataDefaults(partial) {
  const defaults = getDefaultData();
  if (!partial || typeof partial !== 'object') return defaults;
  return {
    ...defaults,
    ...partial,
    seo: { ...defaults.seo, ...(partial.seo || {}) },
    blog: { ...defaults.blog, ...(partial.blog || {}) },
    company: { ...defaults.company, ...(partial.company || {}) },
    siteLock: { ...defaults.siteLock, ...(partial.siteLock || {}) },
  };
}

export function getCachedWebsiteData() { return websiteDataCache; }

export function readHomeBootstrap() {
  const snapshot = readPageBootstrap();
  if (snapshot?.type !== 'home' || !snapshot.data) return null;
  const pathname = typeof window !== 'undefined' ? window.location.pathname.replace(/\/$/, '') || '/' : '';
  if (pathname !== snapshot.path) return null;
  return snapshot.data;
}

export function readBlogBootstrap(pathname, search = '') {
  const snapshot = readPageBootstrap();
  if (!snapshot?.data || !['blog-list','blog-post'].includes(snapshot.type)) return null;
  const { locale, pathWithoutLocale } = parsePathname(pathname);
  if (snapshot.type === 'blog-list') {
    if (pathWithoutLocale !== '/blog') return null;
    const page = blogPageNumber(search);
    if (page === null || snapshot.path !== buildLocalizedPath(blogPagePath(page),locale)) return null;
  } else if (!/^\/blog\/[^/]+$/.test(pathWithoutLocale) || snapshot.path !== buildLocalizedPath(pathWithoutLocale,locale)) return null;
  return snapshot.data;
}

export async function loadWebsiteData() {
  if (websiteDataCache) return websiteDataCache;
  if (websiteDataRequest) return websiteDataRequest;
  const generation = cacheGeneration;
  const request = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`${API_BASE_URL}/api/data`, { signal: controller.signal });
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          const full = mergeWebsiteDataDefaults(result.data);
          trustedResults.add(full);
          if (generation === cacheGeneration) websiteDataCache = full;
          return full;
        }
      }
    } catch (error) {
      console.warn('Public data request failed:', error);
    } finally { clearTimeout(timeout); }
    // Never promote route-scoped snapshots or default content into the full-data cache.
    return getDefaultData();
  })();
  websiteDataRequest = request;
  try { return await request; }
  finally { if (websiteDataRequest === request) websiteDataRequest = null; }
}

export function getDefaultData() {
  return {
    hero: {
      badge: 'Chuyên Gia Marketing Số 1',
      title1: 'Giúp Doanh Nghiệp Có Thêm',
      title2: 'Khách Hàng Từ Website & Google',
      subtitle: 'Tăng doanh số bền vững với chiến lược',
      typedTexts: [
        'SEO chuyên nghiệp',
        'Website bán hàng',
        'Facebook Marketing',
        'Google Ads hiệu quả',
        'Content Marketing',
      ],
      stats: {
        projects: 50,
        satisfaction: 98,
        years: 2,
      },
      statLabels: {
        projects: 'Dự Án Thành Công',
        satisfaction: '% Hài Lòng',
        years: 'Năm Kinh Nghiệm',
      },
      profile: {
        image: '/img/logo.jpg',
        title: 'Chuyên Gia Marketing',
        experience: '2+ năm kinh nghiệm',
        zaloLink: 'https://zalo.me/nguyenkhanhduyit',
      },
    },
    services: {
      badge: 'Dịch Vụ Của Chúng Tôi',
      title: 'Giải Pháp Tăng Trưởng Toàn Diện',
      description: 'Chiến lược marketing đa kênh giúp doanh nghiệp của bạn phát triển bền vững',
      items: [
        {
          icon: 'fas fa-laptop-code',
          title: 'Thiết Kế Website',
          description: 'Website chuyên nghiệp, tối ưu chuyển đổi, thân thiện mobile và tốc độ cao',
          features: ['Responsive Design', 'Tối ưu SEO chuẩn', 'Tốc độ tải nhanh', 'Bảo mật cao cấp'],
          featured: false,
        },
        {
          icon: 'fas fa-search',
          title: 'SEO Marketing',
          description: 'Đưa website lên TOP Google, thu hút khách hàng tiềm năng liên tục 24/7',
          features: ['Nghiên cứu từ khóa', 'Tối ưu On-page', 'Link Building chất lượng', 'Báo cáo chi tiết'],
          featured: true,
        },
        {
          icon: 'fas fa-thumbs-up',
          title: 'Social Media Marketing',
          description: 'Xây dựng thương hiệu mạnh mẽ trên Facebook, Instagram, TikTok',
          features: ['Quản lý Fanpage', 'Quảng cáo Facebook Ads', 'Content sáng tạo', 'Tương tác cộng đồng'],
          featured: false,
        },
        {
          icon: 'fas fa-chart-bar',
          title: 'Tối Ưu Landing Page',
          description: 'Tăng tỷ lệ chuyển đổi từ khách truy cập thành khách hàng thực sự',
          features: ['A/B Testing', 'CRO Strategy', 'UX/UI Optimization', 'Analytics Setup'],
          featured: false,
        },
      ],
    },
    benefits: {
      badge: 'Tại Sao Chọn Chúng Tôi',
      title: 'Lợi Ích Vượt Trội Cho Doanh Nghiệp',
      description: 'Không chỉ là dịch vụ, chúng tôi là đối tác tăng trưởng của bạn',
      items: [
        {
          icon: 'fas fa-rocket',
          title: 'Tăng Trưởng Nhanh Chóng',
          description:
            'Chiến lược đã được kiểm chứng giúp doanh số tăng trưởng 200-300% chỉ sau 3-6 tháng',
        },
        {
          icon: 'fas fa-dollar-sign',
          title: 'ROI Tối Ưu',
          description: 'Mỗi đồng chi cho marketing đều được theo dõi và tối ưu để mang lại hiệu quả cao nhất',
        },
        {
          icon: 'fas fa-chart-line',
          title: 'Kết Quả Đo Lường',
          description: 'Báo cáo chi tiết, minh bạch mọi chỉ số: traffic, leads, conversion, doanh số',
        },
        {
          icon: 'fas fa-headset',
          title: 'Hỗ Trợ 24/7',
          description: 'Đội ngũ luôn sẵn sàng tư vấn, giải đáp thắc mắc và xử lý vấn đề kịp thời',
        },
        {
          icon: 'fas fa-shield-alt',
          title: 'Cam Kết Chất Lượng',
          description: 'Đảm bảo kết quả hoặc hoàn tiền - chúng tôi tự tin với chất lượng dịch vụ',
        },
        {
          icon: 'fas fa-users-cog',
          title: 'Đội Ngũ Chuyên Nghiệp',
          description:
            'Công ty Nasani với 15+ năm kinh nghiệm, chứng chỉ Google & Facebook, hiểu sâu thị trường Việt Nam',
        },
      ],
    },
    portfolio: { ...DEFAULT_PORTFOLIO_SECTION },
    testimonials: {
      badge: 'Khách Hàng Nói Gì',
      title: 'Đánh Giá Từ Khách Hàng',
      description: 'Sự hài lòng của khách hàng là thành công của chúng tôi',
      items: [
        {
          text: '"Doanh số cửa hàng tăng gấp 2 lần sau 3 tháng làm việc với team. Website đẹp, chạy nhanh, khách hàng vào xem rất nhiều. Đặc biệt là SEO rất hiệu quả, giờ tìm kiếm sản phẩm là thấy shop mình ở top đầu."',
          author: 'chị Ngân',
          role: 'Chủ tiệm nail',
          avatar: '/img/customer/duna-chu.png',
        },
      ],
    },
    footer: {
      description: 'Đối tác tăng trưởng digital đáng tin cậy cho doanh nghiệp Việt Nam',
      phone: '033 267 2619',
      email: 'nguyenkhanhduyit.nasani@gmail.com',
      address:
        'Lầu 1 Tòa nhà Saigon ICT, Lô 46 Công viên phần mềm Quang Trung, Phường Trung Mỹ Tây, TP Hồ Chí Minh, Việt Nam',
      socials: [
        {
          icon: 'fab fa-facebook',
          url: 'https://www.facebook.com',
        },
      ],
      brandName: 'Nguyễn Khánh Duy',
      copyrightYear: '2025',
    },
    seo: getDefaultSeo(),
    blog: {
      badge: 'Blog',
      title: 'Kiến Thức SEO Từ Khóa',
      description: 'Bài viết tối ưu Google',
      showOnHome: true,
      posts: [],
    },
    widgets: {
      hotline: {
        enabled: true,
        title: 'Hotline',
        phones: '033 267 2619',
            colors: { icon: '#C9A962', bar: '#9A7B3C', text: '#1A1208' },
        desktop: { enabled: true, left: 40, right: 0, bottom: 40 },
        mobile: { enabled: false, left: 15, right: 0, bottom: 40 },
      },
      socialBar: {
        enabled: true,
        background: 'rgba(255, 252, 247, 0.94)',
        desktop: { enabled: true, left: 0, right: 20, bottom: 95 },
        mobile: { enabled: false, left: 0, right: 15, bottom: 10 },
        items: [],
      },
      popup: { enabled: false, repeat: false, title: '', content: '', link: '', image: '' },
    },
    company: {},
    seoPages: { home: {}, blog: {} },
    redirects: [],
    siteLock: {
      enabled: false,
      title: 'Website tạm thời đang được bảo trì',
      message:
        'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.',
      lockedAt: 0,
    },
  };
}
