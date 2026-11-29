import {useEffect,useState} from 'react';
import {safeImageUrl} from '../../../lib/socialLinks.js';
import {getAdminDataCache} from '../../admin/services/adminCore.js';
import AdminIcon from './AdminIcon.jsx';
import { Link } from 'react-router-dom';
import { MODULE_GROUPS, moduleInfo } from '../../admin/components/moduleCatalog.js';

export default function AdminSidebar({ activeSection = 'overview', useLinks = false }) {
 const [avatar,setAvatar]=useState(()=>safeImageUrl(getAdminDataCache()?.settings?.adminAvatar));
 const [failed,setFailed]=useState('');
 useEffect(()=>{const update=e=>setAvatar(safeImageUrl((e?.detail||getAdminDataCache())?.settings?.adminAvatar));window.addEventListener('admin-data-loaded',update);update();return ()=>window.removeEventListener('admin-data-loaded',update);},[]);
 const selected = moduleInfo(activeSection).id;
 return <aside className="admin-sidebar bg-menu-theme" id="admin-sidebar">
  <div className="admin-sidebar__brand app-brand">
   <Link to="/admin/dashboard" state={{section:'overview'}} className="app-brand-link" aria-label="Trang quản trị">
    <span className="app-brand-logo"><img src={avatar&&avatar!==failed?avatar:"/img/logo.jpg"} alt="" onError={()=>setFailed(avatar)}/></span>
    <span className="nas-runtime">React CMS</span>
   </Link>
   <button className="admin-sidebar-toggle layout-menu-toggle" id="admin-sidebar-toggle" aria-label="Đóng menu" type="button">×</button>
  </div>
  <nav className="admin-nav menu menu-vertical" aria-label="Menu quản trị">
   <ul className="menu-inner ps">
    {MODULE_GROUPS.map(group => <li className="menu-header" key={group.title}>
      <div className="menu-title"><div className="text-uppercase bold">{group.title}</div></div>
      <ul className="menu-body">{group.items.map(([id,label,icon]) => {
       const active = selected === id; const cls = `nav-item${active ? ' active' : ''}`;
       const inner = <><AdminIcon name={icon} className="menu-icon"/><div>{label}</div>{active && <span className="v3-nav-indicator" aria-hidden="true"/>}</>;
       return <li className="menu-item" key={id}>{useLinks ? <Link to="/admin/dashboard" state={{section:id}} className={cls} data-section={id} aria-current={active ? 'page' : undefined}>{inner}</Link> : <button type="button" className={cls} data-section={id} aria-current={active ? 'page' : undefined}>{inner}</button>}</li>;
      })}</ul>
    </li>)}
   </ul>
  </nav>

 </aside>;
}
