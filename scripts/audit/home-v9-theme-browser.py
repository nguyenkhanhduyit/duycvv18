"""Chromium CSS/form integration fixture; does not mount React or use production data."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, json, os, subprocess
root=Path(__file__).resolve().parents[2]
def module_url(path):
    return 'data:text/javascript;base64,'+base64.b64encode(path.read_bytes()).decode()
lib=root/'lib/homeTheme.js'
lib_url='data:text/javascript;base64,'+base64.b64encode(lib.read_text().replace('./brandColors.js',module_url(root/'lib/brandColors.js')).encode()).decode()
form=(root/'src/admin/services/homeThemeForm.js').read_text().replace('../../../lib/homeTheme.js',lib_url)
form_url='data:text/javascript;base64,'+base64.b64encode(form.encode()).decode()
fields=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {HOME_THEME_FIELDS} from './lib/homeTheme.js'; console.log(JSON.stringify(HOME_THEME_FIELDS))"],cwd=root,text=True))
form_markup=''.join(f'<div class="nas-gradient-field"><label for="home-theme-{key}">{label}</label><div class="nas-gradient-input"><input id="home-theme-{key}" type="color" value="{color}"><input type="text" id="home-theme-{key}-hex" value="{color}"></div></div>' for key,label,color in fields)
css='\n'.join((root/'src/styles'/f).read_text() for f in ['styles.css','blog.css','mobile-carousel.css','widgets.css','home-experience.css','mobile-nav-luxury.css','home-theme.css','admin-nasani.css'])
sections=[('home','hero','heroBackground'),('services','services section','servicesBackground'),('benefits','benefits section section-alt','benefitsBackground'),('portfolio','portfolio section','portfolioBackground'),('testimonials','testimonials section section-alt','testimonialsBackground'),('blog-preview','blog-preview section','blogBackground')]
colors={k:v for k,_,v in fields}; colors.update(pageBackground='#102030',heroBackground='#112233',servicesBackground='#223344',benefitsBackground='#334455',portfolioBackground='#445566',testimonialsBackground='#556677',blogBackground='#667788',mapBackground='#778899',cardBackground='#123456',text='#ffffff',mutedText='#ddddee',border='#abcdef',badgeBackground='#ddddaa',badgeText='#112211',accentStart='#bb4422',accentEnd='#cc5522',accentText='#ffeeaa',buttonText='#000000',star='#ffdd44',headerBackground='#111122',headerText='#eeeeff',footerBackground='#222233',footerText='#ffeeee')
public=''.join(f'<section id="{id}" class="{classes}"><h2 class="section-title">Title</h2><p class="section-description">Description</p>'+({'services':'<article class="service-card"><h3 class="service-title">Card</h3><p class="service-description">Description</p><span class="service-icon">Icon</span></article>','benefits':'<article class="benefit-card">Card</article>','portfolio':'<article class="portfolio-card">Card</article><button class="pagination-btn active">1</button>','testimonials':'<article class="testimonial-card"><div class="testimonial-stars"><i class="testimonial-star">★</i></div></article>','blog-preview':'<article class="blog-card-4d"><div class="blog-card-body"><h3>Article</h3><p>Description</p></div></article><button class="btn btn-primary">More</button>','home':'<h1 class="hero-title">Title <span class="gradient-text">Gradient</span></h1>'}[id])+'</section>' for id,classes,_ in sections)
markup=f'<html data-theme="luxury"><body><div class="admin-v3"><div id="home-theme-editor" class="home-theme-editor"><input type="checkbox" id="home-theme-enabled"><div class="home-theme-editor-layout"><div class="home-theme-fields">{form_markup}</div><div id="home-theme-preview" class="home-theme-preview"><div class="ht-preview-hero">Preview</div></div></div><div id="home-theme-status"></div><p id="home-theme-contrast"></p><button id="home-theme-reset">Reset</button></div></div><div id="public" class="home-custom-theme"><header class="header scrolled"><a class="nav-link">Nav</a><ul class="nav-menu nav-menu--luxury active"><li><a class="nav-link">Link</a></li></ul></header><main class="home-3d">{public}<section class="company-map-section">Map</section></main><footer class="footer"><div class="footer-title">Footer</div></footer></div><article class="service-card" id="outside">Outside</article></body></html>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900});page.set_content(markup);page.add_style_tag(content=css)
    page.evaluate('''async ({form,theme,lib})=>{window.form=await import(form);window.themeLib=await import(lib);window.form.bindHomeThemeForm(new AbortController().signal);window.form.writeHomeThemeForm(theme);const wrapper=document.querySelector('#public');for(const [k,v] of Object.entries(window.themeLib.homeThemeStyle(theme)))wrapper.style.setProperty(k,v);}''',{'form':form_url,'lib':lib_url,'theme':{'enabled':True,'colors':colors}})
    page.wait_for_timeout(500)
    def rgb(hex):return 'rgb('+', '.join(str(int(hex[i:i+2],16)) for i in (1,3,5))+')'
    def check(selector,property,key):
        value=page.locator(selector).first.evaluate('(e,p)=>getComputedStyle(e)[p]',property)
        assert value==rgb(colors[key]),(selector,property,value,colors[key])
    for id,_,key in sections:check('#'+id,'backgroundColor',key)
    check('.company-map-section','backgroundColor','mapBackground')
    for selector in ['#public .service-card','.benefit-card','.portfolio-card','.testimonial-card','.blog-card-4d']:check(selector,'backgroundColor','cardBackground')
    check('#public .service-card','borderTopColor','border');check('.service-title','color','text');check('.service-description','color','mutedText');check('.service-icon','backgroundColor','badgeBackground');check('.service-icon','color','badgeText');check('.testimonial-star','color','star');check('.header','backgroundColor','headerBackground');check('.nav-link','color','headerText');check('.footer','backgroundColor','footerBackground');check('.footer-title','color','footerText');check('.btn-primary','color','buttonText')
    assert rgb(colors['accentStart']) in page.locator('.gradient-text').evaluate('e=>getComputedStyle(e).backgroundImage')
    assert page.locator('#outside').evaluate('e=>getComputedStyle(e).backgroundColor')!=rgb(colors['cardBackground'])
    print('PASS public CSS surfaces, text, borders, gradient, stars, header/footer, and scope')
    page.locator('#home-theme-cardBackground-hex').fill('#AABBCC');assert page.locator('#home-theme-cardBackground').input_value()=='#aabbcc';assert page.evaluate('window.form.readHomeThemeForm().colors.cardBackground')=='#aabbcc';assert page.locator('#home-theme-preview').evaluate('e=>e.style.getPropertyValue("--home-card-background")')=='#aabbcc'
    page.locator('#home-theme-text-hex').fill('invalid');assert page.locator('#home-theme-text-hex').get_attribute('aria-invalid')=='true';assert page.evaluate('()=>{try{window.form.readHomeThemeForm();return false}catch{return true}}')
    page.locator('#home-theme-reset').click();assert page.evaluate('window.form.readHomeThemeForm().enabled')==False;assert page.locator('#home-theme-text-hex').input_value()=='#2D2A26';print('PASS HEX editing, picker/preview synchronization, invalid input and reset')
    for width in [320,390,768,1440]:
        page.set_viewport_size({'width':width,'height':900});assert page.locator('#home-theme-editor').evaluate('e=>e.scrollWidth <= e.clientWidth+1');
        if width<=1100:check('.nav-menu--luxury','backgroundColor','headerBackground')
        print(f'PASS control layout {width}px')
    browser.close()
