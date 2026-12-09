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
        # 가짜 SpeechRecognition — 받아쓰기 경로를 브라우저에서 재현하기 위한 스텁
        ctx.add_init_script("""
            class FakeSR {
                constructor(){
                    window.__fakeSR = this;
                    this.lang = ''; this.continuous = false; this.interimResults = false;
                    this.maxAlternatives = 1; this.results = [];
                }
                start(){ const self = this; setTimeout(() => { if (self.onstart) self.onstart(); }, 0); }
                stop(){}
                abort(){}
            }
            window.SpeechRecognition = FakeSR;
            window.webkitSpeechRecognition = FakeSR;
        """)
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
        # 2-1) 실제 출제 엔진 — 14·15번(어드밴스)·롤플레이 11·12번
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
                        combo5:S.questions.map((q,i)=>{const m=S.comboMeta[i]; return m&&m.no===5?i:-1;}).filter(i=>i>=0),
                        rpIdx:S.questions.map((q,i)=>q.cat==='roleplay'?i:-1).filter(i=>i>=0)};
            }
            const r5 = run(5, []);
            const combo5 = r5.combo5, rp = r5.rpIdx;
            return {
                n: r5.n, combo5: combo5, rpIdx: rp,
                advBoth: run(5, combo5),
                advOne: run(5, [combo5[0]]),
                ask: run(5, [rp[0]]),
                solve: run(5, [rp[1]]),
                rpExp: run(5, [rp[2]]),
                rpBoth: run(5, [rp[0], rp[1]]),
                advWithThree: run(5, combo5),
                advBoth_IH: run(5, combo5, 'IH'),
                advBoth_AL: run(5, combo5, 'AL')
            };
        }\n""")

        check('난이도 5 → 15문항, 14·15번 = 콤보 5', sim['n'] == 15 and sim['combo5'] == [13, 14], sim['combo5'])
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
        check('14·15번 스킵은 콤보 누락으로 표시하지 않음',
              sim['advBoth']['combo5'] == [13, 14], sim['advBoth']['combo5'])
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
        print('     [목표 IH] base %s · final %s · band %s' % (
            sim['advBoth_IH']['base'], sim['advBoth_IH']['final'], sim['advBoth_IH']['band']))
        check('목표 IH에서 14·15번 스킵 → IH 도달',
              sim['advBoth_IH']['band'] == 'IH', sim['advBoth_IH']['band'])
        check('목표 AL에서 14·15번 스킵 → IH 상한(AL 불가)',
              sim['advBoth_AL']['band'] == 'IH', sim['advBoth_AL']['band'])

        # 2-2) 고정 문항 배열로 개수·유형 규칙 단위 검증 (출제 랜덤성 배제)
        unit = pg.evaluate("""() => {
            const O = window.__OPIC, S = O.state;
            function synth(mid){
                const meta = [{no:0, size:1, pos:1, label:'자기소개'}];
                for (let c=1;c<=3;c++) for (let k=0;k<3;k++) meta.push({no:c, size:3, pos:k+1, label:'콤보'+c});
                for (let k=0;k<3;k++) meta.push({no:4, size:3, pos:k+1, label:'롤플레이'});
                for (let k=0;k<2;k++) meta.push({no:5, size:2, pos:k+1, label:'14~15'});
                const qs = [{id:'w0', fn:'묘사', cat:'intro'}];
                for (let c=0;c<3;c++) ['묘사', '습관/루틴', '과거경험'].forEach((fn, k) => {
                    qs.push({id:'c'+c+k, fn:fn, cat:'hobby'});
                });
                qs.push({id:'r1', fn:'롤플레이', cat:'roleplay', sub:'ask'});
                qs.push({id:'r2', fn:'롤플레이', cat:'roleplay', sub:'solve'});
                qs.push({id:'r3', fn:'롤플레이', cat:'roleplay', sub:'exp'});
                if (mid) {
                    qs.push({id:'m1', fn:'비교', cat:'movie'});
                    qs.push({id:'m2', fn:'롤플레이', cat:'roleplay', sub:'ask'});
                } else {
                    qs.push({id:'a1', fn:'비교', cat:'work'});
                    qs.push({id:'a2', fn:'이슈', cat:'work'});
                }
                S.comboMeta = meta;
                S.difficulty = mid ? 3 : 5;
                S.mode = 'exam';
                return qs;
            }
            function rule(mid, skips){
                const qs = synth(mid);
                const rows = qs.map((q,i)=>({q:q, a:{text:'x'}, an:{empty: skips.indexOf(i)!==-1}, i:i}))
                               .filter(r => r.i > 0);
                const R = O.skipRule(rows);
                return {penalty:R.penalty, ceiling:R.ceiling, count:R.count, adv:R.advSkip,
                        rpAsk:R.rpAsk, rpSolve:R.rpSolve, rpExp:R.rpExp,
                        avoided:R.avoided, comboMiss:R.comboMiss};
            }
            /* 1~9번: 묘사 1·4·7 / 습관 2·5·8 / 과거경험 3·6·9 */
            return {
                none: rule(false, []), one: rule(false, [1]), two: rule(false, [1,2]),
                three: rule(false, [1,2,3]), four: rule(false, [1,2,3,4]),
                five: rule(false, [1,2,3,4,5]), six: rule(false, [1,2,3,4,5,6]),
                seven: rule(false, [1,2,3,4,5,6,7]), eight: rule(false, [1,2,3,4,5,6,7,8]),
                descAll: rule(false, [1,4,7]),
                rpAsk: rule(false, [10]), rpSolve: rule(false, [11]), rpExp: rule(false, [12]),
                rpBoth: rule(false, [10,11]),
                advBoth: rule(false, [13,14]), advOne: rule(false, [13]),
                advPlusThree: rule(false, [1,2,3,13,14]),
                midBoth: rule(true, [13,14]), midAsk: rule(true, [14])
            };
        }""")
        check('단위: 0문항 → 감점·상한 없음', unit['none']['penalty'] == 0 and unit['none']['ceiling'] == 100, unit['none'])
        check('단위: 1문항 스킵 → 감점 0', unit['one']['penalty'] == 0, unit['one']['penalty'])
        check('단위: 2문항 → 감점 2', unit['two']['penalty'] == 2, unit['two']['penalty'])
        check('단위: 3문항 → 감점 4 · 상한 94',
              unit['three']['penalty'] == 4 and unit['three']['ceiling'] == 94, unit['three'])
        check('단위: 4문항 → 감점 8 · 상한 94',
              unit['four']['penalty'] == 8 and unit['four']['ceiling'] == 94, unit['four'])
        check('단위: 5문항 → 감점 13 · 상한 IH',
              unit['five']['penalty'] == 13 and unit['five']['ceiling'] == 88, unit['five'])
        check('단위: 6문항 → 감점 19 · 상한 IH',
              unit['six']['penalty'] == 19 and unit['six']['ceiling'] == 88, unit['six'])
        # 9문항(묘사·습관·경험 각 3) 중 7~8개를 비우면 한 유형이 전부 비므로 유형 회피가 더해진다
        check('단위: 7문항 → 개수 25 + 유형 회피 5 = 30 · 상한 IH',
              unit['seven']['penalty'] == 30 and unit['seven']['ceiling'] == 88
              and unit['seven']['avoided'] == ['desc'], unit['seven'])
        check('단위: 8문항 → 개수 31 + 유형 회피 13 = 44 · 상한 IM3',
              unit['eight']['penalty'] == 44 and unit['eight']['ceiling'] == 80
              and unit['eight']['avoided'] == ['desc', 'habit'], unit['eight'])
        check('단위: 묘사 3문항 전부 스킵 → 유형 반복 회피',
              unit['descAll']['avoided'] == ['desc'] and unit['descAll']['penalty'] == 9
              and unit['descAll']['ceiling'] == 88, unit['descAll'])
        check('단위: 11번 스킵 → 감점 5 · 상한 IH',
              unit['rpAsk']['penalty'] == 5 and unit['rpAsk']['ceiling'] == 88, unit['rpAsk'])
        check('단위: 12번 스킵 → 감점 7 · 상한 IH',
              unit['rpSolve']['penalty'] == 7 and unit['rpSolve']['ceiling'] == 88, unit['rpSolve'])
        check('단위: 13번 스킵 → 감점 2 · 상한 없음',
              unit['rpExp']['penalty'] == 2 and unit['rpExp']['ceiling'] == 100, unit['rpExp'])
        check('단위: 11·12번 동시 스킵 → 상한 IM3',
              unit['rpBoth']['penalty'] == 15 and unit['rpBoth']['ceiling'] == 80, unit['rpBoth'])
        check('단위: 14·15번 스킵 → 감점 0 · 상한 IH · 개수 제외',
              unit['advBoth']['penalty'] == 0 and unit['advBoth']['ceiling'] == 88
              and unit['advBoth']['adv'] == 2 and unit['advBoth']['count'] == 0, unit['advBoth'])
        check('단위: 14번 1문항 스킵 → 감점 0 · 상한 94',
              unit['advOne']['penalty'] == 0 and unit['advOne']['ceiling'] == 94, unit['advOne'])
        check('단위: 14·15번 + 일반 3문항 → 감점 4 · 상한 IH',
              unit['advPlusThree']['penalty'] == 4 and unit['advPlusThree']['ceiling'] == 88,
              unit['advPlusThree'])
        check('단위: 난이도 3~4의 14·15번은 일반 스킵(2문항 → 감점 2, 상한 없음)',
              unit['midBoth']['adv'] == 0 and unit['midBoth']['count'] == 2
              and unit['midBoth']['penalty'] == 2 and unit['midBoth']['ceiling'] == 100, unit['midBoth'])
        check('단위: 난이도 3~4의 15번 질문하기는 롤플레이 11번으로 세지 않음',
              unit['midAsk']['rpAsk'] == 0 and unit['midAsk']['penalty'] == 0, unit['midAsk'])

        # ---------------- 2-3) STT 문장 구분 · 문장 수 추정 ----------------
        stt = pg.evaluate("""() => {
            const O = window.__OPIC;
            /* 안드로이드 크롬처럼 마침표 없이 덩어리로 들어오는 STT를 흉내낸다 */
            const chunks = [
                'I usually go to the park near my home on weekends',
                'and then I walk around the small trail for about an hour',
                'so I feel much better after that',
                'but last Saturday it was raining',
                'actually I still went there with my wife',
                'because we both like the quiet air'
            ];
            let box = '';
            chunks.forEach(c => { box = (box + ' ' + O.punctuateStt(c)).replace(/\s+/g, ' ').trim(); });
            const flat = chunks.join(' ');          /* 부호가 하나도 없는 원본 */
            return {
                box: box,
                boxSents: O.splitSents(box).length,
                flatSents: O.splitSents(flat).length,
                flatWords: O.wordsIn(flat),
                punct: 'There is a big park near my home. It has a small trail. I go there twice a month.',
                punctSents: O.splitSents('There is a big park near my home. It has a small trail. I go there twice a month.').length,
                shortChunk: O.punctuateStt('and then'),
                periodChunk: O.punctuateStt('I went home early.'),
                questionChunk: O.punctuateStt('Do you have a room with a view?'),
                empty: O.splitSents('').length
            };
        }""")
        print('     [STT] boxSents %s · flatSents %s(단어 %s)' % (stt['boxSents'], stt['flatSents'], stt['flatWords']))
        check('STT: 확정 구간마다 마침표가 붙어 문장이 나뉨', stt['box'].count('.') >= 5, stt['box'])
        check('STT: 받아쓰기 텍스트가 4문장 이상으로 집계', stt['boxSents'] >= 4, stt['boxSents'])
        check('STT: 구두점 없는 50단어 덩어리도 1문장으로 세지 않음',
              stt['flatWords'] >= 45 and stt['flatSents'] >= 4, (stt['flatWords'], stt['flatSents']))
        check('문장 수: 마침표 3개짜리 답변은 3문장', stt['punctSents'] == 3, stt['punctSents'])
        check("문장 수: 짧은 STT 조각('and then')에는 마침표를 붙이지 않음", stt['shortChunk'] == 'and then', stt['shortChunk'])
        check('문장 수: 이미 마침표/물음표가 있으면 그대로 둠',
              stt['periodChunk'] == 'I went home early.' and stt['questionChunk'] == 'Do you have a room with a view?',
              (stt['periodChunk'], stt['questionChunk']))
        check('문장 수: 빈 문자열은 0문장', stt['empty'] == 0, stt['empty'])

        # ---------------- 2-4) 긴 침묵(5초) 반영 ----------------
        pause = pg.evaluate("""() => {
            const O = window.__OPIC, S = O.state;
            S.mode = 'exam'; S.difficulty = 5; S.target = 'IH';
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'], exercise:['jogging'],
                        vacation:['trip_domestic']};
            S.questions = O.buildExam();
            const q = S.questions[1];
            const text = 'I usually go there on weekends because it is close to my home. '
                + 'For example, last Saturday we met at ten and stayed until lunch. '
                + 'There is a small trail near the trees, so we walk for about an hour. '
                + 'Overall, I go there twice a month and I always feel better.';
            const base = O.analyze(q, {text:text, dur:70});
            const one = O.analyze(q, {text:text, dur:70, pauses:{count:1, totalSec:5}});
            const two = O.analyze(q, {text:text, dur:70, pauses:{count:2, totalSec:9}});
            const four = O.analyze(q, {text:text, dur:70, pauses:{count:4, totalSec:23}});
            return {
                threshold: O.LONG_PAUSE_MS,
                base: {fl: base.fl, total: base.total, notes: base.notes, pauses: base.pauses},
                one: {fl: one.fl, total: one.total, notes: one.notes},
                two: {fl: two.fl, total: two.total, notes: two.notes},
                four: {fl: four.fl, total: four.total, notes: four.notes}
            };
        }""")
        print('     [침묵] fl %s → 1회 %s · 2회 %s · 4회 %s (기준 %sms)'
              % (pause['base']['fl'], pause['one']['fl'], pause['two']['fl'], pause['four']['fl'], pause['threshold']))
        check('침묵: 임계값 5.0초', pause['threshold'] == 5000, pause['threshold'])
        check('침묵: 없으면 유창성 감점 없음', pause['base']['pauses'] is None, pause['base'])
        check('침묵 1회 → 유창성 -2', pause['base']['fl'] - pause['one']['fl'] == 2,
              (pause['base']['fl'], pause['one']['fl']))
        check('침묵 2회 → 유창성 -6', pause['base']['fl'] - pause['two']['fl'] == 6,
              (pause['base']['fl'], pause['two']['fl']))
        check('침묵 4회 → 유창성 감점 상한 -12', pause['base']['fl'] - pause['four']['fl'] == 12,
              (pause['base']['fl'], pause['four']['fl']))
        check('침묵: 분석에 "긴 침묵 2회(총 9초)" 문구',
              any('긴 침묵 2회(총 9초)' in n for n in pause['two']['notes']), pause['two']['notes'])
        check('침묵: 총점에도 반영됨', pause['two']['total'] < pause['base']['total'],
              (pause['base']['total'], pause['two']['total']))

        # ---------------- 2-5) 가짜 SpeechRecognition으로 받아쓰기 경로 검증 ----------------
        # 누적 결과(resultIndex) 형태로 이벤트를 보내 중복 방지 로직까지 함께 확인한다.
        # 앱이 SpeechRecognition을 만들도록 녹음 버튼을 눌러 핸들러를 붙인다 (파일 녹음은 기본 꺼짐)
        pg.evaluate("() => { const b = document.querySelector('#recBtn'); if (b) b.click(); }")
        pg.wait_for_timeout(300)
        pg.evaluate("""() => {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) return;
            const inst = window.__fakeSR;
            if (!inst) return;
            const mk = (items) => items.map(it => { const r = [{ transcript: it[0] }]; r.isFinal = !!it[1]; return r; });
            inst.results = [];
            inst.emitCumulative = function(items){
                this.results = mk(items);
                this.onresult({ resultIndex: items.length - 1, results: this.results });
            };
        }""")
        sttui = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            const inst = window.__fakeSR;
            if (!inst || !inst.emitCumulative) return {skip: true};
            S.recogText = '';
            S.manualEdit = false;
            document.querySelector('#answerBox').value = '';
            inst.onstart && inst.onstart();
            /* 1차: 첫 문장 확정 (마침표 없이) */
            inst.emitCumulative([['I usually go to the park near my home on weekends', true]]);
            /* 2차: 누적 결과 — 앞 문장은 다시 오지만 resultIndex 덕에 새 구간만 붙어야 한다 */
            inst.emitCumulative([
                ['I usually go to the park near my home on weekends', true],
                ['and then we walk around the small trail for about an hour', true]
            ]);
            inst.emitCumulative([
                ['I usually go to the park near my home on weekends', true],
                ['and then we walk around the small trail for about an hour', true],
                ['so I feel much better after that', true]
            ]);
            const box = document.querySelector('#answerBox').value;
            return {skip: false, text: S.recogText, box: box,
                    sentences: window.__OPIC.splitSents(box).length,
                    counter: document.querySelector('#wordCount').textContent,
                    dup: (box.match(/I usually go to the park/g) || []).length};
        }""")
        if sttui.get('skip'):
            print('   (SpeechRecognition 미지원 — 받아쓰기 UI 검사 건너뜀)')
        else:
            print('     [STT UI] %s' % sttui['box'])
            check('받아쓰기: 중복 없이 누적(resultIndex)됨', sttui['dup'] == 1, sttui['dup'])
            check('받아쓰기: 확정 구간마다 마침표가 붙음', sttui['box'].count('.') >= 3, sttui['box'])
            check('받아쓰기: 새 문장 첫 글자 대문자', '. And then' in sttui['box'], sttui['box'])
            check('받아쓰기: UI 카운터가 여러 문장으로 표시', '3 문장' in sttui['counter'], sttui['counter'])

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
                if idx == 5:   # 녹음 중 긴 침묵 2회를 흉내내 다음 문항 저장에 실린다
                    pg.evaluate("() => { const P = window.__OPIC.state.pause; P.count = 2; P.totalSec = 8; }")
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
        check('화면: 긴 침묵 피드백(2회·총 8초) 노출',
              '긴 침묵 2회(총 8초)' in res['gaps'], res['gaps'][:400])
        rows = pg.evaluate("""() => window.__OPIC.state.result.rows
            .filter(r => !r.an.empty).map(r => ({id:r.q.id, sents:r.an.sentences, words:r.an.words}))""")
        bad_rows = [r for r in rows if r['words'] >= 40 and r['sents'] < 2]
        check('화면: 40단어 이상 답변이 1문장으로 잡히지 않음', not bad_rows, bad_rows[:3])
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
