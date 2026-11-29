"""Real Chromium, isolated DOM/CSS (not a running React/Vercel instance)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
css=(root/'src/styles/home-experience.css').read_text()+(root/'src/styles/mobile-carousel.css').read_text()
module=(root/'src/utils/viewportBlocks.js').read_text().replace('export const','const').replace('export function','function')
assets=(root/'src/utils/nearViewportAssets.js').read_text().replace('export function','function')
fixture='''<!doctype html><style>html{scroll-behavior:auto}*{box-sizing:border-box}body{margin:0}section{padding:20px;border:2px solid transparent}#home{height:720px}.site-section-header{height:80px}.card{height:200px;padding:8px;background:#eee}.mobile-carousel__track{display:flex;overflow-x:auto;gap:14px}.mobile-carousel__track>*{flex:0 0 260px}#far{min-height:700px}#middle{min-height:1000px}#footer{height:500px}.footer-col{height:130px}img{width:100px;height:80px}</style>
<main id="main-content" class="home-3d"><section id="home"><div class="hero-content">Hero</div><div class="hero-image"><img id="hero" loading="eager" src="data:,hero"/></div></section><section id="middle"><div class="site-section-header">Middle</div><div class="mobile-carousel"><div class="mobile-carousel__track" id="track">'''+''.join(f'<article class="card" id="card{i}"><a href="/blog/post-{i}">Post {i}</a><img loading="lazy" src="data:,asset{i}"/></article>' for i in range(12))+'''</div></div></section><section id="far"><div class="site-section-header">Far section</div><a href="/blog/example">SEO visible in DOM</a><img id="farImage" loading="lazy" src="data:,far"/></section></main><footer id="footer"><div class="footer-col">Footer</div><div class="footer-bottom">Copyright</div></footer>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':700})
 page.set_content(fixture);page.add_style_tag(content=css);page.add_script_tag(content=module+'\n'+assets)
 base=page.evaluate("({height:document.documentElement.scrollHeight,far:document.querySelector('#far').offsetTop,middle:document.querySelector('#middle').offsetHeight})")
 page.evaluate("window.stopBlocks=observeViewportBlocks(document.querySelector('main'));window.stopAssets=observeNearbyAssets(document.querySelector('main'));window.stopFooter=observeViewportBlocks(document.querySelector('footer'))")
 page.wait_for_function("document.querySelector('#far').hasAttribute('data-viewport-away')")
 def away(id):return page.locator('#'+id).evaluate("e=>e.hasAttribute('data-viewport-away')")
 def opacity(id):return page.locator('#'+id).evaluate("e=>getComputedStyle(e).opacity")
 def dims():return page.evaluate("({height:document.documentElement.scrollHeight,far:document.querySelector('#far').offsetTop,middle:document.querySelector('#middle').offsetHeight})")
 assert opacity('far')=='0';assert opacity('home')=='1';assert page.locator('#hero').get_attribute('loading')=='eager';print('PASS initial hero visible and far section hidden')
 assert dims()==base,(dims(),base);print('PASS measured containment preserves document height and section positions')
 assert page.locator('#far a').get_attribute('href')=='/blog/example';assert page.locator('#far a').text_content()=='SEO visible in DOM';assert page.locator('#farImage').get_attribute('src')=='data:,far';print('PASS text, links and image src stay in DOM')
 assert page.locator('#farImage').get_attribute('loading')=='lazy';print('PASS far image not promoted prematurely')
 page.evaluate('window.scrollTo(0,650)');page.wait_for_function("!document.querySelector('#middle').hasAttribute('data-viewport-away') && !document.querySelector('#card0').hasAttribute('data-viewport-away')");assert opacity('card0')=='1';print('PASS near section and first card pre-revealed')
 page.evaluate("document.querySelector('#track').scrollLeft=3000");page.wait_for_function("!document.querySelector('#card11').hasAttribute('data-viewport-away')");assert opacity('card11')=='1';print('PASS horizontal scroll reveals final card')
 page.evaluate("window.scrollTo(0,document.querySelector('#far').offsetTop-80)");page.wait_for_function("!document.querySelector('#far').hasAttribute('data-viewport-away') && document.querySelector('#farImage').loading==='eager'");assert opacity('far')=='1';print('PASS far content and image promoted when approaching')
 page.evaluate('window.scrollTo(0,0)');page.wait_for_function("document.querySelector('#far').hasAttribute('data-viewport-away')");assert page.locator('#farImage').get_attribute('loading')=='eager';assert dims()==base;print('PASS content hides again on exit without unloading image or changing layout')
 page.evaluate("document.querySelector('#far a').focus()");page.wait_for_function("!document.querySelector('#far').hasAttribute('data-viewport-away')");assert opacity('far')=='1';print('PASS keyboard focus reveals target')
 page.evaluate('document.activeElement.blur();window.scrollTo(0,0)');page.set_viewport_size({'width':1440,'height':900});page.wait_for_timeout(350);assert page.evaluate("document.documentElement.scrollWidth<=innerWidth");print('PASS desktop resize and overflow check')
 page.evaluate('stopBlocks();stopAssets();stopFooter()');assert page.locator('[data-viewport-away]').count()==0;assert page.locator('[data-viewport-contained]').count()==0;print('PASS observer cleanup clears markers')
 # Verify iframe creation timing without external network (sandbox blocks external hosts).
 page.close()
 page2=b.new_page(viewport={'width':390,'height':700})
 page2.bring_to_front()
 page2.set_content('<!doctype html><style>body{margin:0}#map{height:300px}</style><div style="height:2400px"></div><div id="map"></div><div style="height:800px"></div>')
 page2.add_script_tag(content=assets)
 page2.evaluate("window.embedCreates=0;window.cancelMap=observeOnceNear(document.querySelector('#map'),()=>{window.embedCreates++;const frame=document.createElement('iframe');frame.src='data:text/html,Mock map';document.querySelector('#map').append(frame)});window.mapProbe=new IntersectionObserver(es=>window.mapBounds=es.map(e=>e.isIntersecting),{rootMargin:'420px 0px'});mapProbe.observe(document.querySelector('#map'))")
 page2.wait_for_timeout(300);assert page2.evaluate('window.embedCreates')==0 and page2.locator('iframe').count()==0;print('PASS embed is not created while far away')
 page2.evaluate('window.scrollTo(0,1600)');page2.wait_for_function("document.querySelector('iframe')!==null",timeout=5000);assert page2.evaluate('window.embedCreates')==1;assert page2.locator('#map').bounding_box()['y']>700;print('PASS embed created before entering viewport')
 page2.evaluate('window.scrollTo(0,0)');page2.wait_for_timeout(250);page2.evaluate('window.scrollTo(0,1600)');page2.wait_for_timeout(250);assert page2.evaluate('window.embedCreates')==1;print('PASS scrolling back does not recreate embed')
 page2.evaluate('cancelMap();mapProbe.disconnect()');b.close()
