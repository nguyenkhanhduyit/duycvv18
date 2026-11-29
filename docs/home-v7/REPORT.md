# HOME V7 — Feedback Stars + SEO Reliability

## Base and scope
Base: DUY_HOME_V6_SOURCE.zip, plus the four code files from DUY_LOCAL_API_FIX_V5_V6.zip. No production database writes, deployment, secret changes, new dependencies, or changes to existing URLs. Local development uses isolated stub data; do not copy .dev-data.json or real .env into Git.

## Changes
- Removed the CSS override `.home-3d .testimonial-stars i { animation:none }` that suppressed the original 3-second, five-stage jumping-star effect. Stars use inline SVG, independent of the Font Awesome CDN. Existing reduced-motion rule and viewport-away animation pause are preserved. Typing remains independent from hover.
- Blog listing and individual article routes now receive route-scoped JSON snapshots through middleware when within size limit. Listings contain published/visible card summaries only, never all article HTML. Article snapshot includes the requested article's original and translated content plus summaries of other public posts. Client matches locale, route and page; renders from snapshot immediately and replaces with trusted full API data if available. Snapshot is not promoted into shared API cache. Failure without matching snapshot shows retry UI rather than fake empty blog or false not-found. Snapshots exceeding 240,000 JS characters are omitted. This is data bootstrapping, NOT full HTML SSR.
- Default Blog title and description use its actual CMS section rather than copying homepage metadata; explicit SEO page fields remain authoritative. Blog description also displayed on the listing. Localized card links point to available article language; article body lang and schema language align with actual translation. Article schema headline uses visible article title. Sitemap excludes CMS redirected or non-self-canonical URLs. Robots `none` normalized to noindex/nofollow. Fixed literal SEO injection substitution for CMS strings containing `$&` etc.
- SEO checklist no longer awards points for meta keywords, fixed keyword density or mandatory 600–2500 words. Mobile snippet preview remains, without a second conflicting description-length score. Absolute same-origin content links count; fragment-only links do not. ALT should describe actual image. Admin labels explain this is a local checklist, not a Google ranking score. No published content rewritten, no invented claims, reviews or keywords.

## Verification
- TypeScript parser syntax check: 157 JS/JSX/MJS/CJS; PostCSS parser: 21 CSS; no parse errors. Not a typecheck or bundle build.
- New SEO logic tests: 14/14. Separate home checklist test: PASS.
- New Chromium tests: 390 and 1440px, five sequential star keyframes, hover does not reveal text, viewport pause, reduced motion: PASS. Tests run on independent DOM/CSS fixture, not full React app.
- V6 typing logic 13/13 and Chromium fixture 8/8; V5 logic 10/10; V4 baseline 12/12 + 3 cache tests; existing SEO 24/24, pagination 10/10, Admin logic 8/8.
- Production build BLOCKED: `npm ci --offline --no-audit --no-fund` returns ENOTCACHED for Vite 8.0.16. React E2E, Redis, Cloudinary, deployment and the local launcher on Windows NOT TESTED in this turn. Existing local hotfix is integrated, not newly certified.
- Public domain access through web tool unsuccessful. No Search Console property or query-level performance data; no ranking or index coverage verified. No Lighthouse/CWV measurement. Actual CMS content not available from live database.

## Run on Windows
Copy the patch only into V6 (or use full source); preserve .env, .git and any local data. If you have modified files separately, merge instead of blind overwrite. Run `npm ci`, `node scripts/audit/home-v7-seo-check.mjs`, `npm run build`, `npm run dev:local`. Validate website and admin. If production deployment intended, check Vercel staging first. Do not expose local credentials or commit local data.

## SEO priorities not yet implemented/verified
1. Full SSR or prerender of CMS public HTML, preserving current public UI and dynamic admin data, including safe server-side sanitization. Current initial HTML still contains an empty React root; server provides metadata and JSON data. Google can render JS but this is not equivalent to SSR.
2. Keyword-to-URL map: homepage brand/marketing consultancy; dedicated, genuinely useful service landing pages for SEO website, Google Maps SEO (if offered), website design, social media marketing; blog for informational queries. These are candidate topics from site/project context, not researched keyword volumes or guaranteed ranks. Avoid overlapping intent, ensure factual proof and distinct content. Existing service list is not yet distinct service routes. Do not invent new URLs without mapping and verifying data.
3. Search Console: Performance queries/pages (28–90 days), index coverage, URL Inspection and chosen canonical, sitemap status; PageSpeed mobile plus real-user Core Web Vitals. Measure before/after, compare query CTR, impressions, clicks and positions. Verify actual published content, translations, credentials and case studies before claiming results. npm audit findings from earlier log remain unverified without detailed advisory output.

## References
- Google JavaScript SEO: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- Google SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Helpful content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- International SEO: https://developers.google.com/search/docs/specialty/international/localized-versions
- Page experience: https://developers.google.com/search/docs/appearance/page-experience

## Changed / added paths

- `api/sitemap.js`
- `docs/home-v7/REPORT.md`
- `lib/formatRobotsMeta.js`
- `lib/pageBootstrap.js`
- `lib/seoInjection.js`
- `lib/seoPolicy.js`
- `middleware.js`
- `package.json`
- `scripts/audit/home-v7-seo-check.mjs`
- `scripts/audit/home-v7-stars-browser.py`
- `scripts/dev/dev-stub-server.mjs`
- `scripts/dev/start-local.mjs`
- `src/admin/services/adminVip.js`
- `src/components/home/BlogPreviewSection.jsx`
- `src/components/home/TestimonialsSection.jsx`
- `src/hooks/useBlogData.js`
- `src/hooks/useSeo.js`
- `src/pages/BlogPage.jsx`
- `src/pages/BlogPostPage.jsx`
- `src/pages/admin/AdminBlogEditorPage.jsx`
- `src/pages/admin/AdminDashboardBody.jsx`
- `src/styles/blog.css`
- `src/styles/home-experience.css`
- `src/utils/blogSeoAnalysis.js`
- `src/utils/dataService.js`
- `src/utils/homeSeoAnalysis.js`
- `src/utils/seoUtils.js`
- `vite.config.js`
