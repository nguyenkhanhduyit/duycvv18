from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
# actual extracted component source, not a production React app
html='''<!doctype html><html data-theme="luxury"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/src/styles/admin-reference-layout.css"><link rel="stylesheet" href="/src/styles/admin-v3.css"><link rel="stylesheet" href="/src/styles/admin-nasani.css"></head><body class="admin-luxury"><main class="admin-v3" style="padding:12px"><div id="list"></div><div id="status"></div><script type="module">import {renderNasaniRecordList} from '/src/admin/components/nasaniRecordList.js';let items=Array.from({length:103},(_,i)=>({title:i===102?'Đánh giá cuối':'Dịch vụ '+(i+1),description:'Mô tả '+i}));let state={query:'',page:1,limit:10};function render(){renderNasaniRecordList(document.querySelector('#list'),items,state,{onAdd:()=>document.querySelector('#status').textContent='add',onEdit:index=>document.querySelector('#status').textContent='edit '+index,onDelete:index=>{items.splice(index,1);render();}})}render();</script></main></body></html>'''
checks=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 import re
 css='\n'.join((root/'src/styles'/x).read_text() for x in ['admin-reference-layout.css','admin-v3.css','admin-nasani.css'])
 code='\n'.join((root/'src/admin/components'/x).read_text() for x in ['moduleCatalog.js','nasaniPagination.js','nasaniRecordList.js'])
 code=re.sub(r'^import .*?;\s*$', '', code,flags=re.M).replace('export ','')
 fixture=re.sub(r'<link[^>]+>','',html).replace('</head>','<style>'+css+'</style></head>')
 fixture=re.sub(r'<script type="module">import [^;]+;',lambda _:'<script>'+code+';',fixture)
 page.set_content(fixture);page.locator('.nas-record-table tbody tr').first.wait_for(timeout=4000)
 def check(name,condition):
  assert condition,name;checks.append(name);print('PASS:',name)
 rows=page.locator('.nas-record-table tbody tr')
 check('Mặc định 10 dòng',rows.count()==10)
 page.get_by_role('button',name='Trang sau',exact=True).click();check('Trang sau hiển thị STT 11',rows.first.locator('td').first.inner_text()=='11')
 page.get_by_role('button',name='Trang cuối',exact=True).click();check('Trang cuối 3 dòng',rows.count()==3)
 check('Nút trang cuối disabled',page.get_by_role('button',name='Trang cuối',exact=True).is_disabled())
 page.get_by_role('combobox',name='Số mục mỗi trang').select_option('50');check('Đổi limit 50 về trang đầu',rows.count()==50 and rows.first.locator('td').first.inner_text()=='1')
 page.get_by_role('searchbox',name='Tìm kiếm danh sách').fill('danh gia cuoi');check('Tìm không dấu đúng bản ghi 103',rows.count()==1 and '103' in rows.first.inner_text())
 rows.first.get_by_role('button',name='Sửa',exact=True).click();check('Callback sửa dùng index thật',page.locator('#status').inner_text()=='edit 103')
 rows.first.get_by_role('button',name='Xóa',exact=True).click();check('Xóa trong bộ dữ liệu test giữ bộ lọc', 'Không có' in rows.first.inner_text())
 page.get_by_role('button',name='Đặt lại',exact=True).click();check('Bỏ lọc về trang đầu',rows.count()==50)
 page.get_by_role('button',name='+ Thêm mới',exact=True).click();check('Callback thêm mới',page.locator('#status').inner_text()=='add')
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(80);check(f'Không tràn viewport {width}px',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
 check('Không lỗi runtime component',not errors)
 browser.close()
print(f'{len(checks)}/{len(checks)} PASS')
