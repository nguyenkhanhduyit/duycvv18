import {validSiteLockWrite} from '../lib/cmsValidation.js';
// ========================================
// VERCEL API ROUTE - Site Lock State
// Lưu trữ state khoá trang riêng biệt với website_data để:
//   - Tách biệt critical infrastructure state khỏi content data
//   - Giảm race condition khi cập nhật
//   - Có thể truy vấn nhanh từ middleware mà không cần load cả blob
// GET  /api/site-lock  → trả state hiện tại (enabled + content + lockedAt)
// POST /api/site-lock  → cập nhật state (cần admin token)
// ========================================

import { kv } from '@vercel/kv';
import { guardApiRequest } from '../lib/apiSecurity.js';
import { verifyCurrentAdminRequest } from '../lib/adminSessionStore.js';

export const SITE_LOCK_KEY = 'site_lock_state';
export const SITE_LOCK_DEFAULT = Object.freeze({
    enabled: false,
    title: 'Website tạm thời đang được bảo trì',
    message:
        'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.',
    lockedAt: 0,
});

const ALLOWED_FIELDS = ['enabled', 'title', 'message', 'lockedAt'];

export function normalizeSiteLock(input) {
    const src = input && typeof input === 'object' ? input : {};
    const out = { ...SITE_LOCK_DEFAULT };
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
 * Đọc site lock state từ KV. Trả về default nếu KV lỗi hoặc chưa có.
 */
export async function readSiteLockFromKv() {
    try {
        const raw = await kv.get(SITE_LOCK_KEY);
        if (!raw) return { ...SITE_LOCK_DEFAULT };
        const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return normalizeSiteLock(data);
    } catch (error) {
        console.warn('KV read site_lock_state error:', error?.message || error);
        throw error;
    }
}

export default async function handler(req, res) {
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    const scope = req.method === 'POST' ? 'api_admin_write' : 'api_read';
    const guard = await guardApiRequest(req, res, {
        scope,
        methods: ['GET', 'POST'],
        maxBodyBytes: 32_768,
    });
    if (guard.handled) return;

    try {
        if (req.method === 'GET') {
            const state = await readSiteLockFromKv();
            res.setHeader('Cache-Control', 'no-store, must-revalidate');
            return res.status(200).json({
                success: true,
                data: state,
            });
        }

        if (req.method === 'POST') {
            if (!await verifyCurrentAdminRequest(req)) {
                return res.status(401).json({
                    success: false,
                    error: 'Unauthorized - Invalid or missing token',
                });
            }

            const body = req.body;
            if (!validSiteLockWrite(body)) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid data format',
                });
            }

            const normalized = normalizeSiteLock(body);

            // Nếu bật khoá mà chưa có lockedAt → ghi nhận thời điểm bật.
            if (normalized.enabled && !normalized.lockedAt) {
                normalized.lockedAt = Date.now();
            }
            // Nếu tắt khoá → xoá lockedAt.
            if (!normalized.enabled) {
                normalized.lockedAt = 0;
            }

            try {
                await kv.set(SITE_LOCK_KEY, JSON.stringify(normalized));
                return res.status(200).json({
                    success: true,
                    data: normalized,
                    message: 'Site lock đã được cập nhật',
                });
            } catch (kvError) {
                console.error('KV set site_lock_state error:', kvError);
                return res.status(503).json({
                    success: false,
                    error: 'Không thể lưu trạng thái khoá trang lên KV.',
                    code: 'KV_SAVE_FAILED',
                });
            }
        }

        return res.status(405).json({
            success: false,
            error: 'Method not allowed',
        });
    } catch (error) {
        console.error('site-lock API error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            details: error?.message,
        });
    }
}