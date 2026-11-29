// Lightweight local SVGs for the V3 shell. No external font or network dependency.
const PATHS={
 'layout-grid':'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 'layout-grid-add':'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M17.5 14v7 M14 17.5h7',
 'home':'M3 10l9-7 9 7v11h-6v-7H9v7H3z',
 'briefcase':'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',
 'star':'M12 3l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.6l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z',
 'folder':'M3 5h7l2 3h9v12H3z',
 'message':'M3 4h18v13H9l-6 4z M7 9h10 M7 13h6',
 'news':'M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h8 M8 18h5',
 'info-circle':'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 11v6 M12 7v.2',
 'lock':'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 'file-text':'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',
 'building':'M4 21V4h12v17 M16 9h4v12 M2 21h20 M8 8h4 M8 12h4 M8 16h4',
 'route':'M5 3a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M19 17a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M5 7v5h14v5',
 'phone':'M5 3l4 4-3 3c2 4 4 6 8 8l3-3 4 4-2 2C11 22 2 13 3 5z',
 'share':'M7 12l10-6 M7 12l10 6 M5 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M19 2a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M19 16a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
 'window':'M3 4h18v16H3z M3 8h18 M6 6h.2 M9 6h.2',
 'photo-video':'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M15 8h.2',
 'photo':'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M15 8h.2',
 'settings':'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.5 5.5l2 2 M16.5 16.5l2 2 M5.5 18.5l2-2 M16.5 7.5l2-2 M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10',
 'chart-bar':'M4 20V10h4v10 M10 20V4h4v16 M16 20v-8h4v8 M2 20h20',
 'menu-2':'M4 6h16 M4 12h16 M4 18h16',
 'search':'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M15 15l6 6',
 'globe':'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M3 12h18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18',
 'arrow-back':'M9 5l-7 7 7 7 M2 12h19',
 'sun':'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
 'moon':'M20 15a9 9 0 0 1-11-11a9 9 0 1 0 11 11z',
 'device-desktop':'M3 4h18v13H3z M12 17v4 M8 21h8',
 'bell':'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 20h4',
 'user':'M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2',
 'logout':'M10 3H4v18h6 M13 8l5 4-5 4 M8 12h13',
 'x':'M6 6l12 12 M18 6L6 18',
};
export default function AdminIcon({name,className=''}) {
 const key=String(name||'').replace(/^ti-/,''); const alias=key==='social'?'share':key==='device-camera-phone'?'phone':key;
 return <svg className={`v3-icon ${className}`} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[alias] || PATHS['layout-grid']} /></svg>;
}
