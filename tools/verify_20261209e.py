#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 5차 검증 — 난이도 5 기출 정리 135문항 반영 · 콤보 세트화 · 기출 배지

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261209e.py

확인 항목
  1) DB: 신규 135문항(x5*) 전부 로드 · id 중복 0 · 필수 필드 누락 0
  2) 세트: 모든 items 참조 유효 · 세트 안 문항 중복 0 · 세트 id 중복 0
  3) 출제: 난이도 5로 300회 — 15문항 · 콤보 0~5 누락 0 · 한 회차 문항 중복 0 ·
     신규 주제 세트가 실제로 출제(세트별 출제 횟수) · 라벨 이상 0
  4) 기출 배지: exam:true 56문항이 엑셀 G=O 목록과 일치 · 진행 화면 #qExam 표시/비표시 ·
     결과 문항별 목록에 기출 칩
  5) 오디오: 신규 135개 mp3 전부 200 · 5KB 이상 · manifest 827
  6) 개인정보: 신규 문항 본문에 거주 지역·가족 호칭·이름·직장 고유명사 잔존 0
  7) 콘솔 오류 0 · 실패 요청 0
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209e'))
os.makedirs(OUT, exist_ok=True)
PORT = 8161
BASE = 'http://127.0.0.1:%d/' % PORT

# 엑셀 G열이 'O'인 56문항 (엑셀 행 번호 → 새 id)
EXAM_IDS = ['x5bk01', 'x5bk04', 'x5cf03', 'x5cf04', 'x5hm01', 'x5hm02', 'x5hm03', 'x5hm05',
            'x5hm11', 'x5hm12', 'x5hw01', 'x5hw03', 'x5hw04', 'x5hw05', 'x5mu01', 'x5mu02',
            'x5mu06', 'x5mu07', 'x5mu09', 'x5mv05', 'x5mv06', 'x5pk01', 'x5pk02', 'x5pk03',
            'x5rp01', 'x5rp02', 'x5rp03', 'x5rp04', 'x5rp09', 'x5rp10', 'x5rp11', 'x5rp12',
            'x5rp13', 'x5sa01', 'x5sa02', 'x5sa03', 'x5sa04', 'x5tc01', 'x5tc02', 'x5tc03',
            'x5tc04', 'x5tc07', 'x5tr01', 'x5tr02', 'x5tr03', 'x5tr04', 'x5tr05', 'x5tr06',
            'x5tr09', 'x5tr10', 'x5tr11', 'x5tr12', 'x5tr15', 'x5wt01', 'x5wt02', 'x5wt03']

# 신규 세트 id (난이도 5에서 실제 출제되는지 세트별로 센다)
NEW_SETS = ['x5s_park', 'x5s_cafe', 'x5s_movie', 'x5s_music', 'x5s_trip_domestic',
            'x5s_trip_overseas', 'x5s_hotel', 'x5s_home', 'x5s_staycation', 'x5s_interior', 'x5s_staycation2',
            'x5d_bank', 'x5d_salon', 'x5d_housework', 'x5d_housework2', 'x5d_health',
            'x5d_health2', 'x5d_transit', 'x5d_geo', 'x5d_weather', 'x5d_weather2',
            'x5d_food', 'x5d_restaurant', 'x5d_recycling', 'x5d_tech', 'x5d_appliance',
            'x5d_cafe', 'x5d_cafe2', 'x5d_music', 'x5d_bank2', 'x5d_health3', 'x5r_travel', 'x5r_train', 'x5r_ticket', 'x5r_appliance', 'x5r_park',
            'x5r_bank', 'x5r_newjob', 'x5m_movie', 'x5m_travel', 'x5m_home', 'x5m_park',
            'x5m_cafe', 'x5a_phone', 'x5a_industry', 'x5a_movie', 'x5a_travel',
            'x5a_recycle', 'x5a_home', 'x5a_park']

PERSONAL = ['Dongtan', 'dongtan', 'my wife', 'my daughter', 'Jay', 'Woori', 'Samsung',
            'employee discount', 'employee online mall', 'employee ID', 'Mega Coffee',
            'Sarah', 'Sunghoon', 'Waters', 'Sienna', 'Anmyeondo', 'Taean']


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    console, failures, results = [], [], []

    def check(name, ok, detail=''):
        results.append(bool(ok))
        print(('  ✅ ' if ok else '  ❌ ') + name + ('' if ok else '  → ' + str(detail)))

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: console.append('[pageerror] %s' % e))
        pg.on('requestfailed', lambda r: failures.append('%s :: %s' % (r.url, r.failure)))
        pg.goto(BASE, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')

        # ---------------- 1) 신규 문항 DB ----------------
        db = pg.evaluate("""() => {
            const nw = QDB.filter(q => q.id.indexOf('x5') === 0);
            const ids = QDB.map(q => q.id);
            const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
            const bad = nw.filter(q => !q.q || !q.ko || !q.open || !Array.isArray(q.body) || q.body.length !== 3
                || !q.close || !Array.isArray(q.voc) || q.voc.length < 5
                || !q.il || !q.im || !q.ih || !Array.isArray(q.mis) || q.mis.length < 2
                || !q.cat || !q.topic || !q.fn);
            const fns = {}; nw.forEach(q => fns[q.fn] = (fns[q.fn] || 0) + 1);
            const cats = {}; nw.forEach(q => cats[q.cat] = (cats[q.cat] || 0) + 1);
            return {count: QDB.length, newCount: nw.length, dup, bad: bad.map(q => q.id),
                    ids: nw.map(q => q.id), fns, cats,
                    exam: nw.filter(q => q.exam).map(q => q.id).sort(),
                    rp: nw.filter(q => q.fn === '롤플레이').length};
        }""")
        print('     [DB] 전체 %d · 신규 %d (롤플레이 %d)' % (db['count'], db['newCount'], db['rp']))
        check('신규 135문항 로드', db['newCount'] == 135, db['newCount'])
        check('전체 id 중복 0', len(db['dup']) == 0, db['dup'][:5])
        check('신규 문항 필수 필드 누락 0', not db['bad'], db['bad'][:5])
        print('     [유형]', json.dumps(db['fns'], ensure_ascii=False))
        print('     [주제]', json.dumps(db['cats'], ensure_ascii=False))

        # ---------------- 2) 세트 참조 ----------------
        sets = pg.evaluate("""() => {
            const all = [];
            ['survey','drop','roleplay','mid','advanced'].forEach(k => COMBO_SETS[k].forEach(s => all.push([k, s])));
            const bad = [], dupIn = [], dupId = [];
            const seen = {};
            all.forEach(([k, s]) => {
                const items = s.items || [];
                items.forEach(i => { if (!QDB.some(q => q.id === i)) bad.push(k + ':' + s.id + ':' + i); });
                if (new Set(items).size !== items.length) dupIn.push(s.id);
                if (seen[s.id]) dupId.push(s.id); seen[s.id] = 1;
            });
            const counts = {}; ['survey','drop','roleplay','mid','advanced'].forEach(k => counts[k] = COMBO_SETS[k].length);
            const newOnes = all.filter(([k, s]) => s.id.indexOf('x5') === 0).map(([k, s]) => k + ':' + s.id);
            return {bad, dupIn, dupId, counts, newOnes,
                    sizes: all.filter(([k, s]) => s.id.indexOf('x5') === 0).map(s => s[1].items.length)};
        }""")
        print('     [세트]', json.dumps(sets['counts']), '신규', len(sets['newOnes']))
        check('모든 세트 items 참조 유효', not sets['bad'], sets['bad'][:5])
        check('세트 안 문항 중복 0', not sets['dupIn'], sets['dupIn'])
        check('세트 id 중복 0', not sets['dupId'], sets['dupId'])
        check('신규 50세트 (서베이11·돌발20·롤플레이7·중급5·어드밴스7)',
              len(sets['newOnes']) == 50, len(sets['newOnes']))
        check('신규 세트 문항 수 3(서베이·돌발·롤플레이) / 2(중급·어드밴스)',
              all((n == 2) == (i.split(':')[0] in ('mid', 'advanced'))
                  for i, n in zip(sets['newOnes'], sets['sizes'])),
              list(zip(sets['newOnes'], sets['sizes']))[:6])

        # ---------------- 3) 난이도 5 출제 300회 ----------------
        sim = pg.evaluate("""(newSets) => {
            const O = window.__OPIC, S = O.state;
            const base = {field: 'office', student: 'notstudent', course: 'old', housing: 'family',
                leisure: ['movie', 'park', 'cafe'], hobby: ['music'],
                exercise: ['walking', 'golf'],
                vacation: ['trip_domestic', 'trip_overseas', 'staycation']};
            const out = {runs: 0, badLen: 0, badCombo: 0, dup: 0, badLabel: 0, noNew: 0,
                         setHit: {}, qHit: {}, examHit: 0, newHit: 0};
            newSets.forEach(id => out.setHit[id] = 0);
            for (let i = 0; i < 300; i++) {
                S.mode = 'exam'; S.difficulty = 5;
                S.survey = JSON.parse(JSON.stringify(base));
                let qs;
                try { qs = O.buildExam(); } catch (e) { out.err = String(e); break; }
                const meta = S.comboMeta || [];
                out.runs++;
                if (qs.length !== 15) out.badLen++;
                const nos = meta.map(m => m.no);
                [0, 1, 2, 3, 4, 5].forEach(n => { if (nos.indexOf(n) === -1) out.badCombo++; });
                meta.forEach(m => { if (!m.label || String(m.label).indexOf('undefined') !== -1) out.badLabel++; });
                const ids = qs.map(q => q.id);
                if (new Set(ids).size !== ids.length) out.dup++;
                /* 같은 세트 id 는 comboMeta 에 라벨만 남는다 — 어떤 세트가 뽑혔는지는 문항으로 역추적 */
                newSets.forEach(sid => {
                    const s = comboSetById(sid);
                    if (s && s.items.every(x => ids.indexOf(x) !== -1)) out.setHit[sid]++;
                });
                qs.forEach(q => {
                    if (q.id.indexOf('x5') === 0) { out.newHit++; out.qHit[q.id] = (out.qHit[q.id] || 0) + 1; }
                    if (q.exam) out.examHit++;
                });
                if (!qs.some(q => q.id.indexOf('x5') === 0)) out.noNew++;
            }
            out.zeroSets = newSets.filter(id => out.setHit[id] === 0);
            out.topQ = Object.entries(out.qHit).sort((a, b) => b[1] - a[1]).slice(0, 8);
            delete out.qHit;
            return out;
        }""", NEW_SETS)
        print('     [출제] 300회 · 신규문항 %.1f개/회 · 기출문항 %.1f개/회'
              % (sim['newHit'] / max(1, sim['runs']), sim['examHit'] / max(1, sim['runs'])))
        hit_sets = [k for k, v in sim['setHit'].items() if v > 0]
        print('     [출제] 신규 세트 %d/%d 종류 등장 · 상위 %s'
              % (len(hit_sets), len(NEW_SETS), sim['topQ'][:5]))
        check('난이도 5 · 300회 전부 15문항', sim['badLen'] == 0, sim['badLen'])
        check('난이도 5 · 콤보 1~5(+14~15) 누락 0', sim['badCombo'] == 0, sim['badCombo'])
        check('난이도 5 · 한 회차 문항 중복 0', sim['dup'] == 0, sim['dup'])
        check('난이도 5 · 빈 라벨/undefined 라벨 0', sim['badLabel'] == 0, sim['badLabel'])
        check('난이도 5 · 신규 문항이 70% 이상 회차에 출제', sim['noNew'] <= sim['runs'] * 0.30, sim['noNew'])
        check('난이도 5 · 신규 세트 20종 이상 실제 출제', len(hit_sets) >= 20, sim['zeroSets'])
        check('난이도 5 · 기출(exam) 문항이 매 회차 등장', sim['examHit'] >= sim['runs'], sim['examHit'])
        check('난이도 5 · 신규 세트가 한쪽에 몰리지 않음(최다 세트 < 40%)',
              max(sim['setHit'].values()) < sim['runs'] * 0.4, max(sim['setHit'].values()))

        # ---------------- 4) 기출 배지 ----------------
        check('exam:true 56문항이 엑셀 G=O 목록과 일치',
              db['exam'] == sorted(EXAM_IDS), [x for x in db['exam'] if x not in EXAM_IDS][:5])

        # 난이도 5 모의고사를 기출 문항이 나올 때까지 최대 6회 시도해 화면 배지를 확인
        seen, first = [], None
        for attempt in range(6):
            pg.goto(BASE, wait_until='networkidle')
            pg.add_style_tag(content='.topbar{position:static !important}')
            pg.click('.diff-btn[data-diff="5"]')
            pg.click('#startBtn')
            pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
            pg.wait_for_timeout(300)
            seen = []
            for step in range(15):
                st = pg.evaluate("""() => { const S = window.__OPIC.state;
                    const q = S.questions[S.idx], el = document.querySelector('#qExam');
                    return {idx: S.idx, id: q.id, exam: !!q.exam, hidden: el.hidden,
                            text: el.textContent.trim(), color: getComputedStyle(el).color}; }""")
                seen.append(st)
                if st['exam'] and first is None:
                    pg.locator('.q-card').screenshot(path=os.path.join(OUT, '02-badge-on-question.png'))
                    first = st
                if st['idx'] >= 14:
                    break
                pg.click('#nextBtn')
                pg.wait_for_timeout(140)
            print('     [배지] 시도 %d회차 · 기출 %d문항' % (attempt + 1, sum(1 for x in seen if x['exam'])))
            if any(x['exam'] for x in seen):
                break
            pg.click('#quitBtn')
            pg.wait_for_timeout(200)
            d = pg.locator('#quitConfirm button, .modal button')
            if d.count():
                d.last.click()
            pg.wait_for_timeout(200)

        exam_rows = [x for x in seen if x['exam']]
        other_rows = [x for x in seen if not x['exam'] and x['idx'] > 0]
        check('진행 화면: 기출 배지 요소 존재',
              bool(seen) and all(x['text'] == '기출' for x in seen), seen[:1])
        check('진행 화면: 1번 워밍업에는 배지 숨김', seen and seen[0]['hidden'] is True, seen[:1])
        check('진행 화면: 기출 문항에서 배지 표시',
              bool(exam_rows) and all(not x['hidden'] for x in exam_rows),
              [(x['id'], x['hidden']) for x in exam_rows][:5])
        check('진행 화면: 일반 문항에서는 배지 숨김',
              all(x['hidden'] for x in other_rows), [(x['id'], x['hidden']) for x in other_rows][:5])

        # 결과 목록 기출 칩
        pg.click('#finishBtn')
        pg.wait_for_selector('#view-result:not([hidden])', timeout=10000)
        pg.wait_for_timeout(500)
        res = pg.evaluate("""() => ({chips: document.querySelectorAll('.qi-exam').length,
            rows: document.querySelectorAll('.qi').length,
            examInExam: (window.__OPIC.state.questions || []).filter(q => q.exam).length})""")
        print('     [결과] 문항 %d · 기출 칩 %d · 출제 기출 %d' % (res['rows'], res['chips'], res['examInExam']))
        check('결과 문항별 목록: 기출 칩 표시', res['chips'] == res['examInExam'] and res['chips'] > 0, res)
        pg.screenshot(path=os.path.join(OUT, '03-result-badges.png'), full_page=False)
        lst = pg.locator('#resultList, .result-list')
        if lst.count():
            lst.first.screenshot(path=os.path.join(OUT, '04-result-list.png'))

        # ---------------- 5) 오디오 ----------------
        audio = pg.evaluate("""async (ids) => {
            const man = await (await fetch('audio/manifest.json')).json();
            const miss = [], small = [];
            for (const id of ids) {
                const r = await fetch('audio/' + id + '.mp3');
                if (r.status !== 200) { miss.push(id); continue; }
                const bl = (await r.blob()).size;
                if (bl < 5000) small.push(id);
            }
            return {manCount: Object.keys(man).length, miss, small};
        }""", db['ids'])
        print('     [오디오] manifest %d · 누락 %d' % (audio['manCount'], len(audio['miss'])))
        check('신규 135개 mp3 전부 존재', not audio['miss'], audio['miss'][:8])
        check('신규 mp3 용량 5KB 이상', not audio['small'], audio['small'][:8])
        check('manifest 827개', audio['manCount'] == 827, audio['manCount'])

        # ---------------- 6) 개인정보 잔존 ----------------
        leak = pg.evaluate("""(pat) => {
            const out = [];
            QDB.filter(q => q.id.indexOf('x5') === 0).forEach(q => {
                const blob = [q.q, q.ko, q.open, (q.body || []).join(' '), q.close,
                              (q.voc || []).join(' '), q.il, q.im, q.ih, (q.mis || []).join(' ')].join(' ');
                pat.forEach(p => { if (blob.indexOf(p) !== -1) out.push(q.id + ':' + p); });
            });
            return out;
        }""", PERSONAL)
        print('     [개인정보] 잔존 %d' % len(leak))
        check('신규 문항에 개인 식별 표현 잔존 0', not leak, leak[:8])

        # ---------------- 7) 콘솔·요청 ----------------
        real_failures = [f for f in failures if 'ERR_ABORTED' not in f]
        check('콘솔 오류 없음', not console, console[:5])
        check('실패한 요청 없음(음원 중단 제외)', not real_failures, real_failures[:5])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
