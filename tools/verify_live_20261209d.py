#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 4차 라이브 확인 — mkkplus1-star.github.io/opic-practice

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_live_20261209d.py

라이브에 올라간 app.js가 '일 경험 없음' 규칙으로 도는지 확인한다.
  1) nowork로 200회 생성 → 직장·업무 세트 0건 (운동 세트는 정상)
  2) office로 200회 생성 → sv_work/sv_work2 정상 출제
  3) 화면: nowork 힌트·Part 1 안내 문구 / office 선택 시 사라짐 / 15문항 시작
"""
import os
import sys

from playwright.sync_api import sync_playwright

URL = 'https://mkkplus1-star.github.io/opic-practice/'
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                   '..', '..', 'downloads', 'opic-verify-20261209d', 'live'))
os.makedirs(OUT, exist_ok=True)

WORK_SETS = ['sv_work', 'sv_work2', 'sv_teacher', 'sv_self', 'rp_dinner', 'rp_meeting',
             'md_work', 'ad_work', 'ad_remote']
WORK_LABELS = ['직장·업무', '직장 · 출근과 하루', '교사·교육', '자영업·사업', '팀 회식 예약',
               '회의실 예약', '일 · 5년 전과 지금', '일하는 방식', '원격근무']

HELPER = r"""
window.__W = (function(){
  const WORK = __WORK__;
  const workQ = {};
  ['survey','drop','roleplay','mid','advanced'].forEach(k =>
    (COMBO_SETS[k] || []).forEach(s => {
      if (WORK.indexOf(s.id) === -1) return;
      (s.items || []).forEach(q => { workQ[q] = s.id; });
    }));
  function run(field, diff, times){
    const S = window.__OPIC.state, O = window.__OPIC;
    S.mode = 'exam'; S.difficulty = diff;
    S.survey = {field:field, student:'notstudent', course:'old', housing:'alone',
                leisure:['movie','performance','park','cafe','beach'], hobby:['music'],
                exercise:['walking','jogging','hiking'],
                vacation:['trip_domestic','trip_overseas','staycation']};
    let work = 0, seen = {}, n = 0, badLen = 0, labels = [];
    for (let i = 0; i < times; i++) {
      const qs = O.buildExam();
      n = qs.length;
      if (qs.length !== (diff <= 2 ? 12 : 15)) badLen++;
      qs.forEach(q => {
        if (workQ[q.id]) work++;
        ['survey','drop','roleplay','mid','advanced'].forEach(k =>
          (COMBO_SETS[k] || []).forEach(s => { if ((s.items||[]).indexOf(q.id) !== -1) seen[s.id] = (seen[s.id]||0)+1; }));
      });
      (S.comboMeta || []).forEach(m => labels.push(m.label));
    }
    return {work: work, seen: seen, n: n, badLen: badLen, labels: labels.slice(0, 15)};
  }
  return {run: run};
})();
"""
HELPER = HELPER.replace('__WORK__', str(WORK_SETS))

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
        pg.add_script_tag(content=HELPER)

        # 0) 라이브 파일이 새 버전인지
        ver = pg.evaluate("() => typeof WORK_SET_IDS !== 'undefined' && WORK_SET_IDS.length")
        check('라이브: 새 코드(WORK_SET_IDS 9세트) 배포 확인', ver == len(WORK_SETS), ver)

        # 1) 화면 문구
        ui = pg.evaluate("""() => ({
            field: window.__OPIC.state.survey.field,
            hint: document.querySelector('#surveyHint').textContent,
            note: document.querySelector('section[data-part="p1"] .sv-intro').textContent})""")
        print('     [라이브 화면] %s' % ui['hint'][:140])
        check('라이브: nowork 기본 → 시작 힌트에 직장 제외 안내',
              '일 경험 없음을 골라 직장·업무 주제 콤보는 나오지 않습니다' in ui['hint'], ui['hint'])
        check('라이브: Part 1 안내 문구 교체',
              '일 경험 없음을 고르면 직장·업무 주제 질문은 나오지 않습니다' in ui['note'], ui['note'])
        pg.screenshot(path=os.path.join(OUT, '01-live-survey-nowork.png'), full_page=True)

        # 2) 엔진 — nowork 200회(난이도 3·5) 직장 0건
        nw = pg.evaluate("""() => ({d3: window.__W.run('nowork', 3, 200),
                                    d5: window.__W.run('nowork', 5, 200),
                                    d6: window.__W.run('nowork', 6, 200)})""")
        print('     [라이브 nowork] 직장 %d · %d · %d'
              % (nw['d3']['work'], nw['d5']['work'], nw['d6']['work']))
        check('라이브: nowork 200회×난이도 3·5·6 → 직장 세트 0건',
              nw['d3']['work'] + nw['d5']['work'] + nw['d6']['work'] == 0,
              (nw['d3']['work'], nw['d5']['work'], nw['d6']['work']))
        check('라이브: nowork → 문항 수 정상', nw['d3']['badLen'] == 0 and nw['d5']['badLen'] == 0,
              (nw['d3']['n'], nw['d5']['n']))
        jog = sum(nw['d3']['seen'].get(s, 0) for s in ('sv_jogging', 'sv_jogging2', 'sv_jogging3', 'sv_jogging4'))
        check('라이브: nowork + 운동 선택 → 운동 세트 정상', jog > 0, jog)

        # 3) office — 직장 세트 정상 출제
        of = pg.evaluate("""() => ({d3: window.__W.run('office', 3, 200),
                                    d5: window.__W.run('office', 5, 200)})""")
        print('     [라이브 office] sv_work %d · sv_work2 %d · ad_work %d · md_work %d'
              % (of['d3']['seen'].get('sv_work', 0), of['d3']['seen'].get('sv_work2', 0),
                 of['d5']['seen'].get('ad_work', 0), of['d3']['seen'].get('md_work', 0)))
        check('라이브: office → sv_work/sv_work2 출제',
              of['d3']['seen'].get('sv_work', 0) > 0 and of['d3']['seen'].get('sv_work2', 0) > 0,
              (of['d3']['seen'].get('sv_work', 0), of['d3']['seen'].get('sv_work2', 0)))
        check('라이브: office 난이도 5 → ad_work 출제', of['d5']['seen'].get('ad_work', 0) > 0,
              of['d5']['seen'].get('ad_work', 0))

        # 4) 화면 조작 — office 클릭 후 안내 사라짐, nowork로 시작
        pg.click('section[data-part="p1"] [data-item="office"]')
        pg.wait_for_timeout(200)
        h2 = pg.evaluate("() => document.querySelector('#surveyHint').textContent")
        check('라이브: office 선택 → 직장 제외 안내 사라짐',
              '직장·업무 주제 콤보는 나오지 않습니다' not in h2, h2)
        pg.screenshot(path=os.path.join(OUT, '02-live-survey-office.png'), full_page=True)

        pg.click('section[data-part="p1"] [data-item="nowork"]')
        pg.wait_for_timeout(200)
        pg.click('.diff-btn[data-diff="3"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        pg.wait_for_timeout(700)
        run_ui = pg.evaluate("""() => { const S = window.__OPIC.state;
            return {n:S.questions.length, labels:S.comboMeta.map(m => m.label)}; }""")
        bad = [l for l in run_ui['labels'] for w in WORK_LABELS if w in l]
        print('     [라이브 진행] %d문항 · %s' % (run_ui['n'], ' / '.join(run_ui['labels'])))
        check('라이브: nowork + 난이도 3 시작 → 15문항', run_ui['n'] == 15, run_ui['n'])
        check('라이브: 진행 콤보 라벨에 직장 세트 없음', not bad, bad)
        pg.screenshot(path=os.path.join(OUT, '03-live-exam-nowork.png'), full_page=False)

        # 모바일
        pg2 = b.new_page(viewport={'width': 390, 'height': 844})
        pg2.goto(URL, wait_until='networkidle')
        pg2.add_style_tag(content='.topbar{position:static !important}')
        mh = pg2.evaluate("() => document.querySelector('#surveyHint').textContent")
        check('라이브 모바일 390: 직장 제외 안내 표시',
              '직장·업무 주제 콤보는 나오지 않습니다' in mh, mh)
        pg2.screenshot(path=os.path.join(OUT, '04-live-mobile-nowork.png'), full_page=False)

        check('라이브: 페이지 오류 없음', not errs, errs[:3])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
