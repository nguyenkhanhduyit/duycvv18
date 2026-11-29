import { normalizeBrandColors } from '../../lib/brandColors.js';
import { useEffect } from 'react';

// Inject CSS variables + custom style cho brand color / brand icon ra document.documentElement.
export default function BrandThemeProvider({ data }) {
    useEffect(() => {
        const footer = data?.footer || {};
        const {start,end} = normalizeBrandColors(footer.brandColor);
        
        const root = document.documentElement.style;

        root.setProperty('--brand-color-start', start);
        root.setProperty('--brand-color-end', end);
        root.setProperty('--brand-gradient', `linear-gradient(135deg, ${start} 0%, ${end} 100%)`);
        root.setProperty('--brand-gradient-soft', `linear-gradient(135deg, ${hexToRgba(start, 0.15)} 0%, ${hexToRgba(end, 0.15)} 100%)`);
        root.setProperty('--brand-color-shadow', hexToRgba(start, 0.35));

        // Inject dynamic style cho back-to-top + hotline nếu có brandIcon riêng.
        let styleEl = document.getElementById('brand-theme-dynamic');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'brand-theme-dynamic';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `
            .back-to-top,
            .widget-hotline-btn,
            .vip-popup__cta,
            .nav-menu__luxury-icon,
            .footer-brand-icon {
                background: var(--brand-gradient) !important;
                color: #1a1a1a !important;
                box-shadow: 0 8px 24px var(--brand-color-shadow) !important;
            }
            .nav-brand .nav-brand-icon,
            .footer-brand-icon { color: #1a1a1a !important; }
            .back-to-top:hover,
            .widget-hotline-btn:hover,
            .vip-popup__cta:hover {
                filter: brightness(1.08);
                transform: translateY(-2px);
            }
        `;
    }, [data?.footer?.brandColor?.start, data?.footer?.brandColor?.end, data?.footer?.brandIcon]);

    return null;
}

function hexToRgba(hex, alpha) {
    const cleaned = (hex || '').replace('#', '').trim();
    if (cleaned.length !== 6) return `rgba(201,169,110,${alpha})`;
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}
