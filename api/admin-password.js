import { verifySnapshotAdminRequest } from '../lib/adminSessionStore.js';
import { kv } from '@vercel/kv';
import { withApiSecurity } from '../lib/apiSecurity.js';
import { clearAdminSession } from '../lib/adminAuth.js';
import { cmsRevision, nextCmsRevision, compareAndSetCms } from '../lib/cmsRevision.js';
import { getSavedAdminData, hashAdminPassword, verifyStoredPassword } from '../lib/adminCredentials.js';
import { getDefaultWebsiteData } from '../lib/defaultWebsiteData.js';

export default withApiSecurity(async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 12 || newPassword.length > 200 || newPassword === currentPassword) {
    return res.status(400).json({ success: false, error: 'Mật khẩu mới phải khác mật khẩu cũ và dài từ 12 đến 200 ký tự.' });
  }
  try {
    const stored = await getSavedAdminData();
    if (!await verifySnapshotAdminRequest(req, stored) || !verifyStoredPassword(currentPassword, stored)) {
      return res.status(401).json({ success: false, error: 'Mật khẩu hiện tại không đúng.' });
    }
    const data = stored || getDefaultWebsiteData();
    data.settings = { ...(data.settings || {}), adminPasswordHash: hashAdminPassword(newPassword) };
    delete data.settings.adminPassword;
    const expected = cmsRevision(stored);
    nextCmsRevision(data);
    if (!await compareAndSetCms(kv, expected, data)) return res.status(409).json({ success: false, error: 'Dữ liệu đã thay đổi. Vui lòng thử lại.' });
    clearAdminSession(req, res);
    return res.status(200).json({ success: true, message: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.' });
  } catch (error) {
    console.error('admin-password update error', error);
    return res.status(503).json({ success: false, error: 'Không thể lưu mật khẩu mới lên hệ thống.' });
  }
}, { scope: 'api_admin_write', methods: ['POST'], requireAdminToken: true, maxBodyBytes: 8192 });
