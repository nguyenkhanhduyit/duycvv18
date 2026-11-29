# HOME V10 — Admin functional fixes

## Scope and root causes
- Redirects: normalize full URLs belonging to the site into exact paths; validate URLs, reserved paths, duplicate sources and cycles; consolidate internal redirect chains. Middleware returns HTTP 301; local Vite HTML middleware and React public navigation provide local/client support. Source query/fragment rules are not supported; exact match replaces previous prefix matching. Existing platform-configured redirects may take precedence. Destination may be an absolute HTTP(S) URL or /path. New rows are drafts until Save.
- Footer MXH: old serialization dropped image and empty icon records. Preserve type, label, URL, optional image, enabled and openNewTab; validate links; support defaults without images. Add/delete drafts persist until Save. Previously lost data cannot be recovered automatically.
- Floating social bar: improve compact fields and responsive layout, SVG delete, preserve 0 gap/padding, type, label, desktop/mobile toggles. Keep add/delete drafts until Save.
- Admin avatar: Settings supports URL, media picker, preview/reset; display in header and sidebar; excluded from public data. Real Cloudinary upload was not tested.
- Brand icon: Footer setting supports brandIconEnabled, default true, preserves configured image when turned off; applies to desktop header, mobile drawer and footer. Decorative icons elsewhere are independent.
- Site lock: lightweight static HTML 503 Retry-After 300 for direct requests, remove recurring animations/blur/external assets; React lock UI lightweight. Server state wins over stale cache. Site lock stored separately and protected from unrelated saves. Admin remains accessible. Direct maintenance HTML must be reloaded to see unlock; existing React tabs poll state. No measured production performance claims.

## Verification
- JS/JSX/MJS/CJS syntax parse: 165/165, CSS parse: 22/22.
- scripts/audit/home-v10-fixes-check.mjs: 7 groups PASS, isolated local API and actual middleware with mocked KV. Includes actual HTTP 301 and 503 checks, cycle validation, authorized save/read, public avatar exclusion, legacy social compatibility, safe URL checks, lock persistence.
- Browser: 7 flows PASS using actual Admin/Home React components with React 18 replacement runtime, mocked router, local API HTTP relay. Footer add and icon toggle; redirects form; social bar; avatar save; public footer; lock screen; unlock. Some external fonts/images unavailable. Not full React 19/Vite production E2E; no live Redis/Cloudinary test. Screenshots are local test data. No timing measurements.
- Regression V9 theme API 6/6, V7 SEO 14/14, Admin UI SEO 24/24.
- Production build BLOCKED: vite executable unavailable in current environment. Local Vite plugin not exercised with actual Vite.

## Update
Back up current source and local data. Apply patch paths from ZIP or use full source. Keep existing environment variables, do not reset Redis or Cloudinary. npm ci; node scripts/audit/home-v10-fixes-check.mjs; npm run build; npm run dev:local. Use Node 22.12+. For local HTTP redirect verification after saving a rule, use curl.exe -I -H "Accept: text/html" http://127.0.0.1:5173/duong-dan-cu . Use a temporary test URL. Avoid changing live redirects without checking target; 301 can be cached by clients and search engines. Do not deploy until actual build and staging verification.

## Changed and new files
- api/data.js
- api/site-lock.js
- lib/redirectMatch.js
- lib/siteLockStore.js
- middleware.js
- scripts/dev/dev-stub-server.mjs
- src/App.jsx
- src/admin/services/adminCore.js
- src/admin/services/adminVip.js
- src/admin/services/mediaPicker.js
- src/admin/services/siteLockAdmin.js
- src/admin/services/siteLockControl.js
- src/components/admin/AdminHeader.jsx
- src/components/admin/AdminSidebar.jsx
- src/components/layout/Footer.jsx
- src/components/layout/Header.jsx
- src/components/layout/SiteLockGuard.jsx
- src/components/widgets/WebsiteWidgets.jsx
- src/hooks/useSiteLock.js
- src/pages/BlogPage.jsx
- src/pages/BlogPostPage.jsx
- src/pages/HomePage.jsx
- src/pages/admin/AdminDashboardBody.jsx
- src/styles/admin-nasani.css
- src/styles/site-lock.css
- src/utils/widgets.js
- vite.config.js
- lib/socialLinks.js
- scripts/audit/home-v10-fixes-check.mjs
- docs/home-v10/REPORT.md
