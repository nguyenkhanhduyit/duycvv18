"""Real Chromium tests of typing engine/visibility utility and CSS; not React E2E."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
modules='\n'.join((root/path).read_text().replace('export const','const').replace('export function','function') for path in ['src/utils/typingCycle.js','src/utils/typingVisibility.js','src/utils/viewportBlocks.js'])
css=(root/'src/styles/home-experience.css').read_text()
markup='''<style>body{margin:0}*{box-sizing:border-box}#home{height:900px}section{padding:20px}#reviews{min-height:650px}.mobile-carousel__track{display:flex;gap:14px;overflow-x:auto}.card{flex:0 0 320px;padding:10px;background:#eee}.site-section-header{margin-bottom:15px}.viewport-typing{line-height:24px}</style><main id="main-content" class="home-3d"><section id="home"><div class="hero-content"><span id="hero" class="viewport-typing"></span></div></section><section id="reviews"><div class="site-section-header"><span id="heading" class="viewport-typing"></span></div><div class="mobile-carousel__track" id="track"><article class="card testimonial-card"><span id="first" class="viewport-typing"></span></article><article class="card testimonial-card"><span id="second" class="viewport-typing"></span></article><article class="card testimonial-card"><span id="last" class="viewport-typing"></span></article></div></section></main><div style="height:900px"></div>'''
controller='''window.controllers={};
function setup(id, value){
  const element=document.getElementById(id), letters=splitGraphemes(value), lengths=[letters.length];
  let state=initialTypingState(), timer, visible=false, events=[];
  element.classList.add('is-typing');
  const full=document.createElement('span');full.className='viewport-typing__full';full.textContent=value;
  const visual=document.createElement('span');visual.className='viewport-typing__visual';visual.setAttribute('aria-hidden','true');
  element.append(full,visual);
  function render(){visual.textContent=letters.slice(0,state.count).join('');let rest=document.createElement('span');rest.className='viewport-typing__rest';rest.textContent=letters.slice(state.count).join('');visual.append(rest);events.push({phase:state.phase,count:state.count,time:performance.now()});}
  function schedule(){if(!visible||timer)return;const tick=typingTick(state,lengths);timer=setTimeout(()=>{timer=0;if(!visible)return;state=advanceTyping(state,lengths,tick.steps);render();schedule()},tick.delay)}
  render(); const stop=observeTypingVisibility(element,active=>{visible=active;if(!active){clearTimeout(timer);timer=0;}else schedule()});
  controllers[id]={events,get state(){return state},get visible(){return visible},stop(){stop();clearTimeout(timer)}};
}
setup('hero','SEO chuyên nghiệp');setup('heading','Đánh giá khách hàng');setup('first','Dịch vụ tốt');setup('second','Đội ngũ chuyên nghiệp');setup('last','Cảm ơn quý khách');
window.stopBlocks=observeViewportBlocks(document.querySelector('main'));'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':700});page.set_content(markup);page.add_style_tag(content=css);page.add_script_tag(content=modules+'\n'+controller)
 page.wait_for_function("controllers.hero.state.count>0 && controllers.hero.visible")
 assert not page.evaluate('controllers.heading.visible'); print('PASS hero starts; below-fold heading inactive')
 # Pointer remains on the text throughout the cycle. Actual scheduler/observer,
 # not the React wrapper; static checks separately confirm removed handlers.
 page.locator('#hero').hover()
 page.wait_for_function("controllers.hero.events.some(e=>e.phase==='erase')",timeout=5000)
 page.wait_for_function("controllers.hero.events.some(e=>e.phase==='empty') && controllers.hero.events.filter(e=>e.phase==='type'&&e.count===1).length>=2",timeout=5000)
 print('PASS typing, hold, erase and repeat while hovered')
 elapsed=page.evaluate("controllers.hero.events.find(e=>e.phase==='hold').time - controllers.hero.events[0].time")
 assert elapsed < 1800,elapsed; print('PASS actual first short phrase completes within 1.8s:',round(elapsed),'ms')
 page.evaluate("scrollTo(0,880)")
 page.wait_for_function("controllers.heading.visible && controllers.heading.state.count>0 && controllers.first.visible && !controllers.hero.visible")
 n=page.evaluate('controllers.hero.events.length');page.wait_for_timeout(250);assert n==page.evaluate('controllers.hero.events.length'); print('PASS scroll activates heading/card and suspends hero timer')
 # Keep pointer on the feedback itself through a complete erase/retype cycle.
 page.locator('#first').hover()
 page.wait_for_function("controllers.first.events.some(e=>e.phase==='empty') && controllers.first.events.filter(e=>e.phase==='type'&&e.count===1).length>=2",timeout=8000)
 assert page.locator('#first .viewport-typing__full').evaluate('(el)=>getComputedStyle(el).opacity')=='0'
 assert page.locator('#first .viewport-typing__rest').evaluate('(el)=>getComputedStyle(el).visibility')=='hidden'
 print('PASS feedback hover preserves typing loop and never reveals hidden full text')
 assert not page.evaluate('controllers.last.visible');page.evaluate("document.querySelector('#track').scrollLeft=9999")
 page.wait_for_function("controllers.last.visible && controllers.last.state.count>0 && !controllers.first.visible")
 print('PASS horizontal scroll activates last card and suspends first')
 # Re-arm when the observer-controlled ancestor is hidden/revealed at the same scroll position.
 page.evaluate("document.querySelector('#reviews').setAttribute('data-viewport-away','')")
 page.wait_for_function('!controllers.last.visible'); n=page.evaluate('controllers.last.events.length');page.wait_for_timeout(150);assert n==page.evaluate('controllers.last.events.length')
 page.evaluate("document.querySelector('#reviews').removeAttribute('data-viewport-away')")
 page.wait_for_function(f'controllers.last.visible && controllers.last.events.length>{n}',timeout=5000)
 print('PASS ancestor reveal re-arms typing without requiring another scroll')
 page.evaluate('scrollTo(0,0)');page.wait_for_function('controllers.hero.visible && !controllers.last.visible'); print('PASS re-entry resumes hero and stops reviews')
 page.evaluate('stopBlocks();Object.values(controllers).forEach(c=>c.stop())'); browser.close()
