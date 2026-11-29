"""Isolated browser check for the actual asset observer helper."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900})
 page.set_content('<!doctype html><main id="main"><img id="hero" loading="eager" width="50" height="50" src="data:,a"><img id="near" loading="lazy" width="50" height="50" style="position:absolute;top:1000px" src="data:,b"><img id="far" loading="lazy" width="50" height="50" style="position:absolute;top:2600px" src="data:,c"></main><div style="height:3000px"></div>')
 page.add_script_tag(content=(root/'src/utils/nearViewportAssets.js').read_text().replace('export function','function'))
 # Second observer records browser-native intersection geometry for evidence.
 page.evaluate("window.cleanup=observeNearbyAssets(document.querySelector('#main'));window.probe=new IntersectionObserver(es=>window.entries=es.map(e=>({id:e.target.id,intersecting:e.isIntersecting,bounds:e.rootBounds?.toJSON()})),{rootMargin:'420px 100px'});probe.observe(document.querySelector('#near'))")
 page.wait_for_timeout(650)
 values=page.evaluate("Object.fromEntries([...document.images].map(x=>[x.id,x.loading]))")
 print('Initial',values)
 assert values=={'hero':'eager','near':'eager','far':'lazy'},values
 page.evaluate("window.scrollTo(0,2000);probe.observe(document.querySelector('#far'))")
 page.wait_for_timeout(650)
 values=page.evaluate("Object.fromEntries([...document.images].map(x=>[x.id,x.loading]))")
 print('After scroll',values)
 assert values['far']=='eager',values
 page.evaluate('cleanup();probe.disconnect()');b.close()
 print('PASS viewport observer near/far promotion (2 assertions)')
