import {
    SITE_LOCK_DEFAULT,
    normalizeSiteLock,
    writeSiteLockToStorage,
    clearSiteLockDraft,
} from '../../../lib/siteLockStore.js';

const API_ENDPOINT = '/api/site-lock';

/**
 * Sync site-lock state với server + localStorage (optimistic).
 *
 * - Ghi localStorage NGAY (không đợi API) → tab public cùng window nhận event ngay.
 * - Gọi API `/api/site-lock` để persist lên KV.
 * - Nếu enabled=true mà trước đó đang false → set lockedAt = Date.now().
 * - Nếu enabled=false (tắt) → reset lockedAt = 0.
 * - Trả về `{ ok, data, warning, error }`.
 *
 * @param {{ enabled: boolean, title?: string, message?: string, lockedAt?: number }} input
 * @param {{ token?: string, showNotification?: Function, prevEnabled?: boolean }} [opts]
 */
export async function saveSiteLockState(input, opts = {}) {
    const now = Date.now();
    const src = (input && typeof input === 'object') ? input : {};
    const wasEnabled = typeof opts.prevEnabled === 'boolean'
        ? opts.prevEnabled
        : false;

    // Xác định lockedAt dựa trên transition enabled.
    let lockedAt = Number(src.lockedAt) || 0;
    if (src.enabled && !wasEnabled) {
        // Tick ON mới → set timestamp.
        lockedAt = now;
    } else if (!src.enabled) {
        // Tắt → reset.
        lockedAt = 0;
    }
    // Nếu enabled=true mà lockedAt=0 (edge case) → set luôn.
    if (src.enabled && !lockedAt) {
        lockedAt = now;
    }

    const normalized = normalizeSiteLock({
        enabled: Boolean(src.enabled),
        title: src.title,
        message: src.message,
        lockedAt,
    });

    // Optimistic local write — tab public sẽ tự đồng bộ qua storage event.
    // Broadcast only after the server confirms persistence.

    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            cache: 'no-store',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
            },
            body: JSON.stringify(normalized),
        });

        let result = null;
        try {
            result = await response.json();
        } catch {
            /* ignore */
        }

        if (response.status === 401) {
            const error = new Error('Unauthorized');
            error.code = 'UNAUTHORIZED';
            throw error;
        }

        if (!response.ok) {
            const error = new Error(result?.error || `HTTP ${response.status}`);
            error.code = `HTTP_${response.status}`;
            throw error;
        }

        if (result && result.success && result.data) {
            const serverNormalized = normalizeSiteLock(result.data);
            writeSiteLockToStorage(serverNormalized);
            // Save thành công → xoá draft (admin đã chốt content).
            clearSiteLockDraft();
            return {
                ok: true,
                warning: Boolean(result.warning),
                data: serverNormalized,
                message: result.message,
            };
        }

        throw new Error('Máy chủ không xác nhận đã lưu trạng thái khoá trang.');
    } catch (error) {
        console.warn('saveSiteLockState server error:', error);
        return {
            ok: false,
            warning: false,
            data: null,
            error,
            message: 'Không lưu được cấu hình lên server. Bản nháp cục bộ chưa được áp dụng chính thức.',
        };
    }
}

/**
 * Đọc state hiện tại từ server.
 */
export async function fetchSiteLockState() {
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