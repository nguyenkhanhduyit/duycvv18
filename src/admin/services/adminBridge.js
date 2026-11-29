import {
    setAdminNavigate,
    isAdminAuthenticated,
    initLogin,
    initDashboard,
    initNavigation,
    loadWebsiteData,
    changeAdminPassword,
    saveContent,
    addService,
    deleteService,
    addBenefit,
    deleteBenefit,
    addPortfolio,
    deletePortfolio,
    addTestimonial,
    deleteTestimonial,
    addFooterSocial,
    deleteFooterSocial,
    openCloudinaryUpload,
    openMediaLibraryUpload,
    previewMedia,
    copyMediaUrl,
    deleteMediaItem,
    changeMediaLibraryPage,
    changeAdminListPage,
    changeAdminListTabBarPage,
    changeAdminListItemStep,
    resetAdminInitGuards,
    refreshBrandIconPreview,
    ADMIN_SESSION_KEY,
} from './adminCore.js';

import {
    initVipAdmin,
    ensureBlogData,
    collectBlogSettings,
    collectCompanyForm,
    collectWidgetsForm,
    collectSeoPagesForm,
    collectRedirects,
    newBlogPost,
    editBlogPost,
    deleteBlogPost,
    toggleBlogPostVisible,
    toggleBlogPostFeatured,
    changeBlogPostsPage,
    changeBlogCategoryPage,
    addRedirectRow,
    removeRedirectRow,
    addSocialBarItem,
    deleteSocialBarItem,
    saveBlogCategoryForm,
    editBlogCategory,
    deleteBlogCategory,
    cancelBlogCategoryForm,
    showNewBlogCategoryForm,
    copyBlogCategory,
    toggleBlogCategoryVisible,
    deleteSelectedBlogCategories,
} from './adminVip.js';

import { installSeoUtilsGlobal } from './seoUtilsGlobal.js';
import { refreshBlogOnpageSeo } from './blogOnpageSeo.js';
import { refreshHomeOnpageSeo } from './homeOnpageSeo.js';

let dashboardCleanup = null;
let dashboardInitInFlight = null;

export function getDashboardInitInFlight() {
    return dashboardInitInFlight;
}

export function setDashboardInitInFlight(promise) {
    dashboardInitInFlight = promise;
}

function attachAdminGlobals() {
    const globals = {
        saveContent,
        changeAdminPassword,
        addService,
        deleteService,
        addBenefit,
        deleteBenefit,
        addPortfolio,
        deletePortfolio,
        addTestimonial,
        deleteTestimonial,
        addFooterSocial,
        deleteFooterSocial,
        openCloudinaryUpload,
        openMediaLibraryUpload,
        previewMedia,
        copyMediaUrl,
        deleteMediaItem,
        newBlogPost,
        editBlogPost,
        deleteBlogPost,
        toggleBlogPostVisible,
        toggleBlogPostFeatured,
        changeBlogPostsPage,
        changeBlogCategoryPage,
        addRedirectRow,
        removeRedirectRow,
        addSocialBarItem,
        deleteSocialBarItem,
        changeAdminListPage,
        changeAdminListTabBarPage,
        changeAdminListItemStep,
        changeMediaLibraryPage,
        ensureBlogData,
        collectBlogSettings,
        collectCompanyForm,
        collectWidgetsForm,
        collectSeoPagesForm,
        collectRedirects,
        refreshHomeOnpageSeo,
        refreshBlogOnpageSeo,
        refreshBrandIconPreview,
        saveBlogCategoryForm,
        editBlogCategory,
        deleteBlogCategory,
        cancelBlogCategoryForm,
        showNewBlogCategoryForm,
        copyBlogCategory,
        toggleBlogCategoryVisible,
        deleteSelectedBlogCategories,
        refreshBrandIconPreview,
    };

    Object.entries(globals).forEach(([name, fn]) => {
        window[name] = fn;
    });
}

function detachAdminGlobals() {
    const names = [
        'saveContent',
        'changeAdminPassword',
        'addService',
        'deleteService',
        'addBenefit',
        'deleteBenefit',
        'addPortfolio',
        'deletePortfolio',
        'addTestimonial',
        'deleteTestimonial',
        'addFooterSocial',
        'deleteFooterSocial',
        'openCloudinaryUpload',
        'openMediaLibraryUpload',
        'previewMedia',
        'copyMediaUrl',
        'deleteMediaItem',
        'newBlogPost',
        'editBlogPost',
        'deleteBlogPost',
        'toggleBlogPostVisible',
        'toggleBlogPostFeatured',
        'changeBlogPostsPage',
        'changeBlogCategoryPage',
        'addRedirectRow',
        'removeRedirectRow',
        'addSocialBarItem',
        'deleteSocialBarItem',
        'changeAdminListPage',
        'changeAdminListTabBarPage',
        'changeAdminListItemStep',
        'changeMediaLibraryPage',
        'ensureBlogData',
        'collectBlogSettings',
        'collectCompanyForm',
        'collectWidgetsForm',
        'collectSeoPagesForm',
        'collectRedirects',
        'refreshHomeOnpageSeo',
        'refreshBlogOnpageSeo',
        'saveBlogCategoryForm',
        'editBlogCategory',
        'deleteBlogCategory',
        'cancelBlogCategoryForm',
        'showNewBlogCategoryForm',
        'copyBlogCategory',
        'toggleBlogCategoryVisible',
        'deleteSelectedBlogCategories',
    ];

    names.forEach((name) => {
        delete window[name];
    });
}

async function initDashboardWithVip(signal) {
    await initDashboard(signal);
    if (signal?.aborted) return;
    const data = await loadWebsiteData(false,{strict:true});
    if (signal?.aborted) return;
    initVipAdmin(data);
    initNavigation();
}

export async function initAdminLogin(navigate, hooks) {
    setAdminNavigate(navigate);

    const loggedIn = await isAdminAuthenticated();
    if (loggedIn) {
        navigate('/admin/dashboard');
        return;
    }

    initLogin(hooks);
}

export async function initAdminDashboard(navigate, signal) {
    // Each mounted dashboard owns its boot. Await previous boot before reusing legacy globals.
    if (dashboardInitInFlight) { try { await dashboardInitInFlight; } catch {} }
    if (signal?.aborted) return false;
    const task=(async()=>{
        setAdminNavigate(navigate);
        const loggedIn=await isAdminAuthenticated();
        if(signal?.aborted) return false;
        if(!loggedIn){sessionStorage.removeItem(ADMIN_SESSION_KEY);navigate('/admin');return false;}
        installSeoUtilsGlobal();attachAdminGlobals();
        try {
            await initDashboardWithVip(signal);
            if(signal?.aborted){detachAdminGlobals();resetAdminInitGuards();return false;}
            dashboardCleanup=()=>{detachAdminGlobals();setAdminNavigate(null);dashboardCleanup=null;resetAdminInitGuards();};
            return true;
        } catch(error) {detachAdminGlobals();resetAdminInitGuards();throw error;}
    })();
    dashboardInitInFlight=task;
    try {return await task;} finally {if(dashboardInitInFlight===task) dashboardInitInFlight=null;}
}

export function cleanupAdminDashboard() {
    if (dashboardCleanup) {
        dashboardCleanup();
        dashboardCleanup = null;
    }
}
