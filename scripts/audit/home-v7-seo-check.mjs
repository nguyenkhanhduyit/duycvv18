import assert from 'node:assert/strict';
import { getDefaultWebsiteData } from '../../lib/defaultWebsiteData.js';
import { buildBlogListBootstrap, buildBlogPostBootstrap, serializePageBootstrap } from '../../lib/pageBootstrap.js';
import { blogListingMeta, articlePathForLocale, sitemapLocales, hasNoindex, effectiveRobots, articleLocales } from '../../lib/seoPolicy.js';
import { resolvePageSeo, buildSeoHeadInjection } from '../../lib/seoInjection.js';
import { isIndexableBlogPost } from '../../lib/formatRobotsMeta.js';
import { analyzeBlogSeo, analyzeBlogPageSeo } from '../../src/utils/blogSeoAnalysis.js';
import { localizeBlogPost } from '../../src/utils/localizeData.js';
import { readBlogBootstrap, loadWebsiteData, clearWebsiteDataCache, getCachedWebsiteData, isWebsiteDataFromApi } from '../../src/utils/dataService.js';
const origin='https://www.nguyenkhanhduyit.site';
const data=getDefaultWebsiteData();
data.seo={...data.seo,siteUrl:origin,title:'Home title',robots:'index, follow'};data.seoPages={home:{},blog:{}};
data.blog={...data.blog,title:'Kiến thức SEO',description:'Hướng dẫn SEO thực tế',posts:[]};
const post={slug:'seo-tips',title:'SEO thực tế',metaTitle:'SEO title',status:'published',visible:true,content:'<p>REAL_BODY_SENTINEL</p>',excerpt:'Mô tả',locales:{en:{title:'Practical SEO',content:'<p>EN_BODY_SENTINEL</p>',excerpt:'English excerpt'},ja:{title:'Title only'}}};
data.blog.posts=[post,{...post,slug:'another',content:'OTHER_BODY_SENTINEL'},{...post,slug:'draft',title:'DRAFT_SENTINEL',status:'draft'},{...post,slug:'hidden',title:'HIDDEN_SENTINEL',visible:false}];
data.settings={adminPasswordHash:'PRIVATE_SENTINEL'};data.i18n={en:{blog:{title:'SEO guides',posts:[{title:'LOCALE_DRAFT_SENTINEL'}]}}};
const list=buildBlogListBootstrap(data,'/en/blog','?page=1',{enabled:false});
const article=buildBlogPostBootstrap(data,resolvePageSeo(data,'/en/blog/seo-tips',origin).post,'/en/blog/seo-tips',{enabled:false});
const tests=[
 ['list metadata uses distinct actual title and description',()=>{const meta=resolvePageSeo(data,'/blog',origin);assert.match(meta.title,/Kiến thức SEO/);assert.notEqual(meta.title,data.seo.title);assert.equal(meta.description,data.blog.description)}],
 ['explicit CMS metadata preserved',()=>assert.deepEqual(blogListingMeta({title:'Custom',description:'Custom desc'},data.blog,data.seo),{title:'Custom',description:'Custom desc'})],
 ['list includes only public summaries',()=>{assert.deepEqual(list.data.blog.posts.map(x=>x.slug),['seo-tips','another']);assert.doesNotMatch(serializePageBootstrap(list),/REAL_BODY_SENTINEL|EN_BODY_SENTINEL|OTHER_BODY_SENTINEL|DRAFT_SENTINEL|HIDDEN_SENTINEL|PRIVATE_SENTINEL|LOCALE_DRAFT_SENTINEL/)}],
 ['list localized card metadata without copying entire article',()=>{const card=list.data.blog.posts[0];assert.equal(localizeBlogPost(card,'en').title,'Practical SEO');assert.equal(card.content,undefined);assert.deepEqual(articleLocales(card),['vi','en'])}],
 ['article retains original and translation, other articles are summaries',()=>{assert.equal(article.data.blog.posts[0].title,post.title);assert.equal(localizeBlogPost(article.data.blog.posts[0],'en').content,post.locales.en.content);assert.doesNotMatch(serializePageBootstrap(article),/OTHER_BODY_SENTINEL|DRAFT_SENTINEL|HIDDEN_SENTINEL|PRIVATE_SENTINEL/)}],
 ['links point to canonical language when translation unavailable',()=>{assert.equal(articlePathForLocale(post,'ja'),'/blog/seo-tips');assert.equal(articlePathForLocale(post,'en'),'/en/blog/seo-tips')}],
 ['robots none excludes pages',()=>{assert.ok(hasNoindex('none'));assert.ok(hasNoindex(effectiveRobots('none','index, follow')));assert.equal(isIndexableBlogPost({...post,robots:'none'}),false)}],
 ['sitemap excludes redirects and canonical overrides',()=>{assert.deepEqual(sitemapLocales(origin,'/blog/seo-tips',['vi','en'],'',[{from:'/blog/seo-tips',to:'/blog/another'}]),['en']);assert.deepEqual(sitemapLocales(origin,'/blog',['vi','en'],origin+'/other',[]),['en'])}],
 ['schema headline matches visible article heading',()=>{const seo=resolvePageSeo(data,'/blog/seo-tips',origin);const html=buildSeoHeadInjection(seo,data.seo,origin);assert.ok(html.includes('"headline":"SEO thực tế"'))}],
 ['score does not require density/word count/meta keywords',()=>{const ids=analyzeBlogSeo({...post,focusKeyword:'SEO',metaKeywords:'x'.repeat(100)},origin).checks.map(c=>c.id);assert.ok(!ids.some(x=>['kw-density','content-words','seo-keywords-len'].includes(x)));assert.ok(!analyzeBlogPageSeo({}).checks.some(c=>c.id==='blog-keywords'))}],
 ['absolute internal link recognized; external and fragment not recognized',()=>{const check=html=>analyzeBlogSeo({...post,content:html},origin).checks.find(c=>c.id==='internal-links').ok;assert.equal(check(`<a href="${origin}/blog/another">X</a>`),true);assert.equal(check('<a href="https://other.example/">X</a><a href="#section">Y</a>'),false)}],
 ['snapshot scoped by path and page',()=>{globalThis.document={getElementById:()=>({textContent:JSON.stringify(list)})};assert.ok(readBlogBootstrap('/en/blog',''));assert.equal(readBlogBootstrap('/en/blog','?page=2'),null);assert.equal(readBlogBootstrap('/blog',''),null);assert.equal(readBlogBootstrap('/en/blog/seo-tips',''),null);globalThis.document={getElementById:()=>({textContent:JSON.stringify(article)})};assert.ok(readBlogBootstrap('/en/blog/seo-tips',''));assert.equal(readBlogBootstrap('/en/blog/another',''),null)}],
 ['oversized snapshot omitted safely',()=>assert.equal(buildBlogPostBootstrap({...data,blog:{posts:[{...post,content:'x'.repeat(250000)}]}},{...post,content:'x'.repeat(250000)}),null)],
];
let passed=0;for(const [name,fn] of tests){try{fn();passed++;console.log('PASS',name)}catch(e){console.error('FAIL',name,e);process.exitCode=1}}
try{clearWebsiteDataCache();globalThis.fetch=async()=>({ok:false});const result=await loadWebsiteData();assert.equal(isWebsiteDataFromApi(result),false);assert.equal(getCachedWebsiteData(),null);passed++;console.log('PASS failed API does not promote article snapshot to global cache')}catch(e){console.error(e);process.exitCode=1}
console.log(`${passed}/${tests.length+1} PASS`);
