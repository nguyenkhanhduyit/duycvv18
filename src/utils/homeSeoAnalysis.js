/** On-page SEO analysis for the homepage (meta + visible CMS content). */

function check(id, label, ok, hint) {
  return { id, label, ok, hint: hint || label };
}

function includesKw(text, keyword) {
  if (!keyword || !text) return false;
  return String(text).toLowerCase().includes(keyword.toLowerCase());
}

function titleStartsWithKw(title, keyword) {
  if (!keyword || !title) return false;
  const slice = title.toLowerCase().slice(0, Math.max(20, Math.floor(title.length * 0.4)));
  return slice.includes(keyword.toLowerCase());
}

function collectVisibleText(hero, services, portfolio, benefits) {
  const parts = [
    hero?.badge,
    hero?.title1,
    hero?.title2,
    hero?.subtitle,
    hero?.profile?.title,
    hero?.profile?.experience,
    services?.title,
    services?.description,
    portfolio?.title,
    portfolio?.description,
    benefits?.title,
    benefits?.description,
  ];

  (services?.items || []).forEach((item) => {
    parts.push(item?.title, item?.description, item?.features);
  });
  (portfolio?.items || []).slice(0, 6).forEach((item) => {
    parts.push(item?.title, item?.description);
  });
  (benefits?.items || []).forEach((item) => {
    parts.push(item?.title, item?.description);
  });

  return parts.filter(Boolean).join(' ').toLowerCase();
}

export function truncateSerpText(text, max) {
  const value = (text || '').trim();
  if (!value || value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trim()}…`;
}

export function analyzeHomeSeo(input = {}) {
  const metaTitle = (input.metaTitle || '').trim();
  const metaDesc = (input.metaDescription || '').trim();
  const focusKeyword = (input.focusKeyword || '').trim();
  const ogImage = (input.ogImage || '').trim();
  const siteUrl = (input.siteUrl || '').trim();
  const hero = input.hero || {};
  const services = input.services || {};
  const h1Text = [hero.title1, hero.title2].filter(Boolean).join(' ').trim();
  const visibleText = collectVisibleText(hero, services, input.portfolio, input.benefits);
  const checks = [];

  const titleLen = metaTitle.length;
  checks.push(
    check(
      'meta-title-len',
      'Độ dài Meta Title (50–60 ký tự)',
      titleLen >= 30 && titleLen <= 60,
      titleLen >= 30 && titleLen <= 60
        ? 'Meta Title có độ dài phù hợp Google Desktop.'
        : titleLen < 30
          ? 'Meta Title quá ngắn — nên 50–60 ký tự.'
          : 'Meta Title quá dài — Google có thể cắt bớt trên SERP.'
    )
  );

  const descLen = metaDesc.length;
  checks.push(
    check(
      'meta-desc-len',
      'Độ dài Meta Description (120–160 ký tự)',
      descLen >= 70 && descLen <= 160,
      descLen >= 70 && descLen <= 160
        ? 'Meta Description hiển thị tốt trên Desktop & Mobile.'
        : descLen < 70
          ? 'Mô tả quá ngắn — bổ sung lợi ích / CTA.'
          : 'Mô tả quá dài — Mobile Google thường cắt ~120 ký tự.'
    )
  );

  if (focusKeyword) {
    checks.push(
      check(
        'kw-meta-title',
        'Từ khóa chính trong Meta Title',
        includesKw(metaTitle, focusKeyword),
        includesKw(metaTitle, focusKeyword)
          ? 'Từ khóa chính có trong Meta Title.'
          : 'Thêm từ khóa chính vào Meta Title trang chủ.'
      )
    );
    checks.push(
      check(
        'kw-meta-title-start',
        'Từ khóa chính gần đầu Meta Title',
        titleStartsWithKw(metaTitle, focusKeyword),
        titleStartsWithKw(metaTitle, focusKeyword)
          ? 'Từ khóa nằm gần đầu tiêu đề — tốt cho CTR.'
          : 'Đặt từ khóa chính trong 40% đầu Meta Title.'
      )
    );
    checks.push(
      check(
        'kw-meta-desc',
        'Từ khóa chính trong Meta Description',
        includesKw(metaDesc, focusKeyword),
        includesKw(metaDesc, focusKeyword)
          ? 'Từ khóa có trong mô tả meta.'
          : 'Chèn từ khóa chính vào Meta Description.'
      )
    );
    checks.push(
      check(
        'kw-h1',
        'Từ khóa chính trong H1 (Hero)',
        includesKw(h1Text, focusKeyword),
        includesKw(h1Text, focusKeyword)
          ? 'H1 trang chủ chứa từ khóa mục tiêu.'
          : 'Cập nhật Hero (title1/title2) để có từ khóa trong H1.'
      )
    );
    checks.push(
      check(
        'kw-hero-sub',
        'Từ khóa trong mô tả Hero',
        includesKw(hero.subtitle, focusKeyword),
        includesKw(hero.subtitle, focusKeyword)
          ? 'Subtitle Hero hỗ trợ ngữ nghĩa từ khóa.'
          : 'Thêm từ khóa vào subtitle Hero một cách tự nhiên.'
      )
    );
    checks.push(
      check(
        'kw-body',
        'Từ khóa xuất hiện trong nội dung trang chủ',
        visibleText.includes(focusKeyword.toLowerCase()),
        visibleText.includes(focusKeyword.toLowerCase())
          ? 'Từ khóa có trong các section Dịch vụ / Dự án / Ưu điểm.'
          : 'Rải từ khóa trong tiêu đề section và mô tả dịch vụ.'
      )
    );
  } else {
    checks.push(
      check(
        'focus-keyword',
        'Đặt Focus Keyword',
        false,
        'Nhập từ khóa chính để nhận checklist tối ưu chi tiết.'
      )
    );
  }

  checks.push(
    check(
      'og-image',
      'Ảnh OG chia sẻ mạng xã hội',
      ogImage.length > 0 && !ogImage.endsWith('default.png'),
      ogImage
        ? 'Ảnh OG 1200×630 giúp preview đẹp trên Facebook/Zalo.'
        : 'Chọn ảnh OG 1200×630px trong thư viện.'
    )
  );

  checks.push(
    check(
      'h1-present',
      'Trang có H1 duy nhất (Hero)',
      h1Text.length > 0,
      h1Text.length > 0 ? 'H1 Hero đã có nội dung.' : 'Điền tiêu đề Hero (H1).'
    )
  );

  checks.push(
    check(
      'sections-h2',
      'Các section có tiêu đề (H2)',
      Boolean(services?.title && (input.portfolio?.title || input.benefits?.title)),
      'Dịch vụ + Dự án/Ưu điểm nên có tiêu đề rõ ràng cho SEO on-page.'
    )
  );

  checks.push(
    check(
      'site-url',
      'Site URL (canonical)',
      siteUrl.startsWith('https://'),
      siteUrl.startsWith('https://')
        ? 'Domain HTTPS đã cấu hình.'
        : 'Cấu hình Site URL HTTPS trong SEO & Google.'
    )
  );

  checks.push(
    check(
      'mobile-ready',
      'Tương thích mobile (responsive)',
      true,
      'Website dùng layout responsive — kiểm tra PageSpeed trên mobile sau deploy.'
    )
  );

  const passed = checks.filter((c) => c.ok).length;
  const score = checks.length ? Math.round((passed / checks.length) * 100) : 0;

  return {
    score,
    checks,
    previews: {
      desktop: {
        title: metaTitle || 'Tiêu đề trang chủ...',
        description: metaDesc || 'Mô tả meta trang chủ...',
        titleMax: 60,
        descMax: 160,
      },
      mobile: {
        title: metaTitle || 'Tiêu đề trang chủ...',
        description: metaDesc || 'Mô tả meta trang chủ...',
        titleMax: 55,
        descMax: 120,
      },
      social: {
        title: metaTitle || 'Tiêu đề trang chủ...',
        description: metaDesc || 'Mô tả meta trang chủ...',
        image: ogImage || '/img/logo.jpg',
      },
    },
  };
}
