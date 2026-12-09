#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""라이브 배포 검증 — 난이도 5 기출 135문항·기출 배지가 실제 사이트에서 뜨는지

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_live_20261209e.py
  OUT 기본값: downloads/opic-verify-20261209e
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://mkkplus1-star.github.io/opic-practice/')
OUT = os.environ.get('OUT', os.path.abspath(os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '..',
    'downloads', 'opic-verify-20261209e')))
os.makedirs(OUT, exist_ok=True)

results = []


def check(name, ok, detail=''):
    results.append(bool(ok))
    print(('  ✅ ' if ok else '  ❌ ') + name + ('' if ok else '  → ' + str(detail)))


def main():
    console = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: console.append('[pageerror] %s' % e))
        pg.goto(BASE, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')

        meta = pg.evaluate("""() => ({qdb: QDB.length, exam: QDB.filter(q => q.exam).length,
            newQ: QDB.filter(q => q.id.indexOf('x5') === 0).length,
            sets: ['survey','drop','roleplay','mid','advanced'].reduce((o,k)=>(o[k]=COMBO_SETS[k].length,o),{}),
            badge: !!document.querySelector('#qExam')})""")
        print('     [라이브] QDB %d · 신규 %d · 기출 %d · 세트 %s'
              % (meta['qdb'], meta['newQ'], meta['exam'], json.dumps(meta['sets'])))
        check('라이브: 827문항 · 신규 135문항', meta['qdb'] == 827 and meta['newQ'] == 135, meta)
        check('라이브: 기출 배지 요소 · exam 56문항', meta['badge'] and meta['exam'] == 56, meta)

        runs = []
        badge_shot = False
        attempt = 0
        while len(runs) < 3 and attempt < 12:
            attempt += 1
            pg.goto(BASE, wait_until='networkidle')
            pg.add_style_tag(content='.topbar{position:static !important}')
            pg.click('.diff-btn[data-diff="5"]')
            pg.click('#startBtn')
            pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
            pg.wait_for_timeout(500)
            info = pg.evaluate("""() => { const S = window.__OPIC.state;
                return {n: S.questions.length, labels: S.comboMeta.map(m => m.label),
                        ids: S.questions.map(q => q.id), exam: S.questions.map(q => !!q.exam)}; }""")
            exn = len([x for x in info['exam'] if x])
            # 기출 문항이 없는 회차는 배지를 확인할 수 없으므로 건너뛴다
            if exn == 0 and len(runs) >= 1:
                pg.click('#quitBtn')
                pg.wait_for_timeout(200)
                continue
            newn = len([x for x in info['ids'] if x.startswith('x5')])
            print('     [라이브 %d회] %d문항 · 신규 %d · 기출 %d · %s'
                  % (len(runs) + 1, info['n'], newn, exn, ' / '.join(info['labels'][1:6])))
            badge_ok = True
            if exn:
                for step in range(15):
                    st = pg.evaluate("""() => { const S = window.__OPIC.state;
                        const q = S.questions[S.idx], el = document.querySelector('#qExam');
                        return {idx: S.idx, id: q.id, exam: !!q.exam, hidden: el.hidden}; }""")
                    if st['exam']:
                        if st['hidden']:
                            badge_ok = False
                        else:
                            pg.locator('.q-card').screenshot(
                                path=os.path.join(OUT, '05-live-badge-%d.png' % (len(runs) + 1)))
                            badge_shot = True
                            break
                    if st['idx'] >= 14:
                        break
                    pg.click('#nextBtn')
                    pg.wait_for_timeout(170)
            info['badge_ok'] = badge_ok
            if not runs:
                pg.screenshot(path=os.path.join(OUT, '06-live-exam-q1.png'), full_page=False)
            runs.append(info)

        check('라이브: 난이도 5 · 3회 모두 15문항', all(r['n'] == 15 for r in runs), [r['n'] for r in runs])
        check('라이브: 신규 135문항이 3회 중 2회 이상 출제',
              sum(1 for r in runs if any(x.startswith('x5') for x in r['ids'])) >= 2,
              [[x for x in r['ids'] if x.startswith('x5')] for r in runs])
        check('라이브: 기출 문항이 최소 1회 출제', any(any(x for x in r['exam']) for r in runs),
              [sum(1 for x in r['exam'] if x) for r in runs])
        check('라이브: 기출 배지가 화면에 표시', badge_shot and all(r['badge_ok'] for r in runs),
              [(r['badge_ok'], sum(1 for x in r['exam'] if x)) for r in runs])
        check('라이브: 콘솔 오류 없음', not console, console[:5])

        with open(os.path.join(OUT, 'live-report.json'), 'w', encoding='utf-8') as f:
            json.dump(runs, f, ensure_ascii=False, indent=1)
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
