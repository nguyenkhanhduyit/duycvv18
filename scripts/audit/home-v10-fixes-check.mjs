// Offline HTTP integration using the actual local API and a fail-closed KV stub.
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import net from 'node:net';
import {normalizeSocialList,safeImageUrl} from '../../lib/socialLinks.js';
import {validateRedirects,resolveRedirectTarget} from '../../lib/redirectMatch.js';
import {mergeSiteLock} from '../../lib/siteLockStore.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const tmp=mkdtempSync(join(tmpdir(),'duy-home-theme-'));
let child;
try {
  cpSync(join(root,'lib'),join(tmp,'lib'),{recursive:true});
  cpSync(join(root,'src'),join(tmp,'src'),{recursive:true});
  mkdirSync(join(tmp,'scripts/dev'),{recursive:true});
  cpSync(join(root,'scripts/dev/dev-stub-server.mjs'),join(tmp,'scripts/dev/dev-stub-server.mjs'));
  mkdirSync(join(tmp,'api'),{recursive:true});
  writeFileSync(join(tmp,'package.json'),JSON.stringify({type:'module'}));
  const kv=join(tmp,'node_modules/@vercel/kv');mkdirSync(kv,{recursive:true});
  writeFileSync(join(kv,'package.json'),JSON.stringify({type:'module',exports:'./index.js'}));
  writeFileSync(join(kv,'index.js'),"export const kv=new Proxy({}, {get(){throw new Error('Cloud KV forbidden in this test')}});");
  const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
  const password=randomBytes(16).toString('hex');
  child=spawn(process.execPath,['scripts/dev/dev-stub-server.mjs'],{cwd:tmp,env:{NODE_ENV:'development',PORT:String(port),ADMIN_SESSION_SECRET:randomBytes(48).toString('hex'),ADMIN_DEFAULT_PASSWORD:password},stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('startup timeout')),5000);child.stdout.on('data',data=>{if(String(data).includes('signed cookie sessions')){clearTimeout(timer);resolve();}});child.on('exit',code=>{clearTimeout(timer);reject(new Error(`exit ${code}`));});child.stderr.on('data',data=>process.stderr.write(data));});
  const base=`http://127.0.0.1:${port}`;
  const get=async(path,headers={})=>fetch(base+path,{headers});
  const post=async(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  const login=await post('/api/admin-login',{username:'admin',password});assert.equal(login.status,200);
  const auth={Cookie:login.headers.get('set-cookie').split(';')[0]};
  const data=(await (await get('/api/data?admin=1',auth)).json()).data;
  const origin='https://www.nguyenkhanhduyit.site';
  const rules=validateRedirects([{from:origin+'/cu/',to:'/moi'},{from:'/moi',to:'/blog'},{from:'/old.html',to:'/blog'}],origin);
  assert.equal(resolveRedirectTarget(origin+'/cu',rules),origin+'/blog');
  assert.equal(resolveRedirectTarget(origin+'/cu/child',rules),null);
  assert.equal(resolveRedirectTarget(origin+'/old.html',rules),origin+'/blog');
  assert.equal(resolveRedirectTarget(origin+'/admin', [{from:'/admin',to:'/blog'}]),null);
  for(const invalid of [[{from:'/a',to:'/a'}],[{from:'/a',to:'/b'},{from:'/b',to:'/a'}],[{from:'/a',to:'javascript:alert(1)'}],[{from:'/a',to:'/b'},{from:'/a',to:'/c'}],[{from:'https://other.invalid/a',to:'/b'}]])assert.throws(()=>validateRedirects(invalid,origin));
  console.log('PASS exact paths, full URLs, chains, validation and loop guards');
  data.redirects=rules;
  data.footer={...data.footer,brandIconEnabled:false,socials:[{type:'facebook',url:'https://www.facebook.com/example',image:'/img/logo.jpg',label:'Facebook',enabled:true,openNewTab:false},{type:'zalo',url:'https://zalo.me/example',image:'',enabled:true}]};
  data.widgets={...data.widgets,socialBar:{...data.widgets.socialBar,enabled:true,gap:0,padding:0,items:[{type:'tiktok',url:'https://www.tiktok.com/@example',image:'',enabled:true}]}};
  data.settings.adminAvatar='/img/logo.jpg';
  assert.equal((await post('/api/data',data)).status,401);
  {const savedResponse=await post('/api/data',data,auth);assert.equal(savedResponse.status,200);data._cmsRevision=(await savedResponse.json()).revision;}
  const saved=(await (await get('/api/data?admin=1',auth)).json()).data;
  assert.deepEqual(saved.redirects,rules);assert.equal(saved.footer.brandIconEnabled,false);
  assert.equal(saved.footer.socials.length,2);assert.equal(saved.footer.socials[0].image,'/img/logo.jpg');assert.equal(saved.footer.socials[0].openNewTab,false);assert.equal(saved.footer.socials[1].image,'');assert.ok(saved.footer.socials[1].icon);
  assert.equal(saved.widgets.socialBar.gap,0);assert.equal(saved.widgets.socialBar.items[0].type,'tiktok');assert.equal(saved.settings.adminAvatar,'/img/logo.jpg');
  console.log('PASS authenticated local API save/read: redirects, social links, icon toggle, avatar, zero spacing');
  const publicData=(await (await get('/api/data')).json()).data;assert.equal(publicData.settings.adminAvatar,undefined);assert.equal(publicData.footer.socials.length,2);console.log('PASS public data excludes admin avatar');
  assert.equal((await post('/api/data',{...data,redirects:[{from:'/a',to:'/b'},{from:'/b',to:'/a'}]},auth)).status,400);
  assert.equal((await post('/api/data',{...data,footer:{...data.footer,socials:[{url:'javascript:alert(1)'}]}},auth)).status,400);console.log('PASS server rejects redirect loops and unsafe social URLs');
  const lock={enabled:true,title:'Bảo trì',message:'Đang cập nhật',lockedAt:Date.now()};assert.equal((await post('/api/site-lock',lock,auth)).status,200);
  {const savedResponse=await post('/api/data',data,auth);assert.equal(savedResponse.status,200);data._cmsRevision=(await savedResponse.json()).revision;}assert.equal((await (await get('/api/site-lock')).json()).data.enabled,true);
  assert.equal((await post('/api/site-lock',{...lock,enabled:false,lockedAt:0},auth)).status,200);const unlocked=(await (await get('/api/site-lock')).json()).data;assert.equal(unlocked.enabled,false);assert.equal(mergeSiteLock(unlocked,lock).enabled,false);console.log('PASS lock persists through unrelated saves and unlock wins over stale cache');
  assert.equal(normalizeSocialList([{icon:'fab fa-facebook',url:'https://facebook.com/example'}])[0].type,'facebook');assert.equal(safeImageUrl('javascript:alert(1)'),'');console.log('PASS legacy social compatibility and image validation');
  cpSync(join(root,'middleware.js'),join(tmp,'middleware.js'));
  cpSync(join(root,'src'),join(tmp,'src'),{recursive:true});
  writeFileSync(join(kv,'index.js'),`export const kv={async get(key){return key==='website_data'?globalThis.__cms:key==='site_lock_state'?globalThis.__lock:null},async incr(){return 1},async expire(){},async set(){}};`);
  globalThis.__cms=saved;globalThis.__lock={enabled:false};
  const {default:middleware}=await import(join(tmp,'middleware.js'));
  const makeRequest=path=>new Request(origin+path,{headers:{accept:'text/html'}});
  const redirect=await middleware(makeRequest('/cu'));assert.equal(redirect.status,301);assert.equal(redirect.headers.get('location'),origin+'/blog');
  const htmlRedirect=await middleware(makeRequest('/old.html'));assert.equal(htmlRedirect.status,301);
  globalThis.__lock={...lock,title:'<script>unsafe</script>'};const maintenance=await middleware(makeRequest('/'));assert.equal(maintenance.status,503);const html=await maintenance.text();assert.ok(html.includes('&lt;script&gt;unsafe'));assert.ok(!html.includes('animation:')&&!html.includes('backdrop-filter')&&!html.includes('fonts.googleapis.com'));assert.equal(maintenance.headers.get('retry-after'),'300');assert.equal(await middleware(makeRequest('/admin')),undefined);console.log('PASS actual middleware with isolated KV: HTTP 301, maintenance 503, escaped text, no animated assets, admin accessible');

} finally {
  if(child && child.exitCode===null){child.kill();await new Promise(resolve=>child.once('exit',resolve));}
  rmSync(tmp,{recursive:true,force:true});
}
