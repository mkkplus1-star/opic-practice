#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""STT 받아쓰기 문장 구분 · 문장 수 카운터 스크린샷 (일회성)

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/shot_stt_count.py
"""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209c'))
PORT = 8152

TEXT = ("I usually go to the park near my home on weekends and then I walk around the small trail for about an hour "
        "so I feel much better after that but last Saturday it was raining actually I still went there with my wife "
        "because we both like the quiet air and then we had coffee near the gate so it was a good day overall")

handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
httpd = ThreadingHTTPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.goto('http://127.0.0.1:%d/' % PORT, wait_until='networkidle')
    pg.add_style_tag(content='.topbar{position:static !important}')
    pg.evaluate("""() => { const S = window.__OPIC.state;
        S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                    leisure:['movie','park','cafe','beach','shopping','camping'], hobby:['music','reading'],
                    exercise:['jogging'], vacation:['trip_domestic','trip_overseas','staycation']}; }""")
    pg.click('.diff-btn[data-diff="5"]')
    pg.click('#startBtn')
    pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
    pg.wait_for_timeout(400)
    pg.click('#nextBtn')          # 1번 워밍업 건너뛰기
    pg.wait_for_timeout(400)
    # 안드로이드 STT처럼 마침표 없이 들어온 답변을 그대로 넣고 문장 수 표시를 확인
    pg.fill('#answerBox', TEXT)
    pg.wait_for_timeout(300)
    print('counter:', pg.inner_text('#wordCount'))
    print('splitSents:', pg.evaluate("() => window.__OPIC.splitSents(document.querySelector('#answerBox').value)"))
    pg.screenshot(path=os.path.join(OUT, '06-stt-sentence-count.png'))
    b.close()
