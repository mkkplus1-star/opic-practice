#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 4차 검증 — 서베이 '일 경험 없음'(nowork) 선택 시 직장·업무 질문 제외

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261209d.py

확인 항목
  1) nowork: 난이도 1~6 × 200회 모의고사 생성
     · 직장·업무 전용 세트(sv_work/sv_work2/sv_teacher/sv_self/rp_dinner/rp_meeting/
       md_work/ad_work/ad_remote) 문항 0건 · 콤보 라벨 0건
     · 문항 수(12/15)·콤보 구성이 깨지지 않고, 운동 세트는 정상 출제(규칙 AND 결합)
     · 직장 규칙과 운동 규칙을 동시에 적용(nowork + 운동 미선택)해도 정상
  2) office/eng/teacher/self: 직장 계열 세트가 과잉 차단되지 않고 정상 출제
  3) nowork + student: 학교 콤보 정상, 직장 세트 0건
  4) 화면: nowork일 때 시작 힌트·Part 1 안내에 직장 제외 문구, office면 사라짐
"""
import os
import re
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209d'))
os.makedirs(OUT, exist_ok=True)
PORT = 8148
BASE = 'http://127.0.0.1:%d/' % PORT

WORK_SETS = ['sv_work', 'sv_work2', 'sv_teacher', 'sv_self', 'rp_dinner', 'rp_meeting',
             'md_work', 'ad_work', 'ad_remote']
WORK_LABELS = ['직장·업무', '직장 · 출근과 하루', '교사·교육', '자영업·사업', '팀 회식 예약',
               '회의실 예약', '일 · 5년 전과 지금', '일하는 방식', '원격근무']
EX_TOPICS = ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
             'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'noexercise']

# 페이지 안에서 쓰는 도우미 — 세트의 문항 id 로 실제 출제 세트를 되짚는다
HELPER_JS = r"""
window.__T = (function(){
  const WORK = __WORK_SETS__;
  const EX = __EX_TOPICS__;
  const byQ = {};
  ['survey','drop','roleplay','mid','advanced'].forEach(k => {
    (COMBO_SETS[k] || []).forEach(s => {
      (s.items || []).forEach(q => { (byQ[q] = byQ[q] || []).push(s.id); });
    });
  });
  const workQ = {};
  WORK.forEach(id => {
    const s = (COMBO_SETS.survey || []).concat(COMBO_SETS.drop, COMBO_SETS.roleplay,
               COMBO_SETS.mid, COMBO_SETS.advanced).filter(x => x.id === id)[0];
    ((s && s.items) || []).forEach(q => { workQ[q] = id; });
  });

  function run(opts){
    const S = window.__OPIC.state, O = window.__OPIC;
    const diff = opts.difficulty || 3;
    S.mode = 'exam';
    S.difficulty = diff;
    S.survey = {
      field: opts.field,
      student: opts.student || 'notstudent',
      course: opts.course || 'old',
      housing: opts.housing || 'alone',
      leisure: opts.leisure || ['movie','performance','park','cafe','beach'],
      hobby: opts.hobby || ['music'],
      exercise: opts.exercise || ['walking','jogging','hiking'],
      vacation: opts.vacation || ['trip_domestic','trip_overseas','staycation']
    };
    const need = diff <= 2 ? 12 : 15;
    const res = {runs:0, workQ:0, workLabel:0, workSetIds:{}, seen:{}, badLen:0, badCombo:0,
                 exQ:0, workLabels:[], dupCombo:0};
    for (let i = 0; i < (opts.times || 200); i++) {
      const qs = O.buildExam();
      const meta = S.comboMeta || [];
      res.runs++;
      if (qs.length !== need) res.badLen++;
      const nos = meta.map(m => m.no);
      [0,1,2,3,4].forEach(n => { if (nos.indexOf(n) === -1) res.badCombo++; });
      if (diff >= 3 && nos.indexOf(5) === -1) res.badCombo++;
      const c1 = meta.filter(m => m.no === 1).map(m => m.label)[0];
      const c2 = meta.filter(m => m.no === 2).map(m => m.label)[0];
      if (c1 && c2 && c1 === c2) res.dupCombo++;
      meta.forEach(m => {
        WORK_LABELS_.forEach(lb => {
          if (m.label.indexOf(lb) !== -1) { res.workLabel++; if (res.workLabels.length < 5) res.workLabels.push(m.label); }
        });
      });
      qs.forEach(q => {
        if (workQ[q.id]) { res.workQ++; res.workSetIds[workQ[q.id]] = (res.workSetIds[workQ[q.id]] || 0) + 1; }
        const t = q.topics || [q.topic || q.cat];
        if (EX.indexOf(q.cat) !== -1 || t.some(x => EX.indexOf(x) !== -1)) res.exQ++;
        (byQ[q.id] || []).forEach(sid => { res.seen[sid] = (res.seen[sid] || 0) + 1; });
      });
    }
    return res;
  }
  return {run: run};
})();
"""
HELPER_JS = (HELPER_JS
             .replace('__WORK_SETS__', str(WORK_SETS))
             .replace('__EX_TOPICS__', str(EX_TOPICS))
             .replace('WORK_LABELS_', '__WLB'))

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

        pg.add_script_tag(content="const __WLB = %s;\n" % str(WORK_LABELS) + HELPER_JS)

        # ---------------- 1) nowork — 200회 × 난이도 1~6 ----------------
        nw = pg.evaluate("""() => {
            const out = {};
            for (let d = 1; d <= 6; d++) out['d' + d] = window.__T.run({field:'nowork', difficulty:d, times:200});
            return out;
        }""")
        total_work_q = sum(v['workQ'] for v in nw.values())
        total_work_lb = sum(v['workLabel'] for v in nw.values())
        total_runs = sum(v['runs'] for v in nw.values())
        print('     [nowork 200회×6난이도 = %d회] 직장 문항 %d건 · 직장 라벨 %d건 · 운동 문항 %d건'
              % (total_runs, total_work_q, total_work_lb, sum(v['exQ'] for v in nw.values())))
        detail = ''
        for k, v in nw.items():
            if v['workQ']:
                detail = {k2: v2['workSetIds'] for k2, v2 in nw.items() if v2['workQ']}
                break
        check('nowork → 200회×난이도 1~6에서 직장·업무 세트 문항 0건', total_work_q == 0, detail)
        check('nowork → 직장·업무 콤보 라벨 0건', total_work_lb == 0,
              [v['workLabels'] for v in nw.values() if v['workLabels']][:1])
        check('nowork → 문항 수 정상(난이도 1~2는 12, 3~6은 15)',
              all(v['badLen'] == 0 for v in nw.values()), {k: v['badLen'] for k, v in nw.items()})
        check('nowork → 콤보 1~4(+5) 구성 누락 없음', all(v['badCombo'] == 0 for v in nw.values()),
              {k: v['badCombo'] for k, v in nw.items()})
        check('nowork → 콤보 1·2가 같은 세트로 중복되지 않음', all(v['dupCombo'] == 0 for v in nw.values()),
              {k: v['dupCombo'] for k, v in nw.items()})
        # 운동은 고른 상태 → 운동 세트는 정상 출제되어야 한다 (직장 규칙이 운동을 말아먹지 않음)
        jog = sum(nw['d%d' % d]['seen'].get(s, 0) for d in range(1, 7)
                  for s in ('sv_jogging', 'sv_jogging2', 'sv_jogging3', 'sv_jogging4'))
        print('     [nowork 운동 유지] 조깅 계열 세트 %d회' % jog)
        check('nowork + 운동 선택 → 운동 세트 정상 출제', jog > 0, jog)
        nw_nowork_set = nw['d3']['seen'].get('sv_nowork', 0)
        check("nowork → '일상·준비 중'(sv_nowork) 콤보 정상 출제", nw_nowork_set > 0, nw_nowork_set)

        # 두 규칙 AND: nowork + 운동 미선택
        both = pg.evaluate("""() => window.__T.run({field:'nowork', difficulty:5, times:200,
            exercise:['noexercise']})""")
        print('     [nowork+운동 미선택] 직장 %d · 운동 %d' % (both['workQ'], both['exQ']))
        check('nowork + 운동 미선택 → 직장 0건 AND 운동 0건',
              both['workQ'] == 0 and both['exQ'] == 0, (both['workQ'], both['exQ']))

        # ---------------- 2) 직업 선택 시 과잉 차단 없음 ----------------
        jobs = pg.evaluate("""() => {
            const r = {};
            r.office = window.__T.run({field:'office', difficulty:3, times:200});
            r.office5 = window.__T.run({field:'office', difficulty:5, times:200});
            r.office6 = window.__T.run({field:'office', difficulty:6, times:200});
            r.eng = window.__T.run({field:'eng', difficulty:4, times:200});
            r.teacher = window.__T.run({field:'teacher', difficulty:3, times:200});
            r.self = window.__T.run({field:'self', difficulty:3, times:200});
            return r;
        }""")
        for k in ('office', 'eng', 'teacher', 'self'):
            seen = jobs[k]['seen']
            print('     [%s] sv_work %d · sv_work2 %d · sv_teacher %d · sv_self %d'
                  % (k, seen.get('sv_work', 0), seen.get('sv_work2', 0),
                     seen.get('sv_teacher', 0), seen.get('sv_self', 0)))
        check('office → sv_work 출제', jobs['office']['seen'].get('sv_work', 0) > 0,
              jobs['office']['seen'].get('sv_work', 0))
        check('office → sv_work2 출제', jobs['office']['seen'].get('sv_work2', 0) > 0,
              jobs['office']['seen'].get('sv_work2', 0))
        check('office 난이도 3 → 롤플레이 직장 세트(rp_dinner/rp_meeting) 출제',
              jobs['office']['seen'].get('rp_dinner', 0) + jobs['office']['seen'].get('rp_meeting', 0) > 0,
              (jobs['office']['seen'].get('rp_dinner', 0), jobs['office']['seen'].get('rp_meeting', 0)))
        check('office 난이도 3 → md_work 출제', jobs['office']['seen'].get('md_work', 0) > 0,
              jobs['office']['seen'].get('md_work', 0))
        adv_ok = (jobs['office5']['seen'].get('ad_work', 0) + jobs['office6']['seen'].get('ad_work', 0) > 0
                  and jobs['office5']['seen'].get('ad_remote', 0) + jobs['office6']['seen'].get('ad_remote', 0) > 0)
        check('office 난이도 5·6 → ad_work/ad_remote 출제', adv_ok,
              (jobs['office5']['seen'].get('ad_work', 0), jobs['office6']['seen'].get('ad_work', 0),
               jobs['office5']['seen'].get('ad_remote', 0), jobs['office6']['seen'].get('ad_remote', 0)))
        check('eng → sv_work 출제', jobs['eng']['seen'].get('sv_work', 0) > 0,
              jobs['eng']['seen'].get('sv_work', 0))
        check('teacher → sv_teacher 출제', jobs['teacher']['seen'].get('sv_teacher', 0) > 0,
              jobs['teacher']['seen'].get('sv_teacher', 0))
        check('self → sv_self 출제', jobs['self']['seen'].get('sv_self', 0) > 0,
              jobs['self']['seen'].get('sv_self', 0))
        check('직업 선택 시 문항 수·콤보 구성 정상',
              all(v['badLen'] == 0 and v['badCombo'] == 0 for v in jobs.values()),
              {k: (v['badLen'], v['badCombo']) for k, v in jobs.items()})

        # ---------------- 3) nowork + student ----------------
        stu = pg.evaluate("""() => {
            const a = window.__T.run({field:'nowork', student:'student', difficulty:3, times:200});
            const b = window.__T.run({field:'nowork', student:'student', course:'degree', difficulty:3, times:200});
            const c = window.__T.run({field:'nowork', student:'student', difficulty:6, times:200,
                                      leisure:['movie','park','cafe','beach','shopping','camping'],
                                      hobby:['music','reading'], exercise:['walking','gym','hiking'],
                                      vacation:['trip_domestic','trip_overseas','staycation']});
            return {a:a, b:b, c:c};
        }""")
        print('     [nowork+student] sv_school %d · sv_school_recent %d · 직장 %d'
              % (stu['a']['seen'].get('sv_school', 0), stu['b']['seen'].get('sv_school_recent', 0),
                 stu['a']['workQ'] + stu['b']['workQ'] + stu['c']['workQ']))
        check('nowork + student → 학교 콤보 출제', stu['a']['seen'].get('sv_school', 0) > 0,
              stu['a']['seen'].get('sv_school', 0))
        check('nowork + student → 직장 세트 0건 (난이도 3·6)',
              stu['a']['workQ'] + stu['b']['workQ'] + stu['c']['workQ'] == 0,
              (stu['a']['workQ'], stu['b']['workQ'], stu['c']['workQ']))

        # ---------------- 4) 소스 확인 — 실제로 필터에 걸려 있는지 ----------------
        src = open(os.path.join(ROOT, 'js', 'app.js'), encoding='utf-8').read()
        combos_src = open(os.path.join(ROOT, 'js', 'combos.js'), encoding='utf-8').read()
        check('allowedSet이 운동·직장 규칙을 AND로 결합',
              '(exerciseOn() || !isExerciseSet(set)) && (workOn() || !isWorkOnlySet(set))' in src, '')
        check('isWorkOnlySet(null) → false 가드 존재',
              re.search(r"function isWorkOnlySet\(set\) \{\s*if \(!set\) return false;", src) is not None, '')
        check('WORK_SET_IDS 상수에 제외 9세트 정의',
              'const WORK_SET_IDS' in combos_src
              and all("'%s'" % s in combos_src for s in WORK_SETS),
              [s for s in WORK_SETS if "'%s'" % s not in combos_src])

        # ---------------- 5) 화면 ----------------
        pg.reload(wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        ui = {}
        ui['nowork'] = pg.evaluate("""() => ({
            field: window.__OPIC.state.survey.field,
            hint: document.querySelector('#surveyHint').textContent,
            note: document.querySelector('section[data-part="p1"] .sv-intro').textContent
        })""")
        print('     [화면 nowork] %s' % ui['nowork']['hint'][:140])
        check('화면: 기본값 nowork → 시작 힌트에 직장 제외 안내',
              '일 경험 없음을 골라 직장·업무 주제 콤보는 나오지 않습니다' in ui['nowork']['hint'],
              ui['nowork']['hint'])
        check('화면: Part 1 안내 문구가 일 경험 없음 기준으로 바뀜',
              '일 경험 없음을 고르면 직장·업무 주제 질문은 나오지 않습니다' in ui['nowork']['note'],
              ui['nowork']['note'])
        check('화면: nowork → 운동은 고른 상태라 운동 안내는 붙지 않음',
              '운동 주제 콤보는 나오지 않습니다' not in ui['nowork']['hint'], ui['nowork']['hint'])
        pg.screenshot(path=os.path.join(OUT, '01-survey-nowork-hint.png'), full_page=True)

        pg.click('section[data-part="p1"] [data-item="office"]')
        pg.wait_for_timeout(200)
        ui['office'] = pg.evaluate("""() => ({
            field: window.__OPIC.state.survey.field,
            hint: document.querySelector('#surveyHint').textContent
        })""")
        print('     [화면 office] %s' % ui['office']['hint'][:140])
        check('화면: office 선택 → 직장 제외 안내가 사라짐',
              '직장·업무 주제 콤보는 나오지 않습니다' not in ui['office']['hint'],
              ui['office']['hint'])
        pg.screenshot(path=os.path.join(OUT, '02-survey-office-hint.png'), full_page=True)

        pg.click('section[data-part="p1"] [data-item="nowork"]')
        pg.wait_for_timeout(200)
        pg.click('.diff-btn[data-diff="3"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg.wait_for_timeout(500)
        run_ui = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            return {n:S.questions.length, labels:S.comboMeta.map(m => m.label)};
        }""")
        bad = [l for l in run_ui['labels'] for w in WORK_LABELS if w in l]
        print('     [화면 진행] %d문항 · 콤보 %s' % (run_ui['n'], run_ui['labels']))
        check('화면: nowork + 난이도 3으로 시작 → 15문항', run_ui['n'] == 15, run_ui['n'])
        check('화면: 진행 화면 콤보 라벨에 직장 세트 없음', not bad, bad)
        pg.screenshot(path=os.path.join(OUT, '03-exam-nowork-labels.png'), full_page=False)

        # 모바일
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        m = ctx2.new_page()
        m.goto(BASE, wait_until='networkidle')
        m.add_style_tag(content='.topbar{position:static !important}')
        m.screenshot(path=os.path.join(OUT, '04-mobile-nowork.png'), full_page=False)
        mhint = m.evaluate("() => document.querySelector('#surveyHint').textContent")
        check('모바일 390: 직장 제외 안내 표시',
              '직장·업무 주제 콤보는 나오지 않습니다' in mhint, mhint)

        check('콘솔 오류 없음', not console, console[:5])
        real_failures = [f for f in failures if 'ERR_ABORTED' not in f]
        check('실패한 요청 없음(음원 중단 제외)', not real_failures, real_failures[:5])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
