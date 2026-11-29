// Test-only JS model of Redis atomic operations. Not a Redis or Lua runtime.
// Intentionally throws on unknown scripts. Use isolated Redis in staging to validate actual EVAL semantics.
export function mockAtomicEval(map, fail = new Set()) {
  return async (script, keys, args) => {
    for (const key of keys) if (fail.has(key)) throw Error('TEST_KV_FAILURE');
    const readJson = key => JSON.parse(map.get(key) || '{}');
    if (script.startsWith('-- CMS_CAS_V16')) {
      const previous = map.get(keys[0]);
      if ((readJson(keys[0])._cmsRevision || 'legacy') !== args[0]) return 0;
      if (previous) map.set(keys[1], previous);
      map.set(keys[0], args[1]); return 1;
    }
    if (script.startsWith('-- BLOG_INCREMENT_V16')) {
      const data = readJson(keys[0]); const slug = args[0];
      const base = Math.max(Number(data[slug]) || 0, Number(args[1]) || 0, 0);
      if(keys.length>1&&map.has(keys[1]))return base;const next=base+1;
      data[slug] = next; map.set(keys[0], JSON.stringify(data));if(keys.length>1)map.set(keys[1],'1');return next;
    }
    if (script.startsWith('-- VISITOR_UPDATE_V16')) {
      const [nowString, action, id] = args, now=Number(nowString);
      const previous=Number(map.get(keys[3])||0);
      if(action==='ping'&&previous>0&&now-previous<30000)return 0;
      const online=readJson(keys[1]);
      for(const [k,v] of Object.entries(online))if(typeof v!=='number'||now-v>=300000)delete online[k];
      online[id]=now;
      const total=Number(map.get(keys[0])||0);
      if(!Number.isInteger(total)||total<0)throw Error('Invalid visitor counter');
      if(action==='track'&&!map.has(keys[2])){map.set(keys[0],String(total+1));map.set(keys[2],'1');}
      map.set(keys[3],String(now));map.set(keys[1],JSON.stringify(online));return 1;
    }
    throw Error('Unknown Redis script in V16 test model');
  };
}
