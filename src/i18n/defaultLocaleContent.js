import { getDefaultPortfolioItems } from './contentCatalog.js';
import { getDefaultEnContent } from './defaultEnContent.js';

/** Default CMS content for non-Vietnamese locales. */
const ZH = {
  hero: {
    badge: '#1 数字营销专家',
    title1: '帮助企业从网站和谷歌',
    title2: '获得更多客户',
    subtitle: '以成熟策略实现可持续收入增长',
    typedTexts: ['专业SEO', '高转化网站', 'Facebook营销', '高效Google广告', '内容营销'],
    profile: { title: '营销顾问', experience: '2年以上经验' },
    statLabels: { projects: '成功项目', satisfaction: '% 满意度', years: '年经验' },
  },
  services: {
    badge: '我们的服务',
    title: '全方位增长解决方案',
    description: '多渠道营销策略，助力企业可持续增长',
    items: [
      { title: '网站设计', description: '专业、高转化、移动友好、高速网站', features: ['响应式设计', 'SEO就绪', '快速加载', '企业级安全'] },
      { title: 'SEO营销', description: '在谷歌排名，全天候吸引优质客户', features: ['关键词研究', '站内SEO', '优质外链', '详细报告'] },
      { title: '社交媒体营销', description: '在Facebook、Instagram和TikTok建立强大品牌', features: ['主页管理', 'Facebook广告', '创意内容', '社群互动'] },
      { title: '落地页优化', description: '将更多访客转化为付费客户', features: ['A/B测试', 'CRO策略', 'UX/UI优化', '分析设置'] },
    ],
  },
  benefits: {
    badge: '为什么选择我们',
    title: '为您的企业带来卓越优势',
    description: '我们是您的增长伙伴，而不仅仅是服务提供商',
    items: [
      { title: '快速增长', description: '经过验证的策略可在3-6个月内将收入提高200-300%' },
      { title: '优化投资回报', description: '每一笔营销费用都被追踪并优化以获得最大回报' },
      { title: '可衡量的结果', description: '透明报告流量、潜在客户、转化和收入' },
      { title: '24/7支持', description: '团队随时准备提供咨询并快速解决问题' },
      { title: '质量保证', description: '结果保证或退款——我们对工作负责' },
      { title: '专业团队', description: 'Google和Facebook认证专家，深谙越南市场' },
    ],
  },
  portfolio: {
    badge: '精选项目',
    title: '成功案例',
    description: '为客户带来的真实成果',
    items: getDefaultPortfolioItems('zh').map((row, i) => ({
      ...row,
      title:
        [
          'Duna Nail Hair Wash',
          'KIM SPA BEAUTY & RELAX',
          'VŨ TRỤ FIT CLUB',
          'ZENY MỘC SPA',
          'THẮNG LỢI BILLIARD',
          'Diamond牙科诊所',
          'ELITE GYM',
          '养生SPA',
        ][i] || '',
    })),
  },
  testimonials: {
    badge: '客户评价',
    title: '客户怎么说',
    description: '客户满意是我们的成功',
    items: [{ text: '"3个月内收入翻倍。网站美观、加载快，SEO让我们排名靠前。"', author: 'Ngan女士', role: '美甲沙龙老板' }],
  },
  footer: {
    description: '越南企业值得信赖的数字增长伙伴',
    address: '越南胡志明市新定区阮友州街，广中软件园46号地块，西贡ICT大厦1楼',
  },
  blog: { badge: '博客', title: 'SEO与营销洞察', description: '为搜索引擎优化的深度文章', cta: '查看所有文章' },
  seo: {
    title: 'Nguyen Khanh Duy - 网站与营销顾问 | 数字收入增长',
    description: '网站与营销顾问，通过SEO、社交媒体和高转化网站帮助企业增长',
    keywords: '网站设计, SEO, 社交媒体营销, 数字营销顾问',
  },
  seoPages: {
    home: {
      title: 'Nguyen Khanh Duy - 网站与营销顾问 | 数字收入增长',
      description: '网站与营销顾问，通过SEO、社交媒体和高转化网站帮助企业增长',
      keywords: '网站设计, SEO, 社交媒体营销, 数字营销顾问',
    },
  },
};

const JA = {
  hero: {
    badge: '#1 デジタルマーケティングエキスパート',
    title1: 'ウェブサイトとGoogleから',
    title2: 'より多くの顧客を獲得',
    subtitle: '実証済みの戦略で持続的な収益成長を実現',
    typedTexts: ['プロフェッショナルSEO', '売上重視のウェブサイト', 'Facebookマーケティング', '高効率Google広告', 'コンテンツマーケティング'],
    profile: { title: 'マーケティングコンサルタント', experience: '2年以上の経験' },
    statLabels: { projects: '成功プロジェクト', satisfaction: '% 満足度', years: '年の経験' },
  },
  services: {
    badge: 'サービス',
    title: 'エンドツーエンドの成長ソリューション',
    description: '持続可能なビジネス成長のためのマルチチャネル戦略',
    items: [
      { title: 'ウェブサイト制作', description: 'プロフェッショナルでコンバージョン最適化された高速サイト', features: ['レスポンシブデザイン', 'SEO対応', '高速読み込み', 'エンタープライズセキュリティ'] },
      { title: 'SEOマーケティング', description: 'Googleで上位表示し、質の高いリードを獲得', features: ['キーワード調査', 'オンページSEO', '質の高いリンク構築', '詳細レポート'] },
      { title: 'ソーシャルメディアマーケティング', description: 'Facebook、Instagram、TikTokで強力なブランドを構築', features: ['ファンページ管理', 'Facebook広告', 'クリエイティブコンテンツ', 'コミュニティ運営'] },
      { title: 'ランディングページ最適化', description: 'より多くの訪問者を顧客に転換', features: ['A/Bテスト', 'CRO戦略', 'UX/UI最適化', 'アナリティクス設定'] },
    ],
  },
  benefits: {
    badge: '選ばれる理由',
    title: 'ビジネスに卓越したメリット',
    description: '単なるサービス提供者ではなく、成長パートナーです',
    items: [
      { title: '急速な成長', description: '3〜6ヶ月で収益を200〜300%増加させる実証済み戦略' },
      { title: 'ROI最適化', description: 'すべてのマーケティング費用を追跡し最大リターンに最適化' },
      { title: '測定可能な結果', description: 'トラフィック、リード、コンバージョン、収益の透明なレポート' },
      { title: '24/7サポート', description: 'チームが常に相談対応し、迅速に問題を解決' },
      { title: '品質保証', description: '結果保証または返金——私たちは仕事に責任を持ちます' },
      { title: 'プロフェッショナルチーム', description: 'Google・Facebook認定のベトナム市場の専門家' },
    ],
  },
  portfolio: {
    badge: '注目プロジェクト',
    title: '成功事例',
    description: 'クライアントに届けた実際の成果',
    items: getDefaultPortfolioItems('ja').map((row, i) => ({
      ...row,
      title:
        [
          'Duna Nail Hair Wash',
          'KIM SPA BEAUTY & RELAX',
          'VŨ TRỤ FIT CLUB',
          'ZENY MỘC SPA',
          'THẮNG LỢI BILLIARD',
          'Diamond歯科',
          'ELITE GYM',
          '養生スパ',
        ][i] || '',
    })),
  },
  testimonials: {
    badge: 'お客様の声',
    title: 'クライアントの評価',
    description: 'お客様の満足が私たちの成功です',
    items: [{ text: '"3ヶ月で売上が2倍になりました。サイトは美しく、SEOで検索上位に。"', author: 'Nganさん', role: 'ネイルサロンオーナー' }],
  },
  footer: {
    description: 'ベトナム企業の信頼できるデジタル成長パートナー',
    address: 'ベトナム・ホーチミン市タンドイン区、クアントゥンソフトウェアパーク46番地、サイゴンICTビル1階',
  },
  blog: { badge: 'ブログ', title: 'SEO・マーケティング洞察', description: '検索エンジン最適化された記事', cta: 'すべての記事を見る' },
  seo: {
    title: 'Nguyen Khanh Duy - ウェブサイト＆マーケティングコンサルタント',
    description: 'SEO、ソーシャルメディア、高コンバージョンウェブサイトで企業成長を支援',
    keywords: 'ウェブサイト制作, SEO, ソーシャルメディアマーケティング, デジタルマーケティング',
  },
  seoPages: {
    home: {
      title: 'Nguyen Khanh Duy - ウェブサイト＆マーケティングコンサルタント',
      description: 'SEO、ソーシャルメディア、高コンバージョンウェブサイトで企業成長を支援',
      keywords: 'ウェブサイト制作, SEO, ソーシャルメディアマーケティング',
    },
  },
};

const KO = {
  hero: {
    badge: '#1 디지털 마케팅 전문가',
    title1: '웹사이트와 구글에서',
    title2: '더 많은 고객을 확보하세요',
    subtitle: '검증된 전략으로 지속 가능한 매출 성장',
    typedTexts: ['전문 SEO', '매출 중심 웹사이트', 'Facebook 마케팅', '고효율 Google 광고', '콘텐츠 마케팅'],
    profile: { title: '마케팅 컨설턴트', experience: '2년 이상 경력' },
    statLabels: { projects: '성공 프로젝트', satisfaction: '% 만족도', years: '년 경력' },
  },
  services: {
    badge: '서비스',
    title: '종합 성장 솔루션',
    description: '지속 가능한 비즈니스 성장을 위한 멀티채널 마케팅 전략',
    items: [
      { title: '웹사이트 제작', description: '전문적이고 전환율 최적화된 모바일 친화적 고속 웹사이트', features: ['반응형 디자인', 'SEO 준비', '빠른 로딩', '엔터프라이즈 보안'] },
      { title: 'SEO 마케팅', description: '구글 상위 노출 및 양질의 리드 유치', features: ['키워드 연구', '온페이지 SEO', '고품질 링크 빌딩', '상세 리포트'] },
      { title: '소셜 미디어 마케팅', description: 'Facebook, Instagram, TikTok에서 강력한 브랜드 구축', features: ['팬페이지 관리', 'Facebook 광고', '크리에이티브 콘텐츠', '커뮤니티 운영'] },
      { title: '랜딩 페이지 최적화', description: '더 많은 방문자를 고객으로 전환', features: ['A/B 테스트', 'CRO 전략', 'UX/UI 최적화', '분석 설정'] },
    ],
  },
  benefits: {
    badge: '선택 이유',
    title: '비즈니스에 뛰어난 이점',
    description: '단순 서비스 제공자가 아닌 성장 파트너입니다',
    items: [
      { title: '빠른 성장', description: '3-6개월 내 매출 200-300% 증가 검증된 전략' },
      { title: 'ROI 최적화', description: '모든 마케팅 비용을 추적하고 최대 수익으로 최적화' },
      { title: '측정 가능한 결과', description: '트래픽, 리드, 전환, 매출에 대한 투명한 리포트' },
      { title: '24/7 지원', description: '팀이 항상 상담하고 신속하게 문제 해결' },
      { title: '품질 보증', description: '결과 보장 또는 환불 — 우리는 일에 책임집니다' },
      { title: '전문 팀', description: 'Google 및 Facebook 인증 베트남 시장 전문가' },
    ],
  },
  portfolio: {
    badge: '주요 프로젝트',
    title: '성공 사례',
    description: '고객에게 전달한 실제 성과',
    items: getDefaultPortfolioItems('ko').map((row, i) => ({
      ...row,
      title:
        [
          'Duna Nail Hair Wash',
          'KIM SPA BEAUTY & RELAX',
          'VŨ TRỤ FIT CLUB',
          'ZENY MỘC SPA',
          'THẮNG LỢI BILLIARD',
          'Diamond 치과',
          'ELITE GYM',
          '웰니스 스파',
        ][i] || '',
    })),
  },
  testimonials: {
    badge: '고객 리뷰',
    title: '고객 후기',
    description: '고객 만족이 우리의 성공입니다',
    items: [{ text: '"3개월 만에 매출이 두 배가 됐습니다. 웹사이트가 아름답고 SEO로 상위 노출됐습니다."', author: 'Ngan 님', role: '네일 살롱 사장' }],
  },
  footer: {
    description: '베트남 기업의 신뢰할 수 있는 디지털 성장 파트너',
    address: '베트남 호치민시 탄딘구, 꽝중 소프트웨어 파크 46번지, 사이공 ICT 빌딩 1층',
  },
  blog: { badge: '블로그', title: 'SEO 및 마케팅 인사이트', description: '검색 엔진 최적화된 심층 기사', cta: '모든 기사 보기' },
  seo: {
    title: 'Nguyen Khanh Duy - 웹사이트 & 마케팅 컨설턴트',
    description: 'SEO, 소셜 미디어, 고전환 웹사이트로 비즈니스 성장 지원',
    keywords: '웹사이트 제작, SEO, 소셜 미디어 마케팅, 디지털 마케팅',
  },
  seoPages: {
    home: {
      title: 'Nguyen Khanh Duy - 웹사이트 & 마케팅 컨설턴트',
      description: 'SEO, 소셜 미디어, 고전환 웹사이트로 비즈니스 성장 지원',
      keywords: '웹사이트 제작, SEO, 소셜 미디어 마케팅',
    },
  },
};

const DEFAULTS = {
  en: () => getDefaultEnContent(),
  zh: () => ZH,
  ja: () => JA,
  ko: () => KO,
};

export function getDefaultLocaleContent(locale) {
  if (locale === 'vi') return {};
  const factory = DEFAULTS[locale];
  return factory ? factory() : getDefaultEnContent();
}
