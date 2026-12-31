"""전용 글꼴 테스트: 폰 글꼴로 나오는 글자·기호·이모지가 하나라도 있으면 ❌
사용: python3 tests/font_test.py"""
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets', 'public')
TAB = "document.querySelector('#tabbar [data-tab=%s]').click()"
S = {'무대': TAB % 'stage', '그리기': TAB % 'draw', '크게 그리기': TAB % 'draw' + ";document.getElementById('bigDraw').click()", '연극': TAB % 'play', '친구들': TAB % 'friends',
     '읽어 주기 바꾸기': "[...document.querySelectorAll('header button')].pop().click()", '정보 창': "document.querySelector('.ver').click()"}
for i in range(4): S[f'그리기 메뉴 {i + 1}'] = TAB % 'draw' + f";(document.querySelectorAll('.dtile')[{i}]||document.body).click()"
for i in range(8): S[f'친구들 버튼 {i + 1}'] = TAB % 'friends' + f";[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.closest('#tabbar,header')&&!b.classList.contains('ver'))[{i}]?.click()"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=A)); threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = 0
def phone(g):
    d = g.context.new_cdp_session(g); d.send('DOM.enable'); d.send('CSS.enable'); out = set()
    def walk(x):
        for c in x.get('children', []) + x.get('shadowRoots', []):
            if c.get('nodeType') == 1 and c['nodeName'] not in ('INPUT', 'TEXTAREA', 'SELECT', 'SCRIPT', 'STYLE'):
                try: fs = d.send('CSS.getPlatformFontsForNode', {'nodeId': c['nodeId']})['fonts']
                except Exception as e:
                    if 'node' not in str(e).lower(): raise   # 그사이 사라진 칸은 넘어가요
                    fs = []
                if any(not f['isCustomFont'] for f in fs):
                    o = d.send('DOM.resolveNode', {'nodeId': c['nodeId']})['object']['objectId']
                    out.add(d.send('Runtime.callFunctionOn', {'objectId': o, 'functionDeclaration': "function(){return (this.id||this.className||this.tagName)+':'+this.textContent.trim().slice(0,14)}", 'returnByValue': True})['result']['value'])
            walk(c)
    walk(d.send('DOM.getDocument', {'depth': -1, 'pierce': True})['root']); return sorted(out)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    for w, h in ((360, 640), (740, 360)):
        for n, c in S.items():
            x = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, service_workers='block'); g = x.new_page(); er = []
            g.on('pageerror', lambda e: er.append(str(e)[:120])); g.on('dialog', lambda d: d.dismiss()); g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_timeout(600)
            g.evaluate('c=>{(0,eval)(c)}', c); g.wait_for_timeout(700); out = phone(g) + er
            if g.evaluate("document.documentElement.scrollWidth>innerWidth+1"): out.append('가로로 넘침')
            bad += len(out); print('❌' if out else '✅', f'{w}×{h}', n, ' / '.join(out[:8])); x.close()
    b.close()
print('문제', bad, '개')
