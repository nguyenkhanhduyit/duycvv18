import {normalizeTranslation} from './translationConfig.js';
// ========================================
// DEFAULT WEBSITE DATA — dùng chung cho API production và dev stub
// Để môi trường dev offline có đầy đủ dữ liệu giống production
// (danh sách dịch vụ / ưu điểm / dự án / đánh giá / blog ...).
// ========================================

import { DEFAULT_PORTFOLIO_SECTION } from './defaultPortfolioItems.js';

export function getDefaultSeoData() {
    return {
        title: 'Nguyễn Khánh Duy - Website & Marketing Consultant | Tăng Doanh Số Từ Digital',
        description: 'Chuyên gia tư vấn Website & Marketing - Giúp doanh nghiệp tăng trưởng doanh số thông qua SEO, Social Media và Website chuyên nghiệp',
        keywords: 'thiết kế website, SEO, social media marketing, tư vấn marketing, digital marketing, marketing Cần Thơ',
        focusKeyword: 'tư vấn marketing digital',
        author: 'Nguyễn Khánh Duy',
        robots: 'index, follow',
        canonicalUrl: '',
        siteName: 'Nguyễn Khánh Duy - Digital Growth',
        siteUrl: '',
        locale: 'vi_VN',
        language: 'vi',
        ogImage: '/img/logo.jpg',
        ogType: 'website',
        twitterCard: 'summary_large_image',
        twitterSite: '',
        googleSiteVerification: '',
        googleAnalyticsId: '',
        googleTagManagerId: '',
        facebookPixelId: '',
        headScripts: '',
        bodyScripts: '',
        schema: {
            type: 'ProfessionalService',
            name: 'Nguyễn Khánh Duy',
            jobTitle: 'Website & Marketing Consultant',
            image: '/img/logo.jpg',
            telephone: '0332672619',
            email: 'nguyenkhanhduyit.nasani@gmail.com',
            address: 'Lầu 1 Tòa nhà Saigon ICT, Lô 46 Công viên phần mềm Quang Trung, Phường Trung Mỹ Tây, TP Hồ Chí Minh, Việt Nam',
            url: '',
            sameAs: ['https://www.facebook.com'],
            priceRange: '$$',
            openingHours: 'Mo-Sa 08:00-20:00',
            geoLatitude: '10.8505',
            geoLongitude: '106.7717'
        },
        sitemap: {
            enabled: true,
            changfreq: 'weekly',
            priority: '1.0'
        }
    };
}



export function getDefaultWebsiteData() {
    return {
        translation:normalizeTranslation(),
        hero: {
            badge: 'Chuyên Gia Marketing Số 1',
            title1: 'Giúp Doanh Nghiệp Có Thêm',
            title2: 'Khách Hàng Từ Website & Google',
            subtitle: 'Tăng doanh số bền vững với chiến lược',
            typedTexts: ['SEO chuyên nghiệp', 'Website bán hàng', 'Facebook Marketing', 'Google Ads hiệu quả', 'Content Marketing'],
            statLabels: {
                projects: 'Dự Án Thành Công',
                satisfaction: '% Hài Lòng',
                years: 'Năm Kinh Nghiệm',
            },
            stats: {
                projects: 50,
                satisfaction: 98,
                years: 2
            },
            profile: {
                image: '/img/logo.jpg',
                title: 'Chuyên Gia Marketing',
                experience: '2+ năm kinh nghiệm',
                zaloLink: 'https://zalo.me/nguyenkhanhduyit'
            }
        },
        services: {
            badge: 'Dịch Vụ Của Chúng Tôi',
            title: 'Giải Pháp Tăng Trưởng Toàn Diện',
            description: 'Chiến lược marketing đa kênh giúp doanh nghiệp của bạn phát triển bền vững',
            items: [
                {
                    icon: 'fas fa-laptop-code',
                    title: 'Thiết Kế Website',
                    description: 'Website chuyên nghiệp, tối ưu chuyển đổi, thân thiện mobile và tốc độ cao',
                    features: ['Responsive Design', 'Tối ưu SEO chuẩn', 'Tốc độ tải nhanh', 'Bảo mật cao cấp'],
                    featured: false
                },
                {
                    icon: 'fas fa-search',
                    title: 'SEO Marketing',
                    description: 'Đưa website lên TOP Google, thu hút khách hàng tiềm năng liên tục 24/7',
                    features: ['Nghiên cứu từ khóa', 'Tối ưu On-page', 'Link Building chất lượng', 'Báo cáo chi tiết'],
                    featured: true
                },
                {
                    icon: 'fas fa-thumbs-up',
                    title: 'Social Media Marketing',
                    description: 'Xây dựng thương hiệu mạnh mẽ trên Facebook, Instagram, TikTok',
                    features: ['Quản lý Fanpage', 'Quảng cáo Facebook Ads', 'Content sáng tạo', 'Tương tác cộng đồng'],
                    featured: false
                },
                {
                    icon: 'fas fa-chart-bar',
                    title: 'Tối Ưu Landing Page',
                    description: 'Tăng tỷ lệ chuyển đổi từ khách truy cập thành khách hàng thực sự',
                    features: ['A/B Testing', 'CRO Strategy', 'UX/UI Optimization', 'Analytics Setup'],
                    featured: false
                }
            ]
        },
        benefits: {
            badge: 'Tại Sao Chọn Chúng Tôi',
            title: 'Lợi Ích Vượt Trội Cho Doanh Nghiệp',
            description: 'Không chỉ là dịch vụ, chúng tôi là đối tác tăng trưởng của bạn',
            items: [
                {
                    icon: 'fas fa-rocket',
                    title: 'Tăng Trưởng Nhanh Chóng',
                    description: 'Chiến lược đã được kiểm chứng giúp doanh số tăng trưởng 200-300% chỉ sau 3-6 tháng'
                },
                {
                    icon: 'fas fa-dollar-sign',
                    title: 'ROI Tối Ưu',
                    description: 'Mỗi đồng chi cho marketing đều được theo dõi và tối ưu để mang lại hiệu quả cao nhất'
                },
                {
                    icon: 'fas fa-chart-line',
                    title: 'Kết Quả Đo Lường',
                    description: 'Báo cáo chi tiết, minh bạch mọi chỉ số: traffic, leads, conversion, doanh số'
                },
                {
                    icon: 'fas fa-headset',
                    title: 'Hỗ Trợ 24/7',
                    description: 'Đội ngũ luôn sẵn sàng tư vấn, giải đáp thắc mắc và xử lý vấn đề kịp thời'
                },
                {
                    icon: 'fas fa-shield-alt',
                    title: 'Cam Kết Chất Lượng',
                    description: 'Đảm bảo kết quả hoặc hoàn tiền - chúng tôi tự tin với chất lượng dịch vụ'
                },
                {
                    icon: 'fas fa-users-cog',
                    title: 'Đội Ngũ Chuyên Nghiệp',
                    description: 'Công ty Nasani với 15+ năm kinh nghiệm, chứng chỉ Google & Facebook, hiểu sâu thị trường Việt Nam'
                }
            ]
        },
        portfolio: { ...DEFAULT_PORTFOLIO_SECTION },
        testimonials: {
            badge: 'Khách Hàng Nói Gì',
            title: 'Đánh Giá Từ Khách Hàng',
            description: 'Sự hài lòng của khách hàng là thành công của chúng tôi',
            items: [
                {
                    text: '"Doanh số cửa hàng tăng gấp 2 lần sau 3 tháng làm việc với team. Website đẹp, chạy nhanh, khách hàng vào xem rất nhiều. Đặc biệt là SEO rất hiệu quả, giờ tìm kiếm sản phẩm là thấy shop mình ở top đầu."',
                    author: 'chị Ngân',
                    role: 'Chủ tiệm nail',
                    avatar: '/img/customer/duna-chu.png'
                }
            ]
        },
        footer: {
            description: 'Đối tác tăng trưởng digital đáng tin cậy cho doanh nghiệp Việt Nam',
            phone: '033 267 2619',
            email: 'nguyenkhanhduyit.nasani@gmail.com',
            address: 'Lầu 1 Tòa nhà Saigon ICT, Lô 46 Công viên phần mềm Quang Trung, Phường Trung Mỹ Tây, TP Hồ Chí Minh, Việt Nam',
            socials: [
                {
                    icon: 'fab fa-facebook',
                    url: 'https://www.facebook.com'
                }
            ],
            brandName: 'Nguyễn Khánh Duy',
            copyrightYear: '2025',
        },
        settings: {
            cloudinary: {
                cloudName: '',
                uploadPreset: ''
            }
        },
        mediaLibrary: [],
        seo: getDefaultSeoData(),
        blog: {
            badge: 'Blog',
            title: 'Kiến Thức SEO & Marketing',
            description: 'Bài viết chuyên sâu tối ưu từ khóa Google',
            showOnHome: true,
            categories: ['SEO', 'Marketing', 'Website', 'Tin tức'],
            categoryItems: [],
            posts: []
        },
        company: {
            seoTitle: '',
            address: '',
            email: '',
            hotline: '',
            phone: '',
            website: '',
            fanpage: '',
            mapCoords: '',
            mapLink: '',
            mapEmbed: '',
            workingHours: '',
            googleAnalytics: '',
            googleWebmaster: '',
            headJs: '',
            bodyJs: ''
        },
        widgets: {
            hotline: {
                enabled: true,
                title: 'Hotline',
                phones: '033 267 2619',
                colors: { icon: '#FFAD40', bar: '#FFB32E', text: '#FFFFFF' },
                desktop: { enabled: true, left: 40, right: 0, bottom: 40 },
                mobile: { enabled: false, left: 15, right: 0, bottom: 40 }
            },
            socialBar: {
                enabled: true,
                background: '#FFAF22',
                desktop: { enabled: true, left: 0, right: 20, bottom: 95 },
                mobile: { enabled: false, left: 0, right: 15, bottom: 10 },
                items: []
            },
            popup: { enabled: false, repeat: false, title: '', content: '', link: '', image: '' }
        },
        seoPages: { home: {}, blog: {} },
        redirects: [],
        siteLock: {
            enabled: false,
            title: 'Website tạm thời đang được bảo trì',
            message:
                'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.',
            lockedAt: 0,
        },
    };
}

/**
 * Bổ sung những nhánh dữ liệu còn thiếu bằng giá trị mặc định.
 * Dùng cho cả API production lẫn dev stub để dữ liệu luôn đầy đủ.
 */
export function mergeWebsiteDataDefaults(data) {
    const defaults = getDefaultWebsiteData();
    if (!data || typeof data !== 'object') return defaults;

    const merged = { ...defaults, ...data, translation:normalizeTranslation(data.translation) };

    merged.settings = {
        ...defaults.settings,
        ...(data.settings || {}),
        cloudinary: {
            ...defaults.settings.cloudinary,
            ...(data.settings?.cloudinary || {}),
        },
    };

    merged.seo = {
        ...defaults.seo,
        ...(data.seo || {}),
        schema: {
            ...defaults.seo.schema,
            ...(data.seo?.schema || {}),
        },
        sitemap: {
            ...defaults.seo.sitemap,
            ...(data.seo?.sitemap || {}),
        },
    };

    merged.siteLock = { ...defaults.siteLock, ...(data.siteLock || {}) };

    if (!Array.isArray(merged.blog?.posts)) merged.blog.posts = [];
    if (!Array.isArray(merged.blog?.categories)) merged.blog.categories = defaults.blog.categories;
    if (!Array.isArray(merged.blog?.categoryItems)) merged.blog.categoryItems = [];
    if (!Array.isArray(merged.redirects)) merged.redirects = [];
    if (!Array.isArray(merged.mediaLibrary)) merged.mediaLibrary = [];
    if (!merged.seoPages || typeof merged.seoPages !== 'object') merged.seoPages = defaults.seoPages;
    if (!merged.company || typeof merged.company !== 'object') merged.company = defaults.company;
    if (!merged.widgets || typeof merged.widgets !== 'object') merged.widgets = defaults.widgets;

    return merged;
}
