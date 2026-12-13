import base64, json, re, sys, pathlib
sys.path.insert(0, '/downloads/build/folio/v3')
from data import DETAIL

BASE = pathlib.Path('/downloads/build/folio')
base_file = BASE / 'index.prev.html'
if not base_file.exists():
    base_file.write_text((BASE / 'index.html').read_text(encoding='utf-8'), encoding='utf-8')
src = base_file.read_text(encoding='utf-8')

def b64(p):
    return 'data:image/jpeg;base64,' + base64.b64encode(p.read_bytes()).decode()

for i, d in enumerate(DETAIL):
    d['imgs'] = [b64(BASE / 'v3img2' / f'{2*i+1}.jpg'), b64(BASE / 'v3img2' / f'{2*i+2}.jpg')]

css = (BASE / 'v3/reader.css').read_text(encoding='utf-8') + (BASE / 'v3/brand.css').read_text(encoding='utf-8')
js = (BASE / 'v3/theme.js').read_text(encoding='utf-8') + (BASE / 'v3/sound.js').read_text(encoding='utf-8') + (BASE / 'v3/reader.js').read_text(encoding='utf-8')

def rep(old, new, n=1):
    global src
    assert src.count(old) >= 1, 'MISSING: ' + old[:90]
    src = src.replace(old, new, n)

# ---- markup removals
rep('<div class="corner counter"><i></i><b>7</b> services in orbit</div>\n', '')
rep('''<div class="corner switch" role="group" aria-label="Layout">
  <button id="btnOrbit" aria-pressed="true">Orbit</button>
  <button id="btnGrid" aria-pressed="false">Shelf</button>
</div>
''', '')
rep('''  <button class="cta" id="cta">View the shelf
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 11L11 3M11 3H5M11 3v6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>
''', '')
rep('<button class="btn-line" id="pShelf">Add to shelf</button>', '')

# ---- category chip row removed
rep('  <div class="chips" id="chips"></div>\n', '')
rep("const chips=$('#chips');", "const chips=document.getElementById('chips');")
rep("cats.forEach(c=>{const n=SV.filter(s=>s.cat===c).length;", "if(chips) cats.forEach(c=>{const n=SV.filter(s=>s.cat===c).length;")
rep("  const on=[...chips.children]", "  if(!chips) return;\n  const on=[...chips.children]")

# ---- two-tone headline: second line in brand red
rep('<h1><span><i>Software that runs</i></span><span><i>the whole business.</i></span></h1>',
    '<h1><span><i>Software that runs</i></span><span class="t-red"><i>the whole business.</i></span></h1>')

# ---- theme toggle
rep('<div class="tip" id="tip">', '<div class="tip" id="tip">')

# ---- reader markup
reader_html = '''<div id="reader" aria-hidden="true">
  <div class="rd">
    <div class="rd-book">
      <div class="rd-side left" id="rdLeft"></div>
      <div class="rd-side right" id="rdRight"></div>
    </div>
    <div class="rd-bar">
      <button id="rdPrev" aria-label="Previous page">&lsaquo; Previous page</button>
      <span class="rd-count" id="rdCount">1 / 7</span>
      <button id="rdNext" aria-label="Next page">Next page &rsaquo;</button>
    </div>
  </div>
  <button class="rd-x" id="rdClose" aria-label="Close">&#10005;</button>
</div>
'''
rep('<script>\n', reader_html + '<script>\n')

# ---- css
rep('</style>\n', css + '</style>\n')

# ---- brand palette on the covers
BRAND = [('#11151a','#0d1014','#e63946'),('#bf0603','#0d1014','#eef1f6'),('#f0ebe3','#e2dcd2','#e63946'),
         ('#171c23','#0d1014','#e63946'),('#e63946','#bf0603','#0d1014'),('#0d1014','#11151a','#eef1f6'),
         ('#11151a','#171c23','#e63946')]
covers = list(re.finditer(r'cover:"#[0-9a-f]{6}",spine:"#[0-9a-f]{6}",end:"#[0-9a-f]{6}"', src))
assert len(covers) == 7, len(covers)
for m, c in zip(reversed(covers), reversed(BRAND)):
    src = src[:m.start()] + 'cover:"%s",spine:"%s",end:"%s"' % c + src[m.end():]
rep("const BK=[['#e8eefc','#f2c14e'],['#e6f2e9','#8fe0ad'],['#14213d','#1f4fd6'],['#20120a','#ffd0b0'],['#2a1e4a','#f7d23e'],['#f4f6f2','#d7ff3a'],['#eef2ff','#ffd166']];",
    "const BK=[['#eef1f6','#e63946'],['#eef1f6','#bf0603'],['#161616','#c8201a'],['#eef1f6','#e63946'],['#eef1f6','#bf0603'],['#eef1f6','#e63946'],['#eef1f6','#e63946']];")
rep("el.style.setProperty('--cvink', lum>.6 ? '#14213d' : '#f7f5f0');",
    "el.style.setProperty('--cvink', lum>.6 ? '#161616' : '#eef1f6');")

# ---- data
src = re.sub(r'const CS=\[.*?\];\n', lambda m: 'const DETAIL=' + json.dumps(DETAIL) + ';\n', src, count=1, flags=re.S)

# ---- inside page of the book
rep('''      <div class="face page1"><span class="cat">${s.cat}</span><span class="ttl">${s.t}</span>
        <span class="p1-ref">Reference scenario</span>
        <div class="p1-imgs"><img src="${CS[i].imgs[0]}" alt=""><img src="${CS[i].imgs[1]}" alt=""></div>
        <span class="p1-cs">${CS[i].cs}</span><span class="p1-res">${CS[i].res}</span>
        <span class="by">Illustrative only, not a client project &middot; Vortixly ${s.year}</span></div>''',
'''      <div class="face page1"><span class="cat">${s.cat}</span><span class="ttl">${s.t}</span>
        <span class="p1-ref">Reference case study &middot; 7 pages</span>
        <span class="p1-cs">Tap the closed cover to open this book.</span>
        <span class="by">Illustrative only, not a client project &middot; Vortixly ${s.year}</span></div>''')

# ---- auto-open bug: focused book must stay shut until tapped
rep('        topen=1; to=1;', '        topen=b.open>.5?1:0; to=1;')

# ---- focused book: upright and centred where the text was
rep("""        if(mob){ tx=W*.5; ty=H*(op?.30:.40); }
        else { tx=op?W*.335:Math.max(BW*ts*1.45+28, W*.53-BW*ts/2-24); ty=H*.5; }
        tz=120; trz=0; try_=-12+ (mx-.5)*6; trx=(my-.5)*-4;""",
"""        tx=W*.5; ty=H*(op?.46:.50); tz=170; trz=0; try_=0; trx=0;""")
rep("ts=op?Math.min(mob?1.5:2.0,(mob?.40:.62)*H/BH):Math.min(1.3,.5*H/BH);",
    "ts=op?Math.min(mob?1.45:1.9,(mob?.50:.60)*H/BH):Math.min(1.4,.62*H/BH);")

# ---- reader sync on open/close
rep('  b.open=open?1:0; b.vopen=0;\n', '  b.open=open?1:0; b.vopen=0;\n  if(focusIdx===b.i) syncReader(!!open);\n')
rep('''  const rd=$('#pRead'); rd.textContent='Open the book'; rd.dataset.open='0';
}
function closeBook(){focusIdx=-1;''',
'''  const rd=$('#pRead'); rd.textContent='Open the book'; rd.dataset.open='0';
  syncReader(false);
}
function closeBook(){focusIdx=-1;''')
rep("function closeBook(){focusIdx=-1; document.body.classList.remove('focus'); panel.setAttribute('aria-hidden','true');\n  books.forEach(b=>{b.open=0;b.vopen=0;});}",
    "function closeBook(){focusIdx=-1; document.body.classList.remove('focus'); panel.setAttribute('aria-hidden','true');\n  books.forEach(b=>{b.open=0;b.vopen=0;}); syncReader(false);}")

# ---- panel: drop shelf button, label
rep("  const sh=$('#pShelf'); sh.textContent='Add to shelf'; sh.classList.remove('done');\n", '')
rep("  const rd=$('#pRead'); rd.textContent='Read sample'; rd.dataset.open='0';\n", "  const rd=$('#pRead'); rd.textContent='Open the book'; rd.dataset.open='0';\n")
rep("$('#pShelf').onclick=e=>{e.currentTarget.classList.add('done');e.currentTarget.textContent='On your shelf ✓';toast('Added to your shelf');};\n", '')

# ---- arrows turn pages while reading
rep("  if(focusIdx>=0&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){openBook((focusIdx+(e.key==='ArrowRight'?1:SV.length-1))%SV.length);}",
    "  if(focusIdx>=0&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){\n    if(document.body.classList.contains('reading')){turn(e.key==='ArrowRight'?1:-1);}\n    else openBook((focusIdx+(e.key==='ArrowRight'?1:SV.length-1))%SV.length);}")

# ---- drop the shelf/orbit switch entirely
rep('''function setMode(m){mode=m; document.body.classList.toggle('grid',m==='grid');
  $('#btnOrbit').setAttribute('aria-pressed',m==='orbit'); $('#btnGrid').setAttribute('aria-pressed',m==='grid');
  $('#cta').firstChild.textContent=m==='grid'?'Back to orbit':'View the shelf';
  books.forEach(b=>{b.vrz+=(Math.random()-.5)*6;b.vz+=(Math.random()-.5)*120;});}
$('#btnOrbit').onclick=()=>setMode('orbit');
$('#btnGrid').onclick=()=>setMode('grid');
$('#cta').onclick=()=>setMode(mode==='grid'?'orbit':'grid');''',
'''function setMode(m){mode=m; document.body.classList.toggle('grid',m==='grid');
  books.forEach(b=>{b.vrz+=(Math.random()-.5)*6;b.vz+=(Math.random()-.5)*120;});}''')

# ---- books: original ring, smaller on phones
rep('BW=W<760?Math.min(W*.26,112):Math.max(104,Math.min(W*.086,164))',
    'BW=W<760?Math.min(W*.20,80):Math.max(96,Math.min(W*.072,138))')
rep("  const mob=W<760, cx=W/2, cy=H*(mob?.66:.53), ax=W*(mob?.44:.42), ay=H*(mob?.26:.43), N=720, pts=[];",
"""  const mob=W<760, N=720, pts=[];
  const vh=innerHeight;
  document.body.style.height=vh+'px';
  stage.style.height=vh+'px';
  hero.style.paddingTop='0px';
  const hh0=hero.getBoundingClientRect().height;
  let pad=Math.max(16,(vh-hh0)/2);
  hero.style.paddingTop=pad+'px';
  let hb=hero.getBoundingClientRect();
  const h1=document.querySelector('.hero h1'), sb=document.querySelector('.hero .sub');
  const rr=document.createRange(); rr.selectNodeContents(sb); const r2=rr.getBoundingClientRect();
  const is=[...h1.querySelectorAll('i')].map(e=>{const rq=document.createRange(); rq.selectNodeContents(e); return rq.getBoundingClientRect();});
  const r1={left:Math.min(...is.map(r=>r.left)), right:Math.max(...is.map(r=>r.right)), top:Math.min(...is.map(r=>r.top)), bottom:Math.max(...is.map(r=>r.bottom))};
  const L=Math.min(r1.left,r2.left), Rt=Math.max(r1.right,r2.right);
  const T=r1.top, B=Math.max(r1.bottom,r2.bottom);
  const halfW=Math.max(Math.abs(Rt-W/2),Math.abs(W/2-L));
  const halfH=(B-T)/2;
  let R=Math.max(halfW+BW*.85, halfH+BH*.85)+24;
  const need=Math.round(2*(R+BH*.9+16));
  if(need>vh){
    H=need; document.body.style.height=H+'px'; stage.style.height=H+'px';
    pad=Math.max(16,(H-hh0)/2); hero.style.paddingTop=pad+'px';
    hb=hero.getBoundingClientRect();
  }
  heroB=B; hx0=L; hx1=Rt; hy0=T; hy1=B;
  cx=W/2; cy=H/2; const ax=R, ay=R;""")
rep("let path=[],pathLen=0;", "let path=[],pathLen=0,heroB=0,hx0=0,hx1=0,hy0=0,hy1=0,formT=0,cx=0,cy=0;")
rep("        if(hovered){tz=70; ts=1.07; trz=b.tilt*.45; topen=.06;}",
"""        const hw=BW*ts/2+14, hh=BH*ts/2+14;
        if(tx+hw>hx0&&tx-hw<hx1&&ty+hh>hy0&&ty-hh<hy1){
          const dx=tx-cx, dy=ty-cy, d=Math.hypot(dx,dy)||1;
          const need=Math.max(Math.abs(dx)/(Math.abs(dx)?Math.abs(hx1-cx)/Math.max(Math.abs(dx),1):1),1);
          tx=cx+dx/d*(Math.hypot(Math.max(Math.abs(hx1-cx),Math.abs(hx0-cx))+hw, Math.abs(hy1-cy)+hh));
          ty=cy+dy/d*(Math.hypot(Math.max(Math.abs(hx1-cx),Math.abs(hx0-cx))+hw, Math.abs(hy1-cy)+hh));
        }
        if(hovered){tz=70; ts=1.07; trz=b.tilt*.45; topen=.06;}""")
rep("if(clear){const f=1-Math.abs(tx-W/2)/cw; ty-=(H*(W<760?.10:.17)+BH*.35)*f; ts=1-(W<760?.34:.25)*f;} else ts=1;",
    "if(clear){const f=1-Math.abs(tx-W/2)/cw; ts=1-(W<760?.12:.07)*f;} else ts=1;")

# ---- reader script + test hooks
rep('window.__folio={open:openBook,close:closeBook,grid:()=>setMode(\'grid\'),orbit:()=>setMode(\'orbit\'),books,cover:setCover};',
    js + '\nwindow.__folio={open:openBook,close:closeBook,grid:()=>setMode(\'grid\'),orbit:()=>setMode(\'orbit\'),books,cover:setCover,\n  turn,page:()=>rdIdx,svc:()=>rdSvc,pages:()=>pagesFor(rdSvc),reading:()=>document.body.classList.contains(\'reading\'),openNow:()=>books.map(b=>+(b.open||0).toFixed(2))};')

rep('  <p class="eyebrow">What we do</p>\n', '')

rep('#stage{position:fixed;inset:0;', '#stage{position:absolute;inset:0;')
rep('.hero{position:fixed;', '.hero{position:absolute;')
rep('body{height:100%}', 'body{position:relative;height:100%;overflow-x:hidden}')
rep('function size(){W=innerWidth;H=innerHeight;', 'function size(){W=stage.clientWidth;H=stage.clientHeight;')

(BASE / 'index.html').write_text(src, encoding='utf-8')
print('bytes', len(src.encode()))
for bad in ['pShelf', 'Add to shelf', 'btnOrbit', 'View the shelf', 'services in orbit', 'const CS=']:
    print(bad, '->', src.count(bad))
