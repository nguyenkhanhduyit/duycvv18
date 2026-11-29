import assert from 'node:assert/strict';
import {normalizeBrandColors,brandGradient} from '../../lib/brandColors.js';
import {normalizeSiteOrigin,effectiveRobots,hasNoindex,resolveCanonical,articleLocales,alternateLinks,verifiedLastmod,escapeXml,blogPageNumber} from '../../lib/seoPolicy.js';
import {isPublicBlogPost,isIndexableBlogPost} from '../../lib/formatRobotsMeta.js';
import {resolvePageSeo,buildSeoHeadInjection} from '../../lib/seoInjection.js';
import {getDefaultWebsiteData} from '../../lib/defaultWebsiteData.js';
const origin='https://www.nguyenkhanhduyit.site';
const data=getDefaultWebsiteData();data.seo={...data.seo,siteUrl:origin,robots:'index, follow',canonicalUrl:origin+'/'};data.seoPages={home:{},blog:{}};
const post={id:'p1',slug:'sample',title:'Sample',content:'<p>Content</p>',status:'published',visible:true,locales:{en:{title:'English title',content:'<p>English content</p>'},ja:{title:'Title only'}},publishedAt:'2026-01-01'};
data.blog.posts=[post,...Array.from({length:10},(_,i)=>({...post,id:'p'+(i+2),slug:'post-'+i})),{...post,slug:'draft',status:'draft'},{...post,slug:'hidden',visible:false,featured:true}];
const tests=[
['HEX normalized',()=>assert.deepEqual(normalizeBrandColors({start:'#AABBCC',end:'#112233'}),{start:'#aabbcc',end:'#112233'})],
['Invalid colors rejected',()=>assert.equal(brandGradient({start:'red;url(x)',end:'#123456'}),'linear-gradient(135deg, #c9a96e 0%, #123456 100%)')],
['Canonical www',()=>assert.equal(normalizeSiteOrigin('https://nguyenkhanhduyit.site/foo'),origin)],
['Unsafe origin skipped',()=>assert.equal(normalizeSiteOrigin('javascript:alert(1)',origin),origin)],
['Canonical fragment removed',()=>assert.equal(resolveCanonical(origin,'/blog','/blog#foo'),origin+'/blog')],
['Global noindex wins',()=>assert.ok(hasNoindex(effectiveRobots({index:false},'index, follow')))],
['Hidden featured excluded',()=>assert.equal(isPublicBlogPost({...post,visible:false,featured:true}),false)],
['Draft excluded',()=>assert.equal(isPublicBlogPost({...post,status:'draft'}),false)],
['Global noindex excludes sitemap',()=>assert.equal(isIndexableBlogPost(post,{index:false}),false)],
['Real translated locales only',()=>assert.deepEqual(articleLocales(post),['vi','en'])],
['Alternates use valid locales',()=>assert.deepEqual(alternateLinks('/blog/sample',origin,['vi','en']).map(x=>x.hreflang),['vi','en','x-default'])],
['Lastmod absent stays absent',()=>assert.equal(verifiedLastmod(''), '')],
['Lastmod valid',()=>assert.equal(verifiedLastmod('2026-01-01T12:00:00Z'),'2026-01-01')],
['XML escape',()=>assert.equal(escapeXml('a&b<"'), 'a&amp;b&lt;&quot;')],
['Page parameter validation',()=>{assert.equal(blogPageNumber('?page=0'),null);assert.equal(blogPageNumber('?page=2'),2);assert.equal(blogPageNumber(''),1)}],
['Blog canonical not homepage',()=>{const p=resolvePageSeo(data,'/blog',origin);assert.match(buildSeoHeadInjection(p,data.seo,origin),new RegExp('rel="canonical" href="'+origin+'/blog"'))}],
['Blog page 2 canonical',()=>{const p=resolvePageSeo(data,'/blog',origin,'?page=2');assert.equal(p.canonicalUrl,origin+'/blog?page=2');assert.equal(p.blogPosts.length,2)}],
['Out of range page noindex',()=>{const p=resolvePageSeo(data,'/blog',origin,'?page=99');assert.equal(p.notFound,true);assert.ok(hasNoindex(p.robots))}],
['Translated article metadata',()=>{const p=resolvePageSeo(data,'/en/blog/sample',origin);assert.match(p.title,/English title/);assert.equal(p.canonicalUrl,origin+'/en/blog/sample')}],
['Missing translation canonical vi',()=>assert.equal(resolvePageSeo(data,'/ja/blog/sample',origin).canonicalUrl,origin+'/blog/sample')],
['Draft URL noindex',()=>assert.ok(hasNoindex(resolvePageSeo(data,'/blog/draft',origin).robots))],
['Hidden URL noindex',()=>assert.ok(hasNoindex(resolvePageSeo(data,'/blog/hidden',origin).robots))],
['Unknown URL noindex',()=>assert.ok(hasNoindex(resolvePageSeo(data,'/unknown',origin).robots))],
['One canonical; JSON-LD escaped',()=>{const p=resolvePageSeo(data,'/blog/sample',origin);p.post={...p.post,title:'</script><script>alert(1)</script>'};const html=buildSeoHeadInjection(p,data.seo,origin);assert.equal((html.match(/rel="canonical"/g)||[]).length,1);assert.ok(!html.includes('</script><script>alert(1)'));assert.ok(html.includes('application/ld+json'))}],
];
let pass=0;for(const [name,test] of tests){try{test();pass++;console.log('PASS '+name)}catch(e){console.error('FAIL '+name+' '+e.message);process.exitCode=1;}}console.log(`${pass}/${tests.length} PASS`);
