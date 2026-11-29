export {
  BLOG_CATEGORIES_SECTION_ID,
  BLOG_CATEGORIES_UPDATED_EVENT,
  DEFAULT_BLOG_CATEGORIES,
  normalizeCategorySlug,
  normalizeCategoryItem,
  normalizeCategoryItems,
  getBlogCategoriesFromData,
  getBlogCategoryBySlug,
  getBlogCategoryLabel,
  resolvePostCategorySlug,
  resolvePostCategory,
  normalizeBlogPostCategory,
  filterPostsByCategorySlug,
  blogCategoryPath,
  isBlogCategorySection,
  isBlogNavSection,
  sectionIdToCategorySlug,
  blogCategorySectionId,
  isReservedBlogPathSlug,
  createBlogCategoryId,
} from '../../lib/blogCategories.js';

/** @deprecated use DEFAULT_BLOG_CATEGORIES */
export { DEFAULT_BLOG_CATEGORIES as BLOG_CATEGORIES } from '../../lib/blogCategories.js';
