import { Navigate, useLocation } from 'react-router-dom';

/** Legacy /blog/category/* URLs → main blog listing (categories are admin-only). */
export default function BlogCategoryRedirect() {
  const { pathname } = useLocation();
  const target = pathname.replace(/\/category\/[^/]+\/?$/, '') || '/blog';
  return <Navigate to={target} replace />;
}
