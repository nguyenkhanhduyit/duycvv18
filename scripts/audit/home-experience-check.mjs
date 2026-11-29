import assert from 'node:assert/strict';
import { buildHomeBootstrap, serializePageBootstrap } from '../../lib/pageBootstrap.js';
import { getDefaultWebsiteData } from '../../lib/defaultWebsiteData.js';
import { readCarouselViewport, carouselTarget } from '../../src/utils/carouselViewport.js';
const data = getDefaultWebsiteData();
data.settings = { adminPasswordHash: 'PRIVATE_SENTINEL' };
data.mediaLibrary = [{ url: 'PRIVATE_MEDIA_SENTINEL' }];
data.blog.posts = [
  { slug:'draft', title:'DRAFT_SENTINEL', featured:true, status:'draft' },
  { slug:'hidden', title:'HIDDEN_SENTINEL', featured:true, status:'published', visible:false },
  ...Array.from({length:5},(_,i)=>({slug:`published-${i}`, title:`Published ${i}`, status:'published', featured:true, visible:true})),
];
data.i18n = { en:{hero:{title1:'English'}, blog:{title:'Blog',posts:[{title:'LOCAL_DRAFT_SENTINEL'}]}} };
const boot = buildHomeBootstrap(data, '/en/', {enabled:false});
const json = serializePageBootstrap(boot);
const tests = [
 ['snapshot type and path',()=>{assert.equal(boot.type,'home');assert.equal(boot.path,'/en')}],
 ['public featured only, max 3',()=>assert.deepEqual(boot.data.blog.posts.map(x=>x.slug),['published-0','published-1','published-2'])],
 ['no settings, media library or drafts',()=>assert.doesNotMatch(json,/PRIVATE_SENTINEL|PRIVATE_MEDIA_SENTINEL|DRAFT_SENTINEL|HIDDEN_SENTINEL|LOCAL_DRAFT_SENTINEL/)],
 ['locale content preserved',()=>assert.equal(boot.data.i18n.en.hero.title1,'English')],
 ['script closing escaped',()=>assert.doesNotMatch(serializePageBootstrap({data:{title:'</script><script>alert(1)</script>'}}),/<\/script><script>/)],
 ['oversized snapshot skipped',()=>assert.equal(buildHomeBootstrap({...data,hero:{title1:'x'.repeat(200000)}},'/',{}),null)],
];
globalThis.getComputedStyle=()=>({paddingLeft:'4px'});
const track={scrollWidth:1204,clientWidth:304,scrollLeft:0,getBoundingClientRect:()=>({left:10}),children:Array.from({length:4},(_,i)=>({getBoundingClientRect:()=>({left:14+i*300-track.scrollLeft})}))};
tests.push(['carousel initial state',()=>assert.deepEqual(readCarouselViewport(track,false,true),{index:0,overflow:true,start:true,end:false})],['target second card',()=>assert.equal(carouselTarget(track,1),300)],['carousel last state',()=>{track.scrollLeft=900;assert.deepEqual(readCarouselViewport(track,false,true),{index:3,overflow:true,start:false,end:true})}],['target clamp',()=>assert.equal(carouselTarget(track,99),900)],['previous from end',()=>assert.equal(carouselTarget(track,2),600)],['single item no overflow',()=>{const single={...track,scrollWidth:304,scrollLeft:0,children:[track.children[0]]};assert.equal(readCarouselViewport(single,false,true).overflow,false)}]);
let pass=0;for(const [name,test] of tests){try{test();pass++;console.log('PASS',name)}catch(e){console.error('FAIL',name,e.message);process.exitCode=1}}console.log(`${pass}/${tests.length} PASS`);

// Request coalescing and fallback isolation (no Redis calls, no credentials).
const originalFetch = globalThis.fetch;
const originalDocument = globalThis.document;
const originalWindow = globalThis.window;
try {
  const service = await import('../../src/utils/dataService.js');
  globalThis.window={location:{pathname:'/en',origin:'https://example.test'}};
  globalThis.document={getElementById:()=>({textContent:JSON.stringify(boot)})};
  assert.equal(service.readHomeBootstrap().hero.title1,boot.data.hero.title1);
  window.location.pathname='/blog';assert.equal(service.readHomeBootstrap(),null);
  console.log('PASS home snapshot route isolation');
  let requests=0;
  globalThis.fetch=async()=>{requests++;await new Promise(r=>setTimeout(r,20));return {ok:true,json:async()=>({success:true,data})};};
  const [one,two]=await Promise.all([service.loadWebsiteData(),service.loadWebsiteData()]);
  assert.equal(requests,1);assert.equal(one,two);assert.equal(service.getCachedWebsiteData(),one);assert.equal(service.isWebsiteDataFromApi(one),true);
  console.log('PASS concurrent request deduplication and trusted cache');
  service.clearWebsiteDataCache();globalThis.fetch=async()=>({ok:false});
  const fallback=await service.loadWebsiteData();assert.equal(service.getCachedWebsiteData(),null);assert.equal(service.isWebsiteDataFromApi(fallback),false);
  console.log('PASS failed API does not cache home snapshot or default content');
} catch(e) {console.error('FAIL cache test',e);process.exitCode=1;}
finally {globalThis.fetch=originalFetch;globalThis.document=originalDocument;globalThis.window=originalWindow;}
