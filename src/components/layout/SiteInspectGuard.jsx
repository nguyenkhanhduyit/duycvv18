import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import '../../styles/site-inspect-guard.css';

const DEVTOOLS_SIZE_GAP = 160;
const NOTICE_COOLDOWN_MS = 2500;

function isDevToolsShortcut(event) {
  const key = event.key?.toLowerCase();
  const mod = event.ctrlKey || event.metaKey;

  if (key === 'f12') return true;
  if (mod && event.shiftKey && ['i', 'j', 'c'].includes(key)) return true;
  if (mod && key === 'u') return true;
  return false;
}

function isDevToolsLikelyOpen() {
  return (
    window.outerWidth - window.innerWidth > DEVTOOLS_SIZE_GAP ||
    window.outerHeight - window.innerHeight > DEVTOOLS_SIZE_GAP
  );
}

/** Block right-click and DevTools / view-source on public pages. */
export default function SiteInspectGuard() {
  const { pathname } = useLocation();
  const { locale } = useSiteLocale();
  const [message, setMessage] = useState('');
  const hideTimerRef = useRef(null);
  const lastNoticeRef = useRef(0);
  const devToolsOpenRef = useRef(false);
  const isAdmin = pathname.startsWith('/admin');

  const showBlockedNotice = useCallback(() => {
    const now = Date.now();
    if (now - lastNoticeRef.current < NOTICE_COOLDOWN_MS) return;
    lastNoticeRef.current = now;

    setMessage(tSite(locale, 'common.inspectBlocked'));
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setMessage(''), 3500);
  }, [locale]);

  useEffect(() => {
    if (isAdmin) return undefined;

    devToolsOpenRef.current = isDevToolsLikelyOpen();

    const onContextMenu = (event) => {
      event.preventDefault();
      showBlockedNotice();
    };

    const onKeyDown = (event) => {
      if (!isDevToolsShortcut(event)) return;
      event.preventDefault();
      showBlockedNotice();
    };

    const pollDevTools = () => {
      const open = isDevToolsLikelyOpen();
      if (open && !devToolsOpenRef.current) {
        showBlockedNotice();
      }
      devToolsOpenRef.current = open;
    };

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKeyDown);
    const pollId = window.setInterval(pollDevTools, 500);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKeyDown);
      window.clearInterval(pollId);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [isAdmin, showBlockedNotice]);

  if (isAdmin || !message) return null;

  return (
    <div className="site-inspect-guard" role="alert" aria-live="assertive">
      <span className="site-inspect-guard__icon" aria-hidden="true">
        <i className="fas fa-ban" />
      </span>
      <span className="site-inspect-guard__text">{message}</span>
    </div>
  );
}
