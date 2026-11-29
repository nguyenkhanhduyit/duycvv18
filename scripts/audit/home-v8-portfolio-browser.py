"""Chromium layout check using project CSS and the actual pagination helper, not React E2E."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, subprocess
root=Path(__file__).resolve().parents[2]
css='\n'.join((root/'src/styles'/name).read_text() for name in ['styles.css','mobile-carousel.css','home-experience.css'])
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (320,390,768,769,1024,1025,1440,1920):
        command=f'''import {{getPortfolioItemsPerPage,getPortfolioPage}} from './src/utils/pagination.js'; const size=getPortfolioItemsPerPage({width}); console.log(JSON.stringify(getPortfolioPage(Array.from({{length:25}},(_,i)=>({{id:i+1}})), 'all',1,size)));'''
        data=json.loads(subprocess.check_output(['node','--input-type=module','-e',command],cwd=root,text=True))
        cards=''.join(f'<article class="portfolio-card"><div class="portfolio-image"></div><div class="portfolio-content"><h3>Project {item["id"]}</h3><p>Test project</p></div></article>' for item in data['items'])
        nav='<nav class="portfolio-pagination portfolio-pagination--home"><div class="portfolio-page-buttons">'+''.join(f'<button class="pagination-btn">{i}</button>' for i in range(1,10))+'</div><span class="pagination-info">1–3 / 25</span></nav>' if data['paginated'] else ''
        markup=f'<main class="home-3d"><section id="portfolio" class="portfolio section"><div class="container"><div class="mobile-carousel"><div id="portfolio-grid" class="mobile-carousel__track portfolio-grid">{cards}</div></div>{nav}</div></section></main>'
        page=browser.new_page(viewport={'width':width,'height':900});page.set_content(markup);page.add_style_tag(content=css)
        geometry=page.locator('#portfolio-grid').evaluate('(e)=>({count:e.children.length,rows:new Set(Array.from(e.children,c=>Math.round(c.getBoundingClientRect().top))).size,overflow:e.scrollWidth>e.clientWidth+3})')
        assert geometry['rows']==1, (width,geometry)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), width
        if width<=768:
            assert geometry['count']==25 and geometry['overflow'] and page.locator('.portfolio-pagination--home').count()==0
            page.locator('#portfolio-grid').evaluate('(e)=>e.scrollTo({left:e.scrollWidth,behavior:"instant"})')
            assert page.locator('#portfolio-grid').evaluate('(e)=>e.scrollLeft>0')
        else:
            assert geometry['count']==(2 if width<=1024 else 3) and not geometry['overflow'],geometry
            assert page.locator('.portfolio-pagination--home').is_visible()
        print(f'PASS {width}px: {geometry["count"]} cards, one row, no page overflow')
        page.close()
    browser.close()
