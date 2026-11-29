import { slugify } from './slugify.js';

function stripHtml(html) {
  return (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function countWords(text) {
  const plain = stripHtml(text);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

function countKeyword(text, keyword) {
  if (!keyword || !text) return 0;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'gi');
  return (text.match(re) || []).length;
}

function hasHeadingsWithKeyword(html, keyword) {
  if (!keyword || !html) return false;
  const headings = html.match(/<h[2-4][^>]*>[\s\S]*?<\/h[2-4]>/gi) || [];
  const kw = keyword.toLowerCase();
  return headings.some((h) => stripHtml(h).toLowerCase().includes(kw));
}

function hasInternalLinks(html, origin) {
  if (!html) return false;
  return [...html.matchAll(/<a\s[^>]*href\s*=\s*["']([^"']+)["']/gi)].some(([,raw]) => {
    const href=raw.trim();
    if (!href || href.startsWith('#') || /^(?:mailto|tel|javascript|data):/i.test(href)) return false;
    if (href.startsWith('//')) return false;
    try {
      const base=new URL(origin || 'https://local.invalid');
      const url=new URL(href,base);
      return url.origin===base.origin && url.pathname!=='/admin' && !url.pathname.startsWith('/admin/');
    } catch { return false; }
  });
}

function hasImages(html) {
  return /<img\s/i.test(html || '');
}

function hasAltWithKeyword(html, keyword) {
  if (!keyword || !html) return false;
  const alts = [...(html.matchAll(/<img[^>]*alt=["']([^"']*)["']/gi) || [])].map((m) => m[1]);
  const kw = keyword.toLowerCase();
  return alts.some((alt) => alt.toLowerCase().includes(kw));
}

function avgParagraphLength(html) {
  const paragraphs = (html || '').match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
  if (!paragraphs.length) {
    const plain = stripHtml(html);
    return plain ? plain.length : 0;
  }
  const lengths = paragraphs.map((p) => stripHtml(p).length);
  return lengths.reduce((a, b) => a + b, 0) / lengths.length;
}

function check(id, label, ok, hint) {
  return { id, label, ok, hint };
}

export function analyzeBlogSeo(post, origin = '') {
  const kw = (post.focusKeyword || '').trim();
  const kwLower = kw.toLowerCase();
  const metaTitle = (post.metaTitle || post.title || '').trim();
  const metaDesc = (post.metaDescription || post.excerpt || '').trim();
  const slug = (post.slug || '').trim();
  const content = post.content || '';
  const plainContent = stripHtml(content).toLowerCase();
  const words = countWords(content);
  const kwInContent = countKeyword(plainContent, kwLower);
  const density = words > 0 ? ((kwInContent / words) * 100).toFixed(2) : '0.00';

  const checks = [];

  if (kw) {
    checks.push(
      check(
        'kw-seo-title',
        'Sử dụng Keyword chính trong tiêu đề SEO.',
        metaTitle.toLowerCase().includes(kwLower),
        metaTitle.toLowerCase().includes(kwLower)
          ? 'Tuyệt vời! Bạn đang sử dụng Keyword chính trong tiêu đề SEO.'
          : 'Thêm từ khóa chính vào tiêu đề SEO.'
      )
    );

    const titleStart = metaTitle.toLowerCase().slice(0, Math.max(20, Math.floor(metaTitle.length * 0.35)));
    checks.push(
      check(
        'kw-seo-title-start',
        'Sử dụng từ khóa chính gần đầu tiêu đề SEO.',
        titleStart.includes(kwLower),
        titleStart.includes(kwLower)
          ? 'Tuyệt vời! Từ khóa chính nằm gần đầu tiêu đề SEO.'
          : 'Đặt từ khóa chính gần đầu tiêu đề SEO.'
      )
    );

    checks.push(
      check(
        'kw-meta-desc',
        'Thêm Từ khóa tập trung vào Mô tả meta SEO.',
        metaDesc.toLowerCase().includes(kwLower),
        metaDesc.toLowerCase().includes(kwLower)
          ? 'Tuyệt vời! Mô tả meta đã có từ khóa chính.'
          : 'Thêm từ khóa chính vào mô tả meta SEO.'
      )
    );

    checks.push(
      check(
        'kw-url',
        'Sử dụng từ khóa chính trong URL.',
        slug.toLowerCase().includes(slugify(kw)) || slug.toLowerCase().includes(kwLower.replace(/\s+/g, '-')),
        slug.toLowerCase().includes(slugify(kw))
          ? 'Tuyệt vời! URL đã chứa từ khóa chính.'
          : 'Thêm từ khóa chính vào slug URL.'
      )
    );

    const contentStart = plainContent.slice(0, 200);
    checks.push(
      check(
        'kw-content-start',
        'Sử dụng từ khóa chính ở đầu nội dung.',
        contentStart.includes(kwLower),
        contentStart.includes(kwLower)
          ? 'Tuyệt vời! Từ khóa chính xuất hiện sớm trong nội dung.'
          : 'Sử dụng từ khóa chính ở đầu nội dung.'
      )
    );

    checks.push(
      check(
        'kw-content',
        'Sử dụng từ khóa chính trong nội dung.',
        plainContent.includes(kwLower),
        plainContent.includes(kwLower)
          ? 'Tuyệt vời! Nội dung đã có từ khóa chính.'
          : 'Chèn từ khóa chính vào nội dung bài viết.'
      )
    );

    checks.push(
      check(
        'kw-headings',
        'Sử dụng từ khóa chính trong tiêu đề phụ H2, H3, H4.',
        hasHeadingsWithKeyword(content, kw),
        hasHeadingsWithKeyword(content, kw)
          ? 'Tuyệt vời! Tiêu đề phụ đã có từ khóa chính.'
          : 'Thêm từ khóa chính vào ít nhất một tiêu đề phụ.'
      )
    );

    checks.push(
      check(
        'kw-alt',
        'Mô tả hình ảnh bằng ALT chính xác, tự nhiên.',
        !hasImages(content) || [...content.matchAll(/<img\b[^>]*>/gi)].every(m => /\balt\s*=\s*["'][^"']*["']/i.test(m[0])),
        'ALT phải mô tả ảnh đúng thực tế; không nhồi từ khóa.'
      )
    );


  } else {
    checks.push(
      check('kw-missing', 'Đặt Từ khóa tập trung cho nội dung này.', false, 'Chèn từ khóa bạn muốn xếp hạng.')
    );
  }

  const titleLen = metaTitle.length;
  checks.push(
    check(
      'seo-title-len',
      `Tiêu đề SEO: ${titleLen}/70 ký tự.`,
      titleLen >= 30 && titleLen <= 70,
      titleLen <= 70
        ? titleLen >= 30
          ? 'Tuyệt vời! Tiêu đề của bạn đã có độ dài tối ưu.'
          : 'Tiêu đề SEO hơi ngắn. Cố gắng 30–70 ký tự.'
        : 'Tiêu đề SEO quá dài. Rút gọn dưới 70 ký tự.'
    )
  );

  const descLen = metaDesc.length;
  checks.push(
    check(
      'seo-desc-len',
      `Mô tả meta SEO: ${descLen}/160 ký tự.`,
      descLen >= 120 && descLen <= 160,
      descLen < 120
        ? `Mô tả meta SEO có ${descLen} ký tự (ngắn). Cố gắng thành 160 ký tự.`
        : descLen > 160
          ? 'Mô tả meta SEO quá dài. Rút gọn dưới 160 ký tự.'
          : 'Độ dài mô tả meta tốt.'
    )
  );


  const slugLen = slug.length;
  checks.push(
    check(
      'url-len',
      `Url có ${slugLen} ký tự.`,
      slugLen > 0 && slugLen <= 75,
      slugLen <= 75 ? 'Tuyệt vời!' : 'URL quá dài. Rút gọn slug.'
    )
  );

  checks.push(check('content-present', 'Có nội dung bài viết có giá trị cho người đọc.', words > 0, words > 0 ? `Nội dung có ${words} từ. Đánh giá mức độ đáp ứng ý định tìm kiếm, không ép số từ.` : 'Bổ sung nội dung thực tế trước khi xuất bản.'));

  checks.push(
    check(
      'internal-links',
      'Thêm liên kết nội bộ vào nội dung.',
      hasInternalLinks(content, origin),
      hasInternalLinks(content, origin) ? 'Đã có liên kết nội bộ.' : 'Thêm liên kết tới trang khác trên website.'
    )
  );

  const avgPara = avgParagraphLength(content);
  checks.push(
    check(
      'short-paragraphs',
      'Thêm các đoạn văn ngắn và súc tích để dễ đọc.',
      avgPara > 0 && avgPara <= 350,
      avgPara <= 350 ? 'Cấu trúc đoạn văn dễ đọc.' : 'Chia nhỏ đoạn văn dài hơn 350 ký tự.'
    )
  );

  checks.push(
    check(
      'images',
      'Thêm hình ảnh để làm nội dung hấp dẫn.',
      hasImages(content) || Boolean(post.image),
      hasImages(content) || post.image ? 'Bài viết đã có hình ảnh.' : 'Thêm ít nhất một hình ảnh.'
    )
  );

  const passed = checks.filter((c) => c.ok).length;
  const score = checks.length ? Math.round((passed / checks.length) * 100) : 0;

  return {
    score,
    checks,
    stats: { words, density, kwInContent, titleLen, descLen, slugLen },
    sampleUrl: origin ? `${origin.replace(/\/$/, '')}/blog/${encodeURIComponent(slug)}` : `/blog/${slug}`,
  };
}

function includesKw(text, keyword) {
  if (!keyword || !text) return false;
  return String(text).toLowerCase().includes(keyword.toLowerCase());
}

/** On-page SEO for /blog listing page (meta + blog section). */
export function analyzeBlogPageSeo(input = {}) {
  const metaTitle = (input.metaTitle || '').trim();
  const metaDesc = (input.metaDescription || '').trim();
  const focusKeyword = (input.focusKeyword || '').trim();
  const blog = input.blog || {};
  const visibleText = [blog.badge, blog.title, blog.description].filter(Boolean).join(' ').toLowerCase();
  const checks = [];

  const titleLen = metaTitle.length;
  checks.push(
    check(
      'blog-meta-title-len',
      'Độ dài Meta Title Blog',
      titleLen >= 30 && titleLen <= 60,
      titleLen >= 30 && titleLen <= 60
        ? 'Meta Title Blog có độ dài phù hợp.'
        : titleLen < 30
          ? 'Meta Title Blog quá ngắn — nên 50–60 ký tự.'
          : 'Meta Title Blog quá dài — Google có thể cắt trên SERP.'
    )
  );

  const descLen = metaDesc.length;
  checks.push(
    check(
      'blog-meta-desc-len',
      'Meta Description Blog',
      descLen >= 70 && descLen <= 160,
      descLen >= 70 && descLen <= 160
        ? 'Mô tả Blog hiển thị tốt Desktop & Mobile.'
        : descLen < 70
          ? 'Mô tả Blog quá ngắn — bổ sung chủ đề & CTA.'
          : 'Mô tả Blog quá dài — rút gọn ≤160 ký tự.'
    )
  );

  if (focusKeyword) {
    checks.push(
      check(
        'blog-kw-title',
        'Từ khóa trong Meta Title Blog',
        includesKw(metaTitle, focusKeyword),
        includesKw(metaTitle, focusKeyword)
          ? 'Từ khóa có trong Meta Title Blog.'
          : 'Thêm từ khóa chính vào Meta Title trang Blog.'
      )
    );
    checks.push(
      check(
        'blog-kw-desc',
        'Từ khóa trong Meta Description Blog',
        includesKw(metaDesc, focusKeyword),
        includesKw(metaDesc, focusKeyword)
          ? 'Từ khóa có trong mô tả Blog.'
          : 'Chèn từ khóa vào Meta Description Blog.'
      )
    );
    checks.push(
      check(
        'blog-kw-content',
        'Từ khóa trong tiêu đề/mô tả khối Blog',
        visibleText.includes(focusKeyword.toLowerCase()),
        visibleText.includes(focusKeyword.toLowerCase())
          ? 'Khối Blog (badge/title/mô tả) có từ khóa.'
          : 'Cập nhật tiêu đề & mô tả khối Blog trong Quản lý Blog.'
      )
    );
  } else {
    checks.push(
      check('blog-focus-kw', 'Đặt Focus Keyword', false, 'Nhập Focus Keyword (SEO Onpage) để phân tích Blog.')
    );
  }

  checks.push(
    check(
      'blog-section-title',
      'Tiêu đề khối Blog trên site',
      Boolean((blog.title || '').trim()),
      (blog.title || '').trim()
        ? 'Trang Blog có tiêu đề section rõ ràng.'
        : 'Điền tiêu đề Blog trong Quản lý Blog.'
    )
  );

  checks.push(
    check(
      'blog-section-desc',
      'Mô tả khối Blog',
      Boolean((blog.description || '').trim().length >= 40),
      (blog.description || '').trim().length >= 40
        ? 'Mô tả Blog đủ nội dung cho SEO.'
        : 'Viết mô tả Blog ≥40 ký tự (Quản lý Blog).'
    )
  );

  checks.push(
    check(
      'blog-site-url',
      'Site URL HTTPS',
      /^https:\/\//i.test(input.siteUrl || ''),
      /^https:\/\//i.test(input.siteUrl || '')
        ? 'Site URL dùng HTTPS.'
        : 'Cấu hình Site URL HTTPS trong SEO & Google.'
    )
  );

  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  const title = metaTitle || blog.title || 'Blog — Tin tức & Kiến thức';
  const description = metaDesc || blog.description || '';
  const ogImage = (input.ogImage || '').trim();

  return {
    score,
    checks,
    previews: {
      title,
      description,
      desktop: {
        title,
        description,
        titleMax: 60,
        descMax: 160,
      },
      mobile: {
        title,
        description,
        titleMax: 55,
        descMax: 120,
      },
      social: {
        title,
        description,
        image: ogImage || '/img/logo.jpg',
      },
    },
  };
}
