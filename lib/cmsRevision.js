import { randomUUID } from 'node:crypto';
export function cmsRevision(data) { return typeof data?._cmsRevision === 'string' ? data._cmsRevision : 'legacy'; }
export function nextCmsRevision(data) { data._cmsRevision = randomUUID(); return data._cmsRevision; }
// All writers of website_data must use this CAS. Backup is a single previous snapshot, not a full backup strategy.
export const CMS_CAS = `-- CMS_CAS_V16
local raw = redis.call('GET', KEYS[1])
local revision = 'legacy'
if raw then
  local old = cjson.decode(raw)
  revision = old._cmsRevision or 'legacy'
end
if revision ~= ARGV[1] then return 0 end
if raw then redis.call('SET', KEYS[2], raw) end
redis.call('SET', KEYS[1], ARGV[2])
return 1`;
export async function compareAndSetCms(store, expected, data) {
  return Number(await store.eval(CMS_CAS, ['website_data','website_data:previous'], [expected, JSON.stringify(data)])) === 1;
}
