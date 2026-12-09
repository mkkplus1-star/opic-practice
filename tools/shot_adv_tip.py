#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""14번(어드밴스) 화면 팁 스크린샷 — AL 변별 안내 확인용 (일회성)

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/shot_adv_tip.py
"""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209c'))
PORT = 8151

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
    pg.wait_for_timeout(500)
    for _ in range(16):
        if pg.evaluate("() => window.__OPIC.state.idx") >= 13:
            break
        pg.click('#nextBtn')
        pg.wait_for_timeout(60)
    pg.wait_for_timeout(500)
    print(pg.inner_text('#qTip'))
    pg.screenshot(path=os.path.join(OUT, '05-adv-q14-tip.png'))
    b.close()
