import { revokeAdminRequest } from '../lib/adminSessionStore.js';
import { withApiSecurity } from '../lib/apiSecurity.js';
import { clearAdminSession } from '../lib/adminAuth.js';

export default withApiSecurity(async (req, res) => {
  try { await revokeAdminRequest(req); }
  catch { return res.status(503).json({success:false,error:'Không thể thu hồi phiên đăng nhập. Vui lòng thử lại.'}); }
  clearAdminSession(req, res);
  return res.status(200).json({ success: true });
}, { scope: 'api_admin_write', methods: ['POST'] });
