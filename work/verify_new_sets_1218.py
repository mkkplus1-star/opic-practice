#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 보강 세트 9개가 실제 화면에서 출제·렌더되는지 확인.

  1) 강제 렌더: 세트 배열을 페이지 안에서 그 세트만 남겨 첫 문항이 화면에 뜨는지 확인
  2) 자연 선택: 서베이를 고르고 모의고사를 돌려 새 서베이 세트가 뽑히는지 확인
  3) 모바일(390x844) 화면에서도 새 세트 첫 문항이 잘리지 않고 뜨는지 확인
  4) pageerror 수집

  (cd opic-practice && python3 -m http.server 8099 &) ; sleep 1
  BASE=http://localhost:8099/ LD_LIBRARY_PATH=/workspace/.libs python3 work/verify_new_sets_1218.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://localhost:8099/')
OUT = os.environ.get('OUT', '/workspace/downloads/opic-verify-20261218')

SURVEY_PICKS = [
    ('p1', 'nowork'), ('p1b', 'notstudent'), ('p2', 'family'),
    ('p3', 'game'), ('p3', 'tv'), ('p3', 'park'),
    ('p4', 'badminton'), ('p5', 'walking'),
    ('p6', 'trip_domestic'), ('p6', 'trip_overseas'), ('p6', 'staycation'),
]

NEW_SETS = [
    ('sv_school2', 'survey', 5),
    ('sv_game2', 'survey', 5),
    ('sv_badminton2', 'survey', 5),
    ('sv_tv2', 'survey', 5),
    ('x6d_work', 'drop', 5),
    ('x6d_phone', 'drop', 5),
    ('rp_workid', 'roleplay', 5),
    ('ad_technew', 'advanced', 6),
    ('ad_weather', 'advanced', 5),
    ('ad_person', 'advanced', 5),
]


def pick_survey(pg):
    for part, item in SURVEY_PICKS:
        el = pg.query_selector('.sv-item[data-part="%s"][data-item="%s"]' % (part, item))
        if el and 'is-on' not in (el.get_attribute('class') or ''):
            el.click()


def natural_runs(pg, n=6):
    seen = set()
    for _ in range(n):
        pg.goto(BASE, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pick_survey(pg)
        pg.click('.diff-btn[data-diff="5"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        seen.update(pg.evaluate("() => window.__OPIC.state.comboMeta.map(m => m.set)"))
        pg.click('#quitBtn')
        pg.wait_for_timeout(150)
    return seen


def force_render(pg, set_id, kind, diff):
    pg.goto(BASE, wait_until='networkidle')
    pg.add_style_tag(content='.topbar{position:static !important}')
    first_id = pg.evaluate("""([id, kind]) => {
        const s = comboSetById(id);
        if (!s) return null;
        const arr = COMBO_SETS[kind];
        if (kind === 'survey') {
            const clone = Object.assign({}, s, { id: s.id + '_x', label: s.label });
            arr.splice(0, arr.length, s, clone);
        } else {
            arr.splice(0, arr.length, s);
        }
        return s.items[0];
    }""", [set_id, kind])
    pick_survey(pg)
    pg.click('.diff-btn[data-diff="%d"]' % diff)
    pg.click('#startBtn')
    try:
        pg.wait_for_function("() => window.__OPIC.state.questions.length > 0", timeout=12000)
    except Exception:
        pg.click('#startBtn')
        pg.wait_for_function("() => window.__OPIC.state.questions.length > 0", timeout=12000)
    pg.wait_for_timeout(350)
    got = pg.evaluate("""([sid, first]) => { const S = window.__OPIC.state;
        const sets = S.comboMeta.map(m => m.set);
        const hit = S.questions.find(q => q.id === first);
        return {id: hit ? hit.id : '', n: S.questions.length, inSet: sets.indexOf(sid) !== -1,
                combo: (S.comboMeta.find(m => m.set === sid) || {}).label || '',
                txt: hit ? hit.q.slice(0, 70) : ''}; }""", [set_id, first_id])
    pg.click('#quitBtn')
    pg.wait_for_timeout(150)
    return first_id, got


def main():
    os.makedirs(OUT, exist_ok=True)
    results = []
    errs = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))

        seen = natural_runs(pg, 6)
        survey_new = {'sv_school2', 'sv_game2', 'sv_badminton2', 'sv_tv2'} & seen
        print('자연 선택에서 나온 새 서베이 세트:', sorted(survey_new) or '없음')

        for set_id, kind, diff in NEW_SETS:
            first_id, got = force_render(pg, set_id, kind, diff)
            ok = bool(first_id) and got['id'] == first_id and got['inSet']
            results.append(ok)
            print(('  ✅ ' if ok else '  ❌ ') + '%-14s %-9s %-3s %2d문항 %-24s %s'
                  % (set_id, kind, first_id, got['n'], (got['combo'] or '')[:24], got['txt'][:40]))

        # 모바일 화면 확인 — 새 세트 두 개는 첫 문항 카드까지 진행해 캡처
        mob = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        mob.on('pageerror', lambda e: errs.append('mobile:' + str(e)))
        for set_id, kind, diff in [('rp_workid', 'roleplay', 5), ('sv_school2', 'survey', 5)]:
            first_id, got = force_render(mob, set_id, kind, diff)
            idx = mob.evaluate("(fid) => window.__OPIC.state.questions.findIndex(q => q.id === fid)", first_id)
            for _ in range(max(0, idx)):
                mob.click('#nextBtn')
                mob.wait_for_timeout(400)
            mob.wait_for_timeout(700)
            mob.locator('.q-card').screenshot(path=os.path.join(OUT, 'm-%s.png' % set_id))
            w = mob.evaluate("() => document.documentElement.scrollWidth")
            print('  📱 %-14s 폭 %dpx (넘침 %s)' % (set_id, w, '없음' if w <= 390 else '있음'))
        b.close()
    print('\npageerror:', errs or '없음')
    ok_n = sum(results)
    print('결과: %d/%d 세트 렌더 확인' % (ok_n, len(results)))
    return 0 if ok_n == len(results) and not errs else 2


if __name__ == '__main__':
    sys.exit(main())
