#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-10 STT 보완 검증 — 안드로이드 크롬 문장 끊김 · 발음 인식

  로컬:  python3 tools/verify_20261210_stt.py
  라이브: BASE=https://mkkplus1-star.github.io/opic-practice/ python3 tools/verify_20261210_stt.py

확인 항목
  ① onend에서 확정 전 interim 보존 · 중복(dedupe) 방지
  ② 접속사·전치사 뒤 불필요한 마침표 미삽입 / 짧은 호흡 이어붙이기
  ③ maxAlternatives=5 대안 중 문항 어휘·문법에 맞는 것 선택
  ④ 인식 명료도(confidence) 평균 산출 + 결과 화면/즉시 진단 표시
  ⑤ 재시작 지연(정상 흐름 60ms) · 중복 확정 재전송 무해

  SpeechRecognition은 안드로이드 크롬처럼 세션이 끊기는 동작을 흉내 내는 목으로 바꿔 끼운다.
  (테스트 안에서만 http.server를 띄우므로 별도 서버 준비가 필요 없다)
"""
import functools
import http.server
import json
import os
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(ROOT), 'downloads', 'opic-stt-20261210'))
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

MOCK_SR = r"""
(function () {
  const st = { instances: [], starts: [], ends: [], last: null };
  window.__MOCK_SR = st;
  class MockSR {
    constructor() {
      this.lang = ''; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1;
      this.onstart = null; this.onresult = null; this.onend = null; this.onerror = null;
      this._live = false;
      st.instances.push(this); st.last = this;
    }
    start() {
      this._live = true;
      st.starts.push(performance.now());
      setTimeout(() => { if (this._live && this.onstart) this.onstart(); }, 0);
    }
    stop() { this._end(); }
    abort() { this._end(); }
    _end() {
      if (!this._live) return;
      this._live = false;
      st.ends.push(performance.now());
      if (this.onend) this.onend();
    }
  }
  window.SpeechRecognition = MockSR;
  window.webkitSpeechRecognition = MockSR;
  window.__mockEmit = function (items) {
    const r = st.last;
    if (!r || !r.onresult) return false;
    const results = items.map(it => {
      const alts = (it.alts || [{ t: it.text, c: it.confidence }]).map(a => ({
        transcript: a.t, confidence: (a.c == null ? 0.9 : a.c)
      }));
      alts.isFinal = !!it.final;
      return alts;
    });
    r.onresult({ resultIndex: 0, results: results });
    return true;
  };
  window.__mockEnd = function () { const r = st.last; if (r) r._end(); };
})();
"""

results = []


def check(name, ok, detail=''):
    results.append(bool(ok))
    print(('  ✅ ' if ok else '  ❌ ') + name + ('' if ok else '  → ' + str(detail)))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d/' % srv.server_address[1]


def main():
    base_env = os.environ.get('BASE')
    srv = None
    if base_env:
        base = base_env
    else:
        srv, base = serve()
    console = []
    print('     base: %s' % base)

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 412, 'height': 915}, user_agent=ANDROID_UA,
                            has_touch=True, is_mobile=True)
        ctx.add_init_script(MOCK_SR)
        pg = ctx.new_page()
        pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: console.append('[pageerror] %s' % e))

        pg.goto(base, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        check('페이지 로드 · 콘솔 오류 0', not console, console[:3])

        # ---------- 순수 함수 검증 ----------
        unit = pg.evaluate("""() => {
            const O = window.__OPIC;
            const A = (prev, add, meta) => O.appendStt(prev, add, meta);
            const q = { id: 't1', q: 'Tell me about the OPIc test and your score level',
                        voc: ['OPIc', 'score', 'level', 'test'], body: ['what OPIc is'] };
            const qh = { id: 't2', q: 'Tell me about the last time you went to a hospital',
                         voc: ['hospital', 'appointment', 'doctor'], body: ['describe the visit'] };
            const kwFirst = O.pickBestAlternative([
                { transcript: 'I made an a pointment at the hospital', confidence: 0.58 },
                { transcript: 'I made an appointment at the hospital', confidence: 0.54 }
            ], qh);
            const confFirst = O.pickBestAlternative([
                { transcript: 'I went to the park', confidence: 0.92 },
                { transcript: 'I want to the bark', confidence: 0.55 }
            ], q);
            return {
                tailTo: O.punctuateStt('When I went to the'),
                tailWith: O.punctuateStt('I went to the park with my'),
                full: O.punctuateStt('I went to the park with my friends'),
                joinConnector: A('I went to the park', 'with my friends', { gapMs: 500 }).text,
                shortBreath: A('I went to the park with my friends.', 'and we had fun', { gapMs: 400, prevAuto: true }).text,
                longGap: A('I went to the park with my friends.', 'and we had fun', { gapMs: 3000, prevAuto: true }).text,
                longRun: A('I usually go to the park near my home with my friends on weekends and we walk for about an hour and then we eat lunch together.', 'and we talk a lot', { gapMs: 500, prevAuto: true }).text,
                dedupe: A('I went to the park', 'to the park with my friends', { gapMs: 500 }).text,
                partial: A('I went to the par', 'park with my friends', { gapMs: 500 }).text,
                merged: O.mergeInterimStt('I went to the park', 'in the morning with my friends'),
                mergedShortDup: O.mergeInterimStt('I went to the park with my friends', 'with my friends'),
                mergedShortNew: O.mergeInterimStt('I went to the park', 'at noon'),
                normOpic: O.normalizeStt('o pick test was hard'),
                normPickUp: O.normalizeStt('Oh, pick up the phone for me'),
                normOpicWord: O.normalizeStt('I took the opic exam last year'),
                normDup: O.normalizeStt('I I went to to the store'),
                normCasual: O.normalizeStt('I gonna wanna go'),
                kwFirst: kwFirst,
                confFirst: confFirst
            };
        }""")
        for k, v in unit.items():
            print('       %-14s %s' % (k, v))

        check('전치사 the 뒤 마침표 없음', '.' not in unit['tailTo'], unit['tailTo'])
        check('소유격 my 뒤 마침표 없음', '.' not in unit['tailWith'], unit['tailWith'])
        check('완결 문장에는 마침표', unit['full'].endswith('.'), unit['full'])
        check('접속사·전치사로 이어지는 조각은 그대로 붙임',
              unit['joinConnector'] == 'I went to the park with my friends.', unit['joinConnector'])
        check('1.2초 미만 소문자 이어짐 → 자동 마침표 제거',
              unit['shortBreath'] == 'I went to the park with my friends and we had fun.', unit['shortBreath'])
        check('긴 간격은 문장으로 분리·대문자',
              unit['longGap'] == 'I went to the park with my friends. And we had fun.', unit['longGap'])
        check('24단어 넘는 문장은 끊어 문장 수 유지', 'together. And we talk a lot.' in unit['longRun'], unit['longRun'])
        check('겹치는 구간 dedupe', unit['dedupe'] == 'I went to the park with my friends.', unit['dedupe'])
        check('잘린 접두사 단어 병합', unit['partial'] == 'I went to the park with my friends.', unit['partial'])
        check('interim 5단어 이상 병합',
              unit['merged']['merged'] and unit['merged']['text'].rstrip('.') == 'I went to the park in the morning with my friends',
              unit['merged'])
        check('interim 이 중복이면 병합 안 함', not unit['mergedShortDup']['merged'], unit['mergedShortDup'])
        check('interim 짧아도 새 말이면 병합',
              unit['mergedShortNew']['merged'] and 'at noon' in unit['mergedShortNew']['text'],
              unit['mergedShortNew'])
        check('OPIc 오인식 정규화', unit['normOpic'].lower().startswith('OPIc test'.lower()), unit['normOpic'])
        check('OPIc 단어 정규화', 'OPIc exam' in unit['normOpicWord'], unit['normOpicWord'])
        check('"pick up"은 그대로 둠', 'pick up' in unit['normPickUp'].lower() and 'OPIc' not in unit['normPickUp'], unit['normPickUp'])
        check('같은 단어 반복 정리', unit['normDup'] == 'I went to the store', unit['normDup'])
        check('구어체 정규화', unit['normCasual'] == 'I going to want to go', unit['normCasual'])
        check('대안 선택 — 문항 키워드 우선', 'appointment' in unit['kwFirst']['text'], unit['kwFirst'])
        check('대안 선택 — confidence 압도 시 1순위 유지',
              unit['confFirst']['text'] == 'I went to the park', unit['confFirst'])

        # ---------- E2E: 모의고사 문항에서 STT 세션 끊김 ----------
        pg.click('.diff-btn[data-diff="3"]')
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        pg.evaluate("window.__OPIC.state.optRecFile = false")
        alt = pg.evaluate("() => { const r = new (window.SpeechRecognition)(); return r.maxAlternatives; }")
        # startRecog가 만든 인스턴스의 설정을 확인하기 위해 녹음을 켠 뒤 마지막 인스턴스를 본다
        pg.click('#recBtn')
        pg.wait_for_timeout(200)
        cfg = pg.evaluate("() => { const r = window.__MOCK_SR.last; return r ? { maxAlt: r.maxAlternatives, interim: r.interimResults } : null; }")
        check('maxAlternatives=5 · interimResults 설정', cfg and cfg['maxAlt'] == 5 and cfg['interim'], cfg)

        # ① 확정 전 interim이 onend에서 보존되는가
        pg.evaluate("window.__mockEmit([{ text: 'I went to the park with my friends', final: false }])")
        pg.evaluate("window.__mockEnd()")
        pg.wait_for_timeout(300)
        st1 = pg.evaluate("""() => ({ text: window.__OPIC.state.recogText,
            box: document.querySelector('#answerBox').value,
            n: window.__MOCK_SR.instances.length,
            starts: window.__MOCK_SR.starts, ends: window.__MOCK_SR.ends })""")
        print('       interim 보존 →', json.dumps(st1, ensure_ascii=False))
        check('onend 후 확정 전 interim 유지',
              st1['text'].rstrip('.') == 'I went to the park with my friends', st1['text'])
        check('답변 입력창에도 반영', st1['box'].strip().rstrip('.') == 'I went to the park with my friends', st1['box'])
        check('세션 재시작됨', st1['n'] >= 2, st1['n'])
        gap_ms = (st1['starts'][-1] - st1['ends'][0]) if len(st1['starts']) > 1 else 9999
        check('정상 흐름 재시작 지연 < 400ms', gap_ms < 400, round(gap_ms, 1))

        # ② 같은 확정 구간이 다시 내려와도 중복되지 않는가 + 전치사 뒤 마침표 금지
        pg.evaluate("window.__mockEmit([{ text: 'I went to the park with my friends', final: true, confidence: 0.9 }])")
        pg.wait_for_timeout(80)
        dup = pg.evaluate("() => window.__OPIC.state.recogText")
        check('중복 확정 재전송 무해', dup.rstrip('.') == 'I went to the park with my friends', dup)

        pg.evaluate("window.__mockEmit([{ text: 'and we played soccer', final: true, confidence: 0.88 }])")
        pg.wait_for_timeout(80)
        joined = pg.evaluate("() => window.__OPIC.state.recogText")
        check('이어지는 확정 구간이 문장을 토막내지 않음',
              joined == 'I went to the park with my friends and we played soccer.', joined)

        pg.evaluate("window.__mockEmit([{ text: 'When I went to the', final: true, confidence: 0.8 }])")
        pg.wait_for_timeout(80)
        tail = pg.evaluate("() => window.__OPIC.state.recogText")
        check('E2E 전치사 뒤 마침표 없음', not tail.rstrip().endswith('the.'), tail)

        # ④ 명료도 — confidence가 낮은 답변 (집중 연습 화면에서 확인)
        pg.goto(base, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pg.click('.mode-card[data-mode="drill"]')
        pg.wait_for_timeout(150)
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        pg.evaluate("window.__OPIC.state.optRecFile = false")
        pg.click('#recBtn')
        pg.wait_for_timeout(200)
        for txt, conf in [('I usually go to the park near my home on weekends', 0.62),
                          ('and I meet my friends there and we walk together', 0.60)]:
            pg.evaluate("a => window.__mockEmit(a)", [{'text': txt, 'final': True, 'confidence': conf}])
            pg.wait_for_timeout(120)
        pg.click('#nextBtn')
        pg.wait_for_timeout(400)
        fb = pg.evaluate("() => (document.querySelector('#drillFeedback')||{}).innerText || ''")
        print('       즉시 진단 →', fb.replace('\n', ' | ')[:260])
        check('즉시 진단에 음성인식 명료도 표시', '음성인식 명료도' in fb and '61%' in fb, fb[:200])
        check('명료도 낮을 때 발음 팁 제공', '천천히' in fb or '또박또박' in fb, fb[:200])
        check('음성 답변 텍스트가 비어 있지 않음',
              'park near my home' in pg.evaluate("() => document.querySelector('#answerBox').value"),
              pg.evaluate("() => document.querySelector('#answerBox').value"))

        pg.click('#drillFinishBtn')
        pg.wait_for_timeout(500)
        qlist = pg.evaluate("() => (document.querySelector('#qlist')||{}).textContent || ''")
        check('결과 카드에 음성인식 명료도 표시', '음성인식 명료도' in qlist and '61%' in qlist, qlist[:200])
        pg.screenshot(path=os.path.join(OUT, '01-drill-clarity.png'), full_page=False)

        # 텍스트만 입력한 답변에는 명료도를 표시하지 않는다
        pg.goto(base, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')
        pg.click('.mode-card[data-mode="drill"]')
        pg.wait_for_timeout(150)
        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=15000)
        pg.fill('#answerBox', 'There is a big park near my home. I usually go there on weekends because I like walking.')
        pg.click('#nextBtn')
        pg.wait_for_timeout(300)
        fb2 = pg.evaluate("() => (document.querySelector('#drillFeedback')||{}).innerText || ''")
        check('텍스트 입력 시 명료도 미표시', '음성인식 명료도' not in fb2, fb2[:160])

        check('콘솔 오류 없음', not console, console[:5])

        json.dump({'base': base, 'unit': unit, 'e2e': st1, 'console': console},
                  open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1, default=str)
        b.close()

    if srv:
        srv.shutdown()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('리포트:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
