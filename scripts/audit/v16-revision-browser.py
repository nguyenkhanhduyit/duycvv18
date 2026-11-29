"""Actual revision-status DOM module on isolated NASANI markup; not full app E2E."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
root=Path(__file__).resolve().parents[2]
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/v16-revision-shots')
out.mkdir(parents=True,exist_ok=True)
css=(root/'src/styles/admin-nasani.css').read_text()
module=(root/'src/admin/services/cmsRevisionStatus.js').read_text().replace('export function','function')
markup='''<!doctype html><html lang="vi" data-theme="luxury"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#f8f7fa;font:14px Arial;color:#504b5b}.test-label{background:#312d3b;color:#fff;padding:10px 20px}.admin-content{max-width:900px;margin:24px auto;padding:16px}.test-card{padding:20px;background:white;border:1px solid #e1dfe6;border-radius:8px}.test-card input{box-sizing:border-box;width:100%;padding:12px;border:1px solid #ccc;border-radius:6px}h1{font-size:22px}</style></head><body><div class="test-label">KIỂM THỬ COMPONENT — KHÔNG PHẢI ẢNH PRODUCTION</div><div class="admin-content"><h1>Chỉnh sửa trang chủ</h1><div class="test-card"><label for="hero-title">Tiêu đề đang chỉnh sửa</label><input id="hero-title" value="Nội dung chưa lưu của phiên B"></div></div></body></html>'''
widths=[320,360,375,390,414,430,480,768,820,1024,1280,1366,1440,1920,2560,3840]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for w in widths:
  page=b.new_page(viewport={'width':w,'height':900});page.set_content(markup);page.add_style_tag(content=css);page.add_script_tag(content=module)
  if w in (390,1440):page.screenshot(path=str(out/f'before_{w}_fixture.png'))
  page.evaluate("showRevisionStatus('revision-a-12345',false,'/admin/dashboard')");assert 'revision-a' in page.locator('#cms-revision-status').inner_text()
  page.evaluate("showRevisionStatus('revision-b-67890',true,'/admin/dashboard')");assert 'Xung đột' in page.locator('#cms-revision-status').inner_text();assert page.locator('#hero-title').input_value()=='Nội dung chưa lưu của phiên B';assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  btn=page.get_by_role('button',name='Tải lại để đối chiếu');btn.focus();assert btn.evaluate('(e)=>document.activeElement===e');page.on('dialog',lambda d:d.dismiss());btn.press('Enter');assert page.locator('#hero-title').input_value()=='Nội dung chưa lưu của phiên B'
  if w in (390,1440):page.screenshot(path=str(out/f'after_{w}_fixture.png'))
  print(f'PASS REV-UI-{w}: conflict status, no overflow, preserved input, keyboard/cancel');page.close()
 b.close()
