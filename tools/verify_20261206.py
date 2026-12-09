#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-06 보강 검증 — 손님 초대·집들이 / 기기 대여·고장 / 미용실 2차 / 약속 취소

  python3 tools/verify_20261206.py

확인 항목
  1) QDB 632문항 · 콤보 170세트, 신규 7세트의 문항 id·유형 순서
  2) 신규 21문항 음원이 manifest 에 있고 실제로 내려와 재생 가능(duration>0)
  3) 실제 출제 엔진(buildExam)을 300회 돌려 신규 세트 7개가 모두 출제되는지
  4) 실제 화면에서 신규 세트(돌발 손님 초대 · 롤플레이 집들이)가 렌더링되고
     질문 음성이 걸리며, 답변 입력 후 자동 채점 결과가 나오는지
  5) 스크린샷 저장
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261206'))
os.makedirs(OUT, exist_ok=True)
PORT = 8137
BASE = 'http://127.0.0.1:%d/' % PORT

NEW_DROP = {'dr_guests': ['gu01', 'gu02', 'gu03'],
            'dr_device': ['de01', 'de02', 'de03'],
            'dr_salon2': ['sa201', 'sa202', 'sa203']}
NEW_RP = {'rp_guests': ['rp231', 'rp232', 'rp233'],
          'rp_houseguest': ['rp234', 'rp235', 'rp236'],
          'rp_devicerental': ['rp237', 'rp238', 'rp239'],
          'rp_familyplan': ['rp240', 'rp241', 'rp242']}
NEW_IDS = [i for v in list(NEW_DROP.values()) + list(NEW_RP.values()) for i in v]

answers = results = None


def check(label, ok, detail=''):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + label + ('' if not detail else ' :: ' + str(detail)))


STRONG = ("I have people over about once a month, and my preparation is mostly cleaning one room and buying more food than anyone can eat. "
          "First of all, I move the table to the window and bring out the chairs that usually live in the closet. "
          "For the food, I cook two dishes I know well and order one thing from outside, so there is always something good on the table. "
          "People arrive around six and leave around ten, and the last hour is always tea and the same stories. "
          "Honestly, the food matters less than the table being big enough for everyone to sit at once.")


def main():
    global results
    results = []
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    console, failures = [], []

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: console.append('[pageerror] %s' % e))
        pg.on('requestfailed', lambda r: failures.append('%s :: %s' % (r.url, r.failure)))
        pg.goto(BASE, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')

        # ---- 1) 데이터 ----
        meta = pg.evaluate("""() => ({
            count: QDB.length,
            sets: ['survey','drop','roleplay','advanced'].reduce((o,k)=>(o[k]=COMBO_SETS[k].length,o),{}),
            drop: COMBO_SETS.drop.filter(s=>s.id.startsWith('dr_guests')||s.id.startsWith('dr_device')||s.id.startsWith('dr_salon2'))
                  .map(s=>({id:s.id,label:s.label,items:s.items,fns:s.items.map(i=>(QDB.find(q=>q.id===i)||{}).fn)})),
            rp: COMBO_SETS.roleplay.filter(s=>['rp_guests','rp_houseguest','rp_devicerental','rp_familyplan'].indexOf(s.id)>-1)
                .map(s=>({id:s.id,label:s.label,items:s.items,subs:s.items.map(i=>(QDB.find(q=>q.id===i)||{}).sub)}))
        })""")
        check('QDB 632문항 이상', meta['count'] >= 632, meta['count'])
        check('세트 170 (돌발50·롤플레이30)', meta['sets']['drop'] == 50 and meta['sets']['roleplay'] == 30, meta['sets'])
        check('신규 돌발 3세트 유형 순서', [s['fns'] for s in meta['drop']] ==
              [['묘사', '비교', '과거경험']] * 3, meta['drop'])
        check('신규 롤플레이 4세트 sub 순서', [s['subs'] for s in meta['rp']] ==
              [['ask', 'solve', 'exp'], ['ask', 'solve', 'exp'], ['ask', 'solve', 'exp'], ['ask', 'alt', 'exp']], meta['rp'])

        # ---- 2) 음원 ----
        audio = pg.evaluate("""async (ids) => {
            const man = await (await fetch('audio/manifest.json')).json();
            const keys = Array.isArray(man) ? man.map(x => x.id || x) : Object.keys(man);
            const out = {missing: ids.filter(i => !keys.includes(i)), bytes: {}, dur: {}};
            for (const id of ids) {
                const r = await fetch('audio/' + id + '.mp3');
                out.bytes[id] = r.ok ? (await r.blob()).size : 0;
                const a = new Audio('audio/' + id + '.mp3');
                a.preload = 'auto';
                out.dur[id] = await new Promise(res => {
                    a.onloadedmetadata = () => res(Math.round(a.duration * 10) / 10);
                    a.onerror = () => res(0);
                    setTimeout(() => res(0), 4000);
                });
            }
            return out;
        }""", NEW_IDS)
        check('manifest 에 신규 21개 포함', not audio['missing'], audio['missing'])
        check('신규 음원 21개 모두 수신(>20KB)', all(v > 20000 for v in audio['bytes'].values()),
              {k: v for k, v in audio['bytes'].items() if v <= 20000})
        check('신규 음원 21개 재생 길이 확인', all(v > 1 for v in audio['dur'].values()),
              {k: v for k, v in audio['dur'].items() if v <= 1})

        # ---- 3) 출제 엔진 300회 ----
        reach = pg.evaluate("""() => {
            const seen = {};
            for (let i = 0; i < 300; i++) {
                window.__OPIC.buildExam();
                const m = window.__OPIC.state.comboMeta || [];
                m.forEach(x => { if (x.label.indexOf('돌발 · ') === 0 || x.label.indexOf('롤플레이 · ') === 0) {
                    const key = x.label.replace('돌발 · ', '').replace('롤플레이 · ', '');
                    seen[key] = (seen[key] || 0) + 1;
                }});
            }
            return seen;
        }""")
        want = ['손님 초대·집들이', '기기 대여·고장', '미용실·스타일과 가격',
                '집들이 준비·손님 맞이', '집들이 초대받기', '기기 대여·반납 문제', '가족 사정으로 약속 취소']
        check('신규 7세트 모두 300회 안에 출제', all(w in reach for w in want),
              {w: reach.get(w, 0) for w in want})

        # ---- 4) 실제 화면: 신규 세트를 앞에 두고 출제(테스트 페이지만 조작) ----
        forced = pg.evaluate("""() => {
            // 테스트 전용: 선택 순서만 고정한다. 앱 코드·데이터는 바꾸지 않는다.
            const drop = COMBO_SETS.drop.filter(s => s.id === 'dr_guests');
            const rest = COMBO_SETS.drop.filter(s => s.id !== 'dr_guests');
            drop[0].topics = [];
            COMBO_SETS.drop = drop.concat(rest);
            const rp = COMBO_SETS.roleplay.filter(s => s.id === 'rp_guests');
            const rest2 = COMBO_SETS.roleplay.filter(s => s.id !== 'rp_guests');
            COMBO_SETS.roleplay = rp.concat(rest2);
            Math.random = () => 0;
            return COMBO_SETS.drop[0].id + ' / ' + COMBO_SETS.roleplay[0].id;
        }""")
        check('출제 순서 고정(테스트용)', forced == 'dr_guests / rp_guests', forced)

        pg.click('#startBtn')
        pg.wait_for_selector('#view-exam:not([hidden])')
        total = int(pg.inner_text('#qTotal'))
        labels = pg.evaluate("() => (window.__OPIC.state.comboMeta || []).map(x => x.label)")
        check('모의고사 15문항', total == 15, total)
        check('돌발 자리에 손님 초대·집들이', any(l == '돌발 · 손님 초대·집들이' for l in labels), labels)
        check('롤플레이 자리에 집들이 준비·손님 맞이', any(l == '롤플레이 · 집들이 준비·손님 맞이' for l in labels), labels)

        shot_gu = shot_rp = None
        for i in range(total):
            qid = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].id")
            if qid == 'gu01' and not shot_gu:
                pg.wait_for_timeout(900)
                src = pg.evaluate("window.__OPIC.state.audEl && window.__OPIC.state.audEl.src")
                dur = pg.evaluate("""() => new Promise(res => {
                    const a = window.__OPIC.state.audEl;
                    if (!a) return res(0);
                    if (a.duration) return res(a.duration);
                    a.onloadedmetadata = () => res(a.duration);
                    setTimeout(() => res(a.duration || 0), 3000);
                })""")
                check('화면 문항 = gu01 · 음원 경로', src and src.endswith('/audio/gu01.mp3'), src)
                check('화면에서 gu01 음원 로드(duration>1s)', dur > 1, dur)
                shot_gu = os.path.join(OUT, 'exam-guests-drop-1440.png')
                pg.screenshot(path=shot_gu)
            if qid == 'rp231' and not shot_rp:
                pg.wait_for_timeout(600)
                head = pg.inner_text('#qFn')
                srcr = pg.evaluate("window.__OPIC.state.audEl && window.__OPIC.state.audEl.src")
                check('롤플레이 화면 유형 표기 = 질문하기', '질문' in head, head)
                check('화면 문항 = rp231 · 음원 경로', srcr and srcr.endswith('/audio/rp231.mp3'), srcr)
                shot_rp = os.path.join(OUT, 'exam-guests-roleplay-1440.png')
                pg.screenshot(path=shot_rp)
            pg.fill('#answerBox', STRONG)
            if i < total - 1:
                pg.click('#nextBtn')
                pg.wait_for_timeout(150)
            else:
                pg.click('#finishBtn')

        pg.wait_for_selector('#view-result:not([hidden])', timeout=10000)
        pg.wait_for_timeout(500)
        band = pg.inner_text('#bandText')
        body = pg.inner_text('#view-result')
        auto = pg.evaluate("() => ({auto: window.__OPIC.state.result.auto, total: window.__OPIC.state.result.finalTotal})")
        a = auto['auto'] or {}
        check('자동 채점 결과 생성(4대 영역 + 총점)', isinstance(a, dict) and all(isinstance(a.get(k), (int, float)) for k in ('fn', 'ctx', 'acc', 'fl')) and auto['total'] > 0, auto)
        check('자가 점검 제거 유지', '자가 점검' not in body and pg.locator('#selfGrid').count() == 0)
        shot_res = os.path.join(OUT, 'result-1440.png')
        pg.screenshot(path=shot_res, full_page=True)

        print('BAND:', band)
        check('콘솔 오류 없음', not console, console[:5])
        check('실패 요청 없음', not failures, failures[:5])
        ctx.close()
        b.close()

    httpd.shutdown()
    print('\nSHOTS:', json.dumps([p for p in [shot_gu, shot_rp, shot_res] if p], ensure_ascii=False))
    print('결과: %d/%d PASS' % (sum(results), len(results)))
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
