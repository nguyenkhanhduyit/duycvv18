/** Khung xem trước ảnh cho các ô chọn ảnh trong admin */

export function resolveAdminImageUrl(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('./')) return trimmed.slice(1);
  if (trimmed.startsWith('/')) return trimmed;
  return `/${trimmed}`;
}

function getVariantKey(input) {
  if (input.id === 'seopage-blog-og-image') return 'seo-og-image';
  if (input.id) return input.id;
  if (input.classList.contains('portfolio-image')) return 'portfolio-image';
  if (input.classList.contains('testimonial-avatar')) return 'testimonial-avatar';
  return 'default';
}

export function syncImagePreview(input) {
  if (!input) return;

  const field = input.closest('.admin-image-field');
  if (!field) return;

  const img = field.querySelector('.admin-image-preview__img');
  const placeholder = field.querySelector('.admin-image-preview__placeholder');
  if (!img || !placeholder) return;

  const url = resolveAdminImageUrl(input.value);

  const showPlaceholder = () => {
    img.hidden = true;
    img.removeAttribute('src');
    placeholder.hidden = false;
    field.classList.remove('has-image');
  };

  if (!url) {
    showPlaceholder();
    return;
  }

  img.onload = () => {
    img.hidden = false;
    placeholder.hidden = true;
    field.classList.add('has-image');
  };
  img.onerror = showPlaceholder;
  img.src = url;
}

function isPreviewableMediaInput(input) {
  return (
    input?.classList?.contains('media-url-readonly') || input?.classList?.contains('admin-media-url')
  );
}

export function buildAdminMediaFieldHtml({
  variant,
  inputClass,
  value = '',
  placeholder = 'https://...',
  uploadTarget,
  buttonLabel = 'Chọn từ thư viện',
}) {
  const safeValue = String(value || '').replace(/"/g, '&quot;');
  return `
    <div class="admin-image-field admin-image-field--${variant}">
      <div class="admin-image-preview">
        <img class="admin-image-preview__img" alt="" hidden />
        <div class="admin-image-preview__placeholder">
          <i class="fas fa-image" aria-hidden="true"></i>
          <span>Chưa có ảnh</span>
        </div>
      </div>
      <div class="admin-image-field__controls">
        <input type="text" class="${inputClass} admin-media-url" data-preview-enhanced="1" value="${safeValue}" placeholder="${placeholder}">
        <button type="button" class="btn-add btn-cloudinary" onclick="openCloudinaryUpload(this, '${uploadTarget}')">
          <i class="fas fa-images"></i> ${buttonLabel}
        </button>
      </div>
    </div>
  `;
}

export function bindAdminMediaFields(root = document) {
  const scope = root?.querySelectorAll ? root : document;
  scope.querySelectorAll('input.admin-media-url[data-preview-enhanced="1"]').forEach((input) => {
    if (input.dataset.previewBound === '1') {
      syncImagePreview(input);
      return;
    }
    input.dataset.previewBound = '1';
    input.addEventListener('input', () => syncImagePreview(input));
    input.addEventListener('change', () => syncImagePreview(input));
    syncImagePreview(input);
  });
}

export function enhanceImageField(input) {
  if (!isPreviewableMediaInput(input)) return;

  if (input.closest('.admin-image-field')) {
    bindAdminMediaFields(input.closest('.form-group') || input.parentElement);
    return;
  }

  if (input.dataset.previewEnhanced === '1') {
    syncImagePreview(input);
    return;
  }

  const formGroup = input.closest('.form-group');
  if (!formGroup) return;

  input.dataset.previewEnhanced = '1';

  const pickButton =
    input.nextElementSibling?.classList?.contains('btn-cloudinary') ||
    input.nextElementSibling?.classList?.contains('btn-add')
      ? input.nextElementSibling
      : null;

  const field = document.createElement('div');
  field.className = `admin-image-field admin-image-field--${getVariantKey(input)}`;

  const preview = document.createElement('div');
  preview.className = 'admin-image-preview';
  preview.innerHTML = `
    <img class="admin-image-preview__img" alt="" hidden />
    <div class="admin-image-preview__placeholder">
      <i class="fas fa-image" aria-hidden="true"></i>
      <span>Chưa có ảnh</span>
    </div>
  `;

  const controls = document.createElement('div');
  controls.className = 'admin-image-field__controls';

  input.remove();
  if (pickButton) pickButton.remove();

  controls.appendChild(input);
  if (pickButton) controls.appendChild(pickButton);

  field.appendChild(preview);
  field.appendChild(controls);

  const label = formGroup.querySelector('label');
  if (label) {
    label.insertAdjacentElement('afterend', field);
  } else {
    formGroup.prepend(field);
  }

  input.addEventListener('input', () => syncImagePreview(input));
  input.addEventListener('change', () => syncImagePreview(input));
  syncImagePreview(input);
}

export function initAdminImagePreviews(root = document) {
  const scope = root?.querySelectorAll ? root : document;
  bindAdminMediaFields(scope);
  scope.querySelectorAll('input.media-url-readonly, input.admin-media-url').forEach(enhanceImageField);
}
