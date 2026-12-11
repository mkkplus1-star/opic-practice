#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""검증 문항 전면 교체(2026-12-10) 검증 — 로컬/라이브 공용

  로컬:  python3 -m http.server 8080 &  →  BASE=http://localhost:8080/ python3 tools/verify_20261210.py
  라이브: LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261210.py

확인 항목
  1) QDB 454문항 · 콤보 154세트(서베이 60·돌발 43·롤플레이 20·중급 13·어드밴스 18)
  2) '기출' 배지 요소·exam 속성·화면 문구가 남아 있지 않음
  3) 세트 문항이 QDB 에 모두 존재하고, 세트 안에 중복 문항이 없음
  4) 난이도 5 모의고사를 3회 끝까지: 15문항 · 콤보 4개 이상 · 문항 id 가 전부 QDB 소속
  5) 엑셀(x5…) 문항의 새 모범 답안이 화면에 표시되고, 사용자 원문 표현이 남아 있지 않음
  6) 콘솔 오류 0건 · 스크린샷 저장
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://mkkplus1-star.github.io/opic-practice/')
OUT = os.environ.get('OUT', os.path.abspath(os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '..',
    'downloads', 'opic-verify-20261210')))
os.makedirs(OUT, exist_ok=True)

EXPECT = {'survey': 60, 'drop': 43, 'roleplay': 20, 'mid': 13, 'advanced': 18}
EXPECT_QDB = 454

# 사용자가 엑셀에 쓴 답변 문장 조각 — 새 답변에 남아 있으면 안 된다.
USER_PHRASES = ['Yeah, that', 'rooftop cafe', 'Dongtan', 'massage chair',
                'about it!', 'To be honest, before going on a trip']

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

        meta = pg.evaluate("""() => ({
            qdb: QDB.length,
            examField: QDB.filter(q => q.exam).length,
            sets: ['survey','drop','roleplay','mid','advanced'].reduce((o,k)=>(o[k]=COMBO_SETS[k].length,o),{}),
            setItems: ['survey','drop','roleplay','mid','advanced'].reduce((o,k)=>{
                o[k] = COMBO_SETS[k].reduce((a,s)=>a.concat(s.items),[]); return o; },{}),
            dupInSet: ['survey','drop','roleplay','mid','advanced'].reduce((o,k)=>{
                o[k] = COMBO_SETS[k].filter(s => new Set(s.items).size !== s.items.length).map(s=>s.id); return o; },{}),
            ids: QDB.map(q=>q.id),
            badgeEl: !!document.querySelector('#qExam'),
            badgeCss: Array.from(document.styleSheets).some(ss => {
                try { return Array.from(ss.cssRules).some(r => /tag-exam|qi-exam/.test(r.selectorText||'')); }
                catch (e) { return false; } }),
            badgeEls: Array.from(document.querySelectorAll('body *')).filter(el =>
                el.children.length === 0 && el.textContent.trim() === '기출').length
        })""")
        print('     [%s] QDB %d · 세트 %s' % (BASE, meta['qdb'], json.dumps(meta['sets'])))
        check('QDB %d문항' % EXPECT_QDB, meta['qdb'] == EXPECT_QDB, meta['qdb'])
        # 2026-12-10 오후 보강 문항이 실제로 로드되고 음원이 있는지
        b_sources = json.load(open(os.path.join(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'work', 'audit', 'b_sources.json'),
            encoding='utf-8'))
        new_ids = sorted(b_sources)
        loaded = pg.evaluate("(ids) => ids.filter(id => QDB.some(q => q.id === id))", new_ids)
        check('보강 %d문항 전부 로드' % len(new_ids), len(loaded) == len(new_ids), sorted(set(new_ids) - set(loaded)))
        missing_audio = pg.evaluate("""async (ids) => {
            const bad = [];
            for (const id of ids) {
                try { const r = await fetch('audio/' + id + '.mp3', { method: 'HEAD' }); if (!r.ok) bad.push(id + ':' + r.status); }
                catch (e) { bad.push(id + ':ERR'); }
            }
            return bad; }""", new_ids)
        check('보강 문항 음원 %d개 응답' % len(new_ids), not missing_audio, missing_audio[:8])
        check('콤보 세트 구성 %s' % json.dumps(EXPECT), meta['sets'] == EXPECT, meta['sets'])
        check('exam 속성 0건', meta['examField'] == 0, meta['examField'])
        check('기출 배지 요소 없음', not meta['badgeEl'], meta['badgeEl'])
        check('기출 배지 CSS 없음', not meta['badgeCss'], meta['badgeCss'])
        check('화면에 "기출" 배지 없음', meta['badgeEls'] == 0, meta['badgeEls'])

        ids = set(meta['ids'])
        missing = {k: [i for i in v if i not in ids] for k, v in meta['setItems'].items()}
        missing = {k: v for k, v in missing.items() if v}
        dupes = {k: v for k, v in meta['dupInSet'].items() if v}
        check('세트 문항이 QDB 에 모두 존재', not missing, missing)
        check('세트 안 중복 문항 없음', not dupes, dupes)

        runs = []
        shot_answer = False
        for n in range(3):
            pg.goto(BASE, wait_until='networkidle')
            pg.add_style_tag(content='.topbar{position:static !important}')
            pg.click('.diff-btn[data-diff="5"]')
            pg.click('#startBtn')
            pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
            pg.wait_for_timeout(400)
            info = pg.evaluate("""() => { const S = window.__OPIC.state;
                return {n: S.questions.length,
                        labels: S.comboMeta.map(m => m.label),
                        ids: S.questions.map(q => q.id),
                        combos: Array.from(new Set(S.comboMeta.map(m => m.no))).length}; }""")
            print('     [회차 %d] %d문항 · 콤보 %d · %s'
                  % (n + 1, info['n'], info['combos'], ' / '.join(info['labels'][:6])))
            runs.append(info)
            if n == 0:
                pg.screenshot(path=os.path.join(OUT, '01-exam-first.png'))
            # 엑셀 문항(x5…)이 나오는 문항까지 넘겨 모범 답안을 캡처
            for step in range(14):
                st = pg.evaluate("""() => { const S = window.__OPIC.state;
                    return {idx: S.idx, id: S.questions[S.idx].id,
                            fn: S.questions[S.idx].fn, hasOpen: !!S.questions[S.idx].open}; }""")
                if st['id'].startswith('x5'):
                    pg.click('#nextBtn')
                    pg.wait_for_timeout(200)
                    continue
                if not shot_answer and st['hasOpen'] and st['idx'] < 12:
                    pg.locator('.q-card').screenshot(path=os.path.join(OUT, '02-question-card-%d.png' % (n + 1)))
                    shot_answer = True
                if st['idx'] >= 14:
                    break
                pg.click('#nextBtn')
                pg.wait_for_timeout(160)
            pg.click('#quitBtn')
            pg.wait_for_timeout(250)

        check('3회 모두 15문항', all(r['n'] == 15 for r in runs), [r['n'] for r in runs])
        check('3회 모두 콤보 5개 구성', all(r['combos'] >= 5 for r in runs), [r['combos'] for r in runs])
        check('모든 문항 id 가 QDB 소속', all(set(r['ids']) <= ids for r in runs))
        check('회차마다 콤보 주제가 4가지 이상', all(len(set(r['labels'])) >= 4 for r in runs),
              [len(set(r['labels'])) for r in runs])
        check('모범 답안 카드 캡처', shot_answer)

        # 데이터 정적 점검: 사용자 답변 문장 조각이 남아 있는지
        left = pg.evaluate("""(phrases) => {
            const txt = QDB.map(q => [q.open, (q.body||[]).join(' '), q.close, q.ih].join(' ')).join(' ');
            return phrases.filter(p => txt.indexOf(p) !== -1); }""", USER_PHRASES)
        check('사용자 답변 문장 잔여 없음', not left, left)

        check('콘솔 오류 없음', not console, console[:5])

        json.dump({'base': BASE, 'meta': {k: meta[k] for k in ('qdb', 'sets', 'examField')},
                   'runs': runs, 'console': console},
                  open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
