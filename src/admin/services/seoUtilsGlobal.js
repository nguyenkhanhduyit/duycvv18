import SeoUtils from '../../utils/seoUtils.js';

/** Expose SeoUtils on window for legacy admin onclick / VIP blog scoring. */
export function installSeoUtilsGlobal() {
    window.SeoUtils = SeoUtils;
}

export default installSeoUtilsGlobal;
