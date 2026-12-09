#!/usr/bin/env python3
"""자가 점검 제거·자동 채점 100% 반영 검증 (로컬/라이브 공용)

  python3 tools/verify_auto_score.py
  BASE=https://mkkplus1-star.github.io/opic-practice/ python3 tools/verify_auto_score.py

확인 항목
  1) 결과 화면에 자가 점검 카드/버튼이 없고, 안내·복사 텍스트에도 '자가' 표현이 없다
  2) 총점(finalTotal) = 자동 채점 4대 영역 가중 합산값 그대로
  3) 실전 모의고사: 답변 문항 총체 평가 + 스킵 감점·상한 규칙
  4) 집중 연습: 답변한 문항만 분모 유지
"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8123/')

STRONG = ("I live in an apartment in a quiet residential area, about twenty minutes from the city center. "
          "It is a three-bedroom unit on the eighth floor, and the living room faces south, so it gets a lot of sunlight. "
          "There is a park and a supermarket right across the street, which is very convenient. "
          "Actually, I moved here about three years ago because my old place was too noisy. "
          "For example, on weekends I usually walk to the park in the morning and cook something simple at home in the afternoon. "
          "What I like most about my neighborhood is that everything I need is within walking distance. "
          "Overall, it is not a fancy place, but it is comfortable and practical for my daily life.")

READ = """() => {
  const S = window.__OPIC.state, R = S.result;
  const graded = R.rows.filter(r => !(r.q && r.q.warmup));
  const answered = graded.filter(r => !r.an.empty);
  const sum = k => graded.reduce((s, r) => s + r.an[k], 0);
  const sumA = k => answered.reduce((s, r) => s + r.an[k], 0);
  return {
    mode: S.mode, gradedTotal: graded.length, answered: answered.length,
    auto: R.auto, autoTotal: R.autoTotal, finalTotal: R.finalTotal, band: R.band, rule: R.rule,
    selfScore: R.selfScore === undefined ? 'undefined' : R.selfScore,
    hasSelfState: 'selfChecks' in S,
    selfGrid: document.querySelectorAll('#selfGrid').length,
    selfButtons: document.querySelectorAll('.self-opts button').length,
    bodyText: document.body.innerText,
    bandSub: document.querySelector('#bandSub').textContent.trim(),
    eyebrow: document.querySelector('#resultEyebrow').textContent.trim(),
    basis: document.querySelector('#scoreBasis').textContent.trim(),
    examExpect: answered.length ? { fn: Math.round(sumA('fn') / answered.length), ctx: Math.round(sumA('ctx') / answered.length),
                  acc: Math.round(sumA('acc') / answered.length), fl: Math.round(sumA('fl') / answered.length) } : null,
    drillExpect: answered.length ? { fn: Math.round(sumA('fn') / answered.length), ctx: Math.round(sumA('ctx') / answered.length),
                  acc: Math.round(sumA('acc') / answered.length), fl: Math.round(sumA('fl') / answered.length) } : null
  };
}"""

results = []


def check(label, ok, detail=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + label + ('' if not detail else ' :: ' + detail))


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE, wait_until='networkidle')

        # ---- 실전: 2번 문항만 답하고 결과 ----
        pg.click(".mode-card[data-mode='exam']")
        pg.click('#startBtn')
        pg.wait_for_selector('#view-exam:not([hidden])')
        pg.click('#nextBtn')                      # 1번(워밍업) 건너뛰기
        pg.wait_for_timeout(150)
        pg.fill('#answerBox', STRONG)             # 2번 답변
        pg.click('#finishBtn')
        pg.wait_for_selector('#view-result:not([hidden])', timeout=8000)
        pg.wait_for_timeout(300)
        r = pg.evaluate(READ)
        print('\n[실전] graded %d · answered %d · auto %d · final %d · band %s'
              % (r['gradedTotal'], r['answered'], r['autoTotal'], r['finalTotal'], r['band']))
        check('실전: 1문항만 답하고 스킵 13문항 집계', r['gradedTotal'] == 14 and r['answered'] == 1, '%s/%s' % (r['answered'], r['gradedTotal']))
        check('실전: 답변 1문항만 집계', r['answered'] == 1, str(r['answered']))
        check('실전: 영역 점수 = 답변 문항 평균(총체 평가)', all(r['auto'][k] == r['examExpect'][k] for k in ('fn', 'ctx', 'acc', 'fl')),
              '%s vs %s' % (r['auto'], r['examExpect']))
        base = round(r['auto']['fn'] * .30 + r['auto']['ctx'] * .25 + r['auto']['acc'] * .20 + r['auto']['fl'] * .25)
        rule = r['rule'] or {}
        expect_total = max(0, min(base - (rule.get('penalty') or 0), rule.get('ceiling', 100)))
        check('실전: 총점 = 자동 100% − 스킵 감점(상한 적용)', r['autoTotal'] == base and r['finalTotal'] == expect_total,
              'final=%s expect=%s base=%s rule=%s' % (r['finalTotal'], expect_total, r['autoTotal'], rule))
        check('실전: 자가 점검 카드/버튼 없음', r['selfGrid'] == 0 and r['selfButtons'] == 0,
              'grid=%s buttons=%s' % (r['selfGrid'], r['selfButtons']))
        check('실전: 결과 화면에 자가 표현 없음', '자가' not in r['bodyText'] and '자가' not in r['bandSub'],
              r['bandSub'])
        check('실전: state 에 selfChecks 없음', r['hasSelfState'] is False and r['selfScore'] == 'undefined', str(r['selfScore']))
        check('실전: 안내 문구(스킵·상한 반영)', ('스킵' in r['eyebrow'] or '스킵' in r['basis']) and '총체적으로' in r['basis'], r['eyebrow'] + ' | ' + r['basis'])

        # ---- 집중 연습: 한 콤보만, 1문항 답변 ----
        pg.click('#homeBtn')
        pg.wait_for_timeout(200)
        pg.click(".mode-card[data-mode='drill']")
        pg.wait_for_timeout(200)
        ids = pg.eval_on_selector_all('#comboChips .chip', 'els => els.map(e => e.dataset.combo)')
        first = ids[0]
        for cid in ids[1:]:
            if pg.locator("#comboChips .chip[data-combo='%s'].is-on" % cid).count():
                pg.click("#comboChips .chip[data-combo='%s']" % cid)
        if not pg.locator("#comboChips .chip[data-combo='%s'].is-on" % first).count():
            pg.click("#comboChips .chip[data-combo='%s']" % first)
        pg.click('#startBtn')
        pg.wait_for_selector('#view-exam:not([hidden])')
        pg.fill('#answerBox', STRONG)
        pg.click('#finishBtn')
        pg.wait_for_selector('#view-result:not([hidden])', timeout=8000)
        pg.wait_for_timeout(300)
        d = pg.evaluate(READ)
        print('\n[집중 연습] graded %d · answered %d · final %d · band %s'
              % (d['gradedTotal'], d['answered'], d['finalTotal'], d['band']))
        check('연습: 답변한 문항만 집계', d['answered'] == 1, str(d['answered']))
        check('연습: 영역 점수 = 답변 문항 평균', all(d['auto'][k] == d['drillExpect'][k] for k in ('fn', 'ctx', 'acc', 'fl')),
              '%s vs %s' % (d['auto'], d['drillExpect']))
        d_expect = round(d['auto']['fn'] * .30 + d['auto']['ctx'] * .25 + d['auto']['acc'] * .20 + d['auto']['fl'] * .25)
        check('연습: 총점 = 자동 100%', d['finalTotal'] == d['autoTotal'] == d_expect, 'final=%s expect=%s' % (d['finalTotal'], d_expect))
        check('연습: 안내 문구 유지(답변 문항 기준)', '답변한 1문항 기준' in d['eyebrow'], d['eyebrow'])
        check('연습: 자가 점검 없음', d['selfGrid'] == 0 and '자가' not in d['bodyText'], d['bandSub'])
        check('콘솔/페이지 오류 없음', not errs, ' | '.join(errs[:3]))
        b.close()

    ok = all(results)
    print('\nRESULT:', 'ALL PASS' if ok else 'FAILURES')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
