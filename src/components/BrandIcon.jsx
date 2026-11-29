import React from 'react';

// Hiển thị brand icon: ảnh upload (brandIcon) hoặc icon Font Awesome mặc định.
// Nhận props: image (string URL), icon (Font Awesome class), className, alt.
export default function BrandIcon({ image, icon = 'fas fa-crown', className = '', alt = '', loading = 'lazy' }) {
    if (image) {
        return (
            <img
                src={image}
                alt={alt}
                className={`brand-icon-img${className ? ` ${className}` : ''}`}
                loading={loading}
            />
        );
    }
    return <i className={`${icon} brand-icon-fa${className ? ` ${className}` : ''}`} aria-hidden="true" />;
}
