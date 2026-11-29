// Redis scripts preserve legacy storage keys and perform read/modify/write inside Redis.
export const BLOG_INCREMENT = `-- BLOG_INCREMENT_V16
local raw = redis.call('GET', KEYS[1])
local map = raw and cjson.decode(raw) or {}
local slug = ARGV[1]
local previous = tonumber(map[slug]) or 0
local base = math.max(previous, tonumber(ARGV[2]) or 0, 0)
if #KEYS > 1 and redis.call('GET', KEYS[2]) then return base end
local next = base + 1
map[slug] = next
redis.call('SET', KEYS[1], cjson.encode(map))
if #KEYS > 1 then redis.call('SET', KEYS[2], '1', 'EX', 86400) end
return next`;

export const VISITOR_UPDATE = `-- VISITOR_UPDATE_V16
local now = tonumber(ARGV[1])
local action = ARGV[2]
local id = ARGV[3]
local previous = tonumber(redis.call('GET', KEYS[4]) or '0')
if action == 'ping' and previous > 0 and now - previous < 30000 then return 0 end
local raw = redis.call('GET', KEYS[2])
local online = raw and cjson.decode(raw) or {}
for k,v in pairs(online) do
  if type(v) ~= 'number' or now - v >= 300000 then online[k] = nil end
end
online[id] = now
local serialized = cjson.encode(online)
local total = redis.call('GET', KEYS[1])
if total and (not tonumber(total) or tonumber(total) < 0 or tonumber(total) % 1 ~= 0) then error('Invalid visitor counter') end
if action == 'track' and not redis.call('GET', KEYS[3]) then
  redis.call('INCR', KEYS[1])
  redis.call('SET', KEYS[3], '1')
end
redis.call('SET', KEYS[4], tostring(now), 'EX', 120)
redis.call('SET', KEYS[2], serialized)
return 1`;
