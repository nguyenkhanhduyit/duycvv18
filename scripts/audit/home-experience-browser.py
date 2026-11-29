"""Chromium DOM/CSS fixture, not a React E2E test. Requires Python Playwright + Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, re, os
root=Path(__file__).resolve().parents[2]
styles='\n'.join((root/'src/styles'/f'{n}.css').read_text() for n in ['mobile-nav-luxury','styles','blog','mobile-carousel','widgets','site-lock','home-experience'])
styles=re.sub(r'@import[^;]+;', '',styles)+'\n.nav-overlay[hidden]{display:none!important}'
helper=(root/'src/utils/carouselViewport.js').read_text().replace('export function','function')
observer=(root/'src/utils/nearViewportAssets.js').read_text().replace('export function','function')
card=lambda i:f'<article class="service-card"><div class="service-icon">✦</div><h3 class="service-title">Dịch vụ {i:02d}</h3><p class="service-description">Nội dung kiểm thử bố cục và tương tác trên thiết bị di động.</p><ul class="service-features"><li>Thiết kế responsive</li><li>Tối ưu trải nghiệm</li></ul></article>'
links=''.join(f'<li class="nav-menu__item"><a class="nav-link {"active" if i==0 else ""}" href="#services">{n}</a></li>' for i,n in enumerate(['Trang chủ','Dịch vụ','Ưu điểm','Dự án','Đánh giá','Blog','Liên hệ']))
controls='<div class="mobile-carousel__controls"><button class="carousel-arrow prev" aria-label="Mục trước">‹</button><div class="carousel-indicator"><div class="carousel-meta"><span class="carousel-count">1 / 24</span></div><div class="carousel-progress"><span style="width:4%"></span></div></div><button class="carousel-arrow next" aria-label="Mục tiếp theo">›</button></div>'
html='''<!doctype html><html lang="vi" data-theme="luxury"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'''+styles+'''</style></head><body><header class="header scrolled"><button class="nav-overlay" hidden></button><nav class="nav container"><a class="nav-brand" href="#">Nguyễn Khánh Duy</a><ul class="nav-menu nav-menu--luxury" id="nav-menu"><li class="nav-menu__luxury-head"><div class="nav-menu__luxury-brand"><span class="nav-menu__luxury-icon">✦</span><span class="nav-menu__luxury-eyebrow"><strong>Nguyễn Khánh Duy</strong><small>Điều hướng</small></span></div></li><li class="nav-menu__scroll"><ul class="nav-menu__list">'''+links+'''</ul></li><li class="nav-menu__luxury-foot"><div class="site-lang-switcher"><button class="site-lang-trigger"><span class="site-lang-label">Tiếng Việt</span>⌄</button></div></li></ul><div class="nav-actions"><button class="nav-toggle nav-toggle--luxury" aria-label="Menu"><span></span><span></span><span></span></button></div></nav></header><main id="main-content" class="home-3d" style="padding-top:92px"><section id="services" class="services section"><div class="container"><div class="site-section-header"><span class="section-badge">Dịch vụ của chúng tôi</span><h2 class="section-title">Giải pháp tăng trưởng toàn diện</h2><p class="section-description">Bản kiểm thử giao diện · 24 mục</p></div><div class="mobile-carousel"><div class="mobile-carousel__track services-grid" id="track" tabindex="0">'''+''.join(card(i+1) for i in range(24))+'''</div>'''+controls+'''</div><div class="mobile-carousel mobile-carousel--compact"><div class="mobile-carousel__track portfolio-filters" id="filters">'''+''.join(f'<button class="filter-btn {"active" if i==0 else ""}">Danh mục {i+1}</button>' for i in range(15))+'''</div></div></div></section><section style="height:1800px"><img id="near" loading="lazy" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='50' height='50'/%3E" width="50" height="50" style="position:absolute;top:1350px"><img id="far" loading="lazy" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='50' height='50'/%3E" width="50" height="50" style="position:absolute;top:2400px"></section></main></body></html>'''
# Only the fixture wires buttons; read/target functions are the production helpers.
js=helper+'\n'+observer+'''\nwindow.track=document.getElementById('track');window.state=()=>readCarouselViewport(track);window.toIndex=i=>track.scrollTo({left:carouselTarget(track,i),behavior:'instant'});const update=()=>{let s=state();document.querySelector('.carousel-count').textContent=(s.index+1)+' / '+track.children.length;document.querySelector('.prev').disabled=s.start;document.querySelector('.next').disabled=s.end;document.querySelector('.carousel-progress span').style.width=((s.index+1)/track.children.length*100)+'%'};track.addEventListener('scroll',update);document.querySelector('.next').onclick=()=>toIndex(state().index+1);document.querySelector('.prev').onclick=()=>toIndex(state().index-1);window.toggleMenu=()=>{document.body.classList.toggle('nav-luxury-open');document.querySelector('.nav-menu--luxury').classList.toggle('active');document.querySelector('.nav-toggle').classList.toggle('active');document.querySelector('.nav-overlay').hidden=!document.body.classList.contains('nav-luxury-open')};update();'''
count=0
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for w in [320,390,414,768,1024,1440]:
  page=b.new_page(viewport={'width':w,'height':900},device_scale_factor=1,has_touch=w<=768,is_mobile=w<=768,reduced_motion='reduce')
  page.set_content(html);page.add_script_tag(content=js);page.wait_for_timeout(100)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),f'viewport overflow {w}'
  print('PASS no horizontal viewport overflow',w);count+=1
  if w<=768:
   assert page.evaluate("[...track.children].every(x=>Math.abs(x.getBoundingClientRect().top-track.children[0].getBoundingClientRect().top)<1)")
   assert page.evaluate('state().overflow && state().start && !state().end')
   page.evaluate('toIndex(23)');page.wait_for_timeout(120)
   assert page.evaluate('state().end && state().index===23'),str(page.evaluate('state()'))
   page.evaluate('toIndex(22)');page.wait_for_timeout(120)
   assert page.evaluate('!state().end && state().index===22'),str(page.evaluate('state()'))
   assert page.evaluate("[...document.querySelector('#filters').children].every(x=>Math.abs(x.getBoundingClientRect().top-document.querySelector('#filters').children[0].getBoundingClientRect().top)<1)")
   print('PASS single-row cards + last/previous + filter row',w);count+=1
  if w<=1100:
   page.evaluate('toggleMenu()');page.wait_for_timeout(300)
   box=page.locator('.nav-menu--luxury').bounding_box();over=page.locator('.nav-overlay').bounding_box()
   assert box and box['x']>=-1 and box['x']+box['width']<=w+1 and box['height']>=899,box
   assert over and over['height']>=899,over
   assert page.locator('.nav-menu__list .nav-link').count()==7
   print('PASS drawer fits and backdrop covers viewport',w);count+=1
   if w==390 and len(sys.argv)>1:
    page.screenshot(path=str(Path(sys.argv[1])/'mobile-menu-fixture.png'));page.evaluate('toggleMenu();toIndex(0)');page.wait_for_timeout(300);page.screenshot(path=str(Path(sys.argv[1])/'mobile-carousel-fixture.png'))
  page.close()
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='no-preference');page.set_content(html);page.add_script_tag(content=js)
 page.locator('.service-card').first.hover();page.wait_for_timeout(300)
 assert page.locator('.service-card').first.evaluate("x=>getComputedStyle(x).transform!=='none'")
 print('PASS desktop hover transform');count+=1
 if len(sys.argv)>1:page.screenshot(path=str(Path(sys.argv[1])/'desktop-hover-fixture.png'))
 b.close()
print(f'{count}/{count} browser fixture checks PASS')
