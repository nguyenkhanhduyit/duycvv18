import { useEffect, useMemo } from 'react';
import BrandThemeProvider from '../BrandThemeProvider.jsx';
import { useSiteLock } from '../../hooks/useSiteLock.js';

/**
 * SiteLockGuard — bảo vệ trang public khỏi truy cập khi admin đã khoá.
 *
 * Thiết kế tối giản, zero-info-leak:
 *  - Chỉ hiển thị icon khoá + title + message do admin cấu hình.
 *  - KHÔNG hiển thị thông tin liên hệ, đường link admin, hay bất kỳ
 *    thông tin riêng tư nào.
 *  - Admin route (/admin*) không bọc component này, nên admin luôn truy cập được
 *    qua URL trực tiếp (không cần UI public trỏ tới).
 */
export default function SiteLockGuard({ data, children }) {
    const { siteLock } = useSiteLock();
    const isLocked = Boolean(siteLock?.enabled);

    useEffect(() => {
        if (!isLocked) return undefined;
        const previousLockedClass = document.body.classList.contains('site-is-locked');
        document.body.classList.add('site-is-locked');

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            if (!previousLockedClass) document.body.classList.remove('site-is-locked');
            document.body.style.overflow = previousOverflow;
        };
    }, [isLocked]);

    const title = useMemo(() => {
        return (siteLock?.title || 'Website tạm thời đang được bảo trì').trim();
    }, [siteLock?.title]);

    const message = useMemo(() => {
        return (
            siteLock?.message ||
            'Trang chủ hiện đang được khoá tạm thời để cập nhật nội dung. Vui lòng quay lại sau ít phút.'
        ).trim();
    }, [siteLock?.message]);

    if (!isLocked) return children;

    return (
        <>
            <BrandThemeProvider data={data} />
            <main className="site-lock-overlay site-lock-lightweight" aria-labelledby="site-lock-title">
                <div className="site-lock-backdrop" aria-hidden="true" />
                <div className="site-lock-card">
                    <div className="site-lock-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>
                    </div>
                    <h1 id="site-lock-title" className="site-lock-title">
                        {title}
                    </h1>
                    <p className="site-lock-message">{message}</p>
                </div>
            </main>
        </>
    );
}