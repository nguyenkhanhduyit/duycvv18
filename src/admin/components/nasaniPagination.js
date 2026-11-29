// Port of NASANI Views/admin/pagination/bootstrap-5.blade.php, without PHP dependencies.
export const PAGE_SIZES = Object.freeze([10,20,50,100,200]);
export function pageSize(value) { const n=Number(value); return PAGE_SIZES.includes(n)?n:10; }
export function pageModel(total, current, size) {
 const count=Math.max(0,Math.trunc(Number(total)||0)); const limit=pageSize(size);
 const last=Math.max(1,Math.ceil(count/limit)); const page=Math.min(last,Math.max(1,Math.trunc(Number(current)||1)));
 const pages=[]; let prev=0;
 for(let p=1;p<=last;p++) { if(last<=9||p<=2||p>=last-1||Math.abs(p-page)<=2){if(prev&&p-prev>1)pages.push('…');pages.push(p);prev=p;} }
 return {total:count,limit,last,page,first:count?(page-1)*limit+1:0,end:Math.min(page*limit,count),pages};
}
export function renderNasaniPagination(host, total, page, limit, onPage, onLimit) {
 if(!host)return; const m=pageModel(total,page,limit); host.replaceChildren(); if(!m.total)return;
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
 const bar=make('div','admin-pagination-toolbar');const info=make('div','pagination-info');const per=make('label','pagination-per-page','Hiển thị: ');
 const select=make('select','btn-per-page-toggle');select.setAttribute('aria-label','Số mục mỗi trang');for(const n of PAGE_SIZES){const option=make('option','',`${n} / trang`);option.value=n;option.selected=n===m.limit;select.append(option);}select.onchange=()=>onLimit(pageSize(select.value));per.append(select);info.append(per);
 info.append(make('span','pagination-records',`Tổng: ${m.total.toLocaleString('vi-VN')} mục (${m.first} – ${m.end})`));bar.append(info);
 if(m.last>1){const nav=make('nav','pagination-nav-wrap');nav.setAttribute('aria-label','Phân trang');const ul=make('ul','nas-pagination');
 const item=(text,target,label,disabled=false,active=false)=>{const li=make('li',`page-item${disabled?' disabled':''}${active?' active':''}`);const b=make('button','page-link',text);b.type='button';b.disabled=disabled||active;b.setAttribute('aria-label',label);if(active)b.setAttribute('aria-current','page');b.onclick=()=>onPage(target);li.append(b);ul.append(li);};
 item('«',1,'Trang đầu',m.page===1);item('‹',m.page-1,'Trang trước',m.page===1);for(const p of m.pages){if(p==='…'){const li=make('li','page-item disabled');li.append(make('span','page-link','…'));ul.append(li);}else item(String(p),p,`Trang ${p}`,false,p===m.page);}item('›',m.page+1,'Trang sau',m.page===m.last);item('»',m.last,'Trang cuối',m.page===m.last);nav.append(ul);bar.append(nav);}
 host.append(bar);
}
