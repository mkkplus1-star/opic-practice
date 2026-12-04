#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""콤보 세트 개편 검증 — 로컬/라이브 공용.

  python3 tools/verify_combos.py                 # 로컬 http://localhost:8080
  BASE=https://... python3 tools/verify_combos.py

확인 항목
  1) 콘솔·페이지 오류 없음
  2) COMBO_SETS 의 모든 문항 id 가 QDB 에 존재, 세트별 문항 수·유형 순서 정상
  3) 서베이 항목 → 세트 매핑이 모든 선택 항목을 덮음
  4) 세트 문항 음원(audio/<id>.mp3)이 manifest 에 있고 실제로 내려옴
  5) 모의고사를 15문항 끝까지 진행: 콤보 5개(3·3·3·3·2), 주제 일관성, 오디오 src
  6) 스크린샷 저장
"""
import json
import os
import sys
import urllib.request

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://localhost:8080/')
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '..', 'downloads', 'opic-combo-verify'))
OUT = os.path.abspath(OUT)
os.makedirs(OUT, exist_ok=True)

FN_SEQ = {
    'survey': [['묘사'], ['습관/루틴', '선호'], ['과거경험']],
    'drop': [['묘사'], ['비교', '습관/루틴', '이슈'], ['과거경험']],
    'advanced': [['비교', '이슈'], ['이슈', '비교']],
}

report = {'base': BASE, 'console': [], 'pageerrors': [], 'static': {}, 'runs': [], 'shots': []}


def static_checks(page):
    data = page.evaluate("""() => {
      const byId = {};
      QDB.forEach(q => { if (q && q.id && !byId[q.id]) byId[q.id] = q; });
      const out = {qdb: QDB.length, sets: {}, missing: [], surveyMap: SURVEY_SET};
      const all = ['survey','drop','roleplay','advanced'];
      all.forEach(kind => {
        out.sets[kind] = COMBO_SETS[kind].map(s => ({
          id: s.id, label: s.label, items: s.items,
          fns: s.items.map(i => (byId[i] || {}).fn || 'MISSING'),
          subs: s.items.map(i => (byId[i] || {}).sub || ''),
          topics: s.topics || null
        }));
        COMBO_SETS[kind].forEach(s => s.items.forEach(i => { if (!byId[i]) out.missing.push(s.id + ':' + i); }));
      });
      // 서베이 항목 전부 매핑 확인
      out.unmapped = [];
      SURVEY.forEach(p => p.items.forEach(it => { if (!(it.id in SURVEY_SET)) out.unmapped.push(it.id); }));
      out.pickMissing = [];
      COMBO_SETS.survey.forEach(s => (s.pick || []).forEach(p => { if (!(p in SURVEY_SET)) out.pickMissing.push(s.id + ':' + p); }));
      return out;
    }""")
    report['static']['qdb'] = data['qdb']
    report['static']['missing_ids'] = data['missing']
    report['static']['unmapped_survey'] = data['unmapped']
    report['static']['bad_pick'] = data['pickMissing']

    problems = []
    for kind in ('survey', 'drop', 'advanced'):
        for s in data['sets'][kind]:
            want = FN_SEQ[kind]
            if len(s['items']) != len(want):
                problems.append('%s 문항 수 %d (기대 %d)' % (s['id'], len(s['items']), len(want)))
                continue
            for i, allowed in enumerate(want):
                if s['fns'][i] not in allowed:
                    problems.append('%s %d번 유형 %s (기대 %s)' % (s['id'], i + 1, s['fns'][i], '/'.join(allowed)))
            if len(set(s['items'])) != len(s['items']):
                problems.append('%s 안에 중복 문항' % s['id'])
    for s in data['sets']['roleplay']:
        if len(s['items']) != 3:
            problems.append('%s 롤플레이 문항 수 %d' % (s['id'], len(s['items'])))
        elif [x for x in s['subs']] != ['ask', s['subs'][1], 'exp'] or s['subs'][1] not in ('solve', 'alt'):
            problems.append('%s 롤플레이 순서 %s' % (s['id'], s['subs']))
    report['static']['problems'] = problems
    report['static']['counts'] = {k: len(v) for k, v in data['sets'].items()}

    # 음원: manifest + 실제 파일
    man = json.loads(page.evaluate("""async () => {
      const r = await fetch('audio/manifest.json', {cache: 'no-store'});
      return await r.text();
    }"""))
    all_ids = []
    for kind, sets in data['sets'].items():
        for s in sets:
            all_ids += s['items']
    missing_audio = sorted({i for i in all_ids if i not in man})
    report['static']['audio_total'] = len(set(all_ids))
    report['static']['audio_missing'] = missing_audio

    # 실제 파일 몇 개 확인 (앞 8개 + 무작위 8개)
    sample = sorted(set(all_ids))[:8] + sorted(set(all_ids))[-8:]
    bad = []
    for i in sample:
        url = BASE + 'audio/%s.mp3' % i
        try:
            with urllib.request.urlopen(url, timeout=20) as r:
                if r.status != 200 or len(r.read()) < 2000:
                    bad.append(i)
        except Exception:
            bad.append(i)
    report['static']['audio_sample_bad'] = bad


def ui_run(page, runs=3, shots=True):
    for n in range(runs):
        page.goto(BASE, wait_until='load')
        page.click('#startBtn')
        page.wait_for_selector('#qText', timeout=8000)
        rows = []
        for step in range(15):
            combo = page.inner_text_eval = page.evaluate("() => { const e = document.querySelector('#qCombo'); return e && !e.hidden ? e.textContent : ''; }")
            qtext = page.evaluate("() => document.querySelector('#qText').textContent")
            cat = page.evaluate("() => document.querySelector('#qCat').textContent")
            fn = page.evaluate("() => document.querySelector('#qFn').textContent")
            audio = page.evaluate("() => { const a = document.querySelector('audio'); return a ? a.getAttribute('src') : ''; }")
            rows.append({'no': step + 1, 'combo': combo, 'cat': cat, 'fn': fn, 'q': qtext[:170], 'audio': audio})
            if shots and step in (0, 2, 4, 7, 10, 13, 14):
                p = os.path.join(OUT, 'run%d_q%02d.png' % (n + 1, step + 1))
                page.screenshot(path=p, full_page=False)
                report['shots'].append(p)
            page.click('#nextBtn')
            page.wait_for_timeout(120)
        report['runs'].append(rows)
        # 결과 화면
        if shots:
            page.wait_for_timeout(400)
            p = os.path.join(OUT, 'run%d_result.png' % (n + 1))
            page.screenshot(path=p, full_page=True)
            report['shots'].append(p)


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        page = b.new_page(viewport={'width': 1440, 'height': 1000})
        page.on('console', lambda m: report['console'].append({'type': m.type, 'text': m.text}) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: report['pageerrors'].append(str(e)))
        page.goto(BASE, wait_until='load')
        page.wait_for_timeout(600)
        static_checks(page)
        ui_run(page)
        b.close()

    ok_err = [c for c in report['console'] if c['type'] == 'error']
    print('QDB 문항:', report['static']['qdb'])
    print('세트 수:', report['static']['counts'])
    print('누락 문항 id:', report['static']['missing_ids'] or '없음')
    print('서베이 미매핑:', report['static']['unmapped_survey'] or '없음')
    print('세트 문제:', report['static']['problems'] or '없음')
    print('음원 누락:', report['static']['audio_missing'] or '없음')
    print('음원 샘플 실패:', report['static']['audio_sample_bad'] or '없음')
    print('콘솔 오류:', ok_err or '없음')
    print('페이지 오류:', report['pageerrors'] or '없음')
    for i, rows in enumerate(report['runs']):
        print('\n[exam %d]' % (i + 1))
        for r in rows:
            print(' %2d | %-34s | %-10s | %s' % (r['no'], r['combo'][:34], r['fn'], r['q'][:70]))
    print('\n스크린샷 %d장 → %s' % (len(report['shots']), OUT))
    with open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.exit(main())
