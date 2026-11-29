import { kv } from '@vercel/kv';
import { getSavedAdminData } from './adminCredentials.js';
import { verifyAdminRequest, adminRevocationKey, ADMIN_REVOCATION_SECONDS } from './adminAuth.js';
export async function verifySnapshotAdminRequest(req, data) {
  if (!verifyAdminRequest(req, data)) return false;
  const key = adminRevocationKey(req);
  return Boolean(key) && !(await kv.get(key));
}
export async function verifyCurrentAdminRequest(req) {
  if (!String(req.headers?.cookie || '').includes('duy_admin_session=')) return false;
  return verifySnapshotAdminRequest(req, await getSavedAdminData());
}
export async function revokeAdminRequest(req) {
  if (!await verifyCurrentAdminRequest(req)) return;
  await kv.set(adminRevocationKey(req), '1', { ex: ADMIN_REVOCATION_SECONDS });
}
