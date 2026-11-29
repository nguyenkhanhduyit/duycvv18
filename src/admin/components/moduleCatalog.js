export const MODULE_GROUPS = [
 { title: 'Tổng quan', items: [['overview','Tổng quan','layout-grid','Theo dõi nội dung và các tác vụ quản trị.']] },
 { title: 'Nội dung trang', items: [['hero','Trang chủ','home','Chỉnh sửa thông điệp, hồ sơ và số liệu hiển thị.'],['services','Dịch vụ','briefcase','Quản lý nội dung dịch vụ.'],['benefits','Ưu điểm','star','Quản lý lợi thế và giá trị thương hiệu.'],['portfolio','Dự án','folder','Quản lý danh sách dự án và hình ảnh.'],['testimonials','Đánh giá','message','Quản lý phản hồi của khách hàng.'],['blog','Quản lý blog','news','Tạo, tìm kiếm và xuất bản bài viết.'],['blog-categories','Danh mục blog','folder','Tổ chức nhóm nội dung và đường dẫn.'],['footer','Footer','info-circle','Thông tin và liên kết cuối trang.'],['site-lock','Khoá trang chủ','lock','Kiểm soát trạng thái truy cập website.']] },
 { title: 'SEO', items: [['seo-onpage','SEO Onpage','file-text','Kiểm tra metadata và cấu hình SEO từng trang.'],['company','Cấu hình chung','building','Thông tin thực thể và doanh nghiệp.'],['redirects','Điều hướng link','route','Quản lý chuyển hướng URL.']] },
 { title: 'Tiện ích', items: [['widgets-hotline','Hotline','phone','Cấu hình nút liên hệ.'],['widgets-social','Thanh MXH','share','Quản lý liên kết mạng xã hội.'],['widgets-popup','Popup','window','Cấu hình thông báo và popup.']] },
 { title: 'Hệ thống', items: [['media','Thư viện media','photo-video','Tìm, tải lên và quản lý ảnh hoặc video.'],['languages','Ngôn ngữ','globe','Quản lý các ngôn ngữ hiển thị trên website.'],['settings','Cấu hình','settings','Thiết lập hệ thống và tài khoản.']] },
];
export function moduleInfo(id) {
 const target = String(id || '').startsWith('blog-cat-') ? 'blog' : id || 'overview';
 for (const group of MODULE_GROUPS) {
  const item = group.items.find(([key]) => key === target);
  if (item) return { id:item[0], label:item[1], icon:item[2], description:item[3], group:group.title };
 }
 return moduleInfo('overview');
}
export function normalizeSearch(value) { return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim(); }

export function filterAdminBlogPosts(posts, query, status='all') {
 const q=normalizeSearch(query);
 return (Array.isArray(posts)?posts:[]).filter(post=>{
  const draft=post.status==='draft'||post.visible===false;
  return (status==='all'||(status==='draft'?draft:!draft))&&(!q||normalizeSearch([post.title,post.slug,post.focusKeyword,post.metaKeywords,post.excerpt].join(' ')).includes(q));
 });
}
