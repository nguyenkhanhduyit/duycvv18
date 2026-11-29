import { useCallback } from 'react';

const LABELS = {
  vi: {
    save: 'Lưu',
    saveStay: 'Lưu tại trang',
    reset: 'Làm lại',
    exit: 'Thoát',
    slug: 'Đường dẫn',
    slugHint: 'Vui lòng không nhập trùng tiêu đề',
    slugAuto: 'Thay đổi đường dẫn theo tiêu đề mới',
    sampleUrl: 'Đường dẫn mẫu (vi)',
    newsInfo: 'Thông tin Tin tức',
    title: 'Tiêu đề (vi)',
    excerpt: 'Mô tả (vi)',
    content: 'Nội dung (vi)',
    seoContent: 'Nội dung seo',
    seoTab: 'SEO (Tiếng Việt)',
    advanced: 'Nâng cao',
    featured: 'Nổi bật',
    visible: 'Hiển thị',
    schema: 'Schema JSON',
    schemaRef: 'Tài liệu tham khảo',
    schemaAuto: 'Lưu và tạo tự động schema',
    focusKw: 'Keyword chính',
    langVi: 'Tiếng Việt',
    langEn: 'English',
  },
  en: {
    save: 'Save',
    saveStay: 'Save & stay',
    reset: 'Reset',
    exit: 'Exit',
    slug: 'URL slug',
    slugHint: 'Do not duplicate the title in the slug',
    slugAuto: 'Update slug when title changes',
    sampleUrl: 'Sample URL (en)',
    newsInfo: 'Article info',
    title: 'Title (en)',
    excerpt: 'Description (en)',
    content: 'Content (en)',
    seoContent: 'SEO content',
    seoTab: 'SEO (English)',
    advanced: 'Advanced',
    featured: 'Featured',
    visible: 'Visible',
    schema: 'Schema JSON',
    schemaRef: 'Reference',
    schemaAuto: 'Save & auto-generate schema',
    focusKw: 'Focus keyword',
    langVi: 'Tiếng Việt',
    langEn: 'English',
  },
};

export function useAdminLocale(){
  const t=useCallback(key=>LABELS.vi[key]||key,[]);
  return {locale:'vi',setLocale:()=>{},t,singleLanguage:true};
}
