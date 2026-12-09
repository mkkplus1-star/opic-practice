#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 4차 라이브 확인 — mkkplus1-star.github.io/opic-practice

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_live_20261209d.py

라이브에 올라간 코드가 새 상태인지 확인한다.
  1) sv_nowork 세트 제거 · SURVEY_SET.nowork === null · wk01·wk06 삭제 (QDB 692)
  2) nowork 300회 생성 → "일을 하고 있지 않다" 전제 문항 0건 · 빈 라벨 0건 · 12/15 정상
  3) office 200회 → sv_work/sv_work2/md_work 정상 출제(회귀 없음)
  4) 화면: Part 1 안내 문구 · 시작 후 콤보 라벨 · 모바일 390
"""
import os
import sys

from playwright.sync_api import sync_playwright

URL = 'https://mkkplus1-star.github.io/opic-practice/'
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                   '..', '..', 'downloads', 'opic-verify-20261209d'))
os.makedirs(OUT, exist_ok=True)

PREMISE_PAT = r'not working at the moment|일을 하고 있지 않|일하고 있지 않|are not working'

HELPER = r"""
window.__T = (function(){
  const PREM = new RegExp(__PREM__, 'i');
  function survey(field){
    return {field: field, student:'notstudent', course:'old', housing:'alone',
            leisure:['movie','performance','park','cafe','beach'], hobby:['music'],
            exercise:['walking','jogging','hiking'],
            vacation:['trip_domestic','trip_overseas','staycation']};
  }
  function run(field, diff, times){
    const S = window.__OPIC.state, O = window.__OPIC;
    const res = {runs:0, prem:0, premQ:[], emptyLabel:0, badLen:0, badRp:0, badC5:0, seen:{}, err:null};
    for (let i = 0; i < times; i++) {
      S.mode = 'exam'; S.difficulty = diff; S.survey = survey(field);
      let qs;
      try { qs = O.buildExam(); } catch (e) { res.err = String(e); break; }
      const meta = S.comboMeta || [];
      res.runs++;
      if (qs.length !== (diff <= 2 ? 12 : 15)) res.badLen++;
      meta.forEach(m => { if (!m || !m.label || String(m.label).indexOf('undefined') !== -1) res.emptyLabel++; });
      if (meta.length !== qs.length) res.emptyLabel++;
      const rp = meta.filter(m => m.no === 4)[0];
      const c5 = meta.filter(m => m.no === 5)[0];
      if (!rp || rp.size !== (diff <= 2 ? 2 : 3)) res.badRp++;
      if (diff >= 3 && (!c5 || c5.size !== 2)) res.badC5++;
      qs.forEach(q => {
        if (PREM.test(q.q || '') || PREM.test(q.ko || '')) {
          res.prem++; if (res.premQ.length < 3) res.premQ.push(q.id);
        }
        ['survey','drop','roleplay','mid','advanced'].forEach(k =>
          (COMBO_SETS[k] || []).forEach(s => {
            if ((s.items||[]).indexOf(q.id) !== -1) res.seen[s.id] = (res.seen[s.id]||0) + 1;
          }));
      });
    }
    return res;
  }
  return {run: run, premPat: __PREM__};
})();
"""
HELPER = HELPER.replace('__PREM__', "'" + PREMISE_PAT + "'")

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

        # 1) 배포 상태
        st = pg.evaluate("""() => {
            const byId = {}; QDB.forEach(q => { byId[q.id] = q; });
            const re = new RegExp(window.__T.premPat, 'i');
            return {
              qdb: QDB.length,
              wk01: !!byId['wk01'], wk06: !!byId['wk06'], wk07: !!byId['wk07'],
              prem: QDB.filter(q => re.test(q.q || '') || re.test(q.ko || '')).map(q => q.id),
              surveySet: SURVEY_SET.nowork,
              setIds: [].concat(COMBO_SETS.survey, COMBO_SETS.drop, COMBO_SETS.roleplay,
                                COMBO_SETS.mid, COMBO_SETS.advanced).map(s => s.id),
              surveyCount: COMBO_SETS.survey.length
            };
        }""")
        print('     [라이브 DB] 문항 %d · 서베이 세트 %d · nowork 매핑 %s'
              % (st['qdb'], st['surveyCount'], st['surveySet']))
        check('라이브: wk01·wk06 삭제 · wk07 유지', not st['wk01'] and not st['wk06'] and st['wk07'],
              (st['wk01'], st['wk06'], st['wk07']))
        check('라이브: 전제 문항 0건', not st['prem'], st['prem'])
        check('라이브: sv_nowork 세트 제거', 'sv_nowork' not in st['setIds'],
              [s for s in st['setIds'] if 'nowork' in s])
        check('라이브: SURVEY_SET.nowork === null', st['surveySet'] is None, st['surveySet'])
        check('라이브: QDB 692문항 · 서베이 86세트', st['qdb'] == 692 and st['surveyCount'] == 86,
              (st['qdb'], st['surveyCount']))

        # 2) nowork 300회
        nw = pg.evaluate("""() => ({d2: window.__T.run('nowork', 2, 50),
                                    d3: window.__T.run('nowork', 3, 50),
                                    d4: window.__T.run('nowork', 4, 50),
                                    d5: window.__T.run('nowork', 5, 50),
                                    d6: window.__T.run('nowork', 6, 50),
                                    d1: window.__T.run('nowork', 1, 50)})""")
        agg = {'runs': 0, 'prem': 0, 'premQ': [], 'emptyLabel': 0, 'badLen': 0, 'badRp': 0, 'badC5': 0, 'err': None}
        for v in nw.values():
            for f in ('runs', 'prem', 'emptyLabel', 'badLen', 'badRp', 'badC5'):
                agg[f] += v[f]
            agg['premQ'] += v['premQ']
            agg['err'] = agg['err'] or v['err']
        print('     [라이브 nowork 300회] 전제 %d · 빈 라벨 %d · 문항수 %d · 롤플레이 %d · 14~15 %d'
              % (agg['prem'], agg['emptyLabel'], agg['badLen'], agg['badRp'], agg['badC5']))
        check('라이브 nowork 300회: 예외 없음', agg['err'] is None and agg['runs'] == 300, (agg['err'], agg['runs']))
        check('라이브 nowork 300회: 전제 문항 0건', agg['prem'] == 0, agg['premQ'])
        check('라이브 nowork 300회: 빈 라벨 0건', agg['emptyLabel'] == 0, agg['emptyLabel'])
        check('라이브 nowork 300회: 문항 수 정상', agg['badLen'] == 0, agg['badLen'])
        check('라이브 nowork 300회: 롤플레이/14~15 구성 정상',
              agg['badRp'] == 0 and agg['badC5'] == 0, (agg['badRp'], agg['badC5']))

        # 3) office 회귀
        of = pg.evaluate("""() => ({d3: window.__T.run('office', 3, 200),
                                    d5: window.__T.run('office', 5, 200)})""")
        o3 = of['d3']['seen']
        print('     [라이브 office] sv_work %d · sv_work2 %d · md_work %d · rp_dinner %d · ad_work %d'
              % (o3.get('sv_work', 0), o3.get('sv_work2', 0), o3.get('md_work', 0),
                 o3.get('rp_dinner', 0), of['d5']['seen'].get('ad_work', 0)))
        check('라이브 office: sv_work·sv_work2·md_work 정상 출제',
              o3.get('sv_work', 0) > 0 and o3.get('sv_work2', 0) > 0 and o3.get('md_work', 0) > 0,
              (o3.get('sv_work', 0), o3.get('sv_work2', 0), o3.get('md_work', 0)))
        check('라이브 office: 난이도 5 ad_work 출제', of['d5']['seen'].get('ad_work', 0) > 0,
              of['d5']['seen'].get('ad_work', 0))

        # 4) 화면
        pg.reload(wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        note = pg.evaluate("() => document.querySelector('section[data-part=\"p1\"] .sv-intro').textContent")
        print('     [라이브 화면] %s' % note.strip())
        check('라이브 화면: Part 1 안내가 일 전제 질문 없이 다른 주제로 출제된다는 내용',
              '일을 전제로 한 질문 없이' in note or '다른 주제로 출제' in note, note)
        pg.screenshot(path=os.path.join(OUT, 'live-01-survey-nowork.png'), full_page=True)
        pg.locator('section[data-part="p1"]').screenshot(
            path=os.path.join(OUT, 'live-02-part1-note-zoom.png'))

        pg.click('.diff-btn[data-diff="3"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        pg.wait_for_timeout(700)
        run_ui = pg.evaluate("""() => { const S = window.__OPIC.state;
            return {n:S.questions.length, labels:S.comboMeta.map(m => m.label),
                    q1:S.questions[0].q, ids:S.questions.map(q => q.id)}; }""")
        print('     [라이브 진행] %d문항 · %s' % (run_ui['n'], ' / '.join(run_ui['labels'])))
        check('라이브 화면: nowork로 시작 → 15문항·라벨 정상',
              run_ui['n'] == 15 and len(run_ui['labels']) == 15
              and all(l and 'undefined' not in l for l in run_ui['labels']), run_ui['labels'][:5])
        check('라이브 화면: 1번 고정 자기소개', 'about yourself' in run_ui['q1'], run_ui['q1'][:50])
        pg.screenshot(path=os.path.join(OUT, 'live-03-exam-nowork-q1.png'), full_page=False)

        # 모바일
        pg2 = b.new_page(viewport={'width': 390, 'height': 844})
        pg2.goto(URL, wait_until='networkidle')
        pg2.add_style_tag(content='.topbar{position:static !important}')
        mnote = pg2.evaluate("() => document.querySelector('section[data-part=\"p1\"] .sv-intro').textContent")
        check('라이브 모바일 390: Part 1 안내 표시',
              '일을 전제로 한 질문' in mnote or '다른 주제로 출제' in mnote, mnote)
        pg2.screenshot(path=os.path.join(OUT, 'live-04-mobile-nowork.png'), full_page=False)

        check('라이브: 페이지 오류 없음', not errs, errs[:3])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
