#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 3차 라이브 확인 — mkkplus1-star.github.io/opic-practice

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_live_20261209c.py

라이브에 올라간 app.js가 새 규칙으로 도는지 확인한다.
  1) 14·15번 2문항 스킵 → 등급 IH (IM3 강등 없음)
  2) '운동을 전혀 하지 않음' + 조깅 동시 선택 → 조깅 문항 출제
  3) 11번 스킵 → IH 상한, 12번 스킵 → IH 상한
"""
import os
import sys

from playwright.sync_api import sync_playwright

URL = 'https://mkkplus1-star.github.io/opic-practice/'
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                   '..', '..', 'downloads', 'opic-live-20261209c'))
os.makedirs(OUT, exist_ok=True)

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
  return extra;
}
"""

results = []


def check(label, ok, detail=''):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + label + ('' if not detail else ' :: ' + str(detail)))


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pg.evaluate("() => { window.__ANS = " + ANS_JS.strip() + " ; }")
        # 위 식이 안 되면 스크립트 태그로 재주입
        if not pg.evaluate("() => typeof window.__ANS"):
            pg.add_script_tag(content=ANS_JS + "\nwindow.__ANS = ansFor;")

        pg.evaluate("""() => { const S = window.__OPIC.state;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe','beach','shopping','camping'], hobby:['music','reading'],
                        exercise:['noexercise','jogging'], vacation:['trip_domestic','trip_overseas','staycation']}; }""")
        pg.click('.diff-btn[data-diff="5"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        pg.wait_for_timeout(700)

        info = pg.evaluate("""() => { const O = window.__OPIC, S = O.state;
            return {n:S.questions.length, q14:S.questions[13].id, q15:S.questions[14].id}; }""")
        check('라이브: 난이도 5 → 15문항', info['n'] == 15, info)

        pg.fill('#answerBox', 'Hello, my name is Jeongjae and I work as an engineer in Hwaseong.')
        pg.click('#nextBtn')
        pg.wait_for_timeout(250)
        for _ in range(20):
            if pg.evaluate("() => window.__OPIC.state.view") != 'exam':
                break
            idx = pg.evaluate("() => window.__OPIC.state.idx")
            if idx in (13, 14):
                pg.click('#nextBtn')
            else:
                pg.fill('#answerBox', pg.evaluate("i => window.__ANS(window.__OPIC.state.questions[i])", idx))
                pg.click('#nextBtn')
            pg.wait_for_timeout(90)
        pg.wait_for_selector('#view-result:not([hidden])', timeout=15000)
        pg.wait_for_timeout(600)
        res = pg.evaluate("""() => { const R = window.__OPIC.state.result;
            return {skips:R.unanswered, base:R.autoTotal, final:R.finalTotal, band:R.band,
                    penalty:R.rule.penalty, ceiling:R.rule.ceiling,
                    bandText:document.querySelector('#bandText').textContent,
                    gaps:document.querySelector('#gapList').innerText}; }""")
        print('   [라이브 14·15 스킵] base %s · final %s · band %s · penalty %s · ceiling %s'
              % (res['base'], res['final'], res['bandText'], res['penalty'], res['ceiling']))
        check('라이브: 14·15번 스킵 → 감점 0', res['penalty'] == 0, res['penalty'])
        check('라이브: 14·15번 스킵 → 등급 IH', res['bandText'] == 'IH', res['bandText'])
        check('라이브: AL 안내 문구 노출', 'AL을 가르는' in res['gaps'], res['gaps'][:120])
        pg.screenshot(path=os.path.join(OUT, '01-live-result-adv-skip.png'), full_page=True)

        # 운동 동시 선택 → 조깅 출제
        jog = pg.evaluate("""() => { const O = window.__OPIC, S = O.state;
            S.difficulty = 3;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'],
                        exercise:['noexercise','jogging'], vacation:['trip_domestic']};
            let jogCount = 0;
            for (let i=0;i<100;i++) O.buildExam().forEach(q=>{
                const t = q.topics || [q.topic||q.cat];
                if (q.cat === 'jogging' || t.indexOf('jogging') !== -1) jogCount++;
            });
            return jogCount; }""")
        check('라이브: 운동 안 함 + 조깅 → 조깅 문항 출제', jog > 0, jog)

        # 11·12번 개별 스킵
        rp = pg.evaluate("""() => { const O = window.__OPIC, S = O.state;
            S.difficulty = 5;
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'], exercise:['jogging'],
                        vacation:['trip_domestic']};
            function run(skip){
                S.questions = O.buildExam();
                S.answers = S.questions.map((q,i)=> skip.indexOf(i)!==-1
                    ? {text:'', dur:0} : {text:window.__ANS(q), dur:70});
                const R = O.computeResult();
                return {penalty:R.rule.penalty, ceiling:R.rule.ceiling,
                        rpAsk:R.rule.rpAsk, rpSolve:R.rule.rpSolve};
            }
            return {ask: run([10]), solve: run([11])}; }""")
        check('라이브: 11번 스킵 → 감점 5 · 상한 IH',
              rp['ask']['penalty'] == 5 and rp['ask']['ceiling'] == 88, rp['ask'])
        check('라이브: 12번 스킵 → 감점 7 · 상한 IH',
              rp['solve']['penalty'] == 7 and rp['solve']['ceiling'] == 88, rp['solve'])

        # STT 문장 구분 · 문장 수 · 긴 침묵 규칙
        stt = pg.evaluate("""() => {
            const O = window.__OPIC;
            const flat = 'I usually go to the park near my home on weekends and then I walk around the small trail '
                + 'for about an hour so I feel much better after that but last Saturday it was raining actually '
                + 'I still went there with my wife because we both like the quiet air so it was a good day overall';
            const chunks = ['I usually go there on weekends', 'and then we walk for an hour',
                            'so I feel much better', 'but last Saturday it was raining'];
            let box = '';
            chunks.forEach(c => { box = (box + ' ' + O.punctuateStt(c)).replace(/\\s+/g, ' ').trim(); });
            const S = O.state;
            S.questions = O.buildExam();
            const q = S.questions[1];
            const text = 'I usually go there on weekends because it is close to my home. '
                + 'For example, last Saturday we met at ten and stayed until lunch. '
                + 'There is a small trail near the trees, so we walk for about an hour. '
                + 'Overall, I go there twice a month and I always feel better.';
            const a = O.analyze(q, {text:text, dur:70});
            const b = O.analyze(q, {text:text, dur:70, pauses:{count:2, totalSec:8}});
            return {threshold: O.LONG_PAUSE_MS, flatWords: O.wordsIn(flat), flatSents: O.splitSents(flat).length,
                    boxSents: O.splitSents(box).length, box: box,
                    flBase: a.fl, flPause: b.fl, notes: b.notes};
        }""")
        check('라이브: 받아쓰기 확정 구간마다 문장 부호', stt['box'].count('.') >= 4, stt['box'])
        check('라이브: 구두점 없는 덧붙임도 여러 문장으로 계산',
              stt['flatWords'] >= 50 and stt['flatSents'] >= 5, (stt['flatWords'], stt['flatSents']))
        check('라이브: 침묵 임계값 5초', stt['threshold'] == 5000, stt['threshold'])
        check('라이브: 침묵 2회 → 유창성 -6',
              stt['flBase'] - stt['flPause'] == 6, (stt['flBase'], stt['flPause']))
        check('라이브: 침묵 피드백 문구', any('긴 침묵 2회(총 8초)' in n for n in stt['notes']), stt['notes'])

        check('라이브: 페이지 오류 없음', not errs, errs[:3])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
