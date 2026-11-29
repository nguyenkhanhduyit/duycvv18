/**
 * Media Picker — chọn ảnh từ thư viện website, upload nhiều ảnh Cloudinary, crop khung.
 */

import { syncImagePreview } from './adminImagePreview.js';

const TARGET_PRESETS = {
  'admin-avatar': { aspectRatio: 1, cropLabel: '1:1' },
  'blog-post-image': { aspectRatio: 380 / 217, cropLabel: '380 × 217' },
  'hero-profile-image': { aspectRatio: 1, cropLabel: '1:1' },
  'portfolio-image': { aspectRatio: 16 / 9, cropLabel: '16:9' },
  'testimonial-avatar': { aspectRatio: 1, cropLabel: '1:1' },
  'seo-og-image': { aspectRatio: 1200 / 630, cropLabel: '1200 × 630' },
  'seopage-blog-og-image': { aspectRatio: 1200 / 630, cropLabel: '1200 × 630' },
  'widget-popup-image': { aspectRatio: 16 / 9, cropLabel: '16:9' },
};

let hooks = {};

export function initMediaPicker(h) {
  hooks = { ...hooks, ...h };
}

function getPreset(target) {
  return TARGET_PRESETS[target] || { aspectRatio: 16 / 9, cropLabel: '16:9' };
}

function resolveTargetInput(buttonEl, target) {
  if (target === 'portfolio-image') {
    return buttonEl?.closest('.editable-item')?.querySelector('.portfolio-image');
  }
  if (target === 'testimonial-avatar') {
    return buttonEl?.closest('.editable-item')?.querySelector('.testimonial-avatar');
  }
  if (typeof target === 'string' && target) {
    return document.getElementById(target);
  }
  return null;
}

function thumbUrl(url, width = 280) {
  if (!url) return url;
  if (url.includes('cloudinary.com') || url.includes('res.cloudinary.com')) {
    const parts = url.split('/upload/');
    if (parts.length === 2) {
      const base = stripCloudinaryTransforms(url);
      const baseParts = base.split('/upload/');
      if (baseParts.length === 2) {
        return `${baseParts[0]}/upload/w_${width},h_${width},c_fill,f_auto,q_auto/${baseParts[1]}`;
      }
    }
  }
  return url;
}

function stripCloudinaryTransforms(url) {
  if (!url?.includes('/upload/')) return url;
  const [prefix, rest] = url.split('/upload/');
  const segments = rest.split('/');
  const versionIdx = segments.findIndex((s) => /^v\d+$/.test(s));
  if (versionIdx === -1) return url;
  return `${prefix}/upload/${segments.slice(versionIdx).join('/')}`;
}

function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `${window.location.protocol}${trimmed}`;
  if (trimmed.startsWith('/')) return `${window.location.origin}${trimmed}`;
  return `${window.location.origin}/${trimmed.replace(/^\.\//, '')}`;
}

function isImageUrl(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (lower.startsWith('data:image/')) return true;
  if (/\.(jpg|jpeg|png|gif|webp|svg|avif|bmp)(\?|#|$)/i.test(lower)) return true;
  if (lower.includes('cloudinary.com') || lower.includes('res.cloudinary.com')) return true;
  if (lower.startsWith('/img/')) return true;
  return /^https?:\/\//i.test(lower);
}

function extractImagesFromHtml(html) {
  if (!html || typeof html !== 'string') return [];
  const found = [];
  const re = /<img[^>]+src=["']([^"']+)["']/gi;
  let match = re.exec(html);
  while (match) {
    if (isImageUrl(match[1])) found.push(match[1]);
    match = re.exec(html);
  }
  return found;
}

function buildCroppedUrl(originalUrl, crop, naturalW, naturalH) {
  if (!originalUrl?.includes('cloudinary.com')) return originalUrl;
  const base = stripCloudinaryTransforms(originalUrl);
  const parts = base.split('/upload/');
  if (parts.length !== 2) return originalUrl;
  const x = Math.max(0, Math.min(Math.round(crop.x), naturalW - 1));
  const y = Math.max(0, Math.min(Math.round(crop.y), naturalH - 1));
  const w = Math.max(1, Math.min(Math.round(crop.w), naturalW - x));
  const h = Math.max(1, Math.min(Math.round(crop.h), naturalH - y));
  return `${parts[0]}/upload/c_crop,x_${x},y_${y},w_${w},h_${h}/${parts[1]}`;
}

function collectWebsiteImages(data) {
  const map = new Map();

  const add = (url, source, meta = {}) => {
    if (!url || typeof url !== 'string') return;
    const trimmed = url.trim();
    if (!trimmed || !isImageUrl(trimmed)) return;
    const key = stripCloudinaryTransforms(trimmed) || trimmed;
    const existing = map.get(key);
    if (existing) {
      if (!existing.sources.includes(source)) existing.sources.push(source);
      return;
    }
    map.set(key, {
      url: trimmed,
      displayUrl: resolveImageUrl(trimmed),
      sources: [source],
      publicId: meta.publicId || '',
      createdAt: meta.createdAt || '',
      resourceType: meta.resourceType || 'image',
    });
  };

  (data.mediaLibrary || []).forEach((item) => {
    if (item?.url) add(item.url, 'Thư viện', item);
  });

  add(data.hero?.profile?.image, 'Hero');
  add(data.seo?.ogImage, 'SEO OG');
  add(data.seo?.schema?.image, 'SEO Schema');

  (data.portfolio?.items || []).forEach((p, i) => add(p?.image, `Dự án ${i + 1}`));
  (data.testimonials?.items || []).forEach((t, i) => add(t?.avatar, `Đánh giá ${i + 1}`));

  (data.blog?.posts || []).forEach((p) => {
    add(p?.image, `Blog: ${p.title || p.slug || 'bài viết'}`);
    extractImagesFromHtml(p?.content).forEach((src, i) => add(src, `Blog nội dung: ${p.title || p.slug || i + 1}`));
  });

  add(data.widgets?.popup?.image, 'Popup');

  const items = [...map.values()];
  items.sort((a, b) => {
    const aLib = a.sources.includes('Thư viện') ? 1 : 0;
    const bLib = b.sources.includes('Thư viện') ? 1 : 0;
    if (aLib !== bLib) return bLib - aLib;
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });
  return items.filter(item => !['audio','video'].includes(item.resourceType) && !/\.(mp4|webm|mov|mp3|wav)([?#]|$)/i.test(item.url));
}

async function addToMediaLibrary(uploadResult) {
  const original = await hooks.loadWebsiteData(true,{strict:true});
  const data = {...original,mediaLibrary:[...(original.mediaLibrary || [])]};
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url: uploadResult.secure_url,
    publicId: uploadResult.public_id || '',
    createdAt: uploadResult.created_at || new Date().toISOString(),
    resourceType: uploadResult.resource_type === 'video' ? 'video' : 'image',
    format: uploadResult.format || '',
    width: uploadResult.width || null, height: uploadResult.height || null, bytes: uploadResult.bytes || null, originalFilename:uploadResult.original_filename || '',
  };
  const exists = data.mediaLibrary.some((m) => m.url === entry.url);
  if (!exists) {
    data.mediaLibrary.unshift(entry);
    const saved = await hooks.saveWebsiteData(data);
    if (!saved?.success) {
      throw new Error(saved.message || saved.error || 'Không thể lưu tài nguyên vào thư viện website.');
    }
  }
  if (typeof hooks.renderMediaLibrary === 'function') {
    hooks.renderMediaLibrary(data.mediaLibrary);
  }
  return entry;
}

async function uploadFileToCloudinary(file, signConfig) {
  const isVideo = file.type.startsWith('video/');
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signConfig.apiKey);
  formData.append('timestamp', signConfig.timestamp);
  if (signConfig.uploadPreset) formData.append('upload_preset', signConfig.uploadPreset);
  formData.append('signature', signConfig.signature);

  const endpoint = isVideo ? 'video' : 'image';
  const response = await fetch(`https://api.cloudinary.com/v1_1/${signConfig.cloudName}/${endpoint}/upload`, {
    method: 'POST',
    body: formData,
  });
  const result = await response.json();
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || 'Upload thất bại');
  }
  result.resource_type = isVideo ? 'video' : 'image';
  return result;
}

async function syncDiscoveredCloudinaryToLibrary(data) {
  if (!data || !hooks.saveWebsiteData) return data;
  const discovered = collectWebsiteImages(data);
  if (!Array.isArray(data.mediaLibrary)) data.mediaLibrary = [];

  const known = new Set(
    data.mediaLibrary.map((m) => stripCloudinaryTransforms(m.url || '') || m.url).filter(Boolean)
  );

  let changed = false;
  discovered.forEach((item) => {
    if (!item.url?.includes('cloudinary.com')) return;
    const key = stripCloudinaryTransforms(item.url) || item.url;
    if (known.has(key)) return;
    known.add(key);
    data.mediaLibrary.unshift({
      id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url: item.url,
      publicId: item.publicId || '',
      createdAt: item.createdAt || new Date().toISOString(),
      resourceType: 'image',
    });
    changed = true;
  });

  if (changed) {
    const saved = await hooks.saveWebsiteData(data);
    if (saved?.success === false || saved?.ok === false) {
      throw new Error(saved.message || saved.error || 'Không thể đồng bộ thư viện Cloudinary vào cơ sở dữ liệu.');
    }
    hooks.renderMediaLibrary?.(data.mediaLibrary);
  }
  return data;
}

function ensureModal() {
  let modal = document.getElementById('media-picker-modal');
  if (modal && !modal.querySelector('#media-crop-handle')) {
    modal.remove();
    modal = null;
  }
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'media-picker-modal';
  modal.className = 'media-picker-modal';
  modal.innerHTML = `
    <div class="media-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="media-picker-title">
      <div class="media-picker-header">
        <h3 id="media-picker-title">Thư viện ảnh website</h3>
        <button type="button" class="media-picker-close" aria-label="Đóng"><i class="fas fa-times"></i></button>
      </div>
      <div class="media-picker-tabs">
        <button type="button" class="media-picker-tab active" data-tab="library"><i class="fas fa-images"></i> Thư viện</button>
        <button type="button" class="media-picker-tab" data-tab="upload"><i class="fas fa-cloud-upload-alt"></i> Tải lên</button>
      </div>
      <div class="media-picker-body">
        <div class="media-picker-panel active" data-panel="library">
          <p class="media-picker-hint">Chọn ảnh đã có trên website hoặc vừa upload lên Cloudinary.</p>
          <div class="media-picker-grid" id="media-picker-grid"></div>
        </div>
        <div class="media-picker-panel" data-panel="upload">
          <div class="media-picker-dropzone" id="media-picker-dropzone">
            <i class="fas fa-cloud-upload-alt"></i>
            <p>Kéo thả nhiều ảnh vào đây hoặc bấm để chọn</p>
            <span class="media-picker-dropzone-note">Upload lên Cloudinary — không chọn trực tiếp từ máy ở form khác</span>
            <input type="file" id="media-picker-file-input" accept="image/*,video/*" multiple hidden />
          </div>
          <div class="media-picker-upload-status" id="media-picker-upload-status"></div>
        </div>
        <div class="media-picker-panel" data-panel="crop">
          <p class="media-picker-hint" id="media-picker-crop-hint">Kéo khung để chọn vùng ảnh phù hợp.</p>
          <div class="media-crop-stage" id="media-crop-stage">
            <img id="media-crop-image" alt="Crop preview" draggable="false" />
            <div class="media-crop-frame" id="media-crop-frame">
              <span class="media-crop-frame-label" id="media-crop-frame-label"></span>
              <span class="media-crop-handle" id="media-crop-handle" title="Kéo để đổi kích thước khung"></span>
            </div>
          </div>
          <div class="media-crop-actions">
            <button type="button" class="btn-add media-crop-back"><i class="fas fa-arrow-left"></i> Chọn ảnh khác</button>
            <button type="button" class="btn-save media-crop-confirm"><i class="fas fa-check"></i> Dùng ảnh này</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector('.media-picker-close').onclick = () => closeModal();
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  modal.querySelectorAll('.media-picker-tab').forEach((tab) => {
    tab.onclick = () => switchTab(tab.dataset.tab);
  });

  const dropzone = modal.querySelector('#media-picker-dropzone');
  const fileInput = modal.querySelector('#media-picker-file-input');
  dropzone.onclick = () => fileInput.click();
  dropzone.ondragover = (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  };
  dropzone.ondragleave = () => dropzone.classList.remove('dragover');
  dropzone.ondrop = (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer?.files?.length) handleMultiUpload([...e.dataTransfer.files]);
  };
  fileInput.onchange = () => {
    if (fileInput.files?.length) handleMultiUpload([...fileInput.files]);
    fileInput.value = '';
  };

  modal.querySelector('.media-crop-back').onclick = async () => {
    modal.querySelectorAll('.media-picker-tab').forEach((t) => {
      t.style.display = '';
    });
    switchTab('library');
    await renderLibraryGrid();
  };
  return modal;
}

let activePickerState = null;

function closeModal() {
  if(uploading){hooks.showNotification?.('Đang tải file. Vui lòng chờ hoàn tất.','warning');return;}
  const modal = document.getElementById('media-picker-modal');
  if (modal) modal.classList.remove('open');
  activePickerState = null;
}

function switchTab(tab) {
  const modal = document.getElementById('media-picker-modal');
  if (!modal) return;
  if (tab !== 'crop') {
    modal.querySelectorAll('.media-picker-tab').forEach((t) => {
      t.style.display = '';
      t.classList.toggle('active', t.dataset.tab === tab);
    });
  }
  modal.querySelectorAll('.media-picker-panel').forEach((p) => {
    p.classList.toggle('active', p.dataset.panel === tab);
  });
}

async function renderLibraryGrid() {
  const grid = document.getElementById('media-picker-grid');
  if (!grid) return;
  grid.innerHTML = '<p class="media-picker-empty"><i class="fas fa-spinner fa-spin"></i> Đang tải thư viện ảnh...</p>';

  let data;
  try {
    data = await hooks.loadWebsiteData(true, { strict: true });
  } catch (e) {
    console.error(e);
    grid.innerHTML = '<p class="media-picker-empty">Không tải được dữ liệu website.</p>';
    return;
  }

  const items = collectWebsiteImages(data);

  if (!items.length) {
    grid.innerHTML =
      '<p class="media-picker-empty">Chưa có ảnh trên website. Vào tab <strong>Tải lên</strong> để thêm ảnh Cloudinary.</p>';
    return;
  }

  grid.replaceChildren();
  for(const item of items) {
    const btn=document.createElement('button');btn.type='button';btn.className='media-picker-item';
    const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=thumbUrl(item.url,240) || item.displayUrl || resolveImageUrl(item.url);
    const fallback=item.displayUrl || resolveImageUrl(item.url);
    img.addEventListener('error',()=>{if(img.src!==fallback)img.src=fallback;else img.remove();},{once:true});
    const caption=document.createElement('span');caption.className='media-picker-item-source';caption.textContent=(item.sources || []).slice(0,2).join(', ');
    btn.append(img,caption);btn.onclick=()=>startCrop(item.url);grid.append(btn);
  }
}

function filterUploadFiles(files) {
  const kind = activePickerState?.uploadKind || 'image';
  const allowed = files.filter((f) => {
    if (kind === 'video') return ['video/mp4','video/webm','video/quicktime'].includes(f.type) && f.size<=100*1024*1024;
    return ['image/jpeg','image/png','image/webp','image/gif'].includes(f.type) && f.size<=15*1024*1024;
  });
  return allowed;
}

let uploading = false;
async function handleMultiUpload(files) {
  if(uploading){hooks.showNotification?.('Đang tải file. Vui lòng chờ thao tác hiện tại kết thúc.','warning');return;}
  uploading=true;
  try {
  const mediaFiles = filterUploadFiles(files);
  const kind = activePickerState?.uploadKind || 'image';
  if (!mediaFiles.length) {
    hooks.showNotification?.(
      kind === 'video' ? 'Chỉ chấp nhận file video (MP4, WebM…).' : 'Chỉ chấp nhận file ảnh (JPG, PNG, WebP…).',
      'warning'
    );
    return;
  }

  const statusEl = document.getElementById('media-picker-upload-status');
  const signConfig = await hooks.getCloudinaryConfig?.();
  if (!signConfig) return;

  statusEl.innerHTML = `<p><i class="fas fa-spinner fa-spin"></i> Đang upload ${mediaFiles.length} file...</p>`;
  let ok = 0;
  const errors = [];

  for (let i = 0; i < mediaFiles.length; i++) {
    statusEl.textContent = `Upload ${i + 1}/${mediaFiles.length}: ${mediaFiles[i].name}`;
    try {
      const result = await uploadFileToCloudinary(mediaFiles[i], signConfig);
      await addToMediaLibrary(result);
      ok++;
    } catch (e) {
      errors.push(mediaFiles[i].name);
      console.error(e);
    }
  }

  if (ok) {
    hooks.showNotification?.(`Đã upload ${ok} file vào thư viện.`, 'success');
    await renderLibraryGrid();
    switchTab('library');
  }
  statusEl.textContent=errors.length ? `Thành công ${ok}, lỗi: ${errors.join(', ')}` : ok ? `Đã thêm ${ok} file vào thư viện.` : '';
  } finally {uploading=false;}
}

function startCrop(imageUrl) {
  if (!activePickerState || !imageUrl) return;
  const { aspectRatio, cropLabel, requireCrop } = activePickerState;

  if (!requireCrop) {
    finishPick(imageUrl);
    return;
  }

  switchTab('crop');
  const modal = document.getElementById('media-picker-modal');
  modal.querySelectorAll('.media-picker-tab').forEach((t) => {
    t.style.display = 'none';
  });

  const hint = document.getElementById('media-picker-crop-hint');
  const frameLabel = document.getElementById('media-crop-frame-label');
  const displayUrl = resolveImageUrl(imageUrl);
  const isCloudinary = imageUrl.includes('cloudinary.com');

  hint.textContent = isCloudinary
    ? `Kéo / resize khung ${cropLabel} để chọn vùng ảnh hiển thị.`
    : `Kéo khung ${cropLabel} để căn vùng hiển thị (ảnh local sẽ giữ URL gốc).`;
  frameLabel.textContent = cropLabel;

  const img = document.getElementById('media-crop-image');
  const stage = document.getElementById('media-crop-stage');
  const frame = document.getElementById('media-crop-frame');
  const handle = document.getElementById('media-crop-handle');

  const confirmBtn = modal.querySelector('.media-crop-confirm');
  confirmBtn.onclick = () => {
    const crop = frame._cropData;
    if (!crop || !isCloudinary) {
      finishPick(imageUrl);
      return;
    }
    const url = buildCroppedUrl(imageUrl, crop.natural, crop.naturalW, crop.naturalH);
    finishPick(url);
  };

  const runInit = () => {
    if (!img.naturalWidth || !stage.clientWidth) {
      requestAnimationFrame(runInit);
      return;
    }
    initCropDrag(stage, img, frame, handle, aspectRatio, imageUrl);
  };

  img.onload = runInit;
  img.onerror = () => {
    hint.textContent = 'Không tải được ảnh để chỉnh sửa. Thử chọn ảnh khác.';
  };
  img.src = '';
  img.src = displayUrl || imageUrl;
  if (img.complete && img.naturalWidth) runInit();
  else requestAnimationFrame(() => requestAnimationFrame(runInit));
}

function initCropDrag(stage, img, frame, handle, aspectRatio, imageUrl) {
  const naturalW = img.naturalWidth;
  const naturalH = img.naturalHeight;
  const padding = 16;
  const maxW = Math.max(stage.clientWidth - padding * 2, 200);
  const maxH = Math.max(stage.clientHeight - padding * 2, 200);
  const scale = Math.min(maxW / naturalW, maxH / naturalH, 1);
  const displayW = naturalW * scale;
  const displayH = naturalH * scale;

  img.style.width = `${displayW}px`;
  img.style.height = `${displayH}px`;
  img.style.left = `${(stage.clientWidth - displayW) / 2}px`;
  img.style.top = `${(stage.clientHeight - displayH) / 2}px`;

  const imgLeft = (stage.clientWidth - displayW) / 2;
  const imgTop = (stage.clientHeight - displayH) / 2;

  const minFrameW = Math.min(displayW * 0.35, displayW);
  let frameW = Math.min(displayW * 0.85, displayH * aspectRatio * 0.85);
  let frameH = frameW / aspectRatio;
  if (frameH > displayH * 0.85) {
    frameH = displayH * 0.85;
    frameW = frameH * aspectRatio;
  }
  frameW = Math.max(frameW, minFrameW);
  frameH = frameW / aspectRatio;

  let fx = imgLeft + (displayW - frameW) / 2;
  let fy = imgTop + (displayH - frameH) / 2;

  const clampFrame = () => {
    frameW = Math.max(minFrameW, Math.min(frameW, displayW));
    frameH = frameW / aspectRatio;
    if (frameH > displayH) {
      frameH = displayH;
      frameW = frameH * aspectRatio;
    }
    fx = Math.max(imgLeft, Math.min(imgLeft + displayW - frameW, fx));
    fy = Math.max(imgTop, Math.min(imgTop + displayH - frameH, fy));
  };

  const updateFrame = () => {
    clampFrame();
    frame.style.width = `${frameW}px`;
    frame.style.height = `${frameH}px`;
    frame.style.left = `${fx}px`;
    frame.style.top = `${fy}px`;
    frame.style.display = 'block';
    const scaleX = naturalW / displayW;
    const scaleY = naturalH / displayH;
    frame._cropData = {
      naturalW,
      naturalH,
      natural: {
        x: (fx - imgLeft) * scaleX,
        y: (fy - imgTop) * scaleY,
        w: frameW * scaleX,
        h: frameH * scaleY,
      },
    };
  };

  updateFrame();

  let dragMode = null;
  let startX = 0;
  let startY = 0;
  let startFx = 0;
  let startFy = 0;
  let startFrameW = 0;

  const onPointerDown = (e, mode) => {
    dragMode = mode;
    startX = e.clientX;
    startY = e.clientY;
    startFx = fx;
    startFy = fy;
    startFrameW = frameW;
    (mode === 'resize' ? handle : frame).setPointerCapture(e.pointerId);
    e.preventDefault();
    e.stopPropagation();
  };

  const onPointerMove = (e) => {
    if (!dragMode) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (dragMode === 'move') {
      fx = startFx + dx;
      fy = startFy + dy;
    } else if (dragMode === 'resize') {
      const delta = Math.max(dx, dy / aspectRatio);
      frameW = startFrameW + delta;
    }
    updateFrame();
  };

  const onPointerUp = (e) => {
    dragMode = null;
    try {
      frame.releasePointerCapture(e.pointerId);
      handle.releasePointerCapture(e.pointerId);
    } catch (_) {
      /* ignore */
    }
  };

  frame.onpointerdown = (e) => {
    if (e.target === handle) return;
    onPointerDown(e, 'move');
  };
  frame.onpointermove = onPointerMove;
  frame.onpointerup = onPointerUp;
  frame.onpointercancel = onPointerUp;

  if (handle) {
    handle.onpointerdown = (e) => onPointerDown(e, 'resize');
    handle.onpointermove = onPointerMove;
    handle.onpointerup = onPointerUp;
    handle.onpointercancel = onPointerUp;
  }

  frame._imageUrl = imageUrl;
}

function finishPick(url) {
  const state = activePickerState;
  if (!state) return;

  if (state.targetInput) {
    state.targetInput.value = url;
    syncImagePreview(state.targetInput);
    state.targetInput.dispatchEvent(new Event('input', { bubbles: true }));
    state.targetInput.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (typeof state.onSelect === 'function') state.onSelect(url);

  hooks.showNotification?.('Đã chọn ảnh từ thư viện.', 'success');
  closeModal();
}

/**
 * @param {Object} options
 * @param {HTMLElement} [options.buttonEl]
 * @param {string} [options.target] - input id or special target key
 * @param {function} [options.onSelect]
 * @param {number} [options.aspectRatio]
 * @param {string} [options.cropLabel]
 * @param {'pick'|'upload'} [options.mode]
 */
export async function openMediaPicker(options = {}) {
  if (!hooks.loadWebsiteData) {
    console.error('mediaPicker chưa được init');
    return;
  }

  const {
    buttonEl,
    target,
    onSelect,
    aspectRatio: customRatio,
    cropLabel: customLabel,
    mode = 'pick',
    uploadKind = 'image',
    requireCrop = true,
  } = options;

  const preset = getPreset(target);
  const targetInput = mode === 'pick' ? resolveTargetInput(buttonEl, target) : null;

  if (mode === 'pick' && !targetInput && !onSelect) {
    alert('Không tìm thấy ô nhập ảnh để gán.');
    return;
  }

  ensureModal();
  const modal = document.getElementById('media-picker-modal');
  activePickerState = {
    targetInput,
    onSelect,
    aspectRatio: customRatio ?? preset.aspectRatio,
    cropLabel: customLabel ?? preset.cropLabel,
    requireCrop: mode === 'pick' && requireCrop,
    uploadKind: uploadKind === 'video' ? 'video' : 'image',
  };

  const fileInput = modal.querySelector('#media-picker-file-input');
  if (fileInput) {
    fileInput.accept =
      activePickerState.uploadKind === 'video'
        ? 'video/mp4,video/webm,video/quicktime'
        : 'image/jpeg,image/png,image/webp,image/gif';
  }

  const dropzoneNote = modal.querySelector('.media-picker-dropzone-note');
  if (dropzoneNote) {
    dropzoneNote.textContent =
      activePickerState.uploadKind === 'video'
        ? 'Chỉ upload video (MP4, WebM) lên Cloudinary'
        : 'Chỉ upload ảnh (JPG, PNG, WebP) lên Cloudinary';
  }

  const title = document.getElementById('media-picker-title');
  title.textContent =
    mode === 'upload'
      ? activePickerState.uploadKind === 'video'
        ? 'Tải video lên thư viện'
        : 'Tải ảnh lên thư viện'
      : activePickerState.requireCrop ? `Chọn ảnh — khung ${activePickerState.cropLabel}` : 'Chọn ảnh chèn vào nội dung';

  modal.classList.add('open');
  document.getElementById('media-picker-upload-status').innerHTML = '';

  if (mode === 'upload') {
    switchTab('upload');
    modal.querySelector('.media-picker-tab[data-tab="library"]').style.display = '';
    modal.querySelector('.media-picker-tab[data-tab="upload"]').classList.add('active');
    modal.querySelector('.media-picker-tab[data-tab="library"]').classList.remove('active');
  } else {
    switchTab('library');
    await renderLibraryGrid();
  }
}

export function openMediaLibraryUpload() {
  return openMediaPicker({ mode: 'upload' });
}
