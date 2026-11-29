// ========================================
// SITE LOCK STORE — canonical source of truth
// ========================================
// Một module dùng chung cho cả client và server.
// - Server (middleware): đọc KV state để block HTML ngay tại edge.
// - Client (hook + admin): subscribe để UI luôn đồng bộ.
//
// Quy tắc:
//   1. localStorage là canonical client-side (ghi tức thì, optimistic).
//   2. Server KV là canonical server-side, mirror về client.
//   3. Khi KV lỗi → client dùng localStorage (vẫn khoá trang được).
//   4. Khi localStorage trống → fetch server.
//   5. Khi enabled=true ở bất kỳ nguồn nào → khoá.

export const SITE_LOCK_STORAGE_KEY = 'site-lock:state:v1';
export const SITE_LOCK_BROADCAST_KEY = 'site-lock:broadcast:v1';

export const SITE_LOCK_DEFAULT = Object.freeze({
    enabled: false,
    title: 'Website tạm thời đang được bảo trì',
    message:
        'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.',
    lockedAt: 0, // timestamp (ms) lúc bật khoá, 0 = chưa khoá
});

/**
 * Chuẩn hoá state, chỉ giữ các field whitelist.
 * Mọi field khác (contact*, ...) sẽ bị bỏ qua để đảm bảo không lộ
 * thông tin riêng tư qua giao diện khoá.
 */
const ALLOWED_FIELDS = ['enabled', 'title', 'message', 'lockedAt'];

export function normalizeSiteLock(input) {
    const src = input && typeof input === 'object' ? input : {};
    const out = {};
    for (const key of ALLOWED_FIELDS) {
        if (key === 'enabled') {
            out.enabled = Boolean(src.enabled);
        } else if (key === 'lockedAt') {
            const n = Number(src.lockedAt);
            out.lockedAt = Number.isFinite(n) && n > 0 ? n : 0;
        } else {
            const raw = src[key];
            out[key] = typeof raw === 'string' && raw.trim() ? raw.trim() : SITE_LOCK_DEFAULT[key];
        }
    }
    return out;
}

/**
 * Đọc site lock từ localStorage (client). Trả về default nếu không có.
 */
export function readSiteLockFromStorage() {
    if (typeof window === 'undefined') return { ...SITE_LOCK_DEFAULT };
    try {
        const raw = window.localStorage.getItem(SITE_LOCK_STORAGE_KEY);
        if (!raw) return { ...SITE_LOCK_DEFAULT };
        const parsed = JSON.parse(raw);
        return normalizeSiteLock(parsed);
    } catch {
        return { ...SITE_LOCK_DEFAULT };
    }
}

/**
 * Ghi site lock vào localStorage.
 */
export function writeSiteLockToStorage(state) {
    if (typeof window === 'undefined') return;
    try {
        const normalized = normalizeSiteLock(state);
        window.localStorage.setItem(SITE_LOCK_STORAGE_KEY, JSON.stringify(normalized));
        // Broadcast cho tab khác qua storage event.
        window.localStorage.setItem(
            SITE_LOCK_BROADCAST_KEY,
            JSON.stringify({ enabled: normalized.enabled, ts: Date.now() })
        );
    } catch (e) {
        console.warn('writeSiteLockToStorage failed:', e);
    }
}

/**
 * Merge state từ server và localStorage: ưu tiên enabled=true nếu 1 trong 2 nguồn nói true.
 * Mục đích: nếu KV fail trên local dev mà localStorage có enabled=true → vẫn khoá.
 */
export function mergeSiteLock(serverState, clientState) {
    // A successful server response always wins, including explicit unlock.
    return normalizeSiteLock(serverState ?? clientState);

}

// ============================================================
// FORM DRAFT — giữ nội dung admin đang gõ khi reload/KV fail
// ============================================================

const DRAFT_KEY = 'site-lock:draft:v1';
const DRAFT_FIELDS = ['title', 'message'];

/**
 * Lưu form draft (title, message) vào localStorage.
 * Được gọi mỗi khi admin thay đổi nội dung.
 */
export function writeSiteLockDraft(fields) {
    if (typeof window === 'undefined') return;
    try {
        const draft = {};
        for (const k of DRAFT_FIELDS) {
            const v = fields?.[k];
            draft[k] = typeof v === 'string' ? v : '';
        }
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
        /* ignore */
    }
}

/**
 * Đọc form draft từ localStorage.
 */
export function readSiteLockDraft() {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.localStorage.getItem(DRAFT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        const out = {};
        for (const k of DRAFT_FIELDS) {
            out[k] = typeof parsed[k] === 'string' ? parsed[k] : '';
        }
        return out;
    } catch {
        return null;
    }
}

/**
 * Xoá form draft (gọi sau khi save thành công nếu muốn).
 */
export function clearSiteLockDraft() {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem(DRAFT_KEY);
    } catch {
        /* ignore */
    }
}

/**
 * Chọn giá trị ưu tiên cho form khi populate:
 *  1. Draft người dùng vừa gõ (nếu có)
 *  2. localStorage state (nếu có content)
 *  3. Server data (nếu có content)
 *  4. Default
 */
export function resolveFormInitial(serverState, localState) {
    const draft = readSiteLockDraft();
    const server = normalizeSiteLock(serverState);
    const local = normalizeSiteLock(localState);

    const out = { ...server };
    // Ưu tiên nguồn có giá trị khác default cho title/message.
    for (const k of DRAFT_FIELDS) {
        if (draft && draft[k] && draft[k].trim()) {
            out[k] = draft[k];
        } else if (local[k] && local[k].trim() && local[k] !== SITE_LOCK_DEFAULT[k]) {
            out[k] = local[k];
        } else if (!out[k] || out[k] === SITE_LOCK_DEFAULT[k]) {
            // giữ default
        }
    }
    // enabled ưu tiên server → local (vì draft không lưu enabled).
    out.enabled = serverState ? Boolean(server.enabled) : Boolean(local.enabled);
    return out;
}