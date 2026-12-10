#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-10 오후 보강 세트 25개가 실제 화면에서 출제·렌더되는지 확인.

  1) 자연 선택: 서베이를 고르고 모의고사를 돌려 새 서베이 세트가 뽑히는지 확인
  2) 강제 렌더: 세트 배열을 잠시 그 세트만 남겨(페이지 안에서만) 첫 문항이 화면에 뜨는지 확인

  BASE=http://localhost:8099/ LD_LIBRARY_PATH=/workspace/.libs python3 work/verify_new_sets.py
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://localhost:8099/')
OUT = os.environ.get('OUT', '/workspace/downloads/opic-verify-20261210b')

SURVEY_PICKS = [
    ('p1', 'nowork'), ('p1b', 'notstudent'), ('p1c', 'old'), ('p2', 'family'),
    ('p3', 'shopping'), ('p3', 'park'), ('p3', 'cafe'), ('p3', 'movie'),
    ('p4', 'pet'), ('p4', 'reading'), ('p4', 'cooking'),
    ('p5', 'walking'), ('p5', 'jogging'), ('p5', 'hiking'),
    ('p6', 'trip_domestic'), ('p6', 'trip_overseas'), ('p6', 'staycation'),
]

NEW_SETS = [
    ('sv_fashion', 'survey', 5), ('sv_home_role', 'survey', 5), ('sv_pet2', 'survey', 5),
    ('dr_tech2', 'drop', 5), ('dr_hospital', 'drop', 5), ('dr_commute', 'drop', 5),
    ('dr_season', 'drop', 5), ('dr_holiday2', 'drop', 5), ('dr_appointment2', 'drop', 5),
    ('dr_online', 'drop', 5), ('dr_salon2', 'drop', 5), ('dr_restaurant2', 'drop', 5),
    ('dr_phone', 'drop', 5), ('dr_bar', 'drop', 5), ('dr_concert2', 'drop', 5),
    ('rp_doctor', 'roleplay', 5), ('rp_homerepair', 'roleplay', 5), ('rp_carrental', 'roleplay', 5),
    ('rp_furniture', 'roleplay', 5), ('rp_pub', 'roleplay', 5),
    ('m_home_role', 'mid', 4), ('m_season', 'mid', 4), ('m_tech', 'mid', 4),
    ('a_gathering', 'advanced', 6), ('a_news', 'advanced', 6),
]


def pick_survey(pg):
    for part, item in SURVEY_PICKS:
        el = pg.query_selector('.sv-item[data-part="%s"][data-item="%s"]' % (part, item))
        if el and 'is-on' not in (el.get_attribute('class') or ''):
            el.click()


def natural_runs(pg, n=6):
    seen = set()
    for i in range(n):
        pg.goto(BASE, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pick_survey(pg)
        pg.click('.diff-btn[data-diff="5"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        set_ids = pg.evaluate("() => window.__OPIC.state.comboMeta.map(m => m.set)")
        seen.update(set_ids)
        pg.click('#quitBtn')
        pg.wait_for_timeout(150)
    return seen


def force_render(pg, set_id, kind, diff, shot=False):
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
                txt: hit ? hit.q.slice(0, 60) : ''}; }""", [set_id, first_id])
    if shot:
        # 세트의 첫 문항까지 진행한 뒤 카드 캡처 (1번 자기소개는 건너뜀)
        target_idx = pg.evaluate("(fid) => window.__OPIC.state.questions.findIndex(q => q.id === fid)", first_id)
        for _ in range(max(0, target_idx)):
            pg.click('#nextBtn')
            pg.wait_for_timeout(420)
        pg.wait_for_timeout(900)
        pg.locator('.q-card').screenshot(path=os.path.join(OUT, '04-%s.png' % set_id))
    pg.click('#quitBtn')
    pg.wait_for_timeout(150)
    return first_id, got


def main():
    os.makedirs(OUT, exist_ok=True)
    results = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))

        seen = natural_runs(pg, 6)
        survey_new = {'sv_fashion', 'sv_home_role', 'sv_pet2'} & seen
        print('자연 선택에서 나온 새 서베이 세트:', sorted(survey_new) or '없음')

        for set_id, kind, diff in NEW_SETS:
            shot = set_id in ('sv_pet2', 'rp_doctor', 'a_gathering')
            first_id, got = force_render(pg, set_id, kind, diff, shot)
            ok = bool(first_id) and got['id'] == first_id and got['inSet']
            results.append(ok)
            print(('  ✅ ' if ok else '  ❌ ') + '%-16s %-9s %s / %d문항 %s'
                  % (set_id, kind, first_id, got['n'], (got['combo'] or '')[:22]))
        print('\npageerror:', errs or '없음')
        b.close()
    ok_n = sum(results)
    print('결과: %d/%d 세트 렌더 확인' % (ok_n, len(results)))
    return 0 if ok_n == len(results) and not errs else 2


if __name__ == '__main__':
    sys.exit(main())
