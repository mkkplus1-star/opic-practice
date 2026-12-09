#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 3차 검증 — 스킵 채점 정밀화(14~15번 AL 변별) · 운동 동시 선택

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261209c.py

확인 항목
  1) 운동 서베이: '운동을 전혀 하지 않음'과 개별 운동을 함께 선택(상호 해제 없음)
     · '전혀 하지 않음'만 또는 미선택 → 운동 문항 0건
     · '전혀 하지 않음' + 조깅 → 조깅 콤보 정상 출제
  2) 스킵 채점 (난이도 5~6, 어드밴스 14~15 = AL 변별)
     · 14·15번 2문항 스킵 → 감점 0 · 상한 IH · 등급 표시 'IH' (IM3로 강등되지 않음)
     · 14·15번 1문항 스킵 → 감점 0 · 상한 AL 직전(94)
     · 롤플레이 11/12/13 스킵 → 대체 불가 11·12만 무겁게, 13은 가볍게
     · 일반 1~2문항 무감점, 3문항부터 점진 감점
     · 같은 유형 반복 회피(과거 경험 전부 스킵) → 감점 + IH 상한
  3) 난이도 3~4: 14·15번은 일반 콤보 → 어드밴스 스킵으로 세지 않고, 15번 질문하기도
     롤플레이 11번으로 세지 않는다
  4) 실제 화면: 난이도 5에서 14·15번만 스킵 → 결과 'IH' + AL 안내 문구
     (목표 IH/AL에 따라 문구가 달라지는지)
"""
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209c'))
os.makedirs(OUT, exist_ok=True)
PORT = 8147
BASE = 'http://127.0.0.1:%d/' % PORT

# 문항 유형별로 IH 이상 점수가 나오는 답변을 만든다 (어휘·이유·예시·수치·연결어 포함)
ANS_JS = r"""
function ansFor(q){
  const t = window.__OPIC.abilityType(q);
  const voc = (q.voc||[]).filter(v=>String(v).toLowerCase()!=='default');
  const qw = (String(q.q||'').toLowerCase().match(/[a-z]{5,}/g) || []);
  const extra = ' There are many details about ' + (qw.slice(0,4).join(', ') || 'this topic') + ' that matter here.'
    + (voc.length ? ' There is a lot of ' + voc.slice(0,5).join(' and ') + ' in that place.' : '')
    + ' Honestly, I have thought about this a lot, and there are several reasons why.'
    + ' For example, last Saturday at ten o clock, my friend and I went there and stayed for about two hours.'
    + ' Actually, it was quiet, so we could talk for a while.'
    + ' In the past, I was busy, but now I have more time, and I tend to go twice a month.'
    + ' Overall, I really enjoy it and I feel much better after that.';
  const tail = extra;
  if (t === 'ask') return 'Hi, I am calling about the reservation. Is it available on Saturday?'
    + ' How much is it in total for two people? What do I need to bring with me?'
    + ' Just to confirm, is the deposit refundable? Thank you very much for your help.' + extra;
  if (t === 'solve') return 'I am so sorry, but there is a problem with the reservation.'
    + ' Something came up at work and I have to be in the office on Saturday, so I cannot make the trip.'
    + ' We could either move it to next Saturday, or keep the room and drive up on Sunday morning.'
    + ' If neither works, we can cancel the room and have dinner near your place.'
    + ' Which one works better for you?' + extra;
  if (t === 'exp') return 'This actually happened to me once before.'
    + ' I booked a hotel room weeks in advance, but something went wrong at work and I missed the check in time.'
    + ' I was stuck at the office until midnight, so I could not go.'
    + ' I called the hotel and asked them to move my booking, and fortunately they were understanding.'
    + ' I ended up staying there the next weekend instead.'
    + ' Since then, I always put every reservation in my phone with two reminders, because I know how it feels.' + extra;
  if (t === 'compare') return 'If I compare the past and now, there are two big differences.'
    + ' Back then, there was only one small shop, but these days there are many cafes and a big park.'
    + ' In the past, I went there once a month, but now I go twice a week because it is closer.'
    + ' It changed because the city rebuilt the area, and I think it is much better now.'
    + ' However, it is more expensive than before.' + tail;
  if (t === 'issue') return 'I think the biggest problem is the cost.'
    + ' For example, many people around me worry about rent, and I read in the news that prices went up about twenty percent last year.'
    + ' In my opinion, the city should build more public housing, because young people cannot save money otherwise.'
    + ' Overall, I believe this is the most serious issue in my area.' + tail;
  if (t === 'habit') return 'I usually go there on weekends, and I often meet my friend at ten in the morning.'
    + ' I tend to stay for about two hours, and I always walk around the small trail.'
    + ' Sometimes I go alone, but normally I go with my wife. Every month I visit about twice.' + tail;
  if (t === 'desc') return 'There is a big park near my home, and it is located about ten minutes from my apartment.'
    + ' There are many trees and a small trail, and it has a bench near the water.'
    + ' It looks quiet in the morning, and it is a good place for a walk.' + tail;
  return tail;
}
"""

EX_TOPICS = ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
             'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'noexercise']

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

        # ---------------- 1) 운동 서베이 동시 선택 ----------------
        pg.evaluate("""() => { const S = window.__OPIC.state;
            S.survey.exercise = ['walking', 'jogging']; }""")
        pg.click('[data-part="p5"][data-item="noexercise"]')
        ex1 = pg.evaluate("() => window.__OPIC.state.survey.exercise.slice()")
        check("'운동을 전혀 하지 않음' 클릭 → 기존 운동 유지(동시 선택)",
              sorted(ex1) == sorted(['walking', 'jogging', 'noexercise']), ex1)
        pg.click('[data-part="p5"][data-item="walking"]')
        ex2 = pg.evaluate("() => window.__OPIC.state.survey.exercise.slice()")
        check("운동 하나 해제해도 '전혀 하지 않음'이 자동 해제되지 않음",
              sorted(ex2) == sorted(['jogging', 'noexercise']), ex2)
        pg.screenshot(path=os.path.join(OUT, '01-survey-noexercise-plus-jogging.png'), full_page=True)

        jog = pg.evaluate("""() => {
            const S = window.__OPIC.state, O = window.__OPIC;
            S.difficulty = 3;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'],
                        exercise:['noexercise','jogging'], vacation:['trip_domestic']};
            let jogCount = 0, exCount = 0;
            for (let i=0;i<200;i++) O.buildExam().forEach(q=>{
                const t = q.topics || [q.topic||q.cat];
                if (q.cat === 'jogging' || t.indexOf('jogging') !== -1) jogCount++;
                if (EX_TOPICS.indexOf(q.cat) !== -1 || t.some(x=>EX_TOPICS.indexOf(x) !== -1)) exCount++;
            });
            return {jogCount: jogCount, exCount: exCount};
        }""".replace('EX_TOPICS', str(EX_TOPICS)))
        check("'전혀 하지 않음' + 조깅 → 200회 중 조깅 문항 출제", jog['jogCount'] > 0, jog)

        none = pg.evaluate("""() => {
            const S = window.__OPIC.state, O = window.__OPIC;
            const exTopics = %s;
            function run(ex){
                S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                            leisure:['movie','park','cafe'], hobby:['music'],
                            exercise:ex, vacation:['trip_domestic']};
                let bad = 0;
                for (let i=0;i<200;i++) O.buildExam().forEach(q=>{
                    const t = q.topics || [q.topic||q.cat];
                    if (exTopics.indexOf(q.cat) !== -1 || t.some(x=>exTopics.indexOf(x) !== -1)) bad++;
                });
                return bad;
            }
            return {onlyNone: run(['noexercise']), empty: run([])};
        }""" % str(EX_TOPICS))
        check("'전혀 하지 않음'만 선택 → 200회 운동 문항 0건", none['onlyNone'] == 0, none['onlyNone'])
        check('아무 운동도 선택 안 함 → 200회 운동 문항 0건', none['empty'] == 0, none['empty'])

        # ---------------- 2) 스킵 채점 시뮬레이션 ----------------
        sim = pg.evaluate("() => {\n" + ANS_JS + """
            const O = window.__OPIC, S = O.state;
            S.mode = 'exam';
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'], exercise:['jogging'],
                        vacation:['trip_domestic']};
            function run(diff, skipIdx, target){
                S.difficulty = diff;
                if (target) S.target = target;
                S.questions = O.buildExam();
                const n = S.questions.length;
                S.answers = [];
                for (let i=0;i<n;i++)
                    S.answers[i] = skipIdx.indexOf(i) !== -1 ? {text:'', dur:0}
                        : {text:ansFor(S.questions[i]), dur:70};
                const R = O.computeResult();
                return {n:n, skips:R.unanswered, base:R.autoTotal, final:R.finalTotal, band:R.band,
                        penalty:R.rule.penalty, ceiling:R.rule.ceiling,
                        adv:R.rule.advSkip, count:R.rule.count,
                        rpAsk:R.rule.rpAsk, rpSolve:R.rule.rpSolve, rpExp:R.rule.rpExp,
                        avoided:R.rule.avoided, comboMiss:R.rule.comboMiss,
                        qids:S.questions.map(q=>q.id),
                        expIdx:S.questions.map((q,i)=>O.abilityType(q)==='exp'?i:-1).filter(i=>i>=0),
                        rpIdx:S.questions.map((q,i)=>q.cat==='roleplay'?i:-1).filter(i=>i>=0),
                        combo5:S.questions.map((q,i)=>{const m=S.comboMeta[i]; return m&&m.no===5?i:-1;}).filter(i=>i>=0)};
            }
            const base = run(5, []);
            const expIdx = base.expIdx, combo5 = base.combo5;
            return {
                q14: combo5, expIdx: expIdx, rpIdx: base.rpIdx, n: base.n,
                none: base,
                advBoth: run(5, combo5),
                advOne: run(5, [combo5[0]]),
                ask: run(5, [base.rpIdx[0]]),
                solve: run(5, [base.rpIdx[1]]),
                rpExp: run(5, [base.rpIdx[2]]),
                rpBoth: run(5, [base.rpIdx[0], base.rpIdx[1]]),
                one: run(5, [1]),
                two: run(5, [1, 2]),
                three: run(5, [1, 2, 3]),
                four: run(5, [1, 2, 3, 4]),
                five: run(5, [1, 2, 3, 4, 5]),
                six: run(5, [1, 2, 3, 4, 5, 6]),
                expAll: run(5, expIdx),
                advWithThree: run(5, [1, 2, 3].concat(combo5)),
                advBoth_IH: run(5, combo5, 'IH'),
                advBoth_AL: run(5, combo5, 'AL'),
                midBoth: run(3, [13, 14]),
                midAsk: run(3, [14])
            };
        }\n""")

        check('난이도 5 → 15문항, 14·15번 = 콤보 5', sim['n'] == 15 and sim['q14'] == [13, 14], sim['q14'])
        check('14·15번 2문항 스킵 → 감점 0', sim['advBoth']['penalty'] == 0, sim['advBoth']['penalty'])
        check('14·15번 2문항 스킵 → 상한 IH(88)', sim['advBoth']['ceiling'] == 88, sim['advBoth']['ceiling'])
        print('     [14·15 스킵] base %s · final %s · band %s · penalty %s · ceiling %s'
              % (sim['advBoth']['base'], sim['advBoth']['final'], sim['advBoth']['band'],
                 sim['advBoth']['penalty'], sim['advBoth']['ceiling']))
        check('14·15번 2문항 스킵 → 등급 표시가 IH (IM3로 강등되지 않음)',
              sim['advBoth']['band'] == 'IH', sim['advBoth']['band'])
        check('14·15번 스킵은 개수 계산에서 제외(adv 2 · count 0)',
              sim['advBoth']['adv'] == 2 and sim['advBoth']['count'] == 0,
              (sim['advBoth']['adv'], sim['advBoth']['count']))
        check('14·15번 1문항만 스킵 → 감점 0 · 상한 94',
              sim['advOne']['penalty'] == 0 and sim['advOne']['ceiling'] == 94,
              (sim['advOne']['penalty'], sim['advOne']['ceiling']))
        check('11번(질문하기) 스킵 → 감점 5 · 상한 IH',
              sim['ask']['rpAsk'] == 1 and sim['ask']['penalty'] == 5 and sim['ask']['ceiling'] == 88,
              (sim['ask']['rpAsk'], sim['ask']['penalty'], sim['ask']['ceiling']))
        check('12번(문제해결) 스킵 → 감점 7 · 상한 IH',
              sim['solve']['rpSolve'] == 1 and sim['solve']['penalty'] == 7 and sim['solve']['ceiling'] == 88,
              (sim['solve']['rpSolve'], sim['solve']['penalty'], sim['solve']['ceiling']))
        check('11·12번 모두 스킵 → 상한 IM3(80)',
              sim['rpBoth']['ceiling'] == 80 and sim['rpBoth']['penalty'] == 15,
              (sim['rpBoth']['penalty'], sim['rpBoth']['ceiling']))
        check('13번(비슷한 경험) 스킵 → 감점 2만, 상한 없음',
              sim['rpExp']['rpExp'] == 1 and sim['rpExp']['penalty'] == 2 and sim['rpExp']['ceiling'] == 100,
              (sim['rpExp']['penalty'], sim['rpExp']['ceiling']))
        check('일반 1문항 스킵 → 감점 0', sim['one']['penalty'] == 0, sim['one']['penalty'])
        check('일반 2문항 스킵 → 감점 2', sim['two']['penalty'] == 2, sim['two']['penalty'])
        check('일반 3문항 스킵 → 감점 4 · 상한 94',
              sim['three']['penalty'] == 4 and sim['three']['ceiling'] == 94,
              (sim['three']['penalty'], sim['three']['ceiling']))
        check('일반 4문항 스킵 → 감점 8 · 상한 94',
              sim['four']['penalty'] == 8 and sim['four']['ceiling'] == 94,
              (sim['four']['penalty'], sim['four']['ceiling']))
        check('일반 5문항 스킵 → 감점 13 · 상한 IH',
              sim['five']['penalty'] == 13 and sim['five']['ceiling'] == 88,
              (sim['five']['penalty'], sim['five']['ceiling']))
        check('일반 6문항 스킵 → 감점 19 · 상한 IH',
              sim['six']['penalty'] == 19 and sim['six']['ceiling'] == 88,
              (sim['six']['penalty'], sim['six']['ceiling']))
        check('과거 경험 전부 스킵 → 반복 회피 감지(exp)',
              'exp' in sim['expAll']['avoided'], sim['expAll']['avoided'])
        check('과거 경험 전부 스킵 → 감점 5 이상 · 상한 IH',
              sim['expAll']['penalty'] >= 5 and sim['expAll']['ceiling'] <= 88,
              (sim['expAll']['penalty'], sim['expAll']['ceiling']))
        check('14·15번 + 일반 3문항 스킵 → 상한 IH(어드밴스 상한이 이김)',
              sim['advWithThree']['ceiling'] == 88 and sim['advWithThree']['count'] == 3,
              (sim['advWithThree']['ceiling'], sim['advWithThree']['count']))

        print('     [목표 IH] base %s · final %s · band %s' % (
            sim['advBoth_IH']['base'], sim['advBoth_IH']['final'], sim['advBoth_IH']['band']))
        check('목표 IH에서 14·15번 스킵 → IH 도달',
              sim['advBoth_IH']['band'] == 'IH', sim['advBoth_IH']['band'])
        check('목표 AL에서 14·15번 스킵 → IH 상한(AL 불가)',
              sim['advBoth_AL']['band'] == 'IH', sim['advBoth_AL']['band'])

        check('난이도 3~4의 14·15번 스킵은 어드밴스 스킵으로 세지 않음',
              sim['midBoth']['adv'] == 0 and sim['midBoth']['count'] == 2
              and sim['midBoth']['penalty'] == 2, 
              (sim['midBoth']['adv'], sim['midBoth']['count'], sim['midBoth']['penalty']))
        check('난이도 3~4의 15번 질문하기를 롤플레이 11번으로 세지 않음',
              sim['midAsk']['rpAsk'] == 0 and sim['midAsk']['penalty'] == 0,
              (sim['midAsk']['rpAsk'], sim['midAsk']['penalty']))

        # ---------------- 3) 실제 화면 흐름 ----------------
        pg.reload(wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pg.evaluate("""() => {
            const S = window.__OPIC.state;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe','beach','shopping','camping'], hobby:['music','reading'],
                        exercise:['noexercise','jogging'], vacation:['trip_domestic','trip_overseas','staycation']};
        }""")
        pg.click('.diff-btn[data-diff="5"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg.wait_for_timeout(800)
        tip = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            const O = window.__OPIC;
            return {n:S.questions.length, q14:S.questions[13].q,
                    tip:(function(){const el=document.querySelector('#qTip');return el?el.textContent:'';})()};
        }""")
        check('화면: 난이도 5 → 15문항', tip['n'] == 15, tip['n'])

        # 1번 자기소개 → 14·15번(index 13·14)만 스킵
        pg.add_script_tag(content=ANS_JS + "\nwindow.__ANS = ansFor;")
        pg.fill('#answerBox', 'Hello, my name is Jeongjae and I work as an engineer in Hwaseong.')
        pg.click('#nextBtn'); pg.wait_for_timeout(250)
        for _ in range(20):
            if pg.evaluate("() => window.__OPIC.state.view") != 'exam':
                break
            idx = pg.evaluate("() => window.__OPIC.state.idx")
            if idx in (13, 14):
                pg.click('#nextBtn')
            else:
                pg.fill('#answerBox', pg.evaluate("idx => window.__ANS(window.__OPIC.state.questions[idx])", idx))
                pg.click('#nextBtn')
            pg.wait_for_timeout(90)
        pg.wait_for_selector('#view-result:not([hidden])', timeout=10000)
        pg.wait_for_timeout(500)
        res = pg.evaluate("""() => {
            const R = window.__OPIC.state.result;
            return {skips:R.unanswered, base:R.autoTotal, final:R.finalTotal, band:R.band,
                    penalty:R.rule.penalty, ceiling:R.rule.ceiling, capText:R.rule.ceiling,
                    bandText:document.querySelector('#bandText').textContent,
                    bandSub:document.querySelector('#bandSub').textContent,
                    gaps:document.querySelector('#gapList').innerText,
                    targetGap:document.querySelector('#targetGap').textContent};
        }""")
        print('     [화면 · 목표 %s] final %s · band %s · penalty %s · ceiling %s'
              % ('IM3', res['final'], res['bandText'], res['penalty'], res['ceiling']))
        check('화면: 14·15번 2문항 스킵 집계', res['skips'] == 2, res['skips'])
        check('화면: 감점 0 (14·15번은 IH 목표에 손해 없음)', res['penalty'] == 0, res['penalty'])
        check('화면: 등급 표시가 IH', res['bandText'] == 'IH', res['bandText'])
        check('화면: 등급 상한 IH 표기', '등급 상한 IH' in res['bandSub'], res['bandSub'])
        check('화면: 14·15번 AL 안내 문구',
              'AL을 가르는' in res['gaps'] and 'IH 목표라면 건너뛰어도' in res['gaps'], res['gaps'][:400])
        pg.screenshot(path=os.path.join(OUT, '02-result-adv-skip-IH.png'), full_page=True)

        # 목표 AL로 바꿔 같은 결과 화면 확인 (새로 열어 홈에서 목표 등급 선택)
        pg2 = ctx.new_page()
        pg2.on('pageerror', lambda e: console.append('[pageerror2] %s' % e))
        pg2.goto(BASE, wait_until='networkidle')
        pg2.add_style_tag(content='.topbar{position:static !important}')
        pg2.click('#gradeChips [data-grade="AL"]')
        pg2.evaluate("""() => {
            const S = window.__OPIC.state;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe','beach','shopping','camping'], hobby:['music','reading'],
                        exercise:['noexercise','jogging'], vacation:['trip_domestic','trip_overseas','staycation']};
        }""")
        pg2.click('.diff-btn[data-diff="5"]')
        pg2.click('#startBtn')
        pg2.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg2.wait_for_timeout(600)
        pg2.add_script_tag(content=ANS_JS + "\nwindow.__ANS = ansFor;")
        pg2.fill('#answerBox', 'Hello, my name is Jeongjae and I work as an engineer in Hwaseong.')
        pg2.click('#nextBtn'); pg2.wait_for_timeout(250)
        for _ in range(20):
            if pg2.evaluate("() => window.__OPIC.state.view") != 'exam':
                break
            idx = pg2.evaluate("() => window.__OPIC.state.idx")
            if idx in (13, 14):
                pg2.click('#nextBtn')
            else:
                pg2.fill('#answerBox', pg2.evaluate("idx => window.__ANS(window.__OPIC.state.questions[idx])", idx))
                pg2.click('#nextBtn')
            pg2.wait_for_timeout(90)
        pg2.wait_for_selector('#view-result:not([hidden])', timeout=10000)
        pg2.wait_for_timeout(500)
        resAL = pg2.evaluate("""() => {
            const R = window.__OPIC.state.result, S = window.__OPIC.state;
            return {target:S.target, band:document.querySelector('#bandText').textContent,
                    targetGap:document.querySelector('#targetGap').textContent};
        }""")
        check('화면: 목표 AL에서 14·15번 스킵 → 등급 IH 상한', resAL['band'] == 'IH', resAL)
        check('화면: 목표 AL이면 "AL은 14·15번 답변이 필요합니다" 안내',
              '14·15번 답변' in resAL['targetGap'], resAL['targetGap'])
        pg2.screenshot(path=os.path.join(OUT, '03-result-adv-skip-targetAL.png'), full_page=True)

        # 모바일
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        m = ctx2.new_page()
        m.goto(BASE, wait_until='networkidle')
        m.add_style_tag(content='.topbar{position:static !important}')
        m.click('[data-part="p5"][data-item="noexercise"]')
        m.screenshot(path=os.path.join(OUT, '04-mobile-survey.png'), full_page=False)
        check('모바일 390 서베이 화면 표시', m.is_visible('[data-part="p5"][data-item="noexercise"]'), '')

        check('콘솔 오류 없음', not console, console[:5])
        real_failures = [f for f in failures if 'ERR_ABORTED' not in f]
        check('실패한 요청 없음(음원 중단 제외)', not real_failures, real_failures[:5])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
