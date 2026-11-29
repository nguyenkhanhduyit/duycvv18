// Offline HTTP integration using the actual local API and a fail-closed KV stub.
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import net from 'node:net';
import {normalizeHomeTheme} from '../../lib/homeTheme.js';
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
  const theme=normalizeHomeTheme({enabled:true,colors:{cardBackground:'#112233',text:'#ffffff'}});
  data.homeTheme=theme;
  assert.equal((await post('/api/data',data)).status,401);console.log('PASS unauthorized write refused');
  {const savedResponse=await post('/api/data',data,auth);assert.equal(savedResponse.status,200);data._cmsRevision=(await savedResponse.json()).revision;}
  assert.deepEqual((await (await get('/api/data?admin=1',auth)).json()).data.homeTheme,theme);console.log('PASS admin save/read');
  assert.deepEqual((await (await get('/api/data')).json()).data.homeTheme,theme);console.log('PASS public data includes saved appearance');
  assert.equal((await post('/api/data',{...data,homeTheme:{...theme,colors:{...theme.colors,text:'bad'}}},auth)).status,400);console.log('PASS invalid theme refused');
  delete data.homeTheme;{const savedResponse=await post('/api/data',data,auth);assert.equal(savedResponse.status,200);data._cmsRevision=(await savedResponse.json()).revision;}assert.deepEqual((await (await get('/api/data')).json()).data.homeTheme,theme);console.log('PASS unrelated legacy save preserves appearance');
  data.homeTheme={...theme,enabled:false};{const savedResponse=await post('/api/data',data,auth);assert.equal(savedResponse.status,200);data._cmsRevision=(await savedResponse.json()).revision;}assert.equal((await (await get('/api/data')).json()).data.homeTheme.enabled,false);console.log('PASS disable appearance persists');
} finally {
  if(child && child.exitCode===null){child.kill();await new Promise(resolve=>child.once('exit',resolve));}
  rmSync(tmp,{recursive:true,force:true});
}
