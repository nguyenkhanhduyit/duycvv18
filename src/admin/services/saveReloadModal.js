/**
 * Modern notification system 2026 — glassmorphism + circular progress ring.
 *
 * - showSaveReloadModal: modal toàn màn hình với vòng tròn progress (cho saves cần reload).
 * - showNotificationToast: toast top-right (cho saves không cần reload).
 *
 * Toast variant hỗ trợ "site-lock" state để hiển thị "Đã khoá trang chủ" / "Đã mở khoá"
 * với icon + màu sắc phù hợp.
 */

const RELOAD_DELAY_MS = 3500;
const TOAST_DURATION_MS = 3200;

let activeTimer = null;

function clearActive() {
    if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
    }
}

function doReload() {
    clearActive();
    window.location.reload();
}

// ============================================================
// RELOAD MODAL — full screen với circular SVG progress ring
// ============================================================

/**
 * Hiển thị modal thông báo lưu thành công và tự động reload trang.
 * @param {string} [message='Cập nhật dữ liệu thành công']
 */
export function showSaveReloadModal(message = 'Cập nhật dữ liệu thành công') {
    clearActive();

    let overlay = document.getElementById('save-reload-modal');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'save-reload-modal';
        overlay.className = 'save-reload-modal';
        overlay.innerHTML = `
            <div class="save-reload-modal__card" role="alertdialog" aria-labelledby="save-reload-title" aria-modal="true">
                <div class="save-reload-modal__ring" aria-hidden="true">
                    <svg viewBox="0 0 56 56" class="save-reload-modal__ring-svg">
                        <circle class="save-reload-modal__ring-bg" cx="28" cy="28" r="25" />
                        <circle class="save-reload-modal__ring-fg" cx="28" cy="28" r="25" />
                    </svg>
                    <div class="save-reload-modal__ring-icon">
                        <i class="fas fa-check"></i>
                    </div>
                </div>
                <h2 id="save-reload-title" class="save-reload-modal__title">Đã lưu thành công</h2>
                <div class="save-reload-modal__message"></div>
                <button type="button" class="save-reload-modal__skip">Làm mới ngay</button>
            </div>
        `;
        document.body.appendChild(overlay);

        overlay.querySelector('.save-reload-modal__skip')?.addEventListener('click', doReload);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) doReload();
        });
    }

    const msgEl = overlay.querySelector('.save-reload-modal__message');
    if (msgEl) msgEl.textContent = message;

    // Reset progress ring: dasharray = circumference (~157), reset to 0.
    const ringFg = overlay.querySelector('.save-reload-modal__ring-fg');
    if (ringFg) {
        const circumference = 2 * Math.PI * 25; // ~157
        ringFg.style.transition = 'none';
        ringFg.style.strokeDasharray = `${circumference}`;
        ringFg.style.strokeDashoffset = `${circumference}`;
        void ringFg.getBoundingClientRect();
        ringFg.style.transition = `stroke-dashoffset ${RELOAD_DELAY_MS}ms linear`;
        ringFg.style.strokeDashoffset = '0';
    }

    overlay.classList.add('is-visible');
    document.body.classList.add('save-reload-modal-open');

    activeTimer = setTimeout(doReload, RELOAD_DELAY_MS);
}

export function notifySaveSuccess(message) {
    showSaveReloadModal(message);
}

// ============================================================
// TOAST — top-right glassmorphism với state động
// ============================================================

const TOAST_STATE_META = {
    success: {
        icon: 'fa-circle-check',
        accent: '#10b981',
        accentSoft: 'rgba(16, 185, 129, 0.18)',
    },
    warning: {
        icon: 'fa-triangle-exclamation',
        accent: '#f59e0b',
        accentSoft: 'rgba(245, 158, 11, 0.18)',
    },
    error: {
        icon: 'fa-circle-xmark',
        accent: '#ef4444',
        accentSoft: 'rgba(239, 68, 68, 0.18)',
    },
    'site-lock-on': {
        icon: 'fa-lock',
        accent: '#ef4444',
        accentSoft: 'rgba(239, 68, 68, 0.18)',
        title: 'Đã khoá trang chủ',
    },
    'site-lock-off': {
        icon: 'fa-lock-open',
        accent: '#10b981',
        accentSoft: 'rgba(16, 185, 129, 0.18)',
        title: 'Đã mở khoá trang chủ',
    },
};

function ensureToastContainer() {
    let container = document.getElementById('admin-toast-stack');
    if (container) return container;
    container = document.createElement('div');
    container.id = 'admin-toast-stack';
    container.className = 'admin-toast-stack';
    document.body.appendChild(container);
    return container;
}

function renderToast(state, message) {
    const meta = TOAST_STATE_META[state] || TOAST_STATE_META.success;
    const title = meta.title || (state === 'success' ? 'Đã lưu' : 'Thông báo');

    const toast = document.createElement('div');
    toast.className = `admin-toast admin-toast--${state}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
        <div class="admin-toast__icon">
            <i class="fas ${meta.icon}" aria-hidden="true"></i>
        </div>
        <div class="admin-toast__body">
            <div class="admin-toast__title">${escapeHtml(title)}</div>
            <div class="admin-toast__message">${escapeHtml(message || '')}</div>
        </div>
        <button class="admin-toast__close" aria-label="Đóng">
            <i class="fas fa-xmark" aria-hidden="true"></i>
        </button>
        <div class="admin-toast__progress" aria-hidden="true">
            <div class="admin-toast__progress-bar"></div>
        </div>
    `;

    // Apply accent color (override CSS variable).
    toast.style.setProperty('--toast-accent', meta.accent);
    toast.style.setProperty('--toast-accent-soft', meta.accentSoft);

    const close = () => dismissToast(toast);
    toast.querySelector('.admin-toast__close')?.addEventListener('click', close);

    return { toast, close };
}

function dismissToast(toast) {
    if (!toast || toast.classList.contains('is-leaving')) return;
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 320);
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Hiển thị toast top-right.
 *
 * @param {string} message - Nội dung thông báo
 * @param {'success'|'warning'|'error'|'site-lock-on'|'site-lock-off'} [state='success']
 * @param {number} [duration=3200] - Thời gian hiển thị (ms)
 */
export function showNotificationToast(message, state = 'success', duration = TOAST_DURATION_MS) {
    if (typeof document === 'undefined') return;
    const container = ensureToastContainer();
    const { toast } = renderToast(state, message);
    container.appendChild(toast);

    // Trigger enter animation sau 1 frame.
    requestAnimationFrame(() => {
        toast.classList.add('is-visible');
    });

    const progressBar = toast.querySelector('.admin-toast__progress-bar');
    if (progressBar) {
        progressBar.style.transition = `width ${duration}ms linear`;
        requestAnimationFrame(() => {
            progressBar.style.width = '0%';
        });
    }

    const timerId = setTimeout(() => dismissToast(toast), duration);
    // Cleanup timer nếu user click close.
    toast.addEventListener('click', () => clearTimeout(timerId), { once: true });
}

/**
 * Phiên bản KHÔNG reload — dùng cho các thay đổi không cần refresh DOM admin.
 * Với site-lock: detect enabled state để chọn icon/toast phù hợp.
 */
export function notifySaveSuccessNoReload(message, opts = {}) {
    if (typeof window === 'undefined') return;

    if (opts.section === 'site-lock' || /khoá|khóa|lock/i.test(message || '')) {
        const enabledEl = document.getElementById('site-lock-enabled');
        const enabled = typeof opts.enabled === 'boolean'
            ? opts.enabled
            : Boolean(enabledEl?.checked);
        showNotificationToast(
            enabled ? 'Website hiện đang ở chế độ bảo trì. Mọi tab public sẽ được khoá trong vài giây.' : 'Website đã hoạt động bình thường trở lại.',
            enabled ? 'site-lock-on' : 'site-lock-off'
        );
        return;
    }

    // Ưu tiên global notification nếu có, nhưng vẫn dùng toast để đồng bộ UI.
    showNotificationToast(message || 'Đã lưu thành công!', 'success');
}