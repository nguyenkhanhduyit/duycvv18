import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Prism from '../../admin/vendor/prism/prism-html.js';
import { openCloudinaryUpload } from '../../admin/services/adminCore.js';
import { sanitizeHtml, isSafeContentUrl } from '../../utils/sanitizeHtml.js';

const MODES = [['source', 'Nguồn HTML'], ['visual', 'Soạn thảo'], ['preview', 'Xem trước']];
const TOOLS = [
  ['bold', 'Đậm', 'B'], ['italic', 'Nghiêng', 'I'], ['underline', 'Gạch chân', 'U'],
  ['formatBlock', 'Tiêu đề H2', 'H2', 'h2'], ['formatBlock', 'Tiêu đề H3', 'H3', 'h3'],
  ['formatBlock', 'Đoạn văn', 'P', 'p'], ['insertUnorderedList', 'Danh sách', '• List'],
  ['insertOrderedList', 'Danh sách số', '1. List'], ['removeFormat', 'Xóa định dạng', 'Tx'],
  ['undo', 'Hoàn tác', '↶'], ['redo', 'Làm lại', '↷'],
];

export default function RichTextEditor({ value = '', onChange, placeholder = '', minHeight = 320, initialMode = 'visual', disabled = false }) {
  const id = useId();
  const editorRef = useRef(null);
  const sourceRef = useRef(null);
  const lineRef = useRef(null);
  const pendingSelection = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const lastVisual = useRef(null);
  const [mode, setMode] = useState(initialMode);
  const [device, setDevice] = useState('desktop');
  const html = String(value ?? '');
  const highlighted = useMemo(() => highlight && html.length <= 100000 ? Prism.highlight(html, Prism.languages.markup, 'markup') : '', [highlight,html]);
  const valueRef = useRef(html);
  valueRef.current = html;
  const mountedRef = useRef(true);
  useEffect(()=>{mountedRef.current=true;return ()=>{mountedRef.current=false;};},[]);
  const updateRef = useRef(onChange);
  updateRef.current = onChange;
  useEffect(() => {
    if (!expanded) return;
    const close = e => { if (e.key === 'Escape' && !document.getElementById('media-picker-modal')?.classList.contains('open')) setExpanded(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [expanded]);
  useLayoutEffect(() => {
    if (mode === 'source' && sourceRef.current && pendingSelection.current) {
      const [start,end] = pendingSelection.current;
      sourceRef.current.focus(); sourceRef.current.setSelectionRange(start,end);
      pendingSelection.current = null;
    }
  }, [html, mode]);
  function replaceSourceSelection(text, start, end) {
    const current = valueRef.current;
    const next = current.slice(0,start) + text + current.slice(end);
    pendingSelection.current = [start + text.length,start + text.length];
    updateRef.current?.(next);
  }
  function onSourceKey(e) {
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      // Keep standard keyboard focus navigation. Indentation is Ctrl+].
      return;
    }
    if (e.key === ']' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault(); replaceSourceSelection('  ', e.target.selectionStart,e.target.selectionEnd);
    }
  }
  function insertMedia(e) {
    if (disabled) return;
    const el = sourceRef.current;
    const start = el?.selectionStart ?? html.length, end = el?.selectionEnd ?? start;
    openCloudinaryUpload(e.currentTarget, 'blog-content-media', url => {
      if (!mountedRef.current || !isSafeContentUrl(url, {image:true})) return;
      const safe = String(url).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      const tag = `<img src="${safe}" alt="" loading="lazy">`;
      // In visual mode, append to source rather than losing the stored selection on opening the modal.
      const offset = mode === 'source' ? start : valueRef.current.length;
      replaceSourceSelection(tag, offset, mode === 'source' ? end : offset);
    }, { requireCrop:false });
  }

  // Only update the editable DOM when the parent supplied new content or the mode changed.
  // Do not round-trip raw source merely because the user opened visual/preview mode.
  useLayoutEffect(() => {
    if (mode !== 'visual' || !editorRef.current) return;
    if (lastVisual.current === html && editorRef.current.innerHTML === html) return;
    editorRef.current.innerHTML = sanitizeHtml(html);
    lastVisual.current = html;
  }, [html, mode]);

  function commitVisual() {
    const el = editorRef.current;
    if (!el) return;
    const next = el.innerHTML;
    lastVisual.current = next;
    onChange?.(next);
  }
  function exec(command, arg = null) {
    if (disabled || mode !== 'visual' || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, arg);
    commitVisual();
  }
  function insertUrl(image) {
    const url = window.prompt(image ? 'URL hình ảnh HTTPS:' : 'URL liên kết:', 'https://');
    if (!url) return;
    if (!isSafeContentUrl(url, { image })) return window.alert('Đường dẫn không hợp lệ.');
    exec(image ? 'insertImage' : 'createLink', url.trim());
  }
  function pasteVisual(e) {
    e.preventDefault();
    const rich = e.clipboardData?.getData('text/html');
    const plain = e.clipboardData?.getData('text/plain') || '';
    if (rich) exec('insertHTML', sanitizeHtml(rich));
    else exec('insertText', plain);
  }
  function changeMode(next) {
    if (mode === next) return;
    lastVisual.current = null;
    setMode(next);
  }
  return (
    <div className={`rich-text-editor rte-v2 rte-v3${expanded ? ' rte-expanded' : ''}`}>
      <div className="rte-modebar" role="group" aria-label="Chế độ soạn thảo">
        {MODES.map(([key, label]) => (
          <button key={key} type="button" className="rte-mode" aria-pressed={mode === key} onClick={() => changeMode(key)}>{label}</button>
        ))}
        <button type="button" className="rte-mode" disabled={disabled || mode === 'preview'} onClick={insertMedia}>+ Chèn media</button>
        <button type="button" className="rte-mode rte-expand" aria-pressed={expanded} onClick={() => setExpanded(v=>!v)}>{expanded ? 'Thu nhỏ (Esc)' : 'Toàn màn hình'}</button>
      </div>
      {mode === 'source' && <>
        <p className="rte-help">Dán HTML trực tiếp. Mã nguồn được giữ nguyên khi chuyển sang xem trước. Script, thẻ style và nội dung nhúng không an toàn không được render.</p>
        <div className="rte-source-tools"><button type="button" className="rte-mode" aria-pressed={highlight} onClick={()=>setHighlight(v=>!v)}>{highlight ? 'Ẩn tô màu cú pháp' : 'Xem mã tô màu'}</button>{highlight && html.length>100000 && <span>Đoạn mã lớn: tắt tô màu để giữ tốc độ nhập liệu.</span>}</div>
        <div className="rte-code-shell" style={{height:minHeight}}>
          <pre className="rte-lines" ref={lineRef} aria-hidden="true">{html.split('\n').map((_,i)=>i+1).join('\n')}</pre>
          <textarea id={id} ref={sourceRef} className="rte-source" aria-label="Mã nguồn HTML" value={html} disabled={disabled} onChange={(e) => onChange?.(e.target.value)} onKeyDown={onSourceKey} onScroll={e=>{if(lineRef.current) lineRef.current.scrollTop=e.currentTarget.scrollTop;}} placeholder={placeholder || 'Dán HTML tại đây...'} style={{height:minHeight,minHeight}} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off" />
        </div>
        {highlight && html.length<=100000 && <pre className="rte-syntax-preview" aria-label="Mã HTML được tô màu, chỉ xem" dangerouslySetInnerHTML={{__html:highlighted}} />}
      </>}
      {mode === 'visual' && <>
        <div className="rte-toolbar" role="toolbar" aria-label="Định dạng văn bản">
          {TOOLS.map(([command, label, text, arg]) => <button key={label} type="button" className="rte-btn" disabled={disabled} title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={() => exec(command, arg)}>{text}</button>)}
          <button type="button" className="rte-btn" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => insertUrl(false)}>Link</button>
          <button type="button" className="rte-btn" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => insertUrl(true)}>Ảnh</button>
        </div>
        <p className="rte-help">Khi sửa trực quan, HTML sẽ được chuẩn hóa theo định dạng an toàn. Muốn giữ nguyên mã tùy chỉnh, hãy sửa ở chế độ Mã HTML.</p>
        <div ref={editorRef} className="rte-surface" role="textbox" aria-multiline="true" aria-label="Nội dung trực quan" contentEditable={!disabled} suppressContentEditableWarning data-placeholder={placeholder} style={{ minHeight }} onInput={commitVisual} onPaste={pasteVisual} onDrop={(e) => e.preventDefault()} />
      </>}
      {mode === 'preview' && <>
        <div className="rte-preview-controls" role="group" aria-label="Kích thước xem trước">
          <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
          <button type="button" aria-pressed={device === 'tablet'} onClick={() => setDevice('tablet')}>Tablet</button>
          <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button>
        </div>
        <p className="rte-help">Xem trước nội dung đã lọc an toàn; không phải bản sao hoàn chỉnh giao diện website.</p>
        <div className={`rte-preview${device === 'mobile' ? ' rte-preview--mobile' : device === 'tablet' ? ' rte-preview--tablet' : ''}`} style={{ minHeight }}><div className="rte-preview-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} /></div>
      </>}
      <div className="rte-status"><span>HTML · {html.split('\n').length} dòng · {Array.from(html).length.toLocaleString('vi-VN')} ký tự</span><span>{mode === 'source' ? 'Ctrl+] chèn 2 dấu cách' : 'Mã HTML được lưu theo nội dung biểu mẫu'}</span></div>
    </div>
  );
}
