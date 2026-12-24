import json
import pathlib
import os
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))+'/'
os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('dist', exist_ok=True)
L=ROOT+'lib/'
osmd=open(L+'opensheetmusicdisplay-1.9.9/build/opensheetmusicdisplay.min.js').read()
pdf=open(L+'pdfjs-dist-3.11.174/build/pdf.min.js').read()
worker=open(L+'pdfjs-dist-3.11.174/build/pdf.worker.min.js').read()
import base64, hashlib, re
# fonts are embedded (no Google Fonts request → no visitor data sent to Google; works offline)
def _ff(fam, fn):
    b=base64.b64encode(open(ROOT+'fonts/'+fn,'rb').read()).decode()
    return "@font-face{font-family:'%s';font-style:normal;font-weight:400 800;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n"%(fam,b)
fontcss=_ff('Inter','Inter-subset.woff2')+_ff('Noto Sans KR','NotoSansKR-subset.woff2')
_I=json.load(open(ROOT+'inst/inst.json')); _v,_c=_I['violin'],_I['cello']
_va={'label':'비올라','sustain':True,'samples':{**{k:_c['samples'][k] for k in ('48','52')},**{k:_v['samples'][k] for k in ('55','60','64','67','72')}},'tune':{**{k:(_c.get('tune') or {}).get(k,0) for k in ('48','52')},**{k:(_v.get('tune') or {}).get(k,0) for k in ('55','60','64','67','72')}}}
_I2={}
for k,v in _I.items():
    _I2[k]=v
    if k=='violin': _I2['viola']=_va
inst=json.dumps(_I2,ensure_ascii=False); builtin=open(ROOT+'etudes/builtin.json').read().replace('</','<\\/'); i18n=open(ROOT+'i18n/en.json',encoding='utf-8').read().replace('</','<\\/'); css=fontcss+open('app.css').read(); body=open('body.html').read(); js=open('app.js').read()
html=f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>파인튠</title>
<style>{css}</style></head><body class="booting">
<div id="bootSplash" class="boot-splash" aria-hidden="true"><b>파인튠</b><i></i></div>
<script>try{{var l=localStorage.getItem('practice-coach-ui-lang')||((navigator.language||'ko').slice(0,2)==='ko'?'ko':'en');if(l==='en'){{document.documentElement.lang='en';document.querySelector('#bootSplash b').textContent='Finetune';}}}}catch(e){{}}</script>
<script>setTimeout(function(){{document.body.classList.remove('booting')}},10000)</script>
{body}
<script>{osmd}</script>
<script>{pdf}</script>
<script type="text/plain" id="pdfWorkerSrc">{worker}</script>
<script type="application/json" id="instData">{inst}</script>
<script type="application/json" id="builtinData">{builtin}</script>
<script type="application/json" id="i18nData">{i18n}</script>
<script>{js}</script>
</body></html>'''
pathlib.Path('dist').mkdir(exist_ok=True)
open('dist/practice-coach.html','w').write(html)
print(len(html))

# claude.ai artifact variant (page content only; the platform adds the document skeleton)
art=f'''<title>파인튠</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>{css}</style>
{body}
<script>{osmd}</script>
<script>{pdf}</script>
<script type="text/plain" id="pdfWorkerSrc">{worker}</script>
<script type="application/json" id="instData">{inst}</script>
<script type="application/json" id="builtinData">{builtin}</script>
<script type="application/json" id="i18nData">{i18n}</script>
<script>{js}</script>
'''
open('dist/practice-coach-artifact.html','w').write(art)

# installable web app (PWA) version: same page + manifest, icons and offline service worker
pwa = html.replace('<title>파인튠</title>', '''<title>파인튠</title>
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0b1622">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="파인튠">''', 1)
pwa = pwa.replace('</body></html>', '''<script>if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function(){});</script>
</body></html>''')
# security policy for the web app: only this site's own files, only the exact scripts built here (hashes),
# no outside connections, no plugins/forms/frames. Inline styles stay allowed (layout uses them).
_hashes=' '.join("'sha256-%s'"%base64.b64encode(hashlib.sha256(m.encode()).digest()).decode() for m in re.findall(r'<script>(.*?)</script>', pwa, re.S))
CSP=("default-src 'self'; script-src 'self' "+_hashes+"; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; "
     "img-src 'self' data: blob:; font-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:; "
     "object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; manifest-src 'self'")
pwa = pwa.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+CSP+'">\n<meta name="referrer" content="no-referrer">', 1)
open(ROOT+'pwa/index.html','w').write(pwa)
