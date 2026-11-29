import { getDefaultPortfolioItems } from './contentCatalog.js';

const PORTFOLIO_TITLES = [
  'Duna Nail Hair Wash',
  'KIM SPA BEAUTY & RELAX',
  'VŨ TRỤ FIT CLUB',
  'ZENY MỘC SPA',
  'THẮNG LỢI BILLIARD',
  'Diamond Dental Clinic',
  'ELITE GYM',
  'Wellness Spa',
];

/** Default English homepage content (merged over Vietnamese base when locale is en). */
export function getDefaultEnContent() {
  return {
    hero: {
      badge: '#1 Digital Marketing Expert',
      title1: 'Help Businesses Get More',
      title2: 'Customers From Website & Google',
      subtitle: 'Sustainable revenue growth with proven strategies',
      typedTexts: [
        'Professional SEO',
        'Sales-focused websites',
        'Facebook Marketing',
        'High-performance Google Ads',
        'Content Marketing',
      ],
      profile: {
        title: 'Marketing Consultant',
        experience: '2+ years of experience',
      },
      statLabels: {
        projects: 'Successful Projects',
        satisfaction: '% Satisfaction',
        years: 'Years Experience',
      },
    },
    services: {
      badge: 'Our Services',
      title: 'End-to-End Growth Solutions',
      description: 'Multi-channel marketing strategies for sustainable business growth',
      items: [
        {
          title: 'Website Design',
          description: 'Professional, conversion-optimized, mobile-friendly, high-speed websites',
          features: ['Responsive design', 'SEO-ready', 'Fast loading', 'Enterprise security'],
        },
        {
          title: 'SEO Marketing',
          description: 'Rank on Google and attract qualified leads around the clock',
          features: ['Keyword research', 'On-page SEO', 'Quality link building', 'Detailed reporting'],
        },
        {
          title: 'Social Media Marketing',
          description: 'Build a strong brand on Facebook, Instagram, and TikTok',
          features: ['Fanpage management', 'Facebook Ads', 'Creative content', 'Community engagement'],
        },
        {
          title: 'Landing Page Optimization',
          description: 'Turn more visitors into paying customers',
          features: ['A/B testing', 'CRO strategy', 'UX/UI optimization', 'Analytics setup'],
        },
      ],
    },
    benefits: {
      badge: 'Why Choose Us',
      title: 'Outstanding Benefits for Your Business',
      description: 'We are your growth partner — not just another service provider',
      items: [
        {
          title: 'Rapid Growth',
          description: 'Proven strategies that can increase revenue 200–300% within 3–6 months',
        },
        {
          title: 'Optimized ROI',
          description: 'Every marketing dollar is tracked and optimized for maximum return',
        },
        {
          title: 'Measurable Results',
          description: 'Transparent reporting on traffic, leads, conversions, and revenue',
        },
        {
          title: '24/7 Support',
          description: 'Our team is always ready to advise and resolve issues promptly',
        },
        {
          title: 'Quality Guarantee',
          description: 'Results guaranteed or your money back — we stand behind our work',
        },
        {
          title: 'Professional Team',
          description: 'Certified Google & Facebook experts with deep knowledge of the Vietnamese market',
        },
      ],
    },
    portfolio: {
      badge: 'Featured Projects',
      title: 'Success Stories',
      description: 'Real outcomes delivered for our clients',
      items: getDefaultPortfolioItems('en').map((row, i) => ({
        ...row,
        title: PORTFOLIO_TITLES[i] || '',
      })),
    },
    testimonials: {
      badge: 'Client Reviews',
      title: 'What Our Clients Say',
      description: 'Client satisfaction is our success',
      items: [
        {
          text: '"Revenue doubled within 3 months. The website looks great, loads fast, and SEO brought us to the top of search results."',
          author: 'Ms. Ngan',
          role: 'Nail salon owner',
        },
      ],
    },
    footer: {
      description: 'A trusted digital growth partner for Vietnamese businesses',
      address:
        'Floor 1, Saigon ICT Building, Lot 46 Quang Trung Software Park, Trung My Tay Ward, Ho Chi Minh City, Vietnam',
    },
    blog: {
      badge: 'Blog',
      title: 'SEO & Marketing Insights',
      description: 'In-depth articles optimized for search engines',
      cta: 'View all articles',
      posts: [
        {
          locales: {
            en: {
              title: 'SEO Website 2025: 10 Steps to Rank on Google',
              excerpt:
                'On-page SEO, technical SEO, and content strategy for businesses targeting organic traffic growth.',
            },
          },
        },
        {
          locales: {
            en: {
              title: 'Digital Marketing for Spa & Salon: Local SEO on Google Maps',
              excerpt: 'Local SEO and Google Business Profile strategies for beauty businesses.',
            },
          },
        },
        {
          locales: {
            en: {
              title: 'High-Converting Website Design: UX/UI & SEO Landing Pages',
              excerpt: 'Mobile-first design, clear CTAs, and GA4 tracking for better conversions.',
            },
          },
        },
      ],
    },
    seo: {
      title: 'Nguyen Khanh Duy - Website & Marketing Consultant | Digital Revenue Growth',
      description:
        'Website & marketing consultant helping businesses grow through SEO, social media, and high-converting websites',
      keywords: 'website design, SEO, social media marketing, digital marketing consultant',
    },
    seoPages: {
      home: {
        title: 'Nguyen Khanh Duy - Website & Marketing Consultant | Digital Revenue Growth',
        description:
          'Website & marketing consultant helping businesses grow through SEO, social media, and high-converting websites',
        keywords: 'website design, SEO, social media marketing, digital marketing consultant',
      },
    },
  };
}
