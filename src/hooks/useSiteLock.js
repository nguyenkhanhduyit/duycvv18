import { useEffect, useState, useCallback, useRef } from 'react';
import {
    SITE_LOCK_DEFAULT,
    SITE_LOCK_STORAGE_KEY,
    SITE_LOCK_BROADCAST_KEY,
    normalizeSiteLock,
    mergeSiteLock,
} from '../../lib/siteLockStore.js';

const API_ENDPOINT = '/api/site-lock';
const POLL_INTERVAL_MS = 30_000;

function readStorageSnapshot() {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.localStorage.getItem(SITE_LOCK_STORAGE_KEY);
        if (!raw) return null;
        return normalizeSiteLock(JSON.parse(raw));
    } catch {
        return null;
    }
}

async function fetchServerState() {
    if (typeof window === 'undefined') return null;
    try {
        const res = await fetch(API_ENDPOINT, {
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
            headers: { Accept: 'application/json' },
        });
        if (!res.ok) return null;
        const json = await res.json();
        if (json && json.success && json.data) {
            return normalizeSiteLock(json.data);
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Hook theo dõi trạng thái khoá trang.
 *
 * Đặc tính VIP PRO:
 *  - Khởi tạo state ĐỒNG BỘ từ localStorage (tránh flash nội dung gốc khi site đang khoá).
 *  - Sau mount: fetch server state để merge với local (server = source of truth).
 *  - Lắng nghe storage event để đồng bộ giữa các tab.
 *  - Polling nhẹ 30s/lần để bắt thay đổi từ admin tab khác.
 *
 * @returns {{ siteLock: object, loading: boolean, refresh: () => Promise<void> }}
 */
export function useSiteLock() {
    const [siteLock, setSiteLock] = useState(() => {
        const snapshot = readStorageSnapshot();
        return snapshot || { ...SITE_LOCK_DEFAULT };
    });

    const [loading, setLoading] = useState(() => !readStorageSnapshot());

    const inFlightRef = useRef(false);

    const refresh = useCallback(async () => {
        if (inFlightRef.current) return;
        inFlightRef.current = true;
        try {
            const serverState = await fetchServerState();
            const localState = readStorageSnapshot();
            const merged = mergeSiteLock(serverState, localState);
            try {
                window.localStorage.setItem(
                    SITE_LOCK_STORAGE_KEY,
                    JSON.stringify(merged)
                );
            } catch {
                /* ignore */
            }
            setSiteLock(previous => JSON.stringify(previous)===JSON.stringify(merged)?previous:merged);
        } finally {
            inFlightRef.current = false;
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh();

        const handleStorage = (event) => {
            if (
                event.key === SITE_LOCK_STORAGE_KEY ||
                event.key === SITE_LOCK_BROADCAST_KEY
            ) {
                const snapshot = readStorageSnapshot();
                if (snapshot) setSiteLock(previous => JSON.stringify(previous)===JSON.stringify(snapshot)?previous:snapshot);
            }
        };

        window.addEventListener('storage', handleStorage);

        const pollId = window.setInterval(() => {
            if (document.visibilityState !== 'visible') return;
            refresh();
        }, POLL_INTERVAL_MS);

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                refresh();
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            window.removeEventListener('storage', handleStorage);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.clearInterval(pollId);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { siteLock, loading, refresh };
}