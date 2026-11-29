import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import net from 'node:net';
const root=fileURLToPath(new URL('../../',import.meta.url));
const tmp=mkdtempSync(join(tmpdir(),'duy-v16-http-'));
let child, count=0;
const check=async (name,fn)=>{await fn();console.log('PASS',name);count++};
try {
  for(const dir of ['lib','src','scripts/dev'])cpSync(join(root,dir),join(tmp,dir),{recursive:true});
  mkdirSync(join(tmp,'api'),{recursive:true});
  writeFileSync(join(tmp,'package.json'),' {"type":"module"}');
  const kv=join(tmp,'node_modules/@vercel/kv');mkdirSync(kv,{recursive:true});writeFileSync(join(kv,'package.json'),' {"type":"module","exports":"./index.js"}');writeFileSync(join(kv,'index.js'),"export const kv=new Proxy({}, {get(){throw new Error('Cloud KV forbidden in local tests')}});");
  const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
  const password=randomBytes(20).toString('hex');
  child=spawn(process.execPath,['scripts/dev/dev-stub-server.mjs'],{cwd:tmp,env:{NODE_ENV:'development',PORT:String(port),ADMIN_SESSION_SECRET:randomBytes(48).toString('hex'),ADMIN_DEFAULT_PASSWORD:password},stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('startup timeout')),5000);child.stdout.on('data',data=>{if(String(data).includes('signed cookie sessions')){clearTimeout(timer);resolve();}});child.on('exit',code=>{clearTimeout(timer);reject(new Error(`exit ${code}`));});child.stderr.on('data',data=>process.stderr.write(data));});
  const base=`http://127.0.0.1:${port}`;
  const get=(path,cookie)=>fetch(base+path,{headers:cookie?{Cookie:cookie}:{}});
  const post=(path,body,cookie)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  const login=async pass=>{const r=await post('/api/admin-login',{username:'admin',password:pass});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};
  const a=await login(password),b=await login(password);
  const snapshot=async c=>(await (await get('/api/data?admin=1',c)).json()).data;
  await check('LOCAL-CMS-001 two browser cookies, concurrent stale snapshots and persisted file',async()=>{
    const x=await snapshot(a),y=await snapshot(b);assert.equal(x._cmsRevision,'legacy');assert.equal(y._cmsRevision,x._cmsRevision);
    x.hero.title1='QA local A';y.footer.description='QA local B';const replies=await Promise.all([post('/api/data',x,a),post('/api/data',y,b)]);assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
    const persisted=JSON.parse(readFileSync(join(tmp,'api/.dev-data.json'),'utf8'));assert.equal(persisted._cmsRevision,(await snapshot(a))._cmsRevision);assert.ok(persisted.hero.title1==='QA local A'||persisted.footer.description==='QA local B');
    const publicData=await (await get('/api/data')).json();assert.equal(publicData.data._cmsRevision,undefined);
  });
  await check('LOCAL-CMS-002 duplicate blog slug refused',async()=>{const x=await snapshot(a);x.blog.posts=[{id:'a',title:'A',slug:'duplicate',status:'published'},{id:'b',title:'B',slug:'duplicate',status:'published'}];assert.equal((await post('/api/data',x,a)).status,400);});
  await check('LOCAL-CMS-003 invalid revision rejected',async()=>{const x=await snapshot(a);delete x._cmsRevision;assert.equal((await post('/api/data',x,a)).status,409)});
  await check('LOCAL-AUTH-001 logout revokes only the presented cookie',async()=>{assert.equal((await post('/api/admin-logout',{},a)).status,200);assert.equal((await (await get('/api/admin-login?session=1',a)).json()).authenticated,false);assert.equal((await (await get('/api/admin-login?session=1',b)).json()).authenticated,true);});
  const next=randomBytes(20).toString('hex');
  await check('LOCAL-AUTH-002 password change revokes previous cookies and permits new login',async()=>{const c=await login(password);assert.equal((await post('/api/admin-password',{currentPassword:password,newPassword:next},b)).status,200);for(const token of [a,b,c])assert.equal((await get('/api/data?admin=1',token)).status,401);assert.equal((await post('/api/admin-login',{username:'admin',password})).status,401);await login(next);});
  const newCookie=await login(next);
  await check('LOCAL-COUNT-001 valid event retry, hidden posts excluded',async()=>{const data=await snapshot(newCookie);data.blog.posts=[{id:'view1',title:'View test',slug:'view-test',status:'published',visible:true,content:'<p>Test</p>'},{id:'view2',title:'Hidden',slug:'hidden-test',status:'draft',visible:false}];assert.equal((await post('/api/data',data,newCookie)).status,200);const body={slug:'view-test',eventId:'retry_abcdefghijklmnop'};const r=await Promise.all(Array.from({length:8},()=>post('/api/blog-view',body)));assert.ok(r.every(x=>x.status===200));assert.equal((await (await get('/api/blog-view?slug=view-test')).json()).views,1);assert.equal((await post('/api/blog-view',{slug:'hidden-test'})).status,404);});
  await check('LOCAL-V18-001 persisted Google toggle and selection; public API blocks disabled translation',async()=>{const data=await snapshot(newCookie);data.translation={mode:'google',enabled:false,languages:['vi','en','fr']};assert.equal((await post('/api/data',data,newCookie)).status,200);assert.equal((await(await get('/api/data')).json()).data.translation.enabled,false);assert.equal((await get('/api/translate?lang=en&path=%2F')).status,403);const stored=JSON.parse(readFileSync(join(tmp,'api/.dev-data.json'),'utf8'));assert.deepEqual(stored.translation,data.translation);const again=await snapshot(newCookie);again.translation.enabled=true;assert.equal((await post('/api/data',again,newCookie)).status,200);assert.deepEqual((await(await get('/api/data')).json()).data.translation,{mode:'google',enabled:true,languages:['vi','en','fr']});});
  await check('LOCAL-RECOVERY-001 corrupt local file preserved, no default overwrite',async()=>{const file=join(tmp,'api/.dev-data.json');writeFileSync(file,'{broken');assert.equal((await get('/api/data')).status,500);assert.notEqual((await post('/api/data',{},newCookie)).status,200);assert.equal(readFileSync(file,'utf8'),'{broken');});
  console.log(`RESULT ${count}/${count} PASS (actual local HTTP; not Vercel/Redis)`);
} finally {
  if(child&&child.exitCode===null){child.kill();await new Promise(resolve=>child.once('exit',resolve));}
  rmSync(tmp,{recursive:true,force:true});
}
