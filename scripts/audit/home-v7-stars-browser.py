"""Chromium test of actual testimonial SVG and CSS, not React E2E."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os
root=Path(__file__).resolve().parents[2]
css='\n'.join((root/'src/styles'/name).read_text() for name in ['styles.css','mobile-carousel.css','home-experience.css'])
source=(root/'src/components/home/TestimonialsSection.jsx').read_text()
svg=re.search(r'<svg viewBox="0 0 24 24".*?</svg>',source).group(0).replace('focusable="false"','focusable="false"')
markup='<main id="main-content" class="home-3d"><section id="testimonials"><article class="testimonial-card" id="card"><div class="testimonial-stars">'+('<i class="testimonial-star">'+svg+'</i>')*5+'</div><p class="testimonial-text"><span class="viewport-typing is-typing"><span class="viewport-typing__full">Full text</span><span class="viewport-typing__visual">Ful<span class="viewport-typing__rest">l text</span></span></span></p></article></section></main>'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for width in (390,1440):
  page=browser.new_page(viewport={'width':width,'height':800});page.set_content(markup);page.add_style_tag(content=css)
  names=page.locator('.testimonial-stars i').evaluate_all('(els)=>els.map(e=>getComputedStyle(e).animationName)');assert names==[f'testimonial-star-jump-{i}' for i in range(1,6)],names
  assert page.locator('.testimonial-star svg').count()==5
  # Inspect the original keyframes at each jump peak, proving movement is sequential.
  for i in range(5):
   values=page.locator('.testimonial-stars i').evaluate_all('(els, time)=>els.map(e=>{const a=e.getAnimations()[0];a.pause();a.currentTime=time;const t=getComputedStyle(e).transform;return t==="none"?0:new DOMMatrix(t).m42})',150+i*600)
   assert values[i]<-7 and all(abs(v)<1 for j,v in enumerate(values) if j!=i),values
  page.locator('.testimonial-stars i').evaluate_all('(els)=>els.forEach(e=>e.getAnimations()[0].play())')
  page.locator('#card').hover();assert page.locator('.viewport-typing__full').evaluate('(e)=>getComputedStyle(e).opacity')=='0';assert page.locator('.viewport-typing__rest').evaluate('(e)=>getComputedStyle(e).visibility')=='hidden'
  page.locator('#card').evaluate('(e)=>e.setAttribute("data-viewport-away", "")');page.mouse.move(width-1,799)
  assert page.locator('.testimonial-stars i').evaluate_all('(els)=>els.every(e=>getComputedStyle(e).animationPlayState==="paused")')
  page.close(); print(f'PASS {width}px: 5 sequential jumps, hover text stays hidden, viewport pause')
 page=browser.new_page(reduced_motion='reduce');page.set_content(markup);page.add_style_tag(content=css);assert page.locator('.testimonial-stars i').evaluate_all('(els)=>els.every(e=>getComputedStyle(e).animationName==="none")');print('PASS reduced motion disables star jumping');browser.close()
