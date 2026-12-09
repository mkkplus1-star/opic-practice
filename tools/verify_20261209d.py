#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 4차 검증 — '일 경험 없음'(nowork) 선택 시 "일을 하고 있지 않다" 전제 문항 제거

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261209d.py

확인 항목
  1) DB: wk01·wk06(“You said you are not working at the moment …”) 삭제, 같은 전제의 다른
     문항 없음, 세트에 매달린 문항 id 누락 없음
  2) sv_nowork 세트 제거 — COMBO_SETS 에 없고 SURVEY_SET.nowork === null
  3) nowork + notstudent + old 로 300회 생성(난이도 1~6 각 50회)
     · 전제 문항 0건 · 빈 라벨/undefined 라벨 0건 · 콤보 누락 0건 · 문항 12/15 정상
     · 롤플레이 3문항(난이도 1~2는 2문항) · 14~15번 2문항 · 한 회차 문항 중복 없음
     · 서베이를 비운 극단값에서도 빈 세트·undefined 없이 구성
  4) office/teacher/eng/self/student 200회 → 기존 출제 정상(회귀 없음)
  5) 집중 연습(drill) 모드에서 삭제한 두 문항이 나오지 않고, 일(cat work) 연습은 그대로 동작
  6) 화면: Part 1 안내 문구 · 시작 후 콤보 라벨 정상 표시
"""
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209d'))
os.makedirs(OUT, exist_ok=True)
PORT = 8151
BASE = 'http://127.0.0.1:%d/' % PORT

# "일을 하고 있지 않다"를 전제하는 표현 (영문 q + 한글 ko)
PREMISE_PAT = r'not working at the moment|일을 하고 있지 않|일하고 있지 않|are not working'

HELPER = r"""
window.__T = (function(){
  const PREM = new RegExp(__PREM__, 'i');

  function survey(field, over){
    const base = {field: field, student:'notstudent', course:'old', housing:'alone',
                  leisure:['movie','performance','park','cafe','beach'], hobby:['music'],
                  exercise:['walking','jogging','hiking'],
                  vacation:['trip_domestic','trip_overseas','staycation']};
    Object.keys(over || {}).forEach(k => { base[k] = over[k]; });
    return base;
  }

  /* times 회 생성하며 구성 이상을 센다 */
  function run(opts){
    const S = window.__OPIC.state, O = window.__OPIC;
    const diff = opts.difficulty;
    const res = {runs:0, prem:0, premQ:[], emptyLabel:0, badLen:0, badCombo:0, dupQ:0,
                 badRp:0, badC5:0, seen:{}, workCat:0, err:null};
    for (let i = 0; i < opts.times; i++) {
      S.mode = 'exam'; S.difficulty = diff;
      S.survey = survey(opts.field, opts.survey);
      let qs;
      try { qs = O.buildExam(); } catch (e) { res.err = String(e); break; }
      const meta = S.comboMeta || [];
      res.runs++;
      const need = diff <= 2 ? 12 : 15;
      if (qs.length !== need) res.badLen++;
      const nos = meta.map(m => m.no);
      [0,1,2,3,4].forEach(n => { if (nos.indexOf(n) === -1) res.badCombo++; });
      if (diff >= 3 && nos.indexOf(5) === -1) res.badCombo++;
      meta.forEach(m => {
        if (!m || !m.label || String(m.label).indexOf('undefined') !== -1) res.emptyLabel++;
      });
      if (meta.length !== qs.length) res.emptyLabel++;
      const rp = meta.filter(m => m.no === 4)[0];
      const c5 = meta.filter(m => m.no === 5)[0];
      if (!rp || rp.size !== (diff <= 2 ? 2 : 3)) res.badRp++;
      if (diff >= 3 && (!c5 || c5.size !== 2)) res.badC5++;
      const ids = qs.map(q => q.id);
      if (new Set(ids).size !== ids.length) res.dupQ++;
      qs.forEach(q => {
        if (PREM.test(q.q || '') || PREM.test(q.ko || '')) {
          res.prem++;
          if (res.premQ.length < 5) res.premQ.push(q.id + ':' + String(q.q).slice(0, 60));
        }
        if (q.cat === 'work') res.workCat++;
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
        pg.add_script_tag(content=HELPER)

        # ---------------- 1) DB · 세트 정의 ----------------
        db = pg.evaluate("""() => {
            const byId = {}; QDB.forEach(q => { byId[q.id] = q; });
            const premRe = new RegExp(window.__T.premPat, 'i');
            const prem = QDB.filter(q => premRe.test(q.q || '') || premRe.test(q.ko || '')).map(q => q.id);
            const dangling = [];
            ['survey','drop','roleplay','mid','advanced'].forEach(k =>
              (COMBO_SETS[k] || []).forEach(s => (s.items || []).forEach(i => { if (!byId[i]) dangling.push(s.id + ':' + i); })));
            return {
                hasWk01: !!byId['wk01'], hasWk06: !!byId['wk06'], hasWk07: !!byId['wk07'],
                prem: prem, dangling: dangling, workCat: QDB.filter(q => q.cat === 'work').length,
                qdb: QDB.length, surveySetNowork: SURVEY_SET.nowork,
                setIds: [].concat(COMBO_SETS.survey, COMBO_SETS.drop, COMBO_SETS.roleplay,
                                  COMBO_SETS.mid, COMBO_SETS.advanced).map(s => s.id),
                surveyCount: COMBO_SETS.survey.length
            };
        }""")
        check('DB: wk01(현재 루틴 전제 묘사) 삭제', db['hasWk01'] is False, db['hasWk01'])
        check('DB: wk06(현재 루틴 전제 습관) 삭제', db['hasWk06'] is False, db['hasWk06'])
        check('DB: wk07(최근에 준비한 일)은 유지', db['hasWk07'] is True, db['hasWk07'])
        check('DB: "일을 하고 있지 않다" 전제 문항 0건', not db['prem'], db['prem'])
        check('DB: 세트에 매달린 문항 id 누락 0건', not db['dangling'], db['dangling'][:5])
        check('DB: 일(cat work) 문항 유지(직업 선택 시 사용)', db['workCat'] > 0, db['workCat'])
        check('세트: sv_nowork 제거', 'sv_nowork' not in db['setIds'],
              [s for s in db['setIds'] if 'nowork' in s])
        check('세트: SURVEY_SET.nowork === null', db['surveySetNowork'] is None, db['surveySetNowork'])
        print('     [DB] 문항 %d · 서베이 세트 %d · cat work %d'
              % (db['qdb'], db['surveyCount'], db['workCat']))

        # ---------------- 2) nowork 300회 ----------------
        nw = pg.evaluate("""() => {
            const out = {};
            for (let d = 1; d <= 6; d++) out['d' + d] = window.__T.run({field:'nowork', difficulty:d, times:50});
            return out;
        }""")
        fields = ('runs', 'prem', 'emptyLabel', 'badLen', 'badCombo', 'dupQ', 'badRp', 'badC5', 'workCat')
        agg = {f: 0 for f in fields}
        agg.update({'premQ': [], 'seen': {}, 'err': None})
        for v in nw.values():
            for f in fields:
                agg[f] += v[f]
            agg['premQ'] += v['premQ']
            if v['err']:
                agg['err'] = v['err']
            for sid, c in v['seen'].items():
                agg['seen'][sid] = agg['seen'].get(sid, 0) + c
        print('     [nowork 300회] 전제 %d · 빈 라벨 %d · 문항수 오류 %d · 콤보 누락 %d · 중복 %d · cat work %d'
              % (agg['prem'], agg['emptyLabel'], agg['badLen'], agg['badCombo'], agg['dupQ'], agg['workCat']))
        check('nowork 300회: 예외 없이 300회 생성', agg['err'] is None and agg['runs'] == 300,
              (agg['err'], agg['runs']))
        check('nowork 300회: "일을 하고 있지 않다" 전제 문항 0건', agg['prem'] == 0, agg['premQ'])
        check('nowork 300회: 빈 라벨·undefined 라벨 0건', agg['emptyLabel'] == 0, agg['emptyLabel'])
        check('nowork 300회: 문항 수 12/15 정상', agg['badLen'] == 0, agg['badLen'])
        check('nowork 300회: 콤보 1~4(+5) 누락 0건', agg['badCombo'] == 0, agg['badCombo'])
        check('nowork 300회: 롤플레이 3문항(난이도 1~2는 2문항) 유지', agg['badRp'] == 0, agg['badRp'])
        check('nowork 300회: 14~15번 2문항 유지', agg['badC5'] == 0, agg['badC5'])
        check('nowork 300회: 한 회차 안 문항 중복 0건', agg['dupQ'] == 0, agg['dupQ'])
        leak = {k: v for k, v in agg['seen'].items()
                if k in ('sv_work', 'sv_work2', 'sv_teacher', 'sv_self', 'rp_dinner', 'rp_meeting',
                         'md_work', 'ad_work', 'ad_remote')}
        print('     [nowork 직장 세트] %s' % leak)
        check('nowork: 직장 세트는 임의로 제거하지 않음(직전 제외 로직 revert 확인)',
              bool(leak), leak)

        # 극단값 — 서베이 Part 3~6을 거의 비운 상태에서도 빈 세트 없이 구성되는지
        edge = pg.evaluate("""() => {
            const S = window.__OPIC.state, O = window.__OPIC;
            const cases = [
              {leisure:[], hobby:[], exercise:[], vacation:['trip_domestic']},
              {leisure:['noexercise'], hobby:[], exercise:[], vacation:[]},
              {housing:'alone', leisure:[], hobby:[], exercise:[], vacation:[]}
            ];
            const out = [];
            cases.forEach((c, i) => {
              S.difficulty = 3; S.mode = 'exam';
              S.survey = {field:'nowork', student:'notstudent', course:'old', housing:c.housing || 'alone',
                          leisure:c.leisure, hobby:c.hobby, exercise:c.exercise, vacation:c.vacation};
              let err = null, n = 0, labels = [];
              try { const qs = O.buildExam(); n = qs.length; labels = (S.comboMeta||[]).map(m => m.label); }
              catch (e) { err = String(e); }
              out.push({i:i, err:err, n:n, labels:labels});
            });
            return out;
        }""")
        print('     [극단 서베이] %s' % [(x['i'], x['err'], x['n'], x['labels'][1:3]) for x in edge])
        check('빈 세트 fallback: 극단 서베이에서도 예외 없이 15문항',
              all(x['err'] is None and x['n'] == 15 for x in edge), [(x['err'], x['n']) for x in edge])
        check('빈 세트 fallback: 라벨 비어 있지 않음',
              all(all(l and 'undefined' not in l for l in x['labels']) for x in edge),
              [x['labels'] for x in edge[:1]])

        # ---------------- 3) 직업·학생 선택 시 회귀 없음 ----------------
        jobs = pg.evaluate("""() => ({
            office3: window.__T.run({field:'office', difficulty:3, times:200}),
            office5: window.__T.run({field:'office', difficulty:5, times:200}),
            office6: window.__T.run({field:'office', difficulty:6, times:200}),
            teacher: window.__T.run({field:'teacher', difficulty:3, times:200}),
            eng: window.__T.run({field:'eng', difficulty:4, times:200}),
            self: window.__T.run({field:'self', difficulty:3, times:200}),
            student: window.__T.run({field:'nowork', difficulty:3, times:200, survey:{student:'student'}})
        })""")
        for k in ('office3', 'teacher', 'eng', 'self', 'student'):
            s = jobs[k]['seen']
            print('     [%s] sv_work %d · sv_work2 %d · sv_teacher %d · sv_self %d · sv_school %d'
                  % (k, s.get('sv_work', 0), s.get('sv_work2', 0), s.get('sv_teacher', 0),
                     s.get('sv_self', 0), s.get('sv_school', 0)))
        o3 = jobs['office3']['seen']
        check('office 200회: sv_work·sv_work2 정상 출제',
              o3.get('sv_work', 0) > 0 and o3.get('sv_work2', 0) > 0,
              (o3.get('sv_work', 0), o3.get('sv_work2', 0)))
        check('office 200회: md_work(일 · 5년 전과 지금) 출제', o3.get('md_work', 0) > 0, o3.get('md_work', 0))
        check('office 200회: 롤플레이 직장 세트(rp_dinner/rp_meeting) 출제',
              o3.get('rp_dinner', 0) + o3.get('rp_meeting', 0) > 0,
              (o3.get('rp_dinner', 0), o3.get('rp_meeting', 0)))
        check('office 난이도 5·6: ad_work·ad_remote 출제',
              jobs['office5']['seen'].get('ad_work', 0) + jobs['office6']['seen'].get('ad_work', 0) > 0
              and jobs['office5']['seen'].get('ad_remote', 0) + jobs['office6']['seen'].get('ad_remote', 0) > 0,
              (jobs['office5']['seen'].get('ad_work', 0), jobs['office5']['seen'].get('ad_remote', 0)))
        check('teacher → sv_teacher', jobs['teacher']['seen'].get('sv_teacher', 0) > 0,
              jobs['teacher']['seen'].get('sv_teacher', 0))
        check('eng → sv_work', jobs['eng']['seen'].get('sv_work', 0) > 0, jobs['eng']['seen'].get('sv_work', 0))
        check('self → sv_self', jobs['self']['seen'].get('sv_self', 0) > 0, jobs['self']['seen'].get('sv_self', 0))
        check('nowork + student → sv_school 출제',
              jobs['student']['seen'].get('sv_school', 0) > 0, jobs['student']['seen'].get('sv_school', 0))
        check('직업·학생 선택 시 구성 이상 없음',
              all(v['badLen'] == 0 and v['badCombo'] == 0 and v['emptyLabel'] == 0 and v['err'] is None
                  for v in jobs.values()),
              {k: (v['badLen'], v['badCombo'], v['emptyLabel'], v['err']) for k, v in jobs.items()})

        # ---------------- 4) 집중 연습(drill) 모드 ----------------
        pg.reload(wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pg.click('.mode-card[data-mode="drill"]')
        pg.wait_for_timeout(250)
        # '회사·학교'만 남기고 나머지 콤보 해제
        pg.click('#comboChips [data-combo="work"]')
        pg.wait_for_timeout(100)
        others = pg.evaluate("""() => window.__OPIC.state.combos.filter(c => c !== 'work')""")
        for cid in others:
            pg.click('#comboChips [data-combo="%s"]' % cid)
            pg.wait_for_timeout(60)
        combos_now = pg.evaluate("() => window.__OPIC.state.combos.slice()")
        check("연습 모드: 콤보를 '회사·학교'(work)만 선택", combos_now == ['work'], combos_now)
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg.wait_for_timeout(400)
        dq = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            return {mode:S.mode, n:S.questions.length, ids:S.questions.map(q => q.id),
                    cats:S.questions.map(q => q.cat)};
        }""")
        print('     [연습] mode %s · %d문항 · cat work %d' % (dq['mode'], dq['n'], dq['cats'].count('work')))
        check('연습 모드: 삭제한 wk01·wk06 이 나오지 않음',
              'wk01' not in dq['ids'] and 'wk06' not in dq['ids'],
              [i for i in dq['ids'] if i in ('wk01', 'wk06')])
        check('연습 모드: 일(cat work) 문항 풀 유지', dq['cats'].count('work') > 0, dq['cats'].count('work'))

        # ---------------- 5) 화면 ----------------
        pg.reload(wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        ui = pg.evaluate("""() => ({
            field: window.__OPIC.state.survey.field,
            note: document.querySelector('section[data-part="p1"] .sv-intro').textContent,
            hint: document.querySelector('#surveyHint').textContent})""")
        print('     [화면] Part1: %s' % ui['note'].strip())
        check('화면: Part 1 안내가 일 전제 질문 없이 다른 주제로 출제된다는 내용',
              '일을 전제로 한 질문 없이' in ui['note'] or '다른 주제로 출제' in ui['note'], ui['note'])
        pg.screenshot(path=os.path.join(OUT, '01-survey-nowork-note.png'), full_page=True)
        pg.locator('section[data-part="p1"]').screenshot(
            path=os.path.join(OUT, '02-part1-note-zoom.png'))

        pg.click('.diff-btn[data-diff="3"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg.wait_for_timeout(600)
        run_ui = pg.evaluate("""() => { const S = window.__OPIC.state;
            return {n:S.questions.length, labels:S.comboMeta.map(m => m.label),
                    q1:S.questions[0].q}; }""")
        print('     [화면 진행] %d문항 · %s' % (run_ui['n'], ' / '.join(run_ui['labels'])))
        check('화면: nowork로 시작 → 15문항·콤보 라벨 15개 정상',
              run_ui['n'] == 15 and len(run_ui['labels']) == 15
              and all(l and 'undefined' not in l for l in run_ui['labels']), run_ui['labels'][:5])
        check('화면: 1번은 고정 자기소개', 'about yourself' in run_ui['q1'], run_ui['q1'][:60])
        pg.screenshot(path=os.path.join(OUT, '03-exam-nowork-q1.png'), full_page=False)

        # 모바일
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        m = ctx2.new_page()
        m.goto(BASE, wait_until='networkidle')
        m.add_style_tag(content='.topbar{position:static !important}')
        m.screenshot(path=os.path.join(OUT, '04-mobile-survey-nowork.png'), full_page=False)
        mnote = m.evaluate("() => document.querySelector('section[data-part=\"p1\"] .sv-intro').textContent")
        check('모바일 390: Part 1 안내 표시',
              '일을 전제로 한 질문' in mnote or '다른 주제로 출제' in mnote, mnote)

        check('콘솔 오류 없음', not console, console[:5])
        real_failures = [f for f in failures if 'ERR_ABORTED' not in f]
        check('실패한 요청 없음(음원 중단 제외)', not real_failures, real_failures[:5])
        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
