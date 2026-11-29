import {validateCmsWrite,validSiteLockWrite} from '../../lib/cmsValidation.js';
import {prepareBlogPostsForSave} from '../../lib/blogSlug.js';
import {normalizeSiteLock} from '../../lib/siteLockStore.js';
import {normalizeTranslation,validTranslation,automaticTranslation} from '../../lib/translationConfig.js';
import {translatePublicPage} from '../../lib/googleTranslation.js';
import {preservePublishedBlogUrls} from '../../lib/blogSlugRedirects.js';
import {normalizeSiteOrigin} from '../../lib/seoPolicy.js';
import {validateRedirects} from '../../lib/redirectMatch.js';
import {validateSocialList,safeImageUrl} from '../../lib/socialLinks.js';
import { normalizeHomeTheme, validateHomeTheme, applySharedBrandGradient } from '../../lib/homeTheme.js';
// Local-only API stub for developing the Admin UI without a Vercel KV connection.
// DO NOT DEPLOY to production. All writes require a signed Admin session.
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cmsRevision, nextCmsRevision } from '../../lib/cmsRevision.js';
import { getDefaultWebsiteData, mergeWebsiteDataDefaults } from '../../lib/defaultWebsiteData.js';
import { hasAdminAuthConfiguration, issueAdminSession, clearAdminSession, verifyAdminRequest, adminRevocationKey, ADMIN_REVOCATION_SECONDS } from '../../lib/adminAuth.js';
import { hashAdminPassword, verifyStoredPassword } from '../../lib/adminCredentials.js';
import { isPublicBlogPost } from '../../lib/formatRobotsMeta.js';
import { isValidVisitorId, isValidBlogSlug } from '../../lib/spamGuard.js';

if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
  throw new Error('Local API stub must not run in production.');
}
const translationCache=new Map();
const translationStore={get:async k=>translationCache.get(k),set:async(k,v)=>translationCache.set(k,v),incrby:async(k,n)=>{const x=(translationCache.get(k)||0)+n;translationCache.set(k,x);return x;},expire:async()=>1};
const trackedVisitors = new Set();
const onlineVisitors = new Map();
const blogViews = new Map();
const blogViewEvents = new Map();
const revoked = new Map();
function localAuthorized(req, data=readData()) {
  const now=Date.now();
  for(const [key,expiry] of revoked) if(expiry<=now) revoked.delete(key);
  return verifyAdminRequest(req,data) && !revoked.has(adminRevocationKey(req));
}
function localOrigin(origin) {
  try { const u = new URL(origin); return u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname); }
  catch { return false; }
}

const PORT = Number(process.env.PORT || 3000);
const FILE = new URL('../../api/.dev-data.json', import.meta.url);

function readData() {
  try {
    if (existsSync(FILE)) return mergeWebsiteDataDefaults(JSON.parse(readFileSync(FILE, 'utf8')));
  } catch (error) { throw new Error('Local CMS unreadable; existing file preserved', { cause:error }); }
  return getDefaultWebsiteData();
}
function respond(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
async function bodyJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 2_000_000) throw new Error('Payload exceeds local development limit');
  }
  return JSON.parse(raw || '{}');
}
function validCredentials(value, data) {
  return hasAdminAuthConfiguration() && value?.username === 'admin' && verifyStoredPassword(String(value.password || ''), data);
}
function saveData(data) { const file=fileURLToPath(FILE); const temp=file+'.tmp'; writeFileSync(temp, JSON.stringify(data,null,2), {mode:0o600}); renameSync(temp,file); }

http.createServer(async (req, res) => {
  const host = String(req.headers.host || '');
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/i.test(host)) return respond(res, 403, { success: false, error: 'Local host only' });
  if (req.headers.origin && !localOrigin(req.headers.origin)) return respond(res, 403, { success: false, error: 'Local origin only' });
  const url = new URL(req.url || '/', `http://${host}`);
  if (req.method === 'OPTIONS') return respond(res, 204, {});
  // Local server exposes only these routes; avoids wildcard CORS with session cookies.
  try {
    if(url.pathname==='/api/translate' && req.method==='GET'){try{const lang=url.searchParams.get('lang');const data=readData();if(!automaticTranslation(data))return respond(res,403,{success:false,error:'Google Dịch đang tắt.'});const result=await translatePublicPage({data,lang,path:url.searchParams.get('path')||'/',search:url.searchParams.get('search')||'',store:translationStore});return respond(res,200,{success:true,lang,...result});}catch{return respond(res,503,{success:false,error:'Dịch tự động chưa khả dụng.'});}}
    if (url.pathname === '/api/visitors') {
      if (req.method === 'GET') {
        const now = Date.now();
        for (const [id, timestamp] of onlineVisitors) if (now - timestamp >= 300_000) onlineVisitors.delete(id);
        return respond(res, 200, { success: true, total: trackedVisitors.size, online: onlineVisitors.size });
      }
      if (req.method === 'POST') {
        const { visitorId, action } = await bodyJson(req);
        if (!isValidVisitorId(visitorId) || !['track', 'ping'].includes(action)) return respond(res, 400, { success: false, error: 'Invalid visitor payload' });
        if (action === 'track') trackedVisitors.add(visitorId);
        onlineVisitors.set(visitorId, Date.now());
        return respond(res, 200, { success: true });
      }
      return respond(res, 405, { success: false });
    }
    if (url.pathname === '/api/blog-view') {
      if (!['GET', 'POST'].includes(req.method)) return respond(res, 405, { success: false });
      const payload = req.method === 'POST' ? await bodyJson(req) : {};
      const slug = req.method === 'GET' ? url.searchParams.get('slug') : payload.slug;
      const eventId=payload.eventId;
      if(eventId!==undefined&&(typeof eventId!=='string'||!/^[A-Za-z0-9_-]{16,80}$/.test(eventId)))return respond(res,400,{success:false,error:'Invalid eventId'});
      if (!isValidBlogSlug(slug)) return respond(res, 400, { success: false, error: 'Invalid slug' });
      const post = (readData().blog?.posts || []).find(p => p.slug === slug && isPublicBlogPost(p));
      if (!post) return respond(res, 404, { success: false, error: 'Post not found' });
      let views = Math.max(Number(post.views) || 0, blogViews.get(slug) || 0);
      if (req.method === 'POST') { const now=Date.now(); for(const [k,v] of blogViewEvents)if(v<=now)blogViewEvents.delete(k);const key=eventId?`${slug}:${eventId}`:null;if(!key||!blogViewEvents.has(key)){views+=1;blogViews.set(slug,views);if(key)blogViewEvents.set(key,now+86400000);} }
      return respond(res, 200, { success: true, slug, views });
    }
    if (url.pathname === '/api/admin-login') {
      if (req.method === 'GET') {
        if (url.searchParams.get('session') === '1') {
          const authenticated = localAuthorized(req);
          return respond(res, 200, { success: true, authenticated });
        }
        return respond(res, 200, { success: true, locked: false, failedCount: 0, attemptsRemaining: 5, maxAttempts: 5 });
      }
      if (req.method === 'POST') {
        const credentials = await bodyJson(req);
        if (!validCredentials(credentials, readData())) return respond(res, 401, { success: false, error: 'Sai tài khoản hoặc mật khẩu.' });
        issueAdminSession(req, res, readData());
        return respond(res, 200, { success: true, authenticated: true, locked: false });
      }
    }
    if (url.pathname === '/api/admin-logout' && req.method === 'POST') {
      if(localAuthorized(req)) revoked.set(adminRevocationKey(req),Date.now()+ADMIN_REVOCATION_SECONDS*1000);
      clearAdminSession(req, res);
      return respond(res, 200, { success: true });
    }
    if (url.pathname === '/api/data') {
      if (req.method === 'GET') {
        const adminRead = url.searchParams.get('admin') === '1';
        if (adminRead && !localAuthorized(req)) return respond(res, 401, { success: false, error: 'Unauthorized' });
        const data = readData();
        data.settings = { ...(data.settings || {}) };
        delete data.settings.adminPassword;
        delete data.settings.adminPasswordHash;
        if(adminRead) data._cmsRevision=cmsRevision(data); else { delete data._cmsRevision; delete data.settings.adminAvatar; }
        if (!adminRead && data.blog) data.blog = { ...data.blog, posts: (data.blog.posts || []).filter(isPublicBlogPost) };
        return respond(res, 200, { success: true, admin: adminRead, data });
      }
      if (req.method === 'POST') {
        if (!localAuthorized(req)) return respond(res, 401, { success: false, error: 'Unauthorized' });
        const data = await bodyJson(req);
        const validationError=validateCmsWrite(data);
        if(validationError)return respond(res,400,{success:false,error:validationError});
        const prepared=prepareBlogPostsForSave(data.blog.posts);
        if(prepared.errors.length)return respond(res,400,{success:false,error:prepared.errors[0]});
        data.blog.posts=prepared.posts;
        const stored = readData();
        if (!localAuthorized(req, stored)) return respond(res,401,{success:false});
        if(data._cmsRevision!==cmsRevision(stored))return respond(res,409,{success:false,code:'CMS_CONFLICT',error:'Dữ liệu đã thay đổi. Giữ nội dung chưa lưu.'});
        if(Object.hasOwn(data,'translation')&&!validTranslation(data.translation))return respond(res,400,{success:false,error:'Cấu hình ngôn ngữ không hợp lệ.'});
        // Older clients omitting the new flag must not silently re-enable translation.
            data.translation=normalizeTranslation({...(stored?.translation||{}),...(data.translation||{})});
        if (stored?.i18n && (data.translation.mode==='google'||!Object.hasOwn(data,'i18n'))) data.i18n=stored.i18n;
        if(data.translation.mode==='google'&&Array.isArray(data.blog?.posts)){const archived=new Map((stored?.blog?.posts||[]).filter(p=>p.id!=null).map(p=>[String(p.id),p.locales]));for(const p of data.blog.posts)if(archived.has(String(p.id)))p.locales=archived.get(String(p.id));}
        if (Object.hasOwn(data,'homeTheme')) {
          if (!validateHomeTheme(data.homeTheme)) return respond(res,400,{success:false,error:'Cấu hình màu trang chủ không hợp lệ.'});
          data.homeTheme=normalizeHomeTheme(data.homeTheme);
        } else if (stored.homeTheme) data.homeTheme=normalizeHomeTheme(stored.homeTheme);
        if(data.homeTheme?.sharedGradient) Object.assign(data,applySharedBrandGradient(data,data.homeTheme));
        try {const redirectOrigin=normalizeSiteOrigin(data.seo?.siteUrl,'http://127.0.0.1');const rules=Object.hasOwn(data,'redirects')?validateRedirects(data.redirects,redirectOrigin):(stored.redirects||[]);data.redirects=preservePublishedBlogUrls(stored.blog?.posts,data.blog?.posts,rules,redirectOrigin);if(data.footer){if(!Object.hasOwn(data.footer,'brandIconEnabled'))data.footer.brandIconEnabled=stored.footer?.brandIconEnabled!==false;if(Object.hasOwn(data.footer,'socials'))data.footer.socials=validateSocialList(data.footer.socials);}if(data.widgets?.socialBar?.items)data.widgets.socialBar.items=validateSocialList(data.widgets.socialBar.items);}catch(error){return respond(res,400,{success:false,error:error.message});}
        data.settings = { ...(data.settings || {}) };
        delete data.settings.adminPassword;
        delete data.settings.adminPasswordHash;
        data.settings.adminAvatar=safeImageUrl(Object.hasOwn(data.settings,'adminAvatar')?data.settings.adminAvatar:stored.settings?.adminAvatar);
        // Site-lock endpoint owns its state; don't overwrite with stale CMS snapshot.
        data.siteLock=stored.siteLock;
        if (stored.settings?.adminPasswordHash) data.settings.adminPasswordHash = stored.settings.adminPasswordHash;
        else if (stored.settings?.adminPassword) data.settings.adminPassword = stored.settings.adminPassword;
        const revision=nextCmsRevision(data);
        saveData(data);
        return respond(res, 200, { success: true, revision, redirects:data.redirects });
      }
    }
    if (url.pathname === '/api/admin-password' && req.method === 'POST') {
      if (!localAuthorized(req)) return respond(res, 401, { success: false });
      const change = await bodyJson(req);
      const data = readData();
      if (!localAuthorized(req,data) || !verifyStoredPassword(String(change.currentPassword || ''), data)) return respond(res, 401, { success: false, error: 'Mật khẩu hiện tại không đúng' });
      if (typeof change.newPassword !== 'string' || change.newPassword.length < 12 || change.newPassword.length > 200 || change.newPassword === change.currentPassword) return respond(res, 400, { success: false, error: 'Mật khẩu mới không hợp lệ' });
      data.settings = { ...(data.settings || {}), adminPasswordHash: hashAdminPassword(change.newPassword) };
      delete data.settings.adminPassword;
      nextCmsRevision(data);
      saveData(data);
      clearAdminSession(req, res);
      return respond(res, 200, { success: true });
    }
    if (url.pathname === '/api/site-lock') {
      if (req.method === 'GET') return respond(res, 200, { success: true, data: readData().siteLock || { enabled: false } });
      if (req.method === 'POST') {
        if (!localAuthorized(req)) return respond(res, 401, { success: false });
        const body=await bodyJson(req);
        const data = readData();
        if (!localAuthorized(req,data)) return respond(res,401,{success:false});
        if(!validSiteLockWrite(body))return respond(res,400,{success:false,error:'Invalid site-lock data'});
        data.siteLock=normalizeSiteLock(body);
        data.siteLock.lockedAt=data.siteLock.enabled?(data.siteLock.lockedAt||Date.now()):0;
        saveData(data);
        return respond(res, 200, { success: true, data: data.siteLock });
      }
    }
    if (url.pathname === '/api/cloudinary-sign') return respond(res, 503, { success: false, error: 'Cloudinary is disabled in offline local mode.' });
    return respond(res, 404, { success: false, error: 'Not found in local stub' });
  } catch (error) {
    console.error('[dev-api] request error', error);
    return respond(res, 500, { success: false, error: 'Local development API error' });
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`[dev-api] http://127.0.0.1:${PORT} (local only, signed cookie sessions)`);
});
