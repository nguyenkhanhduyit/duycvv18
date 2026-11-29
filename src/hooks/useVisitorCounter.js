import { useEffect, useRef, useState } from 'react';

const API_BASE_URL = typeof window !== 'undefined' ? window.location.origin : '';
const STORAGE_KEY = 'vc_visitor_id';
const TRACKED_KEY = 'vc_tracked';
const PING_INTERVAL = 60 * 1000;
const UPDATE_INTERVAL = 30 * 1000;

let trackInitPromise = null;
let trackedInMemory = false;
let volatileVisitorId = '';
const sessionGet=key=>{try{return sessionStorage.getItem(key);}catch{return null;}};
const sessionSet=(key,value)=>{try{sessionStorage.setItem(key,value);}catch{}};
const sessionRemove=key=>{try{sessionStorage.removeItem(key);}catch{}};

function getVisitorId() {
  try {
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = `v_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    return volatileVisitorId ||= `v_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }
}

async function postVisitor(action) {
  const visitorId = getVisitorId();
  const payload = JSON.stringify({ visitorId, action });

  try {
    const response = await fetch(`${API_BASE_URL}/api/visitors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

function beaconVisitor(action) {
  const visitorId = getVisitorId();
  const payload = JSON.stringify({ visitorId, action });
  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: 'application/json' });
    navigator.sendBeacon(`${API_BASE_URL}/api/visitors`, blob);
    return;
  }
  postVisitor(action);
}

async function trackVisitorOnce() {
  if (trackedInMemory || sessionGet(TRACKED_KEY) === 'true') {
    return postVisitor('ping');
  }

  if (trackInitPromise) {
    return trackInitPromise;
  }

  sessionSet(TRACKED_KEY, 'pending');

  trackInitPromise = (async () => {
    const ok = await postVisitor('track');
    if (ok) {
      trackedInMemory=true; sessionSet(TRACKED_KEY, 'true');
      await postVisitor('ping');
      return true;
    }
    sessionRemove(TRACKED_KEY);
    return false;
  })();

  try {
    return await trackInitPromise;
  } finally {
    trackInitPromise = null;
  }
}

async function getStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/visitors`, { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      if (data.success) {
        return {
          total: parseInt(data.total, 10) || 0,
          online: parseInt(data.online, 10) || 0,
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function useVisitorCounter(enabled = true) {
  const [onlineCount, setOnlineCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const pingOkRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function refresh() {
      const stats = await getStats();
      if (cancelled || !stats) return;

      const online = pingOkRef.current ? Math.max(stats.online, 1) : stats.online;
      setOnlineCount(online);
      setTotalCount(stats.total);
    }

    async function init() {
      const ok = await trackVisitorOnce();
      pingOkRef.current = ok;
      if (!cancelled && ok) {
        setOnlineCount((prev) => Math.max(prev, 1));
      }
      await refresh();
    }

    init();

    const pingIntervalId = setInterval(async () => {
      const ok = await postVisitor('ping');
      pingOkRef.current = pingOkRef.current || ok;
      await refresh();
    }, PING_INTERVAL);

    const updateIntervalId = setInterval(refresh, UPDATE_INTERVAL);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        postVisitor('ping').then((ok) => {
          pingOkRef.current = pingOkRef.current || ok;
          refresh();
        });
      }
    };

    const onBeforeUnload = () => beaconVisitor('ping');

    document.addEventListener('visibilitychange', onVisibilityChange, { passive: true });
    window.addEventListener('beforeunload', onBeforeUnload, { passive: true });

    return () => {
      cancelled = true;
      clearInterval(pingIntervalId);
      clearInterval(updateIntervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [enabled]);

  return { onlineCount, totalCount };
}
