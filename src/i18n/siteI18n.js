import { LOCALE_META } from './localeConfig.js';
import { UI_STRINGS } from './uiStrings.js';

export const SITE_LOCALES = ['vi', 'en', 'zh', 'ja', 'ko'];

const LANG_LABELS = Object.fromEntries(
  Object.entries(LOCALE_META).map(([code, meta]) => [code, meta.label])
);

const CMS_STRINGS = {
  vi: {
    nav: {
      home: 'Trang chủ',
      services: 'Dịch vụ',
      benefits: 'Ưu điểm',
      portfolio: 'Dự án',
      testimonials: 'Đánh giá',
      blog: 'Blog',
      contact: 'Liên hệ',
      menuEyebrow: 'Điều hướng',
    },
    blog: {
      title: 'Blog',
      empty: 'Chưa có bài viết phù hợp. Quay lại sau hoặc thử từ khóa khác.',
      backHome: 'Về trang chủ',
      views: 'lượt xem',
      related: 'Bài viết liên quan',
      notFound: 'Không tìm thấy bài viết',
      notFoundDesc: 'Bài viết có thể đã bị xóa hoặc đường dẫn không chính xác.',
      backBlog: 'Quay lại Blog',
      allCategories: 'Tất cả',
      categoriesAria: 'Danh mục blog',
      breadcrumbHome: 'Trang chủ',
      authorBy: 'Bởi',
    },
    footer: {
      services: 'Dịch Vụ',
      company: 'Công Ty',
      contact: 'Liên Hệ',
      about: 'Về Chúng Tôi',
      projects: 'Dự Án',
      reviews: 'Đánh Giá',
      online: 'Đang online',
      totalVisits: 'Tổng truy cập',
      ssl: 'Bảo Mật SSL',
      partner: 'Google Partner',
      topRated: 'Top Rated',
      copyright: 'Bản quyền',
      rights: 'All rights reserved',
    },
    blogPreview: { cta: 'Xem tất cả bài viết' },
  },
  en: {
    nav: {
      home: 'Home',
      services: 'Services',
      benefits: 'Benefits',
      portfolio: 'Portfolio',
      testimonials: 'Reviews',
      blog: 'Blog',
      contact: 'Contact',
      menuEyebrow: 'Navigation',
    },
    blog: {
      title: 'Blog',
      empty: 'No matching posts yet. Check back later.',
      backHome: 'Back to home',
      views: 'views',
      related: 'Related posts',
      notFound: 'Post not found',
      notFoundDesc: 'This post may have been removed or the URL is incorrect.',
      backBlog: 'Back to Blog',
      allCategories: 'All',
      categoriesAria: 'Blog categories',
      breadcrumbHome: 'Home',
      authorBy: 'By',
    },
    footer: {
      services: 'Services',
      company: 'Company',
      contact: 'Contact',
      about: 'About Us',
      projects: 'Projects',
      reviews: 'Reviews',
      online: 'Online now',
      totalVisits: 'Total visits',
      ssl: 'SSL Secured',
      partner: 'Google Partner',
      topRated: 'Top Rated',
      copyright: 'Copyright',
      rights: 'All rights reserved',
    },
    blogPreview: { cta: 'View all articles' },
  },
  zh: {
    nav: {
      home: '首页',
      services: '服务',
      benefits: '优势',
      portfolio: '项目',
      testimonials: '评价',
      blog: '博客',
      contact: '联系',
      menuEyebrow: '导航',
    },
    blog: {
      title: '博客',
      empty: '暂无匹配文章，请稍后再试。',
      backHome: '返回首页',
      views: '次浏览',
      related: '相关文章',
      notFound: '未找到文章',
      notFoundDesc: '文章可能已删除或链接不正确。',
      backBlog: '返回博客',
      allCategories: '全部',
      categoriesAria: '博客分类',
      breadcrumbHome: '首页',
      authorBy: '作者',
    },
    footer: {
      services: '服务',
      company: '公司',
      contact: '联系',
      about: '关于我们',
      projects: '项目',
      reviews: '评价',
      online: '在线',
      totalVisits: '总访问量',
      ssl: 'SSL安全',
      partner: 'Google合作伙伴',
      topRated: '高评分',
      copyright: '版权',
      rights: '保留所有权利',
    },
    blogPreview: { cta: '查看所有文章' },
  },
  ja: {
    nav: {
      home: 'ホーム',
      services: 'サービス',
      benefits: '強み',
      portfolio: '実績',
      testimonials: 'レビュー',
      blog: 'ブログ',
      contact: 'お問い合わせ',
      menuEyebrow: 'ナビゲーション',
    },
    blog: {
      title: 'ブログ',
      empty: '該当する記事がありません。後でもう一度お試しください。',
      backHome: 'ホームに戻る',
      views: '回閲覧',
      related: '関連記事',
      notFound: '記事が見つかりません',
      notFoundDesc: '記事が削除されたか、URLが正しくない可能性があります。',
      backBlog: 'ブログに戻る',
      allCategories: 'すべて',
      categoriesAria: 'ブログカテゴリ',
      breadcrumbHome: 'ホーム',
      authorBy: '著者',
    },
    footer: {
      services: 'サービス',
      company: '会社',
      contact: 'お問い合わせ',
      about: '会社概要',
      projects: 'プロジェクト',
      reviews: 'レビュー',
      online: 'オンライン',
      totalVisits: '総訪問数',
      ssl: 'SSL保護',
      partner: 'Googleパートナー',
      topRated: '高評価',
      copyright: '著作権',
      rights: 'All rights reserved',
    },
    blogPreview: { cta: 'すべての記事を見る' },
  },
  ko: {
    nav: {
      home: '홈',
      services: '서비스',
      benefits: '장점',
      portfolio: '포트폴리오',
      testimonials: '리뷰',
      blog: '블로그',
      contact: '문의',
      menuEyebrow: '내비게이션',
    },
    blog: {
      title: '블로그',
      empty: '일치하는 게시물이 없습니다. 나중에 다시 확인해 주세요.',
      backHome: '홈으로',
      views: '회 조회',
      related: '관련 게시물',
      notFound: '게시물을 찾을 수 없음',
      notFoundDesc: '게시물이 삭제되었거나 URL이 올바르지 않을 수 있습니다.',
      backBlog: '블로그로',
      allCategories: '전체',
      categoriesAria: '블로그 카테고리',
      breadcrumbHome: '홈',
      authorBy: '작성자',
    },
    footer: {
      services: '서비스',
      company: '회사',
      contact: '문의',
      about: '회사 소개',
      projects: '프로젝트',
      reviews: '리뷰',
      online: '온라인',
      totalVisits: '총 방문',
      ssl: 'SSL 보안',
      partner: 'Google 파트너',
      topRated: '최고 평점',
      copyright: '저작권',
      rights: 'All rights reserved',
    },
    blogPreview: { cta: '모든 기사 보기' },
  },
};

export const siteI18n = Object.fromEntries(
  SITE_LOCALES.map((code) => {
    const cms = CMS_STRINGS[code];
    const ui = UI_STRINGS[code];
    return [
      code,
      {
        ...cms,
        ...ui,
        footer: { ...cms.footer, ...(ui.footer || {}) },
        blogPreview: { ...cms.blogPreview, ...(ui.blogPreview || {}) },
        lang: LANG_LABELS,
      },
    ];
  })
);

// Translated UI strings are installed only for the requested public locale.
// Original Vietnamese and all manually authored legacy dictionaries remain untouched.
const translatedUI = new Map();
export const UI_TRANSLATION_EVENT='public-ui-translation-ready';
export function getUiTranslationFields(){
  const fields=[];
  const visit=(node,path)=>{if(typeof node==='string'&&node.trim())fields.push({path:['$ui',...path],source:node,format:'text'});else if(node&&typeof node==='object')Object.entries(node).forEach(([key,value])=>visit(value,[...path,key]));};
  Object.entries(siteI18n.vi).forEach(([key,value])=>{if(key!=='lang')visit(value,[key]);});
  const extra={translationStatus:['Đang dịch từ tiếng Việt…','Chưa thể dịch. Đang hiển thị bản tiếng Việt.','Được dịch tự động từ tiếng Việt.','Bản gốc tiếng Việt','Thử lại','Thông báo bản dịch'],portfolioPager:['Phân trang dự án','Trang trước','Trang sau','Trang','dự án'],carousel:['Mục trước','Mục tiếp theo','Xem mục','Điều hướng']};
  Object.entries(extra).forEach(([key,value])=>visit(value,[key]));
  return fields;
}
export function installTranslatedUi(locale,fields,decode=value=>value){
  if(locale==='vi')return;
  const allowed=new Map(getUiTranslationFields().map(f=>[JSON.stringify(f.path),f.source]));
  const root=structuredClone(siteI18n.vi);
  for(const f of fields||[]){if(f.path?.[0]!=='$ui'||allowed.get(JSON.stringify(f.path))!==f.source||typeof f.translated!=='string')continue;const parts=f.path.slice(1);let node=root;for(let i=0;i<parts.length-1;i++){const key=parts[i];if(!node[key]||typeof node[key]!=='object')node[key]=/^\d+$/.test(parts[i+1])?[]:{};node=node[key];}node[parts.at(-1)]=decode(f.translated);}
  if(!fields?.some(f=>f.path?.[0]==='$ui'))return;
  translatedUI.set(locale,root);
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent(UI_TRANSLATION_EVENT,{detail:locale}));
}
function resolveNode(locale, key) {
  const parts = key.split('.');
  let node = translatedUI.get(locale) || siteI18n.vi;
  for (const part of parts) {
    node = node?.[part];
  }
  if (node !== undefined && node !== null) return node;
  return parts.reduce((n, p) => n?.[p], siteI18n.vi);
}

export function tSite(locale, key) {
  const node = resolveNode(locale, key);
  if (typeof node === 'string') return node;
  return typeof node === 'number' ? String(node) : key;
}

/** Lấy giá trị i18n bất kỳ (mảng, object, string). */
export function getSiteI18nValue(locale, key) {
  const node = resolveNode(locale, key);
  return node !== undefined && node !== null ? node : resolveNode('vi', key);
}
