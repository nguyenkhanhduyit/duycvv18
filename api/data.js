import { verifySnapshotAdminRequest } from '../lib/adminSessionStore.js';
import {validateCmsWrite} from '../lib/cmsValidation.js';
import {normalizeTranslation,validTranslation} from '../lib/translationConfig.js';
import { preservePublishedBlogUrls } from '../lib/blogSlugRedirects.js';
import { requireStoredCms } from '../lib/publicReadiness.js';
import {validateRedirects} from '../lib/redirectMatch.js';
import {validateSocialList,safeImageUrl} from '../lib/socialLinks.js';
import { normalizeHomeTheme, validateHomeTheme, applySharedBrandGradient } from '../lib/homeTheme.js';
import { normalizeSiteOrigin } from '../lib/seoPolicy.js';
import { normalizeBrandColors } from '../lib/brandColors.js';
// ========================================
// VERCEL API ROUTE - Website Data Management
// GET /api/data - Lấy dữ liệu website
// POST /api/data - Lưu dữ liệu website
// ========================================

import { kv } from '@vercel/kv';
import { guardApiRequest } from '../lib/apiSecurity.js';
import { cmsRevision, nextCmsRevision, compareAndSetCms } from '../lib/cmsRevision.js';
import { prepareBlogPostsForSave } from '../lib/blogSlug.js';
import { isPublicBlogPost } from '../lib/formatRobotsMeta.js';
import { resolveGoogleVerificationFromData } from '../lib/resolveGoogleVerification.js';
import { extractGoogleVerification } from '../lib/googleVerification.js';
import { getDefaultWebsiteData, mergeWebsiteDataDefaults } from '../lib/defaultWebsiteData.js';

// Default data structure
const getDefaultData = () => getDefaultWebsiteData();

function mergeSeoDefaults(data) {
    return mergeWebsiteDataDefaults(data);
}

function sanitizeSeoVerification(data) {
    if (!data?.seo) return;
    data.seo.googleSiteVerification = resolveGoogleVerificationFromData(data);
}

export default async function handler(req, res) {
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    const scope = req.method === 'POST' ? 'api_admin_write' : 'api_read';
    const guard = await guardApiRequest(req, res, {
        scope,
        methods: ['GET', 'POST'],
        maxBodyBytes: 2_000_000,
    });
    if (guard.handled) return;

    const DATA_KEY = 'website_data';

    try {
        if (req.method === 'GET') {
            // Separate public reads from privileged CMS reads.
            const adminRead = String(req.query?.admin || new URL(req.url || '/', 'http://localhost').searchParams.get('admin') || '') === '1';
            res.setHeader('Cache-Control', 'no-store');

            let data = null;
            
            try {
                const kvData = await kv.get(DATA_KEY);
                if (kvData) {
                    data = typeof kvData === 'string' ? JSON.parse(kvData) : kvData;
                }
            } catch (kvError) {
                console.error('KV get error:', kvError);
                return res.status(503).json({ success: false, error: 'Không thể đọc dữ liệu từ KV.' });
            }

            if (adminRead && !await verifySnapshotAdminRequest(req, data)) return res.status(401).json({ success: false, error: 'Unauthorized' });
            const revision = cmsRevision(data);
            if (!adminRead) {
                try { requireStoredCms(data); } catch { res.setHeader('Retry-After','120'); return res.status(503).json({success:false,error:'Website chưa có dữ liệu CMS.'}); }
            }
            // If no data in KV, return default (admin initialization or local development)
            if (!data) {
                data = getDefaultData();
            } else {
                data = mergeSeoDefaults(data);
            }

            // Never return credentials to anonymous visitors or the browser admin editor.
            const exposed = { ...data, seo:{...data.seo,siteUrl:normalizeSiteOrigin(data.seo?.siteUrl,process.env.SITE_URL,`${req.headers['x-forwarded-proto']||'https'}://${req.headers['x-forwarded-host']||req.headers.host||''}`)}, settings: { ...(data.settings || {}) } };
            delete exposed.settings.adminPassword;
            delete exposed.settings.adminPasswordHash;
            if(adminRead) exposed._cmsRevision = revision;
            else { delete exposed._cmsRevision; delete exposed.settings.adminAvatar; }
            if (!adminRead && exposed.blog) exposed.blog = { ...exposed.blog, posts: (exposed.blog.posts || []).filter(isPublicBlogPost) };
            return res.status(200).json({ success: true, admin: adminRead, data: exposed });

        } else if (req.method === 'POST') {
            // POST - Lưu dữ liệu website
            
            const oldValue = await kv.get(DATA_KEY);
            const oldData = oldValue ? (typeof oldValue === 'string' ? JSON.parse(oldValue) : oldValue) : null;
            if (!await verifySnapshotAdminRequest(req, oldData)) {
                return res.status(401).json({
                    success: false,
                    error: 'Unauthorized - Invalid or missing token'
                });
            }

            const newData = req.body;

            // Validate data structure
            const validationError = validateCmsWrite(newData);
            if (validationError) {
                return res.status(400).json({
                    success: false,
                    error: validationError
                });
            }

            if (newData.blog?.posts) {
                const { posts: blogPosts, errors: blogPostErrors } = prepareBlogPostsForSave(
                    newData.blog.posts
                );
                if (blogPostErrors.length) {
                    return res.status(400).json({
                        success: false,
                        error: blogPostErrors[0],
                        errors: blogPostErrors,
                    });
                }
                newData.blog.posts = blogPosts;
            }

            // Passwords are only managed through /api/admin-password.
            // Preserve the server-side hash/legacy value when saving unrelated CMS data.
            if (newData._cmsRevision !== cmsRevision(oldData)) return res.status(409).json({ success:false, code:'CMS_CONFLICT', revision:cmsRevision(oldData), error:'Dữ liệu đã thay đổi hoặc thiếu phiên bản. Giữ nội dung chưa lưu và tải lại trước khi sửa tiếp.' });
            if(Object.hasOwn(newData,'translation')&&!validTranslation(newData.translation))return res.status(400).json({success:false,error:'Cấu hình ngôn ngữ không hợp lệ.'});
            // Older clients omitting the new flag must not silently re-enable translation.
            newData.translation=normalizeTranslation({...(oldData?.translation||{}),...(newData.translation||{})});
            if (oldData?.i18n && (newData.translation.mode==='google'||!Object.hasOwn(newData,'i18n'))) newData.i18n=oldData.i18n;
        if(newData.translation.mode==='google'&&Array.isArray(newData.blog?.posts)){const archived=new Map((oldData?.blog?.posts||[]).filter(p=>p.id!=null).map(p=>[String(p.id),p.locales]));for(const p of newData.blog.posts)if(archived.has(String(p.id)))p.locales=archived.get(String(p.id));}
            if (Object.hasOwn(newData,'homeTheme')) {
                if (!validateHomeTheme(newData.homeTheme)) return res.status(400).json({success:false,error:'Cấu hình màu trang chủ không hợp lệ.'});
                newData.homeTheme = normalizeHomeTheme(newData.homeTheme);
            } else if (oldData?.homeTheme) newData.homeTheme = normalizeHomeTheme(oldData.homeTheme);
            if (newData.hero && (newData.hero.titleGradient || oldData?.hero?.titleGradient)) newData.hero.titleGradient = normalizeBrandColors(newData.hero.titleGradient || oldData?.hero?.titleGradient);
            if (newData.footer) {
                newData.footer.brandColor = normalizeBrandColors(newData.footer.brandColor || oldData?.footer?.brandColor);
                if (!Object.hasOwn(newData.footer,'brandIcon') && oldData?.footer?.brandIcon) newData.footer.brandIcon = oldData.footer.brandIcon;
            }
            if(newData.homeTheme?.sharedGradient) Object.assign(newData,applySharedBrandGradient(newData,newData.homeTheme));
            try {
                const redirectOrigin=normalizeSiteOrigin(newData.seo?.siteUrl,process.env.SITE_URL,'https://www.nguyenkhanhduyit.site');
                const rules=Object.hasOwn(newData,'redirects')?validateRedirects(newData.redirects,redirectOrigin):(oldData?.redirects||[]);
                newData.redirects=preservePublishedBlogUrls(oldData?.blog?.posts,newData.blog?.posts,rules,redirectOrigin);
                if(newData.footer){if(!Object.hasOwn(newData.footer,'brandIconEnabled')) newData.footer.brandIconEnabled=oldData?.footer?.brandIconEnabled!==false;else newData.footer.brandIconEnabled=newData.footer.brandIconEnabled!==false;if(Object.hasOwn(newData.footer,'socials'))newData.footer.socials=validateSocialList(newData.footer.socials);}
                if(newData.widgets?.socialBar?.items) newData.widgets.socialBar.items=validateSocialList(newData.widgets.socialBar.items);
            }catch(error){return res.status(400).json({success:false,error:error.message});}
            newData.settings = { ...(newData.settings || {}) };
            newData.settings.adminAvatar=safeImageUrl(Object.hasOwn(newData.settings,'adminAvatar')?newData.settings.adminAvatar:oldData?.settings?.adminAvatar);
            delete newData.settings.adminPassword;
            delete newData.settings.adminPasswordHash;
            if (oldData?.settings?.adminPasswordHash) newData.settings.adminPasswordHash = oldData.settings.adminPasswordHash;
            else if (oldData?.settings?.adminPassword) newData.settings.adminPassword = oldData.settings.adminPassword;
            sanitizeSeoVerification(newData);
            if (newData.company?.googleWebmaster) {
                const gwtCode = extractGoogleVerification(newData.company.googleWebmaster);
                if (gwtCode) newData.company.googleWebmaster = gwtCode;
            }

            try {
                // Save to Vercel KV
                const expected = cmsRevision(oldData);
                const revision = nextCmsRevision(newData);
                if (!await compareAndSetCms(kv, expected, newData)) return res.status(409).json({success:false,code:'CMS_CONFLICT',error:'Dữ liệu vừa được cập nhật ở phiên khác. Nội dung chưa lưu cần được đối chiếu trước khi thử lại.'});
                return res.status(200).json({
                    success: true,
                    message: 'Data saved successfully to Vercel KV', revision, redirects: newData.redirects
                });
            } catch (kvError) {
                console.error('Error saving to KV:', kvError);
                return res.status(503).json({
                    success: false,
                    error: 'Không thể lưu dữ liệu lên Vercel KV. Không có thay đổi nào được xác nhận.',
                    code: 'KV_SAVE_FAILED'
                });
            }

        } else {
            return res.status(405).json({
                success: false,
                error: 'Method not allowed'
            });
        }
    } catch (error) {
        console.error('API Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}
