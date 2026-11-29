/** Allow-list sanitizer. No scripts, event handlers, active SVG or untrusted embeds. */
const ALLOWED_TAGS = new Set([
  'p','br','div','span','strong','b','em','i','u','s','small','mark','sup','sub',
  'h1','h2','h3','h4','h5','h6','blockquote','pre','code','hr',
  'ul','ol','li','a','img','figure','figcaption','section','article','header','footer','aside','main','dl','dt','dd','caption','colgroup','col','details','summary',
  'table','thead','tbody','tfoot','tr','th','td',
]);
const DROP_SUBTREE = new Set([
  'script','style','iframe','object','embed','form','input','button','textarea',
  'select','option','svg','math','template','link','base','meta','noscript','video','audio',
]);
const SAFE_STYLE_PROPS = new Set([
  'color','background-color','text-align','font-size','font-weight','font-style',
  'text-decoration','line-height','letter-spacing','margin','margin-top','margin-right',
  'margin-bottom','margin-left','padding','padding-top','padding-right','padding-bottom',
  'padding-left','border','border-radius','border-color','border-width','border-style',
  'width','max-width','min-width','height','max-height','display','vertical-align',
  'gap','row-gap','column-gap','flex-direction','flex-wrap','justify-content','align-items',
  'grid-template-columns','box-sizing','overflow-wrap','word-break','list-style-type','object-fit',
]);
const SIZE_VALUE = /^(?:[0-9]+(?:\.[0-9]+)?(?:px|rem|em|%|vw|vh)?|auto)$/i;

export function isSafeContentUrl(raw, { image = false } = {}) {
  if (typeof raw !== 'string') return false;
  const value = raw.trim();
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith('//') || value.includes('\\')) return false;
  if (value.startsWith('#') || value.startsWith('/') && !value.startsWith('//')) return true;
  if (/^https?:\/\//i.test(value)) return true;
  if (!image && /^(mailto:|tel:)/i.test(value)) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('..') && !value.startsWith('\\');
}

function keepStyle(styleString, doc) {
  const element = doc.createElement('span');
  element.setAttribute('style', String(styleString || ''));
  const clean = [];
  for (const name of SAFE_STYLE_PROPS) {
    const value = element.style.getPropertyValue(name).trim();
    if (!value || /url\s*\(|expression|var\s*\(|\\|[;{}]/i.test(value)) continue;
    if (value.length > 120) continue;
    if (name.includes('width') || name.includes('height') || name.includes('padding') || name.includes('margin')) {
      if (!SIZE_VALUE.test(value) && !/^[0-9.]+(px|rem|em|%)\s+[0-9.]+(px|rem|em|%)$/i.test(value)) continue;
    }
    clean.push(`${name}: ${value}`);
  }
  return clean.join('; ');
}

function escapeHtml(text) {
  return String(text || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export function sanitizeHtml(html, { demoteH1=false } = {}) {
  const input = String(html ?? '');
  if (typeof DOMParser === 'undefined') return escapeHtml(input);
  const parsed = new DOMParser().parseFromString(input, 'text/html');
  const target = parsed.implementation.createHTMLDocument('safe');
  const root = target.createElement('div');
  const appendSafe = (node, parent) => {
    if (node.nodeType === 3) { parent.appendChild(target.createTextNode(node.textContent || '')); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (DROP_SUBTREE.has(tag)) return;
    if (!ALLOWED_TAGS.has(tag)) {
      Array.from(node.childNodes).forEach((child) => appendSafe(child, parent));
      return;
    }
    const el = target.createElement(demoteH1&&tag==='h1'?'h2':tag);
    for (const attr of Array.from(node.attributes)) {
      const key = attr.name.toLowerCase();
      const value = attr.value;
      if (key === 'class' && /^[a-z0-9 _:-]{1,256}$/i.test(value)) el.setAttribute('class', value);
      if (key === 'title' || key === 'alt') el.setAttribute(key, value.slice(0, 500));
      if ((key === 'href' && tag === 'a') || (key === 'src' && tag === 'img')) {
        if (isSafeContentUrl(value, { image: key === 'src' })) el.setAttribute(key, value.trim());
      }
      if (key === 'style') { const css = keepStyle(value, target); if (css) el.setAttribute('style', css); }
      if (['width','height','colspan','rowspan'].includes(key) && /^\d{1,4}$/.test(value)) el.setAttribute(key, value);
      if (key === 'loading' && tag === 'img' && ['lazy','eager'].includes(value)) el.setAttribute('loading', value);
    }
    if (tag === 'a') {
      if (!el.hasAttribute('href')) { Array.from(node.childNodes).forEach((child) => appendSafe(child, parent)); return; }
      const rel = new Set((node.getAttribute('rel') || '').toLowerCase().split(/\s+/).filter((v) => ['nofollow','sponsored','ugc'].includes(v)));
      rel.add('noopener'); rel.add('noreferrer');
      el.setAttribute('rel', Array.from(rel).join(' '));
      if (node.getAttribute('target') === '_blank') el.setAttribute('target', '_blank');
    }
    if (tag === 'img' && !el.hasAttribute('src')) return;
    Array.from(node.childNodes).forEach((child) => appendSafe(child, el));
    parent.appendChild(el);
  };
  Array.from(parsed.body.childNodes).forEach((node) => appendSafe(node, root));
  return root.innerHTML;
}
