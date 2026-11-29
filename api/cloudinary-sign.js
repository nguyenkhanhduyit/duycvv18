// ========================================
// VERCEL API ROUTE - Cloudinary Sign
// GET /api/cloudinary-sign - trả về thông tin ký upload ảnh (yêu cầu admin token)
// ========================================

import crypto from 'crypto';
import { withApiSecurity } from '../lib/apiSecurity.js';

const CLOUDINARY_CLOUD_NAME =
    process.env.CLOUDINARY_CLOUD_NAME;

const CLOUDINARY_API_KEY =
    process.env.CLOUDINARY_API_KEY;

const CLOUDINARY_API_SECRET =
    process.env.CLOUDINARY_API_SECRET;

const CLOUDINARY_UPLOAD_PRESET =
    process.env.CLOUDINARY_UPLOAD_PRESET;

async function handler(req, res) {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        return res.status(500).json({
            success: false,
            error: 'Missing Cloudinary credentials'
        });
    }

    const timestamp = Math.floor(Date.now() / 1000);

    const paramsToSign = [`timestamp=${timestamp}`];
    if (CLOUDINARY_UPLOAD_PRESET) {
        paramsToSign.push(`upload_preset=${CLOUDINARY_UPLOAD_PRESET}`);
    }
    const stringToSign = paramsToSign.sort().join('&');

    const signature = crypto
        .createHash('sha1')
        .update(stringToSign + CLOUDINARY_API_SECRET)
        .digest('hex');

    return res.status(200).json({
        success: true,
        cloudName: CLOUDINARY_CLOUD_NAME,
        apiKey: CLOUDINARY_API_KEY,
        timestamp,
        signature,
        uploadPreset: CLOUDINARY_UPLOAD_PRESET || null
    });
}

export default withApiSecurity(handler, {
    scope: 'api_cloudinary',
    methods: ['GET'],
    requireAdminToken: true,
});
