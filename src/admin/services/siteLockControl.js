/**
 * Wire up site-lock control card:
 *  - Đồng bộ toggle với status badge + visual state.
 *  - Live lưu draft vào localStorage khi user gõ title/message.
 *
 * Hook chạy idempotent — gọi nhiều lần cũng OK.
 */

function syncSiteLockCard(enabled) {
    const card = document.getElementById('site-lock-control-card');
    const badge = document.getElementById('site-lock-status-badge');
    if (!card || !badge) return;

    const dotEl = badge.querySelector('.site-lock-control-card__status-dot');
    const labelEl = badge.querySelector('.site-lock-control-card__status-label');

    if (enabled) {
        card.dataset.state = 'on';
        if (dotEl) dotEl.dataset.state = 'on';
        if (labelEl) labelEl.textContent = 'Đang khoá';
    } else {
        card.dataset.state = 'off';
        if (dotEl) dotEl.dataset.state = 'off';
        if (labelEl) labelEl.textContent = 'Đang mở';
    }
}

function readCurrentState() {
    try {
        const raw = window.localStorage.getItem('site-lock:state:v1');
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function initSiteLockControl() {
    if (typeof window === 'undefined') return;


    const input = document.getElementById('site-lock-enabled');
    const titleEl = document.getElementById('site-lock-title');
    const messageEl = document.getElementById('site-lock-message');
    if(!input || input.dataset.siteLockBound)return;
    input.dataset.siteLockBound='1';

    if (input) {
        syncSiteLockCard(Boolean(input.checked));
        input.addEventListener('change', () => {
            syncSiteLockCard(Boolean(input.checked));
        });
    }

    // Lưu draft vào localStorage khi user gõ.
    const saveDraft = () => {
        // ESM dynamic import:
        import('../../../lib/siteLockStore.js').then((mod) => {
            mod.writeSiteLockDraft({
                title: titleEl?.value || '',
                message: messageEl?.value || '',
            });
        }).catch(() => {});
    };
    if (titleEl) titleEl.addEventListener('input', saveDraft);
    if (messageEl) messageEl.addEventListener('input', saveDraft);

    // Cross-tab: tab admin khác save → localStorage đổi → update toggle + status.
    window.__siteLockControlAbort?.abort();
    const controller=new AbortController();window.__siteLockControlAbort=controller;
    window.addEventListener('storage', (event) => {
        if (
            event.key !== 'site-lock:state:v1' &&
            event.key !== 'site-lock:broadcast:v1'
        ) {
            return;
        }
        try {
            const raw = window.localStorage.getItem('site-lock:state:v1');
            if (!raw) return;
            const state = JSON.parse(raw);
            if (input && typeof state.enabled === 'boolean') {
                input.checked = state.enabled;
                syncSiteLockCard(state.enabled);
            }
        } catch {
            /* ignore */
        }
    },{signal:controller.signal});
}