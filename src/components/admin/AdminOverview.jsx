import AdminIcon from './AdminIcon.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { activateAdminSection, getVerifiedAdminData, ADMIN_DATA_LOADED_EVENT } from '../../admin/services/adminCore.js';
import { moduleInfo } from '../../admin/components/moduleCatalog.js';
const amount = (section) => Array.isArray(section?.items) ? section.items.length : 0;
export function AdminPageContext({ section }) {
 const info = moduleInfo(section);
 return <div className="nas-page-title"><h4><span>{section==='overview'?'Bảng điều khiển':'Quản lý'}</span>{section!=='overview' && <><span className="nas-title-separator" aria-hidden="true"/>{info.label}</>}</h4></div>;
}
export default function AdminOverview() {
 const [data,setData] = useState(getVerifiedAdminData);
 useEffect(() => { const update = () => setData(getVerifiedAdminData()); window.addEventListener(ADMIN_DATA_LOADED_EVENT,update); update(); return () => window.removeEventListener(ADMIN_DATA_LOADED_EVENT,update); }, []);
 const posts = Array.isArray(data?.blog?.posts) ? data.blog.posts : [];
 const isDraft = p => p.status === 'draft' || p.visible === false;
 const stats = [['Bài đã xuất bản',posts.filter(p=>!isDraft(p)).length,'blog','news'],['Bản nháp',posts.filter(isDraft).length,'blog','file-text'],['Dự án',amount(data?.portfolio),'portfolio','folder'],['Tài nguyên media',data?.mediaLibrary?.length || 0,'media','photo-video']];
 const recent = [...posts].sort((a,b)=>String(b.updatedAt || b.publishedAt || '').localeCompare(String(a.updatedAt || a.publishedAt || ''))).slice(0,6);
 return <div className="v3-overview">
  <h3 className="nas-dashboard-heading">Thống kê nội dung</h3>
  <div className="v3-stat-grid">{stats.map(([name,value,id,icon])=><button type="button" key={name} className="v3-stat" onClick={()=>activateAdminSection(id)}><span className="v3-stat-icon"><AdminIcon name={icon}/></span><span>{name}</span><strong>{data ? value.toLocaleString('vi-VN') : '—'}</strong><small>Quản lý →</small></button>)}</div>
  {!data && <p className="v3-data-note" role="status">Chưa xác minh được dữ liệu máy chủ. Không hiển thị số liệu giả.</p>}
  <div className="v3-overview-columns"><section className="v3-panel"><div className="v3-panel-heading"><div><h3>Bài viết gần đây</h3><p>Nội dung đã lưu trong hệ thống</p></div><button type="button" className="v3-text-button" onClick={()=>activateAdminSection('blog')}>Tất cả →</button></div><div className="v3-recent-list">{recent.length ? recent.map(post=><Link key={post.id} to={`/admin/dashboard/blog/${encodeURIComponent(post.id)}`}><span><strong>{post.title || 'Chưa có tiêu đề'}</strong><small>/{post.slug || ''}</small></span><span className={`v3-state ${isDraft(post)?'v3-state-draft':'v3-state-live'}`}>{isDraft(post)?'Bản nháp':'Xuất bản'}</span></Link>):<p className="v3-empty">{data?'Chưa có bài viết.':'Chưa tải được danh sách.'}</p>}</div></section>
  <section className="v3-panel"><div className="v3-panel-heading"><div><h3>Thao tác nhanh</h3><p>Đi tới khu vực cần quản lý</p></div></div><div className="v3-quick-list">{['hero','services','media','seo-onpage','settings'].map(id=>{const info=moduleInfo(id);return <button type="button" key={id} onClick={()=>activateAdminSection(id)}><span className="v3-stat-icon"><AdminIcon name={info.icon}/></span><span><strong>{info.label}</strong><small>{info.description}</small></span><span aria-hidden="true">→</span></button>})}</div></section></div>
 </div>;
}
