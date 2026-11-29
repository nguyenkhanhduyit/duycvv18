const DEVICES = ['desktop', 'mobile', 'social'];

let previewDevice = 'desktop';
let tabsBound = false;

export function getOnpagePreviewDevice() {
  return previewDevice;
}

export function setOnpagePreviewDevice(device) {
  if (!DEVICES.includes(device)) return;
  previewDevice = device;

  document
    .querySelectorAll('.onpage-home-device-tabs [data-device], .onpage-blog-device-tabs [data-device]')
    .forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.device === device);
    });

  DEVICES.forEach((key) => {
    const homePanel = document.getElementById(`home-preview-${key}`);
    const blogPanel = document.getElementById(`blog-preview-${key}`);
    if (homePanel) homePanel.hidden = key !== device;
    if (blogPanel) blogPanel.hidden = key !== device;
  });
}

export function bindOnpagePreviewDeviceTabs() {
  if (tabsBound) return;
  tabsBound = true;

  document
    .querySelectorAll('.onpage-home-device-tabs [data-device], .onpage-blog-device-tabs [data-device]')
    .forEach((btn) => {
      btn.addEventListener('click', () => setOnpagePreviewDevice(btn.dataset.device));
    });

  setOnpagePreviewDevice(previewDevice);
}
