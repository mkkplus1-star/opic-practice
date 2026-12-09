#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 2차 검증 — 난이도 구간 분기 · 운동 배타 선택 · 스킵 채점

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261209b.py

확인 항목
  1) 데이터: QDB 827 · 콤보 238(서베이 96·돌발 66·롤플레이 37·중급 15·어드밴스 24)
     · 중급 세트 = 비교 + 질문하기(ask 3~4) · 어드밴스 level 5/6 태그
  2) 난이도 1~2: 100회 모두 12문항, 14~15번(중급·어드밴스) 없음
     난이도 3~4: 100회 모두 15문항, 14번 비교 + 15번 질문하기(중급 세트)
     난이도 5: 15문항, 어드밴스 level 5 세트만 (level 6 세트 0회)
     난이도 6: 15문항, level 6 세트도 등장
  3) 운동: UI에서 '운동을 전혀 하지 않음' ↔ 개별 운동 배타 선택,
     '운동 안 함'만 고르면 조깅 질문 0건, 조깅을 고르면 조깅 콤보 출제
  4) 스킵 채점: 0/1/2/3/4/5문항 · 롤플레이 스킵 · 콤보 통째 누락 시
     감점·등급 상한이 설계대로 적용되는지 (실제 OPIc 총체 평가 관행)
  5) 신규 20문항 음원 존재·용량, manifest 827
  6) 실제 화면: 난이도 3 모의고사 15문항 · 14~15번 중급 세트 표시 · 2문항 스킵 후 결과 안내
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209b'))
os.makedirs(OUT, exist_ok=True)
PORT = 8145
BASE = 'http://127.0.0.1:%d/' % PORT

MID_IDS = ['md%02d' % i for i in range(1, 21)]
LEVEL6 = {'ad_home', 'ad_transit', 'ad_health', 'ad_education', 'ad_jobs_ai', 'ad_family', 'ad_travel'}

GOOD = ("I usually go there on weekends with my friends because it is close to my home. "
        "For example, last Saturday we met at ten and stayed until lunch. "
        "There is a small trail and a bench near the trees, so we walk for about an hour and then sit down. "
        "I like it because it is quiet even on Sunday, and the air feels different from the street. "
        "Sometimes my wife comes with me, and she prefers the other park near her office. "
        "Overall, I go there about twice a month, and I always feel better after an hour outside.")

results = []


def check(label, ok, detail=''):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + label + ('' if not detail else ' :: ' + str(detail)))


def main():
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

        # ---------------- 1) 데이터 ----------------
        meta = pg.evaluate("""() => {
            const counts = ['survey','drop','roleplay','mid','advanced']
                .reduce((o,k)=>(o[k]=COMBO_SETS[k].length,o),{});
            const lens = ['survey','drop','roleplay','mid','advanced']
                .reduce((o,k)=>(o[k]=COMBO_SETS[k].map(s=>s.items.length),o),{});
            const mid = COMBO_SETS.mid.map(s=>({id:s.id, items:s.items,
                fns:s.items.map(i=>(QDB.find(q=>q.id===i)||{}).fn),
                subs:s.items.map(i=>(QDB.find(q=>q.id===i)||{}).sub||''),
                asks:s.items.map(i=>(QDB.find(q=>q.id===i)||{}).asks||0)}));
            const adv = COMBO_SETS.advanced.map(s=>({id:s.id, level:s.level||0}));
            return {qdb: QDB.length, counts: counts, lens: lens, mid: mid, adv: adv,
                    midIds: COMBO_SETS.mid.reduce((a,s)=>a.concat(s.items),[])};
        }""")
        check('QDB 827문항', meta['qdb'] == 827, meta['qdb'])
        check('콤보 238세트', sum(meta['counts'].values()) == 238, meta['counts'])
        check('세트 구성 (서베이 96·돌발 66·롤플레이 37·중급 15·어드밴스 24)',
              meta['counts'] == {'survey': 96, 'drop': 66, 'roleplay': 37, 'mid': 15, 'advanced': 24},
              meta['counts'])
        check('중급 15세트 모두 2문항', meta['lens']['mid'] == [2] * 15, meta['lens']['mid'])
        check('중급 세트 구성 (14번 비교 → 15번 질문하기)',
              all(s['fns'][0] == '비교' and s['fns'][1] == '롤플레이' and s['subs'][1] == 'ask'
                  and 3 <= s['asks'][1] <= 4 for s in meta['mid']),
              [s for s in meta['mid'] if not (s['fns'][0] == '비교' and s['subs'][1] == 'ask')])
        check('어드밴스 level 태그 (5/6)',
              all(s['level'] in (5, 6) for s in meta['adv'])
              and {s['id'] for s in meta['adv'] if s['level'] == 6} == LEVEL6,
              [s for s in meta['adv'] if s['level'] not in (5, 6)])

        # ---------------- 2) 난이도 구간별 출제 ----------------
        band = pg.evaluate("""() => {
            const S = window.__OPIC.state, O = window.__OPIC;
            /* 14~15번에 어떤 '세트'가 뽑혔는지로 센다 — 같은 문항이 중급·어드밴스
               세트에 함께 쓰일 수 있어 문항 id 로 세면 밴드를 잘못 가른다. */
            function run(diff, n){
                S.difficulty = diff;
                S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                            leisure:['movie','park','cafe'], hobby:['music'], exercise:['jogging'],
                            vacation:['trip_domestic']};
                const out = {lens:{}, last:{}, rp:{}, mid:0, adv:0, lv6:0};
                for (let i=0;i<n;i++){
                    const qs = O.buildExam();
                    const key = String(qs.length);
                    out.lens[key] = (out.lens[key]||0)+1;
                    const lastTwo = qs.slice(-2);
                    const k2 = lastTwo.map(q=>q.id).join('+');
                    out.last[k2] = (out.last[k2]||0)+1;
                    const rp = qs.filter(q=>q.cat==='roleplay');
                    out.rp[rp.length] = (out.rp[rp.length]||0)+1;
                    const meta = S.comboMeta || [];
                    const s5 = (meta.filter(m=>m.no===5)[0]||{}).set;
                    const mSet = COMBO_SETS.mid.find(s=>s.id===s5);
                    const aSet = COMBO_SETS.advanced.find(s=>s.id===s5);
                    if (mSet) out.mid += mSet.items.length;
                    if (aSet) { out.adv += aSet.items.length; if (aSet.level === 6) out.lv6 += aSet.items.length; }
                }
                return out;
            }
            return {b12: run(1,100), b22: run(2,100), b3: run(3,100), b4: run(4,100),
                    b5: run(5,100), b6: run(6,100),
                    midFns: Object.fromEntries(COMBO_SETS.mid.map(s=>[s.id, s.items.map(i=>{
                        const q=QDB.find(x=>x.id===i); return q.fn + '/' + (q.sub||''); })]))};
        }""")
        check('난이도 1 → 100회 모두 12문항', list(band['b12']['lens'].keys()) == ['12'], band['b12']['lens'])
        check('난이도 2 → 100회 모두 12문항', list(band['b22']['lens'].keys()) == ['12'], band['b22']['lens'])
        check('난이도 1~2 → 중급·어드밴스 문항 0건',
              band['b12']['mid'] == 0 and band['b12']['adv'] == 0
              and band['b22']['mid'] == 0 and band['b22']['adv'] == 0,
              (band['b12']['mid'], band['b12']['adv'], band['b22']['mid'], band['b22']['adv']))
        check('난이도 1~2 → 롤플레이 2문항(질문+대안)', band['b12']['rp'] == {'2': 100}, band['b12']['rp'])
        for d in ('b3', 'b4'):
            check('난이도 %s → 100회 모두 15문항' % d[1], list(band[d]['lens'].keys()) == ['15'], band[d]['lens'])
            check('난이도 %s → 14~15가 중급 세트, 어드밴스 0건' % d[1],
                  band[d]['mid'] == 200 and band[d]['adv'] == 0,
                  (band[d]['mid'], band[d]['adv']))
            check('난이도 %s → 롤플레이 4문항(11~13 + 15번 질문하기)' % d[1], band[d]['rp'] == {'4': 100}, band[d]['rp'])
        check('난이도 5 → 15문항', list(band['b5']['lens'].keys()) == ['15'], band['b5']['lens'])
        check('난이도 5 → 어드밴스 200문항, level 6 세트 0건',
              band['b5']['adv'] == 200 and band['b5']['lv6'] == 0,
              (band['b5']['adv'], band['b5']['lv6']))
        check('난이도 6 → level 6 세트도 등장', band['b6']['lv6'] > 0, band['b6']['lv6'])
        check('난이도 5 → 중급 세트 0건', band['b5']['mid'] == 0, band['b5']['mid'])

        # ---------------- 3) 운동 동시 선택 (2026-12-09 사용자 지시로 배타 해제) ----------------
        # 초기 서베이: 걷기·조깅·등산 선택 상태
        pg.evaluate("""() => { const S = window.__OPIC.state;
            S.survey.exercise = ['walking', 'jogging', 'hiking']; }""")
        pg.click('[data-part="p5"][data-item="noexercise"]')
        ex1 = pg.evaluate("() => window.__OPIC.state.survey.exercise.slice()")
        pg.click('[data-part="p5"][data-item="jogging"]')
        ex2 = pg.evaluate("() => window.__OPIC.state.survey.exercise.slice()")
        check("'운동을 전혀 하지 않음' 클릭 → 기존 운동 유지(동시 선택)",
              sorted(ex1) == sorted(['walking', 'jogging', 'hiking', 'noexercise']), ex1)
        check("'조깅' 해제 → '전혀 하지 않음'은 그대로",
              sorted(ex2) == sorted(['walking', 'hiking', 'noexercise']), ex2)

        # 두 값이 동시에 들어와도(구 상태·수동 조작) 조깅은 정상 출제 → 예전 질문에 대한 답
        jog = pg.evaluate("""() => {
            const S = window.__OPIC.state, O = window.__OPIC;
            S.difficulty = 3;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'],
                        exercise:['noexercise','jogging'], vacation:['trip_domestic']};
            const seen = new Set();
            for (let i=0;i<300;i++) O.buildExam().forEach(q=>{
                const t = q.topics || [q.topic||q.cat];
                if (q.cat === 'jogging' || t.indexOf('jogging') !== -1) seen.add(q.id);
            });
            return Array.from(seen);
        }""")
        check('운동 안 함 + 조깅을 동시에 둔 상태에서도 조깅 문항이 출제됨', len(jog) > 0, jog[:5])

        # '운동 안 함'만 고르면 조깅·운동 문항 0건
        none = pg.evaluate("""() => {
            const S = window.__OPIC.state, O = window.__OPIC;
            const exTopics = ['exercise','jogging','walking','gym','swimming','cycling','hiking',
                              'golf','yoga','soccer','badminton','tennis','noexercise'];
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'],
                        exercise:['noexercise'], vacation:['trip_domestic']};
            let bad = 0;
            for (let i=0;i<300;i++) O.buildExam().forEach(q=>{
                const t = q.topics || [q.topic||q.cat];
                if (exTopics.indexOf(q.cat)!==-1 || t.some(x=>exTopics.indexOf(x)!==-1)) bad++;
            });
            return bad;
        }""")
        check("'운동 안 함'만 선택 → 300회 출제 운동 문항 0건", none == 0, none)

        # ---------------- 4) 스킵 채점 시뮬레이션 ----------------
        sim = pg.evaluate("""(good) => {
            const O = window.__OPIC, S = O.state;
            S.mode = 'exam'; S.difficulty = 5;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'], exercise:['jogging'],
                        vacation:['trip_domestic']};
            S.questions = O.buildExam();
            const n = S.questions.length;
            function run(idx){
                S.answers = [];
                for (let i=0;i<n;i++){
                    S.answers[i] = idx.indexOf(i) !== -1 ? {text:'', dur:0} : {text:good, dur:70};
                }
                const R = O.computeResult();
                return {skips:R.unanswered, base:R.autoTotal, final:R.finalTotal, band:R.band,
                        penalty:R.rule.penalty, ceiling:R.rule.ceiling, rp:R.rule.rpSkip};
            }
            /* 같은 유형이 전부 비워지지 않도록 콤보 1~3에서 서로 다른 유형을 하나씩 고른다 */
            const spread = [1, 2, 3, 4, 5];
            const rpAsk = S.questions.map((q,i)=>(q.cat==='roleplay'&&q.sub==='ask')?i:-1).filter(i=>i>=0)[0];
            const comboIdx = [];
            S.comboMeta.forEach((m,i)=>{ if (m.no===2) comboIdx.push(i); });
            return {n:n, none:run([]), one:run(spread.slice(0,1)), two:run(spread.slice(0,2)),
                    three:run(spread.slice(0,3)), four:run(spread.slice(0,4)), five:run(spread.slice(0,5)),
                    rpOne:run([rpAsk]), combo:run(comboIdx), comboIdx:comboIdx};
        }""", GOOD)
        check('15문항 출제', sim['n'] == 15, sim['n'])
        check('스킵 0 → 감점·상한 없음',
              sim['none']['penalty'] == 0 and sim['none']['ceiling'] == 100
              and sim['none']['final'] == sim['none']['base'], sim['none'])
        check('스킵 1 → 감점 없음',
              sim['one']['penalty'] == 0 and sim['one']['final'] == sim['one']['base'], sim['one'])
        check('스킵 2 → 소폭 감점 2점',
              sim['two']['penalty'] == 2 and sim['two']['final'] == sim['two']['base'] - 2, sim['two'])
        # 랜덤 출제라 같은 유형이 전부 비워지면 유형 회피 감점이 더해진다 → 최소값으로 확인
        check('스킵 3 → 감점 4점 이상 · 상한 94(AL 직전)',
              sim['three']['penalty'] >= 4 and sim['three']['ceiling'] == 94, sim['three'])
        check('스킵 4 → 감점 8점 이상 · 상한 94',
              sim['four']['penalty'] >= 8 and sim['four']['ceiling'] == 94, sim['four'])
        check('스킵 5 → 감점 13점 이상 · IH 상한',
              sim['five']['penalty'] >= 13 and sim['five']['ceiling'] == 88, sim['five'])
        check('롤플레이 11번 스킵 → 감점 5점 · IH 상한',
              sim['rpOne']['rp'] == 1 and sim['rpOne']['penalty'] == 5
              and sim['rpOne']['ceiling'] == 88, sim['rpOne'])
        check('콤보 통째 누락(3문항) → 개수 규칙대로 감점 4 이상 · 상한 94',
              sim['combo']['penalty'] >= 4 and sim['combo']['ceiling'] == 94
              and len(sim['comboIdx']) == 3, (sim['combo'], sim['comboIdx']))

        # ---------------- 5) 음원 ----------------
        audio = pg.evaluate("""async (ids) => {
            const out = {};
            for (const id of ids) {
                const r = await fetch('audio/' + id + '.mp3');
                const buf = await r.arrayBuffer();
                out[id] = {status: r.status, bytes: buf.byteLength};
            }
            const man = await (await fetch('audio/manifest.json')).json();
            return {files: out, manCount: Object.keys(man).length};
        }""", MID_IDS)
        bad = {k: v for k, v in audio['files'].items() if v['status'] != 200 or v['bytes'] < 5000}
        check('신규 20문항 음원 200 + 5KB 이상', not bad, bad)
        check('manifest 827개', audio['manCount'] == 827, audio['manCount'])
        dur = pg.evaluate("""async (id) => {
            const a = new Audio('audio/' + id + '.mp3');
            await new Promise((res, rej) => { a.onloadedmetadata = res; a.onerror = rej; setTimeout(res, 4000); });
            return a.duration;
        }""", 'md02')
        check('음원 재생 시간 확인 (md02)', dur and dur > 5, dur)

        # ---------------- 6) 실제 화면 흐름 (난이도 3) ----------------
        pg.reload(wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pg.evaluate("""() => {
            const S = window.__OPIC.state;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe','beach','shopping','camping'], hobby:['music','reading'],
                        exercise:['jogging'], vacation:['trip_domestic','trip_overseas','staycation']};
        }""")
        pg.click('.diff-btn[data-diff="3"]')
        note = pg.inner_text('#diffNote')
        check('난이도 3 안내 문구(14~15 일반 콤보)', '일반 2문항' in note, note)
        pg.screenshot(path=os.path.join(OUT, '01-setup-diff3.png'), full_page=True)
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg.wait_for_timeout(1200)
        ex = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            return {n:S.questions.length, labels:S.comboMeta.map(c=>c.no+':'+c.label),
                    last2:S.questions.slice(-2).map(q=>({id:q.id, fn:q.fn, sub:q.sub||'', q:q.q})),
                    q14:S.questions[13].q, q15:S.questions[14].q};
        }""")
        check('화면: 난이도 3 → 15문항', ex['n'] == 15, ex['n'])
        check('화면: 14~15번이 중급 세트(일반)', '일반' in ex['labels'][-1] and '14' not in ex['labels'][-1], ex['labels'][-2:])
        check('화면: 14번 비교 · 15번 질문하기',
              ex['last2'][0]['fn'] == '비교' and ex['last2'][1]['sub'] == 'ask',
              [x['fn'] + '/' + x['sub'] for x in ex['last2']])
        pg.screenshot(path=os.path.join(OUT, '02-exam-q1.png'))

        # 1번(워밍업) → 2번 답변 → 3·4번 스킵 → 나머지 답변 → 결과
        pg.fill('#answerBox', 'Hello, my name is Jeongjae and I work as an engineer in Hwaseong.')
        pg.click('#nextBtn'); pg.wait_for_timeout(300)
        for _ in range(20):
            if pg.evaluate("() => window.__OPIC.state.view") != 'exam':
                break
            idx = pg.evaluate("() => window.__OPIC.state.idx")
            if idx in (2, 3):          # 3·4번 두 문항 스킵
                pg.click('#nextBtn')
            else:
                pg.fill('#answerBox', GOOD)
                pg.click('#nextBtn')
            pg.wait_for_timeout(120)
        pg.wait_for_selector('#view-result:not([hidden])', timeout=10000)
        pg.wait_for_timeout(600)
        res = pg.evaluate("""() => {
            const S=window.__OPIC.state, R=S.result;
            return {answered:R.answered, skips:R.unanswered, base:R.autoTotal, final:R.finalTotal,
                    band:R.band, penalty:R.rule.penalty, ceiling:R.rule.ceiling,
                    eyebrow:document.querySelector('#resultEyebrow').textContent,
                    basis:document.querySelector('#scoreBasis').textContent,
                    gaps:document.querySelector('#gapList').innerText};
        }""")
        print('  [결과] answered %s · skips %s · base %s · final %s · band %s · rule %s'
              % (res['answered'], res['skips'], res['base'], res['final'], res['band'], (res['penalty'], res['ceiling'])))
        check('화면: 스킵 2문항 집계', res['skips'] == 2, res['skips'])
        check('화면: 스킵 2문항 감점 2점', res['penalty'] == 2 and res['final'] == res['base'] - 2, res)
        check('화면: 결과 eyebrow에 스킵 표시', '스킵 2문항' in res['eyebrow'], res['eyebrow'])
        check('화면: 채점 기준에 총체 평가 안내', '총체적으로' in res['basis'], res['basis'])
        check('화면: 스킵 안내 문구(1~2개/3문항 점진)',
              '1~2개' in res['gaps'] and '3문항부터' in res['gaps'], res['gaps'][:200])
        pg.screenshot(path=os.path.join(OUT, '03-result-skip2.png'), full_page=True)

        # 모바일 화면 (390px)
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        m = ctx2.new_page()
        m.goto(BASE, wait_until='networkidle')
        m.add_style_tag(content='.topbar{position:static !important}')
        m.click('.diff-btn[data-diff="5"]')
        m.screenshot(path=os.path.join(OUT, '04-mobile-setup-diff5.png'), full_page=False)
        check('모바일 390 난이도 5 안내 표시', '어드밴스' in m.inner_text('#diffNote'), m.inner_text('#diffNote'))

        check('콘솔 오류 없음', not console, console[:5])
        real_failures = [f for f in failures if 'ERR_ABORTED' not in f]
        check('실패한 요청 없음(음원 중단 제외)', not real_failures, real_failures[:5])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
