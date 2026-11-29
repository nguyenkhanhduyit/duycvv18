/** Shared controlled search for the admin language catalogue and public menu. */
export default function LanguageSearch({value,onChange,placeholder='Tìm ngôn ngữ…',label='Tìm ngôn ngữ',inputRef}){
 return <div className="language-search-field">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4" strokeLinecap="round"/></svg>
  <input ref={inputRef} type="search" autoComplete="off" spellCheck={false} aria-label={label} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/>
  {value&&<button type="button" className="language-search-clear" onClick={()=>{onChange('');inputRef?.current?.focus();}} aria-label="Xóa tìm kiếm"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" strokeLinecap="round"/></svg></button>}
 </div>;
}
